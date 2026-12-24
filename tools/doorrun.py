"""doorrun.py: makes doorrun.io out of the site. It's the game on its own, at its own address; everything else (the Word Driller, accounts, the recordings) stays at beijingjake.co.uk.
     python3 tools/doorrun.py <the site's folder> <the doorrun repository's folder> [--login] [Cloudflare Web Analytics token for doorrun.io]
   --login gives it its own log-in page. Only use it once doorrun.io is on Cloudflare Turnstile's list of addresses, or nobody gets past the human check
   Run it after every release that touches the game, then commit and push the doorrun repository. Nothing in there is edited by hand"""
import sys,re,os,shutil,json,glob
LOGIN="--login" in sys.argv; A=[a for a in sys.argv[1:] if a!="--login"]; S,O=[os.path.abspath(x) for x in A[:2]]; TOKEN=A[2] if len(A)>2 else ""; HOME="https://beijingjake.co.uk/"; HERE="https://doorrun.io/"
keep={".git","icons","README.md"}
for x in os.listdir(O):
    if x not in keep: p=os.path.join(O,x); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
def take(rel):
    a,b=os.path.join(S,rel),os.path.join(O,rel)
    if not os.path.exists(a): return False
    os.makedirs(os.path.dirname(b) or O,exist_ok=True); (shutil.copytree if os.path.isdir(a) else shutil.copyfile)(a,b); return True
page=open(S+"/run.html",encoding="utf8").read(); files=[f for f in re.findall(r'(?:src|href)="([^":?#]+\.(?:js|css))(?:\?v=\d+)?"',page)]
later=["stats.js","supabase.js","drill/modules.js","drill/vendor/qrcode.min.js","quiz.js","files.js","capitals.js","geo.js","outlines.js","money.js"]; got=[f for f in dict.fromkeys(files+later) if take(f)]
for d in ("img/run","img/who","img/flags","fonts","quiz","drill/vendor/pdfjs"): take(d)
for f in ("img/dragon.png","img/og-door-run.jpg","drill/vendor/qrcode.LICENSE.txt"): take(f)
v=re.search(r"\?v=(\d+)",page).group(1)
# ---- the page
def sub(a,b,s,n=1): assert re.search(a,s),a; return re.sub(a,lambda m:b,s,count=n)
page=sub(r'<link rel="canonical" href="[^"]*">','<link rel="canonical" href="'+HERE+'">',page); page=sub(r'<meta property="og:url" content="[^"]*">','<meta property="og:url" content="'+HERE+'">',page); page=page.replace(HOME+"img/og-door-run.jpg",HERE+"img/og-door-run.jpg"); page=sub(r'<meta property="og:site_name" content="[^"]*">','<meta property="og:site_name" content="Door Run">',page)
page=page.replace('href="drill/">word driller','href="'+HOME+'drill/">word driller'); page=sub(r'<script src="fx\.js','<script>window.BJ_HOME = "'+HOME+'"'+('; window.BJ_ACCOUNT = "account"' if LOGIN else "")+'</script>\n<script src="fx.js',page)
page=sub(r'  s\.src = "https://static\.cloudflareinsights\.com/[\s\S]*?document\.head\.appendChild\(s\);\n',('  s.src = "https://static.cloudflareinsights.com/beacon.min.js?token='+TOKEN+'";\n  s.setAttribute("data-cf-beacon", \'{"token": "'+TOKEN+'"}\');\n  document.head.appendChild(s);\n') if TOKEN else "",page)
page=sub(r'  window\.addEventListener\("load", function \(\) \{\n    var m = document[\s\S]*?\n  \}\);\n',"",page); page=page.replace("Cloudflare Web Analytics and Metricool, no cookies","Cloudflare Web Analytics, no cookies")
open(O+"/index.html","w",encoding="utf8").write(page)
# ---- logging in here too: the site's own page, but it brings you back to the game
if LOGIN:
    a=open(S+"/account.html",encoding="utf8").read(); a=sub(r'<link rel="canonical" href="[^"]*">','<link rel="canonical" href="'+HERE+'account">',a); a=a.replace(HOME+"account",HERE+"account").replace("| Beijing Jake</title>","| Door Run</title>")
    nav='<a href="./">Door Run</a><a href="'+HOME+'drill/">Word Driller</a><a href="'+HOME+'">Beijing Jake</a>'
    a=sub(r'<nav class="top-nav"[\s\S]*?</nav>','<nav class="top-nav" aria-label="Site">'+nav+'</nav>',a); a=sub(r'<details class="top-menu">[\s\S]*?</details>','<details class="top-menu"><summary>Menu</summary><nav aria-label="Site">'+nav+'</nav></details>',a)
    a=sub(r'<a class="btn" href="dashboard" id="in-dash">My dashboard</a>','<a class="btn" href="./" id="in-dash">Play Door Run</a>',a); a=sub(r'function home\(u\) \{[^\n]*\}','function home() { return "./"; }',a); a=a.replace("Opening your dashboard…","Back to the game…").replace("This device has Word Driller progress","This device has progress")
    a=a.replace('href="drill/"','href="'+HOME+'drill/"').replace('href="privacy"','href="'+HOME+'privacy"').replace('href="rules"','href="'+HOME+'rules"').replace('href="teach"','href="'+HOME+'teach"').replace("</head>","<style>.who { display: none; }</style>\n</head>",1)
    a=sub(r'  s\.src = "https://static\.cloudflareinsights\.com/[\s\S]*?document\.head\.appendChild\(s\);\n',"",a); a=sub(r'  window\.addEventListener\("load", function \(\) \{\n    var m = document[\s\S]*?\n  \}\);\n',"",a)
    for f in re.findall(r'(?:src|href)="([^":?#]+\.(?:js|css))(?:\?v=\d+)?"',a):
        if not os.path.exists(os.path.join(O,f)): take(f)
    open(O+"/account.html","w",encoding="utf8").write(a)
# ---- what it is on somebody's phone, and what's kept for when they're offline
json.dump({"id":"./","name":"Door Run","short_name":"Door Run","description":"Four doors, one English word and a hungry tiger","lang":"en","start_url":"./","scope":"./","display":"standalone","orientation":"any","background_color":"#0a1a35","theme_color":"#143560","categories":["games","education"],"icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(O+"/manifest.webmanifest","w"),indent=1)
sw=open(S+"/sw.js",encoding="utf8").read(); there=[os.path.relpath(p,O) for p in glob.glob(O+"/**/*",recursive=True) if os.path.isfile(p)]; no=re.compile(r"^(sw\.js|README|CNAME|404|robots|sitemap|quiz/|drill/vendor/pdfjs/|img/og-|img/flags/|.*LICENSE)"); want=["./"]+["./"+p for p in sorted(there) if not no.match(p)]+(["./account"] if LOGIN else [])
sw=re.sub(r"const ASSETS = \[[\s\S]*?\n\];",lambda m:"const ASSETS = [\n"+",\n".join('  "'+w+'"' for w in want)+"\n];",sw,count=1); open(O+"/sw.js","w",encoding="utf8").write(sw)
open(O+"/CNAME","w").write("doorrun.io\n"); open(O+"/.nojekyll","w").write(""); open(O+"/robots.txt","w").write("User-agent: *\nAllow: /\n\nSitemap: "+HERE+"sitemap.xml\n"); open(O+"/sitemap.xml","w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+HERE+'</loc></url></urlset>\n')
open(O+"/404.html","w",encoding="utf8").write('<!doctype html><html lang="en"><meta charset="utf-8"><title>Door Run</title><meta name="viewport" content="width=device-width,initial-scale=1"><script>location.replace("/" + location.search + location.hash)</script><p><a href="/">Door Run</a></p></html>\n')
open(O+"/README.md","w",encoding="utf8").write("# Door Run\n\nThe game at https://doorrun.io, made by Beijing Jake.\n\nNothing in here is edited by hand. It's built from beijingjake/beijingjake with `tools/doorrun.py`.\n")
print("version",v,len(want),"files kept for offline;",round(sum(os.path.getsize(os.path.join(O,p)) for p in there)/1e6,1),"MB in all; missing:",[f for f in files if f not in got])
