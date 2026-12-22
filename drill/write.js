/* Beijing Jake's Scribe, on screen: write characters with a finger, a pencil or a mouse, stroke by stroke.
   HanziWriter (MIT, hanziwriter.org) marks the strokes. The stroke data is ours to serve, from /strokes (see ../ink.js).

   BJWrite.open(words, { memory, done })   words as the modules keep them: [characters, pinyin, English, …, traditional]
     memory  no outline to trace: write it from memory
     done    what to offer at the end: { label, go() } */
(function () {
  "use strict";
  const BASE = new URL(".", document.currentScript.src), X = window.BJFx; let lib = null, W = null;
  const load = () => lib || (lib = new Promise((ok, no) => { if (window.HanziWriter) return ok(); const s = document.createElement("script"); s.src = new URL("vendor/hanzi-writer.min.js", BASE); s.onload = ok; s.onerror = () => { lib = null; no(new Error("offline")); }; document.head.append(s); }));
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), han = (t) => [...t].filter(c => /[\u3400-\u9fff]/.test(c));
  let dlg, S = null;

  function build() {
    dlg = el("dialog"); dlg.id = "dlg-write"; dlg.setAttribute("aria-labelledby", "wr-h");
    dlg.innerHTML = '<div class="dlg"><div class="dlg-head"><h2 id="wr-h"></h2><button class="icon-btn" type="button" id="wr-x" aria-label="Close">×</button></div><div class="wr" id="wr"></div></div>'; document.body.append(dlg);
    document.getElementById("wr-x").addEventListener("click", shut); dlg.addEventListener("close", () => { if (W) try { W.cancelQuiz(); } catch (e) {} W = null; S = null; }); dlg.addEventListener("click", (e) => { if (e.target === dlg) shut(); });
  }
  const shut = () => { if (dlg.open) dlg.close(); };
  function open(words, o) {
    if (!dlg) build(); S = { words, o: o || {}, i: 0, c: 0, slips: 0, all: 0, clean: 0, memory: !!(o && o.memory), wrote: 0 };
    if (!dlg.open) dlg.showModal(); word();
  }
  const btn = (t, cls, fn) => { const b = el("button", cls || "btn", t); b.type = "button"; b.addEventListener("click", fn); return b; };

  async function word() {
    const box = document.getElementById("wr"), w = S.words[S.i], text = zhOf(w), cs = han(text), mine = S; $("wr-h").textContent = S.words.length > 1 ? "Word " + (S.i + 1) + " of " + S.words.length : "Write it"; box.textContent = ""; S.c = 0; S.slips = 0;
    const head = el("div", "wr-word"), line = el("div", "pyline"), say = el("button", "icon-btn"); say.type = "button"; say.innerHTML = BJTree.SAY; say.setAttribute("aria-label", "Hear the word"); say.addEventListener("click", () => speak(w[0])); line.append(el("span", "py", w[1]), say); head.append(line, el("div", "en", w[2]));
    const row = el("div", "wr-row"); row.setAttribute("aria-hidden", "true"); cs.forEach(c => row.append(el("span", "tzg", c))); row.hidden = cs.length < 2 || cs.length > 7;
    const pad = el("div", "wr-pad"), g = el("span", "tzg"), t = el("div"); t.id = "wr-t"; pad.append(g, t); const msg = el("p", "wr-say"); msg.id = "wr-say"; msg.setAttribute("role", "status");
    const acts = el("div", "btns"); acts.id = "wr-acts"; acts.style.justifyContent = "center"; box.append(head, row, pad, msg, acts); if (settings.audio) speak(w[0]);
    let inks; try { [inks] = await Promise.all([BJInk.get(text), load()]); } catch (e) { msg.textContent = "The strokes didn't load. Check your connection and try again"; return; } if (S !== mine) return;
    S.cs = cs.filter(c => inks[c]); S.inks = inks; if (!S.cs.length) { msg.textContent = "I don't have the strokes for this one yet"; return ended(); } char();
  }
  function tools(more) {
    const a = $("wr-acts"); a.textContent = ""; if (more) a.append(more); else a.append(btn("Show me", "btn ghost small", show));
    const l = el("label", "toggle"), i = el("input"); i.type = "checkbox"; i.checked = S.memory; i.addEventListener("change", () => { S.memory = i.checked; if (!more) char(); }); l.append(i, " From memory"); a.append(l);
  }
  function char() {
    const c = S.cs[S.c], t = $("wr-t"), ink = S.inks[c], mine = S; if (W) try { W.cancelQuiz(); } catch (e) {} t.textContent = "";
    const row = [...dlg.querySelectorAll(".wr-row .tzg")], all = han(zhOf(S.words[S.i])), at = all.indexOf(c, S.c); row.forEach((x, k) => { x.classList.toggle("now", k === at); x.classList.toggle("on", k < at); }); S.at = at;
    const size = Math.round(t.clientWidth || 300); t.setAttribute("role", "img"); t.setAttribute("aria-label", "Write " + c + ", " + ink.s.length + " strokes");
    W = window.HanziWriter.create(t, c, { width: size, height: size, padding: size * .07, showCharacter: false, showOutline: !S.memory, strokeColor: css("--ink"), outlineColor: css("--trace"), drawingColor: css("--ink"), highlightColor: css("--sky"), highlightCompleteColor: css("--jade-fill"), drawingWidth: Math.max(14, size / 20), strokeAnimationSpeed: X.moves() ? 1.3 : 8, delayBetweenStrokes: X.moves() ? 160 : 0, charDataLoader: (_, ok) => ok({ strokes: ink.s, medians: ink.m }) });
    $("wr-say").textContent = S.memory ? "No outline this time" : S.i || S.c ? "" : "Trace each stroke, in order"; tools();
    W.quiz({ leniency: 1.15, showHintAfterMisses: S.memory ? 3 : 2, onMistake: (d) => { if (S !== mine) return; S.slips++; $("wr-say").textContent = d.mistakesOnStroke >= 2 ? "Watch the blue one" : "Not quite. Try stroke " + (d.strokeNum + 1) + " again"; },
      onCorrectStroke: (d) => { if (S !== mine) return; $("wr-say").textContent = d.strokesRemaining ? "Stroke " + (d.strokeNum + 2) + " of " + ink.s.length : ""; }, onComplete: () => { if (S === mine) setTimeout(() => { if (S === mine) charDone(); }, 380); } });
  }
  function show() { const mine = S; try { W.cancelQuiz(); } catch (e) {} S.slips++; $("wr-say").textContent = "Watch, then have a go"; W.animateCharacter({ onComplete: () => setTimeout(() => { if (S === mine) char(); }, 700) }); }
  function charDone() {
    const row = [...dlg.querySelectorAll(".wr-row .tzg")]; if (row[S.at]) { row[S.at].classList.add("on"); row[S.at].classList.remove("now"); }
    S.c++; S.wrote++; if (S.c < S.cs.length) return char(); wordDone();
  }
  function wordDone() {
    const ok = !S.slips; if (ok) S.clean++; X.mark(dlg.querySelector(".wr-pad"), "tick", { cls: "wr-tick" }); $("wr-say").textContent = ok ? "Every stroke right !" : S.slips === 1 ? "One slip. Very good" : "You got there"; try { tally(1, ok ? 1 : 0, 6); saveProgress(); BJDaily.answered(); } catch (e) {} if (ok) try { BJSound.pluck(4, settings.sfx ? settings.sfxVol : 0); } catch (e) {} ended();
  }
  function ended() {
    const last = S.i >= S.words.length - 1, a = $("wr-acts"), next = btn(last ? (S.words.length > 1 ? "See how you did" : "Done") : "Next word", "btn go", () => { if (last) return S.words.length > 1 ? finish() : shut(); S.i++; word(); }); a.textContent = ""; if (S.words.length === 1 || S.slips) a.append(btn("Again", "btn ghost", word)); a.append(next); next.focus({ preventScroll: true });
  }
  function finish() {
    const box = $("wr"), n = S.words.length, words = S.words, o = S.o; $("wr-h").textContent = plural(n, "word") + " written"; box.textContent = "";
    const f = el("div"); f.style.cssText = "width:112px;height:112px"; const fl = X.flower(); f.append(fl); X.stick(fl); X.petals(f, 30); const a = el("div", "btns"); a.style.justifyContent = "center";
    a.append(btn(S.memory ? "Again" : "Again, from memory", "btn ghost", () => open(words, Object.assign({}, o, { memory: true })))); a.append(o.done ? btn(o.done.label, "btn go", () => { shut(); o.done.go(); }) : btn("Done", "btn go", shut));
    const p = el("p", "wr-say", S.clean === n ? "Every stroke right, first time !" : S.clean + " of " + n + " without a slip"); p.setAttribute("role", "status"); box.append(f, p, a); a.lastChild.focus({ preventScroll: true });
  }
  window.BJWrite = { open };
})();
