#!/usr/bin/env python3
"""Short, narration-ready videos from the lessons already in the app.

The lesson player is rendered frame by frame at a slowed pace, so there is room to
speak over it. Consecutive lesson pages are grouped into one clip of 22-45 seconds.
Every clip gets a quiet original music bed, no voice, and a script beside it.

  python3 batch.py plan [year]
  python3 batch.py make N [--from K] [year]
"""
import json,os,re,sys,html,subprocess,pathlib,multiprocessing as mp,time,collections
ROOT=pathlib.Path('/home/claude/app'); VID=pathlib.Path('/home/claude/vid')
OUT=VID/'social'; FR=VID/'frames'; PORT=5801
FPS=int(os.environ.get('FPS','24'))
PACE=float(os.environ.get('PACE','0.78'))   # content speed; <1 holds longer
LO,HI=22.0,46.0
def catalog():
    src=(ROOT/'src/lib/catalog.ts').read_text(); f=d=None; rows=[]
    for line in src.splitlines():
        ind=len(line)-len(line.lstrip('\t')); s=line.strip()
        m=re.match(r"slug: '([a-z0-9-]+)',$",s)
        if m:
            if ind<=2: f=m.group(1)
            else: d=m.group(1)
        mc=re.match(r"\{ slug: '([a-z0-9-]+)', name: '(.*?)', code: '([^']*)', year: (\d+)",s)
        if mc: rows.append(dict(fac=f,dept=d,course=mc.group(1),cname=mc.group(2),code=mc.group(3),year=int(mc.group(4))))
    return rows
def slugify(s):
    s=html.unescape(re.sub(r'<[^>]+>',' ',s or ''))
    return (re.sub(r'-+','-',re.sub(r"[^A-Za-z0-9]+",'-',s).strip('-'))[:52] or 'part')
def text_of(h):
    h=re.sub(r'<(script|style)[^>]*>.*?</\1>','',h,flags=re.S)
    h=re.sub(r'</t[dh]>',' | ',h); h=re.sub(r'<br\s*/?>','\n',h)
    h=re.sub(r'</(div|p|li|h\d|tr|table)>','\n',h)
    t=html.unescape(re.sub(r'<[^>]+>',' ',h))
    t=re.sub(r'[ \t]+',' ',t); t=re.sub(r' \| *\n','\n',t)
    return '\n'.join(l.strip() for l in t.splitlines() if l.strip())
def plain(t):
    return re.sub(r'[^a-z0-9]+',' ',re.sub(r'\([^)]*\)',' ',(t or '').lower())).strip()

def lessons_for(year):
    # Match a lesson to a course the way the app does (src/lib/content/lessons.ts):
    # by the course slug, or by the plain course title where a university numbers it differently.
    rows=catalog(); by={}
    for r in rows:
        by.setdefault(r['course'],[]).append(r)
        by.setdefault('t:'+plain(r['cname']),[]).append(r)
    idx=json.loads((ROOT/'src/lib/content/lessons.json').read_text())
    out=[]; seen=set()
    for l in idx:
        rs=by.get(l['course']) or by.get('t:'+plain(l.get('course_title','')))
        if not rs or l['slug'] in seen: continue
        yr=min(r['year'] for r in rs)
        if year and yr!=year: continue
        seen.add(l['slug'])
        p=ROOT/'static/lesson-player/data'/(l['slug']+'.json')
        if not p.exists(): continue
        out.append((l,rs,json.loads(p.read_text())))
    return out
def groups_for(doc):
    """Group content pages (skipping the title card and the map) into 22-46s clips."""
    pages=doc['pages']; tot=doc['seconds']
    # page start times come from the player; approximate from cumulative step durations
    st=[];acc=0.0
    for pg in pages:
        st.append(acc); acc+=sum(max(a,b) for a,b in pg['steps']) if pg.get('steps') else 0
    span=[(st[i], st[i+1] if i+1<len(st) else acc) for i in range(len(st))]
    scale=tot/acc if acc else 1
    span=[(a*scale,b*scale) for a,b in span]
    out=[];cur=[]
    for i in range(2,len(pages)):
        cur.append(i)
        d=(span[cur[-1]][1]-span[cur[0]][0])/PACE
        if d>=LO or (i==len(pages)-1 and cur):
            if d>HI and len(cur)>1:
                cur.pop(); out.append(cur); cur=[i]
            else:
                out.append(cur); cur=[]
    if cur: out.append(cur)
    return [(g,span[g[0]][0],span[g[-1]][1]) for g in out if g]
def plan(year):
    items=[]
    for l,rs,doc in lessons_for(year):
        depts=sorted({'%s/%s'%(r['fac'],r['dept']) for r in rs})
        for n,(g,a,z) in enumerate(groups_for(doc),1):
            titles=[doc['pages'][i].get('title') or doc['title'] for i in g]
            items.append(dict(slug=l['slug'],pages=g,a=a,z=z,n=n,titles=titles,src=l.get('from',''),made_for=l.get('for',''),
                title=doc['title'],code=rs[0]['code'],cname=rs[0]['cname'],
                year=min(r['year'] for r in rs),depts=depts,
                dur=round((z-a)/PACE,1)))
    return items
HIDE="#bar,#parts,#list,footer,.bar,.ctrl,#play,#back,#fwd,#time,#seek{display:none!important}"
def render(job):
    it,idx=job
    from playwright.sync_api import sync_playwright
    name='%s-%s-%02d-%s'%(it['code'] or 'X',slugify(it['title']),it['n'],slugify(it['titles'][0]))
    d=OUT/(it['code'] or 'X'); d.mkdir(parents=True,exist_ok=True)
    mp4=d/(name+'.mp4')
    if mp4.exists(): return dict(skip=name)
    fdir=FR/('%05d'%idx); fdir.mkdir(parents=True,exist_ok=True)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(args=['--force-color-profile=srgb','--font-render-hinting=none','--disable-lcd-text'])
            pg=b.new_page(viewport={'width':1080,'height':1920},device_scale_factor=1)
            pg.goto(f'http://127.0.0.1:{PORT}/lesson-player/index.html#'+it['slug'])
            pg.wait_for_timeout(2200); pg.add_style_tag(content=HIDE)
            got=pg.evaluate("()=>({tot:tot,pages:L.pages.map(x=>x.html)})")
            a,z=it['a'],it['z']; dur=(z-a)/PACE; n=int(dur*FPS)
            for k in range(n):
                pg.evaluate("t=>go(t)",a+(k/float(FPS))*PACE)
                pg.screenshot(path=str(fdir/('%05d.jpg'%k)),quality=86,type='jpeg')
            b.close()
        import wm as WMMOD
        WM=WMMOD.build(it.get('src',''))
        wav=fdir/'bed.wav'
        subprocess.run([sys.executable,str(VID/'bed.py'),'%.3f'%dur,str(wav),str(idx%5)],check=True,capture_output=True)
        subprocess.run(['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',str(fdir/'%05d.jpg'),
            '-i',str(WM),'-i',str(wav),
            '-filter_complex','[0][1]overlay=0:0,format=yuv420p[v]','-map','[v]','-map','2:a',
            '-c:v','libx264','-crf','19','-preset','veryfast',
            '-af','loudnorm=I=-28:TP=-2:LRA=7','-c:a','aac','-b:a','160k','-shortest',
            '-movflags','+faststart',str(mp4)],check=True,capture_output=True)
        body='\n\n'.join('[%s]\n%s'%(it['titles'][j],text_of(got['pages'][i])) for j,i in enumerate(it['pages']))
        (d/(name+'.txt')).write_text(
"""%s - %s
%s, year %d   |   clip %d   |   %.1f seconds   |   music bed only, no voice
Source: %s
Serves: %s

WHAT IS ON SCREEN (speak over this, in your own words)
%s
"""%(it['code'],it['title'],it['cname'],it['year'],it['n'],dur,it.get('src',''),', '.join(it['depts']),body))
        return dict(ok=name,seconds=round(dur,1))
    except Exception as e:
        return dict(err=str(e)[:160],item=name)
    finally: subprocess.run(['rm','-rf',str(fdir)])
def interleave(items,key):
    import collections
    g=collections.OrderedDict()
    for it in items: g.setdefault(key(it),[]).append(it)
    out=[];ks=list(g)
    while any(g[k] for k in ks):
        for k in ks:
            if g[k]: out.append(g[k].pop(0))
    return out

if __name__=='__main__':
    cmd=sys.argv[1]; yr=1
    items=interleave(plan(yr),lambda i:i['code'])
    if cmd=='plan':
        print('year-%d clips: %d   (pace %.2f, target %d-%ds)'%(yr,len(items),PACE,LO,HI))
        ds=[i['dur'] for i in items]
        print('length: min %.0fs  median %.0fs  max %.0fs  total %.0f min'%(min(ds),sorted(ds)[len(ds)//2],max(ds),sum(ds)/60))
        c=collections.Counter()
        for i in items:
            for dp in i['depts']: c[dp]+=1
        for k,v in c.most_common(): print('   %-50s %d'%(k,v))
        for i in items[:8]: print('   %-9s %-26s clip %d  %-34s %4.0fs'%(i['code'],i['title'],i['n'],' + '.join(i['titles'])[:34],i['dur']))
    elif cmd=='make':
        n=int(sys.argv[2]); fr=int(sys.argv[3]) if len(sys.argv)>3 else 0
        def done(it):
            d=OUT/(it['code'] or 'X')
            return any(d.glob('%s-%s-%02d-*.mp4'%(it['code'] or 'X',slugify(it['title']),it['n'])))
        todo=[(it,i) for i,it in enumerate(items) if not done(it)]
        print('%d of %d still to render'%(len(todo),len(items)),flush=True)
        sel=todo[fr:fr+n]
        t0=time.time()
        with mp.Pool(int(os.environ.get('W','6'))) as pool:
            for r in pool.imap_unordered(render,sel): print(json.dumps(r))
        print('elapsed %.1fs'%(time.time()-t0))
