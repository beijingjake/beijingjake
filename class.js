/* Beijing Jake: tutors, students, homework and results.
   Loaded after account.js. It does nothing at all unless you're logged in, and nothing about your practice is sent
   to a tutor unless you've joined their class with their code. The database itself enforces who can see what
   (setup/1-database.sql), so this file is only the plumbing.

   If the tutor tables aren't in the database yet, state().missing is true and everything here stays out of sight. */
(function () {
  "use strict";
  const KEY = "bj-class", Q_KEY = "bj-results-q", TYPED_KEY = "bj-typed", JOIN_KEY = "bj-join", DONE_KEY = "bj-join-done", CLEAN_KEY = "bj-clean", MAIL_KEY = "bj-no-mail";
  const S = window.BJSync;
  const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const del = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
  const on = () => !!(S && S.hasSession && S.hasSession());
  const EMPTY = { v: 1, uid: null, at: 0, missing: false, tutor: null, classes: [], homework: [] };
  const gone = (e) => /PGRST202|PGRST205|42P01|42883/.test(String(e && e.code)) || /could not find the (table|function)/i.test(String(e && e.message));

  /* ---------- what this device knows about your classes ---------- */
  let st = load();
  const listeners = new Set();
  function load() {
    const c = get(KEY, null), u = on() ? S.storedUser() : null;
    return u && isObj(c) && c.v === 1 && c.uid === u.id ? Object.assign({}, EMPTY, c) : Object.assign({}, EMPTY, { uid: u ? u.id : null });
  }
  function set(next) {
    const before = JSON.stringify([st.tutor, st.classes, st.homework, st.missing, st.uid]);
    st = next;
    if (st.uid) { while (!put(KEY, st) && st.homework.length > 3) st.homework = st.homework.slice(0, Math.floor(st.homework.length / 2)); }
    else del(KEY);
    if (JSON.stringify([st.tutor, st.classes, st.homework, st.missing, st.uid]) !== before) listeners.forEach(fn => { try { fn(st); } catch (e) {} });
  }
  let busy = null;
  /* Fetch your classes and homework. At most once a minute unless forced */
  function refresh(force) {
    if (!on()) { if (st.uid) set(Object.assign({}, EMPTY)); return Promise.resolve(st); }
    if (!force && st.uid && Date.now() - st.at < 60000) return Promise.resolve(st);
    if (busy) return busy;
    busy = (async () => {
      const uid = await S.uid(); if (!uid) return st;
      const db = await S.db();
      const [mine, tutor] = await Promise.all([db.rpc("my_classes"), db.from("tutors").select("name, kind, under18_ok, active, emails").eq("user_id", uid).maybeSingle()]);
      if ([mine, tutor].some(r => r.error && gone(r.error))) { set(Object.assign({}, EMPTY, { uid, at: Date.now(), missing: true })); return st; }
      if (mine.error) throw mine.error; if (tutor.error) throw tutor.error;
      const classes = mine.data || []; let homework = [];
      if (classes.length) {
        const r = await db.from("homework").select("id, class_id, title, note, kind, module, words, options, due_on, created_at").in("class_id", classes.map(c => c.class_id)).order("created_at", { ascending: false }).limit(60);
        if (r.error) throw r.error;
        homework = (r.data || []).map(h => { const c = classes.find(x => x.class_id === h.class_id) || {}; return Object.assign({}, h, { tutor: c.tutor_name || "", class_name: c.class_name || "" }); });
      }
      set({ v: 1, uid, at: Date.now(), missing: false, tutor: tutor.data || null, classes, homework });
      flush();
      return st;
    })().finally(() => { busy = null; });
    return busy;
  }

  /* ---------- a student's results, for their tutor ---------- */
  const inClass = () => on() && st.classes.length > 0;
  /* Called after every round and every typed sheet:
     { ref, homework_id, kind, module, title, dir, total, first_right, rounds, done, own_marked, secs, started_at, finished_at,
       wrong: [[characters, pinyin, English, typed, times]] }
     It waits in a queue on this device until it's safely sent, so practising offline still counts. */
  function record(rec) {
    if (!inClass() || !rec || !rec.ref) return;
    const typed = get(TYPED_KEY, {}), t = typed[rec.ref] || (typed[rec.ref] = { at: 0, w: {} });
    rec.wrong.forEach(w => { if (w[3] && !t.w[w[0]]) t.w[w[0]] = String(w[3]).slice(0, 80); });   // the first wrong answer is the telling one
    t.at = Date.now();
    Object.keys(typed).sort((a, b) => typed[b].at - typed[a].at).slice(25).forEach(k => delete typed[k]);
    put(TYPED_KEY, typed);
    const q = get(Q_KEY, {}), cut = (v, n) => String(v || "").slice(0, n);
    let wrong = rec.wrong.slice(0, 200).map(w => [cut(w[0], 40), cut(w[1], 80), cut(w[2], 160), t.w[w[0]] || "", w[4] == null ? 1 : w[4]]);
    while (wrong.length > 10 && new Blob([JSON.stringify(wrong)]).size > 70000) wrong = wrong.slice(0, Math.floor(wrong.length * .8));   // the database takes 80,000 bytes at most
    q[rec.ref] = Object.assign({}, rec, { wrong });
    put(Q_KEY, q);
    clearTimeout(record.t); record.t = setTimeout(flush, 600);
  }
  let sending = null;
  function flush() {
    if (!on() || sending) return sending || Promise.resolve();
    if (!Object.keys(get(Q_KEY, {})).length) return Promise.resolve();
    sending = (async () => {
      const uid = await S.uid(); if (!uid) return;
      const db = await S.db();
      for (const ref of Object.keys(get(Q_KEY, {}))) {
        const q0 = get(Q_KEY, {})[ref]; if (!q0) continue;
        const row = Object.assign({ user_id: uid }, q0);
        if (row.rounds > 1 && row.wrong.some(w => !w[3])) {   // earlier rounds may have been on another device: keep what was typed there
          const r = await db.from("results").select("wrong").eq("user_id", uid).eq("ref", ref).maybeSingle();
          const had = new Map(((r.data && r.data.wrong) || []).map(w => [w[0], w[3]]));
          row.wrong = row.wrong.map(w => w[3] || !had.get(w[0]) ? w : [w[0], w[1], w[2], had.get(w[0]), w[4]]);
        }
        let { error } = await db.from("results").upsert(row, { onConflict: "user_id,ref" });
        if (error && error.code === "23503" && row.homework_id) { row.homework_id = null; ({ error } = await db.from("results").upsert(row, { onConflict: "user_id,ref" })); }   // the tutor has since deleted that homework
        if (error && !gone(error) && !/^(42501|235\d\d|22\d\d\d)$/.test(String(error.code))) throw error;   // no connection: try again later. Refused: let it go
        const q = get(Q_KEY, {});
        if (JSON.stringify(q[ref]) === JSON.stringify(q0)) { delete q[ref]; put(Q_KEY, q); }
        if (!error && row.done) mail(db, ref);
      }
    })().catch(() => { clearTimeout(flush.t); flush.t = setTimeout(flush, 30000); }).finally(() => { sending = null; });
    return sending;
  }
  /* Ask the email helper to tell the tutor, if they've switched emails on. If the helper isn't set up, don't keep asking */
  function mail(db, ref) {
    if (Date.now() < (+get(MAIL_KEY, 0) || 0)) return;
    try {
      db.functions.invoke("tutor-email", { body: { ref } }).then(({ error }) => {
        const status = error && error.context && error.context.status;
        if (error && (status === 404 || !status)) put(MAIL_KEY, Date.now() + 6 * 3600000);
      }, () => {});
    } catch (e) {}
  }

  /* ---------- joining and leaving ---------- */
  const tidyCode = (c) => String(c || "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 6);
  async function call(name, args) { const db = await S.db(); const r = await db.rpc(name, args); if (r.error) throw r.error; return r.data; }
  async function peek(code) { const r = await call("peek_class", { p_code: tidyCode(code) }); return Array.isArray(r) ? r[0] || null : r; }
  async function join(code, name, under18) { const id = await call("join_class", { p_code: tidyCode(code), p_name: String(name).trim(), p_under18: !!under18 }); settled(); await refresh(true); return id; }
  async function leave(classId) {
    await flush();
    const uid = await S.uid(), db = await S.db(), { error } = await db.from("class_students").delete().eq("class_id", classId).eq("student_id", uid);
    if (error) throw error;
    await refresh(true);
  }
  /* A code from an invitation link, kept until you've logged in and said yes */
  /* or kept with the account, if they signed up from an invitation and confirmed their email in another browser */
  const kept = () => { const u = on() ? S.storedUser() : null; return u && u.join ? u.join : ""; };
  const pending = (code) => {
    if (code === undefined) { const c = tidyCode(get(JOIN_KEY, "")), k = kept(); return c || (k && st.at && !st.missing && !st.classes.length && get(DONE_KEY, "") !== k ? tidyCode(k) : ""); }
    if (code) put(JOIN_KEY, tidyCode(code)); else settled();
    return tidyCode(code);
  };
  /* joined, or said not now: don't ask again, here or on their other devices */
  function settled() {
    del(JOIN_KEY); const k = kept(); if (!k) return;
    put(DONE_KEY, k); S.db().then(db => db.auth.updateUser({ data: { join: "" } })).catch(() => {});
  }
  function describe(e) {
    const m = String((e && e.message) || "");
    if (/no_such_class/.test(m)) return "I can't find a class with that code. Check it with your tutor";
    if (/class_closed/.test(m)) return "This class isn't taking new students at the moment. Ask your tutor";
    if (/own_class/.test(m)) return "That's your own class";
    if (/under18_not_open/.test(m)) return "This tutor isn't set up to teach under-18s here yet. Ask them to email nihao@beijingjake.uk";
    if (/class_full/.test(m)) return "This class is full";
    if (/too_many_classes/.test(m)) return "That's the most classes one account can have";
    if (/not_a_tutor/.test(m)) return "This needs a tutor account";
    if (/handle_taken/.test(m)) return "Somebody's already got that one. Try another";
    if (/bad_handle/.test(m)) return "Use small letters, numbers and hyphens, between 3 and 24 of them";
    if (/bad_link/.test(m)) return "Links need a name, and an address that starts with https://";
    if (/match_closed/.test(m)) return "That match has already started, or it's finished";
    if (/too_many_matches/.test(m)) return "That's the most matches one tutor can have. Delete some old ones";
    if (/no_such_match|not_in_match/.test(m)) return "I can't find that match. Ask your tutor";
    if (gone(e)) return "Tutor accounts aren't switched on yet. Please try again soon";
    return S && S.describeError ? S.describeError(e) : "Something went wrong. Please try again";
  }

  /* ---------- homework: when it's due and how it's going ---------- */
  const dayMs = 86400000, midnight = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const dueTime = (h) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String((h && h.due_on) || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0; };
  function dueText(h, now) {
    const t = dueTime(h); if (!t) return "";
    const diff = Math.round((t - midnight(now || Date.now())) / dayMs);
    if (diff === 0) return "Due today"; if (diff === 1) return "Due tomorrow"; if (diff === -1) return "Was due yesterday";
    const text = new Date(t).toLocaleDateString("en-GB", diff > 1 && diff < 7 ? { weekday: "long" } : { day: "numeric", month: "short" });
    return (diff > 0 ? "Due " : "Was due ") + text;
  }
  const late = (h, now) => { const t = dueTime(h); return !!t && t < midnight(now || Date.now()); };
  /* from this device's own progress: "todo", "doing" or "done", the best first-time score and how many goes */
  function progressOf(h, progress) {
    const p = progress && progress["hw-" + h.id], log = p && Array.isArray(p.log) ? p.log.filter(a => a && a.rounds && a.rounds.length) : [];
    let best = null; log.forEach(a => { const r = a.rounds[0]; if (r.total && (!best || r.right / r.total > best.right / best.total)) best = { right: r.right, total: r.total }; });
    const half = get("bj-sheet", {})["h|" + h.id];   /* a typed sheet that's been started on this device */
    const done = log.some(a => a.done), doing = !done && (log.length > 0 || !!(p && (p.stage === "round" || p.stage === "summary")) || !!(half && !half.done && half.step > 0));
    return { s: done ? "done" : extra(h) ? "extra" : doing ? "doing" : "todo", best, tries: log.length };
  }
  /* something a tutor put there for whenever, rather than homework */
  const extra = (h) => !!(h && h.options && h.options.extra), toDo = (h, progress) => !/^(done|extra)$/.test(progressOf(h, progress).s);

  /* ---------- child-friendly mode ---------- */
  const under18 = () => st.classes.some(c => c.under18);
  const clean = () => under18() || get(CLEAN_KEY, 0) === 1;
  const setClean = (yes) => { if (yes) put(CLEAN_KEY, 1); else del(CLEAN_KEY); };

  if (S && S.on) S.on((s) => {
    if (s.state === "out" && st.uid && !on()) set(Object.assign({}, EMPTY));   /* it also says "out" for a moment before it has looked, hence !on() */
    else if (s.state === "saved" && s.email && !st.at) refresh().catch(() => {});
  });
  if (on()) {
    setTimeout(() => refresh().catch(() => {}), 1200);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && on()) refresh().catch(() => {}); });
    window.addEventListener("online", () => flush());
  }
  window.BJClass = { state: () => st, refresh, on(fn) { listeners.add(fn); return () => listeners.delete(fn); }, inClass, record, flush, peek, join, leave, pending, describe, tidyCode, gone,
    dueText, dueTime, late, progressOf, extra, toDo, under18, clean, setClean };
})();
