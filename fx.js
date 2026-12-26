/* Beijing Jake: graphics (Low, Medium or High), the red pen, and the small celebrations.
   Loaded first on every page, so the page is drawn at the right level from the start.

     Low      grainy, like a photocopied worksheet. Nothing moves
     Medium   colour, and only the movement that tells you something
     High     everything: characters write themselves, petals fall, pages turn

   The choice is kept on this device only, because a phone and a laptop may want different things.
   With no choice made: High, or Medium for anyone whose device asks for less motion or less data. */
/* Everything's open, on both sites: every list, the Scribe and uploading your own words, with no log-in. Jake's choice, 23 December 2026, to grow as fast as possible.
   false puts the log-in walls back. Homework and classes need an account either way, because a tutor has to know who's who */
if (window.BJ_OPEN === undefined) window.BJ_OPEN = true;
(function () {
  "use strict";
  if (window.BJFx) return;
  const root = document.documentElement, KEY = "bj-fx", LEVELS = ["low", "medium", "high"], NS = "http://www.w3.org/2000/svg";
  const chosen = () => { try { const v = localStorage.getItem(KEY); return LEVELS.includes(v) ? v : ""; } catch (e) { return ""; } };
  const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const auto = () => { const c = navigator.connection || {}; return calm() || c.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) ? "medium" : "high"; };
  const level = () => chosen() || auto();
  const moves = () => level() !== "low" && !(calm() && !chosen());   /* may anything move at all? */
  const rich = () => level() === "high" && moves();
  const listeners = new Set();

  function apply() {
    root.dataset.fx = level();
    root.toggleAttribute("data-still", !moves());
    let vt = document.getElementById("bj-turn");   /* pages turn into one another, where the browser can */
    if (rich() && !vt) { vt = document.createElement("style"); vt.id = "bj-turn"; vt.textContent = "@view-transition{navigation:auto}"; (document.head || root).appendChild(vt); }
    else if (!rich() && vt) vt.remove();
    if (level() === "low") grain();
  }
  /* The photocopier: a small tile of noise, made here so there's nothing to download */
  function grain() {
    if (root.style.getPropertyValue("--grain")) return;
    try {
      const n = 220, c = document.createElement("canvas"); c.width = c.height = n;
      const x = c.getContext("2d"), d = x.createImageData(n, n);
      for (let i = 0; i < d.data.length; i += 4) { const r = Math.random(), v = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r > .985 ? 120 : r * 62; }
      x.putImageData(d, 0, 0);
      root.style.setProperty("--grain", "url(" + c.toDataURL() + ")");
    } catch (e) {}
  }
  function set(v) {
    if (!LEVELS.includes(v)) return;
    try { localStorage.setItem(KEY, v); } catch (e) {}
    apply();
    document.querySelectorAll(".fx-pick input").forEach(i => { i.checked = i.value === v; });
    listeners.forEach(fn => { try { fn(v); } catch (e) {} });
  }
  apply();
  try { matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", apply); } catch (e) {}
  window.addEventListener("storage", (e) => { if (e.key === KEY) { apply(); document.querySelectorAll(".fx-pick input").forEach(i => { i.checked = i.value === level(); }); listeners.forEach(fn => fn(level())); } });

  /* ---------- how Door Run looks: classic, futuristic or simple. Kept on this device too ----------
     Classic is what run.css says. The others each have a stylesheet that goes on after it, and drawings in run-styles.js, and nobody fetches those until they want them.
       wear()      run.html calls this straight after its own stylesheet, while the page is still loading
       lookTo(v)   changes it there and then. A promise: false if the files didn't come */
  const LOOK = "bj-look", LOOKS = { classic: "Classic", futuristic: "Futuristic", simple: "Simple" }, tellLook = new Set(), SELF = (document.currentScript || {}).src || "", AT = SELF.replace(/fx\.js.*$/, ""), VER = (/\?v=\d+$/.exec(SELF) || [""])[0], sheetAt = (v) => AT + "look-" + v + ".css" + VER, drawingsAt = AT + "run-styles.js" + VER;
  const lookOf = () => { try { const v = localStorage.getItem(LOOK); return Object.prototype.hasOwnProperty.call(LOOKS, v) ? v : "classic"; } catch (e) { return "classic"; } }; let worn = "classic", wearing = false, asked = 0;
  const dress = (v) => { worn = v; if (v === "classic") delete root.dataset.look; else root.dataset.look = v; };
  function wear() {
    wearing = true; const v = lookOf(); if (v === "classic") return; dress(v);
    document.write('<link rel="stylesheet" data-look-sheet href="' + sheetAt(v) + '"><script src="' + drawingsAt + '"><\/script>'); const l = document.querySelector("[data-look-sheet]"); if (l) l.addEventListener("error", () => { if (worn === v) { l.remove(); dress("classic"); told("classic"); } });
  }
  const told = (v) => tellLook.forEach(fn => { try { fn(v); } catch (e) { setTimeout(() => { throw e; }); } }), fetched = (e) => new Promise((ok, no) => { e.addEventListener("load", () => ok(e)); e.addEventListener("error", () => { e.remove(); no(new Error("offline")); }); document.head.appendChild(e); });
  let drawings = null; const drawn = () => window.BJStyles ? Promise.resolve() : drawings || (drawings = fetched(Object.assign(document.createElement("script"), { src: drawingsAt })).catch((e) => { drawings = null; throw e; }));
  async function lookTo(v, only) {
    if (!wearing || !Object.prototype.hasOwnProperty.call(LOOKS, v)) return false; const me = ++asked; let l = null;
    if (v !== "classic" && v !== worn) { try { l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: sheetAt(v), media: "not all" }); l.dataset.lookSheet = ""; await Promise.all([fetched(l), drawn()]); } catch (e) { l.remove(); return false; } if (me !== asked) { l.remove(); return true; } }
    if (!only) try { v === "classic" ? localStorage.removeItem(LOOK) : localStorage.setItem(LOOK, v); } catch (e) {}
    if (v === worn) return true; if (l) l.media = "all"; document.querySelectorAll("[data-look-sheet]").forEach(x => { if (x !== l) x.remove(); }); dress(v); told(v); return true;
  }
  window.addEventListener("storage", (e) => { if (e.key === LOOK) lookTo(lookOf(), true); });

  /* ---------- the choice itself: three buttons, wherever there's a data-fx-control ---------- */
  const NAMES = { low: ["Low", "Grainy, like a photocopy. Nothing moves"], medium: ["Medium", "In colour, moving only when it helps"], high: ["High", "Everything moves"] };
  let nth = 0;
  function control(host) {
    if (!host || host.dataset.fxReady) return; host.dataset.fxReady = "1";
    const name = "fx-" + (++nth), box = document.createElement("div"); box.className = "fx-pick seg"; box.setAttribute("role", "radiogroup"); box.setAttribute("aria-label", "Graphics");
    LEVELS.forEach(v => {
      const i = document.createElement("input"), l = document.createElement("label");
      i.type = "radio"; i.name = name; i.id = name + "-" + v; i.value = v; i.checked = v === level(); l.htmlFor = i.id; l.textContent = NAMES[v][0]; l.title = NAMES[v][1];
      i.addEventListener("change", () => { if (i.checked) set(v); }); box.append(i, l);
    });
    host.appendChild(box);
  }

  /* ---------- the red pen ---------- */
  const PATHS = {
    tick: { box: "0 0 64 54", d: ["M5 31C10 35 15 42 19 49C26 32 41 14 60 4", "M6 28C11 33 16 41 19 48C28 29 42 13 58 6", "M4 33C9 35 14 41 18 49C24 34 38 13 61 3"] },
    cross: { box: "0 0 56 56", d: ["M8 8C20 20 34 35 49 49M48 7C36 19 21 34 8 50", "M9 7C21 21 35 34 48 50M50 9C37 20 20 35 7 48"] },
    circle: { box: "0 0 120 64", d: ["M70 6C40 1 7 10 5 32C3 54 42 62 74 57C104 52 118 38 113 24C108 9 78 3 52 8", "M64 5C32 2 5 14 6 34C7 55 50 63 82 55C108 48 119 32 110 18C101 6 70 2 46 9"], stretch: true },
    line: { box: "0 0 120 10", d: ["M2 6C30 2 70 9 118 4"], stretch: true },
    double: { box: "0 0 120 20", d: ["M3 6C34 2 78 9 117 4M10 16C40 12 80 18 110 13"], stretch: true }
  };
  const el = (tag, at) => { const e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(k => e.setAttribute(k, at[k])); return e; };
  function mark(host, kind, o) {
    o = o || {}; const p = PATHS[kind]; if (!host || !p) return null;
    const s = el("svg", { viewBox: p.box, class: "pen pen-" + kind + (o.cls ? " " + o.cls : ""), "aria-hidden": "true" }); if (p.stretch) s.setAttribute("preserveAspectRatio", "none");
    const list = p.d, d = list[Math.floor(Math.random() * list.length)].split(/(?=M)/); let wait = o.delay || 0;
    d.forEach(x => {
      const path = el("path", { d: x, pathLength: "100" }); if (p.stretch) path.setAttribute("vector-effect", "non-scaling-stroke"); s.appendChild(path);
      if (moves() && path.animate) { const ms = kind === "circle" ? 420 : kind === "tick" ? 260 : 180; path.style.strokeDasharray = p.stretch ? "" : "100"; if (!p.stretch) path.animate([{ strokeDashoffset: 100, opacity: 0 }, { strokeDashoffset: 96, opacity: 1, offset: .05 }, { strokeDashoffset: 0, opacity: 1 }], { duration: ms, delay: wait, easing: "cubic-bezier(.4,.1,.3,1)", fill: "both" }); wait += ms * .8; }
    });
    if (p.stretch && moves() && s.animate) s.animate([{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% -5% -20% 0)" }], { duration: 380, delay: o.delay || 0, easing: "ease-out", fill: "both" });
    host.appendChild(s); return s;
  }
  /* 小红花 xiǎo hóng huā, the little red flower a Chinese teacher sticks on good work */
  function flower(o) {
    o = o || {};
    const s = el("svg", { viewBox: "0 0 100 100", class: "flower" + (o.big ? " big" : "") + (o.cls ? " " + o.cls : ""), "aria-hidden": "true" });
    if (o.big) { for (let i = 0; i < 10; i++) s.appendChild(el("path", { d: "M50 50C38 34 38 10 50 3C62 10 62 34 50 50Z", class: "petal back", transform: "rotate(" + (i * 36 + 18) + " 50 50)" })); s.appendChild(el("path", { d: "M40 70L30 99L41 92L48 99L50 74ZM60 70L70 99L59 92L52 99L50 74Z", class: "ribbon" })); }
    const n = o.big ? 8 : 5; for (let i = 0; i < n; i++) s.appendChild(el("path", { d: o.big ? "M50 50C36 38 36 18 50 12C64 18 64 38 50 50Z" : "M50 52C29 46 27 14 50 8C73 14 71 46 50 52Z", class: "petal", transform: "rotate(" + (i * 360 / n) + " 50 50)" }));
    s.appendChild(el("circle", { cx: 50, cy: 50, r: o.big ? 13 : 12, class: "eye" }));
    return s;
  }
  function stick(node) { if (node && moves() && node.animate) node.animate([{ transform: "translateY(-46px) rotate(-38deg) scale(1.9)", opacity: 0 }, { transform: "translateY(0) rotate(6deg) scale(.86)", opacity: 1, offset: .62 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.3,.9,.4,1)" }); }

  /* Petals: red paper, thrown from one spot. High only */
  function petals(from, n) {
    if (!rich() || document.hidden) return;
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 }, x = r.left + r.width / 2, y = r.top + r.height / 2, box = document.createElement("div");
    box.className = "petals"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
    const tones = ["var(--red)", "var(--red)", "var(--coral)", "var(--yolk)"]; let last = 0;
    for (let i = 0; i < (n || 26); i++) {
      const p = document.createElement("i"), a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 130 + Math.random() * 190, dx = Math.cos(a) * v, up = Math.sin(a) * v, fall = 260 + Math.random() * 280, ms = 1300 + Math.random() * 1100, spin = (Math.random() - .5) * 900;
      p.style.cssText = "left:" + x + "px;top:" + y + "px;background:" + tones[i % 4] + ";width:" + (9 + Math.random() * 9) + "px;height:" + (7 + Math.random() * 6) + "px"; box.appendChild(p);
      p.animate([{ transform: "translate(0,0) rotate(0) scale(.4)", opacity: 1 }, { transform: "translate(" + dx * .8 + "px," + up + "px) rotate(" + spin * .4 + "deg) scale(1)", opacity: 1, offset: .32, easing: "cubic-bezier(.3,0,.7,1)" }, { transform: "translate(" + dx * 1.25 + "px," + (up + fall) + "px) rotate(" + spin + "deg) scale(.9)", opacity: 0 }], { duration: ms, easing: "cubic-bezier(.1,.7,.4,1)", fill: "both" });
      last = Math.max(last, ms);
    }
    setTimeout(() => box.remove(), last + 60);
  }
  /* A number that counts up to where it's going */
  function count(node, to, ms, from) {
    if (!node) return; const say = (v) => { node.textContent = Math.round(v).toLocaleString("en-GB"); };
    if (!moves() || document.hidden || !(to > 0)) return say(to);
    const t0 = performance.now(), a = from || 0, d = ms || 700; say(a);
    (function step(t) { const k = Math.min(1, (t - t0) / d); say(a + (to - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  /* Drop-downs that open smoothly. The browser does the opening, this only animates the height */
  function fold(d) {
    if (!d || d.dataset.fold) return; d.dataset.fold = "1";
    const s = d.querySelector(":scope > summary"), b = d.querySelector(":scope > .fold-body"); if (!s || !b) return;
    let run = null;
    s.addEventListener("click", (e) => {
      if (d.bjFill) d.bjFill();   /* a drop-down that fills itself the first time it's opened */
      if (!moves() || !b.animate) return;
      e.preventDefault(); if (run) run.cancel();
      const closing = d.open && !d.classList.contains("closing"), h = b.offsetHeight;
      d.classList.toggle("closing", closing);
      if (!closing) d.open = true;
      const full = b.scrollHeight, from = closing ? h : (h && h < full ? h : 0), to = closing ? 0 : full;
      b.style.overflow = "hidden";
      run = b.animate([{ height: from + "px", opacity: closing ? 1 : .35 }, { height: to + "px", opacity: closing ? .35 : 1 }], { duration: Math.min(420, 170 + full * .22), easing: "cubic-bezier(.2,.8,.2,1)" });
      run.onfinish = () => { run = null; b.style.overflow = ""; if (closing) { d.open = false; d.classList.remove("closing"); } };
      run.oncancel = () => { b.style.overflow = ""; };
    });
  }
  function mount(scope) { (scope || document).querySelectorAll("[data-fx-control]").forEach(control); (scope || document).querySelectorAll("details.fold").forEach(fold); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mount()); else mount();

  /* The device's own Chinese voice, for words with no recording. Google's first, then the natural ones, then the plain ones.
     A Mac also comes with joke voices (Eddy, Grandpa, Rocko and friends) and lists them first: they're only used if there's nothing else */
  const JOKES = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i, MEN = /li-?mu|kangkang|yunxi|yunyang|yunjian|yunye|yunze|yunfeng|yunhao|yunxia|zhiwei|yunjhe|\bmale\b|\u7537/i;
  function voice(man) {
    let all = []; try { all = speechSynthesis.getVoices() || []; } catch (e) {} const tag = (v) => (v.lang || "").toLowerCase().replace("_", "-");
    const mark = (v) => (/^(zh-cn|cmn|zh-hans|zh-sg)/.test(tag(v)) ? 60 : /^zh-tw|^zh-hant/.test(tag(v)) ? 5 : 20) + (/google/i.test(v.name) ? 30 : /premium|enhanced|natural|neural|online/i.test(v.name) ? 20 : /ting-?ting|\u5a77\u5a77|xiaoxiao|huihui/i.test(v.name) ? 10 : 0) - (JOKES.test(v.name) ? 50 : 0) + (!man === !MEN.test(v.name) ? 12 : 0);
    return all.filter(v => /^(zh|cmn)/.test(tag(v)) && !/^zh-(hk|mo)/.test(tag(v)) && !/cantonese|\u7ca4|\u7cb5/i.test(v.name)).sort((a, b) => mark(b) - mark(a))[0] || null;
  }
  try { speechSynthesis.getVoices(); } catch (e) {}   /* the list takes a moment to arrive, so it's asked for early */

  window.BJFx = { look: () => worn, wear, lookTo, LOOKS, onLook: (fn) => { tellLook.add(fn); return () => tellLook.delete(fn); }, voice, level, set, moves, rich, on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, control, mount, fold, mark, flower, stick, petals, count, NAMES };
})();
