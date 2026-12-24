const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
require("../web/model.js"); const P = require("../web/core.js"), M = globalThis.DONOR_MODEL;
const today = Date.UTC(2026, 11, 23);
const read = (s) => P.readGifts(s, today);

test("browser model gives the same numbers as Python", () => {
  const f = JSON.parse(fs.readFileSync(path.join(__dirname, "parity.json")));
  f.rows.forEach((r, i) => { const p = P.predict(M, r);
    assert.ok(Math.abs(p.prob / f.prob[i] - 1) < 1e-9); assert.ok(Math.abs(p.score / f.score[i] - 1) < 1e-9); });
});
test("quotes, semicolons, Malay headings, RM amounts, day-first dates", () => {
  const r = read('\uFEFFNama;Tarikh;Jumlah\r\n"Tan; Mei";05/03/2026;"RM 1,250.50"\r\n');
  assert.equal(r.donors[0].name, "Tan; Mei"); assert.equal(r.donors[0].gifts[0].amt, 1250.5);
  assert.equal(r.donors[0].gifts[0].t, Date.UTC(2026, 2, 5));
});
test("month-first files are detected", () => assert.equal(read("name,date,amount\nA,03/25/2026,5\nB,03/04/2026,5").donors[1].gifts[0].t, Date.UTC(2026, 2, 4)));
test("bad rows are reported with their line number, not dropped silently", () => {
  const r = read("name,date,amount\nA,2026-01-05,10\n,2026-01-05,10\nB,2026-02-30,10\nC,2027-01-01,10\nD,2026-01-05,-5\nE,2026-01-05,12,50");
  assert.deepEqual(r.skipped.map((s) => s.line), [3, 4, 5, 6, 7]); assert.equal(r.donors.length, 1);
});
test("amounts that could be misread are refused", () => { for (const s of ["12,50", "1.250,00", "abc", "", "1e5"]) assert.ok(Number.isNaN(P.parseAmount(s)), s); });
test("clear errors for unusable files", () => {
  assert.throws(() => read(""), /heading row/); assert.throws(() => read("a,b\n1,2"), /No column found/); assert.throws(() => read('name,date,amount\n"A,1,2'), /never closed/);
});
test("one donor across rows; fields are right", () => {
  const d = read("name,date,amount,phone\nAli,2025-12-23,20,012-345 6789\nALI B,2026-06-23,40,0123456789").donors;
  assert.equal(d.length, 1); assert.equal(d[0].f.n_gifts, 2); assert.equal(d[0].f.avg_gift, 30); assert.equal(d[0].f.last_gift, 40);
  assert.ok(Math.abs(d[0].f.months_since_first - 12) < .05);
});
const big = "name,date,amount,opt out,last asked\nA,2026-01-05,10,,\nB,2026-03-05,50,yes,\nB,2025-03-05,50,,\nC,2026-12-01,50,,\nD,2026-02-05,50,,2026-12-10\nE,2020-02-05,50,,";
test("opt-outs, recent givers and recently contacted people are never suggested", () => {
  const r = P.rank(M, read(big).donors, { today });
  assert.deepEqual(r.ready.map((d) => d.name).sort(), ["A", "E"]); assert.equal(r.held.length, 3);
  assert.ok(r.ready.find((d) => d.name === "E").untested);
});
test("an opt-out on an unreadable row still counts", () => assert.ok(read("name,date,amount,opt out\nA,2026-01-05,10,\nA,bad,10,yes").donors[0].optout));
test("ranking does not depend on the currency", () => {
  const a = read(big).donors, b = read(big).donors.map((d) => ({ ...d, f: { ...d.f, last_gift: d.f.last_gift * 4.2, avg_gift: d.f.avg_gift * 4.2, max_gift: d.f.max_gift * 4.2 } }));
  const s = (x) => P.rank(M, x, { today }).ready.map((d) => d.score.toFixed(9)); assert.deepEqual(s(a), s(b));
});
test("10,000 gifts rank in under a second", () => {
  let s = "name,date,amount"; for (let i = 0; i < 10000; i++) s += `\nD${i % 3000},2025-0${1 + i % 9}-1${i % 9},${5 + i % 90}`;
  const c = process.cpuUsage(), r = P.rank(M, read(s).donors, { today }); assert.equal(r.ready.length, 3000); const u = process.cpuUsage(c);
  assert.ok(u.user + u.system < 1e6); // processor time, so a busy machine does not fail it
});
test("an unquoted thousands comma is reported, never read as RM1", () => {
  const h = "name,date,amount,phone\nA,2026-01-01,5,\n";
  assert.equal(read(h + "B,2026-01-01,RM 1,250").skipped.length, 1);
  assert.equal(read(h + "B,2026-01-01,RM 1,250,").skipped.length, 1);
});
test("people on an earlier list, and those who asked us to stop, are held back", () => {
  const ds = read("name,date,amount\nA,2026-01-05,10\nB,2026-01-05,10\nC,2026-01-05,10").donors;
  const r = P.rank(M, ds, { today, asked: new Map([["a", today - 5 * 86400000]]), stops: new Set(["b"]) });
  assert.deepEqual(r.ready.map((d) => d.name), ["C"]);
  assert.deepEqual(r.held.map((d) => [d.name, d.hold]).sort(), [["A", "contacted or listed recently"], ["B", "asked not to be contacted"]]);
});
test("the newest gift date in the file is reported", () => assert.equal(read("name,date,amount\nA,2026-01-05,10\nB,2026-03-05,10").newest, Date.UTC(2026, 2, 5)));
