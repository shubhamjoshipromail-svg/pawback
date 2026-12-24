/* Reading a donor list and ranking it. No network, no page access: runs the same in a browser and in Node. */
(function (root) {
  "use strict";
  const DAY = 86400000, MONTH = 30.4375;
  const NAMES = {
    name: ["name", "donor", "donor name", "nama", "penderma"],
    date: ["date", "gift date", "donation date", "tarikh"],
    amount: ["amount", "gift", "donation", "rm", "amount (rm)", "jumlah", "sumbangan"],
    phone: ["phone", "mobile", "whatsapp", "telefon", "tel", "phone number"],
    email: ["email", "e-mail", "emel"],
    asked: ["last asked", "last contacted", "asked"],
    optout: ["opt out", "opted out", "do not contact", "unsubscribed"],
  };

  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, "");
    const first = text.split(/\r?\n/, 1)[0];
    const count = (c) => first.split(c).length;
    const sep = [",", ";", "\t"].sort((a, b) => count(b) - count(a))[0];
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && cell.trim() === "") { q = true; cell = ""; }
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (q) throw new Error("A quotation mark is opened but never closed, so the file cannot be read safely.");
    row.push(cell); rows.push(row);
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
  }

  function columns(header) {
    const h = header.map((x) => x.toLowerCase().replace(/[_\s]+/g, " ").trim()), out = {};
    for (const k in NAMES) { const i = h.findIndex((x) => NAMES[k].includes(x)); if (i >= 0) out[k] = i; }
    return out;
  }

  function parseAmount(s) {
    const t = String(s).replace(/^(rm|myr)\s*/i, "").replace(/\s/g, "");
    if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(t)) return NaN;
    return Number(t.replace(/,/g, ""));
  }

  const utc = (y, m, d) => { const t = Date.UTC(y, m - 1, d), v = new Date(t); return v.getUTCMonth() === m - 1 && v.getUTCDate() === d ? t : NaN; };
  function parseDate(s, monthFirst) {
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) return utc(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(s);
    if (!m) return NaN;
    return monthFirst ? utc(+m[3], +m[1], +m[2]) : utc(+m[3], +m[2], +m[1]);
  }

  /** Gift list (one row per gift) -> donors with the six model fields. Nothing is dropped silently. */
  function readGifts(text, today) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error("The list needs a heading row and at least one gift.");
    const col = columns(rows[0]);
    const missing = ["name", "date", "amount"].filter((k) => !(k in col));
    if (missing.length) throw new Error("No column found for: " + missing.join(", ") + ". Headings can be name, date and amount.");
    const get = (r, k) => (k in col ? r[col[k]] || "" : "");
    const parts = rows.slice(1).map((r) => /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-]\d{4}$/.exec(get(r, "date"))).filter(Boolean);
    const dayFirst = parts.some((p) => +p[1] > 12), monthFirst = !dayFirst && parts.some((p) => +p[2] > 12);
    const optouts = new Set(), map = new Map(), skipped = [], seen = new Set(); let repeats = 0;
    rows.slice(1).forEach((r, i) => {
      const line = i + 2, name = get(r, "name"), t = parseDate(get(r, "date"), monthFirst), amt = parseAmount(get(r, "amount"));
      const digits = get(r, "phone").replace(/\D/g, "").length;
      const why = r.length > rows[0].length ? "more cells than headings" : get(r, "phone") && digits < 7 ? "phone number too short, or a comma split the amount" : !name ? "no name" : Number.isNaN(t) ? "date not understood" : t > today ? "date is in the future" : !(amt > 0) ? "amount not understood" : "";
      const phone = get(r, "phone").replace(/\D/g, ""), email = get(r, "email").toLowerCase();
      const key = phone || email || name.toLowerCase().replace(/\s+/g, " ");
      const stop = /^(y|yes|true|1|ya|x)$/i.test(get(r, "optout"));
      if (stop) optouts.add(key);
      if (why) { skipped.push({ line, why }); return; }
      const id = [key, t, amt].join("|"); if (seen.has(id)) repeats++; seen.add(id);
      if (!map.has(key)) map.set(key, { key, name, phone, email, gifts: [], optout: false, asked: NaN });
      const d = map.get(key); d.gifts.push({ t, amt });
      const a = parseDate(get(r, "asked"), monthFirst); if (a <= today && !(a <= d.asked)) d.asked = a;
    });
    const donors = [...map.values()];
    donors.forEach((d) => { d.optout = d.optout || optouts.has(d.key); d.f = fields(d.gifts, today); });
    return { donors, skipped, repeats, newest: donors.reduce((m, d) => d.gifts.reduce((a, g) => Math.max(a, g.t), m), 0), gifts: donors.reduce((n, d) => n + d.gifts.length, 0), monthFirst };
  }

  function fields(gifts, today) {
    const g = [...gifts].sort((a, b) => a.t - b.t), n = g.length, last = g[n - 1];
    const lastDay = Math.max(...g.filter((x) => x.t === last.t).map((x) => x.amt));
    return {
      months_since_last: (today - last.t) / DAY / MONTH, n_gifts: n, last_gift: lastDay,
      avg_gift: g.reduce((s, x) => s + x.amt, 0) / n, max_gift: Math.max(...g.map((x) => x.amt)),
      months_since_first: (today - g[0].t) / DAY / MONTH,
    };
  }

  const linear = (p, x) => p.intercept + x.reduce((s, v, i) => s + p.coef[i] * (v - p.mean[i]) / p.scale[i], 0);
  function predict(model, f) {
    const raw = model.fields.map((k) => f[k]), x = raw.map(Math.log1p);
    x.push(Math.log1p(raw[1] / Math.max(raw[5], 1) * 12), x[0] * x[1]);
    const prob = 1 / (1 + Math.exp(-linear(model.prob, x)));
    return { prob, score: prob * Math.exp(linear(model.amount, x)) * model.smear };
  }

  const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const GROUPS = { recency: ["months_since_last"], frequency: ["n_gifts"], amount: ["last_gift", "avg_gift", "max_gift"], tenure: ["months_since_first"] };

  /** Rank donors. Amounts are rescaled so this list's typical gift matches the training data's, whatever the currency. */
  function rank(model, donors, opts) {
    const { today, restDays = 60, asked: listed = new Map(), stops = new Set() } = opts;
    const k = model.medianAvgGift / median(donors.map((d) => d.f.avg_gift));
    const scaled = donors.map((d) => ({ ...d.f, last_gift: d.f.last_gift * k, avg_gift: d.f.avg_gift * k, max_gift: d.f.max_gift * k }));
    const mid = {}; model.fields.forEach((f) => { mid[f] = median(scaled.map((s) => s[f])); });
    const out = donors.map((d, i) => {
      const base = predict(model, scaled[i]).score, why = {};
      for (const g in GROUPS) { const alt = { ...scaled[i] }; GROUPS[g].forEach((f) => { alt[f] = mid[f]; }); why[g] = Math.log(base / predict(model, alt).score); }
      const since = d.f.months_since_last * MONTH, asked = (today - Math.max(d.asked || 0, listed.get(d.key) || 0)) / DAY;
      const hold = d.optout || stops.has(d.key) ? "asked not to be contacted" : since < restDays ? "gave recently" : asked < restDays ? "contacted or listed recently" : "";
      const m = d.f.months_since_last;
      return { ...d, score: base, why, hold, untested: m < model.testedMonths[0] || m > model.testedMonths[1] };
    });
    out.sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1));
    return { ready: out.filter((d) => !d.hold), held: out.filter((d) => d.hold) };
  }

  /** The gift this person usually makes (their median), never a model's guess at how far they can be pushed. */
  const usualGift = (d) => median(d.gifts.map((g) => g.amt));

  function reasons(d) {
    const m = Math.round(d.f.months_since_last), n = d.f.n_gifts;
    const text = {
      recency: m < 1 ? "gave this month" : "last gave " + m + (m === 1 ? " month ago" : " months ago"),
      frequency: n === 1 ? "has given once" : "has given " + n + " times",
      amount: "usually gives RM" + Math.round(usualGift(d)),
      tenure: "first gave " + (d.f.months_since_first >= 18 ? Math.round(d.f.months_since_first / 12) + " years ago" : Math.round(d.f.months_since_first) + " months ago"),
    };
    const up = Object.keys(d.why).filter((g) => d.why[g] > 0.02).sort((a, b) => d.why[b] - d.why[a]).slice(0, 2);
    return up.length ? up.map((g) => text[g]) : [text.recency, text.frequency];
  }

  root.PawBack = { parseCSV, parseAmount, parseDate, readGifts, fields, predict, rank, reasons, usualGift, median };
  if (typeof module !== "undefined") module.exports = root.PawBack;
})(typeof globalThis !== "undefined" ? globalThis : window);
