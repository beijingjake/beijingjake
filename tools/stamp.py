"""stamp.py: puts ?v=N on every style and script address, and bj-vN in sw.js.   python3 -I stamp.py <number> <the site's folder>"""
import sys,re,os
N,S=sys.argv[1],os.path.abspath(sys.argv[2]); n=0
for r,d,fs in os.walk(S):
    d[:]=[x for x in d if x!=".git"]
    for f in fs:
        if not f.endswith(".html"): continue
        p=os.path.join(r,f); s=open(p,encoding="utf8",newline="").read(); t,k=re.subn(r"((?:src|href)=\"[^\"?]+\.(?:js|css)\?v=)\d+",r"\g<1>"+N,s)
        if k: open(p,"w",encoding="utf8",newline="").write(t); n+=k
p=os.path.join(S,"sw.js"); s=open(p,encoding="utf8",newline="").read(); s,k=re.subn(r'"bj-v\d+"','"bj-v'+N+'"',s); assert k==1,k; open(p,"w",encoding="utf8",newline="").write(s); print(n,"addresses stamped, sw.js says bj-v"+N)
