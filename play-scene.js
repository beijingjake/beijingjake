/* Dragon Gate: the picture. A stepped waterfall in the blue-and-green landscape style, 青绿山水 qīnglǜ shānshuǐ,
   with the Dragon Gate, 龙门 lóngmén, at the top and Beijing Jake's carp (carp.js) at the bottom.

   const s = BJScene(canvas, { falls: 12, wide: false, tall: 2.7 })
     s.leap(big)     up one fall. Resolves when he's landed          s.slip()   tries, doesn't make it, comes back with a plaster on
     s.wash()        all the way back down to the river
     s.pass()        through the gate. Resolves when the dragon should appear
     s.reset(falls)  back to the bottom                              s.grow(n)  0 a plain carp, 1 whiskers, 2 horns as well
     s.cover(px, base)  how much of the bottom is hidden behind the question. base: also set the scale by it
     s.on(fn)        fn("leap" | "land" | "bonk" | "flop" | "gate")  s.stop()   gone for good

   High: the water never stops. Medium: it moves when he does. Low, or if your device asks for less motion: one still picture after another. */
(function () {
  "use strict";
  if (window.BJScene) return;
  const H = 100, TAU = Math.PI * 2, INK = "#0f1e46", X = window.BJFx, PARTS = window.BJCarp.PARTS;
  const { DAY, NIGHT, fold, pine, cloud } = window.BJLand;   /* land.js */
  const night = () => { try { return matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) { return false; } };
  const seeded = (n) => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out3 = (t) => 1 - Math.pow(1 - t, 3), back = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  const DRAWN = PARTS.map(p => ({ p, d: new Path2D(p.d), lines: (p.lines || []).map(l => new Path2D(l)) })), BODY = DRAWN.find(x => x.p.id === "body").d;

  /* ---------- the carp ---------- */
  function drawCarp(c, o) {
    const k = o.size / 200, line = (d, w, col, a) => { c.globalAlpha = a == null ? 1 : a; c.lineWidth = w; c.strokeStyle = col; c.stroke(d); c.globalAlpha = 1; };
    c.save(); c.translate(o.x, o.y); c.scale(o.flip ? -1 : 1, 1); c.rotate(o.rot || 0); c.scale(k * (o.sx || 1), k * (o.sy || 1)); c.translate(-108, -60); c.lineJoin = c.lineCap = "round";
    const wag = Math.sin(o.t * (o.fast ? 26 : 5)) * (o.fast ? .34 : .16);
    const turn = { tail: wag, pelvic: -wag * .5, fin: Math.sin(o.t * (o.fast ? 24 : 3.6) + 1) * (o.fast ? .4 : .16), dorsal: wag * .12, whisk1: Math.sin(o.t * 3 + 2) * .12, whisk2: Math.sin(o.t * 3) * .14 };
    DRAWN.forEach(({ p, d, lines }) => {
      const id = p.id; let g = 1;
      if (id === "whisk1" || id === "whisk2") g = o.whisk; else if (id === "horn" || id === "horn2" || id === "fang") g = o.horn; if (g <= .01) return;
      if (o.ouch && (id === "eyew" || id === "pupil" || id === "glint" || id === "brow")) return;
      c.save(); const pv = p.pivot || (id === "horn" ? [161, 34] : id === "horn2" ? [146, 28] : id === "fang" ? [172, 78] : null);
      if (pv && (turn[id] || g !== 1)) { c.translate(pv[0], pv[1]); if (turn[id]) c.rotate(turn[id]); if (g !== 1) c.scale(g, g); c.translate(-pv[0], -pv[1]); }
      if (p.whisker) { line(d, 7.4, INK); line(d, 2.6, "#fdf1de"); }
      else if (p.stroke) { if (id === "scales") line(BODY, 5.6, INK); line(d, p.width, p.stroke, p.alpha || 1); }
      else if (p.clip) { c.clip(BODY); c.fillStyle = p.fill; c.fill(d); }
      else { c.fillStyle = p.fill; c.fill(d); if (!p.bare) line(d, p.w || 5.6, INK); lines.forEach(l => line(l, 2.8, INK, .55)); }
      c.restore();
    });
    if (o.ouch) { c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.moveTo(152, 46); c.lineTo(166, 54); c.lineTo(152, 62); c.stroke(); }
    for (let i = 0; i < (o.plasters || 0); i++) { const q = [[92, 42, .5], [66, 66, -.4], [116, 82, .2]][i]; c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); [0, Math.PI / 2].forEach(a => { c.rotate(a); c.beginPath(); c.roundRect ? c.roundRect(-15, -5.5, 30, 11, 5) : c.rect(-15, -5.5, 30, 11); c.fillStyle = "#fff3d6"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }); c.restore(); }
    c.restore();
  }

  /* ---------- the landscape, piece by piece. The hills, pines and clouds are in land.js ---------- */
  /* one curl of water: rings inside rings, as on an old robe or a blue-and-white bowl */
  function curl(c, C, x, y, r) { [[1, 0], [.74, 1], [.5, 0], [.26, 2]].forEach(([k, i]) => { c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fillStyle = C.wave[i]; c.fill(); }); c.beginPath(); c.arc(x, y, r, Math.PI, TAU); c.lineWidth = 1.6; c.strokeStyle = C.line; c.stroke(); }

  /* 牌坊 páifāng: the Dragon Gate itself. (x, y) is the middle of its foot, 150 wide */
  function gate(c, C, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k || 1, k || 1); c.lineJoin = c.lineCap = "round"; const L = (w) => { c.lineWidth = w || 2.2; c.strokeStyle = C.ink; c.stroke(); };
    const post = (px, h, w) => { c.beginPath(); c.rect(px - w / 2, -h, w, h); c.fillStyle = C.red; c.fill(); L(); c.beginPath(); c.rect(px + w * .12, -h + 1, w * .3, h - 2); c.fillStyle = C.red2; c.fill(); c.beginPath(); c.moveTo(px - w * .95, 0); c.lineTo(px - w * .75, -10); c.lineTo(px + w * .75, -10); c.lineTo(px + w * .95, 0); c.closePath(); c.fillStyle = C.stone; c.fill(); L(); };
    const beam = (x0, x1, yy, h, col) => { c.beginPath(); c.rect(x0, yy, x1 - x0, h); c.fillStyle = col; c.fill(); L(); };
    const roof = (cx, yy, w, h) => {
      const d = new Path2D(); d.moveTo(cx - w / 2 - 7, yy - 7); d.quadraticCurveTo(cx - w / 2 + 3, yy + 1, cx - w / 2 + 10, yy); d.lineTo(cx + w / 2 - 10, yy); d.quadraticCurveTo(cx + w / 2 - 3, yy + 1, cx + w / 2 + 7, yy - 7); d.quadraticCurveTo(cx + w * .36, yy - h * .42, cx + w * .3, yy - h); d.lineTo(cx - w * .3, yy - h); d.quadraticCurveTo(cx - w * .36, yy - h * .42, cx - w / 2 - 7, yy - 7); d.closePath();
      c.fillStyle = C.roof; c.fill(d); c.save(); c.clip(d); c.strokeStyle = C.roof2; c.lineWidth = 1.7; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(cx + i * w * .034, yy - h); c.quadraticCurveTo(cx + i * w * .044, yy - h * .4, cx + i * w * .062, yy + 1); c.stroke(); } c.restore(); c.lineWidth = 2.4; c.strokeStyle = C.ink; c.stroke(d);
      c.beginPath(); c.rect(cx - w * .31, yy - h - 4, w * .62, 5); c.fillStyle = C.roof2; c.fill(); L(2);
      [-1, 1].forEach(s => { c.beginPath(); c.moveTo(cx + s * w * .31, yy - h - 1); c.quadraticCurveTo(cx + s * w * .37, yy - h - 4, cx + s * w * .35, yy - h - 11); c.quadraticCurveTo(cx + s * w * .3, yy - h - 9, cx + s * w * .27, yy - h - 3); c.closePath(); c.fillStyle = C.roof2; c.fill(); L(1.8); });
    };
    [-1, 1].forEach(s => { post(s * 69, 70, 8.5); beam(Math.min(s * 33, s * 73), Math.max(s * 33, s * 73), -66, 8, C.board); beam(Math.min(s * 33, s * 73), Math.max(s * 33, s * 73), -56, 6, C.red); roof(s * 54, -72, 48, 14); });
    [-1, 1].forEach(s => post(s * 32, 108, 10)); beam(-37, 37, -104, 9, C.board); beam(-37, 37, -70, 7, C.red); beam(-26, 26, -95, 25, C.board); c.strokeStyle = C.roof; c.lineWidth = 1.6; c.strokeRect(-23.5, -92.5, 47, 20); c.fillStyle = C.roof; c.font = '700 18px "BJ Kai","Kaiti SC",serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("龙门", 0, -82);
    c.fillStyle = C.roof; [-30, -18, -6, 6, 18, 30].forEach(i => { c.beginPath(); c.arc(i, -99.5, 1.7, 0, TAU); c.fill(); }); roof(0, -110, 92, 21); c.restore();
  }

  function Scene(canvas, opt) {
    const c = canvas.getContext("2d"), listeners = new Set(); opt = Object.assign({ falls: 12, tall: 2.7, wide: false, eye: .7 }, opt || {});
    let N = opt.falls, level = 0, W = 0, HH = 0, S = 1, dpr = 1, C = night() ? NIGHT : DAY, cam = 0, camTo = 0, time = 0, last = 0, raf = 0, dead = false, flash = 0, hidden = 0, base = 0; const tweens = new Set(), bits = [], tiles = new Map();
    const forget = () => { tiles.clear(); lips.clear(); row = null; };
    const tell = (w, d) => listeners.forEach(fn => { try { fn(w, d); } catch (e) {} });
    const pool = (i) => ({ x: i <= 0 || i >= N ? 0 : (i % 2 ? 13 : -13), y: -i * H });
    const fish = { x: 0, y: 0, rot: 0, flip: false, sx: 1, sy: 1, over: false, fast: false, ouch: false, plasters: 0, whisk: 0, horn: 0, gone: false, size: opt.fish || 66, under: 0 };
    function sit() { const p = pool(level); Object.assign(fish, { x: p.x, y: p.y, rot: 0, sx: 1, sy: 1, over: false, fast: false, ouch: false, under: 0, flip: level % 2 === 1 }); }
    const seenH = () => Math.max(60, HH - hidden), aim = (i) => (i >= N ? pool(N).y - 62 : pool(i).y - seenH() / S * (opt.eye - .5)) + hidden / 2 / S;   /* at the top, the whole gate fits */

    /* ---------- one level of cliffs, drawn once and kept ---------- */
    function tile(i) {
      if (tiles.has(i)) return tiles.get(i);
      const cv = document.createElement("canvas"), hh = Math.ceil(H * 2.5 * S * dpr); cv.width = Math.ceil(W * dpr); cv.height = hh; const t = cv.getContext("2d"), r = seeded(i * 7 + 3 + (opt.wide ? 40 : 0)), half = W / S / 2, p = pool(i);
      t.setTransform(S * dpr, 0, 0, S * dpr, cv.width / 2, hh * .74); t.translate(0, 0);   /* the pool's surface is 74% of the way down */
      const first = i <= 0;
      [-1, 1].forEach(s => {
        const inner = 47 + r() * 6, tall = 74 + r() * 34, reach = Math.max(0, half - inner);
        /* far ones first, tallest by the water, falling away to the edges */
        for (let k = Math.ceil(reach / 52); k >= 0; k--) { const at = inner + 24 + k * 50 + (r() - .5) * 16, fall = first ? clamp(1 - k * .1, .5, 1) : clamp(1 - k * (opt.wide ? .13 : .06), .34, 1); fold(t, C, p.x * .5 + s * at, 50 + r() * 10 - (opt.wide ? k * 5 : 0), 74 + r() * 26, (tall + 26 + r() * 26) * fall, (k + i) % 2 ? "blue" : "green", -s * (4 + r() * 10), { lines: 3 }); }
        for (let k = Math.ceil(reach / 60); k >= 0; k--) { const at = inner + 8 + k * 54 + (r() - .5) * 12; fold(t, C, p.x * .5 + s * at, 50, 56 + r() * 22, (40 + r() * 26) * clamp(1 - k * .07, .5, 1), (k + i) % 2 ? "green" : "blue", -s * (2 + r() * 8), { lines: 2 }); }
        const grow = first ? .8 : .52 + r() * .2; if ((i + (s > 0 ? 1 : 0)) % 2 === 0) pine(t, C, p.x * .5 + s * (inner + 17 + r() * 12), -34 - r() * 10, grow, -s); else if (opt.wide && half > 170) pine(t, C, s * (inner + 80 + r() * 20), -14, .56, s);
        fold(t, C, p.x + s * (inner + 2), 34, 40 + r() * 12, 33 + r() * 9, (i + (s > 0 ? 1 : 0)) % 2 ? "green" : "blue", -s * 4, { lines: 2 });
      });
      const m = t.createLinearGradient(0, 24, 0, 58); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)"); t.globalCompositeOperation = "destination-out"; t.fillStyle = m; t.fillRect(-half - 5, 24, half * 2 + 10, 90); t.globalCompositeOperation = "source-over";   /* the foot of the hills goes off into mist */
      const o = { cv, y: p.y - H * 2.5 * .74 }; tiles.set(i, o); return o;
    }

    /* ---------- the water ---------- */
    function curtain(i) {   /* from pool i + 1 down to pool i */
      const a = pool(i + 1), b = pool(i), w1 = 25, w2 = 31, y0 = a.y + 9, y1 = b.y + 4, at = (u, t) => [lerp(a.x + u * w1, b.x + u * w2, t) + Math.sin(t * 5 + u * 3 + i) * 1.2, lerp(y0, y1, t)];
      c.beginPath(); c.moveTo(...at(-1, 0)); for (let t = .2; t <= 1.01; t += .2) c.lineTo(...at(-1, t)); for (let t = 1; t >= -.01; t -= .2) c.lineTo(...at(1, t)); c.closePath(); c.fillStyle = C.water; c.fill(); c.lineWidth = 2.2; c.strokeStyle = C.line; c.lineCap = "round"; [-1, 1].forEach(u => { c.beginPath(); c.moveTo(...at(u, 0)); for (let t = .1; t <= 1.01; t += .1) c.lineTo(...at(u, t)); c.stroke(); });
      for (let k = 0; k < 13; k++) { const u = -.88 + k * .146, sp = .55 + (k * 7 % 5) * .09, ln = .16 + (k * 5 % 4) * .07; let t = (k * .381 + i * .23 + time * sp) % 1.3 - .15; const t1 = clamp(t + ln, 0, 1); t = clamp(t, 0, 1); if (t1 - t < .02) continue; c.beginPath(); c.moveTo(...at(u, t)); c.lineTo(...at(u, (t + t1) / 2)); c.lineTo(...at(u, t1)); c.lineWidth = 1.5 + (k % 3) * .9; c.strokeStyle = C.streak[k % 3]; c.stroke(); }
    }
    const PITCH = 17, RING = 10.5; let row = null;
    function strip() {   /* a row of curls as wide as the river, plus a bit to slide about in */
      if (row) return row; const n = Math.ceil(W / S / PITCH) + 6, cv = document.createElement("canvas"), k = S * dpr * 1.25; cv.width = Math.ceil(n * PITCH * k); cv.height = Math.ceil(24 * k); const t = cv.getContext("2d"); t.setTransform(k, 0, 0, k, 0, 0); for (let j = 0; j < n; j++) curl(t, C, PITCH * (j + .5), 12, RING); row = { cv, w: n * PITCH }; return row;
    }
    function waves(i, front) {
      const p = pool(i), sway = Math.sin(time * 1.5 + i * 1.7) * 2.6;
      if (i <= 0) {   /* the river itself, right across, and nearer waves are bigger */
        const o = strip(), end = cam + (HH / 2 - hidden) / S + 24; let y = p.y + (front ? 14 : 6), z = 1; if (!front) { c.fillStyle = C.wave[0]; c.fillRect(-W / S / 2 - 5, y - 2, W / S + 10, 30); }
        for (let q = 0; front ? y < end : q < 1; q++) { const s = sway * (q % 2 ? -1 : 1) * z + (q % 2 ? PITCH / 2 * z : 0) + p.x, lift = Math.sin(time * 1.9 + q * 1.3) * .9; if (front) { c.fillStyle = C.wave[0]; c.fillRect(-W / S / 2 - 5, y, W / S + 10, 26 * z); } c.drawImage(o.cv, s - o.w * z / 2, y - 12 * z + lift, o.w * z, 24 * z); y += 8.6 * z; z *= 1.07; }
        return;
      }
      if (!front) { c.beginPath(); c.ellipse(p.x, p.y + 6, 47, 13, 0, 0, TAU); c.fillStyle = C.wave[0]; c.fill(); for (let x = -2; x <= 2; x++) curl(c, C, p.x + x * PITCH + sway, p.y + 7 + Math.sin(time * 2 + x) * .7, RING); return; }
      for (let q = 0; q < 2; q++) for (let x = -2.5 + q * .5; x <= 2.5 - q * .5; x++) curl(c, C, p.x + x * PITCH - sway * (q % 2 ? -1 : 1), p.y + 14 + q * 8.5 + Math.sin(time * 2.2 + x * 9 + q) * .8, RING);
    }
    /* the stones that hold each pool in, either side of where it spills over */
    const lips = new Map();
    function lip(i) {
      if (lips.has(i)) return lips.get(i); const cv = document.createElement("canvas"), k = S * dpr, t = cv.getContext("2d"), r = seeded(i * 13 + 5), p = pool(i); cv.width = Math.ceil(160 * k); cv.height = Math.ceil(60 * k); t.setTransform(k, 0, 0, k, 80 * k, 0);
      [-1, 1].forEach(s => { fold(t, C, s * 63, 58, 44, 44 + r() * 8, (i + (s > 0 ? 1 : 0)) % 2 ? "blue" : "green", -s * 6, { lines: 2 }); fold(t, C, s * 47.5, 56, 27, 30 + r() * 6, (i + (s > 0 ? 1 : 0)) % 2 ? "green" : "blue", -s * 3, { lines: 1 }); });
      const m = t.createLinearGradient(0, 38, 0, 58); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)"); t.globalCompositeOperation = "destination-out"; t.fillStyle = m; t.fillRect(-80, 38, 160, 30); const o = { cv, x: p.x - 80, y: p.y - 6 }; lips.set(i, o); return o;
    }
    function foam(i) { const p = pool(i); c.fillStyle = "#ffffff"; for (let k = 0; k < 9; k++) { const x = p.x - 30 + k * 7.5, r = 4.2 + (k % 3) * 1.4 + Math.sin(time * 7 + k * 2) * 1.1; c.beginPath(); c.arc(x, p.y + 1 + (k % 2) * 2, r, 0, TAU); c.fill(); } }

    /* ---------- splashes, petals, loose scales ---------- */
    function splash(x, y, n, up) { if (!X.moves()) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.9, v = (60 + Math.random() * 130) * (up || 1); bits.push({ k: "drop", x: x + (Math.random() - .5) * 26, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.4 + Math.random() * 2.8, life: 1 }); } }
    function shed(x, y) { if (!X.moves()) return; bits.push({ k: "scale", x, y, vx: (Math.random() - .5) * 60, vy: -120, r: 8, a: 0, life: 1.6 }); }
    function petals(x, y, n) { if (!X.rich()) return; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 60 + Math.random() * 170; bits.push({ k: "petal", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.6 + Math.random() * 3, a: Math.random() * 6, life: 2.2, col: ["#dd4431", "#f0634a", "#fbb84a"][i % 3] }); } }
    function fire(x, y) { if (!X.rich()) return; for (let i = 0; i < 3; i++) bits.push({ k: "fire", x: x + (Math.random() - .5) * 8, y: y + Math.random() * 8, vx: (Math.random() - .5) * 30, vy: 30 + Math.random() * 50, r: 4 + Math.random() * 5, life: .55, col: ["#dd4431", "#f3843f", "#fbc65f"][i % 3] }); }
    function moveBits(dt) { for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; } const soft = b.k === "petal" || b.k === "scale"; b.vy += (soft ? 130 : b.k === "fire" ? -40 : 420) * dt; if (soft) { b.vx *= 1 - dt * 1.4; b.vy = Math.min(b.vy, 62); b.a += dt * 5; b.x += Math.sin(b.a) * 14 * dt; } b.x += b.vx * dt; b.y += b.vy * dt; } }
    function drawBits() {
      bits.forEach(b => {
        if (b.k === "drop") { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = C.wave[0]; c.stroke(); return; }
        c.save(); c.globalAlpha = clamp(b.life * 2, 0, 1); c.translate(b.x, b.y); c.rotate(b.a || 0);
        if (b.k === "fire") { c.beginPath(); c.arc(0, 0, b.r * clamp(b.life * 2, .2, 1), 0, TAU); c.fillStyle = b.col; c.fill(); }
        else if (b.k === "petal") { c.beginPath(); c.moveTo(-b.r, 0); c.quadraticCurveTo(0, -b.r, b.r, 0); c.quadraticCurveTo(0, b.r, -b.r, 0); c.fillStyle = b.col; c.fill(); }
        else { c.beginPath(); c.arc(0, 0, b.r, 0, Math.PI); c.quadraticCurveTo(0, -b.r * .8, b.r, 0); c.fillStyle = "#f0634a"; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
        c.restore();
      });
    }

    /* ---------- the whole picture ---------- */
    const FAR = (() => { const r = seeded(99), a = []; for (let i = 0; i < 64; i++) a.push({ x: (r() - .5) * 2, y: i * 30 + r() * 20, w: 90 + r() * 110, h: 70 + r() * 90, t: r() > .5 ? 0 : 1 }); return a; })();
    const CLOUDS = (() => { const r = seeded(41), a = []; for (let i = 0; i < 52; i++) a.push({ x: r(), y: 60 + i * 74 + r() * 40, w: 80 + r() * 90, v: 1.5 + r() * 3 }); return a; })();
    function draw() {
      const view = HH / S, half = W / S / 2, top = cam - view / 2, bottom = cam + view / 2 - Math.max(0, hidden - 12) / S, topY = -N * H - 160;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* the sky warms up as he climbs */
      const g = c.createLinearGradient(0, 0, 0, HH), up = (y) => { const t = clamp(y / topY, 0, 1) * (C.sky.length - 1), i = Math.min(C.sky.length - 2, Math.floor(t)); return mix(C.sky[i], C.sky[i + 1], t - i); }; g.addColorStop(0, up(top)); g.addColorStop(1, up(bottom)); c.fillStyle = g; c.fillRect(0, 0, W, HH);
      c.setTransform(S * dpr, 0, 0, S * dpr, W / 2 * dpr, HH / 2 * dpr); c.translate(0, -cam);
      const pg = pool(N); /* the sun, or the moon, rising behind the gate */
      c.beginPath(); c.arc(pg.x, pg.y - 84 + (cam - aim(N)) * -.12, 66, 0, TAU); c.fillStyle = C.disc; c.fill();
      if (C === NIGHT) { c.fillStyle = "#f5f0d0"; for (let i = 0; i < 60; i++) { const x = ((i * 97.3) % 1000) / 1000 * half * 2 - half, y = topY + ((i * 53.7) % 100) / 100 * (N * H * .8 + 100); if (y < bottom && y > top) { c.globalAlpha = .3 + .5 * Math.abs(Math.sin(time * .8 + i)); c.fillRect(x, y, 1.5, 1.5); } } c.globalAlpha = 1; }
      /* far mountains drift slower than near ones */
      const d1 = cam * .72; FAR.forEach(m => { if (!opt.wide && m.y > N * H * .28 + 50) return; const y = -m.y * (opt.wide ? .55 : 1) + 70 + d1 - 0; if (y - m.h > bottom || y < top) return; const x = m.x * (half + 30); c.beginPath(); c.moveTo(x - m.w, y); c.bezierCurveTo(x - m.w * .6, y - m.h * .5, x - m.w * .25, y - m.h, x, y - m.h); c.bezierCurveTo(x + m.w * .3, y - m.h * .98, x + m.w * .55, y - m.h * .4, x + m.w, y); c.closePath(); const q = c.createLinearGradient(0, y - m.h, 0, y); q.addColorStop(0, C.far[m.t]); q.addColorStop(1, C.far[m.t] + "00"); c.fillStyle = q; c.fill(); });
      const d2 = cam * .45; CLOUDS.forEach(k => { const y = -k.y + d2; if (y - 60 > bottom || y + 20 < top) return; const span = half * 2 + k.w * 2, x = ((k.x * span + time * k.v) % span) - half - k.w; cloud(c, C, x, y, k.w, .95); });
      /* the falls, top to bottom, nearest last */
      const hi = Math.min(N, Math.ceil(-top / H) + 1), lo = Math.max(0, Math.floor(-bottom / H) - 1), put = (o) => { c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(o.cv, 0, Math.round(((o.y - cam) * S + HH / 2) * dpr) / dpr, W, o.cv.height / dpr); c.restore(); };
      if (tiles.size > 9) [tiles, lips].forEach(m => m.forEach((v, k) => { if (k < lo - 1 || k > hi + 1) m.delete(k); }));   /* only the ones near him are kept */
      const home = fish.over ? -9 : Math.round(-fish.under / H);
      for (let i = hi; i >= lo; i--) {
        if (i === N) { put(tile(N)); const p = pool(N); gate(c, C, p.x, p.y + 4, 1); cloud(c, C, p.x - 92, p.y - 2, 74); cloud(c, C, p.x + 96, p.y + 4, 80); } else { put(tile(i)); }
        if (i < N) foam(i);
        waves(i, false); if (!fish.gone && !fish.over && i === home) paint(); if (i > 0) curtain(i - 1); waves(i, true); if (i > 0) { const o = lip(i); c.drawImage(o.cv, o.x, o.y, 160, 60); }
      }
      if (!fish.gone && fish.over) paint(); drawBits();
      if (flash > 0) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = flash; c.fillStyle = "#fffdf3"; c.fillRect(0, 0, W, HH); c.globalAlpha = 1; }
    }
    function paint() { const idle = !fish.over && !fish.fast && !fish.ouch; drawCarp(c, Object.assign({}, fish, { t: time, y: fish.y - 1 + (idle ? Math.sin(time * 2.1) * 1.7 : 0), rot: fish.rot + (idle ? Math.sin(time * 1.6) * .05 - .07 : 0) })); }
    const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = hex(a), q = hex(b); return "rgb(" + p.map((v, i) => Math.round(lerp(v, q[i], t))).join(",") + ")"; };

    /* ---------- time ---------- */
    function tick(now) {
      raf = 0; if (dead) return; const still = !tweens.size && !bits.length && Math.abs(camTo - cam) < .3;
      if (still && now - last < 26) { wake(); return; }   /* just the water moving: half as many pictures, to go easy on the battery */
      const gap = now - last, dt = Math.min(.05, gap / 1000 || .016); last = now; time += dt; pace(gap, still);
      tweens.forEach(t => { t.at += dt * 1000; const k = Math.min(1, t.at / t.ms); t.fn(t.ease ? t.ease(k) : k); if (k >= 1) { tweens.delete(t); t.done(); } });
      cam += (camTo - cam) * (1 - Math.exp(-dt * 4.6)); moveBits(dt); draw(); if (awake()) wake();
    }
    /* A slow phone gets a slightly softer picture rather than a jerky one, and if that isn't enough the water stops between leaps */
    let cap = 2, slow = 0, seen = 0; function pace(gap, still) { if (gap > 250) return; slow += gap; if (++seen < 40) return; const avg = slow / seen; slow = seen = 0; if (avg < (still ? 44 : 30)) return; if (cap > 1) { cap = cap > 1.5 ? 1.5 : 1; W = 0; size(true); } else tired = true; }
    let tired = false; const awake = () => !opt.still && !document.hidden && X.moves() && (tweens.size || bits.length || Math.abs(camTo - cam) > .3 || (X.rich() && !paused && !tired)); let paused = false;
    function wake() { if (!raf && !dead) { raf = requestAnimationFrame(tick); } }
    function once() { if (dead) return; if (X.moves() && !opt.still) { last = performance.now(); wake(); } else { cam = camTo; draw(); } }
    const run = (ms, fn, ease) => new Promise(done => { if (!X.moves() || document.hidden) { fn(1); done(); return; } tweens.add({ at: 0, ms, fn, ease, done }); if (!raf) { last = performance.now(); wake(); } });
    const pause = (ms) => new Promise(r => setTimeout(r, ms));

    /* ---------- what he can do ---------- */
    function arc(a, b, lift, to) { return (t) => { const e = to == null ? t : t * to, y = lerp(a.y, b.y, e) - lift * 4 * e * (1 - e), x = lerp(a.x, b.x, e), v = (b.y - a.y) - lift * 4 * (1 - 2 * e), vx = Math.abs(b.x - a.x) + 26; fish.x = x; fish.y = y; fish.rot = Math.atan2(v, vx); return e; }; }
    async function leap(big) {
      const a = pool(level), b = pool(level + 1), lift = big ? 66 : 52, go = arc(a, b, lift), top = .5 + H / (8 * lift); fish.flip = b.x < a.x || (b.x === a.x && fish.flip);
      await run(110, t => { fish.sy = 1 - .16 * Math.sin(Math.PI * t * .5); fish.sx = 1 + .1 * Math.sin(Math.PI * t * .5); fish.y = a.y + 6 * t; });
      tell("leap"); splash(a.x, a.y, big ? 16 : 10); fish.over = true; fish.fast = true; fish.sy = .93; fish.sx = 1.07; let moved = false;
      await run(big ? 640 : 580, t => { go(t); if (t > .22 && !moved) { moved = true; camTo = aim(level + 1); } if (t > top && fish.over) { fish.over = false; fish.under = b.y; } });
      level++; fish.under = b.y; splash(b.x, b.y, big ? 26 : 16, big ? 1.25 : 1); tell("land", { big }); const r0 = fish.rot;
      camTo = aim(level); await run(300, t => { fish.rot = lerp(r0, 0, out3(t)); fish.y = b.y + Math.sin(Math.PI * Math.min(1, t * 1.15)) * 13 * (1 - t); fish.sx = lerp(1.07, 1, t); fish.sy = lerp(.93, 1, t); });
      const flip = fish.flip; sit(); fish.under = b.y; fish.flip = level % 2 === 1; if (flip !== fish.flip && X.moves()) { fish.sx = .2; run(150, t => { fish.sx = lerp(.2, 1, t); }); } once();
    }
    async function slip(keep) {
      const a = pool(level), b = pool(level + 1), go = arc(a, b, 30, .5); fish.flip = b.x < a.x || (b.x === a.x && fish.flip);
      await run(110, t => { fish.sy = 1 - .16 * t; fish.y = a.y + 6 * t; }); tell("leap"); splash(a.x, a.y, 8); fish.over = true; fish.fast = true;
      await run(330, go, out3); const from = { x: fish.x, y: fish.y, rot: fish.rot }; fish.ouch = true; tell("bonk"); splash(from.x, from.y - 10, 12, .7); if (!keep) { shed(from.x, from.y); fish.plasters = Math.min(3, fish.plasters + 1); }
      await run(120, t => { fish.x = from.x + Math.sin(t * 20) * 3; });
      await run(460, t => { fish.x = lerp(from.x, a.x, t); fish.y = lerp(from.y, a.y, t * t); fish.rot = from.rot + (fish.flip ? -1 : 1) * t * 4.6; });
      splash(a.x, a.y, 24, 1.2); tell("flop"); fish.over = false; fish.fast = false; fish.under = a.y; fish.rot = 0; await run(380, t => { fish.y = a.y + Math.sin(Math.PI * t) * 12; fish.rot = (1 - t) * .5; }); sit(); fish.under = a.y; once();
    }
    async function wash() {   /* the last few falls at the top, then the last few at the bottom. The ones in between go past too fast to miss */
      if (!X.moves()) { level = 0; sit(); once(); return; }
      const down = (n, ms, ease) => { const a = { x: fish.x, y: fish.y }, r = fish.rot, c0 = cam; return run(ms, t => { const e = ease(t); fish.y = a.y + n * H * e; fish.x = a.x * (1 - t) + Math.sin(t * 8) * 7; fish.rot = r + t * n * 2.6; cam = camTo = c0 + n * H * e; if (X.rich() && Math.random() < .3) splash(fish.x, fish.y - 12, 1, .6); }); };
      fish.over = true; fish.fast = true; fish.ouch = true; tell("leap"); const top = Math.min(level, 3); if (level > 0) await down(top, 260 + top * 150, t => t * t);
      if (level > 6) { level = 3; const p = pool(3); fish.x = p.x; fish.y = p.y; cam = camTo = aim(3); await down(3, 380, t => t); } else if (level > 3) { const n = level - 3; await down(n, n * 120, t => t); }
      level = 0; const p = pool(0); fish.x = p.x; fish.y = p.y; splash(p.x, p.y, 34, 1.5); tell("flop"); fish.over = false; fish.fast = false; fish.rot = 0; camTo = aim(0); await run(420, t => { fish.y = p.y + Math.sin(Math.PI * t) * 14; fish.rot = (1 - t) * .5; }); sit(); once();
    }
    async function pass() {
      const a = pool(N), up = { x: a.x, y: a.y - 62 }; fish.flip = false; camTo = aim(N);
      if (!X.moves()) { fish.gone = true; once(); tell("gate"); return; }
      await run(140, t => { fish.sy = 1 - .2 * t; fish.y = a.y + 7 * t; }); tell("leap"); splash(a.x, a.y, 22, 1.2); fish.over = true; fish.fast = true;
      await run(620, t => { const e = out3(t); fish.x = lerp(a.x, up.x, e); fish.y = lerp(a.y, up.y, e); fish.rot = lerp(-1.35, -.5, t); fire(fish.x - Math.cos(fish.rot) * 26, fish.y - Math.sin(fish.rot) * 26); const s = 1 + t * .25; fish.sx = fish.sy = s; });
      tell("gate"); run(620, t => { flash = t < .25 ? t * 4 : 1 - (t - .25) / .75; if (t > .24) fish.gone = true; if (t >= 1) flash = 0; }); await pause(190); petals(up.x, up.y, 60); splash(a.x, a.y, 14);
    }
    function grow(n, quick) { const from = { w: fish.whisk, h: fish.horn }, to = { w: n > 0 ? 1 : 0, h: n > 1 ? 1 : 0 }; if (quick) { fish.whisk = to.w; fish.horn = to.h; once(); return Promise.resolve(); } return run(560, t => { const e = t <= 0 ? 0 : back(t); fish.whisk = from.w + (to.w - from.w) * e; fish.horn = from.h + (to.h - from.h) * e; }); }
    function reset(falls) { if (falls) N = falls; level = 0; tweens.clear(); bits.length = 0; flash = 0; Object.assign(fish, { gone: false, plasters: 0, whisk: 0, horn: 0 }); sit(); forget(); camTo = cam = aim(0); once(); }

    function size(same) {
      const r = opt.box ? { width: opt.box[0], height: opt.box[1] } : canvas.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h) return; const q = opt.box ? 1 : Math.min(cap, window.devicePixelRatio || 1); if (w === W && h === HH && q === dpr) return;
      W = w; HH = h; dpr = q; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); S = opt.wide ? HH / (opt.tall * H) : Math.max((HH - base) / (opt.tall * H), W / 420); forget(); if (same !== true) camTo = cam = aim(level); draw(); once();
    }
    const ro = !opt.still && "ResizeObserver" in window ? new ResizeObserver(size) : null; if (ro) ro.observe(canvas); else if (!opt.still) addEventListener("resize", size);
    const theme = () => { C = night() ? NIGHT : DAY; forget(); once(); if (!X.moves()) draw(); }; let mq = null; try { mq = matchMedia("(prefers-color-scheme: dark)"); mq.addEventListener("change", theme); } catch (e) {}
    const shown = () => { if (!document.hidden) once(); }; document.addEventListener("visibilitychange", shown); const off = X.on(() => { once(); if (!X.moves()) draw(); });
    try { document.fonts.load('700 18px "BJ Kai"', "龙门").then(() => { forget(); if (W) once(); }); } catch (e) {}
    sit(); size();
    return {
      leap, slip, wash, pass, grow, reset, size, petals: (n) => petals(fish.x, fish.y - 20, n || 24), on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
      cover: (px, b) => { hidden = Math.max(0, Math.min(HH ? HH - 60 : px, px || 0)); if (b != null && b !== base) { base = b; W = 0; size(); } camTo = aim(level); if (!X.moves()) { cam = camTo; draw(); } else once(); },
      get level() { return level; }, get scale() { return S; }, view: () => ({ w: W, h: HH, hidden }), get falls() { return N; }, pause: (v) => { paused = !!v; if (!v) once(); }, plasters: (n) => { fish.plasters = n; once(); },
      at: (o) => { Object.assign(fish, o); time = 1.3; for (let i = 0; i < 16; i++) { const r = seeded(i + 3); bits.push({ k: "drop", x: fish.x + (r() - .5) * 90, y: fish.y + 34 + r() * 70, vx: 0, vy: 0, r: 2 + r() * 4, life: 1 }); } draw(); },   /* a still picture with him wherever you like */
      /* a still picture at the gate, with him in it (for the picture you can share) */
      pose: (o, fires) => { level = N; sit(); Object.assign(fish, o); cam = camTo = aim(N); time = 1.3; const r = seeded(5); for (let i = 0; i < (fires || 0) * 4; i++) { const k = i / ((fires || 1) * 4); bits.push({ k: "fire", x: fish.x - Math.cos(fish.rot) * (30 + k * 42) + (r() - .5) * 14, y: fish.y - Math.sin(fish.rot) * (30 + k * 42) + (r() - .5) * 14 + k * 10, vx: 0, vy: 0, r: 12 - k * 8, life: 1, col: ["#dd4431", "#f3843f", "#fbc65f"][i % 3] }); } for (let i = 0; i < 46; i++) bits.push({ k: "petal", x: (r() - .5) * 230, y: pool(N).y - 180 + r() * 200, r: 3 + r() * 3, a: r() * 6, life: 1, vx: 0, vy: 0, col: ["#dd4431", "#f0634a", "#fbb84a"][i % 3] }); draw(); },
      /* where he is on the screen, for words that pop up beside him */
      spot: () => ({ x: fish.x * S + W / 2, y: (fish.y - cam) * S + HH / 2 }),
      stop: () => { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", shown); off(); try { mq.removeEventListener("change", theme); } catch (e) {} }
    };
  }
  window.BJScene = Scene; Scene.gate = gate; Scene.carp = drawCarp; Scene.DAY = DAY; Scene.fold = fold; Scene.cloud = cloud; Scene.curl = curl;
})();
