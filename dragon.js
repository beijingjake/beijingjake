/* Beijing Jake's dragon
   Jake's four poses all come from one picture, img/dragon.png. The picture is served exactly as it was made,
   never cropped or re-saved, so its C2PA provenance stays intact: each pose is a window onto it.
     point  pointing, sure of himself (the resting pose)
     cheer  fists up, eyes shut, delighted (a right answer)
     shy    hand on heart, a bit sheepish (a wrong answer)
     talk   chatting, one hand out (telling you a phrase)

   BJDragon.make(pose, cls)    a dragon element
   BJDragon.set(el, pose)      change pose with a small pop
   BJDragon.react(el, kind)    "correct" or "incorrect": cheer or shy, with a hop or a wobble
   BJDragon.talk(el, ms)       bob along while a clip plays
   BJDragon.ask()              the veil with one random chengyu from the Chengyu from videos list
   Any element with data-bj-dragon gets a dragon put inside it; data-bj-ask makes a click open the veil. */
(function () {
  "use strict";
  if (window.BJDragon) return;
  const ME = new URL((document.currentScript && document.currentScript.src) || location.href), BASE = new URL(".", ME), V = /^\?v=\d+$/.test(ME.search) ? ME.search : "";   /* V: the version on this file's own address, for the files it fetches later */
  const SHEET = new URL("img/dragon.png", BASE).href;
  const SW = 1312, SH = 1199, BOX_W = 680, BOX_H = 600;   /* the picture's size, and a box every pose fits in */
  const POSES = { point: [18, 16, 630, 575], cheer: [691, 20, 601, 578], shy: [19, 618, 579, 554], talk: [630, 617, 664, 557] };
  const CHENGYU_ID = "chengyu-videos";
  const reduced = () => { try { return window.BJFx ? !window.BJFx.moves() : matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  const css = `
.bjd { position: relative; display: inline-block; flex: none; width: 120px; aspect-ratio: ${BOX_W} / ${BOX_H}; vertical-align: bottom; pointer-events: none; }
.bjd > i { position: absolute; left: 0; right: 0; bottom: 0; margin: 0 auto; background: url("${SHEET}") no-repeat; transform-origin: 50% 100%; }
.bjd.idle > i { animation: bjd-idle 3.6s ease-in-out infinite; }
.bjd.pop > i { animation: bjd-pop .32s cubic-bezier(.2, 1.6, .4, 1); }
.bjd.hop > i { animation: bjd-hop .75s cubic-bezier(.3, 1.4, .5, 1); }
.bjd.wobble > i { animation: bjd-wobble .7s ease-in-out; }
.bjd.talking { transform-origin: 50% 100%; animation: bjd-talk .24s ease-in-out infinite alternate; }
@keyframes bjd-pop { from { transform: scale(.86); } to { transform: scale(1); } }
@keyframes bjd-hop { 0% { transform: translateY(0) scale(1, 1); } 18% { transform: translateY(0) scale(1.08, .9); } 45% { transform: translateY(-22%) scale(.96, 1.06); } 70% { transform: translateY(0) scale(1.05, .95); } 100% { transform: translateY(0) scale(1, 1); } }
@keyframes bjd-wobble { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-7deg); } 45% { transform: rotate(5deg); } 70% { transform: rotate(-3deg); } }
@keyframes bjd-talk { from { transform: scale(1, 1); } to { transform: scale(1.025, .965); } }
@keyframes bjd-idle { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2.5%); } }

.bjd-ask { all: unset; box-sizing: border-box; display: inline-flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; text-align: center; -webkit-tap-highlight-color: transparent; }
.bjd-ask .bjd { width: var(--bjd-size, 132px); transition: transform .25s cubic-bezier(.2, 1.5, .4, 1); }
.bjd-ask:hover .bjd, .bjd-ask:focus-visible .bjd { transform: translateY(-4px) rotate(-3deg); }
.bjd-ask-t { position: relative; display: inline-block; font: 700 18px/1.2 var(--font-ui); color: var(--ink); padding: 9px 14px 8px; border-radius: 14px; background: var(--paper); border: 2px solid var(--ink); max-width: 14em; }
.bjd-ask-t::before { content: ""; position: absolute; left: 50%; top: -8px; width: 11px; height: 11px; margin-left: -6px; background: inherit; border-left: 2px solid var(--ink); border-top: 2px solid var(--ink); transform: rotate(45deg); }
.bjd-ask:focus-visible .bjd-ask-t { outline: 3px solid var(--sky); outline-offset: 3px; }
.bjd-ask.row { flex-direction: row; gap: 14px; text-align: left; flex-wrap: nowrap; }
.bjd-ask.row .bjd-ask-t::before { left: -8px; top: 50%; margin: -6px 0 0; transform: rotate(-45deg); }

.bjd-veil { position: fixed; inset: 0; z-index: 10050; display: grid; place-items: center; padding: max(16px, env(safe-area-inset-top, 0px)) 16px max(16px, env(safe-area-inset-bottom, 0px)); background: rgba(10, 20, 48, .66); animation: bjd-fade .2s ease-out; overflow-y: auto; }
.bjd-veil[hidden] { display: none; }
@keyframes bjd-fade { from { opacity: 0; } }
.bjd-card { position: relative; width: min(560px, 100%); box-sizing: border-box; padding: 26px 26px 22px; background: var(--paper); color: var(--ink); border: 2px solid var(--grid); animation: bjd-rise .34s cubic-bezier(.2, 1.2, .4, 1); outline: none; font-family: var(--font-ui); font-size: 20px; line-height: 1.35; }
@keyframes bjd-rise { from { opacity: 0; transform: translateY(22px) rotate(-1.2deg); } }
.bjd-x { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: 0; background: none; color: inherit; font: 400 32px/1 var(--font-ui); cursor: pointer; z-index: 1; }
.bjd-kick { margin: 0 44px 14px 0; font: 400 25px/1.15 var(--font-head); }
.bjd-zh { margin: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 400px; } .bjd-zh .tzg { width: 100%; font-size: clamp(54px, 15vw, 78px); margin-right: -1.5px; } .bjd-zh.plain { display: block; font: 700 clamp(44px, 12vw, 70px)/1.1 var(--font-zh); }
.bjd-py { display: flex; align-items: center; gap: 12px; margin: 12px 0 0; font-size: 26px; font-weight: 700; color: var(--jade); }
.bjd-say { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 4px; border: 1.5px solid var(--grid); background: none; color: var(--ink); cursor: pointer; padding: 0; }
.bjd-say svg { width: 22px; height: 22px; }
.bjd-lines { display: grid; gap: 8px; margin: 14px 0 0; }
.bjd-lines p { margin: 0; } .bjd-lines b { font-weight: 800; } .bjd-lines .bjd-mean { font-size: 1.22em; font-weight: 700; line-height: 1.25; }
.bjd-foot { display: flex; align-items: flex-end; gap: 14px; margin-top: 18px; }
.bjd-foot .bjd { width: 118px; margin: -6px 0 -6px -8px; }
.bjd-acts { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; margin-left: auto; justify-content: flex-end; }
.bjd-go { font-weight: 700; }
.bjd-wait { margin: 0; color: var(--ink-2); }
@media (max-width: 520px) {
  .bjd-card { padding: 22px 18px 18px; }
  .bjd-foot { align-items: center; gap: 10px; }
  .bjd-foot .bjd { width: 92px; }
  .bjd-acts { flex-direction: column; align-items: stretch; flex: 1; gap: 12px; }
  .bjd-go { text-align: center; }
}
html[data-fx="medium"] .bjd.idle > i { animation: none; }
`;
  const style = document.createElement("style");
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);

  /* ---------- the dragon itself ---------- */
  function paint(i, pose) {
    const p = POSES[pose] || POSES.point, [x, y, w, h] = p;
    i.style.width = (w / BOX_W * 100) + "%";
    i.style.height = (h / BOX_H * 100) + "%";
    i.style.backgroundSize = (SW / w * 100) + "% " + (SH / h * 100) + "%";
    i.style.backgroundPosition = (x / (SW - w) * 100) + "% " + (y / (SH - h) * 100) + "%";
  }
  function make(pose, cls) {
    const d = document.createElement("span");
    d.className = "bjd" + (cls ? " " + cls : "");
    d.setAttribute("aria-hidden", "true");
    const i = document.createElement("i");
    d.appendChild(i);
    d.dataset.pose = POSES[pose] ? pose : "point";
    paint(i, d.dataset.pose);
    return d;
  }
  function restart(d, cls) { d.classList.remove("pop", "hop", "wobble"); void d.offsetWidth; d.classList.add(cls); }
  function set(d, pose, quiet) {
    if (!d || !d.firstChild) return;
    pose = POSES[pose] ? pose : "point";
    if (d.dataset.pose === pose) return;
    d.dataset.pose = pose;
    paint(d.firstChild, pose);
    if (!quiet) restart(d, "pop");
  }
  function talk(d, ms) {
    if (!d || reduced()) return;
    clearTimeout(d._talk);
    d.classList.add("talking");
    d._talk = setTimeout(() => d.classList.remove("talking"), Math.max(300, Math.min(6000, ms || 900)));
  }
  function hush(d) { if (!d) return; clearTimeout(d._talk); d.classList.remove("talking", "pop", "hop", "wobble"); }
  function react(d, kind) {   /* a clip that's already playing keeps him talking */
    if (!d) return;
    const good = kind === "correct";
    set(d, good ? "cheer" : "shy", true);
    restart(d, good ? "hop" : "wobble");
  }

  /* ---------- one random chengyu ---------- */
  let listPromise = null;
  function chengyuList() {
    const find = () => {
      const m = (window.BJ_MODULES || []).find(x => x && x.id === CHENGYU_ID);
      if (!m || !Array.isArray(m.words) || !m.words.length) return null;
      return m.words.filter(w => w && w[0] && w[1]).map(w => ({ zh: String(w[0]), py: String(w[1]), en: String(w[2] || ""), lit: (m.lit && m.lit[w[0]]) || "" }));
    };
    const now = find();
    if (now) return Promise.resolve(now);
    if (!listPromise) listPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = new URL("drill/modules.js" + V, BASE).href;
      s.async = true;
      s.onload = () => { const got = find(); if (got) resolve(got); else { listPromise = null; reject(new Error("empty")); } };
      s.onerror = () => { listPromise = null; reject(new Error("offline")); };
      document.head.appendChild(s);
    });
    return listPromise;
  }
  /* the same file name the Word Driller uses for its recordings */
  function voiceFile(text) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const ch = text.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  const VOICES = ["xiaomei", "xiaoming", "wang", "li"];
  function voiceName() {
    let v = "xiaomei";
    try { const s = JSON.parse(localStorage.getItem("bj-tester-settings") || "{}"); if (s && s.voice) v = s.voice; } catch (e) {}
    if (v === "female") v = "xiaomei"; else if (v === "male") v = "xiaoming";
    if (v === "mix") v = VOICES[Math.floor(Math.random() * VOICES.length)];
    return VOICES.includes(v) ? v : "xiaomei";
  }
  function soundOn() { try { const s = JSON.parse(localStorage.getItem("bj-tester-settings") || "{}"); return !(s && s.audio === false); } catch (e) { return true; } }
  let player = null;
  function sayZh(text, dragon) {
    try { if (player) player.pause(); } catch (e) {}
    const a = new Audio(new URL("drill/voice/" + voiceName() + "/" + voiceFile(text) + ".mp3", BASE).href);
    player = a;
    a.addEventListener("playing", () => talk(dragon, (isFinite(a.duration) ? a.duration : 2) * 1000));
    a.addEventListener("ended", () => hush(dragon));
    a.play().catch(() => {   /* no recording: the device's own Chinese voice, if it has one */
      try {
        const u = new SpeechSynthesisUtterance(text), v = window.BJFx && window.BJFx.voice(); u.lang = "zh-CN"; if (v) u.voice = v; u.rate = .85;
        u.onstart = () => talk(dragon, 2500); u.onend = () => hush(dragon);
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (e) {}
    });
  }

  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  let veil = null, card = null, body = null, foot = null, vDragon = null, lastIdx = -1, opener = null, current = null;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function buildVeil() {
    veil = el("div", "bjd-veil"); veil.hidden = true;
    veil.setAttribute("role", "dialog"); veil.setAttribute("aria-modal", "true"); veil.setAttribute("aria-label", "A random chengyu");
    card = el("div", "bjd-card"); card.tabIndex = -1;
    const x = el("button", "bjd-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", close);
    body = el("div", "bjd-body");
    foot = el("div", "bjd-foot");
    vDragon = make("talk");
    const acts = el("div", "bjd-acts");
    const again = el("button", "bjd-again btn", "Another one"); again.type = "button"; again.addEventListener("click", () => show(true));
    const go = el("a", "bjd-go"); go.href = new URL("drill/#" + CHENGYU_ID, BASE).href; go.id = "bjd-go";
    acts.append(again, go);
    foot.append(vDragon, acts);
    card.append(x, body, foot);
    veil.appendChild(card);
    veil.addEventListener("click", (e) => { if (e.target === veil) close(); });
    veil.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;   /* keep Tab inside the card */
      const f = [...card.querySelectorAll("button, a[href]")].filter(n => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.appendChild(veil);
  }
  function fill(list, again) {
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === lastIdx) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    lastIdx = i;
    const w = list[i]; current = w;
    body.textContent = "";
    const kick = el("p", "bjd-kick"); kick.append("A random ");
    const z = el("span", "", "成语"); z.lang = "zh-CN"; kick.append(z, " chéngyǔ");
    const zh = el("p", "bjd-zh"), four = [...w.zh].length === 4; zh.lang = "zh-CN"; zh.id = "bjd-zh"; zh.setAttribute("aria-label", w.zh);
    if (!four) { zh.classList.add("plain"); zh.textContent = w.zh; }
    else { const cells = [...w.zh].map(c => { const t = el("span", "tzg", c); zh.appendChild(t); return t; }); writeIn(cells, w); }
    const py = el("p", "bjd-py"); py.append(el("span", "", w.py));
    const say = el("button", "bjd-say"); say.type = "button"; say.innerHTML = SPEAKER; say.setAttribute("aria-label", "Hear it"); say.addEventListener("click", () => sayZh(w.zh, vDragon));
    py.appendChild(say);
    const lines = el("div", "bjd-lines");
    if (w.en) { const p = el("p", "bjd-mean", w.en); lines.appendChild(p); }   /* what it means first, then what the characters say */
    if (w.lit) { const p = el("p"); p.append(el("b", "", "Literally"), w.lit); lines.appendChild(p); }
    body.append(kick, zh, py);
    if (lines.children.length) body.appendChild(lines);
    veil.setAttribute("aria-labelledby", "bjd-zh");
    document.getElementById("bjd-go").textContent = "Practise all " + list.length + " in the Word Driller";
    set(vDragon, "talk", true); restart(vDragon, "pop");
    if (soundOn()) sayZh(w.zh, vDragon); else talk(vDragon, 1400);
    if (again) { const b = card.querySelector(".bjd-again"); if (b) b.focus({ preventScroll: true }); }
  }
  /* the characters write themselves in, one after another (ink.js, fetched the first time) */
  let inkReady = null;
  function inkLib() {
    if (window.BJInk) return Promise.resolve(window.BJInk);
    if (!inkReady) inkReady = new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL("ink.js" + V, BASE).href; s.onload = () => ok(window.BJInk); s.onerror = () => { inkReady = null; no(new Error("offline")); }; document.head.appendChild(s); });
    return inkReady;
  }
  function writeIn(cells, w) {
    if (reduced() || (window.BJFx && !window.BJFx.rich())) return;
    inkLib().then(I => I.get(w.zh).then(async (inks) => {
      if (current !== w || !cells[0].isConnected) return;
      const pens = [...w.zh].map((c, i) => { if (!inks[c]) return null; const p = I.draw(c, inks[c]); cells[i].textContent = ""; cells[i].appendChild(p.el); return p; });
      for (const p of pens) { if (current !== w) return; if (p) await p.write(1.8); }
    })).catch(() => {});
  }
  function show(again) {
    if (!veil) buildVeil();
    if (!again) opener = document.activeElement;
    veil.hidden = false;
    document.documentElement.style.overflow = "hidden";
    if (!again) card.focus({ preventScroll: true });
    if (!body.children.length || again) {
      if (!body.children.length) { body.textContent = ""; body.appendChild(el("p", "bjd-wait", "Finding you a phrase…")); }
      chengyuList().then(list => { if (!veil.hidden) fill(list, again); })
        .catch(() => { body.textContent = ""; body.appendChild(el("p", "bjd-wait", "Couldn't fetch a phrase just now. Check your connection and try again")); });
    } else if (current && soundOn()) sayZh(current.zh, vDragon);
    try { document.dispatchEvent(new CustomEvent("bj-dragon-ask")); } catch (e) {}
  }
  function close() {
    if (!veil || veil.hidden) return;
    veil.hidden = true;
    document.documentElement.style.overflow = "";
    try { if (player) player.pause(); } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    hush(vDragon);
    body.textContent = "";   /* a fresh phrase next time */
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- put dragons into the page ---------- */
  function mount(root) {
    (root || document).querySelectorAll("[data-bj-dragon]").forEach(box => {
      if (box.querySelector(".bjd")) return;
      const d = make(box.getAttribute("data-bj-dragon") || "point", box.hasAttribute("data-bj-idle") ? "idle" : "");
      box.insertBefore(d, box.firstChild);
    });
    (root || document).querySelectorAll("[data-bj-ask]").forEach(b => {
      if (b._bjAsk) return;
      b._bjAsk = true;
      b.addEventListener("click", (e) => { e.preventDefault(); show(false); });
      b.addEventListener("pointerenter", () => { chengyuList().catch(() => {}); }, { once: true });   /* start fetching the list as the pointer arrives */
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mount());
  else mount();

  window.BJDragon = { say: (t) => { if (soundOn()) sayZh(t, null); }, make, set, react, talk, hush, ask: () => show(false), close, mount, poses: Object.keys(POSES) };
})();
