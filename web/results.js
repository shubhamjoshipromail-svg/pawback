/* Did the ranking help? Compares gifts from picked people with gifts from a random group. No network, no page access. */
(function (root) {
  "use strict";
  const DAY = 86400000, WINDOW = 30, ONE_IN = 5;
  const ENOUGH = 2500; // people needed for a fair verdict; worked out in run_test_size.py

  /** This week's list. Compare on: 1 in 5 drawn at random from everyone ready, the rest the best of those left. */
  function plan(ready, n, compare, random) {
    n = Math.min(n, ready.length);
    const k = compare && n > 1 && n < ready.length ? Math.max(1, Math.round(n / ONE_IN)) : 0;
    const idx = ready.map((_, i) => i);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(random() * (idx.length - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const drawn = new Set(idx.slice(0, k)), out = []; let picks = n - k;
    ready.forEach((d, i) => { if (drawn.has(i)) out.push({ key: d.key, group: "random" }); else if (picks > 0) { picks--; out.push({ key: d.key, group: "picked" }); } });
    return out;
  }

  const arm = () => ({ n: 0, gave: 0, sum: 0, sq: 0 });
  const add = (a, y) => { a.n++; if (y > 0) a.gave++; a.sum += y; a.sq += y * y; };

  /** Gifts within 30 days of each list. Everyone listed counts, sent or not, so skipping people cannot tilt the result. */
  function tally(lists, donors, newest) {
    const by = new Map(donors.map((d) => [d.key, d])), t = { picked: arm(), random: arm(), all: arm(), waiting: 0, missing: 0 };
    lists.forEach((l) => {
      const end = l.start + WINDOW * DAY, compared = l.items.some((x) => x.group === "random");
      if (!(newest >= end)) { t.waiting++; return; }
      l.items.forEach((x) => {
        const d = by.get(x.key); if (!d) { t.missing++; return; }
        const y = d.gifts.reduce((s, g) => s + (g.t >= l.start && g.t < end ? g.amt : 0), 0);
        add(t.all, y); if (compared) add(t[x.group], y);
      });
    });
    return t;
  }

  /** Extra RM per person written to, comparing only within each shelter. Spread is shared across shelters because each random group is tiny. */
  function compare(shelters) {
    const s = shelters.filter((x) => x.picked.n && x.random.n); if (!s.length) return null;
    const w = s.map((x) => x.picked.n * x.random.n / (x.picked.n + x.random.n)), W = w.reduce((a, b) => a + b, 0);
    let diff = 0, v = 0;
    s.forEach((x, i) => { diff += w[i] / W * (x.picked.sum / x.picked.n - x.random.sum / x.random.n); });
    for (const g of ["picked", "random"]) {
      const df = s.reduce((a, x) => a + x[g].n - 1, 0); if (!df) return null;
      const spread = s.reduce((a, x) => a + Math.max(0, x[g].sq - x[g].sum ** 2 / x[g].n), 0) / df;
      s.forEach((x, i) => { v += (w[i] / W) ** 2 * spread / x[g].n; });
    }
    const half = 1.96 * Math.sqrt(v); return { diff, lo: diff - half, hi: diff + half };
  }

  const people = (shelters) => shelters.reduce((a, x) => a + x.picked.n + x.random.n, 0);
  function verdict(shelters) {
    const c = compare(shelters);
    return !c || people(shelters) < ENOUGH ? "early" : c.lo > 0 ? "better" : c.hi < 0 ? "worse" : "unclear";
  }

  const toFile = (t, id) => JSON.stringify({ kind: "pawback-totals", version: 1, id, picked: t.picked, random: t.random });
  function fromFile(text) {
    let f; try { f = JSON.parse(text); } catch { f = null; }
    const good = (a) => a && ["n", "gave", "sum", "sq"].every((k) => Number.isFinite(a[k]) && a[k] >= 0) && Number.isInteger(a.n) && Number.isInteger(a.gave) && a.gave <= a.n && a.n <= 1e6
      && (a.gave ? a.sum > 0 && a.sq * a.gave >= a.sum ** 2 * (1 - 1e-9) && a.sq <= a.sum ** 2 * (1 + 1e-9) : a.sum === 0 && a.sq === 0);
    if (!f || f.kind !== "pawback-totals" || f.version !== 1 || typeof f.id !== "string" || !f.id || !good(f.picked) || !good(f.random)) throw new Error("This is not a PawBack totals file, or it is damaged.");
    const only = ({ n, gave, sum, sq }) => ({ n, gave, sum, sq });
    return { id: f.id, picked: only(f.picked), random: only(f.random) };
  }

  /** One entry per shelter: a later file includes everything in the earlier one. */
  function unique(files) {
    const m = new Map(); files.forEach((f) => { if (!m.has(f.id) || people([f]) > people([m.get(f.id)])) m.set(f.id, f); });
    return [...m.values()];
  }

  /** When each listed person was last asked. Unsent people in a comparison wait out its 30 days, so no gift is counted for two lists. */
  function rested(lists) {
    const m = new Map();
    lists.forEach((l) => { const compared = l.items.some((x) => x.group === "random");
      l.items.forEach((x) => { const t = x.sent ? l.start : compared ? l.start - WINDOW * DAY : 0; if (t && t > (m.get(x.key) || 0)) m.set(x.key, t); }); });
    return m;
  }

  function readStore(text) {
    try {
      const s = JSON.parse(text), str = (x) => typeof x === "string";
      return str(s.id) && s.stops.every(str) && s.lists.every((l) => Number.isFinite(l.start) && l.items.every((x) => str(x.key) && ["picked", "random"].includes(x.group))) && Object.values(s.thanked || {}).every(Number.isFinite) ? s : null;
    } catch { return null; }
  }

  root.PawResults = { rested, readStore, plan, tally, compare, verdict, people, toFile, fromFile, unique, ENOUGH, WINDOW };
  if (typeof module !== "undefined") module.exports = root.PawResults;
})(typeof globalThis !== "undefined" ? globalThis : window);
