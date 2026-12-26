/* Beijing Jake accounts
   Optional sign-in by email (a code or a link, never a password) and Word Driller progress that
   syncs across devices. Nothing here talks to the internet until someone chooses to sign in, and
   progress codes don't depend on any of it, so the driller works the same for everyone else.

   Accounts live in Supabase (project beijingjake, London). The key below is the publishable key.
   It is meant to sit in public pages: row level security lets each learner reach only their own rows.
   Each module is saved as its own row, so only what changed is sent, and no save gets too big. */
(function () {
  "use strict";

  const SUPABASE_URL = "https://cimcloobozftzyxacfjh.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Z-okOMjXzz-z2bQHGK3Vow_6kBcWKXn";
  const AUTH_KEY = "sb-cimcloobozftzyxacfjh-auth-token";        // the sign-in, kept on this device
  const PROG_KEY = "bj-tester-progress", CLEARED_KEY = "bj-tester-cleared";   // the driller's own saves
  const META_KEY = "bj-sync-meta", PENDING_KEY = "bj-signin-pending";
  const LIB_URL = new URL("supabase.js", (document.currentScript && document.currentScript.src) || location.href).href;

  /* ---------- small helpers ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  const readJSON = (k, d) => { try { const v = JSON.parse(store.get(k)); return v == null ? d : v; } catch (e) { return d; } };
  const clone = (v) => v == null ? v : JSON.parse(JSON.stringify(v));
  const ids = (...objs) => [...new Set(objs.flatMap(o => Object.keys(o || {})))];
  const count = (a) => Array.isArray(a) ? a.length : (isObj(a) ? Object.keys(a).length : 0);
  /* the same data always gives the same text, whatever order its keys were saved in */
  function canon(v) {
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (isObj(v)) return "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
    return v === undefined ? "null" : JSON.stringify(v);
  }
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36) + ":" + str.length; }

  /* ---------- what gets synced: per module, the test in progress (p) and the words cleared (c) ---------- */
  const words = (c) => Array.isArray(c) ? [...new Set(c.filter(k => typeof k === "string"))].sort() : [];
  /* A fresh test with no best result is the same as nothing at all, so opening a module isn't a change.
     What you typed stays on this device, as with progress codes: right or wrong is enough to sync. */
  function session(p) {
    const saved = isObj(p) && Array.isArray(p.saves) && p.saves.length > 0;   /* Saves: takes kept to come back to (progress codes, so small) */
    const logged = isObj(p) && Array.isArray(p.log) && p.log.some(a => a && Array.isArray(a.rounds) && a.rounds.length);   /* past attempts, a typed Scribe sheet included: history the dashboard needs on every device */
    if (!isObj(p) || (p.stage === "fresh" && !p.best && !saved && !logged)) return null;
    if (!isObj(p.results)) return p;
    const results = {};
    Object.keys(p.results).forEach(k => {
      const r = p.results[k];
      if (isObj(r)) { const { typed, ...rest } = r; results[k] = rest; } else results[k] = r;
    });
    return Object.assign({}, p, { results });
  }
  const modHash = (p, c) => fnv(canon({ p: session(p), c: words(c) }));
  /* how far the history has got: attempts, rounds in all, and when the newest one began */
  const logMark = (log) => { let rounds = 0, newest = 0; if (!Array.isArray(log) || !log.length) return ""; log.forEach(a => { rounds += count(a && a.rounds); newest = Math.max(newest, (a && a.start) || 0); }); return log.length + "." + rounds + "." + newest; };
  /* a cheap sketch of a module, to skip the full check for modules that clearly haven't changed */
  function sketch(p, c) {
    const s = isObj(p) ? p : null;
    return (s ? [s.stage, s.kind, s.round, s.takes, s.pos, s.broken ? 1 : 0, count(s.results), count(s.pool), count(s.set),
      s.best && s.best.takes, s.best && s.best.date, s.last && s.last.date, s.first && s.first.date, count(s.rounds), s.scope,
      count(s.saves), Array.isArray(s.saves) && s.saves[0] && s.saves[0].at, logMark(s.log)].join("|") : "") + "#" + count(c);
  }

  /* The synced entry for one module: { t, r, p, c }
     t = when it last changed (ms), r = when it was last reset, so a reset on one device reaches the
     others instead of being undone by their older copies. */
  function entry(t, r, p, c) {
    const m = { t: +t || 0 };
    if (+r) m.r = +r;
    if (p) m.p = p;
    if (c && c.length) m.c = c;
    return m;
  }
  const hasData = (m) => !!m && !!(m.p || (m.c && m.c.length) || m.r);
  const entryHash = (m) => fnv(canon(m));
  function cleanEntry(m) {
    if (!isObj(m)) return null;
    const e = entry(m.t, m.r, session(m.p), words(m.c));
    return hasData(e) ? e : null;
  }

  function freshMeta() { return { v: 1, user: null, t: {}, r: {}, h: {}, f: {}, rv: {}, rh: {}, dirty: {}, u: {}, since: null, stamp: 0, full: 0, pulled: 0 }; }
  function loadMeta() {
    const m = readJSON(META_KEY, null), fresh = freshMeta();
    if (!isObj(m) || m.v !== 1) return fresh;
    Object.keys(fresh).forEach(k => { if (isObj(fresh[k]) && !isObj(m[k])) m[k] = {}; });
    return Object.assign(fresh, m);
  }
  let meta = loadMeta();
  const saveMeta = () => store.set(META_KEY, JSON.stringify(meta));
  const anyDirty = () => Object.keys(meta.dirty).length > 0;
  /* The memory is the biggest thing to send and it changes with every answer, so in the middle of a round it goes once a minute, and as soon as you stop */
  let memSent = 0; const due = () => Object.keys(meta.dirty).filter(id => id !== "mem" || !busyId() || Date.now() - memSent > 60000);

  function readLocal() {
    const d = window.BJ_DRILL;
    if (d && typeof d.read === "function") {
      const x = d.read() || {};
      return { progress: isObj(x.progress) ? x.progress : {}, cleared: isObj(x.cleared) ? x.cleared : {} };
    }
    const p = readJSON(PROG_KEY, {}), c = readJSON(CLEARED_KEY, {});
    return { progress: isObj(p) ? p : {}, cleared: isObj(c) ? c : {} };
  }
  const localEntry = (L, id) => { const e = entry(meta.t[id], meta.r[id], session(L.progress[id]), words(L.cleared[id])); return hasData(e) ? e : null; };
  function localEntries(L) {
    const out = {};
    ids(L.progress, L.cleared, meta.r).forEach(id => { const e = localEntry(L, id); if (e) out[id] = e; });
    return out;
  }

  /* Merge one module from the account (A) and this device (D).
     Words cleared on either side are kept. The test in progress comes from whichever side changed
     it last (opening a test without answering doesn't count as a change), the best result is the better of the two, and anything older than a reset is dropped. */
  /* The practice log: answers, right answers and seconds for each day, kept separately for each device.
     Merging keeps every device's count, so practising on a phone and a laptop on the same day adds up. */
  const isDays = (x) => !!(x && x.p && x.p.stage === "days");
  function mergeDays(A, D) {
    const a = isDays(A) && isObj(A.p.d) ? A.p.d : {}, b = isDays(D) && isObj(D.p.d) ? D.p.d : {}, d = {};
    let pos = 0;
    ids(a, b).sort().slice(-800).forEach(day => {
      const x = isObj(a[day]) ? a[day] : {}, y = isObj(b[day]) ? b[day] : {}, o = d[day] = {};
      ids(x, y).forEach(k => { const p = x[k] || [], q = y[k] || []; o[k] = [0, 1, 2].map(i => Math.max(+p[i] || 0, +q[i] || 0)); pos += o[k][0]; });
    });
    return entry(Math.max((A && A.t) || 0, (D && D.t) || 0), 0, { v: 1, stage: "days", pos, d }, []);
  }
  /* What you remember, word by word: the newest answer to each word wins. An answer is [box, when, times seen, times missed].
     x is the words taken off the list of ones that trip you up. There too, the latest change wins */
  const isKind = (x, k) => !!(x && x.p && x.p.stage === k);
  function mergeMem(A, D) {
    const a = isKind(A, "mem") && isObj(A.p.w) ? A.p.w : {}, b = isKind(D, "mem") && isObj(D.p.w) ? D.p.w : {}, w = {}; let pos = 0;
    ids(a, b).forEach(k => {
      const x = Array.isArray(a[k]) ? a[k] : null, y = Array.isArray(b[k]) ? b[k] : null; if (!x || !y) { w[k] = (x || y).slice(0, 4); pos += +w[k][2] || 0; return; }
      const n = (+x[1] || 0) !== (+y[1] || 0) ? ((+x[1] || 0) > (+y[1] || 0) ? x : y) : (+x[2] || 0) !== (+y[2] || 0) ? ((+x[2] || 0) > (+y[2] || 0) ? x : y) : (+x[0] || 0) <= (+y[0] || 0) ? x : y;
      w[k] = [+n[0] || 0, +n[1] || 0, Math.max(+x[2] || 0, +y[2] || 0), Math.max(+x[3] || 0, +y[3] || 0)]; pos += w[k][2];
    });
    const xa = isKind(A, "mem") && isObj(A.p.x) ? A.p.x : {}, xb = isKind(D, "mem") && isObj(D.p.x) ? D.p.x : {}, x = {}; ids(xa, xb).forEach(k => { const p = Array.isArray(xa[k]) ? xa[k] : null, q = Array.isArray(xb[k]) ? xb[k] : null; if (p || q) x[k] = !q || p && (+p[0] || 0) >= (+q[0] || 0) ? p : q; }); pos += Object.keys(x).length;
    return entry(Math.max((A && A.t) || 0, (D && D.t) || 0), 0, Object.assign({ v: 1, stage: "mem", pos, w }, Object.keys(x).length ? { x } : {}), []);
  }
  /* The games: the best of both, level by level, day by day and seal by seal */
  function mergeGame(A, D) {
    const a = isKind(A, "game") ? A.p : {}, b = isKind(D, "game") ? D.p : {}, out = { v: 1, stage: "game", pos: 0, best: Math.max(+a.best || 0, +b.best || 0), l: {}, d: {}, s: {}, h: {} };
    const top = (x, y) => { x = Array.isArray(x) ? x : []; y = Array.isArray(y) ? y : []; return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(+x[i] || 0, +y[i] || 0)); };
    ids(a.l, b.l).forEach(k => { out.l[k] = top((a.l || {})[k], (b.l || {})[k]); });
    ids(a.d, b.d).sort().slice(-400).forEach(k => { out.d[k] = top((a.d || {})[k], (b.d || {})[k]); });
    ids(a.s, b.s).forEach(k => { const x = +(a.s || {})[k] || 0, y = +(b.s || {})[k] || 0; out.s[k] = x && y ? Math.min(x, y) : x || y; });
    const many = (r) => Array.isArray(r) && Array.isArray(r[5]) ? r[5].length : 0; ids(a.h, b.h).forEach(k => { const x = (a.h || {})[k], y = (b.h || {})[k]; const r = many(x) >= many(y) ? x : y; if (Array.isArray(r)) out.h[k] = r; });   /* races with friends: whichever copy knows about more of them */
    const sum = (o) => Object.values(o).reduce((n, x) => n + x.reduce((p, q) => p + q, 0), 0); out.pos = out.best + sum(out.l) + sum(out.d) + count(out.s) + Object.values(out.h).reduce((n, r) => n + 1 + many(r), 0);   /* the same sum the game uses, so any improvement counts as a change */
    return entry(Math.max((A && A.t) || 0, (D && D.t) || 0), 0, out, []);
  }
  /* Saved for later (saved.js): each question's in or out, and the latest change to it wins. If they're level, it's this device's.
     One that was taken out half a year ago has been forgotten everywhere by now, so there's no need to keep saying so */
  function mergeLater(A, D) {
    const a = isKind(A, "later") && isObj(A.p.k) ? A.p.k : {}, b = isKind(D, "later") && isObj(D.p.k) ? D.p.k : {}, k = {}; let pos = 0, last = 0;
    ids(a, b).forEach(id => { const x = Array.isArray(a[id]) ? a[id] : null, y = Array.isArray(b[id]) ? b[id] : null; if (x || y) { k[id] = !x || (y && (+y[0] || 0) >= (+x[0] || 0)) ? y : x; last = Math.max(last, +k[id][0] || 0); } });
    Object.keys(k).forEach(id => { if (k[id][1] !== 1 && (+k[id][0] || 0) < last - 180 * 86400) delete k[id]; else pos += +k[id][0] || 0; });
    return entry(Math.max((A && A.t) || 0, (D && D.t) || 0), 0, { v: 1, stage: "later", pos, k }, []);
  }
  /* The history of attempts: finished tests from the side that isn't kept are history too, so they're added in.
     A test that's still open stays last, because the driller carries on from the last one. Same limit as the driller: 25 */
  function mergeLogs(p, q) {
    const a = isObj(p) && Array.isArray(p.log) ? p.log.slice() : [], b = isObj(q) && Array.isArray(q.log) ? q.log : [], have = new Set(a.map(x => x && x.start));
    const add = b.filter(x => x && x.start && !have.has(x.start) && Array.isArray(x.rounds) && x.rounds.length)
      .map(x => { const y = clone(x); if (!y.end) y.end = (y.rounds[y.rounds.length - 1] || {}).date || y.start; return y; });
    if (!add.length) return;
    const open = a.length && a[a.length - 1] && !a[a.length - 1].end ? a.pop() : null;
    p.log = a.concat(add).sort((x, y) => (x.start || 0) - (y.start || 0)).slice(open ? -24 : -25);
    if (open) p.log.push(open);
  }
  function mergeModule(A, D, keepDevice) {
    if (!A && !D) return null;
    if (isDays(A) || isDays(D)) return mergeDays(A, D);
    if (isKind(A, "mem") || isKind(D, "mem")) return mergeMem(A, D);
    if (isKind(A, "game") || isKind(D, "game")) return mergeGame(A, D);
    if (isKind(A, "later") || isKind(D, "later")) return mergeLater(A, D);
    const reset = Math.max((A && A.r) || 0, (D && D.r) || 0);
    const live = (x) => (x && (x.t || 0) >= reset) ? x : null;
    const a = live(A), d = live(D);
    const newer = !a ? d : !d ? a : ((d.t || 0) > (a.t || 0) ? d : a);   // a tie goes to the account
    const from = newer;   // even mid-test: if another device got further more recently, this one catches up
    let p = from && from.p ? clone(from.p) : null;
    const other = newer === a ? d : a;
    if (p && other && other.p) mergeLogs(p, other.p);
    const bests = [a, d].map(x => x && x.p && x.p.best).filter(b => b && b.takes > 0);
    if (bests.length) {
      const best = bests.reduce((x, y) => (y.takes < x.takes ? y : x));
      if (!p) p = { v: 1, stage: "fresh", takes: 0, round: 0 };
      if (!p.best || best.takes < p.best.takes) p.best = clone(best);
    }
    const c = words([].concat((a && a.c) || [], (d && d.c) || []));
    const out = entry(Math.max((A && A.t) || 0, (D && D.t) || 0), reset, p, c);
    return hasData(out) ? out : null;
  }
  const busyId = () => { try { const d = window.BJ_DRILL; return d && typeof d.busy === "function" ? d.busy() : null; } catch (e) { return null; } };
  const currentId = () => { try { const d = window.BJ_DRILL; return d && typeof d.current === "function" ? d.current() : null; } catch (e) { return null; } };

  /* ---------- watching the driller's saves ---------- */
  let started = false, muted = 0;
  /* The driller calls this after every save. Changes before start() are its own start-up tidying,
     so they don't count as new activity that could outrank newer progress from another device. */
  function touch() {
    if (muted) return;
    const L = readLocal(), now = Date.now(), cur = currentId();
    let changed = false;
    ids(L.progress, L.cleared, meta.h).forEach(id => {
      const f = sketch(L.progress[id], L.cleared[id]);
      if (id !== cur && meta.f[id] === f && id in meta.h) return;   // clearly unchanged
      meta.f[id] = f;
      const h = modHash(L.progress[id], L.cleared[id]);
      if (meta.h[id] === h) return;
      meta.h[id] = h;
      if (started) { meta.t[id] = now; meta.dirty[id] = 1; changed = true; }
      else if (!(id in meta.t)) meta.t[id] = 0;
    });
    saveMeta();
    if (changed && user) schedulePush();
  }
  function reset(id) { const now = Date.now(); meta.r[id] = now; meta.t[id] = now; meta.dirty[id] = 1; saveMeta(); }

  /* Put merged modules onto this device. Only the modules named in `merged` are touched. */
  function applyMerged(merged) {
    const names = Object.keys(merged);
    if (!names.length) return;
    const L = readLocal(), nextP = Object.assign({}, L.progress), nextC = Object.assign({}, L.cleared);
    let changed = false;
    names.forEach(id => {
      const m = merged[id];
      if (m) { meta.t[id] = m.t || 0; if (m.r) meta.r[id] = m.r; }
      const p = m && m.p ? m.p : null, c = m && m.c ? m.c : [];
      if (modHash(L.progress[id], L.cleared[id]) === modHash(p, c)) return;   // nothing new for this module
      changed = true;
      const mine = isObj(L.progress[id]) && modHash(L.progress[id], null) === modHash(p, null);
      if (p) nextP[id] = mine ? L.progress[id] : clone(p); else delete nextP[id];   // same test as here: keep this device's copy
      if (c.length) nextC[id] = c.slice(); else delete nextC[id];
    });
    if (changed) writeLocal(nextP, nextC);
    rehash();
  }
  function writeLocal(p, c) {
    muted++;
    try {
      const d = window.BJ_DRILL;
      if (d && typeof d.apply === "function") d.apply(p, c);
      else { store.set(PROG_KEY, JSON.stringify(p)); store.set(CLEARED_KEY, JSON.stringify(c)); }
    } finally { muted--; }
  }
  function rehash() {
    const L = readLocal();
    meta.h = {}; meta.f = {};
    ids(L.progress, L.cleared).forEach(id => { meta.h[id] = modHash(L.progress[id], L.cleared[id]); meta.f[id] = sketch(L.progress[id], L.cleared[id]); });
    saveMeta();
  }
  /* Signing out or switching accounts: take synced progress off this device. Settings stay. */
  function clearLocal() {
    writeLocal({}, {});
    meta = freshMeta();
    saveMeta();
    ["bj-dev", "bj-tricky", "bj-class", "bj-results-q", "bj-typed", "bj-sheet"].forEach(store.del);   // the class, homework and results kept for a tutor belong to the account too
  }

  /* ---------- status, for the little notes in the driller and on the account page ---------- */
  const listeners = new Set();
  let user = null, status = { state: "out", email: "" }, lastError = "";
  function storedUser() {
    const s = readJSON(AUTH_KEY, null);
    const u = s && (s.user || (s.currentSession && s.currentSession.user));
    return u && u.id ? { id: u.id, email: u.email || "", kind: (u.user_metadata && u.user_metadata.kind) || "", join: (u.user_metadata && u.user_metadata.join) || "" } : null;   /* kind: "tutor" if they signed up to teach */
  }
  const hasSession = () => !!store.get(AUTH_KEY);
  function setStatus(state) {
    const u = user || (hasSession() ? storedUser() : null);
    status = { state, email: u ? u.email : "" };
    listeners.forEach(fn => { try { fn(status); } catch (e) {} });
  }
  function on(fn) { listeners.add(fn); try { fn(status); } catch (e) {} return () => listeners.delete(fn); }

  /* ---------- the Supabase library, loaded only when it's needed ---------- */
  let client = null, libPromise = null;
  function loadClient() {
    if (client) return Promise.resolve(client);
    if (!libPromise) libPromise = new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve();
      const s = document.createElement("script");
      s.src = LIB_URL; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { libPromise = null; reject(Object.assign(new Error("offline"), { offline: true })); };
      document.head.appendChild(s);
    }).then(() => {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: AUTH_KEY }
      });
      client.auth.onAuthStateChange((event, s) => {
        // keep this quick: no other Supabase calls in here
        if (event === "SIGNED_OUT") { if (user) { user = null; setStatus("out"); } }
        else if (s && s.user) user = { id: s.user.id, email: s.user.email || "" };
      });
      return client;
    });
    return libPromise;
  }

  /* ---------- talking to the account ---------- */
  const table = () => client.from("progress");
  const noteSince = (ts) => { if (ts && (!meta.since || Date.parse(ts) > Date.parse(meta.since))) meta.since = ts; };
  /* What changed on the account since we last looked: first just module names and version numbers,
     then the full data only for modules this device hasn't seen yet. Asking only for rows newer than the last look is
     quicker, but it only works if the database stamps every save with the time (meta.stamp, checked whenever we save) */
  async function pullChanges(full) {
    let q = table().select("module, version, updated_at").eq("user_id", user.id);
    if (!full && meta.since && meta.stamp) q = q.gt("updated_at", new Date(Date.parse(meta.since) - 5000).toISOString());
    const { data: heads, error } = await q;
    if (error) throw error;
    const need = (heads || []).filter(h => meta.rv[h.module] !== h.version).map(h => h.module);
    let rows = [];
    if (need.length) {
      const { data, error: e2 } = await table().select("module, data, version, updated_at").eq("user_id", user.id).in("module", need);
      if (e2) throw e2;
      rows = data || [];
    }
    (heads || []).forEach(h => { noteSince(h.updated_at); meta.u[h.module] = h.updated_at; });
    if (full) meta.full = Date.now();
    return rows;
  }
  /* Merge modules fetched from the account into this device, and mark any that the account still lacks */
  function absorb(rows) {
    if (!rows.length) return;
    const L = readLocal(), busy = busyId(), merged = {};
    rows.forEach(r => {
      const A = cleanEntry(r.data);
      meta.rv[r.module] = r.version;
      meta.rh[r.module] = A ? entryHash(A) : "";
      const m = mergeModule(A, localEntry(L, r.module), r.module === busy);
      merged[r.module] = m;
      if ((m ? entryHash(m) : "") !== meta.rh[r.module]) meta.dirty[r.module] = 1; else delete meta.dirty[r.module];
    });
    applyMerged(merged);
  }

  let syncing = false, syncAgain = false, pushing = false, pushAgain = false, pushTimer = null, firstPending = 0, retryTimer = null, retryDelay = 0;

  /* Fetch what changed on the account, merge it in, then save anything the account doesn't have yet. */
  async function sync(forceFull) {
    if (!user) return false;
    if (syncing || pushing) { syncAgain = true; return false; }
    syncing = true; setStatus("saving");
    try {
      await loadClient();
      const full = forceFull === true || !meta.since || Date.now() - (meta.full || 0) > 86400000;   // a full look once a day
      absorb(await pullChanges(full));
      if (full) {   // anything here that the account has never had
        Object.keys(localEntries(readLocal())).forEach(id => { if (meta.rv[id] == null) meta.dirty[id] = 1; });
      }
      meta.pulled = Date.now();
      saveMeta();
      syncing = false;
      if (anyDirty()) return await push();
      ok();
      return true;
    } catch (e) { fail(e); return false; }
    finally {
      syncing = false;
      if (syncAgain) { syncAgain = false; setTimeout(sync, 0); }
    }
  }

  /* Save changed modules to the account. If another device saved one first, merge theirs in and try again. */
  async function push() {
    if (!user) return false;
    if (pushing || syncing) { pushAgain = true; return false; }
    pushing = true;
    clearTimeout(pushTimer); pushTimer = null;
    setStatus("saving");
    try {
      await loadClient();
      for (const id of due()) { await pushModule(id); if (id === "mem") memSent = Date.now(); }
      saveMeta();
      if (due().length) { pushAgain = true; setStatus("saving"); } else ok();
      return !due().length;
    } catch (e) { saveMeta(); fail(e); return false; }
    finally {
      pushing = false;
      if (syncAgain) { syncAgain = false; setTimeout(sync, 0); }
      else if (pushAgain) { pushAgain = false; schedulePush(); }
    }
  }
  async function pushModule(id) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const e = localEntry(readLocal(), id);
      const h = e ? entryHash(e) : "";
      if (!e || h === meta.rh[id]) { delete meta.dirty[id]; return; }   // nothing the account doesn't already have
      const v = meta.rv[id];
      let back = null, error = null;
      if (v == null) {
        ({ data: back, error } = await table().insert({ user_id: user.id, module: id, data: e }).select("version, updated_at"));
        if (error && error.code !== "23505") return skipOrThrow(id, error);   // 23505: the account already has this module
      } else {
        ({ data: back, error } = await table().update({ data: e, version: v + 1 }).eq("user_id", user.id).eq("module", id).eq("version", v).select("version, updated_at"));
        if (error) return skipOrThrow(id, error);
      }
      if (!error && back && back.length) {
        meta.rv[id] = back[0].version; meta.rh[id] = h; const at = back[0].updated_at;
        if (at) { if (v != null && meta.u[id]) meta.stamp = Date.parse(at) > Date.parse(meta.u[id]) ? 1 : 0; meta.u[id] = at; }
        const now = localEntry(readLocal(), id);
        if (now && entryHash(now) === h) delete meta.dirty[id];   // still the same as what we sent
        return;
      }
      // another device saved this module first: fetch it, merge, try again
      const { data, error: e2 } = await table().select("module, data, version, updated_at").eq("user_id", user.id).eq("module", id);
      if (e2) throw e2;
      if (data && data.length) absorb(data); else { delete meta.rv[id]; delete meta.rh[id]; meta.dirty[id] = 1; }
    }
    throw new Error("conflict");
  }
  /* A module the database won't take (far too big, say) stays on this device rather than blocking the rest */
  function skipOrThrow(id, error) {
    if (error && (error.code === "23514" || error.code === "P0001")) { delete meta.dirty[id]; return; }
    throw error;
  }

  /* Save a moment after the last change. In the middle of a test, save every few seconds,
     and straight away when you leave the test or switch away from the page. */
  function schedulePush() {
    if (!user) return;
    const now = Date.now(), testing = !!busyId();
    if (!pushTimer) firstPending = now;
    clearTimeout(pushTimer);
    const wait = testing ? 1600 : 900, most = testing ? 6000 : 4000;   // a second or so after you stop, and at least every six seconds
    pushTimer = setTimeout(() => { pushTimer = null; push(); }, now - firstPending >= most ? 0 : wait);
    setStatus("saving");
  }

  function isOffline(e) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    const msg = String((e && (e.message || e.name)) || "");
    return !!(e && (e.offline || e.name === "AuthRetryableFetchError" || e.status === 0)) || /fetch|network|load failed|offline/i.test(msg);
  }
  function ok() {
    clearTimeout(retryTimer); retryTimer = null; retryDelay = 0;
    setStatus("saved");
  }
  function fail(e) {
    try { console.warn("Beijing Jake sync:", (e && e.code) || "", (e && e.message) || e); } catch (x) {}
    lastError = String((e && e.code) || "") + " " + String((e && e.message) || "");
    setStatus(isOffline(e) ? "offline" : /42501|PGRST301|permission denied|row-level security/i.test(lastError) ? "denied" : "error");
    if (retryTimer || !user) return;
    retryDelay = Math.min(retryDelay ? retryDelay * 2 : 30000, 300000);   // 30s, 1m, 2m, then every 5m
    retryTimer = setTimeout(() => { retryTimer = null; sync(); }, retryDelay);
  }

  /* ---------- starting up ---------- */
  async function init() {
    if (!hasSession()) { user = null; setStatus("out"); return null; }
    const known = storedUser();
    if (known) user = known;                 // so the notes can say who's signed in, even offline
    setStatus("checking");
    try {
      await loadClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      const s = data && data.session;
      if (!s || !s.user) { user = null; setStatus("out"); return null; }
      user = { id: s.user.id, email: s.user.email || "" };
      if (meta.user && meta.user !== user.id) clearLocal();   // this device's progress belongs to another account
      if (meta.user !== user.id) { meta.user = user.id; meta.since = null; meta.rv = {}; meta.rh = {}; saveMeta(); }
      await sync();
      return user;
    } catch (e) {
      if (!hasSession()) { user = null; setStatus("out"); return null; }   // the sign-in had ended
      fail(e);
      return user;
    }
  }

  function start(quiet) {   /* quiet: the page has already asked the account, so just keep an eye on it */
    if (started) return;
    started = true;
    /* Check the account when you come back to this tab or window, or open a module a while after the last check */
    const freshen = (age) => { if (user && client && (anyDirty() || Date.now() - (meta.pulled || 0) > age)) sync(); };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (user && client && anyDirty()) push(); return; }
      freshen(3000);
    });
    window.addEventListener("focus", () => freshen(3000));
    window.addEventListener("hashchange", () => freshen(15000));
    /* Both devices open at once: look for news every 12 seconds while this one's on screen and being used */
    let used = Date.now(); ["pointerdown", "keydown", "scroll"].forEach(t => window.addEventListener(t, () => { used = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => { if (!document.hidden && Date.now() - used < 180000) freshen(11000); }, 12000);
    window.addEventListener("online", () => { if (user && client) sync(); });
    window.addEventListener("pagehide", () => { if (user && client && anyDirty()) push(); });
    /* Leaving a test: save within a few seconds rather than waiting for the in-test timer */
    const scr = document.getElementById("scr-drill");
    if (scr && "MutationObserver" in window) new MutationObserver(() => {
      if (scr.hidden && user && client && anyDirty()) { clearTimeout(pushTimer); pushTimer = setTimeout(() => { pushTimer = null; push(); }, 700); }
    }).observe(scr, { attributes: true, attributeFilter: ["hidden"] });
    mountDrillNotes();
    if (quiet) return; if (hasSession()) init(); else setStatus("out");
  }

  /* ---------- signing in, out and deleting (used by the account page) ---------- */
  /* The address waiting to be confirmed, so "check your email" survives a page reload */
  function pendingEmail() {
    const p = readJSON(PENDING_KEY, null);
    return p && p.email && Date.now() - (p.at || 0) < 3600000 ? p.email : "";
  }
  const userOf = (data) => data && (data.user || (data.session && data.session.user));

  /* ---------- the human check (Cloudflare Turnstile) ----------
     Most people never see it. If Cloudflare isn't sure, a small box asks for a tick.
     If the check can't load at all, we carry on without it and the account server decides. */
  const TURNSTILE_KEY = "0x4AAAAAAGZ2XQH3DX7V71JW";
  let tsLoad = null, tsBox = null, tsId = null, tsFail = null;   // tsFail: why the last human check gave no token
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (!tsLoad) tsLoad = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
      s.onload = () => resolve(); s.onerror = () => { tsLoad = null; reject(new Error("turnstile")); };
      document.head.appendChild(s);
      setTimeout(() => reject(new Error("turnstile")), 8000);
    });
    return tsLoad;
  }
  let tsDone = null;   // the widget's callbacks are fixed when it's drawn, so they report to whichever request is waiting now
  async function humanToken() {
    tsFail = null;
    try { await loadTurnstile(); } catch (e) { tsFail = { blocked: true }; return null; }
    return new Promise((resolve) => {
      let settled = false;
      const done = (t) => { if (settled) return; settled = true; if (tsDone === done) tsDone = null; if (tsBox) tsBox.classList.remove("on"); resolve(t || null); };
      if (tsDone) tsDone(null);
      tsDone = done;
      try {
        if (!tsBox) {
          tsBox = document.createElement("div"); tsBox.className = "bj-captcha";
          tsBox.innerHTML = '<p>A quick check that you\'re human</p><div class="bj-captcha-w"></div>';
          document.body.appendChild(tsBox);
        }
        if (tsId === null) tsId = window.turnstile.render(tsBox.querySelector(".bj-captcha-w"), {
          sitekey: TURNSTILE_KEY, execution: "execute", appearance: "interaction-only",
          callback: (t) => { if (tsDone) tsDone(t); },
          "error-callback": (code) => { tsFail = { code: String(code || "") }; if (tsDone) tsDone(null); return true; },
          "timeout-callback": () => { tsFail = { timeout: true }; if (tsDone) tsDone(null); },
          "before-interactive-callback": () => tsBox.classList.add("on"),
          "after-interactive-callback": () => tsBox.classList.remove("on")
        });
        else window.turnstile.reset(tsId);
        window.turnstile.execute(tsId);
      } catch (e) { done(null); }
      setTimeout(() => { if (!settled) tsFail = { timeout: true }; done(null); }, 90000);
    });
  }
  /* Why the human check failed, in plain words (shown when the account server then refuses the sign-in) */
  function humanFailText() {
    const f = tsFail, host = location.hostname;
    if (f && f.blocked) return "The quick human check couldn't load. An ad blocker, a VPN or a weak connection may be stopping it. Try another network, or switch the blocker off for this site";
    if (f && /^110(100|110|200|420)/.test(f.code || "")) return "The human check isn't switched on for this web address (" + host + ") yet. Please tell Beijing Jake (error " + f.code + ")";
    if (f && f.code) return "The quick human check failed (error " + f.code + "). Reload the page and try again, or try another browser";
    if (f && f.timeout) return "The quick human check timed out. Check your connection, then try again";
    return "The quick human check didn't go through. Reload the page and try again. If it keeps happening on your phone's home-screen app, open the site in Safari or Chrome";
  }
  const withHuman = async (opts) => { const t = await humanToken(); return t ? Object.assign({}, opts, { captchaToken: t }) : opts; };
  /* New account: Supabase sends the welcome email, which has the button to confirm the address */
  /* Tell Jake about each new sign-up: one email to nihao@beijingjake.uk through Web3Forms, the contact form's service.
     Fire and forget: if it fails, the sign-up still works */
  const NOTIFY_KEY = "d6d3d8b0-dfff-477b-abdd-59b58eaf6c07";
  /* true if it got there */
  async function tellJake(subject, about) {   /* also used when somebody reports a quiz (quiz.js) or spots a mistake (oops.js) */
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, keepalive: true,
        body: JSON.stringify(Object.assign({ access_key: NOTIFY_KEY, subject, from_name: "Beijing Jake website" }, about, { "When": new Date().toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "full", timeStyle: "short" }) + " (London)" }))
      }); return r.ok;
    } catch (e) { return false; }
  }
  const notifyNewSignup = (email, kind) => tellJake("New Beijing Jake sign-up", { "New user": email, "Type": kind === "tutor" ? "Tutor" : "Learner", "Page": location.pathname });
  async function signUp(email, password, kind) {
    await loadClient();
    /* came from a tutor's invitation? Keep the class code with the account: the email's button often opens in a different browser */
    const join = String(readJSON("bj-join", "") || "").replace(/[^0-9A-Z]/g, "").slice(0, 6), about = Object.assign({}, kind === "tutor" ? { kind: "tutor" } : {}, join && kind !== "tutor" ? { join } : {});
    const { data, error } = await client.auth.signUp({ email, password, options: await withHuman(Object.keys(about).length ? { data: about } : {}) });
    if (error) throw error;
    store.set(PENDING_KEY, JSON.stringify({ email, at: Date.now() }));
    const u = userOf(data);
    if (u && !(Array.isArray(u.identities) && u.identities.length === 0)) notifyNewSignup(email, kind);   // empty identities = the address already had an account
    // Supabase answers the same way when the address already has an account, so nobody can test which emails are signed up
    return { session: !!(data && data.session), user: userOf(data) };
  }
  async function signIn(email, password) {
    await loadClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password, options: await withHuman({}) });
    if (error) throw error;
    store.del(PENDING_KEY);
    return userOf(data);
  }
  async function resendWelcome(email) {
    await loadClient();
    const { error } = await client.auth.resend({ type: "signup", email, options: await withHuman({}) });
    if (error) throw error;
    store.set(PENDING_KEY, JSON.stringify({ email, at: Date.now() }));
  }
  async function sendReset(email) {
    await loadClient();
    const { error } = await client.auth.resetPasswordForEmail(email, await withHuman({}));
    if (error) throw error;
  }
  /* The button in the welcome email (type "email") or the reset email (type "recovery") */
  async function verifyLink(tokenHash, type) {
    await loadClient();
    const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: type === "recovery" ? "recovery" : "email" });
    if (error) throw error;
    store.del(PENDING_KEY);
    return userOf(data);
  }
  async function setPassword(password) {
    await loadClient();
    const { error } = await client.auth.updateUser({ password });
    if (error) throw error;
  }
  /* After signing in or confirming. askAdd() is asked only when this device has progress from before signing in. */
  async function afterSignIn(u, askAdd) {
    user = { id: u.id, email: u.email || "" };
    if (meta.user && meta.user !== user.id) clearLocal();
    else if (meta.user !== user.id && Object.values(localEntries(readLocal())).some(m => m.p || (m.c && m.c.length)) && askAdd) {
      if (!(await askAdd())) clearLocal();
    }
    if (meta.user !== user.id) { meta.user = user.id; meta.since = null; meta.rv = {}; meta.rh = {}; }
    saveMeta();
    return sync(true);
  }
  async function signOut() {
    if (user && anyDirty()) {
      const saved = await push();
      if (!saved) throw Object.assign(new Error("unsaved"), { unsaved: true });
    }
    try { if (window.BJClass) await Promise.race([window.BJClass.flush(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    try { await loadClient(); await client.auth.signOut({ scope: "local" }); } catch (e) {}
    store.del(AUTH_KEY);
    user = null;
    clearLocal();
    setStatus("out");
  }
  async function deleteAccount() {
    await loadClient();
    const { error } = await client.rpc("delete_my_account");
    if (error) throw error;
    try { await client.auth.signOut({ scope: "local" }); } catch (e) {}
    store.del(AUTH_KEY);
    user = null;
    clearLocal();
    setStatus("out");
  }
  /* ---------- your own word lists: one row per account in word_lists (made with the SQL in the Tech helpdesk brief) ---------- */
  const noTable = (e) => /PGRST205|42P01/.test(String(e && e.code)) || /does not exist|could not find the table/i.test(String(e && e.message));
  async function uidNow() {
    if (!hasSession()) return null;
    await loadClient();
    if (user) return user.id;
    const { data } = await client.auth.getSession();
    return data && data.session && data.session.user ? data.session.user.id : null;
  }
  async function pullLists() {   /* null: not signed in, or the account can't hold lists yet */
    const id = await uidNow(); if (!id) return null;
    const { data, error } = await client.from("word_lists").select("lists").eq("user_id", id).maybeSingle();
    if (error) { if (noTable(error)) return null; throw error; }
    return { uid: id, lists: data && Array.isArray(data.lists) ? data.lists : [] };
  }
  async function pushLists(lists) {
    const id = await uidNow(); if (!id) return false;
    const { error } = await client.from("word_lists").upsert({ user_id: id, lists, updated_at: new Date().toISOString() });
    if (error) { if (noTable(error)) return false; throw error; }
    return true;
  }
  async function exportData() {
    await loadClient();
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    const { data: rows, error: e2 } = await table().select("module, data, updated_at").eq("user_id", user.id);
    if (e2) throw e2;
    const modules = {};
    (rows || []).forEach(r => { modules[r.module] = { saved: r.updated_at, progress: r.data }; });
    let lists = [];
    try { const r = await client.from("word_lists").select("lists, updated_at").eq("user_id", user.id).maybeSingle(); if (r.data && Array.isArray(r.data.lists)) lists = r.data.lists.filter(l => l && !l.deleted); } catch (e) {}
    let classes = [], results = [], teaching = null;   /* empty if you've never joined a tutor or taught */
    try { const r = await client.rpc("my_classes"); if (Array.isArray(r.data)) classes = r.data; } catch (e) {}
    try { const r = await client.from("results").select("title, dir, total, first_right, rounds, done, own_marked, wrong, secs, started_at, finished_at").eq("user_id", user.id); if (Array.isArray(r.data)) results = r.data; } catch (e) {}
    try {
      const r = await client.from("tutors").select("name, kind, emails, created_at").eq("user_id", user.id).maybeSingle();
      if (r.data) { const c = await client.from("classes").select("name, code, created_at"); teaching = Object.assign({}, r.data, { classes: c.data || [] }); }
    } catch (e) {}
    return {
      exported: new Date().toISOString(),
      account: { email: data.user.email, created: data.user.created_at, last_sign_in: data.user.last_sign_in_at },
      word_driller_progress: modules,
      your_word_lists: lists,
      classes_you_joined: classes,
      results_your_tutor_can_see: results,
      your_tutor_account: teaching
    };
  }

  /* Plain words for what went wrong */
  function describeError(e) {
    const code = String((e && e.code) || ""), msg = String((e && e.message) || ""), st = e && e.status;
    const wait = msg.match(/after (\d+) seconds?/i);
    if (wait) return "Please wait " + wait[1] + " seconds, then ask for another email";
    if (code === "captcha_failed" || /captcha/i.test(msg)) return humanFailText();
    if (code === "invalid_credentials" || /invalid login credentials/i.test(msg)) return "That email and password don't match. Check them, or reset your password";
    if (code === "email_not_confirmed" || /email not confirmed/i.test(msg)) return "Please confirm your email first. Use the button in the welcome email, or send it again";
    if (code === "same_password" || /different from the old/i.test(msg)) return "That's the password you already have. Choose a new one";
    if (code === "weak_password" || /password should|password is too weak|at least \d+ characters/i.test(msg)) return "Please choose a stronger password: at least 8 characters, with letters and numbers";
    if (code === "over_email_send_rate_limit" || st === 429 || /rate limit/i.test(msg)) return "Please wait a minute, then ask again";
    if (code === "otp_expired" || /expired|invalid.*(otp|token)|token.*invalid/i.test(msg)) return "This link has already been used, or a newer one was sent. Only the latest email works";
    if (code === "email_address_invalid" || /email.*invalid|invalid.*email|validate email/i.test(msg)) return "That email address doesn't look right. Check it and try again";
    if (code === "email_address_not_authorized" || /not authori[sz]ed/i.test(msg)) return "Sign-in emails aren't switched on yet. Please try again soon";
    if (code === "signup_disabled" || /signups? not allowed/i.test(msg)) return "New accounts are switched off right now";
    if (e && e.unsaved) return "Couldn't reach your account to save your latest progress. Connect to the internet and try again";
    if (isOffline(e)) return "Couldn't connect. Check your internet and try again";
    return "Something went wrong. Please try again";
  }

  /* ---------- the notes inside the Word Driller ---------- */
  function mountDrillNotes() {
    const box = document.getElementById("acct-box"), fs = document.getElementById("fs-account");
    if (!box && !fs) return;
    const STATUS = {
      checking: ["Checking your account…", ""],
      saving: ["Saving to your account…", ""],
      saved: ["Progress saved to your account", "ok"],
      offline: ["Offline. Your progress is safe on this device and will sync when you're back online", "warn"],
      error: ["Couldn't reach your account just now. Your progress is safe on this device", "warn"],
      denied: ["Your account didn't accept the save, so your other devices won't see it yet. Your progress is safe on this device", "warn"]
    };
    on((s) => {
      const signedIn = s.state !== "out";
      const note = signedIn ? "Logged in as " + (s.email || "you") : "Create a free account or log in to keep your progress on all your devices";
      const [text, cls] = signedIn ? (STATUS[s.state] || ["", ""]) : ["", ""];
      const fill = (scope, noteId, statusId, btnId) => {
        scope.hidden = false;
        scope.querySelector(noteId).textContent = note;
        scope.querySelector(btnId).textContent = signedIn ? "My account" : "Log in / Sign up";
        document.querySelectorAll(".login-pill").forEach(p => p.textContent = signedIn ? "My account" : "Log in / Sign up");
        document.documentElement.classList.toggle("in", signedIn);
        document.querySelectorAll(".signed-in-only").forEach(e => { e.hidden = !signedIn; });
        document.querySelectorAll(".signed-out-only").forEach(e => { e.hidden = signedIn; });
        const st = scope.querySelector(statusId);
        st.textContent = text; st.className = "hint acct-status" + (cls ? " " + cls : "");
      };
      if (box) fill(box, "#acct-note", "#acct-status", "#acct-btn");
      if (fs) fill(fs, "#acct-set-note", "#acct-set-status", "#acct-set-btn");
    });
  }

  /* the Teaching link is there for tutors on every page with the site's menu (class.js keeps who's a tutor) */
  try { const c = JSON.parse(localStorage.getItem("bj-class")), u = hasSession() ? storedUser() : null; if (u && c && c.uid === u.id && c.tutor) document.querySelectorAll(".nav-teach").forEach(a => { a.hidden = false; }); } catch (e) {}

  touch();   // learn what's already saved on this device before the driller starts
  window.BJSync = {
    touch, reset, start, on, init, sync, push, tellJake,
    status: () => status, hasSession, storedUser, db: loadClient, uid: uidNow, pendingEmail, clearPending: () => store.del(PENDING_KEY),
    pullLists, pushLists, signUp, signIn, resendWelcome, sendReset, verifyLink, setPassword, afterSignIn, signOut, deleteAccount, exportData, describeError,
    _test: { mergeModule, mergeDays, mergeMem, mergeGame, mergeLater, localEntries, canon, meta: () => meta, readLocal }
  };
})();
