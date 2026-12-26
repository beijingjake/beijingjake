/* Beijing Jake in other languages. This goes first on every page.
   The site's written in English, and this turns it into whatever language somebody's chosen, as it goes onto the screen: the pages, the buttons, everything the games say.
   So nothing else has to know which language it is. To change the English, change it where it is, then put the new line in tools/lang and make the lists again (see tools/lang/README.txt).

     BJLang.id                    "en", "fr", "es", "de", "it", "ru", "ar", "ko" …
     BJLang.ALL                   { en: "English", fr: "Français", … }
     BJLang.set(id)               changes it, remembers it and opens the page again
     BJLang.t(text)               one line in the chosen language, for anything that isn't put on the page: a message to share, a PDF, a title
     BJLang.words(modules)        puts the word lists' meanings, examples and tips into the language (lang/fr-words.js)
     BJLang.leave([lines])        somebody wrote these themselves (a quiz, a list of their own), so they stay as they are
     BJLang.idioms()              the daily idioms on the first page, in the language (lang/fr-idioms.json)
     BJLang.places()              the countries and cities, for Door Run's geography (lang/fr-places.js)
     BJLang.picker()              the menu, for Settings and the foot of each page
   lang/fr.js holds the lines: BJ_LINES = { "Start": "C'est parti", "{x} is here": "{x} est là" }. {x} {y} {z} are filled in as they come and put into the language too, {r} is left as it is (a name), {n} {m} are numbers.
   Anything inside translate="no" is left alone, and so is anything it doesn't know, which stays in English.
   ?lang=fr on any address opens it in French
   THEY'RE ALL HIDDEN FOR NOW (Jake, 26 Dec 2026): see ENGLISH_ONLY just below */
(function () {
  "use strict";
  if (window.BJLang) return;
  const ALL = { en: "English", fr: "Français", es: "Español", de: "Deutsch", it: "Italiano", ru: "Русский", ar: "العربية", ko: "한국어" }, LOCALE = { en: "en-GB", fr: "fr-FR", es: "es-ES", de: "de-DE", it: "it-IT", ru: "ru-RU", ar: "ar-u-nu-latn", ko: "ko-KR" }, KEY = "bj-lang", me = document.currentScript, SRC = (me && me.src) || "", ROOT = SRC.replace(/[^/]*$/, ""), VER = (/\?v=\d+$/.exec(SRC) || [""])[0];
  /* The switch. true: everybody gets English, there's no menu, and links in other languages open in English. false: they're all back, and anybody who'd picked one still has it.
     ?languages on any address brings them back on that phone or laptop only, for somebody who's reading them through. ?languages=off hides them again */
  const ENGLISH_ONLY = true, PEEK = "bj-langs"; let on = !ENGLISH_ONLY; try { const q = /[?&]languages(=off)?(?:&|$)/.exec(location.search); if (q) q[1] ? localStorage.removeItem(PEEK) : localStorage.setItem(PEEK, "1"); on = on || localStorage.getItem(PEEK) === "1"; } catch (e) {}
  const keep = (id) => { try { localStorage.setItem(KEY, id); } catch (e) {} }, asked = on && /[?&]lang=([a-z]{2})\b/.exec(location.search); let id = "en", chose = false; try { const s = localStorage.getItem(KEY); if (on && ALL[s]) { id = s; chose = true; } } catch (e) {} if (asked && ALL[asked[1]]) { id = asked[1]; keep(id); chose = true; }
  const H = document.documentElement; H.lang = id === "en" ? "en-GB" : id; H.dataset.lang = id; if (id === "ar") H.dir = "rtl";   /* the other way round: the styles for it are made by tools/lang/rtl.js */

  /* ================= one line ================= */
  let exact = null, shapes = null; const told = new Map(), missed = new Set(), theirs = new Set(), dates = new Set(), lit = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), tidy = (s) => s.replace(/[\u00a0\s]+/g, " ").replace(/’/g, "'").trim();
  function load() {
    const L = window.BJ_LINES || {}; exact = new Map(); shapes = []; Object.keys(L).forEach(k => { const key = tidy(k); if (!/\{\w\}/.test(key)) { exact.set(key, L[k]); return; } const names = [], re = new RegExp("^" + key.split(/(\{\w\})/).map(p => /^\{\w\}$/.test(p) ? (names.push(p[1]), /[nmkj]/.test(p[1]) ? "([\\d.,]+)" : "(.+?)") : lit(p)).join("") + "$"); const solid = key.replace(/\{\w\}/g, ""); shapes.push({ re, names, to: L[k], n: solid.replace(/[^A-Za-z]/g, "").length, w: solid.replace(/[A-Za-z\s]/g, "").length, bits: key.split(/\{\w\}/).map(s => s.trim()).filter(s => s.length > 1) }); });
    const loose = (p) => p.names.filter(n => !/[nmkj]/.test(n)).length; shapes.sort((a, b) => b.n - a.n || b.w - a.w || loose(a) - loose(b) || a.names.length - b.names.length);
  }
  const num = (s) => { const v = +String(s).replace(/,/g, ""); return /^\d{1,3}(,\d{3})+$/.test(s) && isFinite(v) ? v.toLocaleString(LOCALE[id]) : /^\d+\.\d+$/.test(s) ? (+s).toLocaleString(LOCALE[id], { minimumFractionDigits: s.split(".")[1].length }) : s; };
  const known = (v) => !/[A-Za-z]{2}/.test(v) || dates.has(v) || /^(de|le|ma|ne|ba|zi|men|ge|zhe|me|la|ya)$/.test(v) || /[\u3400-\u9fff\u00c0-\u01dc\uac00-\ud7a3\u0400-\u04ff\u0600-\u06ff]/.test(v) || told.has(v) && told.get(v) !== v || find(tidy(v), 3) != null || /^\p{Lu}[\p{L}'-]*( \p{Lu}[\p{L}'-]*)?$/u.test(v);
  /* Korean: the little word after a name or a number depends on whether it ends in a consonant (2 is an l, which counts as a vowel before 로). They're written both ways round in lang/ko.js, 은(는), and this picks one */
  const tail = (c) => { if (c >= "\uac00" && c <= "\ud7a3") { const k = (c.charCodeAt(0) - 0xac00) % 28; return k === 8 ? 2 : k ? 1 : 0; } if (/\d/.test(c)) return "178".includes(c) ? 2 : "036".includes(c) ? 1 : 0; const l = c.normalize("NFD")[0].toLowerCase(); return l === "l" ? 2 : "mng".includes(l) ? 1 : 0; };
  const josa = (s) => id !== "ko" || !s.includes("(") ? s : s.replace(/([\p{L}\p{N}])(["'”’)\]]*)(은\(는\)|이\(가\)|을\(를\)|과\(와\)|이에요\(예요\)|이랑\(랑\)|이라는\(라는\)|\(으\)로)/gu, (_, c, q, w) => { const n = tail(c); return c + q + (w === "(으)로" ? (n === 1 ? "으로" : "로") : n ? w.replace(/\(.*/, "") : /\((.+)\)/.exec(w)[1]); });
  /* Russian and Arabic words change with the number in front of them. In lang/ru.js that's {n} [n:день/дня/дней], for 1, 2 and 5. In lang/ar.js it's one, two, a few, many and hundreds, and # is the number */
  const FORMS = { ru: ["one", "few", "many"], ar: ["one", "two", "few", "many", "other"] }[id], sort = FORMS && window.Intl && Intl.PluralRules ? new Intl.PluralRules(id) : null;
  const many = (s, raw, got) => !FORMS || !s.includes("[") ? s : s.replace(/\[(\w):([^\]]+)\]/g, (_, k, all) => { const o = all.split("/"), v = String(raw[k] == null ? "" : raw[k]).replace(/,/g, ""), d = /(\d[\d.]*)\s*$/.exec(v), n = d ? parseFloat(d[1]) : 5, c = sort ? sort.select(n) : n === 1 ? "one" : "many", i = c === "other" && id === "ru" ? 1 : FORMS.indexOf(c); return o[i < 0 || i >= o.length ? o.length - 1 : i].replace(/#/g, got[k] == null ? "" : got[k]); });
  /* one line, looked up. null if it isn't there */
  function find(s, deep) {
    if (exact.has(s)) return exact.get(s); if (deep > 4) return null;
    for (const p of shapes) { if (!p.bits.every(b => s.includes(b))) continue; const m = p.re.exec(s); if (!m) continue; let dud = false; const got = {}, raw = {}; p.names.forEach((n, i) => { const v = raw[n] = m[i + 1]; if (/[nmkj]/.test(n)) got[n] = num(v); else if (n === "r") got[n] = v; else { got[n] = line(v, deep + 1); if (/^[\s.,;:!?]*$/.test(v) || p.n < 6 && !known(v) && !(/[\u3400-\u9fff]/.test(s) && /^[a-z' ]+$/.test(v))) dud = true; } }); if (!dud) return josa(many(p.to, raw, got).replace(/\{(\w)\}/g, (_, n) => got[n] == null ? "" : got[n])); }
    return null;
  }
  const COMMA = id === "ar" ? "، " : ", ";
  /* the whole of it if it's known, otherwise sentence by sentence, as long as something in there is */
  function line(s, deep) {
    if (id === "en" || !/[A-Za-z]{2}/.test(s)) return /^(\d{1,3}(,\d{3})+|\d+\.\d)$/.test(s.trim()) && id !== "en" ? num(s.trim()) : s; if (told.has(s)) return told.get(s); if (theirs.size && theirs.has(s.trim())) return s; const a = /^\s*/.exec(s)[0], z = /\s*$/.exec(s)[0], k = tidy(s); let out = find(k, deep || 0);
    if (out == null) { const m = /^(.+), (\d+)$/.exec(k), f = m && /[A-Za-z]{2}/.test(m[1]) ? find(m[1], 2) : null; if (f != null) out = f + COMMA + m[2]; }   /* a list's name and how many are in it: "Me, my family and friends, 70" */
    if (out == null && /[.?!] |, | \| |: /.test(k)) for (const cut of [/( \| )/, /((?:\.|\?|!) )/, /(: )/, /(, )/]) { const parts = k.split(cut); if (parts.length < 3) continue; let hit = 0; const done = parts.map((p, i) => { if (i % 2 || !/[A-Za-z]{2}/.test(p)) return p; const q = parts[i + 1] && /^[?!]/.test(parts[i + 1]) ? find(p + parts[i + 1].trim(), 2) : null; if (q != null) { hit++; parts[i + 1] = " "; return q; } const f = find(tidy(p), (deep || 0) + 2); if (f == null && (deep || 0) < 2) { const r = line(p, (deep || 0) + 1); if (r !== p) hit++; return r; } if (f != null) hit++; return f == null ? p : /^\s*/.exec(p)[0] + f + /\s*$/.exec(p)[0]; }); if (hit) { out = done.map((p, i) => i % 2 ? id === "ar" ? parts[i].replace(",", "،").replace("?", "؟") : parts[i] : p).join(""); break; } }
    if (out == null) missed.add(k); const r = out == null ? s : a + out + z; if (told.size > 4000) told.clear(); if (out != null || !deep) told.set(s, r); return r;
  }
  const leave = (l) => { if (id === "en") return; l.forEach(s => { if (typeof s === "string" && s.trim()) { theirs.add(s.trim()); told.delete(s); } }); };
  const t = (s) => { if (id === "en" || typeof s !== "string") return s; if (!exact) load(); return s.includes("\n") ? s.split("\n").map(x => line(x)).join("\n") : line(s); };

  /* ================= the page ================= */
  const mine = new WeakMap(), ATTR = ["aria-label", "title", "placeholder", "alt", "aria-valuetext"], NOT = /^(SCRIPT|STYLE|TEXTAREA|CODE|NOSCRIPT)$/, shut = (e) => { for (; e; e = e.parentElement) if (e.getAttribute && (e.getAttribute("translate") === "no" || e.isContentEditable)) return true; return false; };
  function text(n) { const s = n.data; if (!s || mine.get(n) === s || !/[A-Za-z]{2}|\d,\d/.test(s)) return; const p = n.parentElement; if (!p || NOT.test(p.tagName) || shut(p)) return; const r = t(s); mine.set(n, r); if (r !== s) n.data = r; }
  const seen = new WeakMap(); function attrs(e) { if (!e.getAttribute) return; for (const a of ATTR) { const s = e.getAttribute(a); if (!s || !/[A-Za-z]{2}/.test(s)) continue; let w = seen.get(e); if (!w) seen.set(e, w = {}); if (w[a] === s) continue; if (shut(e)) return; const r = t(s); w[a] = r; if (r !== s) e.setAttribute(a, r); } if (e.tagName === "INPUT" && /^(button|submit)$/.test(e.type) && e.value) { const r = t(e.value); if (r !== e.value) e.value = r; } if (e.tagName === "META" && /^(description|og:title|og:description)$/.test(e.name || e.getAttribute("property") || "")) { const r = t(e.content); if (r !== e.content) e.content = r; } }
  function under(n) { if (n.nodeType === 3) { text(n); return; } if (n.nodeType !== 1 || NOT.test(n.tagName)) return; attrs(n); const w = document.createTreeWalker(n, 5); let x; while ((x = w.nextNode())) x.nodeType === 3 ? text(x) : attrs(x); if (n.tagName === "TEMPLATE") under(n.content); }
  function watch() {
    under(H); new MutationObserver(l => { for (const m of l) { if (m.type === "childList") m.addedNodes.forEach(under); else if (m.type === "characterData") text(m.target); else attrs(m.target); } }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  /* dates and numbers, the way they're written there */
  function drawn() { const C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype; if (C) ["fillText", "strokeText", "measureText"].forEach(k => { const f = C[k]; C[k] = function (s, ...a) { let r = typeof s === "string" && /[A-Za-z]{3}/.test(s) ? t(s) : s; if (id === "ar" && typeof r === "string" && /[\u0600-\u06ff]/.test(r)) { r = "\u2067" + r + "\u2069"; if (this.letterSpacing) this.letterSpacing = "0px"; } return f.call(this, r, ...a); }; }); }
  function local() { const to = (l) => l === "en-GB" ? LOCALE[id] : l; [[Date.prototype, "toLocaleDateString"], [Date.prototype, "toLocaleTimeString"], [Date.prototype, "toLocaleString"], [Number.prototype, "toLocaleString"]].forEach(([p, k]) => { const f = p[k]; p[k] = function (l, o) { const r = f.call(this, to(l), o); if (dates.size > 900) dates.clear(); dates.add(r); return r; }; }); const F = Intl.DateTimeFormat; Intl.DateTimeFormat = function (l, o) { return new F(to(l), o); }; Intl.DateTimeFormat.prototype = F.prototype; Intl.DateTimeFormat.supportedLocalesOf = F.supportedLocalesOf; }

  /* ================= the word lists ================= */
  /* BJ_GLOSS = { "谢谢|xièxie": "merci" }, BJ_NOTES = { "the English": "the French" } for examples, tips and literal meanings */
  const was = new Map(); function words(M) { const G = window.BJ_GLOSS; if (id === "en" || !G || !M) return M; const N = window.BJ_NOTES || {}, note = (s) => N[s] || s; M.forEach(m => { if (m.inLang) return; m.inLang = id; if (m.words) m.words.forEach(w => { const k = w[0] + "|" + w[1], g = G[k]; if (g) { if (!was.has(k)) was.set(k, w[2]); w[2] = g; } if (w.length > 4) { if (w[5]) w[5] = note(w[5]); if (w[6]) w[6] = note(w[6]); } }); ["lit", "extra"].forEach(k => { if (m[k]) { const o = {}; Object.keys(m[k]).forEach(z => { const v = m[k][z]; if (k === "extra") return; o[z] = typeof v === "string" ? note(v) : v; }); m[k] = o; } }); }); return M; }
  /* the English for a word that's been put into the language: what goes to a friend, because they might be reading it in theirs */
  const english = (zh, py, en) => was.get(zh + "|" + py) || en;
  const gloss = (zh, py, en) => { const G = window.BJ_GLOSS; return id !== "en" && G && G[zh + "|" + py] || en; };

  const json = (f) => id === "en" ? Promise.resolve(null) : fetch(ROOT + "lang/" + id + "-" + f + ".json" + VER).then(r => r.ok ? r.json() : null).catch(() => null); let idi = null; const idioms = () => idi || (idi = json("idioms"));
  let pla = null; const places = () => pla || (pla = json("places").then(p => { if (p) { if (!exact) load(); Object.keys(p).forEach(k => { if (!exact.has(tidy(k))) exact.set(tidy(k), p[k]); }); told.clear(); } return p; }));

  /* ================= choosing ================= */
  function set(l) { if (!ALL[l]) return; keep(l); if (l === id) return; const u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.delete("lang"); history.replaceState(null, "", u.pathname + u.search + u.hash); } location.reload(); }
  function picker() { if (!on) return document.createDocumentFragment(); const l = document.createElement("label"), s = document.createElement("span"), p = document.createElement("select"); l.className = "lang-pick"; l.setAttribute("translate", "no"); s.textContent = { en: "Language", fr: "Langue", es: "Idioma", de: "Sprache", it: "Lingua", ru: "Язык", ar: "اللغة", ko: "언어" }[id]; p.setAttribute("aria-label", s.textContent + ", Language"); Object.keys(ALL).forEach(k => { const o = document.createElement("option"); o.value = k; o.textContent = ALL[k]; o.lang = k; p.appendChild(o); }); p.value = id; p.addEventListener("change", () => set(p.value)); l.append(s, p); return l; }
  /* links from here to the other site take the language with them, because each site remembers for itself */
  const OURS = /^(www\.)?(beijingjake\.co\.uk|doorrun\.io)$/; document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("a[href]"); if (!a || !OURS.test(a.hostname) || a.hostname === location.hostname) return; const u = new URL(a.href); if (id !== "en" || chose) { u.searchParams.set("lang", id); a.href = u.href; } }, true);
  /* a link to send. Every test has a page in each language, with its own title and picture (tools/cards): doorrun.io/fr/flags-3 and beijingjake.co.uk/test/fr/hsk-2. Whoever opens it still gets their own language. Anything else just says which one it was sent in */
  const PAGED = /^(fr|es|de|ko|it|ru|ar)$/, link = (u) => { if (id === "en") return u; const x = new URL(u, location.href), run = x.hostname === "doorrun.io" || !!window.BJ_HOME && x.origin === location.origin; if (PAGED.test(id) && run && /^\/[a-z0-9-]*$/.test(x.pathname)) x.pathname = "/" + id + x.pathname; else if (PAGED.test(id) && /^\/test\/[a-z0-9-]+$/.test(x.pathname)) x.pathname = x.pathname.replace("/test/", "/test/" + id + "/"); else x.searchParams.set("lang", id); return x.href; };
  /* the first time, if the phone's in a language we've got: one line that offers it, in that language */
  const OFFER = { fr: ["Ce site existe aussi en français", "Passer en français"], es: ["Esta web también está en español", "Verla en español"], de: ["Diese Seite gibt es auch auf Deutsch", "Auf Deutsch ansehen"], it: ["Questo sito c'è anche in italiano", "Vedilo in italiano"], ru: ["Этот сайт есть и на русском", "Открыть на русском"], ar: ["هذا الموقع متاح بالعربية أيضًا", "افتحه بالعربية"], ko: ["이 사이트는 한국어로도 볼 수 있어요", "한국어로 보기"] };
  function offer() { if (chose || id !== "en") return; const l = (navigator.languages || [navigator.language || ""]).map(x => String(x).slice(0, 2).toLowerCase())[0]; if (!OFFER[l]) return; const b = document.createElement("div"), s = document.createElement("span"), y = document.createElement("button"), n = document.createElement("button"); b.className = "lang-offer"; b.lang = l; if (l === "ar") b.dir = "rtl"; b.setAttribute("translate", "no"); s.textContent = OFFER[l][0]; y.type = n.type = "button"; y.textContent = OFFER[l][1]; n.textContent = "×"; n.className = "x"; n.setAttribute("aria-label", "English"); y.addEventListener("click", () => set(l)); n.addEventListener("click", () => { keep("en"); b.remove(); }); b.append(s, y, n); document.body.prepend(b); }
  function foot() { if (!on) return; const f = document.querySelector("footer.foot, footer.dr-foot"); if (f && !f.querySelector(".lang-pick")) f.appendChild(picker()); offer(); }

  window.BJLang = { id, ALL, locale: LOCALE[id], set, t, leave, words, gloss, english, idioms, places, picker, link, missed, find: (s) => { if (!exact) load(); return find(tidy(s), 0); } };
  if (id !== "en") { document.write('<script src="' + ROOT + "lang/" + id + ".js" + VER + '"><\/script>'); if (me && me.hasAttribute("data-words")) document.write('<script src="' + ROOT + "lang/" + id + "-words.js" + VER + '"><\/script>'); local(); const go = () => { load(); watch(); drawn(); }; document.write("<script>BJLang.go && BJLang.go()<\/script>"); window.BJLang.go = go; }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", foot); else foot();
})();
