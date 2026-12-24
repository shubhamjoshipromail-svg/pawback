/* Replay: hide a list's latest six months, rank on what came before, then see what each ranking's top fifth went on to give. */
(function (root) {
  "use strict";
  const DAY = 86400000, HIDDEN = 180, SHARE = 0.2, PEOPLE = 100, GIVERS = 30;

  /** Average of three orders: most recent, most frequent, biggest average. What a careful spreadsheet would do. */
  function simple(donors) {
    const pts = new Map(donors.map((d) => [d.key, 0]));
    for (const f of [(d) => -d.f.months_since_last, (d) => d.f.n_gifts, (d) => d.f.avg_gift]) {
      const s = [...donors].sort((a, b) => f(a) - f(b));
      for (let i = 0; i < s.length;) { let j = i; while (j < s.length && f(s[j]) === f(s[i])) j++; for (let k = i; k < j; k++) pts.set(s[k].key, pts.get(s[k].key) + (i + j - 1) / 2); i = j; } // ties share a place
    }
    return [...donors].sort((a, b) => pts.get(b.key) - pts.get(a.key) || (a.key < b.key ? -1 : 1));
  }

  function replay(P, model, donors, newest) {
    const cut = newest - HIDDEN * DAY;
    const past = donors.map((d) => ({ ...d, asked: NaN, optout: false, gifts: d.gifts.filter((g) => g.t < cut) })).filter((d) => d.gifts.length);
    past.forEach((d) => { d.f = P.fields(d.gifts, cut); });
    if (!past.length) return null;
    const ready = P.rank(model, past, { today: cut }).ready; if (ready.length < 5) return null;
    const later = new Map(donors.map((d) => [d.key, d.gifts.reduce((s, g) => s + (g.t >= cut ? g.amt : 0), 0)]));
    const size = Math.round(ready.length * SHARE), keys = (a) => a.map((d) => d.key), sum = (a) => a.reduce((s, k) => s + later.get(k), 0);
    const order = keys(ready), other = keys(simple(ready)), A = new Set(order.slice(0, size)), B = new Set(other.slice(0, size));
    const diff = order.map((k) => (A.has(k) - B.has(k)) * later.get(k)), n = diff.length, gap = diff.reduce((a, b) => a + b, 0);
    const half = 1.96 * Math.sqrt(diff.reduce((s, x) => s + (x - gap / n) ** 2, 0)); // how far the total could swing with other donors like these
    const givers = order.filter((k) => later.get(k) > 0).length, total = sum(order);
    const verdict = n < PEOPLE || givers < GIVERS ? "early" : gap - half > 0 ? "better" : gap + half < 0 ? "worse" : "unclear";
    return { cut, people: n, size, givers, total, ours: sum([...A]), theirs: sum([...B]), random: total * size / n, gap, lo: gap - half, hi: gap + half, verdict, order, simple: other };
  }

  root.PawReplay = { replay, simple, HIDDEN, PEOPLE, GIVERS };
  if (typeof module !== "undefined") module.exports = root.PawReplay;
})(typeof globalThis !== "undefined" ? globalThis : window);
