/* Saved for later: the questions somebody wants another go at, from any test. One collection for all three tools (the Word Driller, the Scribe and Door Run). It's part of their progress, so it's the same on a phone and a laptop once they've logged in.
     BJSaved.zh(zh, py)            what a Chinese word's kept under: "zh:都|dōu"
     BJSaved.idOf(w)               the same for anything on a door: "caps:Chad", "flags:td", "ask:1k3f…" for a question out of somebody's quiz
     BJSaved.has(id)               is it in there?
     BJSaved.put(id, yes, facts)   in, or out again. facts: what it takes to ask it again if it isn't in one of the site's lists. Says false if there's no more room
     BJSaved.list()                what's in it, the newest first: [{ id, kind, key, facts }]
     BJSaved.use({ read, write })  for a page that keeps the progress in its memory, which is what the Word Driller does
     BJSaved.button(cls, id, facts, name, then)   the bookmark: one tap in, another tap out
   What's before the colon says what sort of question it is, and zh is Chinese. Another language or another subject gets letters of its own, and nothing in here has to change.
   In the progress it's called "later": { v, stage: "later", pos, k: { id: [when it last changed in seconds, 1 for in or 0 for out, …facts] } }. account.js puts two devices' together: the latest change to each question wins */
(function () {
  "use strict";
  if (window.BJSaved) return;
  const NAME = "later", PROG = "bj-tester-progress", MOST = 300, ROOM = 60000, isO = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  let io = {
    read: () => { try { const p = JSON.parse(localStorage.getItem(PROG) || "{}"); return isO(p) ? p : {}; } catch (e) { return {}; } },
    write: (p) => { try { localStorage.setItem(PROG, JSON.stringify(p)); } catch (e) {} try { if (window.BJSync) window.BJSync.touch(); } catch (e) {} }
  };
  const book = (p) => isO(p[NAME]) && p[NAME].stage === NAME && isO(p[NAME].k) ? p[NAME].k : {}, inside = (a) => Array.isArray(a) && a[1] === 1;
  const has = (id) => inside(book(io.read())[id]);
  const list = () => { const k = book(io.read()); return Object.keys(k).filter(id => inside(k[id])).sort((a, b) => k[b][0] - k[a][0] || (a < b ? -1 : 1)).map(id => { const i = id.indexOf(":"); return { id, kind: id.slice(0, i), key: id.slice(i + 1), facts: k[id].slice(2) }; }); };
  /* pos is the times added up: any change changes it, and it's how the account can tell at a glance that something's different */
  function put(id, yes, facts) {
    const p = io.read(), k = Object.assign({}, book(p)); if (!id || !!yes === inside(k[id])) return true;
    if (yes && (Object.values(k).filter(inside).length >= MOST || JSON.stringify(k).length > ROOM)) return false;
    k[id] = [Math.max(Math.floor(Date.now() / 1000), k[id] ? k[id][0] + 1 : 0), yes ? 1 : 0].concat(yes ? facts || [] : []);
    p[NAME] = { v: 1, stage: NAME, pos: Object.values(k).reduce((n, a) => n + (+a[0] || 0), 0), k }; io.write(p); return true;
  }

  const first = (s) => String(s || "").split("/")[0].trim(), zh = (z, py) => "zh:" + first(z) + "|" + first(py);
  const short = (s) => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const idOf = (w, ask) => !w ? null : w.geo ? w.geo + ":" + (w.pic || w.en) : w.text ? (ask ? "ask:" + short(ask + "|" + w.text) : null) : w.zh && w.py ? zh(w.zh, w.py) : null;

  /* the bookmark. It says what it'll do, and then that it's done. then(yes) is told, and gets false for "there's no more room" */
  const MARK = '<svg class="bm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3.500h11V21L12 16.500 6.500 21Z"/></svg>';
  function button(cls, id, facts, name, then) {
    const b = document.createElement("button"), draw = () => { const yes = has(id); b.setAttribute("aria-pressed", String(yes)); if (name) b.setAttribute("aria-label", (yes ? "Take off " : "Save for later: ") + name); };
    b.type = "button"; b.className = cls; b.innerHTML = MARK; draw(); b.redraw = draw;
    b.addEventListener("click", (e) => { e.stopPropagation(); const yes = !has(id), ok = put(id, yes, facts); draw(); if (then) then(ok ? yes : null); }); return b;
  }
  window.BJSaved = { zh, idOf, has, put, list, button, MARK, use: (x) => { io = x; }, count: () => list().length };
})();
