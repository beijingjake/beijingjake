/* Wrong Door: the picture, in 3D. A small engine of its own (WebGL, no libraries): a green field, a red palace wall with four paper doors in it,
   and a runner in a Chinese school tracksuit, seen from behind.

   const s = BJRun3D(canvas, back, { look: "day" })     back: a second canvas behind this one, for the sky and the hills
     s.next([word × 4], secs)   the next wall comes up, that many seconds away. word: { zh, syl: ["huǒ", "chē"], py }
     s.lane(0 to 3)             which door he's making for            s.sprint(true)
     s.go(ok, how, right)       call it from the "door" event: straight through, or "wall" | "panda" | "mud". Resolves when he's running again
     s.home()                   the last wall's behind him: he stops, turns round and waves
     s.signs()                  where the four doors are on the screen: [{ x, y, w }]    s.him()  where he is
     s.score(n)                 the number on his back                s.pal(fn)          another runner beside him (a friend's go, played back)
     s.on(fn)                   fn("step" | "door" | "rip" | "thud" | "boing" | "splat" | "up" | "wall")
     s.pause(b)  s.reset()  s.stop()  s.look(name)
     s.cover(k)                 how much of the bottom is behind a panel, 0 to 1: he moves up out of the way
     s.showOff(words)           plays by itself, for the top of the page
     s.tick(seconds)            move on by hand, for the tests and for pictures */
(function () {
  "use strict";
  if (window.BJRun3D) return;
  const TAU = Math.PI * 2, LW = 1.36, DW = 1.14, DH = 2.15, FAR = 34, X = window.BJFx, L = window.BJLand;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - Math.pow(1 - t, 3), back = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  const seeded = (n) => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  /* dark: how much of the light is left on the shaded side */
  const LOOKS = {
    day:  { hills: "day", mist: "#fbeccb", g1: "#6fbf8b", g2: "#5fb07d", line: "#ffffff", ink: "#14234a", dark: .8, tint: "#ffffff", shadow: [.05, .2, .2, .3] },
    dusk: { hills: "dusk", mist: "#ffd3a6", g1: "#7db274", g2: "#6da267", line: "#fff3dc", ink: "#2a1f45", dark: .72, tint: "#ffe6cc", shadow: [.16, .1, .24, .34] },
    snow: { hills: "snow", mist: "#eef3fc", g1: "#f4f8ff", g2: "#e6eef9", line: "#8fb3e8", ink: "#14234a", dark: .84, tint: "#ffffff", shadow: [.2, .3, .55, .26], snow: true },
    night: { hills: "night", mist: "#2f6457", g1: "#1f6a50", g2: "#1a5d46", line: "#cfe6d8", ink: "#071a26", dark: .66, tint: "#cfdcf0", shadow: [.0, .06, .08, .45], stars: true }
  };

  /* ================= matrices: 16 numbers, a column at a time ================= */
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], S = (x, y, z) => [x, 0, 0, 0, 0, y == null ? x : y, 0, 0, 0, 0, z == null ? x : z, 0, 0, 0, 0, 1];
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  const chain = (...m) => m.reduce(mul), at = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function lens(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function aim(eye, to) { const z = norm([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; }

  /* ================= shapes ================= */
  function lathe(rows, seg) {   /* rows: [radius, height, how far the surface leans up] from the bottom to the top */
    const p = [], n = [], f = []; rows.forEach(([r, y, ny]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, k = Math.sqrt(Math.max(0, 1 - ny * ny)); p.push([Math.cos(a) * r, y, Math.sin(a) * r]); n.push([Math.cos(a) * k, ny, Math.sin(a) * k]); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; f.push([a, b, a + 1], [b, b + 1, a + 1]); } return { p, n, f };
  }
  const ball = (r, seg, from, to) => { const rows = [], N = Math.max(4, Math.round((seg || 12) * .6)); from = from == null ? -1 : from; to = to == null ? 1 : to; for (let i = 0; i <= N; i++) { const a = mix(Math.asin(from), Math.asin(to), i / N); rows.push([Math.cos(a) * r, Math.sin(a) * r, Math.sin(a)]); } return lathe(rows, seg || 12); };
  const pill = (r0, r1, h, seg) => { const rows = []; for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI / 2; rows.push([Math.cos(a) * r0, Math.sin(a) * r0, Math.sin(a)]); } for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; rows.push([Math.cos(a) * r1, h + Math.sin(a) * r1, Math.sin(a)]); } return lathe(rows, seg || 9); };
  const tube = (r0, r1, h, seg) => lathe([[0, 0, -1], [r0, 0, -1], [r0, 0, 0], [r1, h, 0], [r1, h, 1], [0, h, 1]], seg || 9);
  function box(w, h, d) { const p = [], n = [], f = [], q = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]; q.forEach(N => { const u = Math.abs(N[1]) ? [1, 0, 0] : [0, 1, 0], v = cross(N, u), b = p.length; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { p.push([0, 1, 2].map(k => (N[k] + u[k] * i + v[k] * j) / 2 * [w, h, d][k])); n.push(N); }); f.push([b, b + 1, b + 2], [b, b + 2, b + 3]); }); return { p, n, f }; }
  function slab(pts, d) { const p = [], n = [], f = [], N = pts.length, tri = ears(pts); [1, -1].forEach(s => { const b = p.length; pts.forEach(q => { p.push([q[0], q[1], s * d / 2]); n.push([0, 0, s]); }); tri.forEach(t => f.push(s > 0 ? [b + t[0], b + t[1], b + t[2]] : [b + t[0], b + t[2], b + t[1]])); }); for (let i = 0; i < N; i++) { const a = pts[i], c = pts[(i + 1) % N], m = norm([c[1] - a[1], a[0] - c[0], 0]), b = p.length; p.push([a[0], a[1], d / 2], [c[0], c[1], d / 2], [c[0], c[1], -d / 2], [a[0], a[1], -d / 2]); for (let k = 0; k < 4; k++) n.push(m); f.push([b, b + 2, b + 1], [b, b + 3, b + 2]); } return { p, n, f }; }
  function ears(P) { const idx = P.map((_, i) => i), res = []; const area = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let guard = 200; while (idx.length > 3 && guard--) { for (let i = 0; i < idx.length; i++) { const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]; if (area(a, b, c) <= 0) continue; if (idx.some(k => k !== a && k !== b && k !== c && area(a, b, k) >= 0 && area(b, c, k) >= 0 && area(c, a, k) >= 0)) continue; res.push([a, b, c]); idx.splice(i, 1); break; } } if (idx.length === 3) res.push(idx.slice()); return res; }

  /* several shapes baked into one: position, normal, the normal the outline follows, colour */
  function bake(list) {
    const v = [], ix = []; let base = 0;
    list.forEach(([g, m, col]) => {
      m = m || T(0, 0, 0); const c = typeof col === "string" ? rgb(col) : col, flip = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;
      const P = g.p.map(p => at(m, p)), N = g.n.map(n => { const k = [m[0], m[1], m[2]], l = [m[4], m[5], m[6]], j = [m[8], m[9], m[10]], a = dot(k, k), b = dot(l, l), d = dot(j, j); return norm([0, 1, 2].map(i => k[i] * n[0] / a + l[i] * n[1] / b + j[i] * n[2] / d)); });
      const by = new Map(), key = (p) => p.slice(0, 3).map(x => Math.round(x * 800)).join(); P.forEach((p, i) => { const k = key(p), o = by.get(k) || [0, 0, 0]; if (!by.has(k)) by.set(k, o); o[0] += N[i][0]; o[1] += N[i][1]; o[2] += N[i][2]; });
      P.forEach((p, i) => { const s = norm(by.get(key(p))); v.push(p[0], p[1], p[2], N[i][0], N[i][1], N[i][2], s[0], s[1], s[2], c[0], c[1], c[2]); }); g.f.forEach(f => ix.push(base + f[0], base + f[flip ? 2 : 1], base + f[flip ? 1 : 2])); base += P.length;
    });
    return { v: new Float32Array(v), i: base > 65535 ? null : new Uint16Array(ix), n: ix.length };
  }

  /* ================= who and what ================= */
  const SKIN = "#f5cfae", INK = "#14234a", KIT = { blue: ["#3f66cf", "#ffffff", "#fbc45f"], red: ["#e0533f", "#ffffff", "#8599e0"], mud: ["#7a5234", "#8a6040", "#7a5234"] };
  /* every part of the runner hangs from a joint, with that joint at 0,0,0 */
  function runner(kit) {
    const [A, W, H] = KIT[kit], mud = kit === "mud", skin = mud ? "#9c7350" : SKIN, hair = mud ? "#5d3d26" : "#3a2b33", red = mud ? "#6d472c" : "#d6281e", shoe = mud ? "#6a452b" : "#ffffff";
    return {
      body: bake([[pill(.2, .235, .36, 12), chain(T(0, .1, 0), S(1.12, 1, .82)), A], [pill(.236, .2, .1, 12), chain(T(0, .47, 0), S(1.1, .9, .84)), W], [tube(.21, .2, .1, 12), chain(T(0, -.02, 0), S(1.1, 1, .84)), A], [tube(.075, .08, .1, 8), T(0, .62, 0), skin], [tube(.13, .11, .07, 10), T(0, .6, 0), A]]),
      bib: null,
      head: bake([[ball(.215, 14), T(0, .2, 0), skin], [ball(.05, 8), chain(T(-.215, .19, .01), S(.6, 1, 1)), skin], [ball(.05, 8), chain(T(.215, .19, .01), S(.6, 1, 1)), skin], [ball(.222, 14, -.6, .6), T(0, .2, .046), hair],
        [ball(.262, 16, .02, 1), T(0, .232, 0), H], [tube(.285, .278, .045, 16), T(0, .215, 0), H], [box(.06, .035, .46), chain(T(0, .492, 0), S(1, 1, .7)), W],
        [ball(.03, 8), chain(T(-.082, .185, -.2), S(.8, 1.35, .5)), INK], [ball(.03, 8), chain(T(.082, .185, -.2), S(.8, 1.35, .5)), INK], [ball(.036, 8), chain(T(-.135, .12, -.172), S(1, .6, .4)), mud ? skin : "#f3a08c"], [ball(.036, 8), chain(T(.135, .12, -.172), S(1, .6, .4)), mud ? skin : "#f3a08c"],
        [slab([[-.075, 0], [-.05, -.045], [0, -.064], [.05, -.045], [.075, 0]], .03), chain(T(0, .115, -.2), RX(-.24)), mud ? "#4a2f1d" : "#8c2b2b"]]),
      arm: bake([[pill(.076, .088, .23, 9), T(0, -.23, 0), A], [tube(.09, .09, .05, 9), T(0, -.16, 0), W]]),
      hand: bake([[pill(.06, .074, .17, 9), T(0, -.18, 0), A], [ball(.062, 9), T(0, -.27, 0), skin]]),
      leg: bake([[pill(.1, .118, .3, 9), T(0, -.31, 0), A], [box(.012, .34, .07), T(.112, -.16, 0), W], [box(.012, .34, .07), T(-.112, -.16, 0), W]]),
      shin: bake([[pill(.078, .1, .27, 9), T(0, -.29, 0), A], [box(.012, .28, .06), T(.09, -.15, 0), W], [box(.012, .28, .06), T(-.09, -.15, 0), W], [tube(.084, .08, .04, 9), T(0, -.35, 0), W], [pill(.068, .062, .13, 8), chain(T(0, -.405, .055), RX(-Math.PI / 2), S(1, 1, .8)), shoe], [box(.13, .035, .26), T(0, -.455, -.03), red]])
    };
  }
  const flowerOn = () => bake([[tube(.05, .05, .03, 8), chain(T(0, 0, -.03), RX(Math.PI / 2)), "#fbc45f"]].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => [ball(.06, 8), chain(RZ(i / 8 * TAU), T(0, .085, 0), S(1, 1, .45)), i % 2 ? "#d6281e" : "#ec4738"]), [[slab([[-.05, 0], [.0, 0], [-.05, -.26], [-.1, -.2]], .015), T(-.01, -.08, .02), "#d6281e"], [slab([[0, 0], [.05, 0], [.1, -.2], [.05, -.26]], .015), T(.01, -.08, .02), "#d6281e"]]));
  const panda = () => bake([[ball(.78, 18), chain(T(0, .74, 0), S(1, .98, .9)), "#ffffff"], [ball(.5, 16), T(0, 1.68, .06), "#ffffff"], [ball(.17, 10), T(-.4, 2.1, 0), INK], [ball(.17, 10), T(.4, 2.1, 0), INK], [ball(.13, 10), chain(T(-.19, 1.74, .47), RZ(.5), S(.85, 1.25, .5)), INK], [ball(.13, 10), chain(T(.19, 1.74, .47), RZ(-.5), S(.85, 1.25, .5)), INK], [ball(.045, 8), T(-.17, 1.77, .55), "#ffffff"], [ball(.045, 8), T(.17, 1.77, .55), "#ffffff"], [ball(.07, 8), chain(T(0, 1.6, .55), S(1.2, .8, .7)), INK],
    [pill(.17, .2, .5, 10), chain(T(-.66, 1.15, .18), RZ(-.5), RX(-.7), T(0, -.45, 0)), INK], [pill(.17, .2, .5, 10), chain(T(.66, 1.15, .18), RZ(.5), RX(-.7), T(0, -.45, 0)), INK], [pill(.21, .22, .42, 10), chain(T(-.42, .24, .35), RX(1.45), RZ(.25)), INK], [pill(.21, .22, .42, 10), chain(T(.42, .24, .35), RX(1.45), RZ(-.25)), INK],
    [tube(.035, .035, .8, 7), chain(T(.5, .95, .78), RZ(.9), T(0, -.4, 0)), "#3aa576"], [slab([[0, 0], [.16, .06], [.3, 0], [.16, -.05]], .02), chain(T(.18, 1.2, .8), RZ(1.2)), "#2c9477"], [slab([[0, 0], [.16, .06], [.3, 0], [.16, -.05]], .02), chain(T(.22, 1.18, .8), RZ(2.4)), "#3aa576"]]);

  /* the wall: palace red, a painted beam and a roof of yellow tiles. The last one has a tower on it */
  function wall(last) {
    const R = "#cf4633", R2 = "#b83a29", GR = "#1c7a5b", list = [], half = 9.5, y1 = 2.98, add = (g, m, c) => list.push([g, m, c]);
    for (let i = -2; i <= 2; i++) { const w = Math.abs(i) === 2 ? 0 : LW - DW; if (w) add(box(w, DH, .46), T(i * LW, DH / 2, 0), R); }
    [-1, 1].forEach(s => { const a = 1.5 * LW + DW / 2, w = half - a; add(box(w, y1, .46), T(s * (a + w / 2), y1 / 2, 0), R); add(box(w, .3, .6), T(s * (a + w / 2), .15, 0), "#d8dfef"); });
    const span = 4 * LW - (LW - DW); add(box(span, y1 - DH, .46), T(0, (y1 + DH) / 2, 0), R); add(box(half * 2, .34, .56), T(0, y1 - .22, 0), "#2f5fb8"); add(box(half * 2, .07, .6), T(0, y1 - .4, 0), "#fbc45f"); add(box(half * 2, .07, .62), T(0, y1 - .03, 0), "#1f8b67");
    for (let i = -13; i <= 13; i++) add(slab([[-.13, 0], [0, -.11], [.13, 0], [0, .11]], .03), T(i * LW / 2, y1 - .22, .29), i % 2 ? "#fbc45f" : "#ffffff");
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * LW; [-1, 1].forEach(s => add(box(.07, DH + .07, .54), T(x + s * (DW / 2 + .012), DH / 2, 0), GR)); add(box(DW + .16, .09, .54), T(x, DH + .045, 0), GR); }
    const roof = (cx, y, w, rise, reach, step) => {
      const slope = Math.atan2(rise, reach), len = Math.hypot(rise, reach), n = Math.round(w / step); [-1, 1].forEach(s => { add(box(w, .06, len), chain(T(cx, y + rise / 2, s * reach / 2), RX(s * slope)), "#e79f2c"); for (let i = 0; i < n; i++) add(lathe([[.062, 0, 0], [.062, len, 0], [0, len, 1]], 6), chain(T(cx + (i + .5 - n / 2) * step, y + .03, s * reach), RX(s * slope), RX(-s * Math.PI / 2)), i % 2 ? "#f6b63c" : "#fbc75c"); });
      add(box(w + .1, .17, .2), T(cx, y + rise + .06, 0), "#e79f2c"); [-1, 1].forEach(s => add(slab([[0, 0], [.34, 0], [.44, .3], [.3, .5], [.22, .3], [.04, .2]], .16), chain(T(cx + s * (w / 2 - .2), y + rise + .1, 0), S(s, 1, 1)), "#e79f2c"));
    };
    roof(0, y1, half * 2, .62, .82, .2);
    if (last) { add(box(5.2, 1.7, .9), T(0, 4.35, -.1), R); for (let i = -2; i <= 2; i++) add(box(.2, 1.7, 1.02), T(i * 1.22, 4.35, -.1), R2); add(box(5.6, .3, 1.1), T(0, 5.12, -.1), "#2f5fb8"); add(box(5.6, .08, 1.14), T(0, 4.96, -.1), "#fbc45f"); add(box(1.9, .84, .1), T(0, 4.4, .47), INK); roof(0, 5.25, 7, .85, 1.25, .2); }
    [-1, 1].forEach(s => { const x = s * 3.75; add(tube(.016, .016, .4, 5), T(x, 2.5, .62), INK); add(ball(.27, 12), chain(T(x, 2.24, .62), S(1.12, .92, 1.12)), "#e23b2c"); add(tube(.12, .12, .06, 9), T(x, 2.46, .62), "#fbc45f"); add(tube(.12, .12, .06, 9), T(x, 1.96, .62), "#fbc45f"); add(tube(.03, .05, .22, 7), T(x, 1.74, .62), "#fbc45f"); });
    return bake(list);
  }

  /* ten metres of the side of the track: a rope, a crowd, bunting and trees. up: arms in the air or not */
  function side(n, arms, C, crowd) {
    const r = seeded(n * 31 + 5), list = [], add = (g, m, c) => list.push([g, m, c]);
    [-1, 1].forEach(s => {
      [0, 5].forEach(z => { add(tube(.045, .045, .95, 7), T(s * 4.15, 0, -z), "#ffffff"); add(ball(.07, 7), T(s * 4.15, .98, -z), "#d6281e"); }); [0, 1, 2, 3].forEach(k => add(box(.035, .035, 1.28), chain(T(s * 4.15, .8 - (k === 1 || k === 2 ? .09 : .035), -(k * 1.25 + .62)), RX((k < 2 ? 1 : -1) * (k === 1 || k === 2 ? .035 : .1))), "#d6281e")); [0, 1, 2, 3].forEach(k => add(box(.035, .035, 1.28), chain(T(s * 4.15, .8 - (k === 1 || k === 2 ? .09 : .035), -(5 + k * 1.25 + .62)), RX((k < 2 ? 1 : -1) * (k === 1 || k === 2 ? .035 : .1))), "#d6281e"));
      if (crowd) for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) {   /* children in yellow caps, as on any school run in China */
        const x = s * (5 + row * .95 + r() * .3), z = -(k * 1.64 + row * .8 + r() * .5), up = (k + row + arms) % 2, h = .72 + r() * .16, kit = ["#3f66cf", "#1f8b67", "#e0533f", "#8599e0", "#ffffff"][Math.floor(r() * 5)], lift = up ? .07 : 0, turn = RY(s * -1.2);
        const M = chain(T(x, lift, z), turn), skin = ["#f5cfae", "#e9b98f", "#c98d62"][Math.floor(r() * 3)]; [-1, 1].forEach(a => { add(pill(.055, .068, .26, 6), chain(M, T(a * .075, .07, 0)), "#24407f"); add(box(.09, .06, .16), chain(M, T(a * .075, .03, -.025)), "#ffffff"); }); add(pill(.145, .12, h * .42, 8), chain(M, T(0, .4, 0), S(1.08, 1, .85)), kit); add(ball(.17, 10), chain(M, T(0, h + .13, 0)), skin); add(ball(.183, 10, .12, 1), chain(M, T(0, h + .13, 0)), "#fbc45f"); add(box(.2, .025, .16), chain(M, T(0, h + .165, -.17)), "#fbc45f"); add(ball(.026, 6), chain(M, T(-.06, h + .11, -.155)), INK); add(ball(.026, 6), chain(M, T(.06, h + .11, -.155)), INK);
        [-1, 1].forEach(a => { const A = chain(M, T(a * .15, h * .8, 0), RZ(up ? a * 2.5 : a * .42), RX(up ? .15 : .3)); add(pill(.045, .052, .26, 6), chain(A, T(0, -.27, 0)), kit); add(ball(.05, 6), chain(A, T(0, -.32, 0)), skin); }); if ((k + row) % 3 === 0) { const f = chain(M, T(.32, h + (up ? .5 : .12), 0), RZ(up ? -.2 : -.9)); add(tube(.012, .012, .5, 4), f, "#8a5638"); add(slab([[0, .24], [.34, .3], [.34, .5], [0, .5]], .02), f, k % 2 ? "#d6281e" : "#fbc45f"); }
      }
      const tx = s * (8.2 + r() * 1.6), tz = -(2 + r() * 6), k = 1 + r() * .5, G = C.trees || ["#1f7f63", "#2c9477"]; add(tube(.13 * k, .09 * k, 1.9 * k, 7), chain(T(tx, 0, tz), RZ(s * .12)), "#8a5638"); [[0, 2.1, 0, 1], [-.55, 1.7, .2, .72], [.6, 1.8, -.1, .78], [.1, 2.65, 0, .66]].forEach((q, i) => add(ball(.78 * q[3] * k, 9), chain(T(tx + q[0] * k, q[1] * k, tz + q[2]), S(1.15, .5, 1.05)), G[i % 2]));
    });
    if (n % 2 === 0) { const cs = ["#d6281e", "#fbc45f", "#3f66cf", "#ffffff", "#1f8b67"]; [-1, 1].forEach(s => { add(tube(.06, .05, 5.4, 7), T(s * 4.6, 0, -8), "#ffffff"); add(ball(.12, 8), T(s * 4.6, 5.45, -8), "#fbc45f"); }); for (let i = 0; i < 18; i++) { const u = (i + .5) / 18 * 2 - 1, y = 5.3 - (1 - u * u) * .75; add(slab([[-.17, 0], [0, -.42], [.17, 0]], .015), chain(T(u * 4.6, y, -8), RZ(u * .3)), cs[i % 5]); } }
    return bake(list);
  }

  /* ================= the shaders ================= */
  const VS = `attribute vec3 p,n,s,c;uniform mat4 V,W;uniform vec4 o;uniform vec3 eye,L;varying vec3 vc;varying float vl,vf;void main(){vec4 w=W*vec4(p,1.);vec4 q=V*w;vec3 N=normalize(mat3(W)*(o.x>0.?s:n));vl=dot(N,L);vc=c;vf=length(w.xyz-eye);
    if(o.x>0.){vec2 d=(V*vec4(N,0.)).xy*o.zw;float l=length(d);if(l>0.)d/=l;q.xy+=d/o.zw*o.x*q.w*clamp(9./q.w,.22,1.);q.z+=.0004*q.w;}gl_Position=q;}`;
  const FS = `precision mediump float;varying vec3 vc;varying float vl,vf;uniform vec4 solid;uniform vec4 fog;uniform vec4 look;uniform float seen;void main(){if(solid.a>0.){gl_FragColor=vec4(solid.rgb*solid.a,solid.a);return;}float k=vl>.18?1.:vl>-.35?mix(look.a,1.,.45):look.a;vec3 c=solid.a<0.?solid.rgb:vc*look.rgb*k;float f=clamp((vf-fog.a)/46.,0.,1.);c=mix(c,fog.rgb,f*f);gl_FragColor=vec4(c*seen,seen);}`;
  const VT = `attribute vec3 p;attribute vec3 u;uniform mat4 V,W;uniform vec3 eye;varying vec3 vu;varying float vf;void main(){vec4 w=W*vec4(p,1.);vf=length(w.xyz-eye);vu=u;gl_Position=V*w;}`;
  const FT = `precision mediump float;varying vec3 vu;varying float vf;uniform sampler2D t;uniform vec4 fog,look;uniform float seen;void main(){vec4 c=texture2D(t,vu.xy);if(c.a<.4)discard;c.rgb*=look.rgb*vu.z;float f=clamp((vf-fog.a)/46.,0.,1.);gl_FragColor=vec4(mix(c.rgb,fog.rgb,f*f)*seen,seen);}`;
  const VG = `attribute vec2 p;uniform mat4 V;uniform vec4 g;varying vec2 q;varying float d;void main(){vec3 w=vec3(p.x*g.z,0.,g.x-p.y*g.w);q=vec2(w.x,p.y*g.w+g.y);d=p.y*g.w;gl_Position=V*vec4(w,1.);}`;
  const FG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 q;varying float d;uniform vec3 g1,g2,ln;uniform vec4 fog;void main(){float e=abs(d);float s=mod(q.y,6.);float w=.012+e*.0035;float k=smoothstep(3.-w*3.,3.+w*3.,s)-smoothstep(6.-w*3.,6.,s);vec3 c=mix(g1,g2,k);float x=abs(q.x);float lane=min(abs(mod(x+.68,1.36)-.68),1.);float aw=.035+w*.55;float on=x<2.9?1.-smoothstep(aw,aw+w,lane):0.;c=mix(c,ln,on*.92);
    float t=mod(q.y,24.);float cross=x<2.76&&t<.2?1.:0.;c=mix(c,ln,cross*.9);vec2 h=floor(q*vec2(5.,2.4));float r=fract(sin(dot(mod(h,97.),vec2(12.9898,4.1414)))*4375.85);vec2 b=fract(q*vec2(5.,2.4))-vec2(.5,.4);float tuft=x>3.2&&r>.86&&abs(b.x)<.12+.2*b.y&&abs(b.y)<.28?1.:0.;c=mix(c,g2*.86,tuft*clamp(1.-e*.05,0.,1.));float f=clamp((e-fog.a)/46.,0.,1.);gl_FragColor=vec4(mix(c,fog.rgb,f*f),1.);}`;

  function Scene(canvas, behind, opt) {
    opt = Object.assign({ look: "day" }, opt || {}); const gl = canvas.getContext("webgl", { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.still || !!window.BJ_KEEP, powerPreference: "high-performance" }); if (!gl) return null;
    let C = LOOKS[opt.look] || LOOKS.day, lookName = opt.look, W = 0, H = 0, dpr = 1, dead = false, raf = 0, last = 0, time = 0, still = !!opt.still, lost = false; const ears2 = new Set(), tell = (w, d) => ears2.forEach(f => { try { f(w, d); } catch (e) { setTimeout(() => { throw e; }); } });
    function program(v, f, names) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); names.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
    let PA, PT, PG, gQuad, dyn; const up = (m) => { if (!m.i) return null; const v = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); return { v, i, n: m.n }; };
    let G = {}, sides = [];
    function build() {
      PA = program(VS, FS, ["p", "n", "s", "c"]); PT = program(VT, FT, ["p", "u"]); PG = program(VG, FG, ["p"]);
      gQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gQuad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); dyn = gl.createBuffer();
      const kit = (k) => { const r = runner(k), o = {}; Object.keys(r).forEach(n => { if (r[n]) o[n] = up(r[n]); }); return o; }; G = { blue: kit("blue"), red: kit("red"), mud: kit("mud"), wall: up(wall(false)), last: up(wall(true)), panda: up(panda()), flower: up(flowerOn()), star: up(bake([[slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .05 : .12; return [Math.cos(a) * r, Math.sin(a) * r]; }), .04), null, "#fbc45f"]])), blob: up(bake([[ball(.1, 7), null, "#7a5234"]])), puddle: up(bake([[tube(1, 1, .02, 20), S(1, 1, 1), "#8a6040"], [tube(.72, .72, .03, 18), T(.08, .002, .05), "#7a5234"]])), petal: ["#d6281e", "#fbc45f", "#8599e0", "#ffffff"].map(c => up(bake([[slab([[-.05, -.03], [.05, -.03], [.05, .03], [-.05, .03]], .004), null, c]]))) }; scenery();
    }
    function scenery() { const crowd = !X || X.level === undefined ? true : X.level() !== "low"; sides = [0, 1, 2, 3].map(n => [0, 1].map(a => up(bake2(n, a, crowd)))); }
    const bake2 = (n, a, crowd) => side(n, a, C.snow ? { trees: ["#dfe9f7", "#c9d9ee"] } : lookName === "night" ? { trees: ["#145440", "#1b6a51"] } : {}, crowd);

    /* ---------- the doors' paper: a sheet out of a writing book, one box for every character ---------- */
    const texs = new Set(); const cvs = document.createElement("canvas"); cvs.width = 256; cvs.height = 512; const cx = cvs.getContext("2d");
    function paper(w, mark) {
      const c = cx; c.setTransform(256 / DW, 0, 0, 512 / DH, 0, 0); c.fillStyle = "#fffef9"; c.fillRect(0, 0, DW, DH); c.strokeStyle = "#8cc9ae"; c.lineWidth = .022; c.strokeRect(.05, .05, DW - .1, DH - .1); c.lineWidth = .009; c.strokeRect(.085, .085, DW - .17, DH - .17);
      if (w) {
        const ch = [...w.zh], n = ch.length, cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols), syl = w.syl && w.syl.length === n ? w.syl : null, py = syl ? .2 : 0, z = Math.min((DW - .26) / cols, (DH - .3 - (syl ? 0 : .22)) / rows / (1 + py + .06)), hh = z * (1 + py + .06), y0 = (DH - hh * rows + (syl ? 0 : -.2)) / 2; c.textAlign = "center"; c.textBaseline = "alphabetic";
        ch.forEach((k, i) => { const col = cols > 1 ? i % 2 : 0, row = Math.floor(i / cols), x = DW / 2 + (cols > 1 ? (col - .5) * z : 0), y = y0 + row * hh + z * py; c.strokeStyle = "#8cc9ae"; c.lineWidth = .011; c.strokeRect(x - z / 2, y, z, z); c.lineWidth = .006; c.setLineDash([.03, .025]); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + z); c.moveTo(x - z / 2, y + z / 2); c.lineTo(x + z / 2, y + z / 2); c.stroke(); c.setLineDash([]);
          c.fillStyle = INK; c.font = "700 " + z * .86 + 'px "BJ Kai","Kaiti SC","STKaiti",serif'; c.textBaseline = "middle"; c.fillText(k, x, y + z * .535); if (syl) { c.fillStyle = "#1c7a5b"; c.font = "700 " + Math.min(.15, z * .22) + 'px "BJ Text",sans-serif'; c.textBaseline = "alphabetic"; c.fillText(syl[i], x, y - z * .045, z * 1.02); } });
        if (!syl && w.py) { c.fillStyle = "#1c7a5b"; c.font = '700 .15px "BJ Text",sans-serif'; c.textBaseline = "alphabetic"; c.fillText(w.py, DW / 2, y0 + hh * rows + .19, DW - .2); }
      }
      if (mark) { c.strokeStyle = "#d6281e"; c.lineWidth = .07; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(DW * .56, DH * .84); c.lineTo(DW * .68, DH * .92); c.lineTo(DW * .92, DH * .72); c.stroke(); }
    }
    function texture(w, mark, old) { paper(w, mark); const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); texs.add(t); return t; }
    const bibCv = document.createElement("canvas"); bibCv.width = bibCv.height = 128; let bibTex = null, bibNo = null;
    function bib(n) { if (n === bibNo && bibTex) return; bibNo = n; const c = bibCv.getContext("2d"); c.clearRect(0, 0, 128, 128); c.fillStyle = "#ffffff"; c.fillRect(0, 0, 128, 128); c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(3, 3, 122, 122); c.fillStyle = "#d6281e"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = (String(n).length > 2 ? 62 : 88) + 'px "BJ Display",sans-serif'; c.fillText(String(n), 64, 70); bibTex = bibTex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bibTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bibCv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }

    /* ---------- what's going on ---------- */
    const tweens = new Set(), tween = (d, fn, soft) => new Promise(r => { if (!(d > 0)) { if (fn) fn(1); return r(); } tweens.add({ t: 0, d, fn, r, soft }); }), wait = (d) => tween(d);
    const J = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, armL: 0, armR: 0, outL: .12, outR: .12, elbL: 0, elbR: 0, lean: 0, twist: 0, nod: 0 };
    const me = { x: -LW / 2, y: 0, z: 0, lane: 1, v: 0, phase: 0, rot: 0, turn: 0, roll: 0, sx: 1, sy: 1, sz: 1, kit: "blue", flower: 0, j: Object.assign({}, J), run: 1, stars: 0, gone: false };
    let walls = [], shards = [], bits = [], puddles = [], beast = null, ghost = null, laneTo = 1, vTo = 0, fast = false, shake = 0, kick = 0, cam = { x: 0, y: 3, z: 5.4, tx: 0, ty: 1.2, tz: -6, orbit: 0, near: 0 }, mode = "idle", flakes = null; const laneX = (i) => (i - 1.5) * LW, front = () => walls.find(w => !w.passed) || null;
    function pose(P) { Object.assign(me.j, J, P); }
    function runPose(o, amt) { const a = o.phase, s = Math.sin(a), k = (t) => Math.pow(Math.max(0, Math.cos(t + .35)), 1.25), j = o.j; j.hipL = (.22 + .92 * s) * amt; j.hipR = (.22 - .92 * s) * amt; j.kneeL = (.22 + 1.65 * k(a)) * amt; j.kneeR = (.22 + 1.65 * k(a + Math.PI)) * amt; j.armL = -1.05 * s * amt; j.armR = 1.05 * s * amt; j.elbL = j.elbR = mix(.15, 1.65, amt); j.outL = j.outR = mix(.1, .2, amt); j.lean = .2 * amt; j.twist = .16 * s * amt; j.nod = -.12 * amt; }

    function addBits(kind, n, at0, vel, spread, life) { for (let i = 0; i < n; i++) bits.push({ kind, p: at0.slice(), v: [vel[0] + (Math.random() - .5) * spread[0], vel[1] + Math.random() * spread[1], vel[2] + (Math.random() - .5) * spread[2]], a: Math.random() * TAU, w: (Math.random() - .5) * 12, t: 0, life: life * (.7 + Math.random() * .5), c: i % 4, s: .6 + Math.random() * .9 }); }
    /* the paper goes: a grid of bent triangles, each on its own way */
    function burst(w, i) {
      const NX = 6, NY = 10, r = Math.random, px = [], z = w.z; for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) px.push([(x / NX - .5) * DW + (x > 0 && x < NX ? (r() - .5) * .1 : 0), y / NY * DH + (y > 0 && y < NY ? (r() - .5) * .12 : 0)]);
      const hit = [0, 1.05], tri = (a, b, c) => { const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], dx = m[0] - hit[0], dy = m[1] - hit[1], l = Math.hypot(dx, dy) + .25, f = (me.v * .55 + 2.2) * (1.15 - Math.min(.9, l * .55)); shards.push({ tex: w.tex[i], q: [a, b, c].map(p => [p[0] - m[0], p[1] - m[1], p[0] / DW + .5, p[1] / DH]), p: [laneX(i) + m[0], m[1], z + .1], v: [dx / l * (1.6 + r() * 2.2), dy / l * 1.8 + 1 + r() * 2.2, -f * (.7 + r() * .6)], ax: norm([r() - .5, r() - .5, r() - .5]), a: 0, w: (r() - .5) * 16, t: 0, life: 1.5 + r() * .9 }); };
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = px[y * (NX + 1) + x], b = px[y * (NX + 1) + x + 1], c = px[(y + 1) * (NX + 1) + x + 1], d = px[(y + 1) * (NX + 1) + x]; if ((x + y) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
      w.open[i] = true;
    }

    /* ---------- the walls ---------- */
    function next(words, secs, last) {
      vTo = clamp(FAR / secs, 4.6, 14); fast = false; if (me.run < 1 || mode === "idle") mode = "run"; const w = { words, z: me.z - vTo * secs, up: 0, down: 0, open: [false, false, false, false], swing: [0, 0, 0, 0], tex: words.map(x => texture(x)), passed: false, last: !!last, asked: false }; walls.push(w);
      if (me.v < .1) me.v = still ? vTo : 0; tween(X && !X.moves() ? 0 : .55, k => { w.up = back(k); }); tell("wall", w); return w;
    }
    const drop = (w) => { const d = clamp(2.2 / Math.max(me.v, 3), .2, .34); tween(d, k => { w.down = ease(k); }).then(() => { w.tex.forEach(t => { if (!shards.some(s => s.tex === t)) { gl.deleteTexture(t); texs.delete(t); } }); walls = walls.filter(x => x !== w); }); };
    async function go(ok, how, right) {
      const w = front(); if (!w) return; const i = me.lane;
      if (ok) { burst(w, i); w.passed = true; kick = 1; tell("rip"); addBits("petal", X && X.rich && !X.rich() ? 10 : 26, [me.x, 1.5, w.z - .3], [0, 2.2, -me.v * .75], [4, 3.4, 3], 1.5); mode = "leap"; tween(.5, k => { me.y = Math.sin(Math.max(0, k * 1.35 - .35) * Math.PI) * .5; pose({ armL: 2.7, armR: 2.7, outL: .5, outR: .5, hipL: .9 - k * .5, hipR: -.7 + k * .4, kneeL: .6, kneeR: 1, lean: .1 }); }).then(() => { me.y = 0; if (mode === "leap") mode = "run"; }); drop(w); return; }
      const v0 = me.v; mode = "hurt"; me.v = 0;
      if (how === "wall") {
        me.z = w.z + .42; shake = 1; tell("thud"); addBits("star", 5, [me.x, 1.6, w.z + .4], [0, 1.4, 2], [3, 2, 1.4], .9); pose({ armL: 2.3, armR: 2.3, outL: 1, outR: 1, hipL: .15, hipR: .15, kneeL: .5, kneeR: .5 });
        await tween(.09, k => { me.sz = mix(1, .3, k); me.sx = mix(1, 1.2, k); me.sy = mix(1, 1.04, k); w.knock = Math.sin(k * 3) * .03; }); await wait(.42); await tween(.5, k => { me.y = -ease(k) * .16; me.sy = mix(1.04, .86, k); me.outs = 0; }); await tween(.36, k => { me.sz = mix(.3, 1, back(k)); me.sx = mix(1.2, 1, k); me.sy = mix(.86, 1, k); me.y = mix(-.16, 0, k) + Math.sin(k * Math.PI) * .2; me.z = w.z + mix(.42, 1.5, k); me.rot = mix(0, 1.42, ease(k)); }); lie();
      } else if (how === "panda") {
        burst(w, i); tell("rip"); beast = { x: laneX(i), z: w.z - .95, s: 1, q: 0 }; pose({ armL: 1.4, armR: 1.4, outL: .4, outR: .4, hipL: .8, hipR: -.5, kneeL: .5, kneeR: .9 }); const z0 = me.z; await tween(.1, k => { me.z = mix(z0, w.z - .25, k); }); tell("boing"); shake = .5; addBits("star", 4, [me.x, 1.5, w.z], [0, 2, 3], [3, 2, 1.4], .9);
        tween(.7, k => { beast.q = Math.sin(k * 16) * (1 - k) * .22; }); await tween(.62, k => { me.z = mix(w.z - .25, w.z + 2.7, out(k)); me.y = Math.sin(k * Math.PI) * 1.5; me.rot = k * (TAU + 1.42); const s = Math.sin(k * 20) * .9; pose({ armL: 2 + s, armR: 2 - s, outL: 1, outR: 1, hipL: .8 - s * .5, hipR: .8 + s * .5, kneeL: .9, kneeR: .6 }); }); me.rot = 1.42; tell("thud"); shake = .4; lie();
      } else {
        burst(w, i); w.passed = true; tell("rip"); drop(w); puddles.push({ x: laneX(i), z: w.z - 2.3, s: 0 }); const pd = puddles[puddles.length - 1]; pd.s = 1; const z0 = me.z; await tween(.4, k => { me.z = mix(z0, w.z - 2.2, k); me.y = Math.sin(k * Math.PI) * .75; me.rot = mix(0, -1.5, ease(k)); pose({ armL: 2.7, armR: 2.7, outL: .4, outR: .4, hipL: -.2, hipR: .1, kneeL: .4, kneeR: .7 }); }); me.y = .12; tell("splat"); shake = .7; me.kit = "mud"; addBits("blob", 34, [me.x, .3, me.z - .2], [0, 3, .6], [5, 3.6, 4.4], 1.1); pose({ armL: 2.8, armR: 2.8, outL: .9, outR: .9, hipL: 0, hipR: 0, kneeL: 1.2, kneeR: .5 });
      }
      me.stars = 1; if (how !== "mud" && right != null) { w.tex[right] = texture(w.words[right], true, w.tex[right]); } await wait(1.15); me.stars = 0; tell("up");
      const r0 = me.rot, y0 = me.y; await tween(.34, k => { me.rot = mix(r0 > 3 ? r0 - TAU : r0, 0, ease(k)); me.y = mix(y0, 0, k) + Math.sin(k * Math.PI) * .12; runPose(me, k * .4); }); me.rot = me.y = 0; mode = "run"; me.v = v0 * .35;
      if (how !== "mud") { beast && setTimeout2(1.2, () => { beast = null; }); const r = right == null ? me.lane : right; lane(r); w.free = true; tween(.5, k => { w.swing[r] = ease(k) * 1.9; }); vTo = 6; await until(() => me.z < w.z - .4); w.passed = true; drop(w); }
      vTo = v0; me.v = Math.max(me.v, 3);
    }
    const lie = () => { pose({ armL: .4, armR: .4, outL: 1.25, outR: 1.25, hipL: .5, hipR: .35, kneeL: .3, kneeR: .8, nod: .2 }); me.y = .16; }, untils = new Set(), until = (f) => new Promise(r => untils.add([f, r])), setTimeout2 = (s, f) => wait(s).then(f);
    function lane(i) { laneTo = clamp(Math.round(i), 0, 3); if (mode !== "hurt") me.lane = laneTo; }
    /* through the last door: he slows down, turns round, and somebody pins a flower on him */
    async function home() { vTo = 3; await wait(.75); vTo = 0; mode = "stop"; const v = me.v; await tween(.55, k => { me.v = mix(v, 0, k); runPose(me, 1 - k * .8); me.phase += .16; }); me.v = 0; tell("home"); tween(1.15, k => { cam.orbit = ease(k); }); tween(.5, k => { me.turn = 0; me.x = mix(me.x, 0, k); }); await wait(.35); me.flower = 1; mode = "cheer"; addBits("petal", 60, [0, 4.6, me.z - 1], [0, .4, 0], [7, 1, 5], 3.4); await wait(1); }

    /* ================= moving on ================= */
    function tick(dt) {
      time += dt; [...tweens].forEach(t => { t.t += dt; const k = Math.min(1, t.t / t.d); if (t.fn) t.fn(k); if (k >= 1) { tweens.delete(t); t.r(); } });
      const w = front(); if (mode === "run" || mode === "leap") { const want = fast && w ? Math.max(vTo * 1.2, 17) : vTo; me.v += (want - me.v) * Math.min(1, dt * (fast ? 7 : 3.4)); const before = me.z; me.z -= me.v * dt; const tx = laneX(laneTo), dx = tx - me.x, step = dt * 11 * clamp(Math.abs(dx), .35, 1.5) * (1 + me.v * .03); me.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step; me.roll += ((Math.abs(dx) > .05 ? -Math.sign(dx) * .3 : 0) - me.roll) * Math.min(1, dt * 12);
        if (mode === "run") { const ph = me.phase; me.phase += dt * TAU * clamp(me.v / 2.5, .8, 3.5); runPose(me, clamp(me.v / 4.5, .25, 1)); me.y = Math.abs(Math.sin(me.phase + .8)) * .075 * clamp(me.v / 5, 0, 1); if (Math.floor(ph / Math.PI) !== Math.floor(me.phase / Math.PI)) tell("step"); }
        if (w && !w.free && me.z <= w.z + .5 && !w.asked) { w.asked = true; me.z = w.z + .5; me.x = laneX(me.lane); tell("door", w); } if (before === me.z) me.v = me.v; }
      if (mode === "idle") { me.phase += dt * 2.6; const s = Math.sin(me.phase); pose({ armL: .1 + s * .05, armR: .1 - s * .05, outL: .16, outR: .16, elbL: .4, elbR: .4, kneeL: .08, kneeR: .08, hipL: .06, hipR: .06 }); me.y = Math.abs(s) * .012; me.x += (laneX(laneTo) - me.x) * Math.min(1, dt * 8); }
      if (mode === "cheer") { const s = Math.max(0, Math.sin(time * 5.2)); me.y = s * .42; pose({ armL: 2.7, armR: 2.7, outL: .45 + s * .2, outR: .45 + s * .2, elbL: .2, elbR: .2, hipL: s * .5, hipR: -s * .1, kneeL: s * .9, kneeR: s * .5 }); me.roll *= .9; }
      [...untils].forEach(u => { if (u[0]()) { untils.delete(u); u[1](); } }); shake = Math.max(0, shake - dt * 2.4); kick = Math.max(0, kick - dt * 1.8); if (me.kit === "mud" && mode === "run" && Math.random() < dt * 16) addBits("blob", 1, [me.x, .8, me.z], [0, 1, 1], [1, 1, 1], .6);
      shards = shards.filter(s => (s.t += dt) < s.life); shards.forEach(s => { s.v[1] -= 5.2 * dt; const d = Math.pow(.32, dt); s.v[0] *= d; s.v[2] *= d; s.v[1] = Math.max(s.v[1], -1.9); s.p[0] += (s.v[0] + Math.sin(s.t * 7 + s.w) * .5) * dt; s.p[1] = Math.max(.02, s.p[1] + s.v[1] * dt); s.p[2] += s.v[2] * dt; if (s.p[1] > .03) s.a += s.w * dt; });
      bits = bits.filter(b => (b.t += dt) < b.life); bits.forEach(b => { b.v[1] -= (b.kind === "petal" ? 3 : 9.8) * dt; if (b.kind === "petal") { const d = Math.pow(.4, dt); b.v[0] *= d; b.v[2] *= d; b.v[1] = Math.max(b.v[1], -1.1); } b.p[0] += b.v[0] * dt; b.p[1] = Math.max(.03, b.p[1] + b.v[1] * dt); b.p[2] += b.v[2] * dt; b.a += b.w * dt; });
      puddles = puddles.filter(p => p.z < me.z + 9); if (ghost && ghost.fn) ghost.fn(ghost, dt);
      const k = Math.min(1, dt * 7), tall = H > W; cam.x += (me.x * (tall ? .5 : .62) - cam.x) * k; cam.tx += (me.x * .72 - cam.tx) * k; cam.z = me.z; if (still) { cam.x = me.x * (tall ? .5 : .62); cam.tx = me.x * .72; }
    }

    /* ================= drawing ================= */
    let VP = T(0, 0, 0), eye = [0, 0, 0], V0 = null, cover = 0; const PXY = () => [W * dpr / 2, H * dpr / 2];
    function lookFrom() {
      const asp = W / H, tall = asp < 1, sp = clamp(me.v / 14, 0, 1), o = cam.orbit, sh = shake * shake * .16, sx = Math.sin(time * 61) * sh, sy = Math.cos(time * 53) * sh, fov = tall ? mix(1.12, 1.44, clamp((1 - asp) / .55, 0, 1)) : mix(.94, 1.02, clamp(1.6 - asp, 0, 1)); const d = (tall ? 4.5 : 4.7) - kick * .35, ey = (tall ? 2.95 : 2.7) - kick * .1;
      const b = [cam.x + sx, ey + sy, me.z + d], a = [cam.tx * .9, tall ? 1.62 : 1.6, me.z - 5.6], f = [1.15, 1.5, me.z - 3.7], g = [0, tall ? 1.35 : 1.15, me.z]; const E = o ? [mix(b[0], f[0], o) + Math.sin(o * Math.PI) * 3.6, mix(b[1], f[1], o), mix(b[2], f[2], o)] : b, A = o ? [mix(a[0], g[0], Math.min(1, o * 1.6)), mix(a[1], g[1], o), mix(a[2], g[2], Math.min(1, o * 1.6))] : a;
      eye = E; V0 = aim(E, A); VP = mul(lens(fov * (1 + sp * .07 + kick * .05), asp, .12, 170), V0); if (cover > .001) { const v = 1 - cover, k = Math.min(1, .3 + v * .9); VP = chain(T(0, cover, 0), S(k, k, 1), VP); }
    }
    const seen = (p) => { const q = at(VP, p); return q[3] > .1 ? { x: (q[0] / q[3] * .5 + .5) * W, y: (.5 - q[1] / q[3] * .5) * H, k: H / (2 * Math.tan(.5)) / q[3], w: q[3] } : null; };
    const LIGHT = norm([-.45, .8, .5]), FLAT = (() => { const l = LIGHT; return [1, 0, 0, 0, -l[0] / l[1], 0, -l[2] / l[1], 0, 0, 0, 1, 0, 0, .014, 0, 1]; })();
    let pass = 0; /* 0 colour, 1 outline, 2 shadow */ const PEN = 1.55;
    function attach(g) { gl.bindBuffer(gl.ARRAY_BUFFER, g.v); [0, 1, 2, 3].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i); }
    function draw(g, m) { if (!g) return; attach(g); gl.uniformMatrix4fv(PA.u.W, false, pass === 2 ? mul(FLAT, m) : m); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
    function body(o, K) {
      const j = o.j, M = chain(T(o.x, o.y + .86, o.z), RY(o.turn || 0), T(0, -.45, 0), RX(o.rot || 0), T(0, .45, 0), RZ(o.roll || 0), S(o.sx || 1, o.sy || 1, o.sz || 1)), B = chain(M, RX(-j.lean), RY(j.twist)), H1 = chain(B, T(0, .66, 0), RX(-j.nod), RY(-j.twist)); o.bodyM = B; o.headM = H1; draw(K.body, B); draw(K.head, H1);
      [[-1, j.armL, j.outL, j.elbL], [1, j.armR, j.outR, j.elbR]].forEach(([s, a, u, e]) => { const A = chain(B, T(s * .27, .53, 0), RX(a), RZ(s * u)); draw(K.arm, A); draw(K.hand, chain(A, T(0, -.24, 0), RX(e))); }); [[-1, j.hipL, j.kneeL], [1, j.hipR, j.kneeR]].forEach(([s, h, k]) => { const A = chain(M, RY(j.twist * -.5), T(s * .115, .02, 0), RX(h)); draw(K.leg, A); draw(K.shin, chain(A, T(0, -.33, 0), RX(-k))); });
      if (o.flower) draw(G.flower, chain(B, T(0, .4, -.215), S(o.flower)));
    }
    const wallM = (w) => chain(T(0, 0, w.z), RX(w.knock || 0), S(1, clamp(w.up * (1 - w.down), .001, 1.2), 1));
    function solids() {
      walls.forEach(w => { if (w.up > .01 && w.down < .99) draw(w.last ? G.last : G.wall, wallM(w)); });
      const at0 = Math.floor(-me.z / 10) - (cam.orbit > 0 ? 5 : 1), beat = Math.floor(time * 3.4) % 2, N = (W / H < 1 ? 6 : 7) + (cam.orbit > 0 ? 3 : 0); if (pass !== 2) for (let i = 0; i < N; i++) { const n = at0 + i; draw(sides[((n % 4) + 4) % 4][(beat + n) & 1], T(0, 0, -n * 10)); }
      if (beast) draw(G.panda, chain(T(beast.x, 0, beast.z), S((1 + beast.q) * .92, (1 - beast.q) * .92, (1 + beast.q) * .92))); if (pass !== 2) puddles.forEach(p => draw(G.puddle, chain(T(p.x, .006, p.z), S(.95, 1, 1.35)))); if (!me.gone) body(me, G[me.kit]);
      if (me.stars) for (let i = 0; i < 4; i++) { const a = time * 5 + i * TAU / 4, h = at(me.headM || T(0, 0, 0), [0, .3, 0]); draw(G.star, chain(T(h[0] + Math.cos(a) * .42, h[1] + .34, h[2] + Math.sin(a) * .42), RY(-a), S(1.1))); }
      bits.forEach(b => { const s = b.s * Math.min(1, (b.life - b.t) * 4); draw(b.kind === "petal" ? G.petal[b.c] : b.kind === "star" ? G.star : G.blob, chain(T(...b.p), RY(b.a), RX(b.a * 1.3), S(s * (b.kind === "petal" ? 1.35 : 1)))); });
    }
    let boardTex = null; function board() { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const c = cv.getContext("2d"); c.fillStyle = "#14234a"; c.fillRect(0, 0, 512, 256); c.strokeStyle = "#fbc45f"; c.lineWidth = 9; c.strokeRect(14, 14, 484, 228); c.fillStyle = "#fbc45f"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '700 150px "BJ Kai","Kaiti SC",serif'; c.fillText("终点", 256, 106); c.font = '700 40px "BJ Text",sans-serif'; c.fillText("zhōngdiǎn", 256, 208); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }
    const QUAD = (w, h) => new Float32Array([-w / 2, 0, 0, 0, 0, 1, w / 2, 0, 0, 1, 0, 1, w / 2, h, 0, 1, 1, 1, -w / 2, 0, 0, 0, 0, 1, w / 2, h, 0, 1, 1, 1, -w / 2, h, 0, 0, 1, 1]), DOOR = QUAD(DW, DH), BIB = QUAD(.3, .3), BOARD = QUAD(1.8, .84);
    function flat(data, tex, m, cull) { gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(PT.u.W, false, m); if (cull) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, data.length / 6); }
    function render() {
      if (lost || !W) return; lookFrom(); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND);
      const m = rgb(C.mist), near = 14, fog = [m[0], m[1], m[2], near];
      gl.useProgram(PG.p); gl.disable(gl.CULL_FACE); gl.bindBuffer(gl.ARRAY_BUFFER, gQuad); [1, 2, 3].forEach(i => gl.disableVertexAttribArray(i)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(PG.u.V, false, VP); const run = (-me.z) % 240; gl.uniform4f(PG.u.g, me.z, run, 90, 150); gl.uniform3fv(PG.u.g1, rgb(C.g1)); gl.uniform3fv(PG.u.g2, rgb(C.g2)); gl.uniform3fv(PG.u.ln, rgb(C.line)); gl.uniform4fv(PG.u.fog, fog); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(PA.p); gl.enable(gl.CULL_FACE); gl.uniformMatrix4fv(PA.u.V, false, VP); gl.uniform3fv(PA.u.eye, eye); gl.uniform3fv(PA.u.L, LIGHT); gl.uniform4fv(PA.u.fog, fog); const t = rgb(C.tint); gl.uniform4f(PA.u.look, t[0], t[1], t[2], C.dark); gl.uniform1f(PA.u.seen, 1); const px = PXY();
      pass = 2; gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform4f(PA.u.o, 0, 0, px[0], px[1]); gl.uniform4fv(PA.u.solid, C.shadow); solids(); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
      pass = 0; gl.uniform4f(PA.u.solid, 0, 0, 0, 0); solids(); pass = 1; const ink = rgb(C.ink); gl.cullFace(gl.FRONT); gl.uniform4f(PA.u.o, PEN * dpr * clamp(Math.min(W, H) / 420, .85, 1.5) / 1, 0, px[0], px[1]); gl.uniform4f(PA.u.solid, ink[0], ink[1], ink[2], -1); solids(); gl.cullFace(gl.BACK); gl.uniform4f(PA.u.o, 0, 0, px[0], px[1]);
      if (ghost && ghost.on) { gl.uniform4f(PA.u.solid, 0, 0, 0, 0); gl.uniform1f(PA.u.seen, .5); gl.enable(gl.BLEND); gl.colorMask(false, false, false, false); pass = 0; body(ghost, G.red); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); body(ghost, G.red); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.uniform1f(PA.u.seen, 1); }
      gl.useProgram(PT.p); gl.uniformMatrix4fv(PT.u.V, false, VP); gl.uniform3fv(PT.u.eye, eye); gl.uniform4fv(PT.u.fog, fog); gl.uniform4f(PT.u.look, t[0], t[1], t[2], 1); gl.uniform1f(PT.u.seen, 1); gl.uniform1i(PT.u.t, 0); gl.activeTexture(gl.TEXTURE0);
      walls.forEach(w => { if (w.up < .01 || w.down > .99) return; for (let i = 0; i < 4; i++) if (!w.open[i]) flat(DOOR, w.tex[i], w.swing[i] ? chain(wallM(w), T(laneX(i) - DW / 2, 0, .1), RY(w.swing[i]), T(DW / 2, 0, 0)) : chain(wallM(w), T(laneX(i), 0, .1))); });
      walls.forEach(w => { if (w.last && w.up > .01 && w.down < .99) flat(BOARD, boardTex || (boardTex = board()), chain(wallM(w), T(0, 3.98, .53))); });
      if (!me.gone && me.kit !== "mud" && bibTex && me.bodyM) flat(BIB, bibTex, chain(me.bodyM, T(0, .2, .222), RX(-.03)), true);
      if (shards.length) { const by = new Map(); shards.forEach(s => { const k = Math.min(1, (s.life - s.t) * 3), c = Math.cos(s.a), n = Math.sin(s.a), x = s.ax, l = 1 - c, R = [[c + x[0] * x[0] * l, x[0] * x[1] * l - x[2] * n], [x[1] * x[0] * l + x[2] * n, c + x[1] * x[1] * l], [x[2] * x[0] * l - x[1] * n, x[2] * x[1] * l + x[0] * n]], a = by.get(s.tex) || []; if (!by.has(s.tex)) by.set(s.tex, a); const sh = .82 + .18 * Math.abs(R[2][0] * .3 + Math.cos(s.a)); s.q.forEach(q => a.push(s.p[0] + (R[0][0] * q[0] + R[0][1] * q[1]) * k, s.p[1] + (R[1][0] * q[0] + R[1][1] * q[1]) * k, s.p[2] + (R[2][0] * q[0] + R[2][1] * q[1]) * k, q[2], q[3], sh)); }); by.forEach((a, tex) => flat(new Float32Array(a), tex, T(0, 0, 0))); }
      hills();
    }

    /* the sky and the hills: drawn once, on the canvas behind, and slid about to keep the foot of them on the horizon */
    let drawnFor = ""; const bc = behind ? behind.getContext("2d") : null;
    function hills() {
      if (!bc) return; const key = W + "x" + H + lookName; if (drawnFor !== key) { drawnFor = key; const k = Math.min(dpr, 2), w = Math.ceil(W * 1.5), h = Math.ceil(H * 1.1); behind.width = w * k; behind.height = h * k; behind.style.width = w + "px"; behind.style.height = h + "px"; bc.setTransform(k, 0, 0, k, 0, 0); L.view(bc, w, h, h * .62, C.hills, C.mist); }
      const f = norm([V0[2], 0, V0[10]]), q = at(VP, [eye[0] - f[0] * 1e4, 0, eye[2] - f[2] * 1e4]), y = (.5 - q[1] / q[3] * .5) * H, pan = Math.atan2(V0[2], V0[10]); behind.style.transform = "translate3d(" + (-W * .25 - cam.x * W * .012 + Math.sin(pan) * W * .22) + "px," + (y - H * 1.1 * .62 + 1.5) + "px,0)";
    }

    /* ================= the loop ================= */
    let slow = 0, frames = 0, cap = Math.min(window.devicePixelRatio || 1, 2.5), paused = false;
    function size() { const r = canvas.getBoundingClientRect ? { width: canvas.clientWidth, height: canvas.clientHeight } : { width: 0, height: 0 }; const w = opt.box ? opt.box[0] : r.width, h = opt.box ? opt.box[1] : r.height; if (!w || !h) return; if (w === W && h === H && canvas.width === Math.round(w * dpr)) return; W = w; H = h; dpr = opt.box ? 1 : cap; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    function frame(now) { raf = 0; if (dead || paused) return; raf = requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (dt > .25) dt = .016; frames++; if (frames > 30 && dt > .03) slow++; else if (slow > 0) slow -= .5; if (slow > 26 && cap > 1) { cap = Math.max(1, cap - .5); slow = 0; frames = 0; } size(); tick(Math.min(dt, .05)); render(); tell("frame"); }
    const start = () => { if (still || dead || paused || raf) return; last = performance.now(); raf = requestAnimationFrame(frame); };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener("webglcontextrestored", () => { lost = false; texs.clear(); bibTex = boardTex = null; build(); walls.forEach(w => { w.tex = w.words.map(x => texture(x)); }); bib(bibNo || 0); });
    /* he runs at doors by himself, and he isn't very good at it */
    let demo = 0; async function showOff(ws) { const mine = ++demo, r = Math.random, pick = () => { const a = ws.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; let k = 0; const said = (e) => { if (e !== "door" || mine !== demo) return; const how = [null, "panda", null, null, "wall", null, "mud"][k++ % 7]; go(!how, how, (me.lane + 1 + Math.floor(r() * 3)) % 4).then(() => wait(how ? .5 : 1)).then(() => { if (mine === demo) again(); }); }; const again = () => { me.kit = k % 7 === 1 ? "blue" : me.kit; next(pick(), 4.6); laneTo = me.lane = laneTo; wait(1.2 + r()).then(() => { if (mine === demo && mode === "run") lane(Math.floor(r() * 4)); }); wait(2.6 + r()).then(() => { if (mine === demo && mode === "run") lane(Math.floor(r() * 4)); }); if (me.kit === "mud" && k % 7 > 1) me.kit = "blue"; }; ears2.add(said); again(); }
    build(); bib(0); size(); render(); start(); const seenBy = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start(); }; document.addEventListener("visibilitychange", seenBy);
    return {
      next, lane, go, home, showOff, on: (f) => { ears2.add(f); return () => ears2.delete(f); }, sprint: (b) => { fast = !!b; }, fast: () => fast, score: bib, speed: () => me.v, to: () => { const w = front(); return w ? Math.max(0, me.z - w.z - .5) : 0; }, laneNow: () => me.lane, cover: (k) => { const a = cover; tween(X && !X.moves() ? 0 : .5, u => { cover = mix(a, k, ease(u)); }); },
      signs: () => { const w = front(); if (!w) return null; const a = seen([0, 0, w.z]); if (!a) return null; return [0, 1, 2, 3].map(i => { const p = seen([laneX(i), DH + .1, w.z + .25]), q = seen([laneX(i) + DW / 2, DH, w.z + .25]), r = seen([laneX(i), .9, w.z + .25]); return p && q ? { x: p.x, y: p.y, w: Math.abs(q.x - p.x) * 2, mid: r ? r.y : p.y } : null; }); },
      him: () => seen([me.x, me.y + 1, me.z]), head: () => seen([me.x, me.y + 1.95, me.z]), laneAt: (x) => { let b = 0, bd = 1e9; for (let i = 0; i < 4; i++) { const p = seen([laneX(i), 0, me.z - 1]); if (p && Math.abs(p.x - x) < bd) { bd = Math.abs(p.x - x); b = i; } } return b; },
      wash: () => { if (me.kit === "mud") me.kit = "blue"; }, pal: (fn) => { ghost = fn ? { x: laneX(2), y: 0, z: me.z, j: Object.assign({}, J), phase: 1, on: false, fn, runPose: (a) => runPose(ghost, a), me, laneX } : null; return ghost; }, palAt: () => ghost && ghost.on ? seen([ghost.x, ghost.y + 2.05, ghost.z]) : null,
      reset: () => { tweens.clear(); untils.clear(); walls.forEach(w => w.tex.forEach(t => gl.deleteTexture(t))); walls = []; shards = []; bits = []; puddles = []; beast = null; ghost = null; Object.assign(me, { x: laneX(1), y: 0, z: 0, lane: 1, v: 0, rot: 0, turn: 0, roll: 0, sx: 1, sy: 1, sz: 1, kit: "blue", flower: 0, stars: 0, run: 1 }); laneTo = 1; vTo = 0; fast = false; shake = kick = 0; cam.orbit = 0; cover = 0; mode = "idle"; bib(0); },
      look: (n) => { if (!LOOKS[n] || n === lookName) return; lookName = n; C = LOOKS[n]; drawnFor = ""; scenery(); }, pause: (b) => { paused = !!b; if (paused) { cancelAnimationFrame(raf); raf = 0; } else start(); }, tick: (s, n) => { size(); n = n || Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) tick(s / n); }, render: () => { size(); render(); }, me, mode: () => mode, canvas, view: () => ({ W, H, dpr }),
      stop: () => { dead = true; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", seenBy); try { gl.getExtension("WEBGL_lose_context").loseContext(); } catch (e) {} }
    };
  }
  window.BJRun3D = Scene; window.BJRun3D.LOOKS = LOOKS;
})();
