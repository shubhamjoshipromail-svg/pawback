/* The evening city. Every window that can light up is one past donor; the lit ones are who to write to first. */
(function () {
  "use strict";
  const host = document.getElementById("scene"), tip = document.getElementById("tip");
  const NS = "http://www.w3.org/2000/svg";
  let state = { people: [], onPick: null }, spots = [], size = "";
  const el = (n, a, kids = []) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
  const seeded = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

  function build() {
    const W = host.clientWidth, H = host.clientHeight; if (!W || size === W + "x" + H) return; size = W + "x" + H;
    const r = seeded(20261223), wide = W > 860, ground = H - (wide ? 58 : 44), svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, "aria-hidden": "true" });
    svg.append(el("defs", {}, [
      el("radialGradient", { id: "halo" }, [el("stop", { offset: "0", "stop-color": "#ffe9b8", "stop-opacity": ".5" }), el("stop", { offset: "1", "stop-color": "#ffe9b8", "stop-opacity": "0" })]),
      el("radialGradient", { id: "glow" }, [el("stop", { offset: "0", "stop-color": "#ffc043", "stop-opacity": ".55" }), el("stop", { offset: "1", "stop-color": "#ffc043", "stop-opacity": "0" })])]));
    for (let i = 0; i < (wide ? 70 : 30); i++) svg.append(el("circle", { class: "star", cx: (r() * W).toFixed(0), cy: (r() * H * .5).toFixed(0), r: (r() * 1.1 + .5).toFixed(1), fill: "#fff", opacity: (.25 + r() * .6).toFixed(2) }));
    const mx = W * (wide ? .8 : .8), my = H * (wide ? .2 : .25), mr = wide ? 62 : 34;
    svg.append(el("circle", { cx: mx, cy: my, r: Math.min(mr * 3.2, wide ? 1e4 : my - 2), fill: "url(#halo)" }), el("circle", { cx: mx, cy: my, r: mr, fill: "#fff0cd" }), el("circle", { cx: mx - mr * .3, cy: my - mr * .2, r: mr * .2, fill: "#f3ddae" }), el("circle", { cx: mx + mr * .32, cy: my + mr * .3, r: mr * .27, fill: "#f3ddae" }), el("circle", { cx: mx + mr * .2, cy: my - mr * .45, r: mr * .11, fill: "#f3ddae" }));

    // far skyline
    let far = `M0 ${ground}`; for (let x = 0; x < W;) { const w = 34 + r() * 70, h = H * (.16 + r() * .2) * (wide && x < W * .5 ? .75 : 1); far += `V${(ground - h).toFixed(0)}H${(x += w).toFixed(0)}`; } svg.append(el("path", { d: far + `V${ground}Z`, fill: "#33527c", opacity: ".75" }));

    const catW = wide ? 178 : 112, catX = W * (wide ? .73 : .66); spots = [];
    const cw = wide ? 30 : 25, ch = wide ? 36 : 31, ww = wide ? 17 : 15, wh = wide ? 22 : 19;
    for (let x = -14, n = 0; x < W; n++) {
      const cols = 3 + Math.floor(r() * 3), w = cols * cw + 22, mid = Math.min(1, Math.max(0, (x + w / 2) / W)), top = wide ? .2 + .36 * Math.max(0, mid - .36) / .64 : .4;
      const h = Math.max(ch * 2, H * (top + r() * (wide ? .13 : .22))), rows = Math.floor((h - 20) / ch), y = ground - rows * ch - 20, tone = ["#1a2c4e", "#1f3560", "#172746"][n % 3];
      const g = el("g", {});
      if (n % 3 === 0) g.append(el("path", { d: `M${x - 5} ${y}L${x + w / 2} ${y - 26}L${x + w + 5} ${y}Z`, fill: "#7c3f45" }));                                    // tiled roof
      else if (n % 3 === 1) g.append(el("path", { d: `M${x + 16} ${y}v-9h5v-15h24v15h5v9z`, fill: tone }), el("path", { d: `M${x + w - 24} ${y}v-34M${x + w - 34} ${y - 26}h20M${x + w - 31} ${y - 18}h14`, stroke: tone, "stroke-width": 2.5 })); // tank, aerial
      else g.append(el("path", { d: `M${x} ${y}v-9h${w}v9z`, fill: "#27426f" }));
      g.append(el("rect", { x, y, width: w, height: ground - y + 4, fill: tone }));
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const wx = x + 11 + j * cw + (cw - ww) / 2, wy = y + 14 + i * ch, inside = wx > 4 && wx + ww < W - 4, behind = wx + ww > catX - 6 && wx < catX + catW + 6 && wy + wh > ground - catW * 1.12;
        const node = el("rect", { class: "win", x: wx.toFixed(1), y: wy.toFixed(1), width: ww, height: wh, rx: 2 }); g.append(node);
        if (inside && !behind && wy + wh < ground - 4) spots.push({ node, x: wx, y: wy, w: ww, h: wh });
      }
      svg.append(g); x += w + (r() < .4 ? 7 : 0);
    }
    // the wall and Bulan
    svg.append(el("rect", { x: 0, y: ground, width: W, height: H - ground, fill: "#0f1a33" }), el("rect", { x: 0, y: ground, width: W, height: 7, fill: "#2b4672" }));
    host.replaceChildren(svg); const cat = window.PawArt.pet("bulan"); cat.classList.add("onwall"); cat.style.width = catW + "px"; cat.style.left = catX + "px"; cat.style.bottom = H - ground - catW * .035 + "px"; host.append(cat, tip);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    light();
  }

  function light() {
    // More people than windows: anyone picked who would fall outside the city takes the window of someone who was not.
    const seats = state.people.slice(0, spots.length), late = state.people.slice(spots.length).filter((p) => p && p.lit);
    for (let i = seats.length - 1; i >= 0 && late.length; i--) if (!seats[i] || !seats[i].lit) seats[i] = late.shift();
    spots.forEach((s, i) => {
      const p = seats[i]; s.p = p; s.node.setAttribute("class", "win" + (p ? " donor" : "") + (p && p.lit ? " lit" : "")); s.node.style.transitionDelay = p && p.lit ? Math.min(p.order, 30) * 35 + "ms" : "0ms";
    });
  }
  const at = (e) => { const b = host.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return spots.find((s) => s.p && x > s.x - 6 && x < s.x + s.w + 6 && y > s.y - 6 && y < s.y + s.h + 6); };
  host.addEventListener("pointermove", (e) => {
    const s = at(e); host.classList.toggle("over", !!s); tip.hidden = !s; if (!s) return;
    tip.replaceChildren(Object.assign(document.createElement("strong"), { textContent: s.p.name }), Object.assign(document.createElement("span"), { textContent: s.p.why }));
    const half = tip.offsetWidth / 2 + 8; tip.style.left = Math.min(host.clientWidth - half, Math.max(half, s.x + s.w / 2)) + "px"; tip.style.top = s.y - 10 + "px";
  });
  host.addEventListener("pointerleave", () => { tip.hidden = true; });
  host.addEventListener("click", (e) => { const s = at(e); if (s && state.onPick) state.onPick(s.p.key); });
  new ResizeObserver(build).observe(host);
  window.PawScene = { show(people, onPick) { state = { people, onPick }; build(); light(); }, get room() { return spots.length; } };
})();
