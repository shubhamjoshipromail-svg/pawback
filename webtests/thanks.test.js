const test = require("node:test"), assert = require("node:assert/strict");
let T = {}; try { T = require("../web/thanks.js"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
const R = require("../web/results.js"), DAY = 86400000, today = Date.UTC(2026, 11, 23);
const donor = (key, ago, more) => ({ key, name: key.toUpperCase(), optout: false, gifts: ago.map((d) => ({ t: today - d * DAY, amt: 50 })), ...more });
const keys = (...a) => T.toThank(...a).map((d) => d.key);
const bulan = { name: "Bulan", need: 480, raised: 165 };

test("people who gave in the last 60 days are listed, newest gift first", () =>
  assert.deepEqual(keys([donor("a", [40, 300]), donor("b", [5]), donor("c", [61])], { today }), ["b", "a"]));
test("nobody who asked us to stop is listed", () =>
  assert.deepEqual(keys([donor("a", [5], { optout: true }), donor("b", [5]), donor("c", [6])], { today, stops: ["b"] }), ["c"]));
test("someone already thanked returns only after a newer gift", () => {
  assert.deepEqual(keys([donor("a", [5])], { today, thanked: { a: today - 5 * DAY } }), []);
  assert.deepEqual(keys([donor("a", [2, 5])], { today, thanked: { a: today - 5 * DAY } }), ["a"]);
});
test("a thank-you carries the shelter's own news and never asks for money", () => {
  const m = T.message(donor("ali", [5]), bulan, "Bulan had her second X-ray.", "en");
  assert.match(m, /ALI/); assert.match(m, /Bulan had her second X-ray\./); assert.doesNotMatch(m, /RM|if you can|would help/i); assert.match(m, /STOP/);
});
test("without news the message makes no claim about the animal", () => assert.doesNotMatch(T.message(donor("ali", [5]), bulan, "  ", "en"), /Bulan/));
test("there is a Malay version", () => { const m = T.message(donor("ali", [5]), bulan, "Bulan sudah sihat.", "ms"); assert.match(m, /Terima kasih/); assert.match(m, /Bulan sudah sihat\./); assert.doesNotMatch(m, /RM/); });
test("the shareable card holds no donor details and never shows more than 100%", () => {
  assert.deepEqual(T.card(bulan, " Good  news. "), { title: "Bulan", news: "Good news.", progress: "RM165 of RM480 raised", part: 165 / 480 });
  assert.equal(T.card({ ...bulan, raised: 480 }, "x").progress, "Fully funded: RM480 raised"); assert.equal(T.card({ ...bulan, raised: 999 }, "x").part, 1);
});
test("long news wraps inside the card, including one very long word", () => {
  const w = (s) => s.length * 10; for (const s of ["the quick brown fox jumps over", "x".repeat(55)]) { const l = T.wrap(s, 120, w); assert.ok(l.every((x) => w(x) <= 120)); assert.equal(l.join("").replace(/ /g, ""), s.replace(/ /g, "")); }
});
test("saved records keep who was thanked, and reject nonsense", () => {
  const s = { id: "x", stops: [], lists: [], thanked: { a: 5 } }; assert.deepEqual(R.readStore(JSON.stringify(s)), s);
  assert.equal(R.readStore('{"id":"x","stops":[],"lists":[],"thanked":{"a":"5"}}'), null);
});
