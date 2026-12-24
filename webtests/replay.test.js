const test = require("node:test"), assert = require("node:assert/strict");
require("../web/model.js"); const P = require("../web/core.js"), M = globalThis.DONOR_MODEL, DAY = 86400000, now = Date.UTC(2026, 11, 23);
let R = {}; try { R = require("../web/replay.js"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
const donor = (key, ...g) => ({ key, name: key, optout: false, gifts: g.map(([ago, amt]) => ({ t: now - ago * DAY, amt })) });
const many = (n, later) => Array.from({ length: n }, (_, i) => donor("d" + String(i).padStart(3, "0"), [300 + i % 200, 10 + i % 50], [600 + i % 90, 10 + i % 50], ...(later(i) ? [[30, later(i)]] : [])));

test("gifts in the hidden months never affect the order", () => {
  const order = (ds) => R.replay(P, M, ds, now).order;
  assert.deepEqual(order(many(100, () => 0)), order(many(100, (i) => (i % 3 ? 0 : 5000))));
});
test("only people who could have been written to on that date are replayed", () => {
  const r = R.replay(P, M, [...many(100, () => 0), donor("new", [10, 50]), donor("recent", [200, 50])], now);
  assert.equal(r.people, 100); assert.ok(!r.order.includes("new") && !r.order.includes("recent"));
});
test("money counted is what each fifth went on to give; random is the plain average", () => {
  const ds = many(100, (i) => (i < 40 ? 10 : 0)), r = R.replay(P, M, ds, now), top = new Set(r.order.slice(0, 20));
  assert.equal(r.size, 20); assert.equal(r.random, 80); assert.equal(r.total, 400); assert.equal(r.givers, 40);
  assert.equal(r.ours, ds.filter((d) => top.has(d.key)).reduce((s, d) => s + (d.gifts.length > 2 ? 10 : 0), 0));
});
test("no verdict from a small list or few gifts", () => {
  assert.equal(R.replay(P, M, many(60, () => 20), now).verdict, "early"); assert.equal(R.replay(P, M, many(300, (i) => (i < 10 ? 20 : 0)), now).verdict, "early");
});
test("identical results for both rankings are never called a win", () => assert.equal(R.replay(P, M, many(300, () => 20), now).verdict, "unclear"));
test("a clear win and a clear loss are both reported", () => {
  const ds = many(400, () => 0), r = R.replay(P, M, ds, now), a = new Set(r.order.slice(0, 80)), b = new Set(r.simple.slice(0, 80));
  const give = (keep) => ds.map((d) => (keep(d.key) ? { ...d, gifts: [...d.gifts, { t: now - 30 * DAY, amt: 50 }] } : d));
  assert.ok([...a].some((k) => !b.has(k)));
  assert.equal(R.replay(P, M, give((k) => a.has(k)), now).verdict, "better"); assert.equal(R.replay(P, M, give((k) => b.has(k)), now).verdict, "worse");
});
test("too little history says so instead of failing", () => assert.equal(R.replay(P, M, [donor("a", [20, 5])], now), null));
