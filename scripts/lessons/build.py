#!/usr/bin/env python3
"""Lessons drawn by code (the same decision as Grant App UTME, 29 Dec 2026): one page, static/lesson-player/index.html,
draws each lesson from a small data file. No video, no sound, and it opens again with no network.

Source : scripts/lessons/src/*.txt        one line per step; "|| ..." after a line is an old voice script and is ignored
         scripts/lessons/diagrams.py      the SVG diagrams, by name
Output : static/lesson-player/data/<slug>.json
         static/lesson-player/fonts/      the maths fonts the lessons use
         src/lib/content/lessons.json     the index the app reads

         scripts/lessons/courses/*.txt    lessons and essay questions written to published course outlines (format: README there)
         static/lesson-player/essays/<course>.json and src/lib/content/essays.json   essay questions with their marking guides

A fact in a university note is never corrected in silence: use an "n" line, "what the notes say | annotation".

Usage: python3 scripts/lessons/build.py            needs node_modules (npm ci) for KaTeX
       python3 scripts/lessons/build.py --check    exit 1 if the files on disk are stale
"""
import html
import json
import pathlib
import re
import shutil
import subprocess
import sys
import base64

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
from diagrams import D  # noqa: E402

# Students see course titles, not codes (DECISIONS 2026-10-30), so a lesson carries the title.
TITLES = {'BIO102': 'General Biology II', 'PHY102': 'General Physics II', 'CHM102': 'General Chemistry II',
          'GST112': 'Nigerian Peoples and Culture', 'MCB102': 'Laboratory Organisation and Management'}

# Every lesson says which university its material is from and which it is mostly for (founder, 29 Dec 2026).
# A university is named as the source only when the file itself names it.
AAUA, NOUN, UNNAMED = 'Adekunle Ajasin University', 'National Open University of Nigeria', 'University not named in the source'
FROM = {'PHY102': f'Past questions: {AAUA}, 2023/2024. Notes: {UNNAMED[0].lower() + UNNAMED[1:]}', 'MCB102': AAUA,
        'GST112-4': NOUN, 'GST112-5': NOUN}
MOSTLY_FOR = AAUA


def origin(v):
    if v.get('outline'):
        return OUTLINES[v['outline']]
    return FROM.get(f"{v['code']}-{v['n']}") or FROM.get(v['code']) or UNNAMED

# Lessons in courses/ are Grant App's own text, written to a published outline. The outline is named, never claimed as the
# source of the words. "general" means no single outline was read for that course.
OUTLINES = {
    'general': 'Outline: general NUC-level course content, not one university',
    'udus': 'Outline: Usmanu Danfodiyo University, Sokoto (Nursing handbook, 2023)',
    'mouauc': 'Outline: Michael Okpara University of Agriculture, Umudike (Civil Engineering handbook, CCMAS)',
    'mouauch': 'Outline: Michael Okpara University of Agriculture, Umudike (Chemical Engineering handbook, CCMAS)',
    'iuopet': 'Outline: Igbinedion University, Okada (Petroleum Engineering handbook, 2021 to 2026)',
    'abumet': 'Outline: Ahmadu Bello University, Zaria (Metallurgical and Materials Engineering handbook)',
    'abuagr': 'Outline: Ahmadu Bello University, Zaria (Agricultural and Bio-Resources Engineering handbook, 2025)',
    'unizik': 'Outline: Nnamdi Azikiwe University, Awka (Electrical Engineering course descriptions)',
    'mb': 'Outline: University of Benin MBBS curriculum (Anatomy, Physiology and Biochemistry, 200 to 300 level). Drawings by Grant App',
    'ccmasm': 'Outline: national core curriculum for Medicine (CCMAS, federal course listing)',
}
EVERYONE = 'every university that teaches this course'
EVERYONE_MB = 'medical students preparing for the 1st MB, at every university'


def slugify(t):
    return re.sub('[^a-z0-9]+', '-', re.sub(r'\([^)]*\)', ' ', t).lower()).strip('-')


def parse_courses(fn):
    """courses/*.txt -> [(lesson, essays)], one lesson and its essay questions for each course."""
    out, v, q = [], None, None
    for no, ln in enumerate(fn.read_text(encoding='utf-8').splitlines(), 1):
        if not ln.strip():
            continue
        k, _, rest = ln.partition(' ')
        if k == '#':
            course, title, adj, outline = rest.split('|')
            assert outline in OUTLINES, f'{fn.name}:{no} unknown outline {outline}'
            slug = slugify(course)
            TITLES[slug] = course
            v = dict(code=slug, n=1, title=title, slug=f'1-{slug}', id=f'{slug}-1', adj=adj, scenes=[], outline=outline)
            q = []
            out.append((v, q))
        elif k == 'S':
            v['spine'] = (rest, '')
        elif k == '##':
            v['scenes'].append(dict(title=rest, steps=[]))
        elif k == 'E':
            marks, prompt = rest.split('|', 1)
            q.append(dict(prompt=prompt, marks=int(marks), points=[]))
        elif k == '+':
            m, name, text = rest.split('|')
            q[-1]['points'].append([int(m), name, text])
        elif k == 'f':  # one formula to a line: a row of them is too small to read on a phone
            v['scenes'][-1]['steps'] += [('f', x.strip().rstrip(','), '') for x in rest.split(r'\qquad')]
        else:
            assert k in ('l', 's', 't', 'r', 'f', 'q', 'a', 'n', 'd'), f'{fn.name}:{no} {ln}'
            v['scenes'][-1]['steps'].append((k, rest, ''))
    for v, q in out:
        assert q, v['code']  # a course whose lessons are in src/ has essay questions only
        for x in q:
            assert sum(p[0] for p in x['points']) == x['marks'], f"marks do not add up: {v['code']}: {x['prompt']}"
    return out


def fx(s,sub=True):
    s=html.escape(s,quote=False)
    s=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s)
    s=re.sub(r'(?<![*\w])\*(?!\s)([^*]+?)\*(?![*\w])',r'<i>\1</i>',s)
    s=re.sub(r'-&gt;\[(.*?)\]',lambda m:f'<span class=ar><i>{m[1] or "&nbsp;"}</i><u></u></span>',s).replace('-&gt;','<span class=ar><i>&nbsp;</i><u></u></span>')
    s=re.sub(r'\^(\{[^}]*\}|[\w+•−])',lambda m:'<sup>'+m[1].strip('{}')+'</sup>',s)
    s=re.sub(r'(?<!_)_(\{[^}]*\}|\w)',lambda m:'<sub>'+m[1].strip('{}')+'</sub>',s)
    return s
def parse(fn):
    V=[];v=None
    for ln in open(fn,encoding='utf-8'):
        ln=ln.rstrip('\n')
        if not ln.strip():continue
        if ln[0]=='@':
            c,n,t,slug,adj=ln[1:].split('|');v=dict(code=c,n=int(n),title=t,slug=f'{n}-{c}-{slug}',adj=adj,scenes=[]);V.append(v);continue
        if ln.startswith('## '):v['scenes'].append(dict(title=ln[3:],steps=[]));continue
        k,rest=ln.split(' ',1);assert '||' in rest,ln
        b,say=[x.strip() for x in rest.rsplit('||',1)]
        if k=='spine':v['spine']=(b,say)
        else:v['scenes'][-1]['steps'].append((k,b,say))
    return V
def pages(v):
    out=[]
    code=TITLES[v['code']]
    def pg(title,items,facts=0):
        # items: (html, say, live, pause)
        h='';st=[];i=0;tab=None
        for k,b,say in items:
            s=len(st);live=0;pause=0
            if k in 'tr' and k=='t':
                if tab:h+='</table>'
                cols=b.split('|');h+=f'<table data-s={s}><tr>'+''.join(f'<th>{fx(x.strip())}</th>' for x in cols)+'</tr>';tab=1
            elif k=='r':
                c=[x.strip() for x in b.split('|')];h+=f'<tr class=r data-s={s}>'+''.join(f'<td>{fx(x)}</td>' for x in c)+'</tr>'
            else:
                if tab:h+='</table>';tab=None
                if k=='d':h+=f'<div data-s={s}>{D[b][0]}</div>';live=1+D[b][1]
                elif k=='f':h+=f'<div class=f data-s={s}><span data-tex="{html.escape(b)}"></span></div>'
                elif k=='H':h+=b.replace('DS',f'data-s={s}')
                elif k=='n':
                    x,y=b.split('|',1);h+=f'<div class=n data-s={s}><p><u>{'In the past question' if re.search('past question|printed option',x) else 'In the notes'}</u>{fx(x.strip())}</p><p><u>Annotation</u>{fx(y.strip())}</p></div>'
                else:
                    h+=f'<div class={k} data-s={s}>{fx(b)}</div>'
                    if k=='q':pause=2.2
            st.append((say,live,pause))
        if tab:h+='</table>'
        out.append(dict(code=code,title=title,html=h,steps=st))
    pg('',[('H',f'<div class=code DS>{code}</div>',''),('H',f'<div class=big DS>{v["title"]}</div>',f'{v["title"]}.'),('H',f'<div class=s DS>{fx(v["spine"][0])}</div>',v['spine'][1])])
    names=[s['title'] for s in v['scenes']]
    m=[('H',f'<div class=m DS><i>{i+1}</i><span>{n}</span></div>',f'This lesson has {len(names)} parts.' if i==0 else '') for i,n in enumerate(names)]
    m.append(('H',f'<div class=l DS style="margin-top:14px;color:#AEB6CE;font-size:40px"><b>Connects to:</b> {v["adj"]}</div>',''))
    pg('Map of the lesson',m)
    for s in v['scenes']:pg(s['title'],s['steps'])
    return out


def words(h, i):
    k = h.find(f'data-s={i}>')
    if k < 0:
        return 0, ''
    m = re.search(r'<(\w+)[^<]*$', h[:k + 1])
    e = h.find('data-s=%d>' % (i + 1), k)
    seg = h[k + len(f'data-s={i}>'):e if e > 0 else len(h)]
    if '<svg' in seg:
        return 0, 'svg'
    if 'data-tex' in seg:
        return 0, 'tex'
    return len(re.sub('<[^>]+>', ' ', seg).split()), m[1] if m else ''


def seconds(p, i):
    """Time on screen: reading speed for text, longer for a diagram or a formula, a pause after a question."""
    if len(p['steps'][i]) == 4:  # an illustrated page sets its own time
        return p['steps'][i][3]
    _, live, pause = p['steps'][i]
    w, tag = words(p['html'], i)
    if p['title'] == 'Map of the lesson':
        h = .45
    elif live:
        h = 11 if live == 2 else 9.5
    elif tag == 'tex':
        h = 4.2
    else:
        h = .9 + w / 2.7 + (3.0 if pause else 0)
    if p['title'].startswith('Facts'):
        h = max(1.3, h * .75)
    return round(h + (3.0 if i == len(p['steps']) - 1 else 0), 2)


def tex(all_pages):
    """Every formula once through KaTeX, so the phone gets finished markup and no maths library."""
    found = sorted({html.unescape(m) for p in all_pages for m in re.findall(r'data-tex="([^"]*)"', p['html'])})
    js = ("const k=require('katex');const a=JSON.parse(require('fs').readFileSync(0));"
          "console.log(JSON.stringify(a.map(t=>k.renderToString(t,{output:'html',throwOnError:true}))))")
    r = subprocess.run(['node', '-e', js], input=json.dumps(found), capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit(r.stderr)
    return dict(zip(found, json.loads(r.stdout)))


def player(pack=None):
    """The page that plays a lesson. With a pack it carries its lessons, fonts and mark inside and needs nothing else."""
    s = (HERE / 'player.html').read_text(encoding='utf-8')
    css = (ROOT / 'static/lesson-player/katex.css').read_text(encoding='utf-8')
    a, b = s.rindex('<script>') + 8, s.rindex('</script>')
    r = subprocess.run(['node', '-e', "const c=require('fs').readFileSync(0,'utf8');console.log(require('esbuild').transformSync(c,{target:'es2015',minifyWhitespace:true}).code)"],
                       input=s[a:b], capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit(r.stderr)
    s = s[:a] + r.stdout + s[b:]
    if pack:
        body = json.dumps(pack, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        s = s.replace('<!--PACK-->', f'<script>var PACK={body}</script>')
        if 'katex' not in body:
            css = ''
        img = base64.b64encode((ROOT / 'static/brand/cap-cream.webp').read_bytes()).decode()
        s = s.replace('/brand/cap-cream.webp', f'data:image/webp;base64,{img}')
    s = s.replace('<!--PACK-->', '').replace('<!--HEAD-->', f'<style>{css}</style>' if css else '')
    if pack:
        s = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((ROOT / 'static/lesson-player' / m[1].strip('\'"')).read_bytes()).decode() + ')', s)
    return s


def tracks(index):
    """src/lib/content/tracks.json, with each group's lessons found by course. One page to a track."""
    for t in json.loads((ROOT / 'src/lib/content/tracks.json').read_text(encoding='utf-8')):
        groups = [dict(title=g['title'], slugs=[x['slug'] for c in g['courses'] for x in index if x['course_title'] == c]) for g in t['groups']]
        assert all(g['slugs'] for g in groups), (t['slug'], [g['title'] for g in groups if not g['slugs']])
        yield dict(file=t['slug'], title=t['title'], note=t['about'], groups=groups)


def main():
    lessons = sum((parse(HERE / 'src' / f'{f}.txt') for f in ('bio', 'phy', 'chm', 'chm2', 'gst', 'mcb')), [])
    written = sum((parse_courses(f) for f in sorted((HERE / 'courses').glob('*.txt'))), [])
    ids = [v['code'] for v, _ in written]
    assert len(ids) == len(set(ids)), f'course written twice: {sorted(x for x in ids if ids.count(x) > 1)}'
    lessons += [v for v, _ in written if v['scenes']]
    built = [(v, pages(v)) for v in lessons]
    import drawn  # the illustrated series for qualifying exams: scripts/lessons/drawn
    for v, ps in drawn.lessons(fx):
        TITLES[v['code']] = v['course']
        built.append((v, ps))
    done = tex([p for _, ps in built for p in ps])
    out, index = {}, []
    for v, ps in built:
        n, code, rest = v['slug'].split('-', 2) if 'id' not in v else ('', '', '')
        slug = v.get('id') or f'{code}-{n}-{rest}'.lower()
        body = []
        for p in ps:
            h = re.sub(r'<span data-tex="([^"]*)"></span>', lambda m: f'<span class="tx">{done[html.unescape(m[1])]}</span>', p['html'])
            steps = [[s[1], seconds(p, i)] for i, s in enumerate(p['steps'])]
            body.append({'title': p['title'], 'html': h, 'steps': steps})
        total = round(sum(s[1] for p in body for s in p['steps']))
        doc = {'code': ps[0]['code'], 'title': v['title'], 'seconds': total, 'pages': body}
        out[ROOT / 'static/lesson-player/data' / f'{slug}.json'] = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
        index.append({'slug': slug, 'course': v['code'].lower(), 'course_title': TITLES[v['code']], 'from': origin(v), 'for': EVERYONE_MB if v.get('drawn') else EVERYONE if v.get('outline') else MOSTLY_FOR, 'n': v['n'], 'title': v['title'], 'seconds': total,
                      'parts': [s['title'] for s in v['scenes'] if not s['title'].startswith('Facts')]})
    order = {}
    for x in index:
        order.setdefault(x['course'], len(order))
    index.sort(key=lambda x: (order[x['course']], x['n']))
    out[ROOT / 'src/lib/content/lessons.json'] = '[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in index) + '\n]\n'

    essays = []
    for v, qs in written:
        doc = {'course': TITLES[v['code']], 'questions': qs}
        out[ROOT / 'static/lesson-player/essays' / f"{v['code']}.json"] = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
        essays.append({'slug': v['code'], 'course_title': TITLES[v['code']], 'count': len(qs), 'from': origin(v)})
    out[ROOT / 'src/lib/content/essays.json'] = '[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in essays) + '\n]\n'

    out[ROOT / 'static/lesson-player/index.html'] = player()
    # Every lesson and essay in one file. It compresses to about the size of a photo, and the app saves it when it installs.
    docs = {p.stem: json.loads(t) for p, t in out.items() if p.parent.name == 'data'}
    out[ROOT / 'static/lesson-player/all.json'] = json.dumps({'data': docs, 'essays': {p.stem: json.loads(t) for p, t in out.items() if p.parent.name == 'essays'}}, ensure_ascii=False, separators=(',', ':'))
    for t in tracks(index):
        out[ROOT / 'static/lesson-player/tracks' / f"{t['file']}.html"] = player(dict(title=t['title'], note=t['note'], groups=t['groups'], lessons={x: docs[x] for g in t['groups'] for x in g['slugs']}))

    if '--check' in sys.argv:
        stale = [str(p.relative_to(ROOT)) for p, t in out.items() if not p.exists() or p.read_text(encoding='utf-8') != t]
        extra = [p.name for d in ('data', 'essays', 'tracks') for p in (ROOT / 'static/lesson-player' / d).glob('*.*') if p not in out]
        if stale or extra:
            sys.exit(f'lessons are out of date: {stale + extra}')
        print(f'lessons are current: {len(index)}')
        return
    for d in ('data', 'essays', 'tracks'):
        shutil.rmtree(ROOT / 'static/lesson-player' / d, ignore_errors=True)
        (ROOT / 'static/lesson-player' / d).mkdir(parents=True)
    for p, t in out.items():
        p.write_text(t, encoding='utf-8')
    print(len(index), 'lessons', sum(e['count'] for e in essays), 'essay questions', round(sum(len(t.encode()) for t in out.values()) / 1024), 'KB')


if __name__ == '__main__':
    main()
