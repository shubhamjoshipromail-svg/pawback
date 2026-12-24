const test = require("node:test"), assert = require("node:assert/strict");
const DAY = 86400000, start = Date.UTC(2026, 10, 1), end = start + 30 * DAY;
let R = {}; try { R = require("../web/results.js"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const ready = Array.from({ length: 50 }, (_, i) => ({ key: "d" + i }));
const donor = (key, ...gifts) => ({ key, gifts: gifts.map(([day, amt]) => ({ t: start + day * DAY, amt })) });
const list = (items) => ({ start, items: items.map(([key, group]) => ({ key, group })) });

test("without a comparison the list is simply the top of the ranking", () =>
  assert.deepEqual(R.plan(ready, 3, false, rng(1)), [0, 1, 2].map((i) => ({ key: "d" + i, group: "picked" }))));

test("with a comparison, 1 in 5 is random and the rest are the best of those left", () => {
  const p = R.plan(ready, 10, true, rng(1)), rand = p.filter((x) => x.group === "random").map((x) => x.key);
  assert.equal(p.length, 10); assert.equal(rand.length, 2); assert.equal(new Set(p.map((x) => x.key)).size, 10);
  assert.deepEqual(p.filter((x) => x.group === "picked").map((x) => x.key), ready.map((d) => d.key).filter((k) => !rand.includes(k)).slice(0, 8));
});

test("the list keeps ranking order, so position does not give the random ones away", () => {
  const n = R.plan(ready, 10, true, rng(4)).map((x) => +x.key.slice(1)); assert.deepEqual(n, [...n].sort((a, b) => a - b));
});

test("every ready donor is equally likely to be in the random group", () => {
  const r = rng(7), hits = new Array(50).fill(0);
  for (let i = 0; i < 20000; i++) R.plan(ready, 10, true, r).forEach((x) => { if (x.group === "random") hits[+x.key.slice(1)]++; });
  hits.forEach((h) => assert.ok(Math.abs(h - 800) < 150, String(h)));
});

test("no comparison is made when everyone would be written to anyway", () =>
  assert.ok(R.plan(ready.slice(0, 5), 10, true, rng(1)).every((x) => x.group === "picked")));

test("gifts inside the 30 days count; earlier and later ones do not", () => {
  const t = R.tally([list([["a", "picked"], ["b", "picked"], ["c", "random"], ["e", "random"]])],
    [donor("a", [-1, 500], [0, 20], [29, 30]), donor("b", [30, 99]), donor("c", [3, 10]), donor("e", [-90, 5])], end);
  assert.deepEqual(t.picked, { n: 2, gave: 1, sum: 50, sq: 2500 }); assert.deepEqual(t.random, { n: 2, gave: 1, sum: 10, sq: 100 });
});

test("a list waits until the gift file reaches 30 days on, so missing gifts are not read as no", () => {
  const t = R.tally([list([["a", "picked"], ["b", "random"]])], [donor("a", [2, 20])], end - DAY);
  assert.equal(t.waiting, 1); assert.equal(t.picked.n, 0);
});

test("people missing from the new file are reported, not counted as giving nothing", () => {
  const t = R.tally([list([["a", "picked"], ["gone", "picked"], ["b", "random"]])], [donor("a"), donor("b")], end);
  assert.equal(t.missing, 1); assert.equal(t.picked.n, 1);
});

test("lists made without a comparison stay out of the comparison", () => {
  const t = R.tally([list([["a", "picked"]])], [donor("a", [2, 20])], end);
  assert.equal(t.picked.n, 0); assert.deepEqual(t.all, { n: 1, gave: 1, sum: 20, sq: 400 });
});

const arm = (ys) => ({ n: ys.length, gave: ys.filter((y) => y > 0).length, sum: ys.reduce((a, b) => a + b, 0), sq: ys.reduce((a, b) => a + b * b, 0) });
test("one shelter: difference and interval match a hand calculation", () => {
  const e = R.compare([{ picked: arm([0, 10, 20, 30]), random: arm([0, 4]) }]);
  assert.equal(e.diff, 13); const half = 1.96 * Math.sqrt(500 / 3 / 4 + 8 / 2);
  assert.ok(Math.abs(e.hi - 13 - half) < 1e-9 && Math.abs(13 - e.lo - half) < 1e-9);
});

test("a generous shelter with more picks does not create a false gain", () => {
  const rich = { picked: arm([90, 100, 110, 90, 100, 110, 100, 100]), random: arm([100]) }, poor = { picked: arm([1]), random: arm([0, 1, 2, 1, 1]) };
  assert.ok(Math.abs(R.compare([rich, poor]).diff) < 1e-9);
});

test("no interval when it cannot be worked out", () => {
  assert.equal(R.compare([]), null); assert.equal(R.compare([{ picked: arm([5]), random: arm([1]) }]), null);
});

test("no verdict before 2,500 people, however good it looks", () => {
  const good = (n) => ({ picked: arm(Array.from({ length: n * 0.8 }, (_, i) => 50 + i % 3)), random: arm(Array.from({ length: n * 0.2 }, (_, i) => i % 3)) });
  assert.equal(R.verdict([good(2490)]), "early"); assert.equal(R.verdict([good(2500)]), "better");
  const flat = { picked: arm(Array.from({ length: 2000 }, (_, i) => i % 3)), random: arm(Array.from({ length: 500 }, (_, i) => i % 3)) };
  assert.equal(R.verdict([flat]), "unclear"); assert.equal(R.verdict([{ picked: good(2500).random, random: good(12500).picked }]), "worse");
});

test("the totals file holds no names, contacts or dates and reads back the same", () => {
  const t = R.tally([list([["60123456789", "picked"], ["ali@example.com", "random"]])], [donor("60123456789", [2, 20]), donor("ali@example.com")], end);
  const text = R.toFile(t, "abc123"); assert.ok(!/60123456789|ali@|2026/.test(text));
  assert.deepEqual(R.fromFile(text), { id: "abc123", picked: t.picked, random: t.random });
});

test("damaged or impossible totals are refused", () => {
  const ok = JSON.parse(R.toFile({ picked: arm([5]), random: arm([0]) }, "x"));
  for (const bad of ["", "[]", "null", "{}", JSON.stringify({ ...ok, picked: { n: 1, gave: 2, sum: 5, sq: 25 } }), JSON.stringify({ ...ok, random: { n: -1, gave: 0, sum: 0, sq: 0 } }),
    JSON.stringify({ ...ok, picked: { n: 4, gave: 1, sum: 50, sq: 3 } }), JSON.stringify({ ...ok, picked: { n: "1", gave: 1, sum: 5, sq: 25 } })]) assert.throws(() => R.fromFile(bad), /totals file/, bad);
});

test("the same shelter's file is counted once, keeping the fuller one", () => {
  const f = (id, n) => ({ id, picked: arm(Array(n).fill(1)), random: arm([0]) });
  assert.deepEqual(R.unique([f("a", 3), f("b", 2), f("a", 5)]).map((x) => [x.id, x.picked.n]), [["a", 5], ["b", 2]]);
});

test("people written to rest from that date; unsent people in a comparison rest only until its 30 days end", () => {
  const l = [{ start, items: [{ key: "a", group: "picked", sent: true }, { key: "b", group: "random" }] }, { start, items: [{ key: "c", group: "picked" }] }];
  assert.deepEqual([...R.rested(l)], [["a", start], ["b", start - 30 * DAY]]);
});
test("saved records that are damaged are rejected", () => {
  const good = { id: "x", stops: ["a"], lists: [{ start, items: [{ key: "a", group: "picked", sent: true }] }] };
  assert.deepEqual(R.readStore(JSON.stringify(good)), good);
  for (const bad of ["{", "null", "{}", '{"id":"x","stops":[],"lists":[{"start":"no","items":[]}]}', '{"id":"x","stops":[],"lists":[{"start":1,"items":[{"key":1,"group":"picked"}]}]}']) assert.equal(R.readStore(bad), null);
});
