/* Beijing Jake: characters that write themselves, stroke by stroke, in the right order.
   The strokes come from Make Me a Hanzi (via hanzi-writer-data), derived from fonts by Arphic Technology and used under the
   Arphic Public License (see strokes/LICENCE.txt). They're packed into strokes/00.json to 35.json, and only the file a character is in is fetched.

   BJInk.get("画蛇")          a promise of { 画: ink, 蛇: ink }. Characters we have no strokes for are left out
   BJInk.draw("画", ink)      { el, write(speed), show(), clear() }: an svg, and ways to write on it */
(function () {
  "use strict";
  if (window.BJInk) return;
  const BASE = new URL(".", (document.currentScript && document.currentScript.src) || location.href), SHARDS = 36, NS = "http://www.w3.org/2000/svg";
  const files = new Map(), known = new Map(); let nth = 0;
  const CJK = /[\u3400-\u9fff]/;
  const unpack = (v) => ({ s: v[0].split("|"), m: v[1].split(";").map(l => l.split(" ").map(p => p.split(",").map(Number))) });
  const learn = (pack) => { Object.keys(pack || {}).forEach(c => { if (!known.has(c)) known.set(c, unpack(pack[c])); }); };
  function file(n) {
    if (!files.has(n)) files.set(n, fetch(new URL("strokes/" + String(n).padStart(2, "0") + ".json", BASE)).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(learn).catch(() => { files.delete(n); }));
    return files.get(n);
  }
  function get(text) {
    const chars = [...new Set([...String(text)].filter(c => CJK.test(c)))], need = [...new Set(chars.filter(c => !known.has(c)).map(c => c.codePointAt(0) % SHARDS))];
    return Promise.all(need.map(file)).then(() => { const out = {}; chars.forEach(c => { if (known.has(c)) out[c] = known.get(c); }); return out; });
  }
  const el = (tag, at) => { const e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(k => e.setAttribute(k, at[k])); return e; };
  function draw(ch, ink, o) {
    o = o || {}; const id = "ink" + (++nth), svg = el("svg", { viewBox: "0 0 1024 1024", class: "ink" + (o.cls ? " " + o.cls : ""), role: "img", "aria-label": ch }), g = el("g", { transform: "translate(0 900) scale(1 -1)" });
    if (o.trace !== false) { const t = el("g", { class: "ink-trace" }); ink.s.forEach(d => t.appendChild(el("path", { d }))); g.appendChild(t); }
    const strokes = ink.s.map((d, i) => {
      const clip = el("clipPath", { id: id + "-" + i }), p = ink.m[i], len = p.reduce((n, q, k) => k ? n + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0, 0) + 210;
      clip.appendChild(el("path", { d })); const line = el("path", { d: "M" + p.map(q => q.join(" ")).join("L"), class: "ink-line", "clip-path": "url(#" + id + "-" + i + ")" });
      line.style.strokeDasharray = len + " " + len; line.style.strokeDashoffset = o.shown ? 0 : len; g.append(clip, line); return { line, len, run: null };
    });
    svg.appendChild(g); let turn = 0;
    const stop = () => { turn++; strokes.forEach(s => { if (s.run) { try { s.run.cancel(); } catch (e) {} s.run = null; } }); };
    const show = () => { stop(); strokes.forEach(s => { s.line.style.strokeDashoffset = 0; }); }, clear = () => { stop(); strokes.forEach(s => { s.line.style.strokeDashoffset = s.len; }); };
    function write(speed, each) {
      clear(); const mine = turn, k = speed || 1;
      if (!(window.BJFx ? window.BJFx.moves() : true) || !svg.animate || document.hidden) { show(); return Promise.resolve(true); }
      return new Promise(done => {
        let i = 0;
        (function next() {
          if (mine !== turn) return done(false); if (i >= strokes.length) return done(true);
          const s = strokes[i++], ms = Math.max(150, Math.min(430, s.len * .42)) / k; if (each) each(i, strokes.length);
          s.run = s.line.animate([{ strokeDashoffset: s.len }, { strokeDashoffset: 0 }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" });
          s.run.onfinish = () => { s.run = null; if (mine !== turn) return done(false); s.line.style.strokeDashoffset = 0; setTimeout(next, 55 / k); };
        })();
      });
    }
    return { el: svg, write, show, clear, strokes: strokes.length };
  }
  window.BJInk = { get, draw, learn, has: (c) => known.has(c) };
})();
