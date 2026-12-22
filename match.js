/* Class against class. Everybody runs at the same doors, and each student's best go counts. A class's score is the average over everybody in it,
   so somebody who hasn't had a go counts as nothing. The rules live in the database (setup/1-database.sql, part 9), and this is what shows them.
   BJMatch.get(code)          → the match, or null if it's nothing to do with you
   BJMatch.played(match, go)  sends your go, resolves with the match as it now stands       BJMatch.mine() → every match you're in, or teach in
   BJMatch.versus(match)      the scoreboard, as an element      BJMatch.board(box, match, promise)   the same at the end of a run */
(function () {
  "use strict";
  if (window.BJMatch) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, S = () => window.BJSync, plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  async function call(name, args) { const db = await S().db(), r = await db.rpc(name, args || {}); if (r.error) throw r.error; return r.data; }
  const day = (s) => new Date(s + "T12:00"), left = (m) => { const n = Math.round((day(m.ends_on) - day(new Date().toLocaleDateString("en-CA"))) / 864e5); return m.over ? "Finished " + day(m.ends_on).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }) : n <= 0 ? "Last day" : n === 1 ? "Ends tomorrow" : "Ends " + day(m.ends_on).toLocaleDateString("en-GB", n < 7 ? { weekday: "long" } : { day: "numeric", month: "short" }); };
  const sides = (m) => { const me = m.side || m.teach || "a"; return me === "b" ? [m.b, m.a] : [m.a, m.b]; };
  function result(m) { const [us, them] = sides(m); if (!them) return ""; return us.score === them.score ? "A draw, " + us.score + " all" : (us.score > them.score ? us.name : them.name) + " won, " + Math.max(us.score, them.score) + " to " + Math.min(us.score, them.score); }
  async function get(code) { const m = await call("see_match", { p_code: code }); if (!m) return null; const [us] = sides(m); m.us = us.name; m.result = m.over ? result(m) : ""; return m; }
  const played = (m, go) => call("play_match", { p_code: m.code, p_good: go.good, p_total: go.n, p_secs: Math.max(1, Math.min(3600, go.secs)) }).then(x => x && Object.assign({ words: m.words }, x));
  const mine = () => call("my_matches").then(l => Array.isArray(l) ? l : []);
  /* two classes, two bars */
  function versus(m) {
    const [us, them] = sides(m), box = el("div", "versus"), row = (c, cls) => { const r = el("div", "vs-row " + cls), i = el("i"); if (!c) { r.append(el("b", "", "Waiting for another class"), el("span", "vs-n", "")); return r; } i.style.setProperty("--w", c.score + "%"); i.setAttribute("aria-hidden", "true"); r.append(el("b", "", c.name), el("span", "vs-n", String(c.score)), i, el("small", "", !c.size ? "Nobody's joined this class yet" : !c.played ? "Nobody's had a go yet. " + plural(c.size, "student") : c.played + " of " + c.size + (c.played === 1 ? " has" : " have") + " had a go")); return r; };
    box.append(row(us, "us"), row(them, "them")); return box;
  }
  function board(box, m, sent) { box.appendChild(versus(m)); Promise.resolve(sent).then(n => { if (!n) return; box.textContent = ""; box.append(versus(n)); if (n.mine) box.append(el("p", "sub", "Your best is " + n.mine.good + " of " + n.mine.total + ", from " + plural(n.mine.goes, "go", "goes") + ". " + left(n))); }).catch(() => { box.append(el("p", "msg bad", "That go didn't reach your class. Check your connection and run it again")); }); }
  window.BJMatch = { get, played, mine, versus, board, left, result, sides, call };
})();
