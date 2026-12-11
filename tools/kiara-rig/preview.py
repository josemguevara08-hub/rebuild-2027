import sys; sys.path.insert(0,'.')
from polys import *
from PIL import Image, ImageDraw
W,H=260,450; x0,y0=CROP[:2]
L={n:Image.open(f'out/{n}.png') for n in ['cuerpo','nuca','cabeza','orejaArriba','orejaDoblada']}
def rot(img,ang,piv):
    return img.rotate(-ang,resample=Image.BICUBIC,center=(piv[0]-x0,piv[1]-y0))
def comp(hd=0,eu=0,ef=0,bgc=(246,241,232,255)):
    c=Image.new('RGBA',(W,H),bgc); c.alpha_composite(L['cuerpo'])
    # orejas viajan con la cabeza
    hp=HEAD_PIVOT
    head=rot(L['cabeza'],hd,hp)
    eU=rot(rot(L['orejaArriba'],eu,EARUP_PIVOT),hd,hp)
    eF=rot(rot(L['orejaDoblada'],ef,EARF_PIVOT),hd,hp)
    nu=rot(L['nuca'],hd,hp)
    for l in [nu,eF,eU,head]: c.alpha_composite(l)
    return c
def checker():
    c=Image.new('RGBA',(W,H),(255,255,255,255)); d=ImageDraw.Draw(c)
    for y in range(0,H,10):
        for x in range(0,W,10):
            if (x//10+y//10)%2: d.rectangle([x,y,x+9,y+9],fill=(220,220,220,255))
    return c
row=[]
for n in L:
    c=checker(); c.alpha_composite(L[n]); row.append(c)
row+= [comp(), comp(-12,0,0), comp(12,-10,20), comp(0,0,0,(29,33,32,255))]
sheet=Image.new('RGBA',(W*len(row),H),(255,255,255,255))
for i,r in enumerate(row): sheet.paste(r,(i*W,0))
sheet=sheet.crop((0,0,sheet.width,300)).resize((sheet.width*2//2,300))
sheet.save(sys.argv[1])
