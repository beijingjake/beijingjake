/* Beijing Jake's Word Driller: Modules as drop-downs, the word lists, and characters in writing boxes.

   Everything is shut until you open it, and what you open stays open, on this device, until you shut it.
     HSK → HSK 2 → its areas (Words 1–50, 51–100…)
   #hsk-2/51-100 opens HSK 2 with that area picked.

   Loaded before the Word Driller's main script and only used once that has started, so it can use its functions. */
(function () {
  "use strict";
  const KEY = "bj-open", X = window.BJFx;
  let open; try { open = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) { open = new Set(); }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify([...open].slice(-80))); } catch (e) {} };

  /* how many words in an area: small modules are one area on their own */
  const areaSize = (n) => n <= 100 ? 0 : n <= 300 ? 50 : 100;
  const areasOf = (m) => { const s = areaSize(m.words.length); return s ? chunksOf(m, s) : []; };
  /* "hsk-2/51-100" → { m, size, index } */
  function areaOf(id) {
    const x = /^(.+)\/(\d+)-(\d+)$/.exec(id); if (!x) return null; const m = modById(x[1]); if (!m) return null;
    const a = +x[2], b = +x[3], sizes = [50, 100, 25, 10], size = sizes.find(s => (a - 1) % s === 0 && (b - a + 1 === s || (b === m.words.length && b - a + 1 < s && a + s > m.words.length)));
    return size && b <= m.words.length ? { m, size, index: (a - 1) / size } : null;
  }
  const done = (m) => { if (isDone(m)) return true; const c = isCleared(m); return c.size > 0 && m.words.every(w => c.has(w[0])); };

  /* ---------- the pieces ---------- */
  function mixed(node, text) { (window.BJLang ? BJLang.t(String(text)) : String(text)).split(/([\u3400-\u9fff]+)/).forEach(t => { if (/[\u3400-\u9fff]/.test(t)) { const z = el("span", "zh", t); z.lang = "zh-CN"; node.append(z); } else if (t) node.append(t); }); return node; }
  function side(okText, text, chev) { const n = el("span", "n"); if (okText) n.append(el("span", "ok", okText)); if (text) n.append(el("span", "", text)); if (chev) { const c = el("i", "chev"); c.setAttribute("aria-hidden", "true"); n.append(c); } return n; }
  function fold(id, title, okText, count, fill, cls) {
    const d = el("details", "tree-d fold" + (cls ? " " + cls : "")), s = el("summary"), b = el("div", "fold-body");
    d.dataset.id = id; s.append(mixed(el("span", "t"), title), side(okText, count, true)); d.append(s, b);
    d.bjFill = () => { d.bjFill = null; fill(b); X.mount(b); };
    X.fold(d);
    d.addEventListener("toggle", () => { if (d.open && d.bjFill) d.bjFill(); if (!d.isConnected) return; if (d.open) open.add(id); else open.delete(id); keep(); });
    if (open.has(id)) { d.bjFill(); d.open = true; }
    return d;
  }
  function row(h, title, okText, text, cls) { const a = el(h ? "a" : "div", "tree-row" + (cls ? " " + cls : "")); if (h) a.href = h; a.append(mixed(el("span", "t"), title), side(okText, text)); return a; }
  function area(h, title, small, status, isAll, ticked) {
    const a = el("a", "area" + (isAll ? " all" : "") + (ticked ? " done" : "")); a.href = h; a.append(mixed(el("b"), title)); if (small) a.append(mixed(el("small"), small)); if (status) a.append(el("span", "st", status));
    if (ticked) { const p = X.mark(a, "tick"); if (p && p.getAnimations) p.getAnimations({ subtree: true }).forEach(x => x.finish()); }
    return a;
  }
  const status = (m) => { if (done(m)) return "Done"; const s = progress[m.id]; if (s && s.stage === "round") return "Word " + (s.pos + 1) + " of " + s.pool.length; if (s && s.stage === "summary" && s.last) return s.last.missed.length + " to retry"; const c = isCleared(m).size; return c ? c + " of " + m.words.length : ""; };
  const tile = (m) => { const a = area(href(m.id), m.title, plural(m.words.length, "word"), status(m), !!m.all, !m.all && done(m)); if (isLocked(m)) a.classList.add("shut"); return a; };
  const tiles = (list) => { const b = el("div", "areas"); list.forEach(m => b.append(tile(m))); return b; };
  function login(what) { const p = el("div", "d"), a = el("a", "btn small", "Log in / Sign up"); a.href = "../account"; a.style.marginTop = "10px"; p.append("Log in or create a free account to open " + what + ". Your progress will follow you to any device", el("br"), a); return p; }

  /* one module that's long enough to have areas */
  function moduleFold(m) {
    if (isLocked(m)) return fold(m.id, m.title, "", areasOf(m).length ? plural(areasOf(m).length, "area") : "Log in", (b) => b.append(login(m.title)), "shut");
    const parts = areasOf(m); if (!parts.length) return row(href(m.id), m.title, status(m), plural(m.words.length, "word"));
    const c = isCleared(m), ticked = parts.filter(p => p.every(k => c.has(k))).length;
    return fold(m.id, m.title, ticked ? ticked + " done" : "", plural(parts.length, "area"), (b) => {
      if (m.blurb) b.append(mixed(el("p", "d"), m.blurb));
      const box = el("div", "areas"), size = areaSize(m.words.length); box.append(area(href(m.id), "All " + m.words.length, "Every word in one go", isDone(m) ? "Done" : "", true));
      parts.forEach((p, i) => { const have = p.filter(k => c.has(k)).length, first = i * size + 1, a = wmap(m).get(p[0])[1], z = wmap(m).get(p[p.length - 1])[1];
        box.append(area("#" + m.id + "/" + first + "-" + (first + p.length - 1), "Words " + first + "–" + (first + p.length - 1), short(a) + " to " + short(z), have === p.length ? "Done" : have ? have + " of " + p.length : "", false, have === p.length)); });
      b.append(box);
    });
  }
  const short = (py) => py.length > 13 ? py.split(/[ ,]/)[0].slice(0, 12) : py;

  function groupFold(g) {
    if (g.soon) return row("", g.title, "", "Coming soon", "shut");
    const mods = groupModules(g.id), kids = childGroups(g.id);
    if (g.direct && mods.length === 1) return moduleFold(Object.assign(Object.create(mods[0]), { title: g.title }));
    const tests = testsUnder(g.id), n = tests.length, ok = tests.filter(done).length;
    return fold(g.id, g.title, ok ? ok + " done" : "", plural(n, "area"), (b) => {
      if (g.blurb) b.append(mixed(el("p", "d"), g.blurb));
      const own = mods.filter(m => !m.hw), some = own.filter(isLocked).length; if (some && some === own.length) b.append(login("these"));
      const secs = new Map(); own.filter(m => !m.all).forEach(m => { const [a, c] = String(m.section || "").split(" · "); if (!secs.has(a)) secs.set(a, new Map()); const s = secs.get(a); if (!s.has(c || "")) s.set(c || "", []); s.get(c || "").push(m); });
      const whole = own.filter(m => m.all);
      if (secs.size > 1) {   /* a list in tiers: a drop-down for each */
        if (whole.length) b.append(tiles(whole));
        secs.forEach((s, name) => { const all = [...s.values()].flat(), k = all.filter(done).length; b.append(fold(g.id + "#" + name, name, k ? k + " done" : "", plural(all.length, "area"), (bb) => s.forEach((ms, sub) => { if (sub) bb.append(el("p", "sec-t", sub)); bb.append(tiles(ms)); }))); });
      } else {
        const long = own.filter(m => !m.all && areaSize(m.words.length)), small = own.filter(m => m.all || !areaSize(m.words.length));
        long.forEach(m => b.append(moduleFold(m))); if (small.length) b.append(tiles(small));
      }
      kids.forEach(k => b.append(groupFold(k)));
      if (g.id === "community") b.append(row("#lists", "Share a list of your own", "", ""));
    });
  }

  /* ---------- words that trip you up ---------- */
  function trickyFold() {
    const m = modById("tricky"), list = m ? m.words.filter(w => BJDaily.info(w[0])) : [], n = list.length;
    const d = fold("tricky", "Words that trip you up", "", n ? plural(n, "word") : "", (b) => {
      if (!n) { b.append(el("p", "d", "Nothing here yet. Do any area, and the words you get wrong land here, up to " + BJDaily.STUCK + " of them")); return; }
      b.append(el("p", "d", "The words you've got wrong, in every test and every game, worst first. Get one right on three different days and it leaves the list. If one was only a slip, take it off yourself"));
      const box = el("div", "areas"); box.append(area("#tricky", n > 10 ? "All " + n : "Drill " + (n === 1 ? "it" : "them"), "Until you get every one right", "", true)); [10, 25, 50].forEach(k => { if (n > k + (k === 10 ? 0 : 5)) box.append(area("#tricky/" + k, "The worst " + k, "", "")); }); b.append(box, words(m, { keys: list.map(w => w[0]), first: 10, off: true }));
    });
    return d;
  }
  /* the ones put by with "Save this for later", here and in Door Run. Only the Chinese ones can be drilled here. The rest are in Door Run */
  function savedFold() {
    const S = window.BJSaved, m = modById("saved"), all = S.list(), ks = m ? m.words.filter(w => S.has(S.zh(w[0], w[1]))).map(w => w[0]) : [], n = ks.length, more = all.length - n;
    return fold("saved", "My saved collection", "", !loggedIn() ? "" : n ? plural(n, "word") : more ? plural(more, "question") : "", (b) => {
      if (!loggedIn()) { b.append(login("your saved collection")); return; }
      if (!all.length) { b.append(el("p", "d", "Nothing saved yet. Tap Save this for later on any answer, here or in Door Run, and it lands here")); return; }
      b.append(el("p", "d", "Whatever you've saved, here and in Door Run. Once you know one, tap its bookmark and it's off the list")); const box = el("div", "areas"); if (n) box.append(area("#saved", n === 1 ? "Drill it" : "Drill them", "Until you get every one right", "", true)); box.append(area("../run#saved", "Run them in Door Run", plural(all.length, "question"), "")); b.append(box);
      if (n) b.append(words(m, { keys: ks, first: 10, keep: true })); if (more) b.append(el("p", "d", plural(more, "more question") + " in Door Run, from Geography or a quiz"));
    });
  }
  function homeworkFold() {
    const list = MODULES.filter(m => m.hw), todo = hwToDo().length;
    return fold("homework", "Homework", todo ? "" : "All done", todo ? todo + " to do" : "", (b) => { const C = window.BJClass, rank = (m) => HW_RANK[C.progressOf(m.hw, progress).s] || 0; list.slice().sort((x, y) => rank(x) - rank(y) || (C.dueTime(x.hw) || 9e15) - (C.dueTime(y.hw) || 9e15)).forEach(m => b.append(hwCard(m))); });
  }
  function mineFold() {
    const mods = MODULES.filter(m => m.mine);
    return fold("lists", "Your own words", "", mods.length ? plural(mods.length, "list") : "", (b) => {
      const p = el("p", "d", mods.length ? "" : "Any word list, song, PDF or spreadsheet becomes your own module"), acts = el("div", "btns"), up = el("a", "btn small", "Upload your own words"); up.href = "#lists/new"; acts.append(up); acts.style.margin = "4px 6px 16px";
      if (mods.length) { const e = el("a", "", "Edit or share them"); e.href = "#lists"; acts.append(e); const long = mods.filter(m => areaSize(m.words.length)), small = mods.filter(m => !areaSize(m.words.length)); long.forEach(m => b.append(moduleFold(m))); if (small.length) { const t = tiles(small); t.style.marginTop = "12px"; b.append(t); } } else b.append(p);
      b.append(acts);
    });
  }

  function render(host) {
    if (!host) return; const was = document.activeElement, id = was && host.contains(was) && was.closest("[data-id]") ? was.closest("[data-id]").dataset.id : "";
    host.textContent = ""; host.classList.add("tree"); host.append(trickyFold()); if (window.BJSaved) host.append(savedFold());
    if (MODULES.some(m => m.hw)) host.append(homeworkFold());
    host.append(mineFold());
    childGroups("").filter(g => g.id !== "homework" && g.id !== "lists").forEach(g => host.append(groupFold(g)));
    MODULES.filter(m => !m.mine && !m.hidden && !m.hw && (!m.group || !groupById(m.group))).forEach(m => host.append(moduleFold(m)));
    if (id) { const d = [...host.querySelectorAll("[data-id]")].find(x => x.dataset.id === id); if (d) d.querySelector("summary").focus({ preventScroll: true }); }
  }
  /* open a group (and whatever it's inside), then bring it into view: #hsk, or Back from HSK 2 */
  function openAt(id, host) {
    const g = groupById(id), m = g ? null : modById(id); if (g && g.parent) open.add(g.parent);
    if (m && m.group) { const p = groupById(m.group); if (p) { if (p.parent) open.add(p.parent); if (!p.direct) open.add(p.id); if (m.section && p.id === "gcse/aqa") open.add(p.id + "#" + m.section.split(" · ")[0]); } }
    if (!m || areaSize(m.words.length)) open.add(id); keep(); render(host);
    const d = [...host.querySelectorAll("[data-id]")].find(x => x.dataset.id === id); if (d) requestAnimationFrame(() => { const r = d.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top + window.scrollY - 14)); });
  }

  /* ---------- a list of words to read, hear and watch being written ---------- */
  const SAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>', CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.6L16.6 4a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z"/><path d="M14.4 6.2l3.4 3.4"/></svg>';
  function words(m, o) {
    o = o || {}; const keys = o.keys || m.words.map(w => w[0]), box = el("div"), ul = el("ul", "words"), step = 60; let n = 0; box.append(ul);
    const more = el("button", "btn quiet small words-more"); more.type = "button"; more.style.margin = "8px 0 16px";
    const add = (k) => {
      keys.slice(n, n + k).forEach(key => {
        const w = wmap(m).get(key); if (!w) return; const z = zhOf(w), li = el("li"), c = el("span", "z" + ([...z].length > 4 ? " long" : ""), z), t = el("span", "w"), bt = el("span", "bt"), i = BJDaily.info(key); c.lang = LANG();
        t.append(el("b", "", w[1]), el("span", "", w[2])); if (o.first && i) t.append(el("span", "miss", i.times === 1 ? "missed once" : i.times === 2 ? "missed twice" : "missed " + i.times + " times"));
        if (!noVoice(m, key)) { const s = el("button", "icon-btn"); s.type = "button"; s.innerHTML = SAY; s.setAttribute("aria-label", "Hear " + z + " " + w[1]); s.addEventListener("click", () => speak(w[0])); bt.append(s); }
        if (window.BJWrite && /[\u3400-\u9fff]/.test(z)) { const p = el("button", "icon-btn"); p.type = "button"; p.innerHTML = PEN; p.setAttribute("aria-label", "Write " + z + " " + w[1]); p.addEventListener("click", () => BJWrite.open([w])); bt.append(p); }
        if (o.off && i) { const x = el("button", "icon-btn off"); x.type = "button"; x.innerHTML = CROSS; x.setAttribute("aria-label", "Take " + z + " " + w[1] + " off this list"); x.title = "Take it off this list"; x.addEventListener("click", () => takeOff(li, key, z, w[1])); bt.append(x); }
        if (o.keep) bt.append(window.BJSaved.button("icon-btn", window.BJSaved.zh(w[0], w[1]), [w[2], 0, ""], z, (yes) => li.classList.toggle("out", !yes)));
        if (bt.childElementCount > 2 && [...z].length > 2) li.className = "roomy"; li.append(c, t, bt); ul.append(li);
      });
      n += k; const left = keys.length - n; more.hidden = left <= 0; more.textContent = left > step ? "Show " + step + " more" : left === 1 ? "Show 1 more" : "Show the other " + left;
    };
    more.addEventListener("click", () => { const at = ul.children.length; add(step); const f = ul.children[at]; if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } }); add(o.first || step); box.append(more); return box;
  }
  /* off the list, with a way back for as long as the page is open */
  function takeOff(li, key, z, py) {
    const was = [...li.childNodes], s = el("span", "gone"), b = el("button", "btn quiet small", "Put it back"); b.type = "button"; const zh = el("span", "zh", z); zh.lang = LANG(); s.append(zh, " " + py + " is off the list"); li.textContent = ""; li.classList.add("off"); li.append(s, b); BJDaily.forget(key); count();
    b.addEventListener("click", () => { li.textContent = ""; li.classList.remove("off"); li.append(...was); BJDaily.forget(key, true); count(); const x = li.querySelector(".off"); if (x) x.focus(); }); b.focus({ preventScroll: true });
    function count() { const d = li.closest("[data-id]"), c = d && d.querySelector("summary .n > span:not(.ok)"), m = modById("tricky"), n = m ? m.words.filter(w => BJDaily.info(w[0])).length : 0; if (c) c.textContent = n ? plural(n, "word") : ""; }
  }
  function seeWords(m) {
    const d = el("details", "see-words fold"), s = el("summary"), c = el("i", "chev"), b = el("div", "fold-body"); c.setAttribute("aria-hidden", "true"); s.append("See the " + (m.words.length === 1 ? "word" : m.words.length + " words"), c); d.append(s, b);
    d.bjFill = () => { d.bjFill = null; b.append(words(m, m.id === "tricky" ? { off: true } : m.id === "saved" ? { keep: true } : null)); }; X.fold(d); d.addEventListener("toggle", () => { if (d.open && d.bjFill) d.bjFill(); }); return d;
  }

  /* ---------- characters in writing boxes ---------- */
  function boxes(node, text) {
    const cs = [...text], n = cs.length, fits = n <= 4 && cs.every(c => /[\u3400-\u9fff]/.test(c)); node.textContent = ""; node.lang = LANG();
    node.className = "char" + (fits ? " boxed n" + n : (n > 3 ? " long" : "") + (n > 8 ? " line" : ""));
    if (fits) cs.forEach(c => node.append(el("span", "tzg", c))); else node.textContent = text;
    return fits;
  }
  /* The characters in those boxes write themselves. The text stays underneath, so it can still be read out or copied */
  let turn = 0;
  function writeOn(node, text, speed) {
    const spans = [...node.querySelectorAll(".tzg")]; if (!spans.length || !window.BJInk) return Promise.resolve(false); const mine = ++turn;
    return BJInk.get(text).then(async inks => {
      if (mine !== turn || !node.isConnected || node.textContent !== text || !spans.every(s => inks[s.textContent])) return false;
      const pens = spans.map(s => { const old = s.querySelector("svg.ink"); if (old) old.remove(); const p = BJInk.draw(s.textContent, inks[s.textContent]); p.el.style.cssText = "position:absolute;inset:7%"; p.el.setAttribute("aria-hidden", "true"); s.style.color = "transparent"; s.append(p.el); return p; });
      for (const p of pens) { if (mine !== turn) { pens.forEach(q => q.show()); return false; } await p.write(speed || 1.4); } return true;
    }).catch(() => false);
  }
  const stopWriting = () => { turn++; };

  window.BJTree = { render, openAt, areaOf, areasOf, areaSize, done, words, seeWords, boxes, writeOn, stopWriting, mixed, SAY, PEN, isOpen: (id) => open.has(id), setOpen: (id, on) => { if (on) open.add(id); else open.delete(id); keep(); } };
})();
