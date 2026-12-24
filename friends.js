/* Door Run: leaderboards, challenges and live races.
   The rules live in the database (setup/2-door-run.sql). Nobody needs a login: a device has a random code of its own, and a nickname only if you give it one.

   BJFriends.me()               { who, name, tag, animal }      BJFriends.label(row)   the name to show: "Jake", or "Pig 482"
   BJFriends.rename(text)       a nickname: letters only, and nothing rude
   BJFriends.add(board, r)      a score: { score, good, ms }. The first go is the one that counts. A day's score stays here if you've switched the leaderboard off, or it's child-friendly. board: "d20261223" for a day, "c" + code for a challenge
   BJFriends.see(board)         { rows: [{ place, name, tag, animal, score, good, ms, me }], total }, best first, or null if it can't be reached.   see("week") for this week
   BJFriends.create(c)          { title, day, doors } → its code       BJFriends.open(code) → the challenge, or null if there's no such thing
   BJFriends.room(code, mine, on)   everybody who's got the challenge open right now. on("people" | "go" | "step" | "end" | "next" | "ready" | "sync" | "back", data)
                                → { id, people(), send(event, data), be({ name }), busy(true), leave() }. busy: in the middle of a race */
(function () {
  "use strict";
  if (window.BJFriends) return;
  const NAME = "bj-duel-name", WHO = "bj-duel-me", UNSENT = "bj-door-unsent", CAST = window.BJCast.ORDER, SETS = "bj-run-settings";
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const code = (n) => { const a = new Uint8Array(n); (window.crypto || { getRandomValues: (x) => x.forEach((_, i) => { x[i] = Math.random() * 256; }) }).getRandomValues(a); return [...a].map(b => "23456789abcdefghjkmnpqrstuvwxyz"[b % 31]).join(""); };
  const RUDE = /(fuck|shit|cunt|nigg|fagg|rape|nazi|hitler|wank|bitch|penis|vagina|porn|slut|whore|paedo|pedo|kike|chink|spic|retard|twat|tosser|bastard|cock$|dick$|tits|jizz|cum$|傻逼|操你|妈的|他妈|鸡巴|屄|婊)/i;
  /* a web address, or something trying to be one. Nothing anybody writes here can send people somewhere else. The database has the same rule (door_link) */
  const LINK = /https?:|hxxps?:|www\.|[\p{L}\p{N}-]{2,}\.(?!(?:js|css|html?|txt|docx?|xlsx?|pptx?|pdf|jpe?g|png|gif|mp[34]|csv|json|xml|exe)(?:$|[^\p{L}\p{N}]))[a-z]{2,24}(?:$|[^\p{L}\p{N}])|(?:^|[^\p{L}\p{N}])[\p{L}\p{N}]\.(?:com|co|me|ly|gg|io|org|net|mp|to)(?:$|[^\p{L}\p{N}])|(?:[0-9]{1,3}\.){3}[0-9]{1,3}|[[(]\s*(?:\.|dot)\s*[\])]|\sdot\s+(?:com|net|org|onion|io|co)(?:$|[^\p{L}\p{N}])/iu, linky = (s) => LINK.test(String(s || ""));
  const tidy = (s) => { s = String(s || "").normalize("NFC").replace(/[^\p{L}\p{M} '’-]/gu, "").replace(/\s+/g, " ").trim(); s = [...s].slice(0, 14).join("").trim(); return RUDE.test(s.replace(/[ '’-]/g, "")) ? "" : s; };
  const clean = () => document.documentElement.classList.contains("clean"), known = (a) => CAST.some(c => c[0] === a) ? a : "pig", num = (x, a, b) => Math.max(a, Math.min(b, Math.round(+x) || 0));
  function who() { let w = get(WHO, ""); if (typeof w !== "string" || !/^[a-z0-9]{8,24}$/.test(w)) { w = code(12); put(WHO, w); } return w; }
  const tagOf = (w) => { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 100 + h % 900; };
  const me = () => ({ who: who(), name: clean() ? "" : tidy(get(NAME, "")), tag: tagOf(who()), animal: known((get(SETS, {}) || {}).who) });
  /* a new nickname goes on the scores you've already got as well (door_rename). TOLD: the name the database last heard */
  const TOLD = "bj-duel-told", ASKED = "bj-duel-asked"; let told = Promise.resolve(false);
  const announce = () => told = (async () => { const n = me().name; if (clean() || n === get(TOLD, "")) return !!n; const ok = await call("door_rename", { p_who: who(), p_name: n }) !== null; if (ok) put(TOLD, n || null); return ok; })();
  const rename = (s) => { const n = tidy(s); put(NAME, n || null); announce(); return n; };
  /* child-friendly: no names at all, only animals */
  const label = (r) => r.name && !clean() ? r.name : CAST.find(c => c[0] === known(r.animal))[3] + " " + (r.tag || "");

  /* ================= the database ================= */
  const call = async (fn, body, last) => { const r = await window.BJKit.ask(fn, body, { last: !!last }); return !r.ok ? null : r.none ? true : r.d; };   // null: it didn't get through
  const listed = () => !clean() && (get(SETS, {}) || {}).board !== false;
  async function add(board, r) {
    if (/^d/.test(board) && !listed()) return true;
    const m = me(), row = { p_board: board, p_who: m.who, p_name: m.name, p_tag: m.tag, p_animal: m.animal, p_score: num(r.score, 0, 1000), p_good: num(r.good, 0, 8), p_ms: num(r.ms, 0, 3600000) }, ok = await call("door_add", row, true);
    if (ok === null) put(UNSENT, get(UNSENT, []).filter(x => x && x.p_board !== board).concat(row).slice(-6)); return ok !== null;
  }
  /* the first score of somebody with no nickname waits while they pick one, or say no. It's written down first, so it's never lost */
  let held = null; const wants = () => !clean() && listed() && !me().name && !get(ASKED, 0);
  function hold(boards, r) { const m = me(), p = { p_who: m.who, p_name: "", p_tag: m.tag, p_animal: m.animal, p_score: num(r.score, 0, 1000), p_good: num(r.good, 0, 8), p_ms: num(r.ms, 0, 3600000) }; put(UNSENT, get(UNSENT, []).filter(x => x && !boards.includes(x.p_board)).concat(boards.map(b => Object.assign({ p_board: b }, p))).slice(-6)); return new Promise(done => { held = done; }); }
  async function release(said) { if (said) put(ASKED, 1); if (!held) return; const done = held; held = null; await resend(); done(true); }
  addEventListener("pagehide", () => release(false));
  /* scores that didn't get through, for instance on the Underground */
  async function resend() { const l = get(UNSENT, []); if (!Array.isArray(l) || !l.length) return; const n = me().name; await Promise.all(l.map(async (r) => { if (n && !r.p_name) r.p_name = n; if (await call("door_add", r, true) !== null) { const left = get(UNSENT, []).filter(x => x && x.p_board !== r.p_board); put(UNSENT, left.length ? left : null); } })); }
  async function see(board) {
    const l = await call("door_see", { p_board: board, p_who: who() }); if (!Array.isArray(l)) return null;
    return { total: l.length ? +l[0].total || l.length : 0, rows: l.map(r => ({ place: +r.place, name: r.mine && me().name || tidy(r.name), tag: +r.tag, animal: known(r.animal), score: +r.score, good: +r.good, ms: +r.ms, me: !!r.mine })) };
  }
  async function create(c) { const m = me(), r = await call("door_new", { p_who: m.who, p_name: m.name, p_tag: m.tag, p_animal: m.animal, p_title: String(c.title || "").slice(0, 60), p_day: c.day || "", p_doors: c.doors }); return typeof r === "string" && /^[a-z2-9]{6}$/.test(r) ? r : null; }
  async function open(k) {
    const r = await call("door_get", { p_code: String(k).toLowerCase(), p_who: who() }); if (r === null) return null; if (!r || !Array.isArray(r.doors)) return false;
    return { code: r.code, title: String(r.title || "").slice(0, 60), day: /^\d{8}$/.test(r.day || "") ? r.day : "", doors: r.doors, mine: !!r.mine, name: tidy(r.name), tag: +r.tag, animal: known(r.animal) };
  }

  /* ================= live: Supabase's own message service. Nothing said here is kept ================= */
  async function room(k, mine, on) {
    const db = await window.BJSync.db(), id = code(10), at = Date.now(); let people = [], gone = false, hid = 0;
    const ch = db.channel("door-" + k, { config: { broadcast: { self: false, ack: false }, presence: { key: id } } });
    const read = () => { const s = ch.presenceState(); people = Object.keys(s).map(p => { const v = s[p].reduce((a, b) => (+b.v || 0) >= (+a.v || 0) ? b : a, {}); return { id: p, me: p === id, name: tidy(v.name), tag: num(v.tag, 0, 999), animal: known(v.animal), host: !!v.host, at: +v.at || 0, busy: !!v.busy }; }).sort((a, b) => b.host - a.host || a.at - b.at || (a.id < b.id ? -1 : 1)); on("people", people); };
    ch.on("presence", { event: "sync" }, read); ["go", "step", "end", "next", "ready", "sync"].forEach(e => ch.on("broadcast", { event: e }, (m) => { if (!gone && m && m.payload && typeof m.payload === "object") on(e, m.payload); }));
    const card = Object.assign({ at, name: "", tag: 0, animal: "pig", host: false, busy: false, v: 0 }, mine), track = () => { card.v++; return ch.track(card).catch(() => {}); }; let first = true;
    /* a phone drops the line when you go off to WhatsApp to send the link. When it's back, say hello again, and find out what's been missed ("back").
       Sometimes it looks as if the line's still there when it isn't, so ask for an answer. If there isn't one in two seconds, the second asking starts a new line */
    const beat = () => { if (!gone) try { db.realtime.sendHeartbeat(); } catch (x) {} }, awake = () => { if (document.hidden) { hid = Date.now(); return; } if (hid && Date.now() - hid > 2500) { beat(); setTimeout(beat, 2000); } hid = 0; }, online = () => { beat(); setTimeout(beat, 2000); }; document.addEventListener("visibilitychange", awake); addEventListener("online", online);
    const off = () => { document.removeEventListener("visibilitychange", awake); removeEventListener("online", online); };
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error("live")), 9000); ch.subscribe((s) => { if (s === "SUBSCRIBED") { clearTimeout(t); if (first) { first = false; ok(); } else if (!gone) { track(); on("back"); } } else if (first && (s === "CHANNEL_ERROR" || s === "TIMED_OUT")) setTimeout(() => { if (first) { clearTimeout(t); no(new Error("live")); } }, 3500); }); }).catch(e => { gone = true; off(); try { db.removeChannel(ch); } catch (x) {} throw e; });
    await track();
    return { id, people: () => people, be: (o) => { Object.assign(card, o); track(); }, busy: (b) => { if (card.busy === !!b) return; card.busy = !!b; track(); }, send: (e, d) => { try { const p = ch.send({ type: "broadcast", event: e, payload: Object.assign({ id }, d) }); if (p && p.catch) p.catch(() => {}); } catch (x) {} }, leave: () => { if (gone) return; gone = true; off(); try { ch.untrack(); db.removeChannel(ch); } catch (x) {} } };
  }

  window.BJFriends = { linky, holding: () => !!held, wants, hold, release, announce, told: () => told, me, listed, label, rename, add, resend, see, create, open, room, tidy, clean };
})();
