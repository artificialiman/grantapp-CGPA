#!/usr/bin/env python3
"""Per-clip watermark: the source of the material, above the logo and the address."""
import os,sys,re,hashlib,pathlib
from PIL import Image,ImageDraw,ImageFont
VID=pathlib.Path(__file__).resolve().parent; URL='getfirstclass.vercel.app'
CACHE=VID/'wmcache'; CACHE.mkdir(exist_ok=True)
def tidy(src):
    s=(src or '').strip()
    if not s: return ''
    if s.startswith('University not named'):
        return ''                      # the source names no school; claim nothing
    if s.startswith('general NUC-level questions'):
        return 'NUC-level questions, not one university'
    if 'general NUC-level' in s or 'NUC CCMAS' in s or 'national core curriculum' in s:
        return 'NUC course content'
    if s.startswith('Outline: '): s=s[9:]
    s=re.split(r'\s*\(',s)[0]
    s=re.split(r'\.\s|;\s|\sNotes:',s)[0]   # drop trailing notes, keep the school
    return s[:54].strip(' ,.')
def build(src):
    label=tidy(src)
    key=hashlib.md5(label.encode()).hexdigest()[:12]
    out=CACHE/(key+'.png')
    if out.exists(): return out
    W,H=1080,1920
    cap=Image.open(VID/'cap-cream.png').convert('RGBA')
    ch=78; cw=int(round(cap.width*ch/cap.height)); cap=cap.resize((cw,ch),Image.LANCZOS)
    url_f=ImageFont.truetype(str(VID/'sans.ttf'),42)
    src_f=ImageFont.truetype(str(VID/'sans.ttf'),30)
    ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
    tw=int(round(d.textlength(URL,font=url_f))); gap=20
    lock=cw+gap+tw; lx=(W-lock)//2
    stext=('FROM: '+label.upper()) if label else ''
    sw=int(round(d.textlength(stext,font=src_f))) if stext else 0
    top=1566 if stext else 1606
    plate_w=max(lock,sw)+64
    d.rounded_rectangle([(W-plate_w)//2,top-20,(W+plate_w)//2,top+(46 if stext else 0)+ch+14],
                        radius=32,fill=(8,13,36,150))
    if stext:
        d.text(((W-sw)//2,top),stext,font=src_f,fill=(174,182,206,255))
    y=top+(46 if stext else 0)
    ov.alpha_composite(cap,(int(lx),int(y)))
    d.text((int(lx+cw+gap),int(y+ch/2-25)),URL,font=url_f,fill=(227,185,104,255))
    ov.save(out); return out
if __name__=='__main__': print(build(sys.argv[1] if len(sys.argv)>1 else ''))
