/* The hills behind both games, in the blue-and-green landscape style, 青绿山水 qīnglǜ shānshuǐ: mountains, pines and lucky clouds.
   BJLand.view(context, width, height, foot, look, mist) paints a whole horizon: "day", "dusk", "snow", "night", "bamboo", "spring" or "desert" */
(function () {
  "use strict";
  if (window.BJLand) return;
  const DAY = { sky: ["#cfdcfb", "#e4ebfd", "#fff1d2", "#ffdf9c"], blue: ["#3f74c9", "#8fb0ea"], green: ["#2c9477", "#8fd0b4"], foot: "#f4dcae", foot2: "#fbeed2", line: "#16306b", water: "#eef4ff", streak: ["#ffffff", "#a9bff3", "#7f97e6"], wave: ["#5f7fdc", "#ffffff", "#9db4f1"], cloud: "#ffffff", cloudLine: "#a9bff3", disc: "#fbb84a", far: ["#a9bdf0", "#bfe0d6"], pine: ["#1f7f63", "#2c9477"], trunk: "#8a5638", red: "#dd4431", red2: "#a92d1f", roof: "#f3b63f", roof2: "#c98618", board: "#14234a", stone: "#d8dfef", ink: "#0f1e46" };
  const NIGHT = { sky: ["#123a33", "#14414a", "#1b3a68", "#263a80"], blue: ["#2d559c", "#1d3d68"], green: ["#1e7259", "#17503f"], foot: "#27564c", foot2: "#2f6457", line: "#081a33", water: "#b9cdf3", streak: ["#e6eeff", "#7e97d6", "#5a74b8"], wave: ["#3f5fae", "#c9d8f8", "#7089cc"], cloud: "#2b5a63", cloudLine: "#48808a", disc: "#f8eec2", far: ["#1d4a5a", "#1a4c47"], pine: ["#145440", "#1b6a51"], trunk: "#4d3527", red: "#c9402f", red2: "#872318", roof: "#d9a036", roof2: "#94651a", board: "#0c1838", stone: "#5b6f88", ink: "#06112a" };
  const DUSK = Object.assign({}, DAY, { sky: ["#6d7fd0", "#c9a3cf", "#ffc79a", "#ffd9a0"], blue: ["#4a5fae", "#9a8fc9"], green: ["#3a7d78", "#a9b58e"], foot: "#ffcf9d", foot2: "#ffe0ba", line: "#2a1f45", far: ["#a59ad0", "#e0b3b4"], cloud: "#fff0dd", cloudLine: "#e8b2a0", disc: "#f0634a", pine: ["#2b6a60", "#3a7d6c"] });
  const SNOW = Object.assign({}, DAY, { sky: ["#c6d6f2", "#dfe8f8", "#eef3fc", "#f6f8fd"], blue: ["#8fb0e4", "#d5e2f6"], green: ["#9cc4d2", "#e2edf4"], foot: "#eef3fc", foot2: "#f8fafe", line: "#36528a", far: ["#cfdcf2", "#dde9f0"], cloudLine: "#b9c9ea", disc: "#fbd07a", pine: ["#dfe9f7", "#f4f8ff"] });
  const BAMBOO = Object.assign({}, DAY, { sky: ["#b4dccb", "#d2ecd6", "#eaf5d2", "#f4f3c0"], blue: ["#3b8f80", "#94cfb6"], green: ["#2f8a5c", "#9ad49b"], foot: "#dcebb8", foot2: "#e2f1cf", line: "#14463c", far: ["#a3d0bd", "#c7e4c4"], cloudLine: "#a5cfb4", disc: "#ffd873", pine: ["#2f8a5c", "#4aa869"] });
  const SPRING = Object.assign({}, DAY, { sky: ["#c9dcfb", "#e8e4fb", "#ffe1e8", "#ffd9cc"], blue: ["#6a90d6", "#b9c9f1"], green: ["#58ab8b", "#b8e2c4"], foot: "#fde2d2", foot2: "#fdeae4", line: "#2b2450", far: ["#bcc6f1", "#cfe5da"], cloudLine: "#e6b9c9", disc: "#ff9d86", pine: ["#f29bb3", "#f9bccb"], trunk: "#6d4437" });
  const DESERT = Object.assign({}, DAY, { sky: ["#8fc3ee", "#cde2ee", "#ffe4b0", "#ffcd82"], blue: ["#c9602f", "#f0a463"], green: ["#d98438", "#f6bf73"], foot: "#f7cd8b", foot2: "#ffe3b3", line: "#5b2413", far: ["#e7b48a", "#f2cf9f"], cloudLine: "#e8c48f", disc: "#fff0b8", pine: ["#8d9a45", "#a9b257"], trunk: "#7a4a30" });   /* 火焰山 Huǒyàn Shān, the Flaming Mountains */
  /* one fold of a mountain: mineral blue or green at the crest, running down to ochre at the foot, with a few brush lines inside */
  function fold(c, C, x, base, w, h, tone, lean, o) {
    o = o || {}; const px = x + lean, top = base - h, d = new Path2D();
    d.moveTo(x - w * .5, base); d.bezierCurveTo(x - w * .44, base - h * .42, px - w * .27, top + h * .03, px, top); d.bezierCurveTo(px + w * .25, top + h * .04, x + w * .42, base - h * .46, x + w * .5, base); d.closePath();
    const g = c.createLinearGradient(px, top, x, base), t = C[tone]; g.addColorStop(0, t[0]); g.addColorStop(.42, t[1]); g.addColorStop(.86, C.foot); g.addColorStop(1, C.foot2); c.fillStyle = g; c.fill(d);
    c.save(); c.clip(d); c.strokeStyle = C.line; c.lineCap = "round"; c.globalAlpha = .34;
    for (let i = 1; i <= (o.lines || 3); i++) { const f = i / ((o.lines || 3) + 1), s = i % 2 ? 1 : -1; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px + s * w * .06 * i, top + h * (.1 + f * .16)); c.bezierCurveTo(px + s * w * (.1 + .08 * i), top + h * (.24 + f * .12), x + s * w * (.12 + .09 * i), base - h * (.5 - f * .1), x + s * w * (.14 + .1 * i), base - h * (.26 - f * .12)); c.stroke(); }
    c.restore(); c.lineWidth = o.edge || 2.2; c.strokeStyle = C.line; c.lineCap = "round"; c.beginPath(); c.moveTo(x - w * .5, base); c.bezierCurveTo(x - w * .44, base - h * .42, px - w * .27, top + h * .03, px, top); c.bezierCurveTo(px + w * .25, top + h * .04, x + w * .42, base - h * .46, x + w * .5, base); c.stroke();
  }
  function pine(c, C, x, y, s, side) {
    c.save(); c.translate(x, y); c.scale(s * side, s); c.lineCap = c.lineJoin = "round"; c.strokeStyle = C.line; c.lineWidth = 7; const tr = new Path2D("M0 0C2 -10 -4 -18 4 -27C9 -33 7 -40 13 -47"); c.stroke(tr); c.strokeStyle = C.trunk; c.lineWidth = 4; c.stroke(tr);
    [[17, -49, 17], [-3, -34, 14], [21, -31, 13], [6, -58, 11]].forEach(([a, b, r], i) => { c.beginPath(); c.moveTo(a - r, b + 3); c.bezierCurveTo(a - r * 1.15, b - r * .4, a - r * .5, b - r * .75, a - r * .2, b - r * .5); c.bezierCurveTo(a + r * .1, b - r * .95, a + r * .7, b - r * .7, a + r * .65, b - r * .35); c.bezierCurveTo(a + r * 1.2, b - r * .4, a + r * 1.25, b + 3, a + r, b + 3); c.closePath(); c.fillStyle = C.pine[i % 2]; c.fill(); c.strokeStyle = C.line; c.lineWidth = 2; c.stroke(); });
    c.restore();
  }
  /* 祥云 xiángyún, a lucky cloud: a long flat tail and a few curls */
  function cloud(c, C, x, y, w, a) {
    const h = w * .2; c.save(); c.globalAlpha = a == null ? 1 : a; c.beginPath(); c.moveTo(x - w * .5, y); c.quadraticCurveTo(x - w * .5, y - h * .5, x - w * .36, y - h * .46); c.bezierCurveTo(x - w * .36, y - h * 1.2, x - w * .14, y - h * 1.35, x - w * .1, y - h * .8); c.bezierCurveTo(x - w * .02, y - h * 1.7, x + w * .2, y - h * 1.5, x + w * .17, y - h * .7); c.bezierCurveTo(x + w * .27, y - h * 1.05, x + w * .4, y - h * .8, x + w * .35, y - h * .4); c.quadraticCurveTo(x + w * .5, y - h * .45, x + w * .52, y); c.closePath(); c.fillStyle = C.cloud; c.fill(); c.strokeStyle = C.cloudLine; c.lineWidth = 2; c.lineCap = "round"; c.stroke();
    c.beginPath(); c.arc(x - w * .23, y - h * .62, h * .3, Math.PI * .9, Math.PI * 2.3); c.moveTo(x + w * .16, y - h * .82); c.arc(x + w * .06, y - h * .82, h * .36, 0, Math.PI * 1.5); c.stroke(); c.restore();
  }
  const LOOK = { day: DAY, dusk: DUSK, snow: SNOW, night: NIGHT, bamboo: BAMBOO, spring: SPRING, desert: DESERT };
  const seeded = (n) => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function view(c, w, h, y, look, mist) {
    const C = Object.assign({}, LOOK[look] || DAY, { foot2: mist }), r = seeded(look === "snow" ? 12 : 5), u = Math.max(.8, Math.min(2.1, y / 330)), g = c.createLinearGradient(0, 0, 0, y); g.addColorStop(0, C.sky[0]); g.addColorStop(.5, C.sky[1]); g.addColorStop(.86, C.sky[2]); g.addColorStop(1, mist); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (look === "night") { c.fillStyle = "#f8eec2"; for (let i = 0; i < 70; i++) { c.globalAlpha = .25 + r() * .6; c.beginPath(); c.arc(r() * w, r() * y * .8, .7 + r() * 1.3, 0, 7); c.fill(); } c.globalAlpha = 1; }
    c.beginPath(); c.arc(w * .635, y - 176 * u, 27 * u, 0, 7); c.fillStyle = C.disc; c.fill(); if (look !== "night") { c.lineWidth = 2; c.strokeStyle = C.line; c.stroke(); }
    const pass = (n, tall, wide, up, edge, a) => { c.globalAlpha = a; const step = w / n; for (let i = -1; i <= n; i++) { const x = (i + .5) * step + (r() - .5) * step * .5, k = Math.abs(x / w - .5) * 2, hh = (tall * (.62 + r() * .5) * (.72 + k * .5)) * u; fold(c, C, x, y + 6 * u - up * u, step * wide, hh, (i + (n % 2)) % 2 ? "blue" : "green", (r() - .5) * 18 * u, { lines: a < 1 ? 1 : 3, edge }); } c.globalAlpha = 1; };
    const n = Math.max(4, Math.round(w / (118 * u))); pass(n, 128, 1.5, 0, 1.6, .55); [[.18, 150], [.47, 205], [.83, 138]].forEach(([k, up], i) => cloud(c, C, w * k, y - up * u, (118 - i * 14) * u, .95)); pass(n + 2, 84, 1.45, 0, 2.2, 1); pass(n + 5, 44, 1.5, 0, 2.2, 1);
    for (let i = 0; i < n + 3; i++) pine(c, C, (i + r()) * w / (n + 3), y - (12 + r() * 20) * u, (.42 + r() * .22) * u, r() < .5 ? 1 : -1);
    const m = c.createLinearGradient(0, y - 34 * u, 0, y + 2); m.addColorStop(0, mist + "00"); m.addColorStop(1, mist); c.fillStyle = m; c.fillRect(0, y - 34 * u, w, 36 * u); c.fillStyle = mist; c.fillRect(0, y, w, h - y);
  }
  window.BJLand = { DAY, NIGHT, DUSK, SNOW, BAMBOO, SPRING, DESERT, fold, pine, cloud, view };
})();
