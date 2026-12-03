"""Build drill/meanings.json: for every module word, extra accepted English meanings.
# Needs cedict_ts.u8 (CC-CEDICT from MDBG) and wn.json (built from Open English WordNet) next to it; not kept in the repo
# Needs cedict_ts.u8 (CC-CEDICT from MDBG) and wn.json (built from Open English WordNet) next to it; not kept in the repo
  d: other meanings from CC-CEDICT for the same characters AND the same reading  -> marked right
  t: one-step synonyms from Open English WordNet of the word's own meanings       -> marked 'close enough'
"""
import json, re, subprocess, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/live/drill/meanings.json"
words = json.loads(subprocess.check_output(["node", "-e", r'''
global.window={};eval(require("fs").readFileSync("/home/claude/live/drill/modules.js","utf8"));
const o={};for(const m of window.BJ_MODULES){for(const w of (m.words||[])){if(!Array.isArray(w)||!w[0])continue;
const k=w[0]+"|"+w[1];const ex=(m.extra&&m.extra[w[0]])||"";(o[k]=o[k]||{zh:w[0],py:w[1],en:new Set()});o[k].en.add(w[2]);if(ex)o[k].en.add(ex);}}
console.log(JSON.stringify(Object.values(o).map(x=>({zh:x.zh,py:x.py,en:[...x.en].join("; ")}))))''']))

TONE = {}
for v, row in zip("aeiouü", ["āáǎà", "ēéěè", "īíǐì", "ōóǒò", "ūúǔù", "ǖǘǚǜ"]):
    for i, ch in enumerate(row): TONE[ch] = (v, str(i + 1))
def py_key(py):
    base, tones = "", ""
    for ch in py.lower():
        if ch in TONE: base += TONE[ch][0].replace("ü", "v"); tones += TONE[ch][1]
        elif ch == "ü": base += "v"
        elif ch.isalpha(): base += ch
    return base, tones

# ---- CC-CEDICT ----
D = {}
for line in open("cedict_ts.u8", encoding="utf-8"):
    if line.startswith("#"): continue
    m = re.match(r"(\S+) (\S+) \[([^\]]+)\] /(.*)/", line.strip())
    if not m: continue
    trad, simp, py, defs = m.groups()
    syl = py.lower().replace("u:", "v").split()
    base = "".join(re.sub(r"\d", "", x) for x in syl)
    tones = "".join(re.sub(r"\D", "", x).replace("5", "") for x in syl)
    D.setdefault(simp, []).append((base, tones, defs.split("/")))
BAD = re.compile(r"^(surname|variant of|old variant|also written|see |cl:|used in|abbr\. for|japanese variant|erhua variant|taiwan pr|also pr|\(old\)|\(archaic\)|\(literary\)|\(dialect\)|\(tw\)|\(onom)", re.I)
def clean_sense(s):
    s = s.strip()
    if not s or BAD.search(s) or re.search(r"[㐀-鿿]", s): return None
    s = re.sub(r"\[[^\]]*\]", "", s)                     # pinyin in brackets
    s = re.sub(r"\((bound form|coll\.|colloquial|slang|fig\.|lit\.|formal|honorific|polite|humble|esp\.[^)]*)\)", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip(" ,;")
    return s if 1 < len(s) <= 40 else None

def norm(s): return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]+", " ", s.lower().replace("’", "'"))).strip()
def lead(s): return re.sub(r"^(to|a|an|the|be) ", "", s)
def glosses(en):
    out = []
    pieces = []
    for p in re.split(r";|/", en):
        p = p.strip()
        if not p: continue
        pieces.append(p)
        if not re.search(r"measure word|particle|used (after|before|to|for|in|with)|indicating|prefix|suffix|unit of", p, re.I):
            bits = [b.strip() for b in re.split(r",(?![^(]*\))", p) if b.strip()]
            if len(bits) > 1: pieces += bits
    for p in pieces:
        out.append(p)
        np_ = re.sub(r"\([^)]*\)", " ", p).strip()
        if np_ and np_ != p: out.append(np_)
    return [g for g in (lead(norm(x)) for x in out) if g]

# ---- WordNet ----
W = json.load(open("wn.json")); LS, SL, SD, SR = W["ls"], W["sl"], W["sd"], W["sr"]
STOPW = set("to a an the of in on at for be is are am one someone something sth sb your my his her its it or and with by as".split())
def stem(w): s = re.sub(r"(ing|ed|es|s|y|ied)$", "", w); return s if len(s) >= 3 else w
def content(s): return {stem(w) for w in s.split() if w and w not in STOPW}

# Answers checked by hand (see the project doc "Driller marking examples")
MANUAL = {
    "担心": ["concerned", "to be concerned"],
    "注意": ["watch out", "look out", "to take care"],                                   # Jake's teacher, 3 Dec 2026
    "愿意": ["I'd love to", "would love to", "would like to", "happy to", "glad to"],     # Jake's teacher, 3 Dec 2026
}
out, stats = {}, {"d": 0, "t": 0, "words": len(words)}
for w in words:
    zh, py, en = w["zh"], w["py"], w["en"]
    base, tones = py_key(py.split("/")[0])
    mine = set(glosses(en))
    entries = D.get(zh, [])
    same = [e for e in entries if e[0] == base and e[1] == tones] or [e for e in entries if e[0] == base]
    other = [e for e in entries if e not in same]
    dsenses = []
    for e in same:
        for s in e[2]:
            c = clean_sense(s)
            if c and c not in dsenses: dsenses.append(c)
    other_g = set(g for e in other for s in e[2] for g in glosses(clean_sense(s) or ""))
    dg = [s for s in dsenses if not (set(glosses(s)) <= mine)]          # adds something new
    dg = [s for s in dg if not (set(glosses(s)) & other_g - mine)]       # never a meaning that belongs to another reading
    context = mine | set(g for s in dsenses for g in glosses(s))
    ctx_words = set().union(*[content(g) for g in context]) if context else set()
    # thesaurus: only from the module's own meanings, one step, same meaning group
    tw = set()
    raw_parts = [p.strip() for p in re.split(r";|/|,", en) if p.strip()]
    for p in raw_parts:
        is_verb = bool(re.match(r"^to ", p.strip().lower()))
        term = lead(lead(norm(re.sub(r"\([^)]*\)", " ", p))))   # "to be careful" -> "careful"
        if not term or term in STOPW: continue
        cand = [(sid, pos) for sid, pos in LS.get(term, []) if (pos == "v") == is_verb]
        if not cand: continue
        need = 2 if len(cand) > 5 else 1
        chosen = set()
        for sid, pos in cand:
            lem = {lead(norm(x)) for x in SL.get(sid, [])}
            if len((lem - {term}) & context) >= need: chosen.add(sid)
        if not chosen and len(cand) == 1: chosen.add(cand[0][0])          # only one meaning in English: safe
        for sid in chosen:
            for x in SL.get(sid, []):
                if x[:1].isupper() or len(x.split()) > 3: continue
                nx = lead(norm(x))
                if nx and len(nx) > 2 and nx not in context and nx not in STOPW and nx not in other_g: tw.add(nx)
    # answers checked by Jake or his teacher: always right, shown as "Also accepted"
    man = [x for x in MANUAL.get(zh, []) if lead(norm(x)) not in mine]
    rec = ["; ".join(dg), sorted(tw), "; ".join(man)]   # [CC-CEDICT meanings, synonyms (not shown), also accepted]
    if dg: stats["d"] += 1
    if tw: stats["t"] += 1
    if dg or tw or man: out[zh + "|" + py] = rec
out = {"_": "Extra meanings derived from CC-CEDICT (MDBG, CC BY-SA 4.0) and synonyms from Open English WordNet (CC BY 4.0). This file is shared under CC BY-SA 4.0", **out}
json.dump(out, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
print(stats, "entries", len(out))
