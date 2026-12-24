/* "Spotted a mistake?" A line on every test that opens into a box. What's typed goes to Jake's inbox (tellJake in account.js), with the word it was about and the language it was in.
   No log-in, and nothing that says who sent it.
   BJOops(() => ({ Where: "Word Driller, HSK 2", Word: "注意 zhùyì", Says: "to pay attention" }))   → something to put on the page */
(function () {
  "use strict";
  if (window.BJOops) return;
  const KEY = "bj-oops", VER = (/\?v=(\d+)$/.exec((document.currentScript || {}).src || "") || [])[1] || "", el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  /* twenty a day from one device is plenty */
  const room = () => { try { const d = new Date().toDateString(), a = JSON.parse(localStorage.getItem(KEY)) || []; const n = a[0] === d ? a[1] : 0; if (n >= 20) return false; localStorage.setItem(KEY, JSON.stringify([d, n + 1])); } catch (e) {} return true; };
  window.BJOops = function (about) {
    const box = el("div", "oops"), ask = el("button", "", "Spotted a mistake?"); ask.type = "button"; box.appendChild(ask);
    ask.addEventListener("click", () => {
      const f = el("form"), l = el("label", "", "What's wrong with it?"), i = el("textarea"), b = el("button", "btn small", "Send"), no = el("p", "oops-no"), id = "oops-" + Math.random().toString(36).slice(2, 7);
      i.id = l.htmlFor = id; i.rows = 2; i.maxLength = 400; i.placeholder = "A wrong meaning, a wrong translation, a wrong sound"; b.type = "submit"; no.setAttribute("role", "status"); f.append(l, i, b, no);
      ["keydown", "keyup", "keypress"].forEach(k => f.addEventListener(k, (e) => e.stopPropagation()));   /* the Word Driller listens for Enter, Y, N and the numbers */
      f.addEventListener("submit", async (e) => {
        e.preventDefault(); const said = i.value.trim(); if (!said) { i.focus(); return; } b.disabled = true; no.textContent = "";
        const S = window.BJSync, ok = !room() || !!(S && S.tellJake && await S.tellJake("Somebody's spotted a mistake", Object.assign({ "What's wrong": said }, about() || {}, { "Language": (window.BJLang && window.BJLang.ALL[window.BJLang.id]) || "English", "Version": VER, "Page": location.href.slice(0, 200) })));
        if (ok) { const t = el("p", "", "Thank you. I'll have a look at it"); t.setAttribute("role", "status"); box.replaceChildren(t); } else { b.disabled = false; no.textContent = "That didn't get through"; }
      });
      box.replaceChildren(f); i.focus({ preventScroll: true }); f.scrollIntoView({ block: "nearest" });
    });
    return box;
  };
  const css = el("style"); css.textContent = ".oops{margin:16px 0 4px;text-align:start}.oops>button{all:unset;cursor:pointer;font-size:15px;line-height:1.4;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;padding:6px 0}.oops>button:focus-visible{outline:2px solid currentColor;outline-offset:3px}.oops form{display:grid;gap:8px;justify-items:start}.oops label{font-weight:700;font-size:16px}.oops textarea{box-sizing:border-box;width:100%;height:72px;min-height:0;font:inherit;font-size:16px;line-height:1.4;padding:9px 11px;border:1.5px solid currentColor;border-radius:3px;background:transparent;color:inherit;resize:vertical}.oops textarea::placeholder{color:inherit;opacity:.72}.oops p{margin:0;font-size:15px}.oops-no:empty{display:none}"; document.head.appendChild(css);
})();
