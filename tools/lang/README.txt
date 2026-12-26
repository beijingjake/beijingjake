THE SITE IN OTHER LANGUAGES

What people see is in lang/ (fr, es, de, ko, it, ru and ar .js, and the -words, -idioms and -places files that go with them). It's made from here, so never edit it by hand.
lang.js, in the main folder, does the translating on the page. The note at the top of it says how.

To change how something's said
  Find it in tr/ and change it, then: node tools/lang/build.js
  French, Spanish and German share the files in tr/ itself:
  01.txt to 09.txt    the site's lines: number|French|Spanish|German. The number's the place in frozen.json, which has the English and where it's used
  more1.txt …         the ones that came later: English|French|Spanish|German
  w01.txt to w10.txt  the words' meanings: number|French|Spanish|German. The number's the place in wlist.json
  ex.txt lit.txt tip.txt  example sentences, literal meanings and memory tips, by their place in other-frozen.json
  idioms.txt          what each character of the daily idioms means, by its place in idioms.json
  places.txt          cities, and any country that isn't called what Node calls it
  Every other language has a folder of its own, tr/ko/, tr/it/, tr/ru/ and tr/ar/, with the same files and one language in them: number|Korean, or English|Korean in more.txt and places.txt
  {x} {y} are filled in as the page goes, {n} {m} are numbers, {r} is left alone. ¦ stands for | inside a line
  French spaces before ! ? : ; are put in for you
  Russian and Arabic words change with the number in front of them. In Russian it's {n} [n:день/дня/дней], the word for 1, 2 and 5. In Arabic it's [n:one/two/3 to 10/11 to 99/hundreds], and # is the number
  In Italian, Russian and Arabic ; (؛) keeps a word's meanings apart, and a comma is just part of the sentence, so nothing's ever cut at one (NOCOMMA in words.js, scGloss in drill/index.html)
  Where a line could be read two ways, the one with the most letters in it is tried first, then the one with the most commas and colons

After changing any English on the site
  npm i --no-save acorn acorn-walk, then node tools/lang/todo.js lists what hasn't been translated yet. Whatever isn't, shows in English.

To add a language
  A folder in tr/ named after it (it, ru, ar …). node tools/lang/need.js it lines prints what it hasn't got, ready to translate, and so do words, ex, lit, tip, idioms and places.
  Then its name in ALL (and LOCALE, OFFER and picker) in lang.js, tidy and the header in build.js, its typed answers in WAYS in drill/index.html, and "Log in" and "Account" at the end of the login-pill line in style.css.
  Then the titles and pictures under shared links: a block in tools/cards/say.js, its two letters in PAGED in lang.js, and tools/cards/make.js (its README says how).
  Korean's little words change with the letter before, so they're written both ways round, 은(는) 이(가) 을(를) 과(와) (으)로, and josa in lang.js picks one. Its verbs change too, so drill/index.html knows their endings (koForms).

Arabic reads right to left
  AFTER CHANGING ANY CSS: npm i --no-save postcss rtlcss, then node tools/lang/rtl.js. It turns every left into a right and writes that at the end of style.css, run.css, dash.css, drill/drill.css and each page's own styles. Never edit that part by hand.
  What has to stay left to right (Chinese, pinyin, the game, codes and links) is in the rules just before it, which are written by hand.
  On a canvas, draw() in lang.js keeps Arabic the right way round, and Arabic is never spaced out letter by letter (scSpaced in drill/index.html), because the letters join.
  Fonts: cyr- and ar- in fonts/ are only fetched when somebody picks Russian or Arabic.

need.js also lists about 115 lines for Italian, Russian and Arabic that aren't on the site any more (the AQA lists and old wording). todo.js is the one that knows what's really missing.
Nobody who grew up speaking any of the seven has read them yet.

How it's kept fair: a race, a quiz or homework is always kept in English and put into each person's language on their own phone, so a French phone and an English one get the same doors in the same places.
People's own lists, quizzes and names are never translated.
Nobody whose first language it is has checked these yet.
