/* The cards that go with shared links: see README.txt. node tools/cards/make.js <port> [only these,and these] */
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../..") + "/", PORT = process.argv[2] || 8798, ONLY = (process.argv[3] || "").split(",").filter(Boolean), CUT = "1";
const { chromium } = (() => { for (const p of ["playwright", "/home/claude/.npm-global/lib/node_modules/playwright"]) try { return require(p); } catch (e) {} throw new Error("npm install playwright first"); })();
const DARE = "I challenge you to a race about ", GEO = { capitals: ["caps", "capital cities", "Capital cities"], outlines: ["lines", "countries by their outline", "Outlines"], flags: ["flags", "flags", "Flags"] };
/* the question on each picture. A good one looks easy and isn't. The right answer's never given away */
const ASK = {
  geography: ["The capital of Brazil?", "Rio de Janeiro", "Sao Paulo", "Brasilia", "Salvador"],
  capitals: ["The capital of Canada?", "Toronto", "Ottawa", "Montreal", "Vancouver"], "capitals-1": ["The capital of Australia?", "Sydney", "Melbourne", "Canberra", "Perth"], "capitals-2": ["The capital of Turkey?", "Istanbul", "Izmir", "Antalya", "Ankara"], "capitals-3": ["The capital of Morocco?", "Casablanca", "Rabat", "Marrakesh", "Fez"], "capitals-4": ["The capital of Nigeria?", "Lagos", "Kano", "Abuja", "Ibadan"], "capitals-5": ["The capital of Tanzania?", "Dodoma", "Dar es Salaam", "Arusha", "Zanzibar City"],
  outlines: ["#is", "Ireland", "Cuba", "Iceland", "Estonia"], "outlines-1": ["#no", "Sweden", "Norway", "Chile", "Finland"], "outlines-2": ["#th", "Myanmar", "Laos", "Malaysia", "Thailand"], "outlines-3": ["#mn", "Kazakhstan", "Mongolia", "Turkey", "Iran"], "outlines-4": null, "outlines-5": null,
  flags: ["#nz", "Australia", "New Zealand", "Fiji", "Tuvalu"], "flags-1": ["#ie", "Italy", "India", "Ivory Coast", "Ireland"], "flags-2": ["#id", "Poland", "Singapore", "Indonesia", "Austria"], "flags-3": ["#si", "Slovakia", "Slovenia", "Croatia", "Serbia"], "flags-4": ["#td", "Andorra", "Belgium", "Moldova", "Chad"], "flags-5": ["#ml", "Senegal", "Mali", "Guinea", "Cameroon"]
};
/* the same for the Word Driller: a word, its pinyin, what it means, then two things it doesn't */
const PICK = { "everyday-slang-with-care": ["我靠", "wǒ kào", "bloody hell", "awesome", "see you later"], "everyday-body-and-bathroom": ["头疼", "tóu téng", "headache", "toilet", "tired"], "holy-night-1-lines": ["圣善夜", "Shèng shàn yè", "O Holy Night", "Silent Night", "Jingle Bells"], "everyday-where-you-re-from": ["英国人", "Yīngguó rén", "British person", "American person", "English teacher"], "everyday-on-the-phone": ["喂", "wéi", "hello?", "goodbye", "wait a moment"], "chengyu-videos": ["对牛弹琴", "duì niú tán qín", "Wasting your words", "Practice makes perfect", "Love at first sight"] };
/* questions picked by hand, where the one it would pick isn't the one to send: which of its four doors to ask about */
const RATHER = { "new-4": "不行", "everyday-body-and-bathroom": "头疼", "aqa-h-social-issues": "中药", "aqa-h-global-issues": "洪水", "aqa-f-global-issues": "环境" };
const HID = [["?"], ["?"], ["?"], ["?"]], low = (s) => /^(HSK|AQA|GCSE|O Holy|A-level|I['’ ])/.test(s) ? s : s[0].toLowerCase() + s.slice(1), RUN7 = "Seven countries, four doors each and a hungry tiger right behind you. Tap to run", RUN8 = "Eight words, four doors each and a hungry tiger right behind you. Tap to run";
const part = (s) => s.replace(/ (\d)$/, ", part $1").replace(/ in Chinese-speaking countries\/communities$/, "");
/* what a list's called in the middle of a sentence */
const about = (m) => m.id === "hsk-1-3" ? "HSK 1 to 3 Chinese" : /^hsk-\d$/.test(m.id) ? m.title + " Chinese" : m.id === "chengyu-videos" ? "Chinese idioms" : m.group === "holy-night" ? "O Holy Night in Chinese, " + low(m.title) : m.group === "community" ? "Chinese: " + m.title : m.group.startsWith("gcse") ? "GCSE Chinese: " + low(part(m.title)) + (m.tier ? ", " + m.tier : "") : m.group === "everyday" ? "everyday Chinese: " + low(m.title) : "Chinese: " + low(m.title);
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--mute-audio", "--no-proxy-server"] }), c = await b.newContext({ viewport: { width: 600, height: 315 }, deviceScaleFactor: 2, serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", e => console.log("ERR", e.message.slice(0, 200)));
  await p.route(u => u.hostname !== "localhost", r => r.abort()); await p.goto("http://localhost:" + PORT + "/run", { waitUntil: "load" }); await p.waitForTimeout(1200); await p.evaluate(() => BJRun.load());
  const looks = await p.evaluate(() => BJRun3D.LEVELS), who = await p.evaluate(() => BJCast.ORDER.map(x => x[0]).filter(x => x !== "tiger" && x !== "dragon"));
  /* ---- Door Run: every test there is ---- */
  const L = [], add = (page, hash, say, tag, desc, q) => L.push({ page, hash, title: say, tag, desc, q });
  add("geography", "geography", DARE + "geography", "Geography", "Capitals, outlines and flags, with a hungry tiger right behind you. Pick your level", { ask: ASK.geography });
  for (const g in GEO) { add(g, g, DARE + GEO[g][1], GEO[g][2], "Five levels, four doors each time and a hungry tiger right behind you. Pick your level", { geo: GEO[g][0], ask: ASK[g] }); for (let n = 1; n < 6; n++) add(g + "-" + n, g + "-" + n, DARE + GEO[g][1] + ", level " + n, GEO[g][2] + ", level " + n, RUN7, { geo: GEO[g][0], level: n, ask: ASK[g + "-" + n] }); }
  const names = await p.evaluate(() => BJRun.NEW.map((x, i) => BJ_LEVELS[i].name)); names.slice(0, 8).forEach((n, i) => add("new-" + (i + 1), "new-" + (i + 1), DARE + (i ? "Chinese: " + low(part(n)) : "your first eight Chinese words"), i ? "Chinese: " + low(part(n)) : "Your first eight Chinese words", RUN8, { level: i }));
  add("today", "today", "I challenge you to today's Door Run", "Today's eight doors", "The same eight doors for everybody, new every day. Tap to run", { ask: ["Which door?"], doors: HID }); add("everyday", "everyday", DARE + "everyday Chinese", "Everyday Chinese", "How many levels can you get before the tiger has you for dinner? Tap to run", { level: 0 });
  add("race", "", "I challenge you to a race in Chinese", "A race in Chinese", RUN8, { ask: ["Can you outrun me?"], doors: HID }); add("my-words", "", DARE + "my own words", "My own Chinese words", RUN8, { ask: ["Can you outrun me?"], doors: HID }); add("my-quiz", "", "I challenge you to my quiz", "My own quiz", "Four doors for every question and a hungry tiger right behind you. Tap to join", { ask: ["Can you outrun me?"], doors: HID });
  const mods = await p.evaluate(() => BJ_MODULES.filter(m => !m.hidden && !m.all).map(m => ({ id: m.id, group: m.group, title: m.title, n: (m.words || []).length, tier: /-f-/.test(m.id) ? "Foundation" : /-h-/.test(m.id) ? "Higher" : "" }))), run = await p.evaluate(async (l) => { const o = []; for (const id of l) try { const s = await BJRun.source("mod:" + id); if (s.words.length > 3) o.push(id); } catch (e) {} return o; }, mods.map(m => m.id)); mods.filter(m => run.includes(m.id)).forEach(m => { const a = about(m); add(m.id, "m=" + m.id, DARE + a, a[0].toUpperCase() + a.slice(1), "How many levels can you get before the tiger has you for dinner? Tap to run", { mod: m.id }); });
  /* ---- the questions about words come from the game itself, so the wrong doors are ones it would really use ---- */
  const seed = (s) => [...s].reduce((n, x) => (n * 33 + x.charCodeAt(0)) >>> 0, 7);
  for (const x of L) { if (x.q.doors || x.q.ask) continue; x.q = Object.assign(x.q, await p.evaluate(async ([q, seed, rather]) => {
    if (q.geo) { const g = await BJRun.geo(), d = await g.get(q.geo), l = d.LEVELS[q.level - 1].map(c => d.make(c)).filter(m => m.w.text.length < 13 && m.wrong.filter(w => w.text.length < 13).length > 2), m = l[seed % l.length], doors = [m.w].concat(m.wrong.filter(w => w.text.length < 13).slice(0, 3)); return { pic: m.w.pic, ask: ["#" + m.w.pic].concat(doors.slice(1, 3).concat(m.w, doors[3]).map(w => w.text)) }; }
    const o = q.mod ? await BJRun.source("mod:" + q.mod) : { words: BJRun.NEW[q.level], pool: BJRun.NEW[q.level] }; let best = null; for (let k = 0; k < 60; k++) { const ds = BJRun.doorsFor(o, 8, seed + k * 101); ds.forEach(d => { const z = d.doors.map(w => [...w.zh.split("/")[0]].length), e = d.w.en, bad = d.doors.some(w => /[(（…/~A-Za-z]/.test(w.zh)) || /[()（）/]/.test(e); const cost = (bad ? 50 : 0) + Math.max(0, e.length - 13) * 2 + Math.max(0, Math.max(...z) - 4) * 9 + Math.max(0, 3 - e.length) * 9 + (new Set(d.doors.map(w => w.zh)).size < 4 ? 99 : 0) + k * .02; if (!best || cost < best.cost) best = { cost, d }; }); } const d = best.d; if (rather) { const w = d.doors.find(x => x.zh === rather); if (w) d.w = w; } return { ask: [d.w.en], doors: d.doors.map(w => [w.zh.split("/")[0], w.py.split("/")[0].trim()]), right: d.right };
  }, [x.q, seed(x.page), RATHER[x.page] || ""])); }
  L.forEach((x, i) => { x.look = looks[i % looks.length]; x.who = who[seed(x.page) % who.length]; const q = x.q, pic = q.ask[0][0] === "#" ? [q.geo, q.ask[0].slice(1)] : null; x.draw = { tag: x.tag, pic, ask: pic ? "" : q.ask[0], doors: q.doors || q.ask.slice(1).map(t => [t]) }; });
  const ids = new Set([...fs.readFileSync(ROOT + "drill/modules.js", "utf8").matchAll(/"id":\s*"([a-z0-9-]+)"/g)].map(m => m[1])), pages = new Set(L.map(x => x.page)), cards = L.map(x => ({ page: x.page, hash: x.hash, title: x.title, tag: x.tag, desc: x.desc, img: "img/c/" + x.page + "-" + CUT + ".jpg", alt: x.tag + ". " + (x.draw.pic ? x.draw.pic[0] === "flags" ? "Whose flag is this?" : "Which country is this?" : x.draw.ask) + (x.draw.doors[0][0] === "?" ? "" : " Four doors: " + x.draw.doors.map(d => d.join(" ")).join(", ")) }));
  fs.writeFileSync(__dirname + "/list.json", '{"cards":[\n' + cards.map(x => JSON.stringify(x)).join(",\n") + '\n],"none":' + JSON.stringify([...ids].filter(x => !pages.has(x))) + "}\n"); console.log(L.length, "cards for Door Run");
  if (ONLY[0] === "list") { L.forEach(x => console.log(x.page, "|", x.title, "|", x.draw.pic ? x.draw.pic.join(" ") : x.draw.ask, "|", x.draw.doors.map(d => d.join(" ")).join(" / "))); await b.close(); return; }
  /* ---- the pictures ---- */
  const C = require("./card"); await p.evaluate(() => { const i = BJRun.idle(); if (i) i.stop(); document.body.innerHTML = '<div id="st"><canvas id="bk"></canvas><canvas id="fr"></canvas></div>'; }); await p.addStyleTag({ content: C.css }); await p.evaluate(C.page); fs.mkdirSync(ROOT + "img/c", { recursive: true });
  const by = new Map(); L.filter(x => !ONLY.length || ONLY.includes(x.page)).forEach(x => { const k = x.look + " " + x.who; by.set(k, (by.get(k) || []).concat(x)); }); let n = 0, size = 0; for (const [k, l] of by) { await p.evaluate(([a, w]) => scene(a, w), k.split(" ")); for (const x of l) { const r = await p.evaluate((o) => draw(o), x.draw); if (r.over.length) console.log("too long for its door:", x.page, r.over); await p.waitForTimeout(60); const f = ROOT + "img/c/" + x.page + "-" + CUT + ".jpg"; await p.screenshot({ path: f, type: "jpeg", quality: 74 }); size += fs.statSync(f).size; n++; } } console.log(n, "pictures,", Math.round(size / 1e4) / 100, "MB"); 
  /* ---- the Word Driller: a page and a picture for every list, at beijingjake.co.uk/test/hsk-2 ---- */
  if (!ONLY.length || ONLY.includes("tests")) {
    await p.goto("http://localhost:" + PORT + "/about", { waitUntil: "load" }); await p.addScriptTag({ url: "http://localhost:" + PORT + "/drill/modules.js" }); await p.evaluate(() => { document.body.innerHTML = '<div id="st"></div>'; }); await p.addStyleTag({ content: C.css2 }); await p.evaluate(C.page2); fs.mkdirSync(ROOT + "img/t", { recursive: true }); fs.rmSync(ROOT + "test", { recursive: true, force: true }); fs.mkdirSync(ROOT + "test");
    const T = await p.evaluate(() => BJ_MODULES.filter(m => !m.hidden).map(m => { const ms = m.all ? BJ_MODULES.filter(x => x.group === m.group && !x.all && !x.hidden) : [m], ws = ms.flatMap(x => x.words || []); return { id: m.id, group: m.group, title: m.title, all: !!m.all, n: new Set(ws.map(w => w[0])).size, tier: /-f-/.test(m.id) ? "Foundation" : /-h-/.test(m.id) ? "Higher" : "", ws: ws.map(w => w.slice(0, 3)) }; }).filter(m => m.n)); let k = 0, kb = 0;
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), first = (e) => e.replace(/\s*\([^)]*\)/g, "").split(/[;,]/)[0].trim();
    for (const m of T) {
      const what = m.all ? m.group === "everyday" ? "everyday Chinese" : "all the GCSE words" : about(m), tag = what[0].toUpperCase() + what.slice(1), R = seed(m.id), good = m.ws.filter(w => { const n = [...w[0]].length; return n > 1 && n < 5 && !/[(（…/~A-Za-z，？！。]/.test(w[0]) && first(w[2]).length > 2 && first(w[2]).length < 24; }), fine = good.length > 2 ? good : m.ws.filter(w => first(w[2]).length < 40), q = PICK[m.id] || fine[R % fine.length], more = T.filter(x => x.group === m.group && !x.all).flatMap(x => x.ws), rest = (m.ws.length < 7 && !PICK[m.id] ? m.ws.concat(more) : PICK[m.id] ? PICK[m.id].slice(3).map(e => ["", "", e]) : m.ws).filter(w => w[0] !== q[0] && first(w[2]) !== first(q[2]) && first(w[2]).length < 28 && first(w[2]).length > 2), two = [], from = PICK[m.id] ? 0 : (R >>> 3) % Math.max(1, rest.length); for (let i = 0; i < rest.length && two.length < 2; i++) { const w = rest[(from + i * 7) % rest.length] || rest[i]; if (!two.some(x => first(x[2]) === first(w[2]))) two.push(w); } if (two.length < 2) rest.forEach(w => { if (two.length < 2 && !two.some(x => first(x[2]) === first(w[2]))) two.push(w); }); const opts = two.map(w => first(w[2])); opts.splice(R % (opts.length + 1), 0, first(q[2]));
      const sy = q[1].trim().split(/[\s]+/), han = [...q[0]].filter(c => /\p{Script=Han}/u.test(c)); const r = await p.evaluate((o) => draw2(o), { tag, zh: han.slice(0, 6), py: q[1], opts }); await p.waitForTimeout(40); const f = "img/t/" + m.id + "-" + CUT + ".jpg"; await p.screenshot({ path: ROOT + f, type: "jpeg", quality: 80 }); kb += fs.statSync(ROOT + f).size; k++; if (ONLY[1] === "say") console.log(m.id, "|", what, "|", q[0], q[1], "|", opts.join(" / "));
      const url = "https://beijingjake.co.uk/test/" + m.id, title = "I challenge you to a test on " + what, desc = (m.n > 1 ? m.n + " words" : "1 word") + " in Beijing Jake's Word Driller. It's free and you don't have to log in. Tap to start", alt = tag + ". What does " + q[0] + " " + q[1] + " mean? " + opts.join(", ");
      fs.writeFileSync(ROOT + "test/" + m.id + ".html", `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Beijing Jake">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://beijingjake.co.uk/${f}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="192x192" href="../icons/icon-192.png">
<script>
/* made by tools/cards/make.js. People go straight on to the test. Whatever reads this page to make the picture in a message isn't looking at it, so it stays here and finds the right words */
(function () { var to = "../drill/" + location.search + (location.hash || "#${m.id}"), go = function () { location.replace(to); }, see = function () { if (document.visibilityState === "visible") requestAnimationFrame(function () { requestAnimationFrame(go); }); }; document.addEventListener("visibilitychange", see); see(); })();
</script>
</head>
<body style="font:600 20px/1.4 system-ui,sans-serif;text-align:center;padding:18vh 20px;color:#14234a">
<p>${esc(title)}</p>
<p><a href="../drill/#${m.id}">Start</a></p>
</body>
</html>
`);
    } console.log(k, "tests for the Word Driller,", Math.round(kb / 1e4) / 100, "MB");
  }
  await b.close();
})().catch(e => { console.log("BROKE", e.message.slice(0, 900)); process.exit(1); });
