THE SITE IN OTHER LANGUAGES

What people see is in lang/ (fr.js, es.js, de.js and the -words, -idioms and -places files that go with them). It's made from here, so never edit it by hand.
lang.js, in the main folder, does the translating on the page. The note at the top of it says how.

To change how something's said
  Find it in tr/ and change it, then: node tools/lang/build.js
  01.txt to 09.txt    the site's lines: number|French|Spanish|German. The number's the place in frozen.json, which has the English and where it's used
  more1.txt …         the ones that came later: English|French|Spanish|German
  w01.txt to w10.txt  the words' meanings: number|French|Spanish|German. The number's the place in wlist.json
  ex.txt lit.txt tip.txt  example sentences, literal meanings and memory tips, by their place in other-frozen.json
  idioms.txt          what each character of the daily idioms means, by its place in idioms.json
  places.txt          cities, and any country that isn't called what Node calls it
  {x} {y} are filled in as the page goes, {n} {m} are numbers, {r} is left alone. ¦ stands for | inside a line
  French spaces before ! ? : ; are put in for you

After changing any English on the site
  npm i --no-save acorn acorn-walk, then node tools/lang/todo.js lists what hasn't been translated yet. Whatever isn't, shows in English.

To add a language
  A column on the end of every line in tr/, its two letters in L at the top of build.js and in tidy, its name in ALL (and LOCALE, OFFER and picker) in lang.js, its typed answers in WAYS in drill/index.html, and "Log in" and "Account" at the end of the login-pill line in style.css.
  Languages where the little words change with the letter before (Korean) or that read right to left (Arabic) need more than that.
  01.txt and more1.txt have Korean in them already.

How it's kept fair: a race, a quiz or homework is always kept in English and put into each person's language on their own phone, so a French phone and an English one get the same doors in the same places.
People's own lists, quizzes and names are never translated.
Nobody whose first language it is has checked these yet.
