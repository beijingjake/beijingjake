"""Build drill/dict.json from CC-CEDICT (CC BY-SA 4.0): the lookup that fills in pinyin and English
when someone makes their own list from characters alone.
Split into 64 files, drill/dict/00.json to 63.json, by the first character's code point (mod 64),
so a list only loads the few files its words need.
Each file: {"s": {simplified: "pinyin|english||pinyin|english"}, "t": {traditional: simplified}}
Readings: up to three, everyday ones first (not surnames, variants or proper nouns)."""
import json, re, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/dict/cedict_ts.u8"
OUT = sys.argv[2] if len(sys.argv) > 2 else "drill/dict"
MARKS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}
def mark(syl):
    m = re.match(r"^([a-zA-Zü:]+)([1-5])$", syl)
    if not m: return syl.replace("u:", "ü")
    s, t = m.group(1).replace("u:", "ü").replace("v", "ü"), int(m.group(2))
    if t == 5: return s
    low = s.lower()
    if "a" in low: i = low.index("a")
    elif "e" in low: i = low.index("e")
    elif "ou" in low: i = low.index("o")
    else:
        idx = [k for k, c in enumerate(low) if c in "iouü"]
        if not idx: return s
        i = idx[-1]
    c = low[i]; new = MARKS[c][t - 1]
    if s[i].isupper(): new = new.upper()
    return s[:i] + new + s[i + 1:]
def pinyin(p):
    out = []
    for syl in p.split():
        if syl in (",", "·", "-"): continue
        out.append(mark(syl))
    # join syllables of one word, keep capitals
    return "".join(out)
def clean(defs):
    keep = [d for d in defs if d and not d.startswith("CL:") and not re.match(r"^(old |archaic |)variant of", d) and not d.startswith("see ") and not d.startswith("used in ")]
    if not keep: keep = [d for d in defs if d and not d.startswith("CL:")] or defs
    s = "; ".join(keep[:2])
    s = re.sub(r"\|[^\s\]]+", "", s)          # 繁|简 pairs inside references → one form
    s = re.sub(r"\[[a-z0-9 :]+\]", "", s, flags=re.I).strip()
    return (s[:70].rsplit(" ", 1)[0] + "…") if len(s) > 72 else s
def score(py_raw, defs):
    d = " ".join(defs).lower()
    sc = 0
    if py_raw[:1].isupper(): sc += 3                   # proper nouns
    if d.startswith("surname"): sc += 2
    if "variant of" in d: sc += 2
    if d.startswith("see ") or d.startswith("used in"): sc += 1
    return sc
S, T = {}, {}
for line in open(SRC, encoding="utf-8"):
    if line.startswith("#"): continue
    m = re.match(r"^(\S+) (\S+) \[([^\]]+)\] /(.*)/\s*$", line)
    if not m: continue
    trad, simp, py, defs = m.group(1), m.group(2), m.group(3), m.group(4).split("/")
    if len(simp) > 8 or not re.search(r"[㐀-鿿]", simp): continue
    S.setdefault(simp, []).append((score(py, defs), pinyin(py), clean(defs)))
    if trad != simp and trad not in T: T[trad] = simp
out = {}
for k, rs in S.items():
    rs.sort(key=lambda r: r[0])
    seen, keep = set(), []
    for sc, p, e in rs:
        if p.lower() in seen or not e: continue
        seen.add(p.lower()); keep.append(p.replace("|", "/") + "|" + e.replace("|", "/"))
        if len(keep) == 3: break
    if keep: out[k] = "||".join(keep)
import os
os.makedirs(OUT, exist_ok=True)
shards = [{"s": {}, "t": {}} for _ in range(64)]
for k, v in out.items(): shards[ord(k[0]) % 64]["s"][k] = v
for k, v in T.items(): shards[ord(k[0]) % 64]["t"][k] = v
for i, sh in enumerate(shards):
    json.dump(sh, open(os.path.join(OUT, "%02d.json" % i), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
open(os.path.join(OUT, "README.txt"), "w").write("From CC-CEDICT (cc-cedict.org), CC BY-SA 4.0. Built by tools/build_dict.py. Fills in pinyin and English when you make your own list.\n")
print(len(out), "entries,", len(T), "traditional forms")
