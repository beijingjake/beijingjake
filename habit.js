/* Beijing Jake: the week in flowers, your rank and today's date, for the Word Driller and the dashboard.
   小红花 xiǎo hóng huā, a little red flower, for a day with ten answers. Five in a week make a big one, 大红花 dà hóng huā */
(function () {
  "use strict";
  const X = window.BJFx, St = window.BJStats, DAILY = St.DAILY, FLOWERS = St.FLOWERS, RANKS = St.RANKS;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const plural = (n, one, many) => n.toLocaleString("en-GB") + " " + (n === 1 ? one : many || one + "s");
  function numbers(progress, cleared) {
    const days = St.days(progress), week = St.week(days), today = week.find(d => d.today), n = today ? today.n : 0, flowers = week.filter(d => d.n >= DAILY).length, all = [...days.values()].filter(d => d.n >= DAILY).length, k = St.known(cleared).size, r = St.rankAt(k);
    return { n, week, flowers, all, known: k, rank: RANKS[r], next: RANKS[r + 1] || null, r };
  }
  /* 12月22日 星期二, and how to say it */
  const NUM = ["", "yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"], WD = [["日", "rì"], ["一", "yī"], ["二", "èr"], ["三", "sān"], ["四", "sì"], ["五", "wǔ"], ["六", "liù"]];
  const say = (n) => { const t = Math.floor(n / 10), u = n % 10; return (t > 1 ? NUM[t] : "") + (t ? "shí" : "") + (u ? (t && u === 2 ? "'" : "") + NUM[u] : ""); };
  function dateText(d) { d = d || new Date(); const m = d.getMonth() + 1, w = WD[d.getDay()]; return { zh: m + "月" + d.getDate() + "日 星期" + w[0], py: say(m) + " yuè " + say(d.getDate()) + " rì, xīngqī" + (d.getDay() === 2 ? "'" : "") + w[1], en: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) }; }

  function weekRow(num) {
    const ul = el("ul", "week-f"), NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    num.week.forEach((d, i) => {
      const won = d.n >= DAILY, li = el("li", [won ? "won" : d.n ? "some" : "", d.today ? "now" : "", d.future ? "future" : ""].filter(Boolean).join(" ")), c = el("i"); c.setAttribute("aria-hidden", "true");
      if (won) { const f = X.flower(); c.appendChild(f); }
      li.setAttribute("aria-label", NAMES[i] + ": " + (won ? "a flower" : d.n ? plural(d.n, "answer") : d.future ? "still to come" : "nothing")); const t = el("span", "", d.label); t.setAttribute("aria-hidden", "true"); li.append(c, t); ul.appendChild(li);
    });
    return ul;
  }
  const zhPy = (zh, py) => { const s = el("span"), z = el("span", "zh", zh); z.lang = "zh-CN"; s.append(z, " " + py); return s; };
  function weekNote(num) {
    const p = el("p", "week-note"), left = FLOWERS - num.flowers;
    if (left <= 0) p.append("A big red flower this week, ", zhPy("大红花", "dà hóng huā"));
    else p.append(num.flowers ? plural(num.flowers, "flower") + " this week. " : "Ten answers a day is a flower, ", num.flowers ? left + " more for the big one" : zhPy("小红花", "xiǎo hóng huā"), num.flowers ? "" : ". Five in a week is a big one");
    return p;
  }
  function rankBox(num) {
    const d = el("div", "rank"), b = el("b"), z = el("span", "zh", num.rank.zh); z.lang = "zh-CN"; b.append(z, " " + num.rank.py); d.append(b);
    d.append(el("p", "", plural(num.known, "word") + " known. " + (num.next ? (num.next.at - num.known).toLocaleString("en-GB") + " more to " : ""))); if (num.next) d.lastChild.append(zhPy(num.next.zh, num.next.py));
    d.title = num.rank.what; return d;
  }

  /* every rank, from the top down, with the carp on the step you've reached */
  function ladder(num) {
    const ol = el("ol", "ladder");
    RANKS.slice().reverse().forEach((r, i) => { const at = RANKS.length - 1 - i, li = el("li", at === num.r ? "here" : at < num.r ? "got" : ""), pic = el("span"), t = el("span"), b = el("b"); if (at === num.r && window.BJCarp) pic.append(window.BJCarp.svg("carp")); b.append(zhPy(r.zh, r.py)); t.append(b, el("br"), r.what); t.lastChild.textContent = r.what; li.append(pic, t, el("span", "n", r.at ? plural(r.at, "word") : "The start")); if (at === num.r) li.setAttribute("aria-current", "step"); ol.append(li); });
    return ol;
  }
  window.BJHabit = { numbers, weekRow, weekNote, rankBox, ladder, dateText, zhPy };
})();
