/* Send it to a friend: the same questions in the same order, and who loses less.
   Everything the friend needs is in the link itself, so it works with no login and no database.
   If the scoreboard's switched on (setup/1-database.sql), everybody who plays the link shows up on it as well.

   BJDuel.link({ game: "run" | "play", src, seed, n, speed, py, lanes, lost, good, secs })   → the link, with your name and your go in it
   BJDuel.read(hash)              → what somebody sent you, or null
   BJDuel.played(id, result)      your go at a link: { good, n, lost, secs }. Saved here, and on the scoreboard if there is one
   BJDuel.board(id)               → [{ name, good, n, lost, secs, me }], best first, or null if there's no scoreboard
   BJDuel.name(set)               the name you go by, kept on this device
   BJDuel.form(button, make, text, note)   asks who it's from, then hands over the link. make() → what link() wants
   BJDuel.scoreboard(box, id, sent, noun, rows), BJDuel.list(section, ul, game)   what the games' pages show */
(function () {
  "use strict";
  if (window.BJDuel) return;
  const KEY = "bj-duels", NAME = "bj-duel-name", WHO = "bj-duel-me", API = window.BJ_API || { url: "", key: "" };
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const id = () => { const a = new Uint8Array(6); (window.crypto || { getRandomValues: (x) => x.forEach((_, i) => { x[i] = Math.random() * 256; }) }).getRandomValues(a); return [...a].map(b => "23456789abcdefghjkmnpqrstuvwxyz"[b % 31]).join(""); };
  /* letters, spaces, hyphens and apostrophes only: nothing you could turn into a link or a phone number */
  const RUDE = /(fuck|shit|cunt|nigg|fagg|rape|nazi|hitler|wank|bitch|penis|vagina|porn|slut|whore|paedo|pedo|kike|chink|spic|retard|twat|tosser|bastard|cock\b|dick\b|tits|jizz|cum\b|傻逼|操你|妈的|他妈|鸡巴|屄|婊)/i;
  const tidy = (s) => { s = String(s || "").normalize("NFC").replace(/[^\p{L}\p{M} '’-]/gu, "").replace(/\s+/g, " ").trim(); s = [...s].slice(0, 14).join("").trim(); return RUDE.test(s.replace(/[ '’-]/g, "")) ? "" : s; };
  const clean = () => document.documentElement.classList.contains("clean");
  const name = (set) => { if (set !== undefined) { const n = tidy(set); put(NAME, n); return n; } return clean() ? "" : tidy(get(NAME, "")); };
  const b36 = (n) => Math.max(0, Math.min(1295, Math.round(n))).toString(36).padStart(2, "0");

  function link(r) {
    const board = r.id || id(), t = (r.times || []).map(b36).join(""), parts = [r.game === "play" ? "g" : "r", board, r.src, (r.seed >>> 0).toString(36), r.n, r.speed || 0, r.py === false ? 0 : 1, name() || "", r.lost, r.good, Math.round(r.secs), (r.lanes || []).join(""), t];
    remember({ id: board, game: r.game, src: r.src, title: r.title || "", at: Date.now(), mine: true, me: { good: r.good, n: r.n, lost: r.lost, secs: Math.round(r.secs) } }); post(board, { good: r.good, n: r.n, lost: r.lost, secs: Math.round(r.secs) }, r.game);
    return { id: board, url: location.origin + location.pathname.replace(/[^/]*$/, "") + (r.game === "play" ? "play" : "run") + "#vs=" + parts.map(x => encodeURIComponent(String(x)).replace(/~/g, "%7E")).join("~") };
  }
  function read(hash) {
    const m = /(?:^|#|&)vs=([^&]+)/.exec(hash || ""); if (!m) return null; const p = m[1].split("~").map(x => { try { return decodeURIComponent(x); } catch (e) { return ""; } }); if (p.length < 11 || !/^[gr]$/.test(p[0]) || !/^[a-z0-9]{4,12}$/.test(p[1])) return null;
    const num = (x, a, b) => Math.max(a, Math.min(b, Math.round(+x) || 0)), n = num(p[4], 1, 40), t = []; for (let i = 0; i + 1 < (p[12] || "").length; i += 2) t.push(parseInt(p[12].slice(i, i + 2), 36) || 0);
    return { game: p[0] === "g" ? "play" : "run", id: p[1], src: p[2].slice(0, 80), seed: parseInt(p[3], 36) >>> 0, n, speed: num(p[5], 0, 3), py: p[6] !== "0", name: tidy(p[7]) || "Your friend", lost: num(p[8], 0, 40), good: num(p[9], 0, n), secs: num(p[10], 0, 3600), lanes: /^[0-3]*$/.test(p[11] || "") ? [...(p[11] || "")].map(Number).slice(0, n) : [], times: t.slice(0, n) };
  }
  function remember(d) { const l = get(KEY, []).filter(x => x && x.id !== d.id); const old = get(KEY, []).find(x => x && x.id === d.id); l.unshift(Object.assign({}, old || {}, d)); put(KEY, l.slice(0, 20)); }
  const mine = () => get(KEY, []).filter(x => x && x.id && Date.now() - x.at < 45 * 864e5);
  const seen = (board) => mine().find(x => x.id === board) || null;
  function who() { let w = get(WHO, ""); if (!w) { w = id() + id(); put(WHO, w); } return w; }

  /* ---------- the scoreboard ---------- */
  let off = 0;
  async function call(fn, body, last) {
    if (!API.url || Date.now() < off || navigator.onLine === false) return null;
    try {
      const r = await fetch(API.url + "/rest/v1/rpc/" + fn, { method: "POST", keepalive: !!last, headers: { "content-type": "application/json", apikey: API.key, authorization: "Bearer " + API.key }, body: JSON.stringify(body) });
      if (r.status === 404) { off = Date.now() + 6e5; return null; } if (!r.ok) return null; return r.status === 204 ? true : await r.json();
    } catch (e) { return null; }
  }
  const post = (board, x, game) => call("board_add", { p_board: board, p_who: who(), p_name: name() || "Somebody", p_game: game === "play" ? "play" : "run", p_good: x.good, p_total: x.n, p_lost: x.lost, p_secs: x.secs }, true);
  function played(d, x) { remember({ id: d.id, game: d.game, src: d.src, title: d.title || "", at: Date.now(), mine: false, from: d.name, them: { good: d.good, n: d.n, lost: d.lost, secs: d.secs }, me: x }); return post(d.id, x, d.game); }
  async function board(b) { const rows = await call("board_see", { p_board: b, p_who: who() }); return Array.isArray(rows) ? rows.map(r => ({ name: r.mine ? "You" : clean() ? "Somebody" : tidy(r.name) || "Somebody", good: r.good, n: r.total, lost: r.lost, secs: r.secs, me: !!r.mine })).sort(order) : null; }
  /* fewer lost, then more right first time, then quicker */
  const order = (a, b) => a.lost - b.lost || b.good - a.good || a.secs - b.secs, beat = (a, b) => { const o = order(a, b); return o < 0 ? 1 : o > 0 ? -1 : 0; };
  /* ---------- what the pages show ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, plural = (n, one) => n + " " + (n === 1 ? one : one + "s"), clock = (s) => s < 60 ? plural(s, "second") : plural(Math.floor(s / 60), "minute") + (s % 60 ? " " + plural(s % 60, "second") : "");
  async function hand(b, data, label) { try { if (navigator.share) { await navigator.share(data); return true; } } catch (x) { if (x && x.name === "AbortError") return false; } const text = data.url ? data.text + "\n" + data.url : data.text; try { await navigator.clipboard.writeText(text); b.textContent = "Copied. Paste it to them"; setTimeout(() => { b.textContent = label; }, 2600); return true; } catch (x) { prompt("Copy this", text); return true; } }
  function form(b, make, text, note) {
    const old = document.getElementById("to-friend"); if (old) { old.remove(); return; } const f = el("form", "send"), kid = clean(), i = el("input", "in"), g = el("button", "btn go", "Get the link"); f.id = "to-friend"; g.type = "submit"; i.maxLength = 14; i.placeholder = "Your first name"; i.value = name(); i.autocomplete = "given-name"; if (!kid) { const l = el("label", "field"); l.append(el("span", "", "Who should I say it's from?"), i); f.append(l); } f.append(g); b.closest(".btns").after(f); if (!kid) i.focus(); let made = null;
    f.addEventListener("submit", async (ev) => { ev.preventDefault(); if (!kid) i.value = name(i.value); made = made && made.by === i.value ? made : Object.assign(link(Object.assign(make(), made ? { id: made.id } : {})), { by: i.value }); if (await hand(g, { text, url: made.url }, "Get the link") && !f.querySelector(".fine")) f.appendChild(el("p", "fine", note)); });
  }
  function scoreboard(box, id, sent, noun, rows) {
    const draw = (l) => { box.textContent = ""; const ol = el("ol", "sb"); l.slice(0, 20).forEach((r, i) => { const li = el("li", r.me ? "me" : ""); li.append(el("b", "", r.name), el("span", "", (r.lost ? plural(r.lost, noun) : "No " + noun + "s") + ", " + r.good + " of " + r.n + ", " + clock(r.secs))); if (!i && l.length > 1) li.classList.add("top"); ol.appendChild(li); }); box.appendChild(ol); };
    draw(rows.sort(order)); Promise.resolve(sent).then(() => board(id)).then(l => { if (l && l.length > 1) draw(l); }).catch(() => {});
  }
  /* what your friends did with the links you sent, and the ones they sent you */
  let looked = 0; const known = new Map(), said = (d) => { const r = known.get(d.id); if (!d.mine) return "Against " + d.from + ": " + ({ 1: "you won", "-1": d.from + " won", 0: "a dead heat" })[beat(d.me, d.them)]; if (r === null) return "Sent"; const o = (r || []).filter(x => !x.me); return !o.length ? "Nobody's had a go yet" : o.slice(0, 3).map(x => x.name + ({ 1: " beat you", "-1": " lost to you", 0: " tied with you" })[beat(x, d.me)]).join(", ") + (o.length > 3 ? ", and " + (o.length - 3) + " more" : ""); };
  function list(box, ul, game) {
    const l = mine().filter(d => (d.game === "play" ? "play" : "run") === game); box.hidden = !l.length; ul.textContent = ""; const ask = Date.now() - looked > 4000; if (ask) looked = Date.now();
    l.slice(0, 6).forEach(d => { const li = el("li"), s = el("small", "", said(d)); li.append(el("b", "", d.mine ? "You sent " + (d.title || "one") : d.title || "One they sent you"), s); s.dataset.id = d.id; ul.appendChild(li); if (d.mine && ask) board(d.id).then(r => { known.set(d.id, r); ul.querySelectorAll("small").forEach(x => { if (x.dataset.id === d.id) x.textContent = said(d); }); }).catch(() => {}); });
  }
  window.BJDuel = { hand, form, scoreboard, list, link, read, played, board, name, tidy, mine, seen, beat, order, call };
})();
