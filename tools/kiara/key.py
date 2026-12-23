import cv2, numpy as np, sys, os
def frames(p):
    c=cv2.VideoCapture(p); o=[]
    while True:
        ok,f=c.read()
        if not ok: break
        o.append(f)
    return o
def key(f):
    f=f.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]
    bd=np.concatenate([f[:8].reshape(-1,3),f[-8:].reshape(-1,3),f[:,:8].reshape(-1,3),f[:,-8:].reshape(-1,3)])
    bg=np.median(bd,0); full=bg[1]-max(bg[0],bg[2])
    ex=g-np.maximum(r,b)
    a=1-np.clip((ex-0.10*full)/(0.62*full),0,1)
    n,lab,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8))
    if n>1:
        k=1+np.argmax(st[1:,4]); m=cv2.dilate((lab==k).astype(np.uint8),np.ones((5,5))); a=a*m
    A=np.maximum(a,.05)[...,None]; c=np.clip((f-(1-a[...,None])*bg)/A,0,255)
    c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2]))
    return np.dstack([c,a*255]).astype(np.uint8)
def load(n): return [key(f) for f in frames(f'clips/{n}.mp4')]
def box(fr):
    m=np.max([x[...,3] for x in fr],0)>40; ys,xs=np.where(m); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
