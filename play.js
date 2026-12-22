/* Dragon Gate, 龙门 lóngmén: the game.
   The words are in play-data.js, the picture is play-scene.js, the strokes are play-ink.json. Works without an account.

   A climb   six new characters, the words they make, then a four-character idiom at the gate. A wrong answer costs him a scale and comes
             back a little later, so everybody gets there in the end. Three scales left is a clean climb
   Today     five words and an idiom, the same for everybody, new at midnight
   Endless   no gate. Three scales and it's over
   A friend  #vs=... the same questions in the same order, and who loses fewer scales (duel.js)

   Saved with the Word Driller's progress, so it syncs the same way:
     progress.game = { l: { climb: [scales left + 1, right first time] }, d: { day: [scales left + 1, right first time] }, s: { idiom: when }, best }
   Every answer counts towards the day's flower, and any word that's also in a module comes back in Today's ten */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), X = window.BJFx, S = window.BJSound, D = window.BJDuel, CL = window.BJ_CLIMBS, EXTRA = window.BJ_EXTRA;
  const { el, btn, zhEl, zhPy, plural, cap, sleep, dayKey, dayNo, seeded, shuffle, readAll, gameOf: gameIn, todo, answer: count, save: keep, vol, unlock, say, sound, clip, hush, hear, SPEAKER, OFF } = window.BJKit, gameOf = (p) => gameIn(p, "game");
  const CHARS = CL.flatMap((c, i) => c.chars.map(x => Object.assign(x, { c: i }))), byZh = new Map(CHARS.map(x => [x.zh, x])), WORDS = CL.flatMap((c, i) => c.words.map(x => Object.assign(x, { c: i }))).concat(EXTRA.map(x => Object.assign(x, { c: 9 })));

  /* ================= what's saved ================= */
  let G = gameOf(readAll()); const save = (change) => { G = keep("game", change); };
  const N = (a, b) => { try { if (window.BJCount) window.BJCount(a, b); } catch (e) {} };
  const tag = (p) => p.own ? "own" : p.kind === "words" ? p.src : (p.src || p.kind).replace(/[ab]$/, "");   /* for the count: never the name of anybody's own list */
  const passed = (i) => !!(G.l[i] && G.l[i][0] > 0), left = (a) => a && a[0] > 0 ? a[0] - 1 : -1;

  /* ================= the questions ================= */
  const others = (list, x, n, r, near) => { const pool = list.filter(o => o.zh !== x.zh && o.en !== x.en), close = near ? pool.filter(near) : pool; return shuffle(close.length >= n ? close : pool, r).slice(0, n); };
  const Q = {
    /* a character from a clue: no Chinese needed, just look */
    find: (x, n, clue, r) => ({ t: "find", x, clue, opts: shuffle([x].concat(others(CHARS, x, n - 1, r, o => o.c === x.c)), r) }),
    mean: (x, r) => ({ t: "mean", x, opts: shuffle([x].concat(others(CHARS, x, 2, r, o => o.c === x.c)), r).map(o => ({ en: o.en, ok: o === x })) }),
    word: (x, r) => ({ t: "word", x, opts: shuffle([{ en: x.en, ok: true }].concat(x.no.map(en => ({ en, ok: false }))), r) }),
    make: (x, r) => ({ t: "make", x, g: x.parts, tiles: shuffle([...x.zh].concat(others(CHARS, x, 2, r, o => !x.zh.includes(o.zh) && o.c < 4).map(o => o.zh)), r) }),
    build: (x, r) => ({ t: "build", x, g: x.g, tiles: shuffle([...x.zh].concat(others(CHARS, x, 2, r, o => !x.zh.includes(o.zh)).map(o => o.zh)), r) }),
    sense: (x, rows, r) => ({ t: "sense", x, opts: shuffle([x].concat(shuffle(rows.filter(o => o.zh !== x.zh).sort((a, b) => Math.abs(a.en.length - x.en.length) - Math.abs(b.en.length - x.en.length)).slice(0, 4), r).slice(0, 2)), r).map(o => ({ en: o.en, ok: o === x })) })
  };
  const makeable = (w, known) => [...w.zh].length === 2 && w.parts.length === 2 && [...w.zh].every(ch => known ? known.has(ch) : byZh.has(ch));
  /* seed and first: a friend's climb, made again exactly as they had it */
  function climbPlan(i, seed, first) {
    if (seed == null) seed = Math.floor(Math.random() * 1e9); if (first == null) first = !passed(i);
    const c = CL[i], C = c.chars, r = seeded(seed), bosses = CL.map(x => x.boss), known = new Set(CHARS.filter(x => x.c <= i).map(x => x.zh)), W = first ? c.words : shuffle(c.words, r); let qs;
    const spare = c.words.concat(WORDS.filter(w => w.c < i)).filter(w => makeable(w, known));
    if (first) {
      const k = spare[0]; qs = [Q.find(C[0], i ? 3 : 2, true, r), Q.find(C[1], 3, true, r), Q.mean(C[0], r), Q.find(C[2], 3, true, r), Q.word(W[0], r), Q.find(C[3], 3, true, r), Q.find(C[4], 3, true, r), Q.mean(C[2], r), Q.word(W[1], r)];
      if (C[5]) qs.push(Q.find(C[5], 3, true, r)); qs.push(Q.word(W[2], r)); if (k) qs.push(Q.make(k, r)); if (W[3]) qs.push(Q.word(W[3], r));
    } else {   /* second time round there are no clues, and more words to make */
      const s = shuffle(C, r), mk = shuffle(spare, r).slice(0, 3); qs = [Q.mean(s[0], r), Q.find(s[1], 4, false, r), Q.word(W[0], r), Q.mean(s[2], r), Q.find(s[3], 4, false, r), Q.word(W[1], r)].concat(mk[0] ? Q.make(mk[0], r) : [], Q.word(W[2], r), mk[1] ? Q.make(mk[1], r) : [], Q.mean(s[4], r), mk[2] ? Q.make(mk[2], r) : []);
    }
    return { kind: "climb", i, seed, src: "climb-" + (i + 1) + (first ? "a" : "b"), title: c.name, boss: c.boss, qs: qs.concat(Q.build(c.boss, r), Q.sense(c.boss, bosses, r)) };
  }
  /* a climb with any words you like: from the Word Driller, or your own. The gate still opens with four characters */
  const same = (a, b) => a.zh === b.zh || a.en.toLowerCase() === b.en.toLowerCase() || (a.sen && b.sen && a.sen.some(s => b.sen.includes(s)));
  function wordQ(w, o, r, kind) {
    const picks = []; for (const p of shuffle(o.pool, r).concat(shuffle(WORDS, r))) { if (picks.length === 2) break; if (!same(p, w) && !picks.some(k => same(k, p))) picks.push(p); }
    const x = Object.assign({ m: w.own ? 0 : 1 }, w), cs = [...w.zh], all = shuffle([x].concat(picks), r);
    if (kind === 2 && cs.length > 1 && cs.length < 5 && w.han.length === cs.length) { const odd = shuffle([...new Set(o.pool.flatMap(p => p.han).concat(CHARS.map(c => c.zh)))].filter(c => !cs.includes(c)), r).slice(0, 2); return { t: "make", x, g: [], tiles: shuffle(cs.concat(odd), r) }; }
    return kind === 1 ? { t: "pick", x, opts: all.map(p => ({ zh: p.zh, py: p.py, ok: p === x })) } : { t: "word", x, opts: all.map(p => ({ en: p.en, ok: p === x })) };
  }
  function wordsPlan(o, src) { const r = Math.random, ws = shuffle(o.words, r).slice(0, 9), bosses = CL.map(c => c.boss), boss = bosses[Math.floor(r() * bosses.length)], n = Math.max(6, ws.length); let k = 0; const qs = [...Array(n)].map((_, i) => { const q = wordQ(ws[i % ws.length], o, r, k); if (k !== 2 || q.t === "make") k = (k + 1) % 3; return q; }); return { kind: "words", src, own: !!o.mine, title: o.title, boss, qs: qs.concat(Q.build(boss, r), Q.sense(boss, bosses, r)) }; }
  /* today's: made from the date, so it's the same for everybody. The idiom is one of the 72 on the home page, never the same one on the same day */
  async function todayPlan(on) {
    const d = on || dayNo(), r = seeded(d + 77), n = (((d * 7 + 31) % 72) + 72) % 72, pack = await fetch("idioms/" + Math.floor(n / 12) + ".json").then(x => { if (!x.ok) throw new Error("offline"); return x.json(); }); window.BJInk.learn(pack.ink);
    const w = pack.rows[n % 12], boss = Object.assign({ v: 1 }, w), ws = shuffle(WORDS, r), mk = ws.filter(x => makeable(x))[0], five = ws.filter(x => x !== mk).slice(0, 4), xmas = /1225$/.test(dayKey()) && WORDS.find(x => x.zh === "火鸡"); if (xmas && !five.includes(xmas) && mk !== xmas) five[0] = xmas;
    const qs = five.map(x => Q.word(x, r)); qs.splice(2, 0, Q.make(mk, r)); return { kind: "today", key: on ? "" : dayKey(), seed: d, src: "today", title: "Today's climb", boss, qs: qs.concat(Q.build(boss, r), Q.sense(boss, pack.rows, r)) };
  }
  function endlessNext(n, recent) {
    const r = Math.random, fresh = (l) => { const a = l.filter(x => !recent.includes(x.zh)); return a[Math.floor(r() * a.length)] || l[0]; }; let q; const top = Math.max(1, ...Object.keys(G.l).map(Number), Math.floor(n / 5)), chars = CHARS.filter(x => x.c <= top);
    if (n > 0 && n % 10 === 9) { const b = fresh(CL.map(c => c.boss)); q = Q.build(b, r); } else if (plan.o) q = wordQ(fresh(plan.o.words), plan.o, r, Math.floor(r() * 3)); else { const p = r(); q = p < .42 ? Q.word(fresh(WORDS), r) : p < .66 ? Q.make(fresh(WORDS.filter(w => makeable(w))), r) : p < .84 ? Q.mean(fresh(chars), r) : Q.find(fresh(chars), n > 12 ? 4 : 3, false, r); }
    recent.push(q.x.zh); if (recent.length > 14) recent.shift(); return q;
  }

  /* ================= the panel ================= */
  let scene = null, run = 0, turn = 0, busy = false, answer = null, skip = null; const Pn = $("panel"), live = $("live");
  function cell(ch, o) {
    o = o || {}; const b = el(o.tag || "span", "tzg" + (o.cls ? " " + o.cls : "")); if (o.tag === "button") b.type = "button"; b.lang = "zh-CN"; b.textContent = ch || ""; if (ch && !o.tag) b.setAttribute("aria-hidden", "true"); return b;
  }
  /* the character writes itself where it stands */
  const inkIn = (box, ch, speed) => window.BJInk.get(ch).then(I => { if (!I[ch] || !X.moves()) return; const p = window.BJInk.draw(ch, I[ch], { trace: true }); box.textContent = ""; box.appendChild(p.el); return X.rich() ? p.write(speed || 1.5) : p.show(); }).catch(() => {});
  const keyHint = (b, i) => { const k = el("kbd", "", String(i + 1)); k.setAttribute("aria-hidden", "true"); b.appendChild(k); };
  function boxes(x, g, py, open) {   /* the word in writing boxes, each with what it means underneath */
    const row = el("div", "bx"), cs = [...x.zh], parts = g || []; const cells = [];
    if (parts.length && parts.length !== cs.length) { const all = el("div", "bx-1 wide"); const w = el("div", "bx-row"); cs.forEach(ch => { const t = cell(ch); w.appendChild(t); cells.push(t); }); all.append(w, el("span", "g", parts.join(", "))); row.appendChild(all); }
    else cs.forEach((ch, i) => { const o = el("div", "bx-1"), t = cell(open ? "" : ch); if (py) o.appendChild(el("span", "p", py[i])); o.append(t); if (parts[i]) o.appendChild(el("span", "g", parts[i])); row.appendChild(o); cells.push(t); });
    row.style.setProperty("--n", cs.length); return { row, cells };
  }
  function head(small, big, hint) { const d = el("div", "q-head"), h = el("h2", "q-h"); h.tabIndex = -1; h.id = "q-h"; if (small) h.append(el("span", "q-small", small + " ")); if (big) h.append(typeof big === "string" ? el("span", "q-big", big) : big); d.appendChild(h); if (hint) d.appendChild(rich(hint, "q-hint")); return d; }
  /* English with Chinese in it: the Chinese gets the right font and language */
  const rich = (text, cls) => { const p = el("p", cls); String(text).split(/([\u3400-\u9fff]+)/).forEach((s, i) => { if (s) p.append(i % 2 ? zhEl("span", "zh", s) : s); }); return p; };

  /* shows a question and waits for the answer: { ok, box } */
  let nowQ = null;
  function ask(q) {
    nowQ = q; return new Promise(resolve => {
      const x = q.x, at = turn; Pn.textContent = ""; Pn.className = "panel t-" + q.t; answer = null; let done = false;
      const finish = (ok, node) => { if (done || at !== turn) return; done = true; answer = null; resolve({ ok, node }); };
      const pick = (list, isOk) => { const bs = [...list.children]; answer = (i) => { const b = bs[i]; if (b && !b.disabled) b.click(); }; bs.forEach((b, i) => b.addEventListener("click", () => { if (done) return; bs.forEach(o => { o.disabled = true; }); const ok = isOk(i), right = bs.findIndex((o, j) => isOk(j)); b.classList.add(ok ? "right" : "wrong"); if (!ok) Pn.classList.add("missed"); X.mark(b, ok ? "tick" : "cross"); if (!ok) { bs[right].classList.add("right"); X.mark(bs[right].querySelector(".ot") || bs[right], "circle", { delay: 380 }); } finish(ok, bs[right]); })); };
      if (q.t === "find") {
        Pn.appendChild(head("Which one means", x.en, q.clue ? x.hook : "")); const o = el("div", "opts chars"); o.dataset.n = q.opts.length; q.opts.forEach((c, i) => { const b = cell(c.zh, { tag: "button", cls: "op" }); b.setAttribute("aria-label", c.zh); keyHint(b, i); o.appendChild(b); }); Pn.appendChild(o); pick(o, i => q.opts[i] === x);
      } else if (q.t === "mean" || q.t === "word" || q.t === "sense") {
        if (q.t === "mean") { const w = el("div", "one"), t = cell(x.zh, { cls: "big" }); w.append(t, head("", "What does this one mean?")); Pn.appendChild(w); inkIn(t, x.zh, 1.7); say(x); }
        else if (q.t === "word") { const b = boxes(x, x.parts, !x.parts && x.syl && x.syl.length === [...x.zh].length ? x.syl : null); Pn.append(b.row, x.parts ? head(cap(x.parts.join(" ")) + ".", "What is it?") : head("", "What does this one mean?")); if (!x.parts) say(x); b.cells.forEach((t, i) => { if (X.rich()) t.animate([{ transform: "translateY(-14px) rotate(" + (i % 2 ? 5 : -5) + "deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, delay: 90 * i, easing: "cubic-bezier(.2,1.3,.4,1)", fill: "backwards" }); }); }
        else { const b = boxes(x, null, x.py); Pn.append(b.row, head(x.lit + ".", "So what does it mean?")); }
        const o = el("div", "opts lines"); q.opts.forEach((c, i) => { const b = btn("op"); b.appendChild(el("span", "ot", c.en)); keyHint(b, i); o.appendChild(b); }); Pn.appendChild(o); pick(o, i => q.opts[i].ok);
      } else if (q.t === "pick") {
        Pn.appendChild(head("Which one means", x.en)); const o = el("div", "opts lines zhs"); q.opts.forEach((c, i) => { const b = btn("op"), s = el("span", "ot"); s.appendChild(zhPy(c.zh, c.py)); b.appendChild(s); keyHint(b, i); o.appendChild(b); }); Pn.appendChild(o); pick(o, i => q.opts[i].ok);
      } else {   /* make a word, or the four characters at the gate: tap them in order */
        const b = boxes(x, q.g, null, true); if (q.t === "make") Pn.append(head("Make", x.en), b.row); else Pn.append(head("The gate opens with four characters.", x.lit), b.row);
        const tiles = el("div", "tiles"), cs = [...x.zh]; let pos = 0, slipped = false; tiles.dataset.n = q.tiles.length; const show = () => b.cells.forEach((t, i) => t.classList.toggle("next", i === pos)); show();
        q.tiles.forEach((ch, i) => { const t = cell(ch, { tag: "button", cls: "op" }); t.setAttribute("aria-label", ch); keyHint(t, i); tiles.appendChild(t); t.addEventListener("click", () => {
          if (done || t.disabled || busy) return; const to = b.cells[pos];
          if (ch === cs[pos]) { t.disabled = true; t.classList.add("used"); fly(t, to, ch); S.pluck(run + pos, vol()); pos++; show(); if (pos === cs.length) { [...tiles.children].forEach(o => { o.disabled = true; }); Pn.classList.add("made"); setTimeout(() => finish(!slipped, b.row), X.moves() ? 340 : 0); } else tell("Right. Now " + (q.g[pos] || "the next one")); }
          else { X.mark(t, "cross"); setTimeout(() => t.querySelectorAll(".pen").forEach(p => p.remove()), 900); if (X.moves()) t.animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 260 }); S.drum(vol()); tell("Not that one. You're looking for " + (q.g[pos] || "another one")); if (!slipped) { slipped = true; busy = true; lose().then(() => { busy = false; if (over()) finish(false, b.row); }); } }
        }); });
        answer = (i) => { const t = tiles.children[i]; if (t && !t.disabled) t.click(); }; Pn.appendChild(tiles);
      }
      if (X.rich()) Pn.querySelectorAll(".op").forEach((b, i) => b.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, delay: 60 + i * 45, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" }));
      Pn.scrollTop = 0; fit(up === 0 && !log.length); const h = $("q-h"); if (h) h.focus({ preventScroll: true });
    });
  }
  function fly(from, to, ch) {   /* a tile drops into its box */
    to.textContent = ch; if (!X.moves()) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); to.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + a.width / b.width + ")", zIndex: 3 }, { transform: "none", zIndex: 3 }], { duration: 300, easing: "cubic-bezier(.3,1.1,.4,1)" });
  }
  const tell = (t) => { live.textContent = ""; requestAnimationFrame(() => { live.textContent = t; }); };
  function fit(quick) {
    if (!scene) return; const side = Pn.offsetLeft > 40, h = Pn.classList.contains("quiet") || side ? 0 : Pn.offsetHeight, st = $("stage"), v = scene.view(); scene.cover(h, side ? 0 : quick ? h : null); const vis = st.clientHeight - h;
    const d = $("dg-d"); d.style.bottom = Math.max(4, h + vis / 2 - 62 * scene.scale - 26) + "px"; d.style.width = Math.min(st.clientWidth * .5, 280, vis * .78) + "px";
  }
  /* what the answer was, along the bottom of the panel */
  function feedback(q, ok, extra) {
    const x = q.x, f = el("div", "fb " + (ok ? "good" : "bad")), t = el("div", "fb-t"), py = Array.isArray(x.py) ? x.py.join(" ") : x.py; const line = el("p"); line.append(zhEl("b", "zh", x.zh), " ", el("b", "py", py), q.t === "sense" || q.t === "build" ? "" : ". " + cap(x.en)); t.appendChild(line); if (extra) t.appendChild(rich(extra, "fb-n")); f.append(hear(x), t); const h = /mean|word|sense/.test(q.t) && Pn.querySelector(".q-head"); if (h) { h.replaceWith(f); f.tabIndex = -1; f.id = "q-h"; f.focus({ preventScroll: true }); } else Pn.appendChild(f); return f;
  }
  function pop(text) {   /* red pen, beside the carp */
    const s = scene.spot(), n = el("span", "pop pen-note"); n.append(...(typeof text === "string" ? [text] : [text])); $("stage").appendChild(n); const w = n.offsetWidth, max = $("stage").clientWidth; n.style.left = Math.max(8, Math.min(max - w - 8, s.x - w / 2 + 50)) + "px"; n.style.top = Math.max(8, s.y - 96) + "px";
    if (X.moves()) n.animate([{ transform: "rotate(-8deg) scale(.4)", opacity: 0 }, { transform: "rotate(-6deg) scale(1.12)", opacity: 1, offset: .16 }, { transform: "rotate(-6deg) scale(1)", opacity: 1, offset: .75 }, { transform: "translateY(-26px) rotate(-6deg)", opacity: 0 }], { duration: 1500, fill: "forwards" }).onfinish = () => n.remove(); else setTimeout(() => n.remove(), 1500);
  }

  /* ================= a climb, from the river to the gate ================= */
  let plan = null, scales = 3, up = 0, need = 0, firsts = 0, began = 0, touched = 0, log = [], stage = 0, met = new Map(); const over = () => !!plan && plan.kind === "endless" && scales <= 0;
  const SCALE = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M2.5 12.5A10.5 10.5 0 0 1 23.500 12.500C23.500 19 18 22.500 13 24.500C8 22.500 2.500 19 2.500 12.500Z"/><path class="rib" d="M13 21V9M10.500 20L6.500 11M15.500 20L19.500 11"/></svg>';
  function bar() { const b = $("scales"); b.textContent = ""; for (let i = 0; i < 3; i++) { const s = el("span", i < scales ? "" : "gone"); s.innerHTML = SCALE; b.appendChild(s); } b.setAttribute("aria-label", plural(scales, "scale") + " left"); $("far-t").textContent = plan.kind === "endless" ? plural(up, "fall") : up + " of " + need; $("far-f").style.width = (plan.kind === "endless" ? Math.min(100, up / Math.max(1, G.best || 20) * 100) : up / need * 100) + "%"; }
  async function lose() { run = 0; const had = scales; scales = Math.max(0, scales - 1); bar(); if (scales < had) { const s = $("scales").children[scales]; if (X.moves() && s) s.animate([{ transform: "scale(1.5) rotate(-20deg)" }, { transform: "none" }], { duration: 380 }); } await scene.slip(had === 0); }
  const steps = (e) => { const v = vol(); if (e === "leap") S.leap(v); else if (e === "land") S.splash(v); else if (e === "bonk") S.drum(v); else if (e === "flop") S.splash(v, true); else if (e === "gate") S.gong(v); };
  const wait = (ms) => new Promise(r => { const t = setTimeout(r, ms); skip = () => { clearTimeout(t); r(); }; });
  function next(label) { return new Promise(r => { const b = btn("btn next", label, () => { r(); }), f = Pn.querySelector(":scope > .fb"); skip = r; (f && Pn.classList.contains("t-find") ? f : Pn).appendChild(b); b.scrollIntoView({ block: "nearest" }); b.focus({ preventScroll: true }); }); }

  async function start(p, from) {
    const mine = ++turn; plan = p; scales = 3; up = 0; run = 0; firsts = 0; log = []; met = new Map(); stage = 0; began = touched = Date.now(); need = p.kind === "endless" ? 60 : p.qs.length; busy = false; open(p, from);
    const small = innerWidth < 900; if (!scene) { scene = window.BJScene($("falls"), { falls: need, tall: small ? 2.35 : 3, eye: small ? .74 : .7 }); scene.on(steps); } else scene.reset(need); scene.pause(false); bar(); S.river(vol() * .9); N("start", "play:" + tag(p));
    const recent = [], queue = p.kind === "endless" ? [endlessNext(0, recent)] : p.qs.slice(), seen = new Set();
    while (queue.length) {
      const q = queue.shift(), asked = Date.now(), a = await ask(q); if (mine !== turn) return; const now = Date.now(); const took = (now - asked) / 1000;
      const x = q.x, fresh = !seen.has(q), real = q.t !== "find" || !q.clue; seen.add(q); if (fresh) { log.push(a.ok); if (a.ok) firsts++; if (real && x.m && !x.own && window.BJCount) window.BJCount.word(x.zh, a.ok); count(x.key || x.zh, a.ok, took, (x.m || q.t === "sense") && (a.ok || real)); met.set(x.zh, x); } else todo.secs += Math.min(60, took);
      if (todo.n >= 5) save();
      const built = q.t === "make" || q.t === "build";
      if (a.ok || (built && !over())) {   /* a word that got made counts, even with a slip on the way */
        if (a.ok) run++; const big = run >= 3, py = Array.isArray(x.py) ? x.py.join(" ") : x.py; if (!built) S.pluck(run - 1, vol()); const note = q.t === "find" ? (q.clue ? "" : x.hook) : q.t === "word" || q.t === "make" ? x.note : q.t === "mean" ? x.hook : ""; feedback(q, true, note); tell("Right. " + x.zh + " " + py + ", " + (q.t === "build" ? x.lit : x.en)); if (q.t === "find") inkIn(a.node, x.zh, 1.8);
        const cheer = run === 5 || run === 10 || run === 15; if (cheer) { const c = clip("good"); pop(run + " in a row"); say(x).then(() => mine === turn && c.play()); } else say(x); const read = wait((X.moves() ? 1000 : 1400) + (note ? note.length * 26 : 0) + (q.t === "word" || q.t === "make" ? 500 : 0) + (q.t === "build" ? 700 : 0) + (cheer ? 500 : 0));
        up++; await scene.leap(big); if (mine !== turn) return; bar();
        const grown = plan.kind === "endless" ? (up >= 20 ? 2 : up >= 10 ? 1 : 0) : (up / need > .66 ? 2 : up / need > .33 ? 1 : 0);
        if (grown > stage) { stage = grown; pop(stage === 1 ? "Whiskers !" : "Horns !"); S.flower(vol()); await scene.grow(stage); if (mine !== turn) return; }
        await read;
      } else {
        const said = ["Not quite", "No no no", "不对 bú duì"][Math.floor(Math.random() * 3)]; S.drum(vol()); if (!built) { const f = feedback(q, false, q.t === "mean" || (q.t === "find" && !q.clue) ? x.hook : x.note); f.querySelector(".fb-t").prepend(rich(said, "pen-note")); tell(said + ". It's " + x.zh + " " + (Array.isArray(x.py) ? x.py.join(" ") : x.py) + ", " + x.en); await lose(); if (mine !== turn) return; say(x); }
        if (over()) { await wait(900); break; } if (plan.kind !== "endless") { const stop = queue.findIndex(o => o.t === "build"), at = Math.min(3, stop < 0 ? queue.length : stop); queue.splice(at, 0, Object.assign({}, q, { opts: q.opts && shuffle(q.opts) })); seen.add(queue[at]); }
        await next("Got it");
      }
      if (mine !== turn) return; if (plan.kind === "endless" && up < need) queue.push(endlessNext(up, recent)); else if (plan.kind === "endless") break;
    }
    if (mine !== turn) return; finish(mine);
  }

  /* ================= the end ================= */
  const secs = () => Math.round((Date.now() - began) / 1000), clock = (s) => s < 60 ? plural(s, "second") : plural(Math.floor(s / 60), "minute") + (s % 60 ? " " + s % 60 + " seconds" : "");
  const LEFT = ["He got there. Just about", "Two plasters, but he got there", "One plaster. He'll live", "Not a scratch on him"];
  async function finish(mine) {
    const win = plan.kind !== "endless" || up >= need, took = secs(), best = G.best, old = plan.kind === "climb" ? left(G.l[plan.i]) : -1;
    save(g => { const at = Date.now(), better = (a, b) => [Math.max((a && a[0]) || 0, b[0]), Math.max((a && a[1]) || 0, b[1])]; if (plan.kind === "climb") g.l[plan.i] = better(g.l[plan.i], [scales + 1, firsts]); if (plan.kind === "today" && plan.key && !g.d[plan.key]) g.d[plan.key] = [scales + 1, firsts]; if (plan.boss && !g.s[plan.boss.zh]) g.s[plan.boss.zh] = at; if (plan.kind === "endless") g.best = Math.max(g.best, up); }); N("end", "play:" + tag(plan)); const go4 = { good: firsts, n: log.length, lost: log.filter(x => !x).length, secs: Math.max(1, took) }, vs = plan.vs; let sent = null; if (vs) sent = D.played(vs, go4);
    if (win) { Pn.classList.add("quiet"); fit(); await sleep(X.moves() ? 480 : 0); if (mine !== turn) return; Pn.textContent = ""; Pn.className = "panel end quiet"; await scene.pass(); if (mine !== turn) return; dragon(); const c = clip("gate"); if (vol()) c.play(); pop(rich(c.words)); await sleep(X.moves() ? 1500 : 0); if (mine !== turn) return; } else { Pn.classList.add("quiet"); fit(); await sleep(X.moves() ? 380 : 0); if (mine !== turn) return; Pn.textContent = ""; Pn.className = "panel end quiet"; await scene.wash(); await sleep(X.moves() ? 350 : 0); if (mine !== turn) return; }
    const h = el("h2", "q-h"); h.tabIndex = -1; h.id = "q-h"; const t = el("div", "end-t"); Pn.appendChild(t);
    if (plan.kind === "endless") {
      h.textContent = up >= need ? "He's out of river" : plural(up, "fall"); t.append(h, el("p", "pen-note", up >= need ? "Nobody was supposed to get this far" : up > best && best ? "Your best yet !" : up > best ? "Not bad for a first go" : up === best ? "Same as your best" : "Your best is " + best));
      Pn.append(el("p", "", "Back in the river. The carp that don't make it go home and try again next year"));
    } else {
      const w0 = vs ? D.beat(go4, vs) : 0; h.textContent = vs ? (w0 > 0 ? "You win !" : w0 < 0 ? vs.name + " wins" : "Dead heat") : "He's a dragon !"; t.append(h, el("p", "pen-note", LEFT[scales])); if (vs) { const bd = el("div", "score"); Pn.appendChild(bd); D.scoreboard(bd, vs.id, sent, "scale", [{ name: vs.name, good: vs.good, n: vs.n, lost: vs.lost, secs: vs.secs }, Object.assign({ name: "You", me: true }, go4)]); } const w = plan.boss, b = boxes(w, w.g, w.py), box = el("div", "end-id"), sl = seal(w.zh, "stamp"); box.append(b.row, sl); Pn.appendChild(box);
      if (X.rich()) { b.cells.forEach(x => { x.dataset.ch = x.textContent; x.textContent = ""; }); (async () => { for (const x of b.cells) { if (mine !== turn) return; await inkIn(x, x.dataset.ch, 2.2); if (!x.firstChild) x.textContent = x.dataset.ch; } })(); }
      stampIn(sl); const l = el("div", "end-l"), p1 = el("p"), p2 = el("p"); p1.append(el("b", "", "Literally"), " " + w.lit); p2.append(el("b", "", "Meaning"), " " + w.en); l.append(p1, p2); const hr = hear(w); const row = el("div", "end-row"); row.append(hr, l); Pn.appendChild(row);
      const n = new Set(plan.qs.map(q => q.x.zh)).size; Pn.appendChild(el("p", "end-n", (plan.kind === "today" ? "The same climb for everybody, and there's a new one tomorrow. " : "") + "You've just read " + n + " words of Chinese in " + clock(took)));
    }
    const go = el("div", "btns"), nextUp = CL.findIndex((c, i) => !passed(i));
    const send = (cls) => btn(cls, vs ? "Send one back" : "Send it to a friend", (e) => { const p = plan; D.form(e.currentTarget, () => { N("vs-send", "play:" + p.src.replace(/[ab]$/, "")); return Object.assign({ game: "play", src: p.src, title: p.title, seed: p.seed }, go4); }, (go4.lost ? "I lost " + plural(go4.lost, "scale") : "I didn't lose a single scale") + " getting to the Dragon Gate. Can you lose fewer ?", "They get the same climb. How they did shows up on the Dragon Gate page"); });
    if (vs) go.append(send("btn go")); else if (plan.kind === "climb" && plan.i < CL.length - 1) go.append(btn("btn go", "Next: " + CL[plan.i + 1].name, () => to(String(plan.i + 2)))); else if (plan.kind === "climb") go.append(btn("btn go", "Keep climbing", () => to("endless"))); else if (plan.kind === "words") go.append(btn("btn go", "Climb again", () => begin(window.BJWords.route(plan.src))), btn("btn", "Choose other words", () => { leave(); window.BJWords.choose($("own-b"), to); })); else if (plan.kind === "today") go.append(btn("btn go", nextUp < 0 ? "Keep climbing" : "Climb on: " + CL[nextUp].name, () => to(nextUp < 0 ? "endless" : String(nextUp + 1)))); else go.append(btn("btn go", "Again", () => begin("endless")));
    if (!vs && plan.kind !== "endless" && plan.kind !== "words") go.append(send("btn")); go.append(btn("btn ghost", "Share it", share)); if (plan.kind === "climb" && scales < 3) go.append(btn("btn ghost", "Do it with no plasters", () => begin(String(plan.i + 1)))); Pn.appendChild(go);
    const more = el("div", "end-more"), list = words(); if (list.children.length) { const d = el("details", "fold"), s = el("summary", "", "The words you met"), bd = el("div", "fold-body"); s.append(el("span", "chev")); bd.appendChild(list); d.append(s, bd); more.appendChild(d); X.fold(d); }
    const p = el("p", "fine"), out = !(window.BJSync && window.BJSync.hasSession()); const a = el("a", "", "Drill those words bb"); a.href = "drill/"; p.append(a, ". The ones you met here come back in Today's ten"); more.appendChild(p); if (out) { const q = el("p", "fine"), b = el("a", "", "Log in"); b.href = "account"; q.append(b, " and your seals are on your phone and your laptop"); more.appendChild(q); } Pn.appendChild(more);
    Pn.classList.remove("quiet"); fit(); Pn.scrollTop = 0; h.focus({ preventScroll: true }); tell(h.textContent + ". " + (plan.kind === "endless" ? "" : LEFT[scales])); render();
  }
  function words() { const ul = el("ul", "words"); met.forEach(x => { if (Array.isArray(x.py)) return; const li = el("li"), z = zhEl("span", "z", x.zh), w = el("span", "w"), bt = el("span", "bt"); w.append(el("b", "", x.py), el("span", "", cap(x.en) + (x.parts ? ": " + x.parts.join(" + ") : ""))); bt.appendChild(hear(x)); li.append(z, w, bt); ul.appendChild(li); }); return ul; }
  function dragon() { const d = $("dg-d"); d.textContent = ""; const D = window.BJDragon.make("cheer", X.rich() ? "idle" : ""); d.appendChild(D); d.hidden = false; if (X.moves()) d.animate([{ transform: "translate(-50%, 0) scale(.1) rotate(-30deg)", opacity: 0 }, { transform: "translate(-50%, 0) scale(1.14) rotate(5deg)", opacity: 1, offset: .55 }, { transform: "translate(-50%, 0) scale(1)", opacity: 1 }], { duration: 760, easing: "cubic-bezier(.3,.9,.3,1)" }); setTimeout(() => window.BJDragon.talk(D, 1600), 500); }
  /* 印章 yìnzhāng: a seal reads down the right-hand side first, then down the left */
  function seal(zh, cls) { const s = zhEl("span", "seal" + (cls ? " " + cls : "")); s.setAttribute("aria-hidden", "true"); const c = [...zh]; [2, 0, 3, 1].forEach(i => s.appendChild(el("i", "", c[i] || ""))); return s; }
  const stampIn = (n) => { if (X.moves()) n.animate([{ transform: "scale(2.6) rotate(-16deg)", opacity: 0 }, { transform: "scale(.94) rotate(-5deg)", opacity: 1, offset: .5 }, { transform: "scale(1) rotate(-5deg)", opacity: 1 }], { duration: 460, delay: 500, easing: "cubic-bezier(.5,0,.4,1)", fill: "backwards" }); };

  /* ================= sharing ================= */
  const trail = () => log.map(ok => ok ? "🐟" : "💦").join("");
  function shareText() {
    const d = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long" }), url = "beijingjake.co.uk/play" + (plan.kind === "today" ? "#today" : "");
    if (plan.kind === "endless") return "Dragon Gate: I got the carp " + plural(up, "fall") + " up\n" + url;
    return "Dragon Gate, " + (plan.kind === "today" ? d : plan.title) + "\n" + trail() + "🐉\n" + ["He got there. Just about", "One scale left", "Two scales left", "Not a scratch on him"][scales] + "\n" + url;
  }
  async function share(e) {
    const b = e.currentTarget, text = shareText(); let file = null; try { if (plan.boss && navigator.canShare) { const blob = await poster(); file = new File([blob], "dragon-gate.png", { type: "image/png" }); if (!navigator.canShare({ files: [file] })) file = null; } } catch (x) { file = null; }
    try { if (navigator.share) { await navigator.share(file ? { text, files: [file] } : { text }); return; } } catch (x) { if (x && x.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; setTimeout(() => { b.textContent = "Share it"; }, 1800); } catch (x) { prompt("Copy this", text); }
    if (plan.boss && !$("dl")) { const a = el("a", "btn quiet", "Save the picture"); a.id = "dl"; try { a.href = URL.createObjectURL(await poster()); a.download = "dragon-gate.png"; b.after(a); } catch (x) {} }
  }
  /* a picture to post: the gate, the carp going through it, and the four characters. (The dragon's own picture is never copied or re-saved) */
  let drawn = null;
  async function poster() {
    const w = plan.boss; if (drawn && drawn.zh === w.zh) return drawn.blob; const W = 1080, H = 1350, cv = el("canvas"), c = cv.getContext("2d"); cv.width = W; cv.height = H; await Promise.all([document.fonts.load('700 180px "BJ Kai"', w.zh + "龙门"), document.fonts.load('400 60px "BJ Display"', "Dragon"), document.fonts.load('700 40px "BJ Text"', "āéǐò"), document.fonts.load('400 40px "BJ Pen"', "He")]);
    const pic = el("canvas"), sc = window.BJScene(pic, { falls: 1, tall: 2.9, box: [W, 800], still: true }); sc.pose({ x: 4, y: -129, rot: -.62, flip: false, size: 88, whisk: 1, horn: 1, over: true, plasters: 3 - scales }, 6); c.drawImage(pic, 0, 0); sc.stop();
    c.fillStyle = "#ffffff"; c.fillRect(0, 740, W, H - 740); c.fillStyle = "#8ccaaf"; c.fillRect(0, 740, W, 5); const size = 206, x0 = (W - size * 4) / 2, y0 = 850; c.textAlign = "center"; c.textBaseline = "alphabetic";
    [...w.zh].forEach((ch, i) => { const x = x0 + i * size; c.strokeStyle = "#8ccaaf"; c.lineWidth = 4; c.strokeRect(x, y0, size, size); c.lineWidth = 2; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(x + size / 2, y0); c.lineTo(x + size / 2, y0 + size); c.moveTo(x, y0 + size / 2); c.lineTo(x + size, y0 + size / 2); c.stroke(); c.setLineDash([]); c.fillStyle = "#14234a"; c.font = '700 172px "BJ Kai"'; c.textBaseline = "middle"; c.fillText(ch, x + size / 2, y0 + size / 2 + 6); c.textBaseline = "alphabetic"; c.fillStyle = "#1c7a5b"; c.font = '700 42px "BJ Text"'; c.fillText(w.py[i], x + size / 2, y0 - 22); });
    const wrap = (text, font, y, lh, col, max) => { c.font = font; c.fillStyle = col; let line = "", out = []; text.split(" ").forEach(k => { const n = line ? line + " " + k : k; if (c.measureText(n).width > (max || 880) && line) { out.push(line); line = k; } else line = n; }); out.push(line); out.forEach((l, i) => c.fillText(l, W / 2, y + i * lh)); return y + out.length * lh; };
    let y = wrap(w.lit, '400 52px "BJ Display"', y0 + size + 74, 56, "#14234a"); wrap(w.en, '500 37px "BJ Text"', y + 2, 42, "#55627f"); c.fillStyle = "#d6281e"; c.font = '400 38px "BJ Pen"'; c.fillText("beijingjake.co.uk/play", W / 2, H - 30);
    const blob = await new Promise(r => cv.toBlob(r, "image/png")); drawn = { zh: w.zh, blob }; return blob;
  }

  /* ================= opening, closing, and the page behind ================= */
  let opener = null, page = null;
  function open(p, from) {
    const g = $("game"); drawn = null; $("dg-d").hidden = true; $("dg-d").textContent = ""; document.querySelectorAll("#stage .pop").forEach(n => n.remove()); $("game-t").textContent = p.title; if (!g.hidden) return; opener = from || document.activeElement; g.hidden = false; $("home").inert = true; document.documentElement.classList.add("playing"); if (page) page.pause(true);
    if (X.rich()) { const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2; g.animate([{ clipPath: "circle(0px at " + x + "px " + y + "px)" }, { clipPath: "circle(" + Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px at " + x + "px " + y + "px)" }], { duration: 520, easing: "cubic-bezier(.5,0,.3,1)" }); }
  }
  function close() { const g = $("game"); if (g.hidden) return; if (plan && !Pn.classList.contains("end")) N("quit", "play:" + tag(plan) + "@" + up); turn++; plan = null; hush(); S.river(0); save(); cameIn = false; g.hidden = true; $("home").inert = false; document.documentElement.classList.remove("playing"); if (scene) scene.pause(true); if (page) page.pause(false); render(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
  /* #1 to #8 a climb, #today, #endless */
  async function begin(k, from) {
    unlock(); S.wake(); const n = /^[1-8]$/.test(k) ? +k - 1 : -1; try { await window.BJInkReady; } catch (e) {}
    if (/^vs=/.test(k)) { const d = D.read("#" + k), m = d && /^climb-([1-8])([ab])$/.exec(d.src); if (d && d.game !== "play") { location.replace("run#" + k); return; } let p = null; try { p = m ? climbPlan(+m[1] - 1, d.seed, m[2] === "a") : d && d.src === "today" ? await todayPlan(d.seed) : null; } catch (e) {} if (!p) { note("That link didn't open. Ask them to send it again"); history.replaceState(null, "", location.pathname + location.search); return; } N("vs-open", "play:" + d.src.replace(/[ab]$/, "")); d.title = p.title; return start(Object.assign(p, { vs: d, title: "Against " + d.name }), from); }
    if (n >= 0) return start(climbPlan(n), from); if (k === "endless") { const s = window.BJWords.src(); let o = null; if (s) try { o = await window.BJWords.get(s); if (o.locked && !window.BJWords.loggedIn()) o = null; } catch (e) {} return start({ kind: "endless", title: "Keep climbing", o }, from); }
    if (k === "tricky" || /^m=/.test(k)) { try { const s = k === "tricky" ? k : "mod:" + decodeURIComponent(k.slice(2)), o = await window.BJWords.get(s); if (o.locked && !window.BJWords.loggedIn()) throw { say: "That one needs a login. It's free, and so is this" }; return await start(wordsPlan(o, s), from); } catch (e) { if (!$("game").hidden) close(); note(e && e.say ? e.say : "That didn't load. Check your connection and try again"); history.replaceState(null, "", location.pathname + location.search); return; } }
    if (k === "today") { try { return await start(await todayPlan(), from); } catch (e) { note("Today's climb didn't load. Check your connection and try again"); history.replaceState(null, "", location.pathname + location.search); } }
  }
  let clicked = null, cameIn = false;   /* one step back in the browser always leaves the game, however many climbs you did */
  const to = (k, from) => { if (!$("game").hidden) { history.replaceState(null, "", "#" + k); begin(k); return; } cameIn = true; clicked = from || null; if (location.hash === "#" + k) begin(k, from); else location.hash = k; };
  function route() { const k = location.hash.slice(1); if (/^([1-8]|today|endless|tricky|m=.+|vs=.+)$/.test(k)) begin(k, clicked); else close(); clicked = null; }
  const leave = () => { if (cameIn) { cameIn = false; history.back(); } else { history.replaceState(null, "", location.pathname + location.search); close(); } };
  const note = (t) => { const n = $("page-note"); n.textContent = t; n.hidden = !t; };

  function scalesRow(n) { const s = el("span", "sc"); s.setAttribute("aria-hidden", "true"); for (let i = 0; i < 3; i++) { const o = el("span", i < n ? "" : "gone"); o.innerHTML = SCALE; s.appendChild(o); } return s; }
  function render() {
    G = gameOf(readAll()); const next = CL.findIndex((c, i) => !passed(i)), ol = $("climbs"), done = CL.filter((c, i) => passed(i)).length; ol.textContent = "";
    CL.forEach((c, i) => { const li = el("li"), b = btn("climb" + (i === next ? " next" : "") + (passed(i) ? " done" : "")), t = el("span", "climb-t"), got = passed(i), n = left(G.l[i]); b.append(got ? seal(c.boss.zh) : blank(), t); t.append(el("b", "", c.name)); if (got) { const s = el("span", "s"); s.append(zhPy(c.boss.zh, c.boss.py.join(" "))); t.append(s, scalesRow(n)); } else t.append(el("span", "s", plural(c.chars.length, "character") + ", " + plural(Math.min(4, c.words.length), "word") + " and an idiom")); if (i === next && done) t.append(el("span", "pen-note", "You're here")); b.setAttribute("aria-label", c.name + ". " + (got ? "Done, " + plural(n, "scale") + " left. Climb it again" : "Not climbed yet")); b.addEventListener("click", () => to(String(i + 1), b)); li.appendChild(b); ol.appendChild(li); });
    const td = G.d[dayKey()], n = left(td), tb = $("today-b"); $("today-t").textContent = td ? "Done, with " + (n === 3 ? "not a scratch on him" : n > 0 ? plural(n, "scale") + " left" : "no scales left") + ". There's a new one tomorrow" : "Five words and an idiom, the same for everybody. There's a new one every day"; tb.textContent = td ? "Do it again" : "Play today's"; tb.classList.toggle("ghost", !!td);
    window.BJWords.doors($("start-b"), $("own-b"), done ? (next < 0 ? "All eight climbs done. Keep climbing" : "Carry on: " + CL[next].name) : "Start at the river"); const chose = window.BJWords.last(); $("with-t").textContent = "Words: " + (window.BJWords.src() ? chose.title : "a bit of everything"); $("start-b").dataset.to = next < 0 ? "endless" : String(next + 1); $("best-t").textContent = G.best ? "Three scales, no gate. Your best is " + plural(G.best, "fall") : "Three scales, no gate. How high can he get?";
    D.list($("duels"), $("duel-l"), "play"); const seals = Object.keys(G.s), box = $("seals"); box.hidden = !seals.length; const l = $("seal-l"); l.textContent = ""; seals.sort((a, b) => G.s[b] - G.s[a]).slice(0, 80).forEach(z => { const s = seal(z); s.removeAttribute("aria-hidden"); s.setAttribute("role", "img"); s.setAttribute("aria-label", z); s.title = z; l.appendChild(s); }); $("seal-n").textContent = plural(seals.length, "seal") + ". Every gate you get through gives you one";
  }
  const blank = () => { const s = el("span", "seal blank"); s.setAttribute("aria-hidden", "true"); for (let i = 0; i < 4; i++) s.appendChild(el("i")); return s; };

  /* ================= wiring ================= */
  window.BJInkReady = fetch("play-ink.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => window.BJInk.learn(j)).catch(() => {});
  document.addEventListener("keydown", (e) => { if ($("game").hidden || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === "Escape") { e.preventDefault(); leave(); return; } if (/^[1-9]$/.test(e.key) && answer) { e.preventDefault(); answer(+e.key - 1); } else if ((e.key === "Enter" || e.key === " ") && skip && !(document.activeElement && /^(BUTTON|A|SUMMARY)$/.test(document.activeElement.tagName))) { e.preventDefault(); const f = skip; skip = null; f(); } });
  Pn.addEventListener("click", (e) => { if (skip && !e.target.closest("button, a, summary, input")) { const f = skip; skip = null; f(); } });
  $("quit").addEventListener("click", leave); $("start-b").addEventListener("click", () => { window.BJWords.set(""); render(); to($("start-b").dataset.to, $("start-b")); }); $("own-b").addEventListener("click", (e) => window.BJWords.choose(e.currentTarget, to)); $("today-b").addEventListener("click", (e) => to("today", e.currentTarget)); $("endless-b").addEventListener("click", (e) => to("endless", e.currentTarget));
  const showMute = () => { const b = $("mute"), off = window.BJKit.muted(); b.innerHTML = off ? OFF : SPEAKER; b.setAttribute("aria-label", off ? "Sound is off. Turn it on" : "Sound is on. Turn it off"); }; showMute(); $("mute").addEventListener("click", () => { window.BJKit.mute(!window.BJKit.muted()); showMute(); S.river(vol() * .9); });
  addEventListener("hashchange", route); addEventListener("popstate", () => { if (!location.hash) close(); }); addEventListener("pagehide", () => { if (todo.n) save(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { if (todo.n) save(); hush(); } });
  addEventListener("resize", () => { if (!$("game").hidden) fit(true); });
  addEventListener("storage", (e) => { if (e.key === window.BJKit.PROG && $("game").hidden) render(); });
  /* the picture at the top: he keeps trying, and he can't do it without you */
  try { page = window.BJScene($("pic"), { falls: 2, wide: true, tall: 3.95, eye: .885, fish: 82 }); (async function tryOn() { await sleep(2600); while (true) { if (X.rich() && $("game").hidden && !document.hidden && scrollY < 500) await page.slip(true); await sleep(5200 + Math.random() * 2600); } })(); $("pic").addEventListener("click", () => $("start-b").click()); } catch (e) { $("pic").hidden = true; }
  render(); try { if (window.BJSync) { window.BJSync.start(); window.BJSync.on(() => { if ($("game").hidden) render(); }); } } catch (e) {}
  if (location.hash) route();
  window.BJPlay = { plan: () => plan, q: () => nowQ, state: () => ({ up, scales, need, run }), poster, todayPlan, climbPlan, share: () => shareText() };   /* for the test kit */
})();
