/* Beijing Jake: small building blocks shared by the learner's dashboard and the tutor's page */
(function () {
  "use strict";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const plural = (n, one, many) => n.toLocaleString("en-GB") + " " + (n === 1 ? one : many || one + "s");
  const DAY = 86400000, midnight = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  /* Today, Yesterday, Friday, 12 Dec, 12 Dec 2025 */
  function when(t, now) {
    if (!t) return ""; const n = now || Date.now(), days = Math.round((midnight(n) - midnight(t)) / DAY), d = new Date(t);
    if (days === 0) return "Today"; if (days === 1) return "Yesterday"; if (days > 1 && days < 7) return d.toLocaleDateString("en-GB", { weekday: "long" });
    return d.toLocaleDateString("en-GB", d.getFullYear() === new Date(n).getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
  }
  const clock = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const link = (text, href, cls) => { const a = el("a", cls, text); a.href = href; return a; };
  const btn = (text, cls, fn) => { const b = el("button", "btn" + (cls ? " " + cls : ""), text); b.type = "button"; if (fn) b.addEventListener("click", () => fn(b)); return b; };
  const zh = (text, cls) => { const s = el("span", cls || "zh", text); s.lang = "zh-CN"; return s; };

  /* ---------- the little box that follows your pointer ---------- */
  let tip = null;
  function showTip(target, lines) {
    hideTip(); tip = el("div", "tip"); tip.setAttribute("role", "status"); lines.forEach((l, i) => tip.append(el(i ? "span" : "b", "", l), i && i < lines.length - 1 ? el("br") : ""));
    document.body.appendChild(tip);
    const r = target.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; tip.style.top = Math.max(8, r.top - h - 6) + "px";
  }
  function hideTip() { if (tip) tip.remove(); tip = null; }
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- bars, one a day. rows: [{ value, tip: [line, line], row: [cells for the table] }] ---------- */
  function bars(rows, o) {
    const top = Math.max(0, ...rows.map(r => r.value)), steps = [4, 10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000, 4000, 5000], max = steps.find(s => s >= top) || Math.ceil(top / 1000) * 1000;
    const f = el("figure", "bars"), plot = el("div", "bars-plot"), y = el("div", "bars-y"), cols = el("div", "bars-cols"); f.setAttribute("role", "group"); f.setAttribute("aria-label", o.label);
    y.setAttribute("aria-hidden", "true"); [max, max / 2, 0].forEach(v => y.appendChild(el("span", "", v.toLocaleString("en-GB"))));
    rows.forEach((r, i) => {
      const c = el("button"), bar = el("i"); c.type = "button"; c.tabIndex = i === rows.length - 1 ? 0 : -1; c.setAttribute("aria-label", r.tip.join(", "));
      bar.style.setProperty("--h", r.value ? Math.max(2, 100 * r.value / max) + "%" : "0"); c.appendChild(bar);
      c.addEventListener("pointerenter", () => showTip(c, r.tip)); c.addEventListener("pointerleave", hideTip); c.addEventListener("focus", () => showTip(c, r.tip)); c.addEventListener("blur", hideTip); c.addEventListener("click", () => showTip(c, r.tip));
      c.addEventListener("keydown", (e) => { const n = e.key === "ArrowLeft" ? c.previousSibling : e.key === "ArrowRight" ? c.nextSibling : null; if (n) { e.preventDefault(); c.tabIndex = -1; n.tabIndex = 0; n.focus(); } });
      cols.appendChild(c);
    });
    plot.append(y, cols); f.appendChild(plot);
    const x = el("div", "bars-x"); x.setAttribute("aria-hidden", "true");   /* o.x: [[which bar, label]], each centred under its own bar */
    o.x.forEach(([i, t]) => { const l = el("span", i === 0 ? "first" : i === rows.length - 1 ? "last" : "", t); l.style.left = 100 * (i + .5) / rows.length + "%"; x.appendChild(l); }); f.appendChild(x);
    const d = el("details", "nums"), box = el("div", "scroll"); d.append(el("summary", "", "See the numbers"), box); box.appendChild(table(o.head, rows.slice().reverse().map(r => r.row))); f.appendChild(d);
    return f;
  }
  /* ---------- a table. cells: text, a number, or an element ---------- */
  function table(head, rows, cls) {
    const t = el("table", "tb"), h = el("tr"), th = el("thead"), b = el("tbody"); cls = cls || [];
    head.forEach((x, i) => { const c = el("th", cls[i] || (typeof (rows[0] || [])[i] === "number" ? "num" : ""), x); c.scope = "col"; h.appendChild(c); }); th.appendChild(h);
    rows.forEach(r => { const tr = el("tr"); r.forEach((x, i) => { const c = el("td", cls[i] || (typeof x === "number" ? "num" : "")); if (x instanceof Node) c.appendChild(x); else c.textContent = typeof x === "number" ? x.toLocaleString("en-GB") : x == null ? "" : x; tr.appendChild(c); }); b.appendChild(tr); });
    t.append(th, b); const box = el("div", "scroll-x"); box.appendChild(t); return box;   /* a very wide table scrolls inside its own box, never the page */
  }
  /* ---------- meters. rows: [{ name, part, of, text }] ---------- */
  function meters(rows) {
    const d = el("dl", "meters");
    rows.forEach(r => { const x = el("div"), dt = el("dt"), dd = el("dd"), i = el("i"), s = el("span"), p = r.of ? r.part / r.of : 0; dt.append(r.name); dd.append(el("b", "", r.big), r.text ? " " + r.text : ""); s.style.width = 100 * p + "%"; i.setAttribute("aria-hidden", "true"); i.appendChild(s); x.append(dt, dd, i); d.appendChild(x); });
    return d;
  }
  function tile(label, value, note) { const t = el("div", "tile1"); t.append(el("span", "", label), el("b", "", value), el("small", "", note || "")); return t; }
  function section(title, sub) { const s = el("section", "sec"), h = el("div", "sec-head"), h2 = el("h2", "", title); h.appendChild(h2); s.appendChild(h); if (sub) s.appendChild(el("p", "sub", sub)); s.head = h; return s; }
  /* Are you sure? Shown in place, under the button */
  function confirmBox(text, yes, no, act) {
    const b = el("div", "ask"), r = el("div", "btns"), m = el("p", "msg"); b.appendChild(el("p", "", text)); m.setAttribute("role", "status");
    r.append(btn(yes, "danger small", async (x) => { x.disabled = true; try { await act(); b.remove(); } catch (e) { x.disabled = false; m.className = "msg bad"; m.textContent = (window.BJClass ? window.BJClass.describe(e) : "") || "Something went wrong. Please try again"; } }), btn(no, "ghost small", () => b.remove()));
    b.append(r, m); return b;
  }
  async function copy(text, msg, done) {
    try { await navigator.clipboard.writeText(text); msg.className = "msg ok"; msg.textContent = done; }
    catch (e) { msg.className = "msg"; msg.textContent = text; }
  }
  window.BJDash = { el, plural, when, clock, link, btn, zh, bars, table, meters, tile, section, confirmBox, copy, showTip, hideTip, midnight };
})();
