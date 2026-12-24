/* everything in tr/ → the site's lang folder: xx.js, xx-words.js, xx-idioms.json, xx-places.json. node tools/lang/build.js. See README.txt */
const fs = require("fs"), vm = require("vm"), { execSync } = require("child_process"); const D = __dirname + "/", L = ["fr", "es", "de"], say = []; const read = (f) => fs.readFileSync(D + f, "utf8").split("\n").filter(l => l.trim());
/* ---- the way each language writes things ---- */
const NB = "\u00a0", NN = "\u202f"; const web = /https?:|\/\/|@/;
const tidy = {
  fr: (s) => s.replace(/'/g, "’").replace(/[ \u00a0]+([!?;»])/g, NN + "$1").replace(/([^\s\u202f\u00a0!?«({\[/])([!?;])/g, (m, a, b, i, t) => web.test(t) || /&#?\w*$/.test(t.slice(0, i + 1)) ? m : a + NN + b).replace(/ :/g, NB + ":").replace(/« /g, "«" + NN).replace(/ %/g, NB + "%").replace(/(\d) (\d{3})/g, "$1" + NN + "$2"),
  es: (s) => s.replace(/'/g, "’"), de: (s) => s.replace(/'/g, "’") };
/* ---- the lines ---- */
const F = JSON.parse(fs.readFileSync(D + "frozen.json", "utf8")), lines = L.map(() => new Map()); const bar = (s) => s.replace(/¦/g, "|"); const holes = (s) => (s.match(/\{\w\}/g) || []).sort().join("");
const put = (en, tr, from) => tr.slice(0, 3).forEach((s, i) => { s = bar(s); if (holes(en) !== holes(s)) say.push(L[i] + " gaps differ (" + from + "): " + en + " → " + s); if (/[—]/.test(s)) say.push(L[i] + " long dash: " + s); lines[i].set(en, tidy[L[i]](s)); });
fs.readdirSync(D + "tr").filter(f => /^\d+\.txt$/.test(f)).sort().forEach(f => read("tr/" + f).forEach(l => { const a = l.split("|"), n = +a[0]; if (!F[n]) { say.push("no line " + a[0]); return; } put(F[n].s, a.slice(1), f + ":" + n); }));
fs.readdirSync(D + "tr").filter(f => /^more\d*\.txt$/.test(f)).sort().forEach(f => read("tr/" + f).forEach(l => { const a = l.split("|"); put(bar(a[0]), a.slice(1), f); }));
/* ---- lines that end with something extra now and then: one without it ---- */
lines.forEach(M => [...M].forEach(([k, v]) => { const a = /^(.*\{\w\})(\{\w\})$/.exec(k); if (a && v.includes(a[2]) && !M.has(a[1])) M.set(a[1], v.replace(a[2], "")); }));
/* ---- the words ---- */
const W = JSON.parse(fs.readFileSync(D + "wlist.json", "utf8")), gl = L.map(() => ({})), byZh = L.map(() => ({})); fs.readdirSync(D + "tr").filter(f => /^w\d+\.txt$/.test(f)).sort().forEach(f => read("tr/" + f).forEach(l => { const a = l.split("|"), w = W[+a[0]]; a.slice(1, 4).forEach((s, i) => { gl[i][w.zh + "|" + w.py] = tidy[L[i]](s); byZh[i][w.zh] = tidy[L[i]](s); }); }));
const O = JSON.parse(fs.readFileSync(D + "other-frozen.json", "utf8")), notes = L.map(() => ({})), litOf = {}; for (const [f, k] of [["ex", "ex"], ["lit", "lit"], ["tip", "tip"]]) if (fs.existsSync(D + "tr/" + f + ".txt")) read("tr/" + f + ".txt").forEach(l => { const a = l.split("|"), en = O[k][+a[0]]; if (!en) { say.push("no " + f + " " + a[0]); return; } a.slice(1, 4).forEach((s, i) => { notes[i][en] = tidy[L[i]](s); }); });
/* ---- the daily idioms ---- */
const I = JSON.parse(fs.readFileSync(D + "idioms.json", "utf8")), idi = L.map(() => ({})); read("tr/idioms.txt").forEach(l => { const a = l.split("|"), r = I[+a[0]]; a.slice(1, 4).forEach((s, i) => { const lit = notes[i][r[1]], mean = byZh[i][r[0]]; if (!lit || !mean) say.push("idiom " + r[0] + " has no " + (lit ? "meaning" : "literal")); if (s.split("/").length !== r[3].length) say.push("idiom " + r[0] + " " + L[i] + " " + s); idi[i][r[0]] = [lit, mean, tidy[L[i]](s.replace(/\//g, "|"))]; }); });
execSync("node places-build.js", { cwd: D }); const out = D + "out/"; fs.mkdirSync(out, { recursive: true });
L.forEach((l, i) => {
  const head = "/* " + ({ fr: "français", es: "español", de: "Deutsch" })[l] + ". Made by tools/lang/build.js, so change it there */\n", o = {}; [...lines[i]].forEach(([k, v]) => { if (k !== v) o[k] = v; }); const same = [...lines[i]].filter(([k, v]) => k === v).map(x => x[0]); same.forEach(k => { o[k] = k; });
  fs.writeFileSync(out + l + ".js", head + "window.BJ_LINES = " + JSON.stringify(o) + ";\n"); fs.writeFileSync(out + l + "-words.js", head + "window.BJ_GLOSS = " + JSON.stringify(gl[i]) + ";\nwindow.BJ_NOTES = " + JSON.stringify(notes[i]) + ";\n"); fs.writeFileSync(out + l + "-idioms.json", JSON.stringify(idi[i]));
  const P = JSON.parse(fs.readFileSync(out + l + "-places.json", "utf8")); Object.keys(P).forEach(k => { P[k] = tidy[l](P[k]); }); fs.writeFileSync(out + l + "-places.json", JSON.stringify(P));
  console.log(l, Object.keys(o).length, "lines", Object.keys(gl[i]).length, "words", Object.keys(notes[i]).length, "notes", Object.keys(idi[i]).length, "idioms", Object.keys(P).length, "places;", ["", "-words"].map(x => Math.round(fs.statSync(out + l + x + ".js").size / 1024) + " KB").join(" + "));
});
if (say.length) console.log(say.length + " to look at:\n" + say.slice(0, 60).join("\n")); const to = D + "../../lang/"; fs.mkdirSync(to, { recursive: true }); fs.readdirSync(out).forEach(f => fs.copyFileSync(out + f, to + f)); fs.rmSync(out, { recursive: true }); console.log("in the lang folder");
