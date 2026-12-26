/* Arabic reads from right to left, so everything with a left and a right in it needs swapping over. This works that out from the styles and writes it at the end of each one, between two markers.
   node tools/lang/rtl.js   after changing any style (needs: npm i --no-save postcss rtlcss). It only ever applies inside html[dir=rtl], so nobody else sees any difference.
   What stays the way round it is: the game itself, the carp's river, characters and pinyin, and pictures */
const fs = require("fs"), path = require("path"), S = path.resolve(__dirname, "../.."), postcss = require("postcss"), rtlcss = require("rtlcss");
const A = "/* right to left: made by tools/lang/rtl.js, so change it there */", Z = "/* end of right to left */";
const STAY = /\.(river|carp|racers|rrs|rr|plc|stage|hero|sign|pop|banner|flash|coach|wipe|tzg|boxed|poster|poster-t|cover|cover-in|cover-art|label|st-trail|hud|petals|gp|sc-pg|wr-row|vs-t|bjd|volume|sc-range|notice-in)\b|canvas|::-webkit-slider|::-moz-range/;
/* padding: 1px 2px 3px 4px becomes a left and a right and nothing else. If the whole of it were written again, it'd overrule whatever a later style says about the top and the bottom */
const four = (v) => { const o = []; let k = 0, w = ""; for (const c of v.trim() + " ") { if (c === "(") k++; if (c === ")") k--; if (c === " " && !k) { if (w) o.push(w); w = ""; } else w += c; } return o.length === 4 ? o : null; }, SIDES = { padding: ["padding-right", "padding-left"], margin: ["margin-right", "margin-left"], inset: ["right", "left"] };
const RESET = { left: "auto", right: "auto", "margin-left": "0", "margin-right": "0", "padding-left": "0", "padding-right": "0", "border-left": "0", "border-right": "0" };
const inRTL = (sel) => /^(html|:root)(?![\w-])/.test(sel) ? sel.replace(/^(html|:root)/, '$1[dir="rtl"]') : '[dir="rtl"] ' + sel;
const flip = (css) => {
  const was = postcss.parse(css), now = postcss.parse(rtlcss.process(css, { autoRename: false, processUrls: false })), out = postcss.root(); const A1 = [], B1 = []; was.walkRules(r => A1.push(r)); now.walkRules(r => B1.push(r)); if (A1.length !== B1.length) throw new Error("the rules don't match up");
  A1.forEach((r, i) => {
    if (r.parent.type === "atrule" && /keyframes/.test(r.parent.name)) return; const sels = r.selectors.filter(s => !STAY.test(s) && !/\[dir/.test(s)); if (!sels.length) return; const a = r.nodes.filter(n => n.type === "decl"), b = B1[i].nodes.filter(n => n.type === "decl"), d = [], has = new Set(a.map(x => x.prop)), gets = new Set(b.map(x => x.prop));
    a.forEach((x, j) => { const y = b[j]; if (!y || x.prop === y.prop && x.value === y.value) return; if (x.prop !== y.prop && RESET[x.prop] && !gets.has(x.prop)) d.push([x.prop, RESET[x.prop], x.important]); const v = SIDES[y.prop] && x.prop === y.prop && four(y.value); if (v) d.push([SIDES[y.prop][0], v[1], y.important], [SIDES[y.prop][1], v[3], y.important]); else d.push([y.prop, y.value, y.important]); }); if (!d.length) return;
    let at = out; const up = []; for (let p = r.parent; p && p.type === "atrule"; p = p.parent) up.unshift(p); up.forEach(p => { const l = at.last; if (l && l.type === "atrule" && l.name === p.name && l.params === p.params) at = l; else { const n = postcss.atRule({ name: p.name, params: p.params }); at.append(n); at = n; } });
    at.append(postcss.rule({ selector: sels.map(inRTL).join(", ") }).append(...d.map(([prop, value, important]) => postcss.decl({ prop, value, important }))));
  });
  return out.toString().replace(/\s*\n\s*/g, " ").replace(/\}\s*(?=@media|\[dir|html\[dir)/g, "}\n").trim();
};
const done = (css) => { const i = css.indexOf(A), base = (i < 0 ? css : css.slice(0, i)).replace(/\s+$/, ""), r = flip(base); return base + "\n" + (r ? A + "\n" + r + "\n" + Z + "\n" : ""); };
let n = 0; for (const f of ["style.css", "run.css", "dash.css", "drill/drill.css"]) { const p = path.join(S, f), s = fs.readFileSync(p, "utf8"), t = done(s); if (t !== s) fs.writeFileSync(p, t); n += t.length - (t.indexOf(A) < 0 ? t.length : t.indexOf(A)); }
for (const f of fs.readdirSync(S).filter(f => /\.html$/.test(f) && f !== "numbers.html" && f !== "play.html")) { const p = path.join(S, f), s = fs.readFileSync(p, "utf8"), t = s.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, z) => a + done(css) + z); if (t !== s) { fs.writeFileSync(p, t); console.log(f); } }
console.log(Math.round(n / 1024 * 10) / 10 + " KB in the style files");
