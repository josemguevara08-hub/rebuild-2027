# Recorta a Kiara del verde y normaliza color contra la pose maestra. Todo en la misma escala y con el mismo piso.
import cv2,numpy as np,sys
def rd(n):
    c=cv2.VideoCapture(f'k2/{n}.mp4');F=[]
    while 1:
        ok,f=c.read()
        if not ok:break
        F.append(f)
    return F
def key(f):
    f=f.astype(np.float32);b,g,r=cv2.split(f)
    bd=np.concatenate([f[:8].reshape(-1,3),f[-8:].reshape(-1,3),f[:,:8].reshape(-1,3),f[:,-8:].reshape(-1,3)]);bg=np.median(bd,0)
    full=bg[1]-max(bg[0],bg[2]);ex=g-np.maximum(r,b)
    a=1-np.clip((ex-.10*full)/(.62*full),0,1)
    n,lab,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8))
    if n>1:
        k=1+np.argmax(st[1:,4]);a*=cv2.dilate((lab==k).astype(np.uint8),np.ones((5,5)))
    A=np.maximum(a,.05)[...,None];c=np.clip((f-(1-a[...,None])*bg)/A,0,255)
    c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2]))
    return np.dstack([c,a*255]).astype(np.uint8)
def load(n):
    F=np.array([key(f) for f in rd(n)]);np.save(f'k2/{n}.npy',F);return F
def small(F):
    # vista chica premultiplicada, para comparar poses
    o=[]
    for f in F:
        a=f[...,3:].astype(np.float32)/255;o.append(cv2.resize(np.dstack([f[...,:3]*a,a*255]),(213,120),interpolation=cv2.INTER_AREA))
    return np.array(o)
def dist(A,B): return np.sqrt(((A[:,None]-B[None])**2).mean((2,3,4))) if len(A)*len(B)<200 else np.array([np.sqrt(((a-B)**2).mean((1,2,3))) for a in A])
if __name__=='__main__':
    for n in sys.argv[1:]:
        F=load(n);S=small(F);D=dist(S,S);N=len(F)
        print(n,N,'inicio↔fin %.1f'%D[0,-1],'paso medio %.1f'%np.mean([D[i,i+1] for i in range(N-1)]))
        # mejor ciclo: i→j con j-i entre 10 y 34, lejos de arranque y frenado
        b=sorted((D[i,j]+D[min(i+1,N-1),min(j+1,N-1)]+D[i-1,j-1],i,j) for i in range(10,N-24) for j in range(i+10,min(i+35,N-10)))[:6]
        print('  ciclos',[(round(float(x),1),i,j,j-i) for x,i,j in b])
