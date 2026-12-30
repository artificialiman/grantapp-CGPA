"""Draws the grantedsystems mark: a G that holds a graduation cap in exploded view. python3 tools/brand/mark.py [folder] writes every size."""
import cairosvg,math
from PIL import Image
NAVY,CREAM,GOLD='#0e1630','#fbf1e2','#cfa24a'
def plate(cx,cy,w,h,t,top,side):
    x0,x1=cx-w/2,cx+w/2
    return f'<path fill="{side}" d="M{x0} {cy} L{cx} {cy+h/2} L{x1} {cy} V{cy+t} L{cx} {cy+h/2+t} L{x0} {cy+t}Z"/><path fill="{top}" d="M{cx} {cy-h/2} L{x1} {cy} L{cx} {cy+h/2} L{x0} {cy}Z"/>'
def brush(cx,cy,R,a0,a1,w0,w1):
    """The bowl of the G: a hair at the top right, swelling down the left, cut square where it meets the gold bar."""
    n=80;o=[];i=[]
    for k in range(n+1):
        p=k/n;a=math.radians(a0+(a1-a0)*p);w=w0+(w1-w0)*min(1,(p/.42))**.8
        if p>.8: w-= (p-.8)/.2*6
        o.append((cx+(R+w*.5)*math.cos(a),cy+(R+w*.5)*math.sin(a)));i.append((cx+(R-w*.5)*math.cos(a),cy+(R-w*.5)*math.sin(a)))
    return 'M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in o+i[::-1])+'Z'
def mark():
    cx=254;side='#c2b49d'
    s=f'<path fill="{CREAM}" d="{brush(256,262,168,-38,-360,3,46)}"/>'
    s+=f'<rect x="{cx-4}" y="150" width="8" height="226" fill="{GOLD}"/>'
    s+=plate(cx,350,128,56,18,CREAM,side)
    # the gold plate runs out to the bowl and closes the G
    y=262;w=128;h=56;t=18;x1=447
    s+=f'<path fill="#94702c" d="M{cx-w/2} {y} L{cx} {y+h/2} L{cx+w/2-0} {y+0} H{x1} V{y+t} H{cx+w/2} L{cx} {y+h/2+t} L{cx-w/2} {y+t}Z"/><path fill="{GOLD}" d="M{cx} {y-h/2} L{cx+w/2*.62} {y-h/2*.38} H{x1} V{y+h/2*.0+2} H{cx+w/2-4} L{cx} {y+h/2} L{cx-w/2} {y}Z"/>'
    s+=plate(cx,172,184,80,12,CREAM,side)
    return s
def svg(tile='round',k=1.0):
    bg={'round':f'<rect width="512" height="512" rx="112" fill="{NAVY}"/>','full':f'<rect width="512" height="512" fill="{NAVY}"/>','none':''}[tile]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{bg}<g transform="translate({256*(1-k)} {256*(1-k)}) scale({k})">{mark()}</g></svg>'
if __name__ == '__main__':
    import os, sys
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public'); png = lambda n, t, k, z: cairosvg.svg2png(bytestring=svg(t, k).encode(), write_to=os.path.join(out, n), output_width=z, output_height=z)
    png('granted-512.png', 'round', 1, 512); png('granted-192.png', 'round', 1, 192); png('granted-touch.png', 'full', 1, 180); png('granted-maskable-512.png', 'full', .8, 512); png('mark.png', 'none', 1.25, 320)
    Image.open(os.path.join(out, 'mark.png')).save(os.path.join(out, 'mark.webp'), quality=92); os.remove(os.path.join(out, 'mark.png'))
