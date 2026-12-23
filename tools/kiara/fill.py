# Los dibujos vienen "a dos" (12 por segundo). Donde hay movimiento, mete el dibujo intermedio que falta.
import numpy as np,cv2,json,sys,time
from k2lib import key
import rife
X0,X1,Y0,Y1=150,662,0,448
def prem(img):
    f=key(img).astype(np.float32);f[...,1]=np.minimum(f[...,1],.35*f[...,0]+.65*f[...,2]);a=f[...,3:]/255;return np.dstack([f[...,:3]*a,f[...,3]])
def dif(a,b): return float(np.sqrt(((cv2.resize(a.astype(np.float32),(128,112),interpolation=cv2.INTER_AREA)-cv2.resize(b.astype(np.float32),(128,112),interpolation=cv2.INTER_AREA))**2).mean()))
def mids(a,b,n): return [prem(x) for x in rife.mid(a.astype(np.float32),b.astype(np.float32),[(k+1)/(n+1) for k in range(n)])]
FORCE={'TF':[33,45],'TB':[32,51]}
def fill(name,F,thr=2.6):
    """devuelve la secuencia de 24 cuadros por segundo, sin repetidos: lista de imágenes y tiempo→imagen"""
    N=len(F);d=[dif(F[i],F[i+1]) for i in range(N-1)];keys=[0]
    acc=0
    for i in range(1,N):
        if dif(F[keys[-1]],F[i])>thr or i in FORCE.get(name,[]): keys.append(i)
    if keys[-1]!=N-1: keys.append(N-1) if dif(F[keys[-1]],F[N-1])>.6 else None
    imgs=[];t=np.zeros(N,int)
    for j,k in enumerate(keys):
        imgs.append(F[k].astype(np.float32));t[k:]=len(imgs)-1
        if j+1<len(keys):
            nx=keys[j+1];gap=nx-k;m=dif(F[k],F[nx])
            # dibujo repetido y luego un salto grande: intermedios repartidos en el hueco
            if 2<=gap<=4 and m>6:
                for q,im in enumerate(mids(F[k],F[nx],gap-1)): imgs.append(im);t[k+1+q:]=len(imgs)-1
    return np.array([np.clip(i,0,255).round().astype(np.uint8) for i in imgs]),t.tolist(),d
if __name__=='__main__':
    for n in sys.argv[1:]:
        t0=time.time();F=np.load(f'k2/p_{n}.npy',mmap_mode='r')[:,Y0:Y1,X0:X1]
        I,t,d=fill(n,F);np.save(f'k2/f_{n}.npy',I);json.dump(t,open(f'k2/f_{n}.json','w'));print(n,len(F),'→',len(I),'imágenes, salto máx %.1f'%max(dif(I[i],I[i+1]) for i in range(len(I)-1)),'%.0fs'%(time.time()-t0),flush=True)
