import gzip, json, re
from xml.etree.ElementTree import iterparse
lemma_syn = {}   # lemma(lower) -> list of (synset, pos)
syn_lem = {}; syn_def = {}; syn_rel = {}
for ev, el in iterparse(gzip.open("oewn.xml.gz"), events=("end",)):
    tag = el.tag
    if tag == "LexicalEntry":
        lem = el.find("Lemma"); w = lem.get("writtenForm"); pos = lem.get("partOfSpeech")
        for s in el.findall("Sense"):
            sid = s.get("synset")
            lemma_syn.setdefault(w.lower(), []).append((sid, pos))
            syn_lem.setdefault(sid, []).append(w)
        el.clear()
    elif tag == "Synset":
        sid = el.get("id"); d = el.find("Definition")
        syn_def[sid] = d.text if d is not None else ""
        syn_rel[sid] = [(r.get("relType"), r.get("target")) for r in el.findall("SynsetRelation") if r.get("relType") in ("similar", "also")]
        el.clear()
json.dump({"ls": lemma_syn, "sl": syn_lem, "sd": syn_def, "sr": syn_rel}, open("wn.json", "w"))
print(len(lemma_syn), len(syn_lem))
