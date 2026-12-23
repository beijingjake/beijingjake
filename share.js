/* A link, and ways to send it.
   BJShare({ url, text, clean })   → a box to put on the page: the whole address with a Copy button, then WhatsApp, Instagram, Messages, email, a QR code
                                     and, on a phone, its own list. clean: for children, so only Copy, the QR code and the phone's list.
   Instagram won't take a link from a website, so the link's copied first and Instagram's messages open. */
(function () {
  "use strict";
  if (window.BJShare) return;
  const ROOT = ((document.currentScript || {}).src || "").replace(/[^/]*$/, ""), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sv = (p) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  const ICON = { wa: sv('<path d="M12 3.500a8.500 8.500 0 0 0-7.300 12.900L3.500 20.500l4.200-1.100A8.500 8.500 0 1 0 12 3.500Z"/><path d="M8.500 10.500h7M8.500 13.500h4.500"/>'), ig: sv('<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4Z"/><circle cx="12" cy="13" r="3.200"/>'), sms: sv('<path d="M4 5h16v11h-9l-4.500 4v-4H4Z"/><path d="M8.500 10.500h.1M12 10.500h.1M15.500 10.500h.1"/>'), mail: sv('<path d="M3.500 6h17v12.500h-17Z"/><path d="m4 6.500 8 6.500 8-6.500"/>'), qr: sv('<path d="M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2.500v2.500M20 14v.1M14 20h.1M17.500 17.500H20V20"/>'), more: sv('<path d="M12 15V4M8 7.500 12 3.500l4 4M5.500 12v8h13v-8"/>') };
  const UA = navigator.userAgent || "", APPLE = /iPhone|iPad|iPod|Macintosh/.test(UA), DROID = /Android/.test(UA);
  /* copying has to happen there and then, before another page opens in front of this one */
  function copy(text) { const t = el("textarea"), at = document.activeElement, home = (at && at.closest && at.closest("dialog")) || document.body; t.value = text; t.readOnly = true; t.style.cssText = "position:fixed;left:0;top:0;opacity:0;font-size:16px"; home.appendChild(t); t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); if (at && at.focus) at.focus({ preventScroll: true }); if (ok) return Promise.resolve(true); return navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false); }
  async function qr(url) {
    if (!window.qrcode) await new Promise((yes, no) => { const s = el("script"); s.src = ROOT + "drill/vendor/qrcode.min.js"; s.onload = yes; s.onerror = no; document.head.appendChild(s); });
    const q = window.qrcode(0, "M"); q.addData(url); q.make(); const n = q.getModuleCount(), k = 8, pad = 4, cv = el("canvas"), c = cv.getContext("2d"), W = (n + pad * 2) * k; cv.width = cv.height = W; c.fillStyle = "#fff"; c.fillRect(0, 0, W, W); c.fillStyle = "#14234a"; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect((x + pad) * k, (y + pad) * k, k, k); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "A QR code for " + url); return cv;
  }
  window.BJShare = function (o) {
    const url = o.url, text = o.text || "", both = text ? text + "\n" + url : url, box = el("div", "send"), line = el("div", "send-url"), at = el("span"), cp = el("button", "btn small", "Copy"), to = el("div", "send-to"), msg = el("p", "fine"), pic = el("div", "send-qr"); const cut = url.lastIndexOf("/") + 1; at.append(url.slice(0, cut), el("wbr"), url.slice(cut)); msg.setAttribute("role", "status"); msg.hidden = pic.hidden = true; cp.type = "button"; cp.setAttribute("aria-label", "Copy the link");
    const say = (t) => { msg.textContent = t; msg.hidden = !t; }, by = (k) => { if (o.sent) o.sent(k); };
    cp.addEventListener("click", async () => { const ok = await copy(url); by("copy"); if (!ok) { const r = document.createRange(); r.selectNodeContents(at); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say("Press and hold the link to copy it"); return; } cp.textContent = "Copied"; setTimeout(() => { cp.textContent = "Copy"; }, 2200); });
    const way = (k, name, go) => { const x = typeof go === "string" ? el("a", "way") : el("button", "way"); if (typeof go === "string") { x.href = go; if (/^https/.test(go)) { x.target = "_blank"; x.rel = "noopener"; } } else x.type = "button"; x.innerHTML = ICON[k]; x.appendChild(el("span", "", name)); x.addEventListener("click", (e) => { by(k); if (typeof go !== "string") go(e); }); to.appendChild(x); return x; };
    if (!o.clean) { way("wa", "WhatsApp", "https://wa.me/?text=" + encodeURIComponent(both)); way("ig", "Instagram", () => { copy(url); window.open("https://www.instagram.com/direct/inbox/", "_blank", "noopener"); say("The link's copied. Paste it into a message on Instagram"); }); if (APPLE || DROID) way("sms", "Messages", "sms:" + (DROID ? "?" : "&") + "body=" + encodeURIComponent(both)); way("mail", "Email", "mailto:?subject=" + encodeURIComponent(o.title || "Door Run") + "&body=" + encodeURIComponent(both)); }
    const q = way("qr", "QR code", async () => { if (!pic.hidden) { pic.hidden = true; q.setAttribute("aria-expanded", "false"); return; } try { if (!pic.firstChild) { pic.append(await qr(url), el("p", "fine", "Point a phone's camera at it")); } pic.hidden = false; q.setAttribute("aria-expanded", "true"); pic.scrollIntoView({ block: "nearest" }); } catch (e) { say("The QR code needs the internet. Copy the link for now"); } }); q.setAttribute("aria-expanded", "false");
    if (navigator.share) way("more", "More", () => { navigator.share(text ? { text, url } : { url }).catch(() => {}); });
    line.append(at, cp); box.append(line, to, msg, pic); return box;
  };
  window.BJShare.qr = qr;
})();
