"""Door Run's other two looks, for everything that isn't the picture: menus, buttons, signs and the question board.
Reads run.css and writes look-futuristic.css and look-simple.css. One of them's loaded after run.css when somebody picks that look (BJFx.sheet in fx.js).
Each says again whatever run.css says about colour, in the same order and in its own colours, and then has frames, letters and a few touches of its own.
Run by stamp.py every time, so they never fall behind run.css.   python3 -I tools/looks.py ."""
import sys,re,colorsys
from urllib.parse import quote
ROOT=sys.argv[1] if len(sys.argv)>1 else "."; SRC=open(ROOT+"/run.css",encoding="utf8").read()

# ---------- reading run.css ----------
def shut(s,i):
    d=0; q=None
    while i<len(s):
        c=s[i]
        if q:
            if c=="\\": i+=1
            elif c==q: q=None
        elif c in "\"'": q=c
        elif c=="{": d+=1
        elif c=="}":
            d-=1
            if d==0: return i
        i+=1
    raise SystemExit("run.css: a bracket's missing")
def parts(s,by):
    a=[]; d=0; k=0; q=None
    for j,c in enumerate(s):
        if q:
            if c==q: q=None
        elif c in "\"'": q=c
        elif c in "([": d+=1
        elif c in ")]": d-=1
        elif c==by and d==0: a.append(s[k:j]); k=j+1
    a.append(s[k:]); return [x.strip() for x in a if x.strip()]
def rules(b,media=()):
    i=0; b=re.sub(r"/\*.*?\*/","",b,flags=re.S) if not media else b
    while True:
        m=re.compile(r"\s*").match(b,i); i=m.end()
        if i>=len(b): return
        j=b.index("{",i); sel=re.sub(r"\s+"," ",b[i:j].strip()); k=shut(b,j); inside=b[j+1:k]; i=k+1
        if sel.startswith(("@media","@supports")):
            if "prefers-color-scheme: dark" not in sel: yield from rules(inside,media+(sel,))
        elif not sel.startswith("@"): yield media,sel,[tuple(x.strip() for x in d.split(":",1)) for d in parts(inside,";") if ":" in d]

# ---------- what counts as colour ----------
KEEP=re.compile(r"^(color|background.*|border(?!-radius|-collapse|-spacing).*|outline(?!-offset).*|box-shadow|text-shadow|fill|stroke|filter|-webkit-background-clip|text-decoration-color|--c|--p|--f|--b|--t|--d)$"); COL=re.compile(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)")
def rgb(x):
    if x[0]=="#":
        h=x[1:]; h="".join(c*2 for c in h) if len(h) in(3,4) else h; return tuple(int(h[i:i+2],16) for i in(0,2,4))+((int(h[6:8],16)/255) if len(h)==8 else 1.0,)
    n=[float(v.strip().rstrip("%")) for v in re.split(r"[,/]| +(?=\d)",x[x.index("(")+1:-1]) if v.strip()]; return tuple(int(v) for v in n[:3])+((n[3] if len(n)>3 else 1.0),)
def kind(c):
    h,l,s=colorsys.rgb_to_hls(*(v/255 for v in c[:3])); h*=360
    if l>.93: return "white",l
    if s<.13 and l<.93: return ("black" if l<.4 else "grey"),l
    if 195<=h<265: return ("navy" if l<.27 else "slate" if s<.4 and l<.66 else "blue" if l<.7 else "pale-blue"),l
    if 150<=h<195 or 85<=h<150: return ("green" if l<.68 else "pale-green"),l
    if 26<=h<85: return ("gold" if l<.78 else "pale-gold") if l>.3 else "brown",l
    return ("red" if l<.72 else "pale-red"),l
def role(p): return "text" if p in("color","text-decoration-color","fill","stroke","--t") else "line" if p.startswith(("border","outline")) else "shade" if p in("box-shadow","text-shadow","filter") else "back"
def out(hexa,a): return hexa if a>=.995 else "rgba(%d, %d, %d, %s)"%(*rgb(hexa)[:3],("%.2f"%a).lstrip("0"))

FUT={"text":{"navy":"#eaf6ff","black":"#eaf6ff","slate":"#a3bbe0","grey":"#a3bbe0","blue":"#6fdcff","pale-blue":"#cfe6ff","green":"#5dffb0","pale-green":"#a8ffd4","gold":"#ffe14d","pale-gold":"#fff0a6","brown":"#ffe14d","red":"#ff7b9c","pale-red":"#ffb3c6","white":"#ffffff"},
     "back":{"navy":"#050a1c","black":"#050a1c","slate":"#24407c","grey":"#24407c","blue":"#1f6fd6","pale-blue":"#142350","green":"#17c98a","pale-green":"#0b3a2a","gold":"#ffe14d","pale-gold":"#2f2c12","brown":"#2f2c12","red":"#ff3f7e","pale-red":"#451029","white":"#0c1634"},
     "line":{"navy":"#35d6ff","black":"#35d6ff","slate":"#2b4a8c","grey":"#2b4a8c","blue":"#35a6ff","pale-blue":"#24407c","green":"#3dffa5","pale-green":"#1d7a57","gold":"#ffe14d","pale-gold":"#8a7a26","brown":"#ffe14d","red":"#ff4f86","pale-red":"#8a2348","white":"#cfeeff"}}
FUT["shade"]=dict(FUT["line"],navy="#0b1a4a",white="#35d6ff",**{"pale-blue":"#24407c"})
SIM={"text":{"navy":"#151515","black":"#151515","slate":"#55534d","grey":"#55534d","blue":"#1f52ad","pale-blue":"#55534d","green":"#1f52ad","pale-green":"#1f52ad","gold":"#151515","pale-gold":"#151515","brown":"#151515","red":"#c4261a","pale-red":"#c4261a","white":"#ffffff"},
     "back":{"navy":"#151515","black":"#151515","slate":"#8f8c82","grey":"#c9c6bc","blue":"#1f52ad","pale-blue":"#f1efe8","green":"#1f52ad","pale-green":"#dbe7fb","gold":"#f8cd17","pale-gold":"#fdf0b5","brown":"#f8cd17","red":"#d92b1e","pale-red":"#fbdcd8","white":"#ffffff"},
     "line":{"navy":"#151515","black":"#151515","slate":"#151515","grey":"#151515","blue":"#151515","pale-blue":"#cfccc2","green":"#151515","pale-green":"#151515","gold":"#151515","pale-gold":"#151515","brown":"#151515","red":"#d92b1e","pale-red":"#d92b1e","white":"#ffffff"}}
SIM["shade"]=dict(SIM["line"])
def recolour(T,sel,p,v):
    r=role(p); return COL.sub(lambda m:(lambda c:out(T[r][kind(c)[0]],c[3]))(rgb(m.group(0))),v)

# ---------- frames ----------
def svg(w,h,body): return 'url("data:image/svg+xml,'+quote("<svg xmlns='http://www.w3.org/2000/svg' width='%s' height='%s' viewBox='0 0 %s %s'>%s</svg>"%(w,h,w,h,body),safe=" ='/:,.()-;*+!$&@~_")+'")'
def cut(x0,y0,x1,y1,k): return "M%g %gH%gV%gL%g %gH%gV%gZ"%(x0+k,y0,x1,y1-k,x1-k,y1,x0,y0+k)   # two corners cut off, like a ticket for the future
def pane(d,fill,line,w=1.6,a=1,glow=.18,g=4): return "<path d='%s' fill='%s' fill-opacity='%g' stroke='%s' stroke-opacity='%g' stroke-width='%g'/><path d='%s' fill='none' stroke='%s' stroke-width='%g'/>"%(d,fill,a,line,glow,g,d,line,w)
def ends(x0,y0,x1,y1,n,line,w): return "<path d='M%g %gH%gV%gM%g %gV%gH%g' fill='none' stroke='%s' stroke-width='%g'/>"%(x1-n,y0,x1,y0+n,x0,y1-n,y1,x0+n,line,w)
def neon(face,line,hi,down=False):
    b="" if down else "<path d='%s' fill='%s' fill-opacity='.34'/>"%(cut(2.5,9,57.5,64,11),line)
    return svg(60,61 if down else 66,b+pane(cut(2.5,2.5,57.5,57.5,11),hi if down else face,line,2,1,.25,5)+"<path d='M18 7H42' stroke='#fff' stroke-opacity='%g' stroke-width='1.6'/>"%(.2 if down else .55))
def slab(x,y,w,h,f): return "<rect x='%g' y='%g' width='%g' height='%g' fill='%s'/>"%(x,y,w,h,f)
K="#151515"; R,Y,B="#d92b1e","#f8cd17","#1f52ad"
def block(face,down=False): return svg(60,61 if down else 66,slab(0,0,60,61 if down else 66,K)+slab(3.5,3.5,53,54 if down else 52.5,face))
def card(face,t=2.8,line=K,n=48): return svg(n,n,slab(0,0,n,n,line)+slab(t,t,n-2*t,n-2*t,face))
FRAMES={"futuristic":{
  "jade":neon("#06302a","#3dffa5","#0d5a48"),"jade-d":neon("#06302a","#a8ffd4","#0d6b52",True),"yolk":neon("#33290a","#ffe14d","#5a4a10"),"yolk-d":neon("#33290a","#fff0a6","#6b5813",True),"lac":neon("#c9156a","#ff7cc0","#ff3f97"),"lac-d":neon("#c9156a","#ffd0e8","#a30f55",True),
  "por":neon("#0f1a3e","#8fb4ff","#1c2f6b"),"por-d":neon("#0f1a3e","#cfe0ff","#1c2f6b",True),"nite":neon("#0f1a3e","#8fb4ff","#1c2f6b"),"nite-d":neon("#0f1a3e","#cfe0ff","#1c2f6b",True),"cob":neon("#0c2b6e","#35d6ff","#14419c"),"cob-d":neon("#0c2b6e","#b4f0ff","#14509c",True),
  "box":svg(48,48,pane(cut(2.5,2.5,45.5,45.5,9),"#0c1634","#2f9fe8",1.4,.96)+ends(2.5,2.5,45.5,45.5,8,"#6fe4ff",2.6)),"box-on":svg(48,48,pane(cut(2.5,2.5,45.5,45.5,9),"#1a2c6e","#ffe14d",1.8,.98,.24)+ends(2.5,2.5,45.5,45.5,8,"#fff3b0",2.8)),"box-n":svg(48,48,pane(cut(2.5,2.5,45.5,45.5,9),"#0c1634","#2f9fe8",1.4,.96)+ends(2.5,2.5,45.5,45.5,8,"#6fe4ff",2.6)),
  "sheet":svg(80,80,pane(cut(4,4,76,76,17),"#0a1230","#35d6ff",2,1,.22,7)+"<path d='%s' fill='none' stroke='#ff3fa4' stroke-opacity='.5' stroke-width='1.1'/>"%cut(9,9,71,71,14)+ends(4,4,76,76,14,"#a9f1ff",4)),
  "sign":svg(44,44,pane(cut(2.5,2.5,41.5,41.5,8),"#0a1230","#35d6ff",1.8,.95,.22)+ends(2.5,2.5,41.5,41.5,7,"#a9f1ff",2.6)),"sign-on":svg(44,44,pane(cut(2.5,2.5,41.5,41.5,8),"#3a3208","#ffe14d",2.4,.97,.35,5)+ends(2.5,2.5,41.5,41.5,7,"#fff3b0",3)),"sign-ok":svg(44,44,pane(cut(2.5,2.5,41.5,41.5,8),"#07402b","#3dffa5",2.6,.98,.38,5)),"sign-no":svg(44,44,pane(cut(2.5,2.5,41.5,41.5,8),"#4a0c26","#ff4f86",2.6,.98,.38,5)),
  "ban":svg(72,72,pane(cut(4,4,68,68,15),"#220b44","#ff3fa4",2.4,.95,.28,7)+"<path d='%s' fill='none' stroke='#35d6ff' stroke-opacity='.75' stroke-width='1.2'/>"%cut(9.5,9.5,62.5,62.5,12)),"ban-ok":svg(72,72,pane(cut(4,4,68,68,15),"#063f2a","#3dffa5",2.4,.96,.3,7)+"<path d='%s' fill='none' stroke='#a8ffd4' stroke-opacity='.6' stroke-width='1.2'/>"%cut(9.5,9.5,62.5,62.5,12)),"ban-no":svg(72,72,pane(cut(4,4,68,68,15),"#4d0c26","#ff5a7d",2.4,.96,.3,7)+"<path d='%s' fill='none' stroke='#ff8a1f' stroke-opacity='.8' stroke-width='1.2'/>"%cut(9.5,9.5,62.5,62.5,12)),
  "plaque":svg(120,126,pane(cut(6,6,114,118,24),"#0b1030","#ff3fa4",3.2,.93,.24,11)+"<path d='%s' fill='none' stroke='#35d6ff' stroke-width='2'/>"%cut(14,14,106,110,19)+ends(6,6,114,118,20,"#ffd0e8",5)),
  "collar":svg(72,26,"<path d='M0 1.5H72' stroke='#35d6ff' stroke-width='3'/><path d='M4 6V10M12 6V10M20 6V10M28 6V10M44 6V10M52 6V10M60 6V10M68 6V10' stroke='#35d6ff' stroke-opacity='.55' stroke-width='1.6'/><path d='M36 6V15' stroke='#ff3fa4' stroke-width='2.4'/>"),
  "cl":svg(100,160,"<path d='M0 0H66V50L84 68V126L66 144V160H0Z' fill='#070c22'/><path d='M66 0V50L84 68V126L66 144V160' fill='none' stroke='#35d6ff' stroke-opacity='.28' stroke-width='10'/><path d='M66 0V50L84 68V126L66 144V160' fill='none' stroke='#7fe9ff' stroke-width='3'/>"),"cr":svg(100,160,"<path d='M100 0H34V50L16 68V126L34 144V160H100Z' fill='#070c22'/><path d='M34 0V50L16 68V126L34 144V160' fill='none' stroke='#ff3fa4' stroke-opacity='.28' stroke-width='10'/><path d='M34 0V50L16 68V126L34 144V160' fill='none' stroke='#ff8cc9' stroke-width='3'/>")},
 "simple":{
  "jade":block(B),"jade-d":block("#173f87",True),"yolk":block(Y),"yolk-d":block("#e0b400",True),"lac":block(R),"lac-d":block("#b32015",True),"por":block("#ffffff"),"por-d":block("#e9e7df",True),"nite":block("#ffffff"),"nite-d":block("#e9e7df",True),"cob":block(B),"cob-d":block("#173f87",True),
  "box":card("#ffffff"),"box-on":card(Y),"box-n":card("#ffffff"),"sign":card("#fffefa",3,K,44),"sign-on":card(Y,3,K,44),"sign-ok":card("#dbe7fb",5.5,B,44),"sign-no":card("#fbdcd8",5.5,R,44),
  "sheet":svg(80,80,slab(0,0,80,80,K)+slab(4.5,4.5,71,71,"#ffffff")+slab(13.5,4.5,3,71,K)+slab(63.5,4.5,3,71,K)+slab(4.5,13.5,71,3,K)+slab(4.5,63.5,71,3,K)+slab(4.5,4.5,9,9,R)+slab(66.5,4.5,9,9,Y)+slab(66.5,66.5,9,9,B)),
  "ban":svg(72,72,slab(0,0,72,72,K)+slab(5,5,62,62,R)+slab(5,5,13,13,K)+slab(5,5,9,9,Y)+slab(54,54,13,13,K)+slab(58,58,9,9,"#ffffff")),"ban-ok":svg(72,72,slab(0,0,72,72,K)+slab(5,5,62,62,B)+slab(5,5,13,13,K)+slab(5,5,9,9,Y)+slab(54,54,13,13,K)+slab(58,58,9,9,"#ffffff")),"ban-no":svg(72,72,slab(0,0,72,72,R)+slab(6,6,60,60,K)),
  "plaque":svg(120,126,slab(0,0,120,126,K)+slab(6,6,108,108,"#ffffff")+slab(6,6,29,29,K)+slab(6,6,24,24,Y)+slab(91,85,23,29,K)+slab(96,90,18,24,B)+slab(96,6,18,14,R)+slab(91,6,5,19,K)+slab(91,20,23,5,K)+slab(6,96,20,18,"#ffffff")),
  "collar":svg(72,26,slab(0,0,72,17,K)+slab(0,4,17,9.5,"#ffffff")+slab(20,4,12,9.5,Y)+slab(35,4,20,9.5,"#ffffff")+slab(58,4,11,9.5,R)),
  "cl":svg(100,160,"<path d='M0 0H58V44H84V92H66V128H58V160H0Z' fill='#151515'/>"+slab(0,0,53,160,"#ffffff")+slab(53,49,26,38,Y)+slab(53,92,8,31,"#ffffff")),"cr":svg(100,160,"<path d='M100 0H42V30H16V74H34V116H20V146H42V160H100Z' fill='#151515'/>"+slab(47,0,53,160,"#ffffff")+slab(21,35,26,34,B)+slab(25,121,22,20,R))}}
FRAMES["futuristic"].update({"sheet-n":FRAMES["futuristic"]["sheet"],"collar-p":FRAMES["futuristic"]["collar"]}); FRAMES["simple"].update({"sheet-n":FRAMES["simple"]["sheet"],"collar-p":FRAMES["simple"]["collar"]})
missing=set(re.findall(r"--x-([a-z-]+):",SRC))-set(FRAMES["futuristic"]); assert not missing,("a frame each for the other looks, please:",missing)

# ---------- the rest ----------
EXTRA={k:open(ROOT+"/tools/look-"+k+".css",encoding="utf8").read() for k in FRAMES}
for look,T in (("futuristic",FUT),("simple",SIM)):
    o=["/* Door Run: the "+look+" look. Made by tools/looks.py from run.css and tools/look-"+look+".css, so change those and not this */",":root { "+" ".join("--x-%s: %s;"%kv for kv in FRAMES[look].items())+" }"]; last=None
    for media,sel,decl in rules(SRC):
        if sel==":root" or (sel==".dr" and any(p=="--line" for p,_ in decl)): decl=[d for d in decl if not d[0].startswith("--")]
        d=[(p,recolour(T,sel,p,v)) for p,v in decl if KEEP.match(p)]+([(p,"0") for p,v in decl if p=="border-radius"] if look=="simple" else [])   # nothing's round in the simple one
        if not d: continue
        body=sel+" { "+"; ".join("%s: %s"%x for x in d)+"; }"
        for m in reversed(media): body=m+" { "+body+" }"
        o.append(body)
    css="\n".join(o)+"\n"+re.sub(r"/\*.*?\*/\n?","",EXTRA[look],flags=re.S).strip()+"\n"; open(ROOT+"/look-"+look+".css","w",encoding="utf8").write(css); print("look-"+look+".css",len(css)//1024,"KB")
