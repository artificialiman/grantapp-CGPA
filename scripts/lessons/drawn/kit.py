"""Drawing kit for the illustrated series. A page is one picture that grows: each step adds a part and a caption.
Units: 920 wide, up to about 980 high. Text 32 or more, or it cannot be read on a phone.
The last step of a picture can be recall(): the labels go, the student names the parts, the labels return."""
import math, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from diagrams import L, S, C, T, A, M, P, CR, RD, GD, MU, BL, GN, NV  # noqa: F401
PU = '#B79BF2'; PK = '#F29BB2'; SK = '#D9A98A'; BN = '#E9DFC8'; DK = '#1B2650'; OR = '#F2A65A'
LESSONS = []


def sm(ps, closed=False, k=.18):
    """A smooth path through points."""
    n = len(ps); g = lambda i: ps[i % n] if closed else ps[max(0, min(n - 1, i))]
    d = f'M{ps[0][0]} {ps[0][1]}'
    for i in range(n if closed else n - 1):
        a, b, c, e = g(i - 1), g(i), g(i + 1), g(i + 2)
        d += f'C{b[0]+(c[0]-a[0])*k:.0f} {b[1]+(c[1]-a[1])*k:.0f} {c[0]-(e[0]-b[0])*k:.0f} {c[1]-(e[1]-b[1])*k:.0f} {c[0]} {c[1]}'
    return d + ('Z' if closed else '')


def shape(ps, fill, c=CR, a=0, b=.4, w=5, o=1): return S(sm(ps, True), c, a, b, w, fill, f'fill-opacity="{o}"')
def poly(ps, fill='none', c=CR, a=0, b=.4, w=5): return S('M' + 'L'.join(f'{x} {y}' for x, y in ps) + 'Z', c, a, b, w, fill)
def tube(ps, w=18, c=RD, a=0, b=.8): return L(sm(ps), c, a, b, w)
def line(ps, c=GD, a=0, b=.8, w=8): return L(sm(ps), c, a, b, w)
def dash(d, c=MU, a=0, b=.4, w=4): return S(d, c, a, b, w, 'none', 'stroke-dasharray="14 12"')


def lab(x, y, t, to=None, an='start', c=CR, z=34, a=.5, b=.8, w=600):
    """A label, with a line to the part it names. '/' starts a new line. It can be hidden for recall."""
    ls = t.split('/'); g = ''
    if to:
        n = len(ls); sx = x - 10 if an == 'start' else x + 10 if an == 'end' else x
        sy = y - z * .34 + (n - 1) * z * .55 if an != 'middle' else (y + 12 + (n - 1) * z * 1.1 if to[1] > y else y - z)
        g = S(f'M{sx:.0f} {sy:.0f}L{to[0]} {to[1]}', c, a, b, 2.5) + C(to[0], to[1], 6, c, a, b)
    body = ''.join(T(x, round(y + i * z * 1.1), s, z, c, an, a, b, w) for i, s in enumerate(ls))
    qx = {'start': x + 14, 'end': x - 14, 'middle': x}[an]
    return g + f'<g class="lb">{body}</g><text class="qm" x="{qx}" y="{y+2}" font-size="{z+6}" font-weight="800" fill="{RD}" text-anchor="middle">?</text>'


def note(x, y, t, c=MU, z=32, an='middle', a=.4, b=.7, w=500):
    return ''.join(T(x, round(y + i * z * 1.15), s, z, c, an, a, b, w) for i, s in enumerate(t.split('/')))


def box(x, y, w, h, t, c=CR, fill=DK, a=0, b=.3, z=34, tc=None, r=16):
    ls = t.split('/'); y0 = y + h / 2 + z * .35 - (len(ls) - 1) * z * .55
    return (f'<rect class="fd" data-a="{a}" data-b="{b}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{c}" stroke-width="4"/>'
            + '<g class="lb">' + ''.join(T(x + w / 2, round(y0 + i * z * 1.1), s, z, tc or CR, 'middle', a, b) for i, s in enumerate(ls)) + '</g>'
            + f'<text class="qm" x="{x+w/2}" y="{y+h/2+12}" font-size="40" font-weight="800" fill="{RD}" text-anchor="middle">?</text>')


def path(items, x=300, w=330, y=20, h=66, gap=74, right=True):
    """A pathway down the page. items: (compound, enzyme, note, colour) where the enzyme leads to the next compound."""
    out = []
    for i, it in enumerate(items):
        name, enz, side, col = (list(it) + [None] * 4)[:4]
        yy = y + i * (h + gap); g = ''
        if i:
            p = (list(items[i - 1]) + [None] * 4)[:4]
            g += A(x + w / 2, yy - gap + 4, x + w / 2, yy - 6, p[3] or CR, 0, .4, 6, 18)
            if p[1]: g += lab(x + w / 2 + 26, yy - gap / 2 + 11, p[1], None, 'start', p[3] or GD, 32, .2, .5)
            if p[2]: g += note(x + w / 2 - 26, yy - gap / 2 + 11, p[2], BL, 32, 'end', .3, .6, 600)
        out.append(g + box(x, yy, w, h, name, CR if not i else CR, DK, .4 if i else 0, .7 if i else .3))
    return out


def ring(items, cx=460, cy=430, r=300, bw=236, bh=62, z=32):
    """A cycle, clockwise from the top. items: (compound, step label, colour)."""
    n = len(items); pt = lambda i, q=r: (cx + q * math.sin(2 * math.pi * i / n), cy - q * math.cos(2 * math.pi * i / n)); out = []
    for i, it in enumerate(items):
        name, step, col = (list(it) + [None] * 3)[:3]; x, y = pt(i)
        out.append(dict(x=x, y=y, box=box(round(x - bw / 2), round(y - bh / 2), bw, bh, name, CR, DK, .35 if i else 0, .65 if i else .3, z),
                        arc=lambda a=0, b=.4, i=i, c=col: arc(cx, cy, r, 360 * i / n, 360 * (i + 1) / n, c or GD, a, b)))
    return out, pt


def arc(cx, cy, r, d0, d1, c=GD, a=0, b=.4, w=7, head=True):
    f = lambda d: (cx + r * math.sin(math.radians(d)), cy - r * math.cos(math.radians(d)))
    (x0, y0), (x1, y1) = f(d0), f(d1); big = 1 if abs(d1 - d0) > 180 else 0; sw = 1 if d1 > d0 else 0
    g = L(f'M{x0:.0f} {y0:.0f}A{r} {r} 0 {big} {sw} {x1:.0f} {y1:.0f}', c, a, b, w)
    if head:
        m = (d0 + d1) / 2; x, y = f(m); t = math.radians(m) + (0 if sw else math.pi); ux, uy = math.cos(t), math.sin(t)
        g += S(f'M{x-ux*16-uy*13:.0f} {y-uy*16+ux*13:.0f}L{x+ux*8:.0f} {y+uy*8:.0f}L{x-ux*16+uy*13:.0f} {y-uy*16-ux*13:.0f}', c, a, b, w)
    return g


def axes(x0, y0, x1, y1, xl, yl, a=0, b=.4):
    return (L(f'M{x0} {y0}V{y1}H{x1}', MU, a, b, 5) + T(x1, y1 + 46, xl, 32, MU, 'end', a, b) + T(x0, y0 - 18, yl, 32, MU, 'start', a, b))


class Lesson:
    def __init__(self, subj, n, title, spine, adj):
        self.v = dict(code='mb-' + subj, course={'ana': '1st MB Anatomy', 'phy': '1st MB Physiology', 'bch': '1st MB Biochemistry'}[subj],
                      n=n, title=title, id=f'mb-{subj}-{n}', slug='', outline='mb', drawn=True, adj=adj, scenes=[])
        self.spine = spine; self.pg = []; LESSONS.append(self)

    def pic(self, title, steps, h=900, recall=True, secs=None):
        """steps: (drawing, caption). The picture stays; the caption changes."""
        self.pg.append(('pic', title, steps, h, recall, secs)); return self

    def text(self, title, items):
        """items: (kind, text) with the kinds of build.py: l s t r q a f."""
        self.pg.append(('text', title, items)); return self

    def pages(self, fx):
        out = []; code = self.v['course']
        out.append(dict(code=code, title='', html=f'<div class=code data-s=0>{code}</div><div class=big data-s=1>{self.v["title"]}</div><div class=s data-s=2>{fx(self.spine)}</div>',
                        steps=[('', 0, 0, 1.2), ('', 0, 0, 1.6), ('', 0, 0, round(2 + len(self.spine.split()) / 2.7, 2))]))
        for p in self.pg:
            self.v['scenes'].append(dict(title=p[1]))
            if p[0] == 'pic':
                _, title, steps, h, rec, secs = p; g = cap = ''; st = []
                for i, (d, c) in enumerate(steps):
                    g += f'<g class=sg data-s={i}>{d}</g>'; cap += f'<p class=cp data-s={i}>{fx(c)}</p>'
                    st.append(('', 3, 0, round(max(4.2, 2.6 + len(c.split()) / 2.5) + (1.6 if i == len(steps) - 1 and not rec else 0), 2)))
                if rec:
                    i = len(steps); cap += f'<p class=cp data-s={i}>{"Name each part before the labels return." if rec is True else fx(rec)}</p>'; st.append(('', 3, 0, 14))
                r = f' data-r={len(steps)}' if rec else ''
                out.append(dict(code=code, title=title, html=f'<div class=st><svg viewBox="0 0 920 {h}"{r}>{g}</svg><div class=cs>{cap}</div></div>', steps=st))
            else:
                h = ''; st = []; tab = 0
                for k, b in p[2]:
                    s = len(st); w = len(b.split())
                    if tab and k != 'r': h += '</table>'; tab = 0
                    if k == 't': h += f'<table data-s={s}><tr>' + ''.join(f'<th>{fx(x)}</th>' for x in b.split('|')) + '</tr>'; tab = 1
                    elif k == 'r': h += f'<tr class=r data-s={s}>' + ''.join(f'<td>{fx(x)}</td>' for x in b.split('|')) + '</tr>'
                    elif k == 'f': h += f'<div class=f data-s={s}><span data-tex="{b}"></span></div>'
                    else: h += f'<div class={k} data-s={s}>{fx(b)}</div>'
                    st.append(('', 0, 0, round(4.2 if k == 'f' else .9 + w / 2.7 + (3 if k == 'q' else 0) + (2.5 if s == len(p[2]) - 1 else 0), 2)))
                out.append(dict(code=code, title=p[1], html=h + ('</table>' if tab else ''), steps=st))
        return out


def quiz(l, *qa):
    return l.text('Examiners ask', [x for q, a in qa for x in (('q', q), ('a', a))])
