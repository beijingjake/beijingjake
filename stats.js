/* Beijing Jake: the numbers behind the dashboard.
   Everything here is worked out on this device from the progress the Word Driller already keeps. Nothing is sent anywhere.

   progress[module].log   the last 25 attempts at a module, each with its rounds: { right, total, missed, date, dir, py… }
   progress.days          answers, right answers and seconds for each day: d["20261222"][device] = [answers, right, seconds] */
(function () {
  "use strict";
  const DAY = 86400000;
  const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return isObj(v) ? v : {}; } catch (e) { return {}; } };
  const two = (n) => String(n).padStart(2, "0");
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()); };
  const dayStart = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const addDays = (t, n) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };   // by the calendar, so clock changes don't matter
  const dateOf = (key) => new Date(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8)).getTime();
  const logOf = (s) => isObj(s) && Array.isArray(s.log) ? s.log.filter(a => a && Array.isArray(a.rounds) && a.rounds.length) : [];

  /* Every day with practice on it → { n answers, right, secs }. Days from before the daily log are pieced together from the attempts */
  function days(progress) {
    const out = new Map(), fromLogs = new Map();
    Object.keys(progress).forEach(id => logOf(progress[id]).forEach(a => a.rounds.forEach(r => {
      if (!r.date) return;
      const k = dayKey(r.date), o = fromLogs.get(k) || { n: 0, right: 0, secs: 0 };
      o.n += +r.total || 0; o.right += +r.right || 0; o.secs += +r.secs || 0; fromLogs.set(k, o);
    })));
    const kept = isObj(progress.days) && isObj(progress.days.d) ? progress.days.d : {};
    Object.keys(kept).forEach(k => {
      const o = { n: 0, right: 0, secs: 0 };
      Object.values(kept[k] || {}).forEach(v => { if (Array.isArray(v)) { o.n += +v[0] || 0; o.right += +v[1] || 0; o.secs += +v[2] || 0; } });
      if (o.n || o.secs) out.set(k, o);
    });
    fromLogs.forEach((o, k) => { const h = out.get(k); if (!h || o.n > h.n) out.set(k, h ? { n: o.n, right: o.right, secs: Math.max(o.secs, h.secs) } : o); });
    return out;
  }
  /* This week, Monday to Sunday */
  function week(ds, now) {
    const today = dayStart(now || Date.now()), back = (new Date(today).getDay() + 6) % 7, monday = addDays(today, -back);
    return ["M", "T", "W", "T", "F", "S", "S"].map((label, i) => {
      const t = addDays(monday, i), k = dayKey(t), o = ds.get(k);
      return { key: k, t, label, n: o ? o.n : 0, on: !!(o && o.n), today: t === today, future: t > today };
    });
  }
  /* The last n days, oldest first */
  function lastDays(ds, n, now) {
    const today = dayStart(now || Date.now());
    return Array.from({ length: n }, (_, i) => { const t = addDays(today, i - n + 1), o = ds.get(dayKey(t)); return { key: dayKey(t), t, n: o ? o.n : 0, right: o ? o.right : 0, secs: o ? o.secs : 0 }; });
  }
  /* Days in a row: now (still alive if you practised yesterday) and the best ever */
  function runs(ds, now) {
    const keys = [...ds.keys()].filter(k => ds.get(k).n).sort(); let best = 0, run = 0, prev = null;
    keys.forEach(k => { const t = dateOf(k); run = prev != null && addDays(prev, 1) === t ? run + 1 : 1; prev = t; best = Math.max(best, run); });
    const today = dayStart(now || Date.now());
    return { now: prev != null && prev >= addDays(today, -1) ? run : 0, best };
  }
  /* Different words you've cleared, counted once however many modules they're in */
  function known(cleared) {
    const s = new Set();
    Object.values(cleared).forEach(a => { if (Array.isArray(a)) a.forEach(k => { if (typeof k === "string") s.add(k); }); });
    return s;
  }
  /* How often you're right first time, each way of being tested */
  function ways(progress, since) {
    const w = { ce: [0, 0], ec: [0, 0], listen: [0, 0], py: [0, 0], zh: [0, 0] };
    const add = (k, right, total) => { w[k][0] += right; w[k][1] += total; };
    Object.keys(progress).forEach(id => logOf(progress[id]).forEach(a => {
      const r = a.rounds[0];
      if (since && !(r.date >= since)) return;
      if (r.f) { ["zh", "py", "en"].forEach(f => { const x = r.f[f]; if (Array.isArray(x) && x[1]) add(f === "en" ? "ce" : f, x[0], x[1]); }); return; }   // a Scribe sheet, typed
      if (w[r.dir] && r.dir !== "py" && r.dir !== "zh") add(r.dir, +r.right || 0, +r.total || 0);
      if (r.pyAsked) add("py", r.pyAsked - (+r.pyWrong || 0), +r.pyAsked);
    }));
    return w;
  }
  /* The words that trip you up: every miss counts, and older ones count for less (half as much every three weeks) */
  function tricky(progress, n, now) {
    const t0 = now || Date.now(), m = new Map();
    Object.keys(progress).forEach(id => {
      const s = progress[id], dated = new Map();
      logOf(s).forEach(a => a.rounds.forEach(r => (r.missed || []).forEach(k => {
        const o = m.get(k) || { zh: k, times: 0, score: 0, last: 0 };
        o.times++; o.score += Math.pow(.5, Math.max(0, t0 - (r.date || t0)) / (21 * DAY)); o.last = Math.max(o.last, r.date || 0);
        m.set(k, o); dated.set(k, (dated.get(k) || 0) + 1);
      })));
      if (isObj(s) && isObj(s.misses)) Object.keys(s.misses).forEach(k => {   // misses from attempts too old to be in the log
        const more = (+s.misses[k] || 0) - (dated.get(k) || 0); if (more <= 0) return;
        const o = m.get(k) || { zh: k, times: 0, score: 0, last: 0 }; o.times += more; o.score += more * .1; m.set(k, o);
      });
    });
    return [...m.values()].filter(o => o.score >= .2).sort((a, b) => b.score - a.score || b.times - a.times).slice(0, n || 10);
  }
  /* Finished rounds and sheets, newest first */
  function recent(progress, n) {
    const out = [];
    Object.keys(progress).forEach(id => logOf(progress[id]).forEach(a => {
      const last = a.rounds[a.rounds.length - 1];
      out.push({ id, a, at: a.end || last.date || a.start, first: a.rounds[0], rounds: a.rounds.length, done: !!a.done, title: a.title || "" });
    }));
    return out.sort((x, y) => y.at - x.at).slice(0, n || 6);
  }
  const minutes = (secs) => { const m = Math.round(secs / 60); return m < 1 ? (secs ? "Under a minute" : "0 min") : m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : ""); };
  const pct = (p) => p[1] ? Math.round(100 * p[0] / p[1]) : null;
  window.BJStats = { read, dayKey, dayStart, addDays, dateOf, days, week, lastDays, runs, known, ways, tricky, recent, logOf, minutes, pct };
})();
