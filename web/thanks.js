/* Thanking recent donors and sharing news about an animal. Never asks for money and never claims what a gift paid for. */
(function (root) {
  "use strict";
  const DAY = 86400000;
  const newest = (d) => Math.max(...d.gifts.map((g) => g.t));
  const tidy = (s) => String(s).replace(/\s+/g, " ").trim();

  /** Donors whose latest gift is recent and not yet thanked for. Matches the rest period before anyone is asked again. */
  function toThank(donors, { today, stops = [], thanked = {}, days = 60 }) {
    return donors.filter((d) => { const t = newest(d); return !d.optout && !stops.includes(d.key) && today - t < days * DAY && !(thanked[d.key] >= t); })
      .sort((a, b) => newest(b) - newest(a) || (a.key < b.key ? -1 : 1));
  }

  function message(d, animal, news, lang) {
    news = tidy(news);
    if (lang === "ms") return `Hai ${d.name},\n\nTerima kasih atas sumbangan anda baru-baru ini. Kami sangat menghargainya.${news ? `\n\nBerita tentang ${animal.name.replace(" and ", " dan ")}: ${news}` : ""}\n\nTidak perlu membalas. Balas STOP jika anda tidak mahu menerima mesej lagi.`;
    return `Hi ${d.name},\n\nThank you for your recent gift. It means a lot to us.${news ? `\n\nSome news about ${animal.name}: ${news}` : ""}\n\nNo need to reply. Send STOP if you'd rather not hear from us.`;
  }

  const card = (a, news) => ({ title: a.name, news: tidy(news), progress: a.raised >= a.need ? `Fully funded: RM${a.need} raised` : `RM${Math.round(a.raised)} of RM${a.need} raised`, part: Math.min(1, a.raised / a.need) });

  /** Break text into lines no wider than max; a word wider than a whole line is split. */
  function wrap(text, max, width) {
    const lines = []; let line = "";
    for (let word of text.split(" ")) {
      if (line && width(line + " " + word) <= max) { line += " " + word; continue; }
      if (line) lines.push(line);
      while (width(word) > max) { let n = word.length - 1; while (n > 1 && width(word.slice(0, n)) > max) n--; lines.push(word.slice(0, n)); word = word.slice(n); }
      line = word;
    }
    return line ? [...lines, line] : lines;
  }

  root.PawThanks = { toThank, message, card, wrap, newest };
  if (typeof module !== "undefined") module.exports = root.PawThanks;
})(typeof globalThis !== "undefined" ? globalThis : window);
