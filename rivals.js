/* Door Run: you against your friends. Every race and challenge you've both run, who won it, and the score between you.
   It's kept with your own progress (progress.run.h), so it's on every device you log in on, and nobody else can see it.

   BJRivals.log({ code, title, kind, rows })   after a race. kind: "c" a challenge, "q" a quiz. rows as they come from the leaderboard
   BJRivals.fresh()                            asks how the last few went since you looked: somebody may have run yours in the night. → the newest one you haven't seen
   BJRivals.people()                           [{ name, tag, animal, won, lost, level, last, games: [{ code, title, at, me, them }] }], newest first
   BJRivals.vs(tag, name)                      one of them: whoever's in the room with you now, or null if you've never raced */
(function () {
  "use strict";
  if (window.BJRivals) return;
  const K = window.BJKit, F = window.BJFriends, DAY = 864e5, SEEN = "bj-rivals-seen";
  const all = () => K.gameOf(K.readAll(), "run").h || {}, num = (x) => Math.max(0, Math.round(+x) || 0);
  /* one race: [when, kind, title, my score, my time, [[name, tag, animal, score, time], …]] */
  function log(o) {
    const me = (o.rows || []).find(r => r.me), them = (o.rows || []).filter(r => !r.me && (r.score != null) && r.done !== false && !r.still).slice(0, 12).map(r => [String(r.name || "").slice(0, 14), num(r.tag), String(r.animal || "pig").slice(0, 8), num(r.score), num(r.ms)]); if (!me || !o.code || !them.length) return false;
    const was = all()[o.kind + o.code], at = was ? was[0] : o.at || Date.now(), row = [at, o.kind, String(o.title || "").slice(0, 60), num(me.score), num(me.ms), them]; if (was && JSON.stringify(was) === JSON.stringify(row)) return false;
    K.save("run", g => { g.h[o.kind + o.code] = row; const k = Object.keys(g.h); if (k.length > 160) k.sort((a, b) => g.h[a][0] - g.h[b][0]).slice(0, k.length - 160).forEach(x => delete g.h[x]); }); return true;
  }
  const beat = (a, b, c, d) => a === c ? b === d ? 0 : !b || !d ? 0 : b < d ? 1 : -1 : a > c ? 1 : -1;   /* points first, then the clock */
  /* the same friend is the same three figures, under whatever name they're using now. Two friends who happen to share them are told apart by name */
  function people() {
    const h = all(), by = new Map(), rows = Object.keys(h).map(k => ({ k, r: h[k] })).filter(x => Array.isArray(x.r) && Array.isArray(x.r[5])).sort((a, b) => a.r[0] - b.r[0]);
    rows.forEach(({ k, r }) => r[5].forEach(t => { const same = by.get(t[1]) || [], name = t[0]; let p = same.find(x => x.name === name) || same.find(x => !x.name || !name); if (!p) { p = { name, tag: t[1], animal: t[2], won: 0, lost: 0, level: 0, last: 0, games: [] }; same.push(p); by.set(t[1], same); } if (name) p.name = name; p.animal = t[2]; const w = beat(r[3], r[4], t[3], t[4]); if (w > 0) p.won++; else if (w < 0) p.lost++; else p.level++; p.last = Math.max(p.last, r[0]); p.games.unshift({ code: k.slice(1), kind: r[1], title: r[2], at: r[0], me: r[3], them: t[3], w }); }));
    return [].concat(...by.values()).sort((a, b) => b.last - a.last);
  }
  const vs = (tag, name) => { const l = people().filter(p => p.tag === tag); return l.find(p => p.name === name) || l.find(p => !p.name || !name) || null; };
  /* your challenges from the last month, in case somebody's run one since */
  let asked = 0;
  async function fresh(now) {
    if (!now && Date.now() - asked < 6e4) return null; asked = Date.now(); const h = all(), sent = mineOut(), seen = get(SEEN, {}), codes = [...new Set(sent.map(s => s[0]).filter(c => !h["c" + c]).slice(0, now ? 9 : 4).concat(Object.keys(h).filter(k => k[0] === "c" && Date.now() - h[k][0] < 30 * DAY).sort((a, b) => h[b][0] - h[a][0]).map(k => k.slice(1)).slice(0, now ? 12 : 4)))]; let news = null;   /* the ones you're still waiting to hear about first */
    for (const c of codes) { const r = await F.see("c" + c); if (!r) break; const old = h["c" + c], s = sent.find(x => x[0] === c), was = new Set((old ? old[5] : []).map(t => t[1] + t[0])), title = old ? old[2] : s ? s[1] : "A challenge"; if (!r.rows.some(x => x.me)) { const him = r.rows[0]; if (him && !(seen[c] || []).includes(him.tag)) news = news || { turn: true, code: c, title, them: him.score, who: F.label(him), animal: him.animal, tag: him.tag }; continue; } if (log({ code: c, kind: "c", title, at: old ? old[0] : s ? s[2] : 0, rows: r.rows })) { const me = r.rows.find(x => x.me), him = r.rows.find(x => !x.me && !was.has(x.tag + x.name)); if (me && him && !(seen[c] || []).includes(him.tag)) news = news || { code: c, title, me: me.score, them: him.score, who: F.label(him), animal: him.animal, tag: him.tag, w: beat(me.score, me.ms, him.score, him.ms) }; } }
    return news;
  }
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const saw = (n) => { const s = get(SEEN, {}); s[n.code] = (s[n.code] || []).concat(n.tag); const k = Object.keys(s); if (k.length > 60) delete s[k[0]]; put(SEEN, s); };
  /* the ones you've sent, so a friend's first go at one turns up even if you've never raced before: [code, title, when] */
  const OUT = "bj-rivals-out", mineOut = () => { const l = get(OUT, []); return Array.isArray(l) ? l.filter(x => Array.isArray(x) && Date.now() - x[2] < 30 * DAY) : []; }, sent = (code, title) => put(OUT, [[code, String(title || "").slice(0, 60), Date.now()]].concat(mineOut().filter(x => x[0] !== code)).slice(0, 30));
  window.BJRivals = { log, people, vs, fresh, saw, sent, beat };
})();
