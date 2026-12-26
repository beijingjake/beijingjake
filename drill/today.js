/* Beijing Jake's Word Driller: a little every day.

   Today's ten      ten words: the ones you're about to forget first, then new ones from the list you're working on
   What you remember progress.mem.w[word] = [box 0–6, last answered (minutes since 1970), times seen, times missed]. Each time you
                    get a word right on a new day it moves up a box and waits longer before it comes back: 1, 3, 7, 16, 35, 90 days.
                    Get it wrong and it comes straight back down. It syncs like the practice log, so every device agrees
   Words that trip you up   up to 100, worst first, worked out from every module (see BJStats.stuck in ../stats.js)
   小红花 xiǎo hóng huā     a little red flower for every day with ten answers. Five in a week make a big one, 大红花 dà hóng huā.
                    Five and not seven on purpose: missing a day should never feel like losing
   Ranks            the old imperial exams, 科举 kējǔ, by how many words you know

   Loaded before the Word Driller's main script and only used once that has started, so it can use its functions. */
(function () {
  "use strict";
  const X = window.BJFx, St = window.BJStats, DAILY = St.DAILY, FLOWERS = St.FLOWERS, STUCK = 100;
  const mins = () => Math.floor(Date.now() / 60000), dayNo = (m) => { const d = new Date(m * 60000); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };

  /* ================= what you remember ================= */
  function mem() { if (!progress.mem || progress.mem.stage !== "mem") progress.mem = { v: 1, stage: "mem", pos: 0, w: {} }; return progress.mem; }
  function remember(k, ok) {
    const P = mem(), now = mins(), e = P.w[k] || [0, 0, 0, 0], sameDay = e[1] && dayNo(e[1]) === dayNo(now);
    let box = e[0];
    if (!ok) box = box >= 5 ? 1 : 0;               /* a slip: it has to be right on three different days again */
    else if (!e[1]) box = 2;                      /* right the first time you ever see it: you may well know it already */
    else if (!sameDay || box === 0) box = Math.min(6, box + 1);   /* one step a day, however many times you drill it */
    P.w[k] = [box, now, (e[2] || 0) + 1, (e[3] || 0) + (ok ? 0 : 1)]; P.pos++;
    const all = Object.keys(P.w); if (all.length > 6000) all.sort((a, b) => P.w[b][0] - P.w[a][0] || P.w[a][1] - P.w[b][1]).slice(0, 300).forEach(x => delete P.w[x]);   /* the best known, least recent go first */
  }

  /* off the list of words that trip you up, or back on it */
  function forget(k, undo) { St.forget(progress, k, undo); build(); saveProgress(); }

  /* Save this for later: the same collection as in Door Run (../saved.js). Anybody can put a word by. Keeping it, and drilling it, takes a login */
  if (window.BJSaved) window.BJSaved.use({ read: () => progress, write: () => saveProgress() });
  function later(w) {
    const S = window.BJSaved, box = el("div", "later"); if (!S || !w[1]) return box; const id = S.zh(w[0], w[1]), own = !!(homeOf(w[0]) || {}).mine, t = el("span"), say = el("small"), b = S.button("later-b", id, [String(w[2]).slice(0, 120), own ? 1 : 0, ""], "", (yes) => { if (yes == null) say.textContent = "That's as many as it holds. Take some off first"; else draw(); });
    const draw = () => { const yes = S.has(id); t.textContent = yes ? "Saved" : "Save this for later"; say.textContent = loggedIn() ? "" : yes ? "Log in to keep it" : "Log in, it's free"; }; draw(); b.append(t); box.append(b, say); return box;
  }

  /* ================= the two lists that change every day ================= */
  const home = new Map();   /* word → the module it's from (its examples, tips and exceptions come along) */
  const fixed = (m) => !m.dyn && !m.hw;
  function homeOf(k) {
    let m = home.get(k); if (m && MODULES.includes(m) && wmap(m).has(k)) return m;
    m = MODULES.find(x => fixed(x) && !x.all && !isLocked(x) && wmap(x).has(k)) || MODULES.find(x => fixed(x) && !x.all && wmap(x).has(k)) || MODULES.find(x => !x.dyn && wmap(x).has(k)) || null;
    if (m) home.set(k, m); return m;
  }
  function make(id, keys, about) {
    const words = [], cite = {}, extra = {}, alt = {}, lit = {}, nopy = [], novoice = [], seen = new Set(), i = MODULES.findIndex(m => m.id === id);
    keys.forEach(k => {
      if (seen.has(k)) return; const m = homeOf(k); if (!m) return; seen.add(k); words.push(wmap(m).get(k));
      [["cite", cite], ["extra", extra], ["alt", alt], ["lit", lit]].forEach(([f, o]) => { if (m[f] && m[f][k]) o[k] = m[f][k]; }); if (noPy(m, k)) nopy.push(k); if (noVoice(m, k)) novoice.push(k);
    });
    const old = i >= 0 ? MODULES[i] : null, sig = words.map(w => w[0]).join("|");
    if (old && old.sig === sig) return old;
    const mod = Object.assign({ id, free: true, hidden: true, dyn: true, ranked: true, sig, words, cite, extra, alt, lit, nopy, novoice }, about);
    alphaCache.delete(id); if (i >= 0) { if (words.length) MODULES[i] = mod; else MODULES.splice(i, 1); } else if (words.length) MODULES.push(mod);
    if (typeof M !== "undefined" && M && M.id === id && words.length) M = mod;
    return words.length ? mod : null;
  }
  const inPlay = (s) => s && typeof s === "object" ? [].concat(s.whole || [], s.set || [], s.pool || [], (s.last && s.last.missed) || []) : [];
  const stuckNow = () => St.stuck(progress, STUCK, k => !!homeOf(k));
  let stuckInfo = new Map();
  function build() {
    const list = stuckNow(); stuckInfo = new Map(list.map(o => [o.zh, o]));
    const s = progress.tricky, going = s && (s.stage === "round" || s.stage === "summary") ? inPlay(s) : [];
    make("tricky", list.map(o => o.zh).concat(going), { title: "Words that trip you up", blurb: "The words you've got wrong, from every module, worst first" });
    const S = window.BJSaved, sv = progress.saved, on = sv && (sv.stage === "round" || sv.stage === "summary") ? inPlay(sv) : []; if (S) make("saved", S.list().filter(o => o.kind === "zh").map(o => o.key.split("|")).filter(([z, py]) => { const m = MODULES.find(x => fixed(x) && !x.all && wmap(x).has(z) && S.zh(z, wmap(x).get(z)[1]) === S.zh(z, py)); if (m) home.set(z, m); return !!m; }).map(([z]) => z).concat(on), { title: "My saved collection", blurb: "The ones you've saved for later, from any test" });
    const t = progress.today; make("today", (t && Array.isArray(t.keys) ? t.keys : []).concat(inPlay(t)), { title: "Today's ten", blurb: "" });
  }

  /* ================= today's ten ================= */
  /* HSK 1 comes in alphabetical order, which is no way to start. These go first */
  const FIRST = "你 我 好 是 不 人 他 她 们 吗 的 很 有 在 这 那 什么 谁 哪 哪儿 叫 名字 中国 学生 老师 朋友 爸爸 妈妈 吃 喝 水 茶 米饭 想 要 去 来 看 说 听 爱 喜欢 大 小 多 少 一 二 三 四 五 六 七 八 九 十 几 个 今天 明天 昨天 现在 点 月 日 年 家 学校 商店 钱 块 买 书 猫 狗 车 飞机 天气 热 冷 高兴 漂亮 谢谢 不客气 再见 对不起 没关系 请 会 能 都 和 也 没有 没".split(" ");
  const canTeach = (m) => fixed(m) && !m.all && !isLocked(m) && m.words.length && !(m.hidden && !m.mine);
  function newFrom() {
    const want = modById(settings.newFrom); if (want && canTeach(want) && fresh(want, 1).length) return want;
    let best = null; MODULES.forEach(m => { const s = progress[m.id]; if (canTeach(m) && s && s.at && (!best || s.at > best.at) && fresh(m, 1).length) best = { m, at: s.at }; });
    return (best && best.m) || (modById("hsk-1") && fresh(modById("hsk-1"), 1).length ? modById("hsk-1") : MODULES.find(m => canTeach(m) && fresh(m, 1).length)) || null;
  }
  function fresh(m, n) {
    const known = isCleared(m), w = (progress.mem && progress.mem.w) || {}, out = [], take = (k) => { if (out.length < n && !known.has(k) && !w[k] && !out.includes(k)) out.push(k); };
    if (m.id === "hsk-1") FIRST.forEach(k => { if (wmap(m).has(k)) take(k); });
    for (const x of m.words) { if (out.length >= n) break; take(x[0]); }
    return out;
  }
  function due() {
    const w = (progress.mem && progress.mem.w) || {}, today = dayNo(mins()), out = [];
    Object.keys(w).forEach(k => { const e = w[k], gone = today - dayNo(e[1]), gap = St.GAP[e[0]] || 0; if (gone < gap || (gap === 0 && mins() - e[1] < 20)) return; const m = homeOf(k); if (m && !isLocked(m)) out.push({ k, late: (gone - gap) / Math.max(1, gap), box: e[0] }); });
    /* words cleared before this memory existed: worth another look, after everything that's properly due */
    if (out.length < DAILY) MODULES.forEach(m => { if (!canTeach(m) || out.length > 60) return; const at = (progress[m.id] || {}).at || 0; if (Date.now() - at < 3 * 864e5) return; (cleared[m.id] || []).forEach(k => { if (!w[k] && wmap(m).has(k) && !out.some(o => o.k === k)) out.push({ k, late: -1, box: 9 }); }); });
    return out.sort((a, b) => a.box - b.box || b.late - a.late);
  }
  function pick() {
    const from = newFrom(), d = due().map(o => o.k), back = d.slice(0, from ? 7 : DAILY), add = from ? fresh(from, DAILY - back.length) : [];
    const more = d.slice(back.length, back.length + DAILY - back.length - add.length);
    return { back: back.concat(more), add, from, keys: back.concat(more, add), due: d.length };
  }
  function start() {
    const p = pick(); if (!p.keys.length) return; const old = progress.today || {};
    if (!$("scr-drill").hidden) pauseRound();
    progress.today = { v: 1, stage: "fresh", takes: 0, round: old.round || 0, keys: p.keys, log: old.log, misses: old.misses, at: Date.now() };
    build(); M = modById("today"); if (!M) return; ST = progress.today;
    startKeys(p.keys, "Today's ten", { type: "today" });
    if (location.hash !== "#today") history.pushState(null, "", "#today");
  }

  /* ================= the numbers: today, this week, your rank ================= */
  const RANKS = St.RANKS, rankAt = St.rankAt;
  const known = () => St.known(cleared).size, numbers = () => window.BJHabit.numbers(progress, cleared);
  const { weekRow, weekNote, rankBox, zhPy, dateText } = window.BJHabit;
  /* the block at the top of the first screen */
  let drawn = -1;
  function render() {
    const box = $("today-box"); if (!box) return; const num = numbers(); seen = num.n; const s = progress.today, going = s && (s.stage === "round" || s.stage === "summary") && modById("today"), p = going ? null : pick(), d = dateText();
    box.textContent = "";
    const date = el("p", "today-date"), z = el("span", "zh", d.zh); z.lang = "zh-CN"; date.style.margin = "0"; date.append(z, el("span", "py", d.py), el("span", "", d.en));
    const main = el("div", "today-main"), left = el("div"), done = num.n >= DAILY;
    left.append(el("h2", "", "Today's ten"));
    const line = el("p"); if (going) line.textContent = s.stage === "round" ? "You're on word " + (s.pos + 1) + " of " + s.pool.length : plural(s.last.missed.length, "word") + " to get right";
    else if (!p.keys.length) line.textContent = "You've been through everything here. Pick another list below"; else line.textContent = [p.back.length ? p.back.length + " to go over" : "", p.add.length ? p.add.length + " new from " + fullTitle(p.from) : ""].filter(Boolean).join(", ");
    left.appendChild(line);
    const ten = el("div", "ten"); ten.setAttribute("role", "img"); ten.setAttribute("aria-label", Math.min(num.n, DAILY) + " of ten done today");
    for (let i = 0; i < DAILY; i++) { const b = el("span", "tzg"); ten.appendChild(b); if (i < num.n) { const wait = Math.max(0, i - Math.max(0, drawn)) * 90; if (drawn >= 0 && i >= drawn && X.moves()) X.mark(b, "tick", { delay: wait }); else X.mark(b, "tick"); } }
    main.append(left, ten);
    const go = el("div", "today-go"), b = el("button", "btn go big", going ? "Carry on" : done ? "Another ten" : "Start"); b.type = "button"; b.id = "today-go"; b.disabled = !going && !p.keys.length;
    b.addEventListener("click", () => { if (going) { resumeFromCode = "today"; if (location.hash === "#today") route(); else location.hash = "#today"; } else start(); }); go.appendChild(b);
    if (!going && p.from) go.appendChild(listPicker(p.from));
    const foot = el("div", "today-foot"), wk = el("div"); wk.style.cssText = "display:grid;gap:10px"; wk.append(weekRow(num), weekNote(num)); foot.append(wk, rankBox(num));
    box.append(date, main, go, foot); box.hidden = false; drawn = Math.min(DAILY, num.n);
  }
  function listPicker(now) {
    const l = el("label", "field"), s = el("select"); l.style.cssText = "flex:1 1 230px;max-width:330px"; l.appendChild(el("span", "", "New words from")); s.id = "new-from";
    const groups = new Map(); MODULES.filter(m => canTeach(m) && fresh(m, 1).length).forEach(m => { const g = m.mine ? "Your own words" : (groupById((m.group || "").split("/")[0]) || {}).title || "More"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(m); });
    groups.forEach((ms, t) => { const o = el("optgroup"); o.label = t; ms.forEach(m => { const x = el("option", "", m.title); x.value = m.id; x.selected = m === now; o.appendChild(x); }); s.appendChild(o); });
    s.addEventListener("change", () => { settings.newFrom = s.value; saveSettings(); render(); const n = $("new-from"); if (n) n.focus({ preventScroll: true }); }); l.appendChild(s); return l;
  }

  /* ================= little and big celebrations ================= */
  let before = null, seen = -1;   /* seen: today's answers when we last looked, so syncing with another device never sets off a celebration */
  const mark = (at) => { const n = at || numbers(); before = { n: n.n, r: n.r, flowers: n.flowers }; if (!at) seen = n.n; };
  function toast(node, words) {
    let t = $("bj-toast"); if (t) t.remove(); t = el("div", "flash-note on"); t.id = "bj-toast"; t.setAttribute("role", "status"); t.style.cssText = "display:flex;align-items:center;gap:14px;text-align:left"; const i = el("span"); i.style.cssText = "width:52px;height:52px;flex:none"; i.appendChild(node); const w = el("span"); words.forEach(x => w.append(x)); t.append(i, w); document.body.appendChild(t); X.stick(node); X.petals(i, 20); try { window.BJSound && BJSound.flower(settings.sfx ? settings.sfxVol : 0); } catch (e) {}
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 400); }, 4200);
  }
  /* after each answer: the tenth of the day is a flower, there and then */
  function answered() { const n = numbers().n, was = seen; seen = n; if (was >= 0 && was < DAILY && n >= DAILY) { toast(X.flower(), [zhPy("小红花", "xiǎo hóng huā"), " ! A little red flower for today"]); } }
  /* after each round: a new rank, or the fifth flower of the week */
  function finished() {
    const now = numbers(), was = before || now; before = { n: now.n, r: now.r, flowers: now.flowers };
    if (now.r > was.r) { notice({ kind: "rank", rank: now.rank, known: now.known }); return true; }
    if (now.flowers >= FLOWERS && was.flowers < FLOWERS) { notice({ kind: "flower" }); return true; }
    return false;
  }
  let back = null;
  function notice(o) {
    let n = $("bj-notice"); if (n) n.remove(); n = el("div", "notice"); n.id = "bj-notice"; n.setAttribute("role", "dialog"); n.setAttribute("aria-modal", "true"); n.setAttribute("aria-labelledby", "bj-notice-h");
    const inn = el("div", "notice-in"), b = el("div", "notice-body"), h = el("h2"); h.id = "bj-notice-h"; const kick = el("p", "pn"), ok = el("button", "btn", "Carry on"); ok.type = "button";
    if (o.kind === "rank") {
      const big = el("p", "title", o.rank.zh); big.lang = "zh-CN"; kick.append(zhPy("金榜题名", "jīn bǎng tí míng")); h.textContent = "Your name is on the golden list";
      b.append(kick, h, big, el("p", "tpy", o.rank.py), el("p", "", o.rank.what + ". You know " + plural(o.known, "word")), ok);
    } else { const f = X.flower({ big: true }); kick.append(zhPy("大红花", "dà hóng huā")); h.textContent = "Five days this week"; b.append(kick, f, h, el("p", "", "That's a big red flower, the sort they pin on model workers. Take the weekend off if you like"), ok); setTimeout(() => X.stick(f), 200); }
    inn.appendChild(b); n.appendChild(inn); back = document.activeElement; document.body.appendChild(n); ok.focus({ preventScroll: true });
    const close = () => { n.remove(); if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); };
    ok.addEventListener("click", close); n.addEventListener("click", (e) => { if (e.target === n) close(); }); n.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Tab") { e.preventDefault(); ok.focus(); } e.stopPropagation(); });
    setTimeout(() => X.petals(b, 46), 380); try { window.BJSound && BJSound.gong(settings.sfx ? settings.sfxVol : 0); } catch (e) {}
  }

  /* ================= meeting new words before being asked about them (Learn) ================= */
  let queue = [], afterMeet = null;
  const learning = () => settings.meet !== false && tDir() === "ce" && tPy() === "show" && ansMode() === "choice";
  function isNew(k) { const w = (progress.mem && progress.mem.w) || {}; return !w[k] && !(ST.met && ST.met[k]) && !isCleared(homeOf(k) || M).has(k); }
  /* before a card: if its word is new, show it and the next two new ones first. Returns true if it took over the screen */
  function meet(then) {
    if (!learning() || ST.kind === "retry" || ST.noMeet || !isNew(ST.pool[ST.pos])) return false;
    queue = ST.pool.slice(ST.pos).filter(isNew).slice(0, 3); afterMeet = then; draw(0); return true;
  }
  function draw(i) {
    const k = queue[i], w = wmap(M).get(k), box = $("phase-meet"); if (!w) return endMeet();
    phase = "meet"; box.textContent = ""; box.hidden = false; box.classList.remove("card-in"); void box.offsetWidth; box.classList.add("card-in");
    const ch = el("div", "char"); BJTree.boxes(ch, zhOf(w));
    const line = el("div", "pyline"), sp = el("button", "icon-btn"); sp.type = "button"; sp.setAttribute("aria-label", "Hear the word"); sp.innerHTML = $("shown-speak").innerHTML; sp.addEventListener("click", () => speak(w[0])); line.append(el("span", "py", w[1])); if (!noVoice(M, k)) line.append(sp);
    box.append(el("p", "new", queue.length > 1 ? "New word, " + (i + 1) + " of " + queue.length : "New word"), ch, line, el("p", "en", w[2]));
    const lit = litOf(w); if (lit) box.append(el("p", "lit", "Literally: " + lit));
    if (w[3] && settings.extras) { const e = el("div", "eg"), z = el("span", "ex-zh", exOf(w)); z.lang = LANG(); e.append(z, el("span", "ex-py", w[4]), el("span", "ex-en", w[5])); box.append(e); }
    const r = el("div", "btns"), go = el("button", "btn go", i + 1 < queue.length ? "Next" : "Test me"), skip = el("button", "linkish", "Skip, just test me"); go.type = skip.type = "button"; go.id = "meet-go"; skip.id = "meet-skip";
    go.addEventListener("click", () => { ST.met = ST.met || {}; ST.met[k] = 1; if (i + 1 < queue.length) draw(i + 1); else endMeet(); });
    skip.addEventListener("click", () => { ST.noMeet = 1; endMeet(); }); r.append(go, skip); box.append(r); go.focus({ preventScroll: true });
    if (settings.audio && !noVoice(M, k)) speak(w[0]);
    if (X.rich()) BJTree.writeOn(ch, zhOf(w), 1.5);
  }
  function endMeet() { $("phase-meet").hidden = true; queue = []; saveProgress(); const f = afterMeet; afterMeet = null; if (f) f(); }

  window.BJDaily = { DAILY, STUCK, remember, forget, later, build, homeOf, info: (k) => stuckInfo.get(k), pick, start, render, numbers, weekRow, weekNote, rankBox, mark, answered, finished, notice, meet, RANKS, dateText, due, known };
})();
