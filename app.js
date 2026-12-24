(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), P = window.PawBack, Q = window.PawResults, H = window.PawThanks, M = window.DONOR_MODEL;
  const now = new Date(), realToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const S = { data: null, ranked: null, pick: 0, edits: {}, today: realToday, sample: "", list: null, store: null, jumped: false };
  const el = (tag, text, props) => { const e = document.createElement(tag); if (text != null) e.textContent = text; return Object.assign(e, props || {}); };
  const rm = (v) => "RM" + (Number.isInteger(v) ? v : v.toFixed(2));
  const animal = () => window.ANIMALS.find((a) => a.id === $("animal").value);
  const first = (d) => d.name;
  const plural = (n, a, b) => n + " " + (n === 1 ? a : b);

  const TABS = ["write", "thank", "check"];
  function tab(name, focus) {
    TABS.forEach((t) => { const on = t === name; $("p-" + t).hidden = !on; $("t-" + t).setAttribute("aria-selected", on); $("t-" + t).tabIndex = on ? 0 : -1; if (on && focus) $("t-" + t).focus(); });
  }
  TABS.forEach((t, i) => { $("t-" + t).onclick = () => tab(t); $("t-" + t).onkeydown = (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); tab(TABS[(i + k + 3) % 3], true); } }; });
  const bars = (rows, max) => { const d = el("div"); window.PawBars(d, rows, max); return d; };

  /* The city: before a list is loaded it shows the made-up donors, ranked by the real model. */
  function city() {
    const R = S.ranked || S.preview, n = count(), lit = new Map(S.list ? S.list.items.map((x, i) => [x.key, i]) : R.ready.slice(0, n).map((d, i) => [d.key, i]));
    const all = [...R.ready, ...R.held];
    const line = (d) => (d.hold && !lit.has(d.key) ? "Resting: " + d.hold : P.reasons(d).join(", ").replace(/^./, (c) => c.toUpperCase()));
    if (!S.places) S.places = new Map(); all.forEach((d) => { if (!S.places.has(d.key)) S.places.set(d.key, S.places.size); });
    const people = []; all.forEach((d) => { people[S.places.get(d.key)] = { key: d.key, name: d.name, why: line(d), lit: lit.has(d.key), order: lit.get(d.key) ?? 0 }; });
    window.PawScene.show(people, (key) => { if (!S.data) $("sample").click(); const i = shown().findIndex((d) => d.key === key); if (i >= 0) { S.pick = i; tab("write"); draw(); $("detail").scrollIntoView({ block: "center" }); } });
    $("dial").value = n; $("dialN").textContent = n; $("dialWord").textContent = n === 1 ? "person" : "people"; $("dial").disabled = !!S.list && started();
  }

  /* Every gift this person has made, on a line from first to today. */
  function gifts(d) {
    const NS = "http://www.w3.org/2000/svg", mk = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; return e; };
    const from = Math.min(...d.gifts.map((g) => g.t)), span = Math.max(S.today - from, 86400000), big = Math.max(...d.gifts.map((g) => g.amt)), X = (t) => 16 + 488 * (t - from) / span;
    const v = mk("svg", { class: "gifts", viewBox: "0 0 520 74", role: "img", "aria-label": plural(d.gifts.length, "gift", "gifts") + " since " + day(from) });
    v.append(mk("line", { x1: 16, x2: 504, y1: 28, y2: 28 }));
    [...d.gifts].sort((a, b) => b.amt - a.amt).forEach((g) => { const c = mk("circle", { cx: X(g.t), cy: 28, r: 5 + 11 * Math.sqrt(g.amt / big) }); c.append(mk("title", {}, rm(g.amt) + " on " + day(g.t))); v.append(c); });
    v.append(mk("text", { x: 4, y: 68 }, "First gift, " + day(from)), mk("text", { x: 516, y: 68, "text-anchor": "end" }, "Today")); return v;
  }

  function pets() {
    $("petPick").replaceChildren(...window.ANIMALS.map((a) => {
      const b = el("button", null, { type: "button", className: "petcard", disabled: funded(a) }), t = el("span"); b.setAttribute("aria-pressed", a.id === animal().id);
      t.append(el("strong", a.name), el("small", funded(a) ? "Fully funded" : `RM${Math.round(a.need - a.raised)} still needed`)); b.append(window.PawArt.pet(a.id), t);
      b.onclick = () => { $("animal").value = a.id; $("animal").oninput(); $("petPick").querySelector("[aria-pressed=true]").focus(); }; return b;
    }));
  }

  /* Records of past lists. Real lists are kept in this browser; the sample's are forgotten on reload. */
  const KEY = "pawback", fresh = () => ({ id: [...crypto.getRandomValues(new Uint32Array(3))].map((x) => x.toString(36)).join(""), lists: [], stops: [] });
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  const day = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  let storeNote = "";
  function open() {
    storeNote = ""; let raw = null; try { raw = localStorage.getItem(KEY); } catch { /* storage switched off: save() reports it */ }
    const s = raw && Q.readStore(raw); if (raw && !s) storeNote = "Earlier records in this browser could not be read, so a new record was started.";
    return s || fresh();
  }
  function keep() {
    if (S.sample) return; storeNote = "";
    try { localStorage.setItem(KEY, JSON.stringify(S.store)); } catch { storeNote = "This browser is not letting PawBack save records, so results cannot be checked after you close the page."; }
  }

  function rerank() {
    const past = S.store.lists.filter((l) => l !== S.list);
    S.ranked = P.rank(M, S.data.donors, { today: S.today, asked: Q.rested(past), stops: new Set(S.store.stops) });
    S.by = new Map([...S.ranked.ready, ...S.ranked.held].map((d) => [d.key, d]));
  }
  const started = () => S.store.lists.includes(S.list);
  /* A list can still change until the first message goes out. After that it is fixed, or the comparison would not be fair. */
  function newPlan() { S.list = { start: S.today, items: Q.plan(S.ranked.ready, count(), $("compare").checked, random) }; S.pick = 0; }
  function sent(...ds) {
    if (!started()) S.store.lists.push(S.list);
    ds.forEach((d) => { S.list.items.find((x) => x.key === d.key).sent = true; }); keep(); draw();
  }

  function load(text, sample) {
    $("error").textContent = "";
    try {
      const data = P.readGifts(text, S.today);
      if (!data.donors.length) throw new Error("No usable gifts were found. " + why(data.skipped));
      S.data = data; if (!S.jumped && !sample) S.places = null; S.pick = 0; S.edits = {}; S.sample = sample || "";
      S.store = sample && S.store && S.jumped ? S.store : sample ? fresh() : open();
      const last = S.store.lists[S.store.lists.length - 1], resume = last && !last.closed && S.today - last.start < 7 * 86400000;
      S.list = resume ? last : null; rerank(); if (!resume) newPlan();
      $("app").hidden = $("work").hidden = false; tab(S.jumped ? "check" : "write"); $("give").hidden = true; $("news").value = ""; $("replay").hidden = false; $("replayBody").replaceChildren(); draw(); $("app").scrollIntoView({ block: "start" });
    } catch (e) { S.data = S.ranked = S.list = null; city(); $("app").hidden = $("work").hidden = $("thanks").hidden = $("replay").hidden = true; $("give").hidden = true; $("error").textContent = e.message; }
  }
  const why = (sk) => sk.length ? plural(sk.length, "row was", "rows were") + " left out: " + sk.slice(0, 5).map((s) => "line " + s.line + " (" + s.why + ")").join(", ") + (sk.length > 5 ? " and more." : ".") : "";

  const count = () => Math.min(500, Math.max(1, Math.floor(+$("count").value) || 1));
  const shown = () => S.list.items.map((x) => S.by.get(x.key)).filter(Boolean);
  const isSent = (d) => S.list.items.some((x) => x.key === d.key && x.sent), stopped = (d) => S.store.stops.includes(d.key);

  const ask = (d, a) => Math.min(P.usualGift(d), a.need - a.raised);

  function message(d) {
    const a = animal(), usual = ask(d, a) === P.usualGift(d), amt = rm(ask(d, a)), many = d.f.n_gifts > 1;
    if ($("lang").value === "ms") return `Hai ${first(d)},\n\nTerima kasih atas sokongan anda kepada haiwan jagaan kami sebelum ini.\n\nHari ini saya ingin memperkenalkan ${a.name.replace(" and ", " dan ")}, ${a.ms}.\n\nKosnya RM${a.need}, dan RM${a.raised} telah dikumpul. Jika anda mampu, ${amt}${usual ? " seperti biasa" : ""} sangat membantu. Jika tidak, tidak mengapa.\n\nBalas STOP jika anda tidak mahu menerima mesej lagi.`;
    return `Hi ${first(d)},\n\nThank you for ${many ? "the gifts you have" : "the gift you have"} given to animals in our care.\n\nToday I'd like you to meet ${a.name}, ${a.en}.\n\nThe cost is RM${a.need}, and RM${a.raised} has been raised so far. If you can help again, ${amt}${!usual ? " would cover the rest" : (many ? ", your usual gift," : ", the same as last time,") + " would go a long way"}. If not, that's completely fine.\n\nReply STOP if you'd rather not hear from us.`;
  }
  const editKey = (d) => [d.key, $("animal").value, $("lang").value].join("|");

  const funded = (a) => a.raised >= a.need;

  function draw() {
    [...$("animal").options].forEach((o, i) => { const a = window.ANIMALS[i]; o.disabled = funded(a); o.textContent = a.name + (funded(a) ? " (fully funded)" : ""); });
    if (funded(animal())) { const next = window.ANIMALS.find((a) => !funded(a)); if (next) $("animal").value = next.id; }
    const D = S.data, R = S.ranked, list = shown();
    const sum = $("summary"); sum.replaceChildren(el("p", `${plural(D.gifts, "gift", "gifts")} from ${plural(D.donors.length, "donor", "donors")} read.` + (D.monthFirst ? " Dates were read as month/day/year." : "")));
    if (D.skipped.length) sum.append(el("p", why(D.skipped)));
    if (D.repeats) sum.append(el("p", plural(D.repeats, "gift appears", "gifts appear") + " twice with the same donor, date and amount. Both were counted; check them if that is a mistake."));
    if (D.donors.length < 10) sum.append(el("p", "With fewer than 10 donors, just write to all of them."));
    S.pick = Math.min(S.pick, Math.max(0, list.length - 1));
    $("listTitle").textContent = list.length ? "Write to " + (list.length === 1 ? "this person" : "these " + list.length + " people") : "Nobody to write to right now";
    $("list").replaceChildren(...list.map((d, i) => {
      const li = el("li"), b = el("button", null, { type: "button" });
      b.setAttribute("aria-current", i === S.pick);
      b.append(el("span", i + 1), el("strong", d.name), el("span", stopped(d) ? "Asked to stop" : isSent(d) ? "Done" : "", { className: "tag" }), el("small", P.reasons(d).join(", ").replace(/^./, (c) => c.toUpperCase())));
      b.onclick = () => { S.pick = i; draw(); if (matchMedia("(max-width:760px)").matches) $("detail").scrollIntoView({ block: "start" }); };
      li.append(b); return li;
    }));
    $("export").hidden = !list.length || funded(animal());
    ["count", "compare"].forEach((i) => { $(i).disabled = started(); });
    if (started()) { $("count").value = S.list.items.length; $("compare").checked = S.list.items.some((x) => x.group === "random"); }
    const drawn = S.list.items.filter((x) => x.group === "random").length;
    $("planNote").textContent = [started() ? `This list was started on ${day(S.list.start)} and is now fixed.` : "", drawn ? `${drawn} of these ${S.list.items.length} ${drawn === 1 ? "was" : "were"} chosen at random. They are not marked, so everyone gets the same care.` : $("compare").checked ? "There is nobody left over to compare with, so nobody was chosen at random." : ""].filter(Boolean).join(" ");
    $("next").hidden = !started();
    $("heldBox").hidden = !R.held.length; $("heldBox").querySelector("summary").textContent = plural(R.held.length, "person", "people") + " left alone for now";
    $("held").replaceChildren(...R.held.map((d) => el("li", d.name + ": " + d.hold)));
    pets(); detail(list[S.pick]); thanks(); results(); city();
  }

  function detail(d) {
    const box = $("detail"); box.hidden = !d; if (!d) return;
    if (funded(animal())) { box.replaceChildren(el("h2", "Every animal here is fully funded"), el("p", "There is nobody to ask for right now.")); return; }
    if (stopped(d)) {
      const undo = el("button", "Undo", { type: "button" }); undo.onclick = () => { S.store.stops = S.store.stops.filter((k) => k !== d.key); keep(); rerank(); draw(); };
      box.replaceChildren(el("h2", d.name), el("p", "Asked not to be contacted. PawBack will not suggest them again."), undo); return;
    }
    const area = el("textarea", null, { id: "msg", value: S.edits[editKey(d)] ?? message(d) });
    area.oninput = () => { S.edits[editKey(d)] = area.value; };
    const lab = el("label", "Message to " + d.name, { htmlFor: "msg" }), row = el("div", null, { className: "row" });
    const copy = el("button", "Copy message", { className: "primary", type: "button" });
    copy.onclick = async () => {
      if (!await copyText(area.value)) { area.select(); copy.textContent = "Select the text and copy it"; return; }
      sent(d);
    };
    const see = el("button", "See what the donor sees", { type: "button" }); see.onclick = () => give(d);
    row.append(copy); 
    if (d.phone.length >= 9) {
      const wa = el("a", "Open in WhatsApp", { className: "button", target: "_blank", rel: "noopener noreferrer" });
      wa.onclick = () => { wa.href = whatsapp(d, area.value); setTimeout(() => sent(d)); }; wa.href = "#"; row.append(wa);
    }
    const stop = el("button", "They asked us to stop", { type: "button" });
    stop.onclick = () => { S.store.stops.push(d.key); keep(); rerank(); draw(); };
    row.append(see, stop);
    box.replaceChildren(el("h2", d.name), gifts(d), el("p", P.reasons(d).join(" and ").replace(/^./, (c) => c.toUpperCase()) + ". The suggested amount is what they usually give, or what is still needed if that is less."), lab, area, row);
    if (d.untested) box.append(el("p", "Their last gift falls outside the 4 to 27 months the model was checked on, so treat this position as a rough guess.", { className: "quiet" }));
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* refused: use the older way */ }
    const a = el("textarea", null, { value: text }); document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok;
  }
  const whatsapp = (d, text) => "https://wa.me/" + d.phone.replace(/^0/, "60") + "?text=" + encodeURIComponent(text);

  function thanks() {
    const a = animal(), news = $("news").value, lang = $("lang").value, done = S.store.thanked || (S.store.thanked = {});
    const people = H.toThank(S.data.donors, { today: S.today, stops: S.store.stops, thanked: done });
    $("thanks").hidden = false; $("newsAnimal").textContent = a.name;
    $("thankTitle").textContent = people.length ? plural(people.length, "person", "people") + " to thank" : "Everyone who gave in the last 60 days has been thanked";
    const mark = (d) => { done[d.key] = H.newest(d); keep(); thanks(); results(); };
    $("thankList").replaceChildren(...people.map((d) => {
      const li = el("li"), who = el("span"), row = el("span"), copy = el("button", "Copy thanks", { type: "button" });
      who.append(el("strong", d.name), el("small", "Gave on " + day(H.newest(d)))); copy.setAttribute("aria-label", "Copy thanks for " + d.name);
      copy.onclick = async () => { if (await copyText(H.message(d, a, news, lang))) mark(d); else copy.textContent = "Copying is blocked here"; };
      row.append(copy);
      if (d.phone.length >= 9) { const w = el("a", "WhatsApp", { className: "button", target: "_blank", rel: "noopener noreferrer", href: whatsapp(d, H.message(d, a, news, lang)) }); w.onclick = () => setTimeout(() => mark(d)); row.append(" ", w); }
      li.append(who, row); return li;
    }));
    $("thankPreview").hidden = !people.length; if (people.length) $("thankPreview").textContent = H.message(people[0], a, news, lang);
    paint(H.card(a, news));
  }

  /* The picture holds only the animal's name, the news and the progress: nothing about any donor. */
  function paint(c) {
    const v = $("card"), g = v.getContext("2d"), font = (w, s) => { g.font = `${w} ${s}px Bricolage, system-ui, sans-serif`; }, wide = (s) => g.measureText(s).width, id = animal().id;
    const sky = g.createLinearGradient(0, 0, 0, 1080); [[0, "#0f1a33"], [.45, "#27456e"], [.8, "#c99a83"], [1, "#f4b183"]].forEach(([p, k]) => sky.addColorStop(p, k)); g.fillStyle = sky; g.fillRect(0, 0, 1080, 1080);
    g.fillStyle = "#fff0cd"; g.beginPath(); g.arc(930, 130, 68, 0, 7); g.fill();
    g.fillStyle = "#fff"; font(750, 92); let y = 160; H.wrap(c.title, 700, wide).slice(0, 2).forEach((l) => { g.fillText(l, 72, y); y += 96; });
    font(450, 50); y = Math.max(y, 290); H.wrap(c.news, 920, wide).slice(0, 5).forEach((l) => { g.fillText(l, 72, y); y += 64; });
    g.fillStyle = "#0f1a33"; g.fillRect(0, 880, 1080, 200); g.fillStyle = "#33486f"; g.fillRect(72, 924, 936, 26); g.fillStyle = "#ffc043"; g.fillRect(72, 924, 936 * c.part, 26);
    g.fillStyle = "#fff"; font(650, 42); g.fillText(c.progress, 72, 1004); font(400, 28); g.fillText("Demo: this animal and these amounts are made up", 72, 1050);
    const put = (im) => { if (animal().id === id && $("news").value === S.cardNews) g.drawImage(im, 660, 480, 367, 404); }; S.cardNews = $("news").value;
    S.pics = S.pics || {}; if (S.pics[id]) put(S.pics[id]); else { const im = new Image(); im.onload = () => { S.pics[id] = im; put(im); }; im.src = "data:image/svg+xml," + encodeURIComponent(window.PawArt.ART[id].replace("<svg ", '<svg width="600" height="660" ').replace(/<path class="happy"[^>]*>/g, "")); }
    v.setAttribute("aria-label", [c.title, c.news, c.progress].filter(Boolean).join(". "));
    $("saveCard").disabled = !c.news; $("cardNote").textContent = c.news ? "It shows no donor names or gifts." : "Add some news above to make a picture.";
  }

  function table(rows) {
    const t = el("table", null, { className: "compare" }), h = el("tr"); ["", "People", "Gave", "Raised", "RM per person"].forEach((x) => h.append(el("th", x, { scope: "col" }))); t.append(h);
    rows.forEach(([k, a]) => { const tr = el("tr"); [k, a.n.toLocaleString("en"), a.gave.toLocaleString("en"), "RM" + a.sum.toLocaleString("en", { maximumFractionDigits: 2 }), (a.sum / a.n).toFixed(2)].forEach((x) => tr.append(el("td", x))); t.append(tr); });
    return t;
  }
  const signed = (v) => (v < 0 ? "-RM" : "RM") + Math.abs(v).toFixed(2);
  function says(shelters) {
    const c = Q.compare(shelters), n = Q.people(shelters), range = c && `${signed(c.diff)} per person (likely between ${signed(c.lo)} and ${signed(c.hi)})`;
    return { early: `Too early to say whether the ranking helps: ${n.toLocaleString("en")} of about ${Q.ENOUGH.toLocaleString("en")} people so far.`,
      better: `The ranking helped. Picked people gave more than random ones, by ${range}.`, worse: `The ranking did not help. Picked people gave less than random ones: ${range}.`,
      unclear: `No clear difference between picked and random people: ${range}.` }[Q.verdict(shelters)];
  }

  function results() {
    const box = $("resultsBody"), L = S.store.lists, kept = [[Object.keys(S.store.thanked || {}).length, "thanked"], [S.store.stops.length, "asked to stop"]].filter((x) => x[0]);
    $("noResults").hidden = !!L.length || !!storeNote || !!kept.length; $("results").hidden = !L.length && !storeNote && !kept.length; box.replaceChildren();
    if (!L.length && kept.length) box.append(el("p", "No list has been started yet. This page remembers " + kept.map(([n, w]) => plural(n, "person", "people") + " " + (w === "thanked" ? "you thanked" : "who asked to stop")).join(" and ") + "."));
    if (storeNote) box.append(el("p", storeNote));
    const t = Q.tally(L, S.data.donors, S.data.newest), wait = L.filter((l) => !(S.data.newest >= l.start + Q.WINDOW * 86400000));
    if (t.all.n) box.append(el("p", `${plural(t.all.n, "person", "people")} on finished lists: ${t.all.gave} gave within ${Q.WINDOW} days, RM${t.all.sum.toLocaleString("en")} in total. Some may have given anyway.`));
    if (t.missing) box.append(el("p", plural(t.missing, "person", "people") + " from earlier lists could not be found in this file, so they are left out. Check that phone numbers and emails have not changed."));
    if (t.picked.n && t.random.n) {
      const seen = t.picked.n + t.random.n, enough = window.PawResults.ENOUGH;
      box.append(bars(seen >= enough ? [["ours", "Picked by PawBack, per person", t.picked.sum / t.picked.n, rm(+(t.picked.sum / t.picked.n).toFixed(2))], ["random", "Chosen at random, per person", t.random.sum / t.random.n, rm(+(t.random.sum / t.random.n).toFixed(2))]] : [["ours", "People checked so far", seen, `${seen} of about ${enough.toLocaleString("en")}`]], seen >= enough ? 0 : enough), table([["Picked by PawBack", t.picked], ["Chosen at random", t.random]]), el("p", says([t]) + " One shelter alone is unlikely to get there, so share your totals."));
    }
    if (wait.length) box.append(el("p", `${wait.length === 1 ? "The list" : wait.length + " lists, the latest"} from ${day(wait[wait.length - 1].start)} can be checked once your gift file includes a gift dated ${day(wait[wait.length - 1].start + Q.WINDOW * 86400000)} or later. Gifts are matched for you; there is nothing to type in.`));
    if (S.sample && S.jumped) box.append(el("p", "These gifts are made up, with the same odds for everyone. They show how the check works, not that the ranking works."));
    $("jump").hidden = !S.sample || S.jumped || !L.length; $("share").hidden = $("shareNote").hidden = !!S.sample || !(t.picked.n && t.random.n);
    $("share").onclick = () => file("pawback-totals.json", Q.toFile(t, S.store.id), "application/json");
  }

  function replay() {
    const r = window.PawReplay.replay(P, M, S.data.donors, S.data.newest), box = $("replayBody"), money = (v) => "RM" + v.toLocaleString("en", { maximumFractionDigits: 0 });
    if (!r) { box.replaceChildren(el("p", "This list does not go back far enough. It needs at least five people who gave more than eight months before the latest gift.")); return; }
    const b = bars([["ours", "PawBack", r.ours, money(r.ours)], ["simple", "A careful spreadsheet sort", r.theirs, money(r.theirs)], ["random", "Random choice, on average", r.random, money(r.random)]]);
    const range = `the difference is likely between ${signed(r.lo)} and ${signed(r.hi)}`;
    box.replaceChildren(el("p", `Pretending it was ${day(r.cut)}, the top ${r.size} of ${r.people} people went on to give:`), b, el("p", { early: `Too little to judge: ${r.givers} of ${r.people} people gave in the hidden months. A fair answer needs at least ${window.PawReplay.PEOPLE} people and ${window.PawReplay.GIVERS} givers.`,
      better: `PawBack's order did better than the simple ranking on your list: ${range}.`, worse: `The simple ranking did better on your list: ${range}. Sorting your own spreadsheet may serve you better.`, unclear: `No clear difference from the simple ranking on your list: ${range}.` }[r.verdict]),
      el("p", "This shows who gave, not who gave because of a message. People you wrote to in those months may have given more for that reason." + (S.sample ? " This sample list is made up, so its result says nothing about the ranking." : ""), { className: "quiet" }));
  }

  function pooled(files, note) {
    const u = Q.unique(files), sum = (g) => u.reduce((a, f) => { for (const k in a) a[k] += f[g][k]; return a; }, { n: 0, gave: 0, sum: 0, sq: 0 }), a = sum("picked"), b = sum("random"), box = $("poolBody");
    box.replaceChildren(...note.map((x) => el("p", x)), el("p", plural(u.length, "shelter", "shelters") + " combined." + (u.length < files.length ? " Repeat files from the same shelter were counted once." : "")));
    if (a.n && b.n) box.append(bars([["ours", "Picked by PawBack, per person", a.sum / a.n, rm(+(a.sum / a.n).toFixed(2))], ["random", "Chosen at random, per person", b.sum / b.n, rm(+(b.sum / b.n).toFixed(2))]]), table([["Picked by PawBack", a], ["Chosen at random", b]]), el("p", says(u)));
  }

  /* Simulated giving page: fee and payout figures are assumptions, shown as such. */
  function give(d) {
    const a = animal(), box = $("give"), usual = ask(d, a); let busy = false;
    const stage = el("div", null, { className: "stage" }), form = el("div", null, { className: "form" }); stage.append(window.PawArt.pet(a.id));
    box.hidden = false; box.replaceChildren(stage, form); form.append(el("h2", "Help " + a.name), el("p", a.name + (a.id === "trio" ? " are " : " is ") + a.en + "."));
    const prog = el("p"), bar = el("div", null, { className: "bar" }), fill = el("i"); bar.append(fill);
    const show = () => { prog.textContent = `RM${a.raised.toFixed(0)} of RM${a.need} raised`; fill.style.width = Math.min(100, a.raised / a.need * 100) + "%"; };
    show();
    const lab = el("label", "Amount in RM ", { htmlFor: "amt" }), inp = el("input", null, { id: "amt", type: "number", min: 5, max: 5000, step: 1, value: Math.max(5, usual) });
    const pay = el("button", "Give (simulated)", { className: "primary", type: "button" }), msg = el("div"); msg.setAttribute("aria-live", "polite");
    const row = el("div", null, { className: "row" }); row.append(inp, pay);
    pay.onclick = () => {
      if (busy) return; const v = Math.round(+inp.value * 100) / 100, left = a.need - a.raised;
      if (!(v >= 5 && v <= 5000)) { msg.replaceChildren(el("p", "Enter an amount from RM5 to RM5,000.")); return; }
      if (left <= 0) { msg.replaceChildren(el("p", a.name + " already has the full amount. Choose another animal to help.")); return; }
      if (v > left) { msg.replaceChildren(el("p", `Only RM${left.toFixed(2)} is still needed. Enter that or less.`)); return; }
      busy = pay.disabled = true; a.raised += v; show(); stage.classList.add("joy"); window.PawArt.hearts(stage); setTimeout(() => stage.classList.remove("joy"), 4000);
      const fee = 1.35, t = el("table", null, { className: "ledger" });
      [["Gift from " + d.name, v], ["Bank transfer fee (assumed RM1.25 + 8% tax)", -fee], ["Set aside for the vet's bill", v - fee]].forEach(([k, n]) => { const tr = el("tr"); tr.append(el("td", k), el("td", (n < 0 ? "-RM" : "RM") + Math.abs(n).toFixed(2))); t.append(tr); });
      msg.replaceChildren(el("p", "Thank you from " + a.name + ". This was simulated, so no money moved."), t); draw();
    };
    form.append(prog, bar, lab, row, msg); box.scrollIntoView({ block: "center" });
  }

  function save() {
    const q = (v) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const list = shown().filter((d) => !stopped(d));
    const rows = [["order", "name", "phone", "email", "why", "message"], ...list.map((d, i) => [i + 1, d.name, d.phone, d.email, P.reasons(d).join(", "), S.edits[editKey(d)] ?? message(d)])];
    file("pawback-messages.csv", "\uFEFF" + rows.map((r) => r.map(q).join(",")).join("\r\n"), "text/csv"); sent(...list);
  }
  function file(name, data, type) {
    const a = el("a", null, { href: URL.createObjectURL(new Blob([data], { type })), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  $("animal").append(...window.ANIMALS.map((a) => el("option", a.name, { value: a.id })));
  $("sample").onclick = () => { S.today = realToday; S.jumped = false; const t = window.sampleGifts(realToday); load(t, t); };
  $("jump").onclick = () => { S.list.closed = true; const names = shown().map((d) => d.name), start = S.list.start; S.today = start + 31 * 86400000; S.jumped = true; const t = S.sample + "\n" + window.sampleReturns(names, start); load(t, t); $("app").scrollIntoView({ block: "start" }); };
  $("next").onclick = () => { S.list.closed = true; S.list = null; keep(); rerank(); newPlan(); draw(); };
  let sure = 0;
  $("erase").onclick = () => {
    if (!sure) { $("erase").textContent = "Erase for good? This also forgets who asked to stop"; sure = setTimeout(() => { sure = 0; $("erase").textContent = "Erase these records"; }, 6000); return; }
    clearTimeout(sure); sure = 0; $("erase").textContent = "Erase these records"; if (!S.sample) try { localStorage.removeItem(KEY); } catch { /* nothing was stored */ }
    storeNote = ""; S.store = fresh(); S.list = null; rerank(); newPlan(); draw();
  };
  $("totals").onchange = async (e) => {
    const fs = [...e.target.files], good = [], bad = []; e.target.value = ""; if (!fs.length) return;
    for (const f of fs) try { if (f.size > 1e5) throw 0; good.push(Q.fromFile(await f.text())); } catch { bad.push(f.name); }
    pooled(good, bad.length ? ["Left out because they are not PawBack totals, or are damaged: " + bad.slice(0, 5).join(", ") + (bad.length > 5 ? " and more." : ".")] : []);
  };
  $("poolSample").onclick = () => pooled(window.sampleTotals(), ["Made-up numbers in which picked people were set to give larger amounts. They show what a finished check looks like and are not evidence."]);
  $("file").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 2e7) { $("error").textContent = "That file is over 20 MB. Split it and try again."; return; } S.today = realToday; S.jumped = false; load(await f.text()); };
  ["count", "compare", "animal", "lang"].forEach((i) => { $(i).oninput = () => { if (S.ranked) { if (i === "animal") $("news").value = ""; if (i === "count" || i === "compare") newPlan(); draw(); if (i === "animal") $("give").hidden = true; } }; });
  $("news").oninput = thanks;
  $("runReplay").onclick = replay;
  $("saveCard").onclick = () => $("card").toBlob((b) => file(animal().name.toLowerCase().replace(/[^a-z]+/g, "-") + "-news.png", b, "image/png"));
  $("export").onclick = save;
  $("dial").oninput = () => { $("count").value = $("dial").value; if (S.data) $("count").oninput(); else city(); };
  { const g = P.readGifts(window.sampleGifts(realToday), realToday); S.preview = P.rank(M, g.donors, { today: realToday }); }
  city(); document.fonts.ready.then(() => { if (S.data) thanks(); });
  window.PawBackDemo = { load };
})();
