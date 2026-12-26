/* What the games share: small helpers, the day's answers, the voices and clips.
   BJKit.answer(word, right, secs, remember)   counts towards the day's flower. remember: it comes back in Today's ten
   BJKit.save(fn)       writes the answers, and lets the game change its own part of the saved progress: fn(progress)
   BJKit.say(word)      out loud, in the voice chosen in the Word Driller. word: { zh, v }, v 1 recorded, 0 not yet, -1 leave it to the device
   BJKit.volume(v, part)   how loud, 0 to 1: everything, or one part of it: "music", "fx" (the sound effects) or "say" (the answers, out loud). What you hear is one times the other
   BJKit.mute(yes, part)   BJKit.muted(part)   BJKit.vol(part)   that, turned into what BJSound wants: the sound effects, if no part's named
   BJKit.slider(fn)     the slider for everything. sliders(fn): that and the three parts, with a speaker beside each to turn it off
   BJKit.syllables(zh, py)   pinyin cut into one piece for each character
   BJKit.ask(fn, body, { secs, goes, last })   asks the database → { ok, d, none, st, off }. last: it still goes if the page is closing */
(function () {
  "use strict";
  const HOME = window.BJ_HOME || "", ACCOUNT = window.BJ_ACCOUNT || HOME + "account";   /* doorrun.io is the game on its own: the rest of the site, and the recordings, are at beijingjake.co.uk */
  if (window.BJKit) return;
  const X = window.BJFx, S = window.BJSound, PROG = "bj-tester-progress", SETS = "bj-tester-settings", MUTE = "bj-play-mute";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  const zhEl = (tag, cls, text) => { const e = el(tag, cls, text); e.lang = setting("script", "simp") === "trad" ? "zh-Hant" : "zh-CN"; return e; }, zhPy = (zh, py) => { const s = el("span", "zp"); s.append(zhEl("span", "zh", zh), " " + py); return s; };
  const plural = (n, one, many) => n.toLocaleString("en-GB") + " " + (n === 1 ? one : many || one + "s"), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const two = (n) => String(n).padStart(2, "0"), dayKey = (d) => { d = d || new Date(); return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()); }, dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const seeded = (n) => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { r = r || Math.random; a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ================= what's saved ================= */
  const readAll = () => { try { const p = JSON.parse(localStorage.getItem(PROG) || "{}"); return p && typeof p === "object" && !Array.isArray(p) ? p : {}; } catch (e) { return {}; } };
  const isO = (o) => !!o && typeof o === "object" && !Array.isArray(o), sum = (o) => Object.values(o).reduce((n, a) => n + (Array.isArray(a) ? a.reduce((x, y) => x + (+y || 0), 0) : 0), 0);
  const gameOf = (p, id) => { const g = isO(p[id]) && p[id].stage === "game" ? p[id] : {}; return { v: 1, stage: "game", pos: +g.pos || 0, best: +g.best || 0, l: isO(g.l) ? g.l : {}, d: isO(g.d) ? g.d : {}, s: isO(g.s) ? g.s : {}, h: isO(g.h) ? g.h : {} }; };
  const races = (h) => Object.values(h || {}).reduce((n, r) => n + 1 + (Array.isArray(r) && Array.isArray(r[5]) ? r[5].length : 0), 0);   /* races with friends: how many, and how many people in them */
  const todo = { n: 0, right: 0, secs: 0, mem: [] };
  const answer = (zh, ok, secs, remember) => { todo.n++; if (ok) todo.right++; todo.secs += Math.min(60, secs || 0); if (remember) todo.mem.push([zh, ok]); };
  /* id: which game's record to change ("game" for Dragon Gate, "run" for Door Run) */
  function save(id, change) {
    const p = readAll(), G = gameOf(p, id); if (change) change(G); G.pos = G.best + sum(G.l) + sum(G.d) + Object.keys(G.s).length + races(G.h); if (G.pos) p[id] = G;
    if (todo.n) {
      if (!isO(p.days) || p.days.stage !== "days") p.days = { v: 1, stage: "days", pos: 0, d: {} }; let dev = "here"; try { dev = localStorage.getItem("bj-dev"); if (!dev) { dev = Math.random().toString(36).slice(2, 7); localStorage.setItem("bj-dev", dev); } } catch (e) {}
      const k = dayKey(), day = p.days.d[k] || (p.days.d[k] = {}), o = day[dev] || (day[dev] = [0, 0, 0]); o[0] += todo.n; o[1] += todo.right; o[2] += Math.round(todo.secs); p.days.pos += todo.n;
      if (!isO(p.mem) || p.mem.stage !== "mem") p.mem = { v: 1, stage: "mem", pos: 0, w: {} };
      const now = Math.floor(Date.now() / 60000), sameDay = (m) => dayKey(new Date(m * 60000)) === k;
      todo.mem.forEach(([w, ok]) => { const e = p.mem.w[w] || [0, 0, 0, 0]; let box = e[0]; if (!ok) box = box >= 5 ? 1 : 0; else if (!e[1]) box = 1; else if (!sameDay(e[1]) || box === 0) box = Math.min(6, box + 1); p.mem.w[w] = [box, now, (e[2] || 0) + 1, (e[3] || 0) + (ok ? 0 : 1)]; p.mem.pos++; });
      todo.n = todo.right = todo.secs = 0; todo.mem = [];
    }
    try { localStorage.setItem(PROG, JSON.stringify(p)); } catch (e) {} try { if (window.BJSync) window.BJSync.touch(); } catch (e) {} return G;
  }

  /* off the list of words that trip you up, or back on it */
  function forget(zh, undo) { save("run"); const p = readAll(); window.BJStats.forget(p, zh, undo); try { localStorage.setItem(PROG, JSON.stringify(p)); } catch (e) {} try { if (window.BJSync) window.BJSync.touch(); } catch (e) {} }

  /* ================= sound ================= */
  const setting = (k, d) => { try { const s = JSON.parse(localStorage.getItem(SETS) || "{}"); return s && s[k] != null ? s[k] : d; } catch (e) { return d; } };
  const setTo = (k, v) => { try { const s = JSON.parse(localStorage.getItem(SETS) || "{}") || {}; s[k] = v; localStorage.setItem(SETS, JSON.stringify(s)); } catch (e) {} };
  /* simplified or traditional: the same setting as in the Word Driller. w.zh is always the simplified form, because that's what recordings and progress go by; shown(w) is what's put on the screen */
  const trad = () => setting("script", "simp") === "trad", shown = (w) => trad() && w.tr ? w.tr : w.zh, langOf = () => trad() ? "zh-Hant" : "zh-CN", FEW = { "猪": "豬", "鸡": "雞", "马": "馬", "龙": "龍", "终点": "終點", "谢谢": "謝謝", "再见": "再見", "猫": "貓", "青绿山水": "青綠山水", "鲤鱼": "鯉魚", "明黄": "明黃", "孔雀蓝": "孔雀藍", "窑变": "窯變", "景泰蓝": "景泰藍", "电路": "電路", "极光": "極光", "红色": "紅色", "蓝色": "藍色", "黄色": "黃色" }, fixed = (zh) => trad() && FEW[zh] || zh;
  let mute = false; try { mute = localStorage.getItem(MUTE) === "1"; } catch (e) {}
  /* how loud the games are, 0 to 1: one slider for everything, and one for each of three parts, which start all the way up. What you hear is one times the other.
     Until somebody moves it, everything's as loud as they've set in the Word Driller, and the answers are off if they've turned them off there.
     Ears aren't rulers: for 10% to sound about a tenth as loud, it needs a thirtieth of the push. vol() is for the made sounds, loud() for the recorded ones */
  const PARTS = { music: "gameMusic", fx: "gameFx", say: "gameSay" }, one = (v, d) => { v = +v; return v >= 0 && v <= 1 ? v : d; };
  const level = (p) => p ? one(setting(PARTS[p], 1), 1) : one(setting("gameVol", setting("sfx", true) === false ? 0 : setting("sfxVol", .9)), .9), quiet = (p) => p ? !!setting(PARTS[p] + "Off", p === "say" && setting("audio", true) === false) : mute;
  const at = (p) => quiet() || quiet(p) ? 0 : level() * level(p), vol = (p) => .9 * Math.pow(at(p || "fx") / .9, .75), loud = (asked, p) => { const k = at(p || "say"); return Math.min(1, Math.pow((asked && !k ? .5 : k) / .9, 1.5)); };
  const still = (p) => { if (!p || p === "say") hush(); };
  function muteTo(yes, p) { if (p) setTo(PARTS[p] + "Off", !!yes); else { mute = !!yes; try { mute ? localStorage.setItem(MUTE, "1") : localStorage.removeItem(MUTE); } catch (e) {} } if (yes) still(p); else if (!level(p)) setTo(p ? PARTS[p] : "gameVol", .5); }
  const volume = (v, p) => { if (v != null) { v = Math.max(0, Math.min(1, +v || 0)); if (p) setTo(PARTS[p] + "Off", false); else { mute = false; try { localStorage.removeItem(MUTE); } catch (e) {} } setTo(p ? PARTS[p] : "gameVol", v); if (!v) still(p); } return quiet(p) ? 0 : level(p); };
  const voice = () => { let v = setting("voice", "xiaomei"); v = v === "female" ? "xiaomei" : v === "male" ? "xiaoming" : v; const all = ["xiaomei", "xiaoming", "wang", "li"]; return v === "mix" ? all[Math.floor(Math.random() * 4)] : all.includes(v) ? v : "xiaomei"; };
  function voiceFile(text) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < text.length; i++) { const ch = text.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16); }
  /* one player, used again and again: iPhones only let a sound start by itself in a player that's already been started by a tap */
  let player = null, saying = 0; const HUSH = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function unlock() { if (player || typeof Audio !== "function") return; player = new Audio(HUSH); player.play().catch(() => {}); try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
  /* iPhones don't let a page turn a recording down, so there it's played through the same output as the made sounds, which can be */
  let settable = null, src1 = null; const canSet = () => { if (settable == null) try { const a = new Audio(); a.volume = .5; settable = Math.abs(a.volume - .5) < .01; } catch (e) { settable = true; } return settable; };
  const quietly = (url, k) => { const c = S && S.context && S.context(); if (!c || c.state !== "running" || typeof fetch !== "function") return null; return fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); })).then(b => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = k; s.connect(g); g.connect(c.destination); return s; }); };
  function sound(url, fallback, asked, p) {
    const mine = ++saying, k = loud(asked, p); try { speechSynthesis.cancel(); if (src1) src1.stop(); } catch (e) {} src1 = null; if (!player) player = new Audio();
    return new Promise(done => { let over = false; const end = () => { if (over) return; over = true; done(mine === saying); }; const fail = () => { if (mine === saying && fallback) fallback(end); else end(); }; const q = k < .97 && !canSet() ? quietly(url, k) : null; if (q) { try { player.pause(); } catch (e) {} q.then(s => { if (mine !== saying) { end(); return; } src1 = s; s.onended = end; s.start(); }).catch(fail); setTimeout(end, 4000); return; }
      player.onended = end; player.onerror = fail; player.src = url; if (canSet()) player.volume = k; const p = player.play(); if (p && p.catch) p.catch(e => { if (!e || e.name !== "AbortError") fail(); else end(); }); setTimeout(end, 4000); });
  }
  const device = (zh) => (end) => { try { const u = new SpeechSynthesisUtterance(zh), v = window.BJFx && window.BJFx.voice(["xiaoming", "li"].includes(voice())); u.lang = "zh-CN"; if (v) { u.voice = v; u.lang = v.lang; } u.rate = .85; u.volume = loud(!0); u.onend = u.onerror = () => end(); speechSynthesis.speak(u); } catch (e) { end(); } };
  /* a word, in the voice chosen in the Word Driller. Words with no recording yet use the device's own Chinese voice */
  const unrecorded = new Set();
  function say(x, asked) {
    if (!asked && !at("say")) return Promise.resolve(); const own = device(x.zh);
    if (x.v >= 0 && !unrecorded.has(x.zh)) return sound(HOME + "drill/voice/" + voice() + "/" + voiceFile(x.zh) + ".mp3", (end) => { if (!x.v) unrecorded.add(x.zh); own(end); }, asked);
    const mine = ++saying; try { if (player) player.pause(); speechSynthesis.cancel(); } catch (e) {} return new Promise(done => { own(() => done(mine === saying)); setTimeout(done, 2600); });
  }
  const CLIPS = { good: [["very-good", "Very good !"], ["you-got-dis", "You got dis !"], ["perfect", "Perfect !"], ["tai-hao-le", "太好了 tài hǎo le !"]], gate: [["linguistic-superstar", "Linguistic superstar !"], ["you-genius", "You genius !"], ["chinese-vocab-king-or-queen", "Chinese vocab king or queen !"]] };
  const clip = (kind) => { const c = CLIPS[kind][Math.floor(Math.random() * CLIPS[kind].length)]; return { words: c[1], play: () => vol() ? sound(HOME + "drill/audio/correct/" + c[0] + ".mp3", null, false, "fx") : Promise.resolve() }; };
  const hush = () => { saying++; try { if (src1) src1.stop(); } catch (e) {} src1 = null; try { if (player) player.pause(); speechSynthesis.cancel(); } catch (e) {} };
  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>', OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6"/></svg>';
  const hear = (x) => { const b = btn("icon-btn hear", null, () => say(x, true)); b.innerHTML = SPEAKER; b.setAttribute("aria-label", "Hear " + shown(x)); return b; };

  /* the sliders themselves, for Settings and for under the speaker. moved() is called as they go, and each plays a bit of what it's for when it's let go */
  const NAMES = { "": "All volume", music: "Music", fx: "Sound effects", say: "Answers" }, TRY = { "": () => S.pluck(7, .9 * Math.pow(volume() / .9, .75)), music: () => { S.tune(vol("music") * .55, 1); clearTimeout(TRY.t); TRY.t = setTimeout(() => { if (!document.documentElement.classList.contains("playing")) S.tune(0); }, 2600); }, fx: () => S.smash(vol()), say: () => { say({ zh: "你好", v: 1 }); } };
  function slider(moved, p) {
    p = p || ""; const l = el("label", "volume"), t = el("span", "", NAMES[p]), o = el("output"), r = el("input"); r.type = "range"; r.min = 0; r.max = 100; r.step = 5; const show = () => { const v = Math.round(volume(null, p) * 100); r.value = v; o.textContent = v ? v + "%" : "Off"; r.setAttribute("aria-valuetext", o.textContent); r.style.setProperty("--at", v + "%"); };
    r.addEventListener("input", () => { volume(r.value / 100, p); show(); if (moved) moved(); }); r.addEventListener("change", () => { if (S) { S.wake(); TRY[p](); } }); l.append(t, o, r); l.show = show; show(); return l;
  }
  function sliders(moved) {
    const box = el("div", "vols"), rows = Object.keys(NAMES).map(p => { const row = el("div", "vol-r" + (p ? "" : " all")), b = btn("icon-btn", null, () => { muteTo(!!volume(null, p), p); go(); if (S && volume(null, p)) { S.wake(); TRY[p](); } }), l = slider(() => go(), p); row.append(b, l); box.appendChild(row); return { p, b, l }; });
    const show = () => { rows.forEach(({ p, b, l }) => { const on = volume(null, p) > 0; l.show(); b.innerHTML = on ? SPEAKER : OFF; const many = /s$/.test(NAMES[p]); b.setAttribute("aria-label", NAMES[p] + (many ? " are " : " is ") + (on ? "on" : "off") + ". Turn " + (many ? "them " : "it ") + (on ? "off" : "on")); }); box.classList.toggle("off", !volume()); }, go = () => { show(); if (moved) moved(); }; box.show = show; show(); return box;
  }

  /* ================= pinyin ================= */
  /* pinyin cut into one piece for each character. null if it won't go */
  const FIN = "iong|uang|iang|ueng|ang|eng|ing|ong|uai|iao|ian|uan|üan|ai|ei|ao|ou|an|en|in|un|ün|ia|ie|iu|ua|uo|ui|üe|ue|er|a|o|e|i|u|ü";
  const reSyl = new RegExp("^(?:(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])(?:" + FIN + ")|a|o|e|ai|ei|ao|ou|an|en|ang|eng|er)$"), HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
  const plain = (s) => s.normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/g, "").normalize("NFC").toLowerCase();
  function syllables(zh, py) {
    const cs = [...zh].filter(c => HAN.test(c)), n = cs.length, words = String(py || "").split(/\s*[\/;；]\s*/)[0].split(/[\s'’\-–,，.。…·!！?？:：()（）]+/).filter(Boolean).map(w => [...w.normalize("NFC")]); if (!n || !words.length) return null;
    const go = (j, i, acc) => {   /* word j from letter i. Inside a word a vowel never starts a syllable: that's what the apostrophe is for */
      if (j === words.length) return acc.length === n ? acc : null; const w = words[j]; if (i === w.length) return go(j + 1, 0, acc); if (acc.length >= n) return null;
      for (let l = Math.min(6, w.length - i); l >= 1; l--) { const s = w.slice(i, i + l).join(""), b = plain(s), nx = w[i + l] ? plain(w[i + l]) : ""; if (b === "r" ? cs[acc.length] !== "儿" : /^(n|ng|m)$/.test(b) ? w.length !== l : !reSyl.test(b)) continue; if (/^[aeouü]/.test(nx)) continue; const r = go(j, i + l, acc.concat(s)); if (r) return r; } return null;
    };
    return go(0, 0, []);
  }
  /* ================= asking the database =================
     On patchy wifi an answer can get lost on its way back, and a phone will sit waiting for it for a minute or more. So: seven seconds, then one more go.
     Everything the games ask is safe to ask twice. off: nothing came back. none: it worked, and there was nothing to say */
  async function ask(fn, body, o) {
    const A = window.BJ_API || {}, { secs = 7, goes = 2, last = false } = o || {}, text = JSON.stringify(body); let out = { ok: false, off: true };
    for (let i = 0; i < goes; i++) {
      if (!A.url || navigator.onLine === false) return { ok: false, off: true };
      if (i) await sleep(300);
      const c = new AbortController(), t = setTimeout(() => c.abort(), secs * 1000);
      try {
        const r = await fetch(A.url + "/rest/v1/rpc/" + fn, { method: "POST", keepalive: last, signal: c.signal, headers: { "content-type": "application/json", apikey: A.key, authorization: "Bearer " + A.key }, body: text });
        if (r.ok) { const x = await r.text(); return { ok: true, st: r.status, d: x ? JSON.parse(x) : null, none: !x }; }
        out = { ok: false, st: r.status }; if (r.status < 500) return out;
      } catch (e) { out = { ok: false, off: true }; } finally { clearTimeout(t); }
    }
    return out;
  }
  /* no logins, chats or word lists in here: just what the two games need */
  window.BJKit = { HOME, ACCOUNT, el, btn, zhEl, setTo, trad, shown, fixed, langOf, zhPy, plural, cap, sleep, two, dayKey, dayNo, seeded, shuffle, PROG, readAll, isO, sum, gameOf, todo, answer, save, forget, setting, vol, unlock, say, sound, clip, hush, hear, SPEAKER, OFF, syllables, HAN, ask,
    muted: (p) => !volume(null, p), mute: muteTo, volume, slider, sliders };
})();
