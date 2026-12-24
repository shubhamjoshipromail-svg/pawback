/* The animals, drawn for this demo. Shapes only: no photos and no real animals. */
(function () {
  "use strict";
  const eye = (x, y, iris, r = 8) => `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${iris}"/><g class="pupil"><ellipse cx="${x}" cy="${y}" rx="${r * .5}" ry="${r * .82}" fill="#14203a"/><circle cx="${x + r * .22}" cy="${y - r * .4}" r="${r * .22}" fill="#fff"/></g></g>`;
  const happy = (x, y, r = 8) => `<path class="happy" d="M${x - r} ${y + 2}q${r} ${-r * 1.3} ${2 * r} 0" fill="none" stroke="#14203a" stroke-width="3.4" stroke-linecap="round"/>`;

  /* A cat's head centred on 0,0; about 100 wide. */
  function catHead(c) {
    return `<path d="M-42 -14L-39 -56Q-37 -61 -32 -57L-8 -36Z M42 -14L39 -56Q37 -61 32 -57L8 -36Z" fill="${c.fur}"/>
      <path d="M-35 -26L-33 -47L-18 -34Z M35 -26L33 -47L18 -34Z" fill="${c.ear}"/>
      <path d="M0 -40C32 -40 50 -20 50 3C50 27 28 38 0 38C-28 38 -50 27 -50 3C-50 -20 -32 -40 0 -40Z" fill="${c.fur}"/>${c.mark || ""}
      <ellipse cx="0" cy="21" rx="21" ry="14" fill="${c.muzzle}"/>${eye(-21, 1, c.iris)}${eye(21, 1, c.iris)}${happy(-21, 1)}${happy(21, 1)}
      <path d="M-5 12h10l-5 6z" fill="#d9667a" stroke="#d9667a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M0 19q-1 7 -8 7M0 19q1 7 8 7" fill="none" stroke="#14203a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-30 17l-24 -4M-30 23l-23 4M30 17l24 -4M30 23l23 4" stroke="${c.whisker || "#14203a"}" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`;
  }
  const svg = (label, body) => `<svg class="pet" viewBox="0 0 200 220" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

  const bulan = svg("Bulan, a grey and white cat with a bandaged front leg", `
    <path class="tail" d="M138 196C176 200 192 170 176 146C168 134 158 140 163 150C171 168 158 178 134 174Z" fill="#8fa0bd"/>
    <path d="M100 104C134 104 156 146 150 206Q149 212 142 212H58Q51 212 50 206C44 146 66 104 100 104Z" fill="#a9b7cf"/>
    <path d="M100 116C119 116 128 150 124 212H76C72 150 81 116 100 116Z" fill="#fbf7f0"/>
    <path d="M78 150h17v50q0 12 -11 12t-11 -12z M105 150h17l5 50q0 12 -11 12t-11 -12z" fill="#fbf7f0"/>
    <path d="M104 164l19 -3 4 31 -22 3z" fill="#fff" stroke="#d63c4e" stroke-width="0"/>
    <path d="M104 171l20 -5M104 180l22 -5M105 190l22 -5" stroke="#c9d2e3" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M110 176h10M115 171v10" stroke="#d63c4e" stroke-width="4" stroke-linecap="round"/>
    <path d="M66 112Q100 130 134 112" fill="none" stroke="#d63c4e" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="125" r="6.5" fill="#ffc043"/>
    <g class="head"><g transform="translate(100 72)">${catHead({ fur: "#a9b7cf", ear: "#e6a5ae", muzzle: "#fbf7f0", iris: "#ffc043", mark: '<path d="M0 -40C10 -40 14 -28 9 -12Q5 2 0 12Q-5 2 -9 -12C-14 -28 -10 -40 0 -40Z" fill="#fbf7f0"/><path d="M-30 -31l5 13M30 -31l-5 13" stroke="#7d8eac" stroke-width="5" stroke-linecap="round"/>' })}</g></g>`);

  const kopi = svg("Kopi, a brown dog with one folded ear", `
    <path class="tail" d="M142 186C168 180 178 158 172 138C169 130 160 132 160 140C160 156 152 164 136 166Z" fill="#7b4a2d"/>
    <path d="M100 100C138 100 156 146 150 206Q149 212 142 212H58Q51 212 50 206C44 146 62 100 100 100Z" fill="#8f5835"/>
    <path d="M100 114C120 114 128 150 124 212H76C72 150 80 114 100 114Z" fill="#e9c9a4"/>
    <path d="M74 154h20v46q0 12 -11 12t-11 -12z M106 154h20l2 46q0 12 -11 12t-11 -12z" fill="#8f5835"/>
    <path d="M62 112Q100 134 138 112" fill="none" stroke="#2f7fa8" stroke-width="8" stroke-linecap="round"/><path d="M100 122c-9 -8 -14 6 0 14c14 -8 9 -22 0 -14z" fill="#ffc043"/>
    <g class="head"><path d="M100 26C132 26 146 48 145 74C144 100 124 116 100 116C76 116 56 100 55 74C54 48 68 26 100 26Z" fill="#8f5835"/>
    <path d="M100 26C108 26 111 40 109 60Q106 74 100 76Q94 74 91 60C89 40 92 26 100 26Z" fill="#e9c9a4"/>
    <path d="M66 36C44 28 32 46 36 74C38 90 52 92 56 80C60 66 60 50 72 44Z" fill="#5f3620"/><path d="M134 36C152 20 168 26 166 44C164 58 148 60 136 52Z" fill="#5f3620"/>
    <ellipse cx="100" cy="92" rx="27" ry="21" fill="#e9c9a4"/><path d="M93 103q7 6 14 0v11q-7 9 -14 0z" fill="#e2647a"/>
    <path d="M90 80q10 -6 20 0q-1 10 -10 11q-9 -1 -10 -11z" fill="#14203a"/><path d="M100 91v7M100 98q-9 8 -16 1M100 98q9 8 16 1" fill="none" stroke="#14203a" stroke-width="2.6" stroke-linecap="round"/>
    ${eye(78, 66, "#fff", 7.5)}${eye(122, 66, "#fff", 7.5)}${happy(78, 66)}${happy(122, 66)}</g>`);

  const kit = (x, y, s, c, n) => `<g class="head k${n}"><g transform="translate(${x} ${y}) scale(${s})">${catHead(c)}</g></g>`;
  const trio = svg("Satu, Dua and Tiga, three kittens in a cardboard box", `
    ${kit(100, 82, .82, { fur: "#39415a", ear: "#c98a98", muzzle: "#5b6480", iris: "#b9e07a", whisker: "#fff" }, 2)}
    ${kit(50, 112, .78, { fur: "#f0a04b", ear: "#f6c6b0", muzzle: "#fff3e2", iris: "#8fd3c7", mark: '<path d="M-12 -36l3 15M0 -39v16M12 -36l-3 15" stroke="#c97726" stroke-width="5" stroke-linecap="round"/>' }, 1)}
    ${kit(150, 112, .78, { fur: "#fbf7f0", ear: "#e6a5ae", muzzle: "#fff", iris: "#ffc043", mark: '<path d="M0 -40C32 -40 50 -20 50 0C36 6 12 -4 4 -20Z" fill="#f0a04b"/><path d="M-12 -39C-34 -36 -49 -20 -50 -2C-38 -4 -22 -16 -12 -39Z" fill="#39415a"/>' }, 3)}
    <path d="M14 134h172l-10 72q-1 6 -7 6H31q-6 0 -7 -6z" fill="#c8935f"/><path d="M14 134h172l-2.500 18H16.500z" fill="#a97544"/>
    <path d="M100 168c-13 -13 -30 6 0 24c30 -18 13 -37 0 -24z" fill="#a97544"/>
    <path d="M30 136q0 -12 10 -12t10 12zM52 136q0 -12 10 -12t10 12zM130 136q0 -12 10 -12t10 12zM152 136q0 -12 10 -12t10 12z" fill="#fff3e2"/>`);

  const ART = { bulan, kopi, trio };
  function pet(id) { const s = document.createElement("div"); s.className = "petbox"; s.innerHTML = ART[id] || ""; return s; }

  /* Eyes follow the pointer. */
  let px = 0, py = 0, queued = false;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  function look() {
    queued = false;
    document.querySelectorAll("svg.pet").forEach((s) => {
      const r = s.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const dx = px - r.left - r.width / 2, dy = py - r.top - r.height * .35, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120) * 3.4;
      s.querySelectorAll(".pupil").forEach((p) => p.setAttribute("transform", `translate(${(dx / d * k).toFixed(2)} ${(dy / d * k).toFixed(2)})`));
    });
  }
  addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!queued && !still.matches) { queued = true; requestAnimationFrame(look); } }, { passive: true });

  function hearts(host) {
    if (still.matches) return; const box = document.createElement("div"); box.className = "hearts"; box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) {
      const h = document.createElement("i"); h.innerHTML = '<svg viewBox="0 0 24 22"><path d="M12 21C-6 9 4 -4 12 4C20 -4 30 9 12 21Z" fill="currentColor"/></svg>';
      h.style.setProperty("--x", (Math.random() * 260 - 130).toFixed(0) + "px"); h.style.setProperty("--y", (-90 - Math.random() * 170).toFixed(0) + "px");
      h.style.setProperty("--s", (.5 + Math.random() * .9).toFixed(2)); h.style.animationDelay = (Math.random() * .35).toFixed(2) + "s"; box.append(h);
    }
    host.append(box); setTimeout(() => box.remove(), 2400);
  }
  window.PawArt = { pet, hearts, ART };
})();
