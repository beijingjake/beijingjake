/* How many people use the site, never who. Beijing Jake's own counter: no cookies, no names, nobody else sees it.
   Everything that would need remembering about a person stays on their own device. What's sent is only ever "one more of these":
     visit, page, day, week, month, new     how many devices, worked out here, so no code or number for the device is ever sent
     back "2026-12-21+1"                    somebody whose first week began on 21 December came back the week after
     start, end, quit, share "run:first-1"  a game or a round, and which one
     words: asked and missed                only words from the site's own lists, never anybody's own
   BJCount(name, detail)      BJCount.word("茶", right)      BJCount.off(true) stops it on this device (the button's on the privacy page) */
(function () {
  "use strict";
  if (window.BJCount) return;
  const API = window.BJ_API = { url: "https://cimcloobozftzyxacfjh.supabase.co", key: "sb_publishable_Z-okOMjXzz-z2bQHGK3Vow_6kBcWKXn" };
  const KEY = "bj-count", NO = "bj-no-count", DAY = 864e5, get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const read = () => { try { const s = JSON.parse(get(KEY, "{}")); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } }, write = (s) => put(KEY, JSON.stringify(s));
  const two = (n) => String(n).padStart(2, "0"), iso = (d) => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()), monday = (d) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return m; };
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname), test = () => window.BJ_TEST_COUNT === true, quiet = () => { try { return navigator.globalPrivacyControl === true || navigator.doNotTrack === "1"; } catch (e) { return false; } };
  const off = () => get(NO, "") === "1" || get("bj-notrack", "") === "1" || document.documentElement.classList.contains("clean") || (!test() && (navigator.webdriver || local || quiet()));

  let timer = 0; const later = (ms) => { if (!timer) timer = setTimeout(() => { timer = 0; send(); }, ms); };
  function count(name, detail, n) { if (off()) return; const s = read(), q = s.q || (s.q = {}), k = name + "|" + String(detail == null ? "" : detail).slice(0, 60); if (Object.keys(q).length > 60 && !q[k]) return; q[k] = Math.min(50, (q[k] || 0) + (n || 1)); write(s); later(12000); }
  function word(zh, right) { if (off() || !zh || [...zh].length > 12) return; const s = read(), w = s.w || (s.w = {}), o = w[zh] || (w[zh] = [0, 0]); if (Object.keys(w).length > 80) return; o[0]++; if (!right) o[1]++; write(s); later(12000); }
  function send(last) {
    const s = read(), q = Object.entries(s.q || {}), w = Object.entries(s.w || {}); if (off()) { if (s.q || s.w) put(KEY, null); return; } if ((!q.length && !w.length) || navigator.onLine === false) return; if (s.no && Date.now() < s.no) { delete s.q; delete s.w; write(s); return; }
    const body = JSON.stringify({ p: q.slice(0, 40).map(([k, n]) => { const i = k.indexOf("|"); return [k.slice(0, i), k.slice(i + 1), n]; }), w: w.slice(0, 60).map(([z, o]) => [z, o[0], o[1]]) }); delete s.q; delete s.w; write(s);
    fetch(API.url + "/rest/v1/rpc/count_these", { method: "POST", keepalive: true, headers: { "content-type": "application/json", apikey: API.key, authorization: "Bearer " + API.key }, body }).then(r => { if (r.status === 404) { const t = read(); t.no = Date.now() + DAY / 2; write(t); } }, () => {});
  }

  /* one of these for each visit. "Somebody new" and "somebody back" are worked out here, from dates this device keeps to itself */
  const PAGE = () => { const p = window.BJ_HOME && !/account/.test(location.pathname) ? "run" : location.pathname.replace(/\/index\.html$|\.html$|\/$/g, "").split("/").pop() || "home"; return /^(home|run|play|drill|dashboard|account|progress|teach|join|about|contact|members|privacy|resources|services)$/.test(p) ? p === "drill" && /^#(scribe|sheet)/.test(location.hash) ? "scribe" : p : "other"; };
  function from() {
    const via = get("bj-via", "").split("|"); if (/^(tiktok|instagram|youtube|linktree)$/.test(via[0]) && Date.now() - via[1] < 60000) return via[0]; let h = ""; try { h = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {} if (window.BJ_AT || /^#(vs|c|q)=/.test(location.hash) || /^\/test\//.test((() => { try { return new URL(document.referrer).pathname; } catch (e) { return ""; } })())) return "a friend's link"; if (/^#[A-Za-z0-9]/.test(location.hash) && PAGE() === "join") return "a tutor's link";
    if (!h || h === location.hostname) return /tiktok|musical_ly|BytedanceWebview/i.test(navigator.userAgent) ? "tiktok" : /Instagram/i.test(navigator.userAgent) ? "instagram" : "direct"; return /tiktok/.test(h) ? "tiktok" : /instagram/.test(h) ? "instagram" : /youtu/.test(h) ? "youtube" : /linktr|lnk\.bio/.test(h) ? "linktree" : /google|bing|duckduckgo|yahoo|ecosia|baidu/.test(h) ? "search" : /facebook|threads|twitter|^t\.co|x\.com|reddit|whatsapp/.test(h) ? "other social" : "another site";
  }
  function arrive() {
    if (off()) return; const s = read(), now = new Date(), d = iso(now), wk = iso(monday(now)), mo = d.slice(0, 7), fresh = !s.at || Date.now() - s.at > 30 * 60000; s.at = Date.now(); const first = !s.first; if (first) { s.first = d; s.fw = wk; }
    const newDay = s.d !== d, newWeek = s.wk !== wk, newMonth = s.mo !== mo; s.d = d; s.wk = wk; s.mo = mo; write(s); count("page", PAGE()); if (fresh) { count("visit", from()); put("bj-via", null); }
    if (newDay) { count("day"); count("on", matchMedia("(pointer: coarse)").matches ? (Math.min(screen.width, screen.height) > 600 ? "tablet" : "phone") : "computer"); try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (/^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(z)) count("zone", z.slice(0, 40)); } catch (e) {} }
    if (newWeek) { count("week"); if (first) count("new", wk); else { const k = Math.round((monday(now) - new Date(s.fw + "T00:00")) / DAY / 7); if (k >= 1 && k <= 26) count("back", s.fw + "+" + k); } } if (newMonth) count("month"); later(4000);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) send(true); else arrive2(); }); addEventListener("pagehide", () => send(true)); let seen = Date.now(); const arrive2 = () => { if (Date.now() - seen > 30 * 60000) arrive(); seen = Date.now(); };

  /* the switch in the footer */
  function control() { document.querySelectorAll("[data-count-control]").forEach(e => { e.textContent = ""; const no = get(NO, "") === "1", b = document.createElement("button"); b.type = "button"; b.className = "linkish"; b.textContent = no ? "Count me again" : "Don't count me"; b.addEventListener("click", () => { count.off(!no); }); e.append((no ? "You're not being counted " : "I count how many people use the site, never who "), b); }); }
  count.word = word; count.send = send; count.isOff = () => get(NO, "") === "1"; count.off = (no) => { put(NO, no ? "1" : null); if (no) put(KEY, null); else arrive(); control(); };
  window.BJCount = count; const go = () => { control(); setTimeout(arrive, 300); }; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
