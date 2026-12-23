#!/usr/bin/env python3
"""
Beijing Jake voice maker
Makes an mp3 of every word and example sentence in the Word Driller, and every word in Door Run,
in four Google Chirp 3 HD voices, and saves them in drill/voice/.

How to run (on your Mac):
  1. Open Terminal
  2. Type  python3  and a space, drag this file into the window, press Enter
  3. Paste your Text-to-Speech API key when asked (it stays hidden) and press Enter

It skips anything already made, so you can stop it (Ctrl + C) and run it again later.
Your key is never saved anywhere.
"""
import base64, getpass, json, os, re, subprocess, sys, time, threading
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
MODULES = os.path.join(SITE, "drill", "modules.js")
GAMES = [os.path.join(SITE, "play-data.js"), os.path.join(SITE, "run-data.js"), os.path.join(SITE, "run-cast.js")]   # Dragon Gate, Door Run and its twelve runners
OUT = os.path.join(SITE, "drill", "voice")

# Folder name -> Google voice. Order = the order they are made in.
VOICES = [
    ("xiaomei",  "cmn-CN-Chirp3-HD-Leda"),     # shown as 小雨 Xiǎo Yǔ, young female
    ("xiaoming", "cmn-CN-Chirp3-HD-Achird"),   # shown as 阿杰 Ā Jié, young male
    ("wang",     "cmn-CN-Chirp3-HD-Gacrux"),   # shown as 玉兰 Yùlán, older female
    ("li",       "cmn-CN-Chirp3-HD-Algenib"),  # shown as 浩然 Hàorán, older male
]
EXTRA = ["你好"]          # used by "Test the voice"
SKIP = {"歹勢"}           # Taiwanese Hokkien: no Mandarin voice can say it, so the Word Driller plays nothing for it
# Each voice introduces itself when chosen in Settings (only that voice says its own line)
INTROS = {
    "xiaomei":  "你好，我叫小雨。我来帮你学中文！",
    "xiaoming": "你好，我叫阿杰。我们一起学中文吧！",
    "wang":     "你好，我叫玉兰。慢慢来，你一定能学好中文。",
    "li":       "你好，我叫浩然。学中文，贵在坚持。",
}
PER_MINUTE = 170          # Google allows 200 a minute for Chirp 3 HD; stay under it
URL = "https://texttospeech.googleapis.com/v1/text:synthesize"

def name_for(text):
    """Same short file name the driller works out (cyrb53 hash)."""
    M = 0xFFFFFFFF
    def imul(a, b): return (a * b) & M
    h1, h2 = 0xDEADBEEF, 0x41C6CE57
    b = text.encode("utf-16-le")
    for i in range(0, len(b), 2):          # same units as JavaScript's charCodeAt
        unit = b[i] | (b[i + 1] << 8)
        h1 = imul(h1 ^ unit, 2654435761); h2 = imul(h2 ^ unit, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507) ^ imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507) ^ imul(h1 ^ (h1 >> 13), 3266489909)
    return format(4294967296 * (2097151 & h2) + (h1 & M), "x")

def spoken(text):
    return re.sub(r"[…/]", "，", text)

def load_texts():
    words, examples = [], []
    seen = set()
    with open(MODULES, encoding="utf-8") as f:
        for line in f:
            s = line.strip()
            if not s.startswith('["'): continue
            try: row = json.loads(s.rstrip(","))
            except ValueError: continue
            for i, bucket in ((0, words), (3, examples)):
                t = row[i] if len(row) > i else ""
                if isinstance(t, str) and t.strip() and t not in seen:
                    seen.add(t); bucket.append(t)
    # the words in the games that aren't in any module. (长 on its own is recorded for the modules, where it's zhǎng, so the game doesn't use it)
    for path in GAMES:
        if not os.path.exists(path): continue
        with open(path, encoding="utf-8") as f: text = f.read()
        found = re.findall(r'"zh":"([^"]+)"', text) + re.findall(r'\["([\u3400-\u9fff，。？！]+)","[^"]*","[^"]*",-?\d\]', text) + re.findall(r'\["[a-z]+", "([\u3400-\u9fff]+)", "[^"]*", "[^"]*", \d+\]', text)
        for t in found:
            if t not in seen: seen.add(t); words.append(t)
    return [t for t in EXTRA + [w for w in words if w not in EXTRA] + examples if t not in SKIP]

def make(key, voice, text, path):
    body = json.dumps({"input": {"text": spoken(text)},
                       "voice": {"languageCode": "cmn-CN", "name": voice},
                       "audioConfig": {"audioEncoding": "MP3"}})
    for attempt in range(6):
        r = subprocess.run(["curl", "-s", "-X", "POST", URL, "-H", "Content-Type: application/json; charset=utf-8",
                            "-H", "X-Goog-Api-Key: " + key, "--data-binary", "@-"],
                           input=body.encode("utf-8"), capture_output=True, timeout=60)
        try: data = json.loads(r.stdout or b"{}")
        except ValueError: data = {}
        if "audioContent" in data:
            tmp = path + ".part"
            with open(tmp, "wb") as f: f.write(base64.b64decode(data["audioContent"]))
            os.replace(tmp, path); return None
        err = data.get("error", {})
        code = err.get("code")
        if code in (429, 500, 503) or not data:
            time.sleep(5 * (attempt + 1)); continue
        return "%s %s" % (code, err.get("message", "unknown error"))
    return "kept failing, try again later"

def main():
    if not os.path.exists(MODULES):
        sys.exit("Can't find drill/modules.js. Keep this file in the tools folder of the website.")
    texts = load_texts()
    print("Found %d words and sentences. 4 voices, so up to %d files." % (len(texts), len(texts) * 4))
    key = os.environ.get("BJ_TTS_KEY") or getpass.getpass("Paste your API key and press Enter (it won't show): ").strip()
    if not key: sys.exit("No key, nothing done.")

    # Quick check before the long run
    os.makedirs(OUT, exist_ok=True)
    first = VOICES[0]
    test = os.path.join(OUT, first[0], name_for("你好") + ".mp3")
    os.makedirs(os.path.dirname(test), exist_ok=True)
    if not os.path.exists(test):
        e = make(key, first[1], "你好", test)
        if e: sys.exit("Google said no: " + e + "\nCheck the key and that the Text-to-Speech API is enabled.")
    print("Key works. Starting. You can stop with Ctrl + C and run again later.\n")

    gap = 60.0 / PER_MINUTE; lock = threading.Lock(); nxt = [time.time()]
    def paced(job):
        voice, text, path = job
        with lock:
            wait = nxt[0] - time.time(); nxt[0] = max(nxt[0], time.time()) + gap
        if wait > 0: time.sleep(wait)
        return text, make(key, voice, text, path)

    for folder, voice in VOICES:
        d = os.path.join(OUT, folder); os.makedirs(d, exist_ok=True)
        mine = texts + ([INTROS[folder]] if folder in INTROS else [])
        jobs = [(voice, t, os.path.join(d, name_for(t) + ".mp3")) for t in mine]
        todo = [j for j in jobs if not os.path.exists(j[2])]
        print("%s: %d done already, %d to make (about %d min)" % (folder, len(jobs) - len(todo), len(todo), len(todo) * gap / 60 + 0.5))
        done = fails = 0
        with ThreadPoolExecutor(4) as pool:
            for text, err in pool.map(paced, todo):
                done += 1
                if err:
                    fails += 1; print("  couldn't make %s: %s" % (text, err))
                if done % 100 == 0 or done == len(todo):
                    print("  %s: %d / %d" % (folder, done, len(todo)))
        if fails: print("  %d failed. Run the script again to retry them." % fails)
    print("\nAll done. Upload the drill/voice folder with GitHub Desktop.")

if __name__ == "__main__":
    try: main()
    except KeyboardInterrupt: print("\nStopped. Run again any time to carry on.")
