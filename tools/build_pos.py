"""Build drill/pos.json: a rough part of speech for every word in the modules, from its English meaning.
Used by multiple choice (Chinese → English) so the wrong answers are the same kind of word: verbs with verbs,
nouns with nouns. Rules first (to … = verb, measure words, particles, pronouns, numbers, question words),
then WordNet's usage counts for the head word. Run: NLTK_DATA=… python3 tools/build_pos.py
Output: {"simplified": "v" | "n" | "a" | "r" | "mw" | "part" | "pron" | "num" | "q" | "conj" | "phr"}"""
import json, re, subprocess, sys
from nltk.corpus import wordnet as wn
mods = json.loads(subprocess.check_output(["node", "-e", "global.window={};require('./drill/modules.js');console.log(JSON.stringify(window.BJ_MODULES.map(m=>(m.words||[]).map(w=>[w[0],w[2]]))))"]))
PRON = set("i me my mine you your yours he him his she her hers it its we us our ours they them their theirs myself yourself himself herself itself ourselves themselves this that these those everyone everybody someone somebody nobody nothing everything something anyone anything each other one another".split())
NUM = set("zero one two three four five six seven eight nine ten eleven twelve hundred thousand million billion half first second third dozen pair couple".split())
Q = set("what who whom whose where when why how which".split())
CONJ = set("because but and or so if although though however therefore unless whereas while whether nor yet".split())
INTJ = set("sorry hello hi hey bye goodbye thanks ok okay yes no please welcome oh ah wow cheers".split())
PREP = set("in on at by for with from to of about into onto over under after before between among through during without within along across behind beyond near".split())
def wnpos(word):
    c = {}
    for s in wn.synsets(word):
        p = {"s": "a"}.get(s.pos(), s.pos())
        for l in s.lemmas():
            if l.name().lower() == word: c[p] = c.get(p, 0) + l.count() + 0.01
    if not c: return None
    return max(c.items(), key=lambda x: x[1])[0]
def tag(en, zh=""):
    if len(zh) == 4 and len(str(en)) > 28 and re.search(r"[\u4e00-\u9fff]{4}", zh): return "idiom"   # chengyu, described in a phrase
    g = re.split(r"[;；,，/]", str(en))[0]
    g = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", g).strip().lower()
    g = re.sub(r"[?!.…]+", "", re.sub(r"\s+", " ", g)).strip()
    if not g: return "phr"
    if re.match(r"^for (books|people|animals|flat|long|vehicles|machines|letters|clothes|events|times|things)", g) or "measure word" in str(en).lower()[:24]: return "mw"
    if re.match(r"^(measure word|classifier|mw)\b", g): return "mw"
    if re.search(r"\b(particle|marker)\b", g): return "part"
    if g.startswith("to ") or g.startswith("be ") or g.startswith("can ") or g.startswith("will ") or g.startswith("should ") or g.startswith("must "): return "v"
    words = g.replace("'", " ").split()
    if g in NUM or re.match(r"^\d", g): return "num"
    if g in INTJ: return "phr"
    if words[0] in CONJ and len(words) <= 2: return "conj"
    if g in PRON or (len(words) <= 2 and words[0] in PRON and all(x in PRON for x in words)): return "pron"
    if g in NUM or re.match(r"^\d", g): return "num"
    if words[0] in Q: return "q"
    if len(words) == 1:
        p = wnpos(words[0])
        return p or ("a" if re.search(r"(ful|ous|ive|able|ible|al|ic|y)$", g) else "n")
    if words[0] in ("a", "an", "the"): return "n"
    if words[0] in ("very", "too", "quite", "rather", "so"): return "a"
    if words[0] in PREP: return "r"
    if words[0] in ("hello", "goodbye", "thank", "thanks", "sorry", "please", "excuse", "ok", "okay", "bye", "hi", "you're"): return "phr"
    head = words[-1]
    if head in PREP or head in ("it", "up", "out", "off", "down", "away"):
        p = wnpos(words[0]); return "v" if p == "v" else "phr"
    p = wnpos(head)
    if p == "v" and wnpos(words[0]) == "v": return "v"
    return p if p in ("n", "a") else ("n" if p is None else p)
out = {}
for ws in mods:
    for zh, en in ws:
        if zh not in out: out[zh] = tag(en, zh)
json.dump(out, open("drill/pos.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(len(out), "words", Counter(out.values()).most_common())
