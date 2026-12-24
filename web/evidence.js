/* Drag through the real held-out results. Numbers come from evidence-data.js and match the notebook. */
(function () {
  "use strict";
  const E = window.EVIDENCE, $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const W = 560, H = 400, L = 54, R = 16, T = 16, B = 46, x = (s) => L + (W - L - R) * s, y = (v) => H - B - (H - T - B) * v / 800;
  const SETS = [["random", "Random choice", "#8b98ae", 3], ["simple", "A careful spreadsheet sort", "#2b6cb0", 3], ["ours", "PawBack", "#e09a00", 5]];

  /** Labelled bars; used across the page. rows: [class, label, value, text] */
  window.PawBars = function (host, rows, max) {
    const top = max || Math.max(1, ...rows.map((r) => r[2]));
    if (host.children.length !== rows.length) host.replaceChildren(...rows.map(() => { const d = document.createElement("div"); d.append(document.createElement("span"), document.createElement("b"), document.createElement("i")); return d; }));
    host.classList.add("bars"); rows.forEach((r, i) => { const d = host.children[i]; d.className = r[0]; d.children[0].textContent = r[1]; d.children[1].textContent = r[3]; d.children[2].style.width = r[2] / top * 100 + "%"; });
  };

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Money given rises with the share of donors written to. PawBack is a little above the spreadsheet sort and well above random until everyone is written to, when all three meet." });
  [0, 200, 400, 600, 800].forEach((v) => svg.append(el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: "#d3dbea" }), el("text", { x: L - 8, y: y(v) + 5, "text-anchor": "end" }, "$" + v)));
  [0, .5, 1].forEach((s) => svg.append(el("text", { x: x(s), y: H - 18, "text-anchor": s === 1 ? "end" : s ? "middle" : "start" }, s === 1 ? "everyone" : s ? "half" : "nobody")));
  SETS.forEach(([k, , c, w]) => svg.append(el("path", { d: "M" + [0, ...E[k]].map((v, i) => `${x(i / 20)} ${y(v)}`).join("L"), fill: "none", stroke: c, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round" })));
  const guide = el("line", { y1: T, y2: H - B, stroke: "#14203a", "stroke-width": 1.5, "stroke-dasharray": "3 4" }), dots = SETS.map(([, , c]) => el("circle", { r: 7, fill: c, stroke: "#fff", "stroke-width": 2.5 })); svg.append(guide, ...dots); $("evChart").append(svg);

  function draw() {
    const i = +$("share-dial").value, s = i / 20, [r, m, o] = SETS.map(([k]) => E[k][i - 1]); $("shareN").textContent = i * 5 + "%";
    guide.setAttribute("x1", x(s)); guide.setAttribute("x2", x(s)); dots.forEach((d, j) => { d.setAttribute("cx", x(s)); d.setAttribute("cy", y([r, m, o][j])); });
    window.PawBars($("evBars"), [["ours", "PawBack", o, "$" + o], ["simple", "A careful spreadsheet sort", m, "$" + m], ["random", "Random choice", r, "$" + r]], 800);
    $("evSays").textContent = i === 20 ? "Write to everyone and the order stops mattering. PawBack only helps when you can't." : `For every 1,000 people on the list, PawBack's picks gave $${o - m} more than the spreadsheet's and $${o - r} more than random ones.`;
  }
  $("share-dial").oninput = draw;
  const drag = (e) => { const b = svg.getBoundingClientRect(), s = ((e.clientX - b.left) / b.width * W - L) / (W - L - R); $("share-dial").value = Math.min(20, Math.max(1, Math.round(s * 20))); draw(); };
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); drag(e); }); svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") drag(e); });
  draw();
})();
