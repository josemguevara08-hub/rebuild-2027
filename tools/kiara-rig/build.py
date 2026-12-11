import sys; sys.path.insert(0,'.')
from polys import *
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
from scipy import ndimage
im=Image.open(SRC).convert('RGB').crop(CROP)
W,H=im.size; x0,y0=CROP[:2]
a=np.asarray(im).astype(float)
bg=np.median(np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3),a[:,:4].reshape(-1,3)]),axis=0)
dist=np.sqrt(((a-bg)**2).sum(-1))
near=dist<26
lab,_=ndimage.label(near)
border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bgm=np.isin(lab,list(border))
# alpha: 0 en fondo, suave en el borde
alpha=np.where(bgm,0.0,1.0)
edge=bgm & ndimage.binary_dilation(~bgm,iterations=2)
alpha[edge]=np.clip((dist[edge]-6)/40,0,1)
# des-contaminar el color del fondo en bordes
A=alpha[...,None]
rgb=np.where(A>0.02,(a-(1-A)*bg)/np.maximum(A,0.02),a)
rgb=np.clip(rgb,0,255)
def poly(P):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([(x-x0,y-y0) for x,y in P],fill=255); return np.asarray(m)>0
def ell(e,grow=0):
    cx,cy,rx,ry,ang=e; m=Image.new('L',(W*4,H*4),0)
    # elipse rotada
    t=np.linspace(0,2*np.pi,80); c,s=np.cos(np.radians(ang)),np.sin(np.radians(ang))
    px=(rx+grow)*np.cos(t); py=(ry+grow)*np.sin(t)
    pts=[(((cx-x0)+px[i]*c-py[i]*s)*4,((cy-y0)+px[i]*s+py[i]*c)*4) for i in range(80)]
    ImageDraw.Draw(m).polygon(pts,fill=255); return np.asarray(m.resize((W,H),Image.BOX))/255.0
earU=poly(EARUP); earF0=poly(EARF)
lum=a.sum(-1)
yy,xx=np.mgrid[:H,:W]
solid=(alpha>0.6)&(dist>40)
tuft=ndimage.binary_dilation(earF0&solid&(lum>540)&(xx+x0>866),iterations=2)&earF0&solid
earU0=earU
tuftU=ndimage.binary_dilation(earU0&solid&(lum>560)&(xx+x0<952)&(yy+y0>572),iterations=2)&earU0&solid
earU=earU0&~tuftU
earF=earF0&~tuft
head=(poly(HEAD)|tuft|tuftU)&~earU&~earF
fg=alpha>0
def ring_color(e,r0,r1):
    cx,cy=e[0]-x0,e[1]-y0; yy,xx=np.mgrid[:H,:W]; d=np.hypot(xx-cx,yy-cy)
    m=(d>max(e[2],e[3])+r0)&(d<max(e[2],e[3])+r1)&fg&(dist>60)
    v=rgb[m]; lum=v.sum(1); v=v[(lum>180)&(lum<330)]
    return np.median(v,axis=0)
lidL=ring_color(EYEL,1.5,5); lidR=ring_color(EYER,1.5,5); fur=(lidL+lidR)/2
print('bg',bg,'lid',lidL,lidR)
def layer(mask,fills=()):
    out=np.zeros((H,W,4)); out[...,:3]=rgb; out[...,3]=alpha*mask*255
    for m,col in fills:
        m=np.clip(m,0,1); A0=out[...,3:4]/255
        out[...,:3]=out[...,:3]*(1-m[...,None])+np.array(col)*m[...,None]
        out[...,3]=np.maximum(out[...,3],m*255)
    return Image.fromarray(out.astype(np.uint8),'RGBA')
# cabeza: ojos tapados con pelo; respaldo bajo las orejas
eyeL=ell(EYEL,1.4); eyeR=ell(EYER,1.4)
backU=(earU&ndimage.binary_dilation(head,iterations=10)&(ndimage.binary_erosion(fg|earU,iterations=0))).astype(float)
backU*=np.asarray(Image.fromarray((poly([(940,590),(962,600),(966,645),(947,640)])*255).astype(np.uint8)))/255
backF=(poly(EARF_BACK)&earF0).astype(float)
headL=layer(head,[(eyeL*head,lidL),(eyeR*head,lidR)])
nucaL=layer(np.zeros_like(head),[(backF,fur),(backU,fur)])
# cuerpo: todo lo demás + respaldo de cuello oculto bajo la cabeza
neck=poly([(840,700),(865,668),(900,660),(924,672),(929,700),(926,714),(845,714)])&head
keep=~(head|earU|earF)|(head&(yy+y0>=714)&~poly([(840,600),(960,600),(960,714),(840,714)]))
keep=~(head|earU|earF)|(head&(yy+y0>=714))
bodyL=layer(keep,[(neck.astype(float),fur)])
earUL=layer(earU,[(tuftU.astype(float),fur)]); earFL=layer(earF,[(tuft.astype(float),fur)])
import os; os.makedirs('out',exist_ok=True)
for n,l in [('cuerpo',bodyL),('nuca',nucaL),('cabeza',headL),('orejaArriba',earUL),('orejaDoblada',earFL)]:
    l.save(f'out/{n}.webp',quality=92,method=6); l.save(f'out/{n}.png')
# composición de control
comp=Image.new('RGBA',(W,H),(246,241,232,255))
for l in [bodyL,nucaL,earFL,earUL,headL]: comp.alpha_composite(l)
comp.save('out/_comp.png')
print('fur',fur, 'size',W,H)
import json; json.dump({'W':W,'H':H,'x0':x0,'y0':y0,'lidL':list(lidL),'lidR':list(lidR)},open('out/meta.json','w'))
