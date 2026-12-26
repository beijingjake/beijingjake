/* The words for the games, chosen in one place.
     BJWords.src()               what's been chosen: "" (a complete beginner), "everyday", "tricky" or "mod:hsk-1"
     BJWords.get(src)            the words themselves: { title, words, pool, mine, locked }
     BJWords.choose(from, go)    opens the chooser. go(key) gets "tricky" or "m=hsk-1", the same as the address after the #
   The lists are the Word Driller's own modules, and the lists people have uploaded there */
(function () {
  "use strict";
  if (window.BJWords) return;
  const K = window.BJKit, HOME = K.HOME, { el, btn, plural, readAll, syllables, HAN } = K, KEY = "bj-game-words", V = (/\?v=\d+$/.exec((document.currentScript || {}).src || "") || [""])[0];
  const loggedIn = () => !!(window.BJSync && window.BJSync.hasSession && window.BJSync.hasSession()), kid = () => { try { if (localStorage.getItem("bj-clean") === "1") return true; } catch (e) {} return !!(window.BJClass && window.BJClass.under18 && window.BJClass.under18()); };

  /* ================= one word ================= */
  /* the lists keep the traditional form fourth, or eighth in the long HSK rows */
  const tradOf = (w) => w.length >= 10 ? w[7] : w[3];
  /* short enough to read at a run: the first meaning, or two if they're short. The whole of it is in full */
  const NOCOMMA = /^(it|ru|ar)$/.test((window.BJLang || {}).id || "");   /* there a comma is part of the sentence ("Тот, кто..."), and ; keeps meanings apart */
  const strip = (en, whole) => { const all = String(en || ""), tidy = (x) => x.replace(/\s+/g, " ").replace(/\s+([,;،؛])/g, "$1").replace(/^[\s,;،؛/]+|[\s,;،؛/]+$/g, "").trim(); let g = tidy(all.replace(/\s*\([^)]*\)\s*/g, " ")) || tidy(all); if (g.length > 24) { const c = g.split(/\s*[;؛]\s*/).filter(Boolean); g = c[0]; if (g.length > 24 && !NOCOMMA && !whole && !/^measure word/.test(g)) { const k = g.split(/\s*,\s*/).filter(Boolean); if (k.length > 1 && k[0].length > 2) g = k[1] && (k[0] + ", " + k[1]).length <= 24 ? k[0] + ", " + k[1] : k[0]; } } return g || all; };
  /* an idiom is asked by what it says, word for word, and then by what it means (Jake, 26 December 2026). Its meaning's never cut at a comma: "a quick, superficial look" isn't "a quick".
     idioms.js has all of them, and it's made from the lists by tools/idioms.js. A list with a meaning of its own for one of them (HSK has two) keeps that */
  const brief = (t, n) => { let s = ""; for (const y of t.match(/[^.]+\.?/g) || [t]) { const x = y.trim(); if (s && (s + " " + x).length > n) break; s = s ? s + " " + x : x; } return s.replace(/\.$/, ""); }, same = (s) => String(s || "").toLowerCase().slice(0, 12);
  const idiom = (zh, en) => { const i = (window.BJ_IDIOMS || {})[zh]; return i && (!L || !L.id || L.id === "en") && same(i[1]) === same(en) ? { lit: i[0].replace(/\s*\([^)]*\)/g, ""), en: brief(i[1], 64), full: i[1], first: brief(i[1], 1) } : null; };
  /* what the Word Driller calls the same answer: "to look" and "look" shouldn't be two different doors */
  const senses = (en) => String(en || "").toLowerCase().replace(/\([^)]*\)/g, " ").split(/[;,/؛،]/).map(x => x.replace(/^\s*(?:(?:to|a|an|the|be|le|la|les|un|une|des|se|el|los|las|una|der|die|das|ein|eine|sich|il|lo|gli|uno)\s+|l['’])/, "").replace(/[^\p{L}\p{N}' ]/gu, "").trim()).filter(Boolean), L = window.BJLang;
  function W(zh, py, en, v, own, tr) { const z = String(zh).split("/")[0].trim(), t = String(tr || "").split("/")[0].trim(), p = String(py || "").split(/\s*\/\s*/)[0].trim(), han = [...z].filter(c => HAN.test(c)), syl = han.length ? syllables(z, p) : null, en0 = L && !own ? L.english(zh, py, en) : en; if (L && !own) en = L.gloss(zh, py, en); const id = own ? null : idiom(z, en0); return Object.assign({ key: zh, zh: z, tr: t && t !== z && [...t].length === [...z].length ? t : "", han, py: p, syl, en: strip(en, han.length > 3), full: en, en0, sen: senses(en0), loc: en === en0 ? null : senses(en), v, own: !!own }, id); }   /* en: the meaning, in whatever language it's in. en0 and sen: the English, so the same doors come up for everybody. lit: what an idiom says, word for word. first: the shortest way to say what it means */

  /* ================= the lists. They're big, so they're only fetched when they're wanted ================= */
  const script = (src) => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("offline")); }; document.head.appendChild(s); });
  let lists = null; const load = () => lists || (lists = (window.BJ_MODULES ? Promise.resolve() : script("drill/modules.js" + V)).then(() => { if (L) L.words(window.BJ_MODULES); return window.BJStats ? null : script("stats.js" + V); })).catch(e => { lists = null; throw e; });
  const mine = () => { try { return ((JSON.parse(localStorage.getItem("bj-my-lists") || "{}")).lists || []).filter(l => l && l.id && !l.deleted && Array.isArray(l.words)).map(l => ({ id: l.id, title: l.title || "My words", mine: true, words: l.words.filter(w => Array.isArray(w) && w[0] && w[1] && w[2]) })).filter(l => l.words.length > 3).map(l => { if (L) L.leave([l.title].concat(l.words.map(w => w[2]))); return l; }); } catch (e) { return []; } };
  const free = (m) => window.BJ_OPEN !== false || m.mine || m.free || m.id === "hsk-1" || m.id === "hsk-1-3" || m.group === "holy-night", title = (m) => (m.prefix && !m.title.startsWith(m.prefix) ? m.prefix + ", " : "") + m.title;
  const pyKey = (p) => String(p).normalize("NFD").toLowerCase().replace(/[^a-z]/g, ""), toneKey = (p) => { const t = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 }; return [...String(p).normalize("NFD")].map(c => t[c] || "").join("") + "5"; };
  /* child-friendly: the same words left out as in the Word Driller */
  const words = (m) => kid() && Array.isArray(m.adult) ? m.words.filter(w => !m.adult.includes(w[0])) : m.words, allowed = (m) => !(m.adult === true && kid());
  const alpha = (m) => { const l = words(m); return m.mine || m.group === "holy-night" || l.length <= 25 ? l : l.slice().sort((a, b) => pyKey(a[1]).localeCompare(pyKey(b[1])) || toneKey(a[1]).localeCompare(toneKey(b[1])) || a[0].localeCompare(b[0], "zh")); };   /* the Word Driller's order, so words 1 to 50 are the same fifty */
  const usable = (m) => m && Array.isArray(m.words) && !m.hidden && !m.all && allowed(m) && words(m).filter(w => [...String(w[0]).split("/")[0]].length <= 8).length > 3;
  const usable2 = (m) => m && Array.isArray(m.words) && !m.hidden && !m.all && allowed(m);
  function fromModule(m, part) { let ws = alpha(m); const all = words(m), r = /^(\d+)-(\d+)$/.exec(part || ""); if (r) ws = ws.slice(+r[1] - 1, +r[2]); const mk = (w) => W(w[0], w[1], w[2], m.novoice && m.novoice.includes(w[0]) ? -1 : m.mine ? 0 : 1, m.mine, tradOf(w)), fit = (w) => [...w.zh].length <= 8 && w.zh && w.py; return { words: ws.map(mk).filter(fit), pool: (all.length < 400 ? all : ws.length > 11 ? ws : all).map(mk).filter(fit) }; }
  const find = (id) => window.BJ_MODULES.find(y => y.id === id && allowed(y)) || mine().find(y => y.id === id);

  /* the words you get wrong, in every test and every game, worst first */
  function tripping() { const book = new Map(); window.BJ_MODULES.filter(x => !x.all && allowed(x)).forEach(x => words(x).forEach(w => { if (!book.has(w[0])) book.set(w[0], [w, 1]); })); mine().forEach(x => words(x).forEach(w => { if (!book.has(w[0])) book.set(w[0], [w, 0]); })); return window.BJStats.stuck(readAll(), 100, k => book.has(k)).map(o => { const [w, v] = book.get(o.zh); return Object.assign(W(w[0], w[1], w[2], v, !v, tradOf(w)), { times: o.times }); }); }
  /* the words somebody's saved for later (saved.js), as they are in the lists today, each with other words from its own list for the wrong doors. One that isn't in any list any more comes back from what was kept with it: [English, their own, traditional] */
  async function kept(items) {
    await load(); const S = window.BJSaved, want = new Set(items.map(o => o.id)), book = new Map(), pools = new Map(); const look = (m, v) => words(m).forEach(w => { const id = S.zh(w[0], w[1]); if (want.has(id) && !book.has(id)) book.set(id, [w, m, v]); });
    window.BJ_MODULES.filter(m => Array.isArray(m.words) && !m.all && allowed(m)).forEach(m => look(m, 1)); mine().forEach(m => look(m, 0)); const pool = (m) => { if (!pools.has(m)) pools.set(m, K.shuffle(words(m)).slice(0, 90).map(w => W(w[0], w[1], w[2], 0, !!m.mine, tradOf(w)))); return pools.get(m); };
    return items.map(o => { const hit = book.get(o.id); if (hit) { const [w, m, v] = hit; return Object.assign(W(w[0], w[1], w[2], m.novoice && m.novoice.includes(w[0]) ? -1 : v, !v, tradOf(w)), { id: o.id, pool: pool(m) }); } const [z, py] = o.key.split("|"), [en, own, tr] = o.facts; return z && py && en && (own || !kid()) ? Object.assign(W(z, py, en, own ? 0 : 1, !!own, tr), { id: o.id, pool: [] }) : null; }).filter(Boolean);
  }
  async function get(src) {
    await load(); let m;
    if (src === "everyday") { const seen = new Set(), ws = []; window.BJ_MODULES.filter(x => x.group === "everyday" && usable2(x)).forEach(x => fromModule(x).words.forEach(w => { if (!seen.has(w.zh)) { seen.add(w.zh); ws.push(w); } })); return { title: "Everyday Chinese", words: ws, pool: ws }; }
    if (src === "tricky") { const t = tripping(); if (t.length < 4) throw { say: "Get a few words wrong first. Then they'll be waiting for you here" }; return { title: "Words that trip you up", words: t, pool: t }; }
    if ((m = /^mod:([^/]+)(?:\/(\d+-\d+))?$/.exec(src))) { const x = find(m[1]); if (!x) throw { say: "That list isn't on this device" }; const w = fromModule(x, m[2]); if (w.words.length < 4) throw { say: "That list needs at least four words" }; return { title: title(x) + (m[2] ? ", words " + m[2].replace("-", " to ") : ""), words: w.words, pool: w.pool, locked: !free(x), mine: x.mine }; }
    throw { say: "That list isn't here any more" };
  }

  /* ================= what's been chosen ================= */
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY) || "{}"); return c && typeof c.src === "string" && /^(everyday|tricky|mod:[^/]+)$/.test(c.src) ? c : {}; } catch (e) { return {}; } };
  const set = (s, t) => { try { s ? localStorage.setItem(KEY, JSON.stringify({ src: s, title: t || "", on: true })) : localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), { on: false }))); } catch (e) {} };
  const src = () => { const c = read(); return c.on ? c.src : ""; }, last = () => read(), route = (s) => /^(everyday|tricky)$/.test(s) ? s : "m=" + s.slice(4);

  /* ================= the chooser ================= */
  let box = null;
  function choose(from, go) {
    if (box) box.remove(); const d = box = el("dialog", "wc"); d.setAttribute("aria-labelledby", "wc-h"); const top = el("div", "wc-top"), h = el("h2", "", "Choose my own words"), x = btn("btn small ghost", "Close", () => d.close()), body = el("div", "wc-body"); h.id = "wc-h"; top.append(h, x); d.append(top, body); document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); d.addEventListener("close", () => { d.remove(); if (box === d) box = null; if (from && from.isConnected) from.focus({ preventScroll: true }); });
    const pick = (s, t) => { set(s, t); d.close(); go(route(s), from); }, row = (t, small, s, locked) => { const b = locked ? el("a", "wc-row") : btn("wc-row", null, () => pick(s, t)); if (locked) b.href = K.ACCOUNT; b.append(el("b", "", t), el("span", "", locked ? "Log in, it's free" : small)); return b; };
    const c = last(); if (c.src && c.title) { const b = btn("btn go", "Carry on with " + c.title, () => pick(c.src, c.title)); body.appendChild(b); }
    const part = (t) => { const s = el("section", "wc-part"); s.appendChild(el("h3", "", t)); body.appendChild(s); return s; };
    const own = part("My own words"); mine().forEach(m => own.appendChild(row(m.title, plural(m.words.length, "word"), "mod:" + m.id))); const up = el("a", "btn ghost", "Upload your own words"); up.href = HOME + "drill/#lists/new"; own.append(up);
    if (!loggedIn()) { const p = el("p", "fine"), a = el("a", "", "Log in"); a.href = K.ACCOUNT; p.append(a, " to have your lists on your phone and your laptop"); own.appendChild(p); }
    const mods = part("Words from the Word Driller"); mods.appendChild(row("Words that trip you up", "The ones you get wrong most", "tricky")); const wait = el("p", "fine", "Getting the lists"); mods.appendChild(wait);
    load().then(() => { wait.remove(); (window.BJ_GROUPS || []).forEach(g => { const ms = window.BJ_MODULES.filter(m => m.group === g.id && usable(m)); if (!ms.length) return; const mk = (m) => row(title(m), plural(words(m).length, "word"), "mod:" + m.id, !free(m) && !loggedIn()); if (ms.length === 1) { mods.appendChild(mk(ms[0])); return; } const f = el("details", "wc-fold"), s = el("summary"); s.append(el("b", "", g.title || g.name || g.id), el("span", "", plural(ms.length, "list"))); f.appendChild(s); ms.forEach(m => f.appendChild(mk(m))); mods.appendChild(f); }); }).catch(() => { wait.textContent = "The lists didn't load. Check your connection and try again"; });
    d.showModal(); return d;
  }
  /* the two ways in, at the top of each game. How far a beginner's got goes in small letters underneath */
  function doors(a, b, where) { const two = (n, t, s) => { n.textContent = ""; n.append(el("b", "", t), el("small", "", s)); }; two(a, "I'm a complete beginner", where); const c = last(); two(b, "Not my first rodeo", c.src && c.title ? "Choose my own words. Last time: " + c.title : "Choose my own words"); }
  window.BJWords = { tradOf, W, load, get, tripping, kept, src, last, set, route, choose, doors, usable, loggedIn, mine, free, title, count: (m) => words(m).length };
})();
