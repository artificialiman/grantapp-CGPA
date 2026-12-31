#!/usr/bin/env python3
"""One question, one video. About 50 seconds each: read, think, reveal, why.

  python3 qbatch.py plan [year]
  python3 qbatch.py make N [FROM]
"""
import json,os,re,sys,subprocess,pathlib,multiprocessing as mp,time,collections
ROOT=pathlib.Path('/home/claude/app'); VID=pathlib.Path('/home/claude/vid')
OUT=VID/'social-q'; FR=VID/'qframes'; PORT=5802
FPS=int(os.environ.get('FPS','24'))
URL='getfirstclass.vercel.app'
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
def slug(s): return (re.sub(r'-+','-',re.sub(r'[^A-Za-z0-9]+','-',s).strip('-'))[:46] or 'q')
def plan(year=1):
    rows=catalog(); by={}
    for r in rows: by.setdefault(r['course'],[]).append(r)
    items=[];seen=set()
    for p in sorted((ROOT/'content').glob('*/*.json')):
        doc=json.loads(p.read_text(encoding='utf-8')); cs=doc['course_slug']
        rs=by.get(cs)
        if not rs: continue
        yr=min(r['year'] for r in rs)
        if year and yr!=year: continue
        key=(cs,)
        if key in seen: continue
        seen.add(key)
        depts=sorted({'%s/%s'%(r['fac'],r['dept']) for r in rs})
        for q in doc['questions']:
            if q.get('status')!='approved' or q.get('type','mcq')!='mcq': continue
            if not (2<=len(q.get('options',[]))<=5): continue
            ch=len(q['prompt'])+sum(len(o['text']) for o in q['options'])
            D=max(44.0,min(62.0,44+ch*0.035))
            items.append(dict(qid=q['id'],course=cs,code=rs[0]['code'],cname=rs[0]['cname'],
                year=yr,depts=depts,prompt=q['prompt'],options=q['options'],
                answer=q['correct_option_id'],why=q.get('explanation',''),D=round(D,1)))
    return items
def render(job):
    it,idx=job
    from playwright.sync_api import sync_playwright
    name='%s-%s-%s'%(it['code'] or 'X',it['qid'],slug(it['prompt']))
    d=OUT/(it['code'] or 'X'); d.mkdir(parents=True,exist_ok=True)
    mp4=d/(name+'.mp4')
    if mp4.exists(): return dict(skip=name)
    fdir=FR/('%05d'%idx); fdir.mkdir(parents=True,exist_ok=True)
    D=it['D']
    T=dict(q=0.9,o=3.0,step=0.55,think=6.8,rev=D-16.0,why=D-14.0,cta=D-5.0)
    payload=dict(code=it['code'],course=it['cname'],tag='Year %d  -  %s'%(it['year'],it['code']),
        prompt=it['prompt'],options=it['options'],answer=it['answer'],why=it['why'],
        cta='',T=T)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(args=['--force-color-profile=srgb','--font-render-hinting=none','--disable-lcd-text'])
            pg=b.new_page(viewport={'width':1080,'height':1920},device_scale_factor=1)
            pg.goto(f'http://127.0.0.1:{PORT}/q.html'); pg.wait_for_timeout(700)
            pg.evaluate("q=>load(q)",payload)
            n=int(D*FPS)
            for k in range(n):
                pg.evaluate("t=>seek(t)",k/float(FPS))
                pg.screenshot(path=str(fdir/('%05d.jpg'%k)),quality=86,type='jpeg')
            b.close()
        import wm as WMMOD
        WM=WMMOD.build('general NUC-level questions, not one university')
        wav=fdir/'bed.wav'
        subprocess.run([sys.executable,str(VID/'bed.py'),'%.3f'%D,str(wav),str(idx%5)],check=True,capture_output=True)
        subprocess.run(['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',str(fdir/'%05d.jpg'),
            '-i',str(WM),'-i',str(wav),
            '-filter_complex','[0][1]overlay=0:0,format=yuv420p[v]','-map','[v]','-map','2:a',
            '-c:v','libx264','-crf','19','-preset','veryfast',
            '-af','loudnorm=I=-28:TP=-2:LRA=7','-c:a','aac','-b:a','160k','-shortest',
            '-movflags','+faststart',str(mp4)],check=True,capture_output=True)
        ans=[o['text'] for o in it['options'] if o['id']==it['answer']]
        (d/(name+'.txt')).write_text(
"""%s - %s (%s), year %d
%.0f seconds  |  music bed only, no voice  |  %s
Serves: %s

QUESTION
%s
%s

ANSWER  %s) %s
WHY     %s

TO SAY: read the question, let the bar run while you hint at the trap,
then name the answer at the reveal and give the reason in your own words.
"""%(it['code'],it['qid'],it['cname'],it['year'],D,URL,', '.join(it['depts']),
     it['prompt'],'\n'.join('  %s) %s'%(o['id'],o['text']) for o in it['options']),
     it['answer'],ans[0] if ans else '?',it['why']))
        return dict(ok=name,seconds=D)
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
    cmd=sys.argv[1]; items=interleave(plan(1),lambda i:i['code'])
    if cmd=='plan':
        print('year-1 question clips: %d'%len(items))
        ds=[i['D'] for i in items]
        print('average %.1fs  (min %.0f max %.0f)  total %.1f hours'%(sum(ds)/len(ds),min(ds),max(ds),sum(ds)/3600))
        c=collections.Counter()
        for i in items:
            for dp in i['depts']: c[dp]+=1
        for k,v in c.most_common(): print('   %-50s %d'%(k,v))
    elif cmd=='make':
        n=int(sys.argv[2]); fr=int(sys.argv[3]) if len(sys.argv)>3 else 0
        def done(it):
            d=OUT/(it['code'] or 'X')
            return any(d.glob('%s-%s-*.mp4'%(it['code'] or 'X',it['qid'])))
        todo=[(it,i) for i,it in enumerate(items) if not done(it)]
        print('%d of %d still to render'%(len(todo),len(items)),flush=True)
        sel=todo[fr:fr+n]
        with mp.Pool(int(os.environ.get('W','2'))) as pool:
            for r in pool.imap_unordered(render,sel): print(json.dumps(r),flush=True)
