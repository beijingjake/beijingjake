THE SITE IN OTHER LANGUAGES

What people see is in lang/ (fr.js, es.js, de.js, ko.js and the -words, -idioms and -places files that go with them). It's made from here, so never edit it by hand.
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
  Every other language has a folder of its own, tr/ko/, with the same files and one language in them: number|Korean, or English|Korean in more.txt and places.txt
  {x} {y} are filled in as the page goes, {n} {m} are numbers, {r} is left alone. ¦ stands for | inside a line
  French spaces before ! ? : ; are put in for you
  Where a line could be read two ways, the one with the most letters in it is tried first, then the one with the most commas and colons

After changing any English on the site
  npm i --no-save acorn acorn-walk, then node tools/lang/todo.js lists what hasn't been translated yet. Whatever isn't, shows in English.

To add a language
  A folder in tr/ named after it (it, ru, ar …). node tools/lang/need.js it lines prints what it hasn't got, ready to translate, and so do words, ex, lit, tip, idioms and places.
  Then its name in ALL (and LOCALE, OFFER and picker) in lang.js, tidy and the header in build.js, its typed answers in WAYS in drill/index.html, and "Log in" and "Account" at the end of the login-pill line in style.css.
  Then the titles and pictures under shared links: a block in tools/cards/say.js, its two letters in PAGED in lang.js, and tools/cards/make.js (its README says how).
  Korean's little words change with the letter before, so they're written both ways round, 은(는) 이(가) 을(를) 과(와) (으)로, and josa in lang.js picks one. Its verbs change too, so drill/index.html knows their endings (koForms).

How it's kept fair: a race, a quiz or homework is always kept in English and put into each person's language on their own phone, so a French phone and an English one get the same doors in the same places.
People's own lists, quizzes and names are never translated.
Nobody whose first language it is has checked these yet.
