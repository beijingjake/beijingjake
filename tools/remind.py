"""remind.py: the calendar files behind "Remind me tomorrow" in Door Run. One for each time of day in each language, in remind/.
     python3 -I tools/remind.py <the site's folder> [the first day, like 20261225. Tomorrow if you leave it out]
   Run it with each release, after tools/lang/build.js. The times are the ones in run.js (TIMES). They've no time zone in them, so 18:00 is six in the evening wherever somebody is"""
import sys,os,re,json,datetime
S=os.path.abspath(sys.argv[1]); day=sys.argv[2] if len(sys.argv)>2 else (datetime.date.today()+datetime.timedelta(1)).strftime("%Y%m%d"); O=os.path.join(S,"remind"); os.makedirs(O,exist_ok=True)
for f in os.listdir(O): os.remove(os.path.join(O,f))
times=json.loads("["+re.search(r"TIMES = \[([^\]]+)\]",open(S+"/run.js",encoding="utf8").read()).group(1)+"]"); EN="Today's Door Run"; names={"en":EN}
for f in sorted(os.listdir(S+"/lang")):
    m=re.fullmatch(r"([a-z]{2})\.js",f)
    if m: names[m.group(1)]=json.loads(re.search(r"window\.BJ_LINES = (\{.*\});",open(S+"/lang/"+f,encoding="utf8").read(),re.S).group(1)).get(EN) or sys.exit(f+" hasn't got "+EN)
def fold(l):   # no line longer than 75 bytes, and never cut in the middle of a letter
    out=[]; cur=""
    for c in l:
        if len((cur+c).encode())>73: out.append(cur); cur=" "
        cur+=c
    return "\r\n".join(out+[cur])
safe=lambda s: s.replace("\\","\\\\").replace(";","\\;").replace(",","\\,")
for l,name in names.items():
    url="https://doorrun.io/"+("" if l=="en" else "?lang="+l)+"#today"
    for t in times:
        L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Beijing Jake//Door Run//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:daily-doors-"+t+"@doorrun.io","DTSTAMP:"+datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ"),"DTSTART:"+day+"T"+t+"00","DURATION:PT5M","RRULE:FREQ=DAILY","SUMMARY:"+safe(name),"DESCRIPTION:"+safe(url),"URL:"+url,"TRANSP:TRANSPARENT","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+safe(name),"TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"]
        open(os.path.join(O,l+"-"+t+".ics"),"w",encoding="utf8",newline="").write("\r\n".join(fold(x) for x in L)+"\r\n")
print(len(names),"languages,",len(times),"times, from",day)
