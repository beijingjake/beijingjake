/* Beijing Jake's Scribe Tool, typed.
   The printed sheet is for learning. This is the same sheet on screen: the six boxes of Follow the path, one at a time,
   with a gap to type in wherever the paper asks you to write. You get a score out of every gap.

   A sheet can come from three places:
     the Scribe's own screen   #sheet            (whatever words are picked there)
     a tutor's homework        #hw-<id>
     a link somebody sent you  #sheet=<the sheet, packed into the link>

   Loaded before the Word Driller's main script and only used once that has started, so it can call its functions:
   judgeEnglish, judgeMore, judgeChinese, pinyinParts, speak, stateFor, markCleared, tally and so on. */
(function () {
  "use strict";
  const KEY = "bj-sheet", BANK_KEY = "bj-bank", DRAFT_KEY = "bj-hw-draft", MAX = 50, KEEP = 8;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const text = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  const WRITE = [null, "Write the English", "Write the pinyin", "Write the characters and pinyin", "Write the English and pinyin", "Write the characters and English"];
  const FIELD = { zh: "Characters", py: "Pinyin", en: "English" };
  let S = null;   /* the sheet on screen: { key, m, words, per, title, label, from, hw, custom } */
  let T = null;   /* how it's going: { v, start, n, round, step, todo, a: typed, k: marked, first, secs, own, tap, done } */
  let warned = false, fresh = 0;   /* fresh: the red pen is going down the page, one mark at a time */

  /* ================= the sheet ================= */
  const askOf = (b) => ["zh", "py", "en"].filter(f => !SC_PATH[b].show.includes(f));
  /* every gap on the sheet, in order: { i, p: page, b: box 1–5, w: word, f: field } */
  function gapsOf(s) {
    if (s.gaps) return s.gaps;
    const out = [];
    for (let p = 0; p * s.per < s.words.length; p++) for (let b = 1; b < SC_PATH.length; b++)
      for (let w = p * s.per; w < Math.min(s.words.length, (p + 1) * s.per); w++)
        askOf(b).forEach(f => { if (f !== "py" || !noPy(s.m, s.words[w][0])) out.push({ i: out.length, p, b, w, f }); });
    return s.gaps = out;
  }
  const pagesOf = (s) => Math.ceil(s.words.length / s.per);
  function sheet(o) { o.per = Math.max(1, Math.min(10, Math.round(+o.per) || 5)); return o; }
  /* whatever is picked on the Scribe's own screen */
  function fromScribe() {
    scTidy();
    const m = scMod(), words = [].concat(...scPages());
    return sheet({ key: "s|" + m.id + "|" + SC.per + "|" + fnv(words.map(w => w[0]).join("|")), m, words, per: SC.per, title: fullTitle(m),
      label: SC.size && scChunks(m).length > 1 ? scChunkName(SC.chunk, scPart().length) : "", from: "scribe" });
  }
  const ofHomework = (m) => sheet({ key: "h|" + m.hw.id, m, words: m.words.slice(0, MAX), per: (m.hw.options || {}).per, title: m.title, label: "", from: "homework", hw: m.hw });

  /* ---------- a sheet packed into a link: nothing is stored anywhere, the words travel in the link itself ---------- */
  const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unpack = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
  function linkOf(s) {
    const src = s.hw ? (s.m.src ? modById(s.m.src) : null) : s.custom || s.m.mine ? null : s.m, o = { v: 1, b: s.per };
    if (src) { o.m = src.id; o.k = s.words.map(w => w[0]).join("|"); }
    else { o.t = s.title; o.w = s.words.map(w => { const x = [w[0], w[1], w[2], w[7] || "", (s.m.extra && s.m.extra[w[0]]) || ""]; while (!x[x.length - 1]) x.pop(); return x; }); }
    return location.href.split("#")[0].split("?")[0] + "#sheet=" + pack(o);
  }
  function fromLink(data) {
    let o; try { o = unpack(data); } catch (e) { return null; }
    if (!o || o.v !== 1) return null;
    if (o.m) {
      const m = modById(String(o.m)); if (!m || m.mine || m.hw) return null;
      const map = wmap(m), words = String(o.k || "").split("|").slice(0, MAX).map(k => map.get(k)).filter(Boolean);
      return words.length ? sheet({ key: "l|" + fnv(data), m, words, per: o.b, title: fullTitle(m), label: "", from: "link" }) : null;
    }
    const seen = new Set(), extra = {}, words = [];
    (Array.isArray(o.w) ? o.w : []).slice(0, MAX).forEach(w => {
      if (!Array.isArray(w)) return;
      const zh = text(w[0], 40), py = text(w[1], 120), en = text(w[2], 200);
      if (!zh || !py || !en || seen.has(zh)) return;
      seen.add(zh); if (w[4]) extra[zh] = text(w[4], 300);
      words.push([zh, py, en, "", "", "", "", text(w[3], 40), "", 0]);
    });
    if (!words.length) return null;
    const title = text(o.t, 90) || "A Scribe sheet";
    return sheet({ key: "l|" + fnv(data), m: { id: "sheets", title, words, cite: {}, extra }, words, per: o.b, title, label: "", from: "link", custom: true, game: !!o.g });
  }

  /* ================= marking ================= */
  const forms = (w) => [w[0], w[7]].filter(Boolean).flatMap(f => [f, ...String(f).split("/")]).map(x => stripZh(x).toLowerCase()).filter(Boolean);
  const pyKey = (w) => { const p = pinyinParts(w[1]); return p.letters + p.tones; };
  const card = (w) => zhOf(w) + " " + w[1] + ", " + w[2];
  const meansIt = (typed, w, m) => judgeEnglish(typed, w[2] + (m.extra && m.extra[w[0]] ? "; " + m.extra[w[0]] : "")) ? "yes" : judgeMore(typed, w);
  function judge(g, typed, rowZh) {
    const m = S.m, w = S.words[g.w], only = SC_PATH[g.b].show;
    if (!typed) return { ok: false, note: "" };
    /* box F shows only the pinyin, and 他, 她 and 它 are all tā: any word on this list that sounds the same is right */
    const twins = only.length === 1 && only[0] === "py" ? m.words.filter(x => x !== w && pyKey(x) === pyKey(w)) : [];
    if (g.f === "en") {
      const how = meansIt(typed, w, m);
      if (how) return { ok: true, note: how === "close" ? "Close enough: " + w[2] : how === "yes" ? "" : "Also right: " + w[2] };
      const t = twins.find(x => meansIt(typed, x, m));
      return t ? { ok: true, note: "Also right. This one was " + card(w) } : { ok: false, note: "" };
    }
    if (g.f === "zh") {
      const t = stripZh(typed).toLowerCase();
      if (forms(w).includes(t)) return { ok: true, note: "" };
      const twin = twins.find(x => forms(x).includes(t));
      if (twin) return { ok: true, note: "Also right. This one was " + card(w) };
      if (!CJK.test(t)) return { ok: false, note: "This gap needs the characters" };
      const j = judgeChinese(typed, w, m); return { ok: j.ok, note: j.note };
    }
    if (CJK.test(typed)) return { ok: false, note: "This gap needs the pinyin" };
    let j = judgeChinese(typed, w, m);
    if (!j.ok && rowZh) {   /* they wrote another word that means the same, and this is its pinyin */
      const t = stripZh(rowZh).toLowerCase(), o = m.words.find(x => x !== w && forms(x).includes(t));
      if (o && judgeChinese(rowZh, w, m).ok && judgeChinese(typed, o, m).ok) j = { ok: true, note: "" };
    }
    return { ok: j.ok, note: j.ok ? "" : j.note };
  }

  /* ---------- pinyin without a special keyboard: ni3 → nǐ as you type, or tap the tone ---------- */
  let sylEnd = null;
  const plain = (s) => [...s].map(c => { const r = REV[c.toLowerCase()]; return r ? r[0] : c; }).join("");
  const isMarked = (c) => !!REV[c.toLowerCase()];
  /* the last syllable before the caret, even if it already has a tone: { from, syl } */
  function lastSyl(before) {
    sylEnd = sylEnd || new RegExp("(?:" + PY_SYL + ")r?$");
    before = before.normalize("NFC");
    const flat = plain(before).toLowerCase().replace(/v/g, "ü"), m = sylEnd.exec(flat); if (!m) return null;
    const len = m[0].length, orig = before.slice(-len), at = [...orig].findIndex(isMarked);
    if (at < 0) return { from: before.length - len, syl: orig };
    const want = [...numToMark(m[0] + "1")].findIndex(isMarked);
    if (want === at) return { from: before.length - len, syl: plain(orig) };   /* hǎo: the same syllable, a different tone */
    const rest = orig.slice(at + 1), r = sylEnd.exec(rest.toLowerCase().replace(/v/g, "ü"));   /* xīan: xī is done, so this is an */
    return r ? { from: before.length - r[0].length, syl: rest.slice(-r[0].length) } : null;
  }
  const withTone = (syl, t) => numToMark(syl.replace(/v/g, "ü").replace(/V/g, "Ü") + (t === 0 ? 5 : t));
  function setTone(inp, t, eat) {   /* eat: the digit just typed, to be swallowed */
    const v = inp.value, c = inp.selectionStart == null ? v.length : inp.selectionStart, before = v.slice(0, c - (eat || 0)), after = v.slice(c), s = lastSyl(before);
    if (!s) return false;
    const next = before.slice(0, s.from) + withTone(s.syl, t);
    inp.value = next + after; try { inp.setSelectionRange(next.length, next.length); } catch (e) {}
    return true;
  }

  /* ================= how it's going ================= */
  function start() { T = { v: 1, at: Date.now(), start: Date.now(), n: gapsOf(S).length, round: 1, step: -1, todo: null, a: {}, k: {}, first: null, secs: 0, own: 0, tap: false, done: false }; warned = false; }
  const saved = (s) => { const t = get(KEY, {})[s.key]; return t && t.v === 1 && t.n === gapsOf(s).length ? t : null; };
  function save() {
    const all = get(KEY, {}); T.at = Date.now(); all[S.key] = T;
    Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0)).slice(KEEP).forEach(k => delete all[k]);
    put(KEY, all);
  }
  /* Coming from the Scribe's button: a finished sheet starts again, an unfinished one carries on */
  function forget() { const all = get(KEY, {}), k = fromScribe().key; if (all[k] && all[k].done) { delete all[k]; put(KEY, all); } }

  /* The boxes to work through. The first time: A to F for each page. After that: only the gaps you missed.
     From box B on the words are shuffled, so you can't answer by remembering the order */
  function steps() {
    const gaps = gapsOf(S), out = [];
    const rows = (list) => { const by = new Map(); list.forEach(g => { if (!by.has(g.w)) by.set(g.w, []); by.get(g.w).push(g); }); return [...by].map(([w, gs]) => ({ w, gaps: gs })); };
    if (!T.todo) {
      for (let p = 0; p < pagesOf(S); p++) for (let b = 0; b < SC_PATH.length; b++) {
        if (!b) { out.push({ p, b, rows: S.words.slice(p * S.per, (p + 1) * S.per).map((_, i) => ({ w: p * S.per + i, gaps: [] })) }); continue; }
        const r = rows(gaps.filter(g => g.p === p && g.b === b));
        if (r.length) out.push({ p, b, rows: scShuffle(r, scRng((T.start + p * 31 + b * 7) >>> 0)) });
      }
      return out;
    }
    const want = new Set(T.todo);
    for (let b = 1; b < SC_PATH.length; b++) { const r = scShuffle(rows(gaps.filter(g => g.b === b && want.has(g.i))), scRng((T.start + T.round * 101 + b) >>> 0)); for (let i = 0; i < r.length; i += 10) out.push({ p: 0, b, rows: r.slice(i, i + 10) }); }
    return out;
  }
  const isMarkedStep = (st) => st.rows.every(r => r.gaps.every(g => T.k[g.i]));
  const good = (k) => !!k && k[0] > 0;
  const tallyOf = (k) => { const f = { zh: [0, 0], py: [0, 0], en: [0, 0] }; let right = 0, total = 0; gapsOf(S).forEach(g => { const x = k[g.i]; if (!x) return; total++; f[g.f][1]++; if (good(x)) { right++; f[g.f][0]++; } }); return { right, total, f }; };

  /* ================= what's on screen ================= */
  const paper = () => $("st-paper");
  function open(data) {
    let s;
    if (!data) { s = fromScribe(); if (isLocked(s.m) || !s.words.length || s.words.length > MAX) { location.hash = "#scribe"; return; } }
    else s = fromLink(data);
    if (!s) return broken();
    begin(s, !data);
  }
  function homework(m) { begin(ofHomework(m), false); }
  function begin(s, straight) {
    S = s; T = saved(s); if (!T) start();
    if (straight && T.step < 0) T.step = 0;
    S.words.forEach(w => { if (!BUILTIN_WORDS.has(w[0])) HW_ONLY.add(w[0]); });   /* no recordings of these: the device's own voice reads them */
    show("scr-sheet"); try { scLoadCss(); } catch (e) {}
    document.title = S.title + " | Beijing Jake's Scribe Tool";
    const back = $("st-back"); back.href = S.from === "homework" ? "#homework" : "#scribe"; back.textContent = S.from === "homework" ? "Homework" : "Scribe";
    $("st-kicker").textContent = "";
    $("st-title").textContent = S.title;
    draw(true);
  }
  function broken() {
    S = T = null; show("scr-sheet"); try { scLoadCss(); } catch (e) {}
    document.title = "Beijing Jake's Scribe Tool"; $("st-back").href = "#scribe"; $("st-back").textContent = "Scribe";
    $("st-kicker").textContent = ""; $("st-title").textContent = "This sheet won't open"; $("st-sub").textContent = ""; $("st-trail").hidden = true;
    const p = paper(); p.textContent = "";
    const go = el("a", "btn", "Make your own sheet"); go.href = "#scribe"; const acts = el("div", "st-acts"); acts.append(go);
    p.append(el("p", "", "The link may have been cut short. Ask whoever sent it to send it again"), acts);
    window.scrollTo(0, 0);
  }
  function draw(top) {
    $("st-sub").textContent = [S.label, plural(S.words.length, "word"), T.todo ? plural(T.todo.length, "gap") + " to try again" : plural(gapsOf(S).length, "gap") + " to fill"].filter(Boolean).join(", ");
    const list = steps(); if (T.step >= list.length) T.step = list.length - 1;
    trail(list);
    const p = paper(); p.textContent = "";
    if (T.done) drawEnd(p); else if (T.step < 0) drawStart(p); else drawStep(p, list[T.step], T.step, list);
    if (top) window.scrollTo(0, 0);
  }
  function trail(list) {
    const ol = $("st-trail"); ol.textContent = ""; ol.hidden = T.done || T.step < 0; if (ol.hidden) return;
    const now = list[T.step], letters = T.todo ? [...new Set(list.map(s => s.b))] : SC_PATH.map((_, i) => i);
    letters.forEach(b => { const li = el("li", b === now.b ? "now" : b < now.b ? "done" : "", SC_PATH[b].l); if (b === now.b) li.setAttribute("aria-current", "step"); ol.appendChild(li); });
  }
  const btn = (label, cls, fn) => { const b = el("button", "btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; };

  /* ---------- before you start: homework and sheets somebody sent you ---------- */
  function drawStart(p) {
    if (S.hw) {
      const C = window.BJClass, due = C.dueText(S.hw), was = C.progressOf(S.hw, progress);
      p.append(el("p", "st-lead", [S.hw.tutor ? "Set by " + S.hw.tutor : "Set by your tutor", due].filter(Boolean).join(", ")));
      if (S.hw.note) p.append(el("p", "st-note", S.hw.note));
      if (was.best) p.append(el("p", "st-note", "Your best so far: " + was.best.right + " of " + was.best.total));
    } else p.append(el("p", "st-lead", S.game ? "The words from your round of Door Run" : "Someone sent you this sheet"));
    const how = el("ol", "st-how");
    ["Learn the words. Print the sheet if you like writing by hand", "Fill in the gaps on screen, one box at a time", "Get your score" + (S.hw ? ". Your tutor sees it too, with the ones you missed" : "")].forEach(t => how.appendChild(el("li", "", t)));
    const acts = el("div", "st-acts"), msg = el("p", "st-tip"); msg.setAttribute("role", "status");
    acts.append(btn("Start", "", () => { T.step = 0; save(); draw(true); }), btn("Download the PDF", "ghost", (e) => pdf(e.currentTarget, msg)));
    p.append(how, acts, msg);
  }
  async function pdf(b, msg) {
    b.disabled = true; msg.textContent = "Making your PDF…";
    try { await scPathPdf(S.m, S.words, S.per); msg.textContent = "Downloaded. Follow the path from A to F"; }
    catch (e) { msg.textContent = "Your browser couldn't make the PDF. Try Chrome or Safari on a computer"; }
    b.disabled = false;
  }

  /* ---------- one box ---------- */
  function drawStep(p, st, n, list) {
    const box = SC_PATH[st.b], done = st.b > 0 && isMarkedStep(st), head = el("div", "st-box"), words = el("div");
    words.append(el("b", "", st.b ? WRITE[st.b] : "Read them aloud"),
      el("small", "", [T.todo ? "The ones you missed" : "You can see the " + box.show.map(f => FIELD[f].toLowerCase()).join(" and the ").replace("english", "English"), !T.todo && pagesOf(S) > 1 ? "Page " + (st.p + 1) + " of " + pagesOf(S) : ""].filter(Boolean).join(". ")));
    if (!st.b) words.lastChild.textContent = "Take your time. After this they're covered up, a bit at a time" + (pagesOf(S) > 1 ? ". Page " + (st.p + 1) + " of " + pagesOf(S) : "");
    const letter = el("span", "st-letter", box.l); letter.setAttribute("aria-hidden", "true");
    head.append(letter, words); p.append(head);
    if (st.b && !done) tips(p, st);
    const ol = el("ol", "st-rows"); st.rows.forEach((r, i) => ol.appendChild(drawRow(st, r, i, done))); p.append(ol);
    const acts = el("div", "st-acts"), msg = el("p", "st-tip"); msg.setAttribute("role", "status"); msg.id = "st-msg";
    if (!st.b) acts.append(btn("Cover them up", "", () => go(n + 1)));
    else if (!done) acts.append(btn("Mark it", "", () => mark(st)));
    else {
      const next = list[n + 1], all = st.rows.flatMap(r => r.gaps), right = all.filter(g => good(T.k[g.i])).length;
      msg.textContent = right === all.length ? "All " + all.length + " right" : right + " of " + all.length + " right";
      acts.append(btn(!next ? "See your score" : !T.todo && next.p !== st.p ? "Next page" : "Next", "", () => next ? go(n + 1) : finish()));
    }
    if (done) p.append(msg, acts); else p.append(acts, msg);
    if (!done && st.b && matchMedia("(pointer: fine)").matches) { const f = ol.querySelector("input"); if (f) f.focus({ preventScroll: true }); }
  }
  function tips(p, st) {
    const asked = askOf(st.b);
    if (asked.includes("py")) p.append(el("p", "st-tip", "Tones: type a number after each syllable, or tap one. ni3 hao3 becomes nǐ hǎo"));
    if (asked.includes("zh")) {
      const t = el("p", "st-tip"), b = el("button", "", bankOn() ? "Use my own keyboard" : "Tap the characters instead"); b.type = "button";
      b.addEventListener("click", () => { put(BANK_KEY, bankOn() ? 0 : 1); draw(); const i = paper().querySelector('input[data-f="zh"]'); if (i) i.focus(); });
      t.append(bankOn() ? "Tap the characters in the right order. " : "No Chinese keyboard? ", b); p.append(t);
    }
  }
  function drawRow(st, r, i, done) {
    const w = S.words[r.w], show = SC_PATH[st.b].show, li = el("li", "st-row"), shown = el("div", "st-shown"), num = el("span", "st-num", String(i + 1)); num.setAttribute("aria-hidden", "true");
    if (show.includes("zh")) { const z = el("span", "st-zh" + ([...zhOf(w)].length > 6 ? " long" : ""), zhOf(w)); z.lang = settings.script === "trad" ? "zh-TW" : "zh-CN"; shown.append(z); }
    if (show.includes("py")) shown.append(el("span", "st-py", w[1]));
    if (show.includes("en")) shown.append(el("span", "st-en", w[2]));
    if ((show.includes("py") || done) && !noVoice(S.m, w[0])) {   /* not while the pinyin is the question */
      const b = el("button", "st-say"); b.type = "button"; b.innerHTML = SC_SPEAK; b.setAttribute("aria-label", "Hear word " + (i + 1)); b.addEventListener("click", () => speak(w[0])); shown.append(b);
    }
    li.append(num, shown);
    if (r.gaps.length) {
      const g = el("div", "st-gaps" + (r.gaps.length === 2 && !r.gaps.some(x => x.f === "en") ? " two" : "")); r.gaps.forEach(x => g.appendChild(drawGap(x, i, done))); li.append(g);
    }
    return li;
  }
  function drawGap(g, row, done) {
    const w = S.words[g.w], k = T.k[g.i], d = el("div", "st-gap" + (done ? good(k) ? " ok" : " no" : "")), id = "st-g" + g.i, l = el("label", "", FIELD[g.f]), i = el("input");
    l.htmlFor = id; i.id = id; i.type = "text"; i.dataset.f = g.f; i.dataset.g = g.i; i.maxLength = 200; i.autocomplete = "off"; i.spellcheck = false; i.enterKeyHint = "next";
    i.setAttribute("autocapitalize", "none"); i.setAttribute("autocorrect", "off"); i.setAttribute("aria-label", FIELD[g.f] + " for word " + (row + 1)); i.lang = g.f === "zh" ? "zh-CN" : g.f === "py" ? "zh-Latn" : "en";
    if (g.f === "zh" && bankOn()) i.inputMode = "none";
    i.value = done ? k[1] : T.a[g.i] || ""; d.append(l, i);
    if (!done) return d;
    i.readOnly = true; i.tabIndex = -1;
    const m = el("div", "st-mark");
    if (good(k)) { m.append(el("span", "vh", "Right. "), k[0] === 2 ? "Counted as right" : k[2] || ""); }
    else {
      const a = el("b", "", g.f === "zh" ? zhOf(w) : g.f === "py" ? w[1] : w[2]); if (g.f === "zh") a.lang = "zh-CN"; m.append(el("span", "vh", "Wrong. The answer is "), a); if (k[2]) m.append(". " + k[2]);
      if (g.f === "en" && k[1]) { const b = el("button", "", "That means the same. Count it as right"); b.type = "button"; b.addEventListener("click", () => { T.k[g.i] = [2, k[1], ""]; T.own++; tally(0, 1, 0); saveProgress(); save(); d.replaceWith(drawGap(g, row, true)); count(); }); m.append(b); }
    }
    d.append(m); const p = BJFx.mark(d, good(k) ? "tick" : "cross", { delay: fresh ? 110 * (fresh++ - 1) : 0 }); if (!fresh && p && p.getAnimations) p.getAnimations({ subtree: true }).forEach(x => x.finish()); return d;
  }
  function count() { const st = steps()[T.step], all = st.rows.flatMap(r => r.gaps), right = all.filter(g => good(T.k[g.i])).length; $("st-msg").textContent = right === all.length ? "All " + all.length + " right" : right + " of " + all.length + " right"; }
  function go(n) { T.step = n; warned = false; save(); draw(true); const p = paper(); p.setAttribute("tabindex", "-1"); if (!p.contains(document.activeElement)) p.focus({ preventScroll: true }); }
  function mark(st) {
    const inputs = [...paper().querySelectorAll("input[data-g]")], empty = inputs.filter(i => !i.value.trim());
    if (empty.length && !warned) { warned = true; $("st-msg").textContent = (empty.length === inputs.length ? "Nothing's filled in yet" : plural(empty.length, "gap") + " still empty") + ". Press Mark it again to mark it anyway"; empty[0].focus(); return; }
    if (!Object.keys(T.k).length) try { BJCount("start", "sheet:typed"); } catch (e) {}
    inputs.forEach(i => { T.a[i.dataset.g] = i.value; });
    let right = 0, n = 0;
    st.rows.forEach(r => { const z = r.gaps.find(g => g.f === "zh"), rowZh = z ? T.a[z.i] || "" : "";
      r.gaps.forEach(g => { const typed = String(T.a[g.i] || "").normalize("NFC").trim().slice(0, 200), j = judge(g, typed, rowZh); T.k[g.i] = [j.ok ? 1 : 0, typed, j.note || ""]; delete T.a[g.i]; n++; if (j.ok) right++; }); });
    const secs = takeSecs(); T.secs += secs; tally(n, right, secs); saveProgress();
    BJDaily.answered(); warned = false; save(); fresh = 1; draw(true); fresh = 0;
    try { if (right === n) { playFx("correct"); BJFx.petals(paper().querySelector(".st-letter"), 26); } } catch (e) {}
    const b = paper().querySelector(".st-acts .btn"); if (b) b.focus({ preventScroll: true });
  }

  /* ---------- the end: the score, saved to your progress and, in a class, to your tutor ---------- */
  function finish() {
    try { BJCount("end", "sheet:typed"); } catch (e) {}
    const rankWas = BJDaily.numbers();
    const t = tallyOf(T.k), id = S.custom ? "sheets" : S.m.id;
    const s = S.custom ? progress[id] || (progress[id] = { v: 1, stage: "log", log: [] }) : stateFor(S.m);
    s.log = Array.isArray(s.log) ? s.log : [];
    const missed = [...new Set(gapsOf(S).filter(g => T.k[g.i] && !good(T.k[g.i])).map(g => S.words[g.w][0]))];
    const round = { right: t.right, total: t.total, missed, more: 0, date: Date.now(), dir: "sheet", broken: false, py: "", pyAsked: 0, pyWrong: 0, pySkip: 0, secs: T.secs };
    let a = s.log.find(x => x && x.kind === "scribe" && x.start === T.start);
    if (T.round === 1 || !a) {
      round.f = t.f;
      a = { start: T.start, kind: "scribe", label: "Scribe sheet" + (S.label ? ", " + S.label : ""), total: t.total, rounds: [round], end: Date.now(), done: true };
      if (S.custom) a.title = S.title;
      const last = s.log[s.log.length - 1]; if (last && !last.end) s.log.splice(-1, 0, a); else s.log.push(a);   /* a test that's still open stays last */
      if (s.log.length > LOG_MAX) s.log = s.log.slice(-LOG_MAX);
      T.first = T.k;
    } else { a.rounds.push(round); a.end = Date.now(); }
    s.misses = s.misses || {}; missed.forEach(k => { s.misses[k] = (s.misses[k] || 0) + 1; });
    s.at = Date.now();
    if (!S.custom && T.round === 1) { const bad = new Set(missed), all = S.words.map(w => w[0]).filter(k => !bad.has(k)); if (all.length) markCleared(S.m, all); }   /* every gap right first time: you know that word */
    if (T.round === 1) S.words.forEach(w => { if (BJDaily.homeOf(w[0])) BJDaily.remember(w[0], !missed.includes(w[0])); });   /* writing it from memory counts for the spaced review too */
    BJDaily.build(); saveProgress();
    report(a);
    T.left = gapsOf(S).filter(g => T.k[g.i] && !good(T.k[g.i])).map(g => g.i);
    T.secs = 0; T.done = true; save(); BJDaily.mark(rankWas); draw(true); BJDaily.finished();
  }
  /* word → { typed: the first wrong answer for each field, n: how many gaps were missed }. own: include the ones the student counted as right themselves */
  function wrongByWord(k, own) {
    const by = new Map();
    gapsOf(S).forEach(g => { const x = k[g.i]; if (!x || x[0] === 1 || (x[0] === 2 && !own)) return; const o = by.get(g.w) || { typed: {}, n: 0 }; if (!x[0]) o.n++; if (!o.typed[g.f]) o.typed[g.f] = x[1]; by.set(g.w, o); });
    return by;
  }
  function report(a) {
    const C = window.BJClass; if (!C || !C.inClass()) return;
    const hidden = S.custom || S.m.mine, first = a.rounds[0], last = a.rounds[a.rounds.length - 1];
    const wrong = hidden ? [] : [...wrongByWord(T.first || T.k, true)].map(([i, o]) => { const w = S.words[i]; return [w[0], w[1], w[2], Object.keys(o.typed).filter(f => o.typed[f]).map(f => FIELD[f] + ": " + o.typed[f]).join(", "), o.n]; });
    C.record({ ref: (S.custom ? "sheets" : S.m.id) + "@" + a.start, homework_id: S.hw ? S.hw.id : null, kind: "sheet", module: hidden ? "" : S.hw ? S.m.src || "" : S.m.id,
      title: (S.custom ? "A sheet they were sent" : S.m.mine ? "Their own word list" : S.hw ? S.hw.title : S.title + (S.label ? ", " + S.label : "")).slice(0, 200),
      dir: "sheet", total: first.total, first_right: first.right, rounds: a.rounds.length, done: true, own_marked: T.own, wrong,
      secs: Math.min(86400, a.rounds.reduce((n, r) => n + (r.secs || 0), 0)), started_at: new Date(a.start).toISOString(), finished_at: new Date(last.date).toISOString() });
  }
  function drawEnd(p) {
    const t = tallyOf(T.first || T.k), left = T.left || [], pct = Math.round(100 * t.right / Math.max(1, t.total));
    const score = el("p", "st-score", String(t.right)); score.append(el("small", "", "/" + t.total)); BJFx.mark(score, t.right === t.total ? "double" : "circle", { delay: 260 }); if (t.right === t.total) setTimeout(() => BJFx.petals(score, 46), 420); score.setAttribute("aria-label", t.right + " out of " + t.total);
    p.append(score, el("p", "paper-note", t.right === t.total ? "Perfect ! Every gap right" : pct >= 80 ? "So close. Very good !" : pct >= 50 ? "Over halfway. Keep going !" : "Persevere"));
    if (T.round > 1) p.append(el("p", "st-note", left.length ? plural(left.length, "gap") + " still to get after " + plural(T.round, "go", "goes") : "All of them right after " + plural(T.round, "go", "goes")));
    const dl = el("dl", "st-meters");
    ["en", "py", "zh"].forEach(f => { const x = t.f[f]; if (!x[1]) return; const d = el("div"), bar = el("i"), fill = el("span"); fill.style.width = 100 * x[0] / x[1] + "%"; bar.appendChild(fill); bar.setAttribute("aria-hidden", "true"); d.append(el("dt", "", FIELD[f]), bar, el("dd", "", x[0] + " of " + x[1])); dl.appendChild(d); });
    p.append(dl);
    if (S.hw) p.append(el("p", "st-note", "Homework done. " + (S.hw.tutor || "Your tutor") + " can see your score and the ones you missed"));
    else if (!loggedIn()) { const n = el("p", "st-note"), a = el("a", "", "Log in or sign up"); a.href = "../account"; n.append("Your score is saved on this device. ", a, " to keep it on all of them"); p.append(n); }
    else p.append(el("p", "st-note", "Saved to your dashboard"));
    const acts = el("div", "st-acts"), msg = el("p", "st-tip"); msg.setAttribute("role", "status");
    if (left.length) acts.append(btn("Try the " + (left.length === 1 ? "one" : left.length) + " you missed", "", () => { Object.assign(T, { round: T.round + 1, step: 0, todo: left, a: {}, k: {}, done: false }); save(); draw(true); }));
    acts.append(btn("Do the whole sheet again", left.length ? "ghost" : "", () => { start(); T.step = 0; save(); draw(true); }));
    acts.append(btn("Download the PDF", "ghost", (e) => pdf(e.currentTarget, msg)));
    if (!S.hw) acts.append(btn("Send it to someone", "ghost", () => send(S, msg)));
    const next = S.hw && hwToDo()[0]; if (next) { const a = el("a", "btn" + (left.length ? " ghost" : ""), "Next homework"); a.href = href(next.id); acts.prepend(a); }
    p.append(acts, msg);
    const wrong = wrongByWord(T.first || T.k);
    if (wrong.size) {
      const tb = el("table", "st-miss"), hr = el("tr"), body = el("tbody"), hd = el("thead"); ["Word", "You put", "Answer"].forEach(x => { const th = el("th", "", x); th.scope = "col"; hr.appendChild(th); }); hd.appendChild(hr); tb.append(el("caption", "vh", "The ones you missed"), hd, body);
      [...wrong].forEach(([i, o]) => { const w = S.words[i]; Object.keys(o.typed).forEach((f, n) => { const tr = el("tr"), z = el("td", "z", n ? "" : zhOf(w)); z.lang = "zh-CN"; tr.append(z, el("td", "t", o.typed[f] || "Left empty")); const a = el("td", f === "zh" ? "z" : "", f === "zh" ? zhOf(w) : f === "py" ? w[1] : w[2]); tr.append(a); body.appendChild(tr); }); });
      p.append(tb);
    }
  }

  /* ---------- typing ---------- */
  const bankOn = () => get(BANK_KEY, 0) === 1;
  let help = null, saveT = 0;
  function typed(inp) { if (!T || inp.readOnly) return; T.a[inp.dataset.g] = inp.value; clearTimeout(saveT); saveT = setTimeout(save, 300); }
  function helper(inp) {
    if (help) help.remove(); help = null;
    if (!inp || inp.readOnly || !S) return;
    const row = inp.closest(".st-row"); if (!row) return;
    if (inp.dataset.f === "py") {
      help = el("div", "st-bank tones"); help.setAttribute("aria-label", "Tones"); help.setAttribute("role", "group");
      const s = lastSyl(inp.value.slice(0, inp.selectionStart == null ? undefined : inp.selectionStart));
      [1, 2, 3, 4].forEach(t => { const b = el("button", "wide", s ? withTone(s.syl, t) : "āáǎà"[t - 1]); b.type = "button"; b.tabIndex = -1; b.disabled = !s; b.setAttribute("aria-label", "Tone " + t); tap(b, () => { if (setTone(inp, t)) { typed(inp); helper(inp); } }); help.appendChild(b); });
    } else if (inp.dataset.f === "zh" && bankOn()) {
      const st = steps()[T.step], chars = [...new Set(st.rows.flatMap(r => [...stripZh(zhOf(S.words[r.w]))].filter(c => c !== "/")))];
      help = el("div", "st-bank"); help.setAttribute("aria-label", "Characters to tap"); help.setAttribute("role", "group");
      scShuffle(chars, scRng((T.start + T.step) >>> 0)).forEach(c => { const b = el("button", "", c); b.type = "button"; b.lang = "zh-CN"; b.tabIndex = -1; tap(b, () => { const at = inp.selectionStart == null ? inp.value.length : inp.selectionStart; inp.value = inp.value.slice(0, at) + c + inp.value.slice(at); try { inp.setSelectionRange(at + c.length, at + c.length); } catch (e) {} T.tap = true; typed(inp); }); help.appendChild(b); });
      const x = el("button", "wide", "Undo"); x.type = "button"; x.tabIndex = -1; tap(x, () => { inp.value = [...inp.value].slice(0, -1).join(""); typed(inp); }); help.appendChild(x);
    }
    if (help) row.appendChild(help);
  }
  function tap(b, fn) { b.addEventListener("mousedown", e => e.preventDefault()); b.addEventListener("click", fn); }   /* keep the keyboard up and the cursor where it is */
  function wire() {
    const p = paper();
    p.addEventListener("input", (e) => {
      const i = e.target; if (!i.dataset || !i.dataset.g) return;
      if (i.dataset.f === "py" && !e.isComposing) { const c = i.selectionStart, d = c && i.value[c - 1]; if (d && /[0-5]/.test(d)) setTone(i, +d, 1); helper(i); }
      warned = false; typed(i);
    });
    p.addEventListener("focusin", (e) => { if (e.target.dataset && e.target.dataset.g) helper(e.target); });
    p.addEventListener("keydown", (e) => {
      const i = e.target; if (e.key !== "Enter" || !i.dataset || !i.dataset.g || e.isComposing || e.keyCode === 229) return;   /* Enter also picks a word in a Chinese keyboard */
      e.preventDefault();
      const all = [...p.querySelectorAll("input[data-g]")], next = all[all.indexOf(i) + 1];
      if (next) next.focus(); else { const st = steps()[T.step]; if (st && st.b && !isMarkedStep(st)) mark(st); }
    });
  }
  document.addEventListener("DOMContentLoaded", wire);

  /* ================= sending it, and setting it as homework ================= */
  async function send(s, msg) {
    if (!s || !s.words.length || s.words.length > MAX) { msg.textContent = "Pick 50 words or fewer first"; return; }
    const url = linkOf(s), say = "Fill in the gaps and get a score: " + s.title;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "Beijing Jake's Scribe Tool", text: say, url }); msg.textContent = "Sent"; return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); msg.textContent = "Link copied. Send it to anyone: they can do it without logging in"; }
    catch (e) { msg.textContent = ""; const i = el("input", "st-link"); i.readOnly = true; i.value = url; i.setAttribute("aria-label", "Link to this sheet"); msg.append("Copy this link: ", i); i.select(); }
  }
  function setAsHomework() {
    const s = fromScribe(), m = s.m; if (!s.words.length || s.words.length > MAX) return;
    put(DRAFT_KEY, { at: Date.now(), kind: "sheet", module: m.mine ? "" : m.id, title: (s.title + (s.label ? ", " + s.label : "")).slice(0, 90), per: s.per,
      words: s.words.map(w => [w[0], w[1], w[2], w[7] || "", (m.extra && m.extra[w[0]]) || "", w[3] || w[5] || ""]) });
    location.href = "../teach#new";
  }
  /* the line under the Scribe's download button: what typing it involves, and whether it can be typed at all */
  function note(line, buttons) {
    const s = fromScribe(), n = s.words.length, ok = n > 0 && n <= MAX, t = ok ? saved(s) : null, half = t && !t.done && (t.step > 0 || t.todo);
    buttons.forEach(b => { b.disabled = !ok; });
    buttons[0].textContent = half ? "Carry on typing" : "Type them in, get a score";
    line.textContent = !n ? "Pick some words first" : !ok ? "That's " + n + " words. Pick 50 or fewer to test yourself on them" : half ? "You've started this one: box " + (SC_PATH[(steps2(s, t) || {}).b] || SC_PATH[0]).l + " is next"
      : "Test yourself: " + plural(n, "word") + ", " + gapsOf(s).length + " gaps to fill, in English, pinyin and characters" + (loggedIn() ? ". Your score goes on your dashboard" : "");
  }
  function steps2(s, t) { const S0 = S, T0 = T; S = s; T = t; try { return steps()[Math.max(0, t.step)]; } finally { S = S0; T = T0; } }

  window.BJSheet = { open, homework, forget, send, fromScribe, setAsHomework, note, _test: { lastSyl, withTone, pack, unpack, linkOf, fromLink, gapsOf, judge: (g, t, z) => judge(g, t, z), get S() { return S; }, get T() { return T; }, steps } };
})();
