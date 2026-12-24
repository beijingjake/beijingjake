What a message shows under a shared link.

Every test in Door Run has a page of its own on doorrun.io (doorrun.io/flags-3, doorrun.io/hsk-2) and every list in the Word Driller has one on beijingjake.co.uk (/test/hsk-2). Each one has its own picture and says "I challenge you to a race about flags, level 3", because apps like WhatsApp and Instagram read that from the page a link points at.

  node tools/cards/make.js <port>      with the site running on that port. Writes list.json, the pictures (img/c for Door Run, img/t for the Word Driller) and the Word Driller's pages (test/)
  tools/doorrun.py                     writes Door Run's pages out of list.json

Run make.js again after adding a list or a level. doorrun.py stops and says so if a list hasn't got a card yet.
Apps remember a picture for days, so if one changes, give it a new name (CUT in make.js).
