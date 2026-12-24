What a message shows under a shared link.

Every test in Door Run has a page of its own on doorrun.io (doorrun.io/flags-3, doorrun.io/hsk-2) and every list in the Word Driller has one on beijingjake.co.uk (/test/hsk-2). Each one has its own picture and says "I challenge you to a race about flags, level 3", because apps like WhatsApp and Instagram read that from the page a link points at.
There's one of each in every language: doorrun.io/fr/flags-3 and beijingjake.co.uk/test/fr/hsk-2. A French phone sends the French one (link in lang.js). Whoever opens it gets the language they've chosen here before, or their phone's own, or else the one it was sent in.

  node tools/cards/make.js <port>      with the site running on that port. Writes list.json and list-fr.json and so on, the pictures (img/c for Door Run, img/t for the Word Driller) and the Word Driller's pages (test/)
  node tools/cards/make.js <port> "" fr,es      only those languages. en is English, and leaving it out leaves the English ones alone
  node tools/cards/make.js <port> flags-3,hsk-2 fr      only those pictures. tests is all the Word Driller's
  tools/doorrun.py                     writes Door Run's pages out of the lists
  say.js      what the cards say in each language, apart from what's in lang/ already. page.html is the page they're put in
  npm i --no-save sharp first, and the pictures come out a third smaller

Run make.js again after adding a list or a level. doorrun.py stops and says so if a list hasn't got a card yet.
Apps remember a picture for days, so if one changes, give it a new name (CUT in make.js).
A new language needs a block in say.js and its two letters in PAGED in lang.js.
