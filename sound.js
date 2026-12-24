/* Beijing Jake: small sounds, made here rather than downloaded.
   pluck(step)   a plucked string, like a guzheng (古筝 gǔzhēng), on the five-note scale. Steps climb, so a run of right answers climbs too
   gong()        moving up a rank     flower()  a little red flower     drum()  a wrong answer in the game
   leap() splash() tap() river(vol)   the carp in Dragon Gate, and the water behind him (river(0) turns it off)
   rip() thud() boing() splat() step(n) crowd(big) whistle()   Door Run: through the paper, into the wall, off the panda, into the blossom
   growl() roar() swipe() beat()   the tiger, and a heart going faster than it should      count(last) unlock()   3, 2, 1, and somebody new to run as
   tune(vol, speed)   the music while he runs, played on the same strings (tune(0) stops it)
   smash()   a porcelain door going     phrase(n)   the nth line of the running tune on china bowls, 瓯乐 ōuyuè: eight right doors play all of it
   pearl(i)  picking up the ith pearl     flood()  the paint spreading     dragon()  he goes by     land()
   BJSound.use(fn) lets the Word Driller lend its own sound output: fn() → [context, node] */
(function () {
  "use strict";
  if (window.BJSound) return;
  let own = null, lend = null, lim = null; const strings = new Map();
  const curve = (v) => Math.max(0, Math.min(1, v == null ? .8 : v)) ** 2;
  function out() {
    if (lend) { const x = lend(); return x && x[0] && x[0].state === "running" ? { c: x[0], to: x[0].destination } : null; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    if (!own) try { own = new A(); lim = own.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .14; lim.connect(own.destination); } catch (e) { return null; } return own.state === "running" ? { c: own, to: lim } : null;   /* the eighth door is a lot at once, so nothing may go over the top */
  }
  const wake = () => { try { if (!lend) { out(); if (own && own.state !== "running") own.resume(); } } catch (e) {} };
  ["pointerdown", "keydown", "touchend"].forEach(t => document.addEventListener(t, wake, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", () => { if (own) try { document.hidden ? own.suspend() : own.resume(); } catch (e) {} });

  const SCALE = [0, 2, 4, 7, 9], freq = (step) => 293.66 * Math.pow(2, (Math.floor(step / 5) * 12 + SCALE[((step % 5) + 5) % 5]) / 12);   /* D, E, F sharp, A, B: gōng, shāng, jué, zhǐ, yǔ */
  /* a string, plucked: a burst of noise going round a short loop, losing its edge each time */
  function string(c, f) {
    const key = Math.round(f) + "@" + c.sampleRate; if (strings.has(key)) return strings.get(key);
    const sr = c.sampleRate, N = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * 1.5), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), loop = new Float32Array(N); let last = 0;
    for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; last = last * .35 + r * .65; loop[i] = last * (i < N * .13 ? i / (N * .13) : 1); }
    const loss = Math.pow(.0012, 1 / (f * 1.35)); for (let i = 0, p = 0; i < len; i++) { const q = p + 1 === N ? 0 : p + 1, v = loop[p]; d[i] = v; loop[p] = (v * .54 + loop[q] * .46) * loss; p = q; }
    for (let i = 0; i < 1200; i++) d[len - 1 - i] *= i / 1200; strings.set(key, b); return b;
  }
  function note(o, f, at, v, bend) { const s = o.c.createBufferSource(), g = o.c.createGain(); s.buffer = string(o.c, f); g.gain.value = v; if (bend) { s.playbackRate.setValueAtTime(bend, at); s.playbackRate.exponentialRampToValueAtTime(1, at + .09); } s.connect(g); g.connect(o.to); s.start(at); }
  const pluck = (step, vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .005; note(o, freq(step), t, v * .55, .94); note(o, freq(step) * 2, t + .012, v * .16); };
  function flower(vol) { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .01; [5, 7, 9, 10].forEach((n, i) => note(o, freq(n), t + i * .085, v * (.34 + i * .05))); }
  function gong(vol) {
    const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .01, m = o.c.createGain(); m.gain.value = v * .3; m.connect(o.to);
    [[98, 1, 4.2], [147.6, .55, 3.4], [203.5, .5, 2.8], [262, .3, 2.1], [331, .34, 1.7], [446, .2, 1.1], [612, .13, .8]].forEach(([f, a, d]) => { const s = o.c.createOscillator(), g = o.c.createGain(); s.frequency.setValueAtTime(f * 1.018, t); s.frequency.exponentialRampToValueAtTime(f, t + .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .018 + d * .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(g); g.connect(m); s.start(t); s.stop(t + d + .05); });
    [5, 7, 8, 10, 12].forEach((n, i) => note(o, freq(n), t + .28 + i * .075, v * .3));
  }
  function drum(vol) { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .005, s = o.c.createOscillator(), g = o.c.createGain(); s.frequency.setValueAtTime(128, t); s.frequency.exponentialRampToValueAtTime(46, t + .16); g.gain.setValueAtTime(v * .8, t); g.gain.exponentialRampToValueAtTime(.001, t + .36); s.connect(g); g.connect(o.to); s.start(t); s.stop(t + .4); }
  function noise(o, t, d, v, f0, f1, q, type) { const n = Math.floor(o.c.sampleRate * d), b = o.c.createBuffer(1, n, o.c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = o.c.createBufferSource(), f = o.c.createBiquadFilter(), g = o.c.createGain(); s.buffer = b; f.type = type || "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .12); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(o.to); s.start(t); }
  const leap = (vol) => { const o = out(), v = curve(vol); if (o && v) noise(o, o.c.currentTime, .34, v * .22, 380, 1900, 1.1); };
  const splash = (vol, big) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; noise(o, t, big ? .8 : .4, v * (big ? .5 : .26), 2600, 420, .5); [0, .05, .11, .19].forEach((d, i) => { const s = o.c.createOscillator(), g = o.c.createGain(), f = 520 + Math.random() * 700; s.frequency.setValueAtTime(f, t + d); s.frequency.exponentialRampToValueAtTime(f * 1.9, t + d + .06); g.gain.setValueAtTime(v * .07, t + d); g.gain.exponentialRampToValueAtTime(.0008, t + d + .08); s.connect(g); g.connect(o.to); s.start(t + d); s.stop(t + d + .1); }); };
  const tap = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime, s = o.c.createOscillator(), g = o.c.createGain(); s.type = "triangle"; s.frequency.setValueAtTime(980, t); s.frequency.exponentialRampToValueAtTime(610, t + .05); g.gain.setValueAtTime(v * .2, t); g.gain.exponentialRampToValueAtTime(.0008, t + .08); s.connect(g); g.connect(o.to); s.start(t); s.stop(t + .1); };
  /* ---------- Door Run ---------- */
  function sweep(o, type, t, d, v, points) { const s = o.c.createOscillator(), g = o.c.createGain(); s.type = type; points.forEach(([k, f], i) => i ? s.frequency.exponentialRampToValueAtTime(f, t + d * k) : s.frequency.setValueAtTime(f, t)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(g); g.connect(o.to); s.start(t); s.stop(t + d + .03); }
  const rip = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; noise(o, t, .13, v * .55, 6200, 2600, .5, "highpass"); noise(o, t + .04, .3, v * .42, 3800, 900, .7); for (let i = 0; i < 5; i++) noise(o, t + .09 + Math.random() * .34, .04, v * .2, 5200, 3400, 1.4); };
  const thud = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; sweep(o, "sine", t, .34, v * .95, [[0, 150], [.4, 52], [1, 38]]); noise(o, t, .1, v * .5, 900, 180, .6, "lowpass"); sweep(o, "triangle", t + .02, .5, v * .1, [[0, 312], [1, 296]]); };
  const boing = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; sweep(o, "triangle", t, .62, v * .5, [[0, 120], [.12, 470], [.3, 210], [.46, 380], [.62, 230], [.8, 320], [1, 250]]); sweep(o, "sine", t, .3, v * .5, [[0, 110], [1, 60]]); };
  const splat = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; noise(o, t, .4, v * .5, 900, 3000, .6, "bandpass"); sweep(o, "sine", t, .16, v * .5, [[0, 150], [1, 70]]); [.08, .17, .28].forEach((d, i) => sweep(o, "sine", t + d, .12, v * .1, [[0, 1250 + i * 240], [1, 1500 + i * 240]])); };
  const step = (vol, n) => { const o = out(), v = curve(vol); if (o && v) noise(o, o.c.currentTime, .05, v * .1, n % 2 ? 620 : 520, 210, 1.1); };
  const whistle = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; [[0, .1], [.15, .42]].forEach(([d, l]) => { const s = o.c.createOscillator(), m = o.c.createOscillator(), k = o.c.createGain(), g = o.c.createGain(); s.frequency.value = 2350; m.frequency.value = 38; k.gain.value = 130; m.connect(k); k.connect(s.frequency); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v * .13, t + d + .015); g.gain.setValueAtTime(v * .13, t + d + l - .04); g.gain.linearRampToValueAtTime(0, t + d + l); s.connect(g); g.connect(o.to); [s, m].forEach(x => { x.start(t + d); x.stop(t + d + l + .02); }); }); };
  /* a crowd of children: a lot of hiss with a few voices in it */
  const crowd = (vol, big) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime, d = big ? 2.1 : 1.05; noise(o, t, d, v * (big ? .2 : .12), 1250, 900, .7); noise(o, t + .06, d * .8, v * .08, 2600, 1900, 1); for (let i = 0; i < (big ? 9 : 4); i++) { const f = 430 + Math.random() * 360, at = t + Math.random() * d * .45; sweep(o, "sawtooth", at, .4 + Math.random() * .35, v * .016, [[0, f], [.4, f * (1.2 + Math.random() * .3)], [1, f * .92]]); } };
  /* his running tune, on the five-note scale. The numbers are steps on it, eight to a bar, null for a rest */
  const TUNE = [[5, null, 7, 5, 4, null, 2, null], [4, 5, 7, null, 5, null, null, null], [7, null, 9, 7, 5, null, 4, null], [5, 4, 2, null, 0, null, null, null], [5, null, 7, 5, 9, null, 10, null], [9, 7, 5, null, 7, null, null, null], [10, 9, 7, 5, 7, 5, 4, 2], [4, null, 5, null, 5, null, null, null]], BASS = [0, -3, -5, 0, 0, -1, -3, -5]; let band = null;
  function tune(vol, speed) {
    const v = curve(vol == null ? .8 : vol) * .5; if (!v) { if (band) { clearInterval(band.id); band = null; } return; } const o = out(); if (!o) return; if (band) { band.v = v; band.s = speed || band.s; return; } band = { v, s: speed || 1, n: 0, at: o.c.currentTime + .12 };
    const play = () => { const q = out(); if (!q || !band) return; if (band.at < q.c.currentTime - .3) band.at = q.c.currentTime + .05; while (band.at < q.c.currentTime + .32) { const b = Math.floor(band.n / 8) % 8, i = band.n % 8, k = TUNE[b][i], beat = .196 / band.s; if (k != null) { note(q, freq(k), band.at, band.v * .34, .96); if (i === 0) note(q, freq(k) * 2, band.at + .01, band.v * .07); } if (i % 4 === 0) note(q, freq(BASS[b] - 5 + (i ? 3 : 0)), band.at, band.v * .3); if (i % 2 === 1 && b % 2) tick(q, band.at, band.v * .1, 1500); if (i % 4 === 2) tick(q, band.at, band.v * .16, 900); band.at += beat * (i % 2 ? .94 : 1.06); band.n++; } };
    band.id = setInterval(play, 90); play();
  }
  function tick(o, t, v, f) { const s = o.c.createOscillator(), g = o.c.createGain(); s.type = "triangle"; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * .55, t + .04); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + .06); s.connect(g); g.connect(o.to); s.start(t); s.stop(t + .07); }

  /* the falls: soft noise with the top taken off, swelling slowly. Quiet on purpose */
  let flow = null;
  function river(vol) {
    const v = curve(vol == null ? .8 : vol) * .05;
    if (!v) { if (flow) { const f = flow; flow = null; try { f.g.gain.setTargetAtTime(0, f.c.currentTime, .15); setTimeout(() => { f.s.stop(); f.l.stop(); }, 900); } catch (e) {} } return; }
    const o = out(); if (!o) return; if (flow) { flow.g.gain.setTargetAtTime(v, o.c.currentTime, .4); return; }
    const sr = o.c.sampleRate, n = sr * 4, b = o.c.createBuffer(1, n, sr), d = b.getChannelData(0); let a = 0, q = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * .985 + w * .12; q = q * .7 + w * .3; d[i] = a * .7 + q * .3; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    const s = o.c.createBufferSource(), f = o.c.createBiquadFilter(), g = o.c.createGain(), l = o.c.createOscillator(), lg = o.c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / sr; f.type = "lowpass"; f.frequency.value = 1300; g.gain.value = 0; g.gain.setTargetAtTime(v, o.c.currentTime, .8); l.frequency.value = .13; lg.gain.value = 420; l.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); g.connect(o.to); s.start(); l.start(); flow = { c: o.c, s, g, l };
  }
  /* ---------- china ---------- */
  /* a porcelain bowl, tapped with a stick: a clear note with a few glassy ones over it that don't last */
  function bowl(o, f, at, v, long) { [[1, 1, .95], [2.74, .36, .42], [5.38, .17, .2], [8.9, .07, .09]].forEach(([k, a, d]) => { if (f * k > 15000) return; const s = o.c.createOscillator(), g = o.c.createGain(); s.frequency.value = f * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * a, at + .003); g.gain.exponentialRampToValueAtTime(.0005, at + d * (long || 1)); s.connect(g); g.connect(o.to); s.start(at); s.stop(at + d * (long || 1) + .03); }); }
  const smash = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; noise(o, t, .09, v * .6, 7200, 3000, .5, "highpass"); noise(o, t + .02, .34, v * .26, 5200, 1700, .8); sweep(o, "sine", t, .16, v * .55, [[0, 190], [1, 62]]); for (let i = 0; i < 9; i++) bowl(o, 1500 + Math.random() * 3300, t + .012 + Math.pow(Math.random(), 1.7) * .5, v * (.05 + Math.random() * .06), .34); };
  /* one line of his tune for every right door. The eighth finishes it */
  function phrase(n, vol) { const o = out(), v = curve(vol) * (n % 8 ? .62 : 1);   /* under the voice, which is saying the word */
    if (!o || !v) return; const t = o.c.currentTime + .02, l = TUNE[((n - 1) % 8 + 8) % 8].filter(x => x != null); l.forEach((k, i) => { bowl(o, freq(k + 5), t + i * .088, v * (i === l.length - 1 ? .3 : .22), i === l.length - 1 ? 1.5 : .8); if (i === l.length - 1) note(o, freq(k), t + i * .088, v * .4); }); if (n % 8 === 0) { const e = t + l.length * .088 + .1; [5, 7, 9, 10, 12, 15].forEach((k, i) => bowl(o, freq(k), e + i * .055, v * .2, 1.7)); gong(vol * .75); } }
  const pearl = (i, vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; bowl(o, freq(12 + i), t, v * .2, .5); bowl(o, freq(14 + i), t + .045, v * .12, .5); };
  const flood = (vol) => { const o = out(), v = curve(vol); if (o && v) noise(o, o.c.currentTime + .03, .95, v * .42, 260, 5200, .8); };
  const land = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; sweep(o, "sine", t, .13, v * .42, [[0, 132], [1, 58]]); noise(o, t, .16, v * .1, 900, 300, .7); };
  function dragon(vol) { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .02; noise(o, t, 2.3, v * .3, 240, 1500, .7); for (let i = 0; i < 17; i++) note(o, freq(i - 2), t + .1 + i * .034, v * (.12 + i * .009)); [10, 12, 14, 15].forEach((k, i) => bowl(o, freq(k), t + .8 + i * .09, v * .16, 1.6)); }
  /* ---------- the tiger ---------- */
  /* a voice made of a rough low note and breath. from, to: how high it starts and ends */
  function throat(o, t, d, v, from, to, rough) { const s = o.c.createOscillator(), s2 = o.c.createOscillator(), m = o.c.createOscillator(), mg = o.c.createGain(), f = o.c.createBiquadFilter(), g = o.c.createGain(); s.type = "sawtooth"; s2.type = "square"; m.frequency.value = rough || 27; mg.gain.value = from * .42; m.connect(mg); [s, s2].forEach((x, i) => { x.frequency.setValueAtTime(from * (i ? .5 : 1), t); x.frequency.linearRampToValueAtTime(from * (i ? .56 : 1.16), t + d * .25); x.frequency.exponentialRampToValueAtTime(to * (i ? .5 : 1), t + d); mg.connect(x.frequency); x.connect(f); x.start(t); x.stop(t + d + .05); }); m.start(t); m.stop(t + d + .05); f.type = "lowpass"; f.Q.value = 3; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1500, t + d * .3); f.frequency.exponentialRampToValueAtTime(260, t + d); f.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .16); g.gain.setValueAtTime(v, t + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(o.to); noise(o, t, d * .9, v * .7, 900, 300, .6, "lowpass"); }
  const growl = (vol) => { const o = out(), v = curve(vol); if (o && v) throat(o, o.c.currentTime, .55, v * .22, 78, 58, 24); };
  const roar = (vol) => { const o = out(), v = curve(vol); if (o && v) { throat(o, o.c.currentTime, 1.15, v * .55, 122, 62, 31); noise(o, o.c.currentTime + .05, .9, v * .3, 1700, 420, .5); } };
  const swipe = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; [0, .045, .09].forEach(d => noise(o, t + d, .1, v * .5, 5200, 1100, .9, "bandpass")); throat(o, t, .34, v * .34, 150, 92, 38); sweep(o, "sine", t + .06, .2, v * .6, [[0, 120], [1, 46]]); };
  const beat = (vol) => { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime; sweep(o, "sine", t, .13, v * .5, [[0, 74], [1, 42]]); sweep(o, "sine", t + .17, .12, v * .34, [[0, 66], [1, 40]]); };
  const count = (vol, last) => { const o = out(), v = curve(vol); if (!o || !v) return; note(o, freq(last ? 10 : 5), o.c.currentTime, v * .6); if (last) { note(o, freq(12), o.c.currentTime, v * .4); drum(vol); } };
  function unlock(vol) { const o = out(), v = curve(vol); if (!o || !v) return; const t = o.c.currentTime + .02; [0, 2, 4, 5, 7, 9, 10, 12].forEach((n, i) => note(o, freq(n), t + i * .07, v * (.3 + i * .02))); gong(vol * .7); }

  window.BJSound = { smash, phrase, pearl, flood, land, dragon, growl, roar, swipe, beat, count, unlock, use: (fn) => { lend = fn; }, wake, pluck, flower, gong, drum, leap, splash, tap, river, rip, thud, boing, splat, step, whistle, crowd, tune, context: () => own };
})();
