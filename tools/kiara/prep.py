# Alinea todos los clips a las poses maestras, iguala el color y guarda premultiplicado en k2/p_*.npy
from reg import *
from scipy.ndimage import gaussian_filter1d
import os
def raw(n):
    if n=='SE': return np.load('sentarse.npy')
    f=f'k2/{n}.npy'
    if n.endswith('0') and n in('PA0','ID0','WK0'):
        F=[key(cv2.resize(x,(854,480),interpolation=cv2.INTER_AREA)) for x in rd(n)];return np.array(F)
    if not os.path.exists(f): load(n)
    return np.load(f)
def meds(f):
    px=f[f[...,3]>250][:,:3].astype(np.float32);l=px.sum(1)/3;rb=px[:,2]-px[:,0]
    d=px[(l>50)&(l<98)&(rb<24)];c=px[(l>180)&(rb>20)&(rb<95)]
    return np.r_[np.median(d,0),np.median(c,0)]
T=meds(np.load('k2/TF.npy',mmap_mode='r')[0]);print('referencia',T.round())
def color(F,n):
    m=np.array([meds(f) for f in F]);m=gaussian_filter1d(m,2.5,axis=0,mode='nearest');o=F.copy()
    print('  color',n,m[0].round(),m[len(m)//2].round())
    for i,f in enumerate(F):
        for c in range(3):
            k=(T[3+c]-T[c])/(m[i,3+c]-m[i,c]);lut=np.clip((np.arange(256)-m[i,c])*np.clip(k,.8,1.3)+T[c],0,255).astype(np.uint8);o[i][...,c]=lut[f[...,c]]
    return o
def tune(F,n):
    if n=='ID0': # sus ojos no tienen blanco: solo café oscuro
        for f in F:
            z=f[60:185];b,g,r=[z[...,k].astype(int) for k in range(3)];mx=np.maximum(np.maximum(b,g),r);mn=np.minimum(np.minimum(b,g),r)
            w=((mx>150)&(mx-mn<34)&(z[...,3]>200)).astype(np.uint8);nn,lab,st,ce=cv2.connectedComponentsWithStats(w)
            for k in range(1,nn):
                if 6<=st[k,4]<=260:
                    ring=cv2.dilate((lab==k).astype(np.uint8),np.ones((7,7)))-(lab==k)
                    if np.median(mx[ring>0])<95 and st[k,4]>14: z[cv2.dilate((lab==k).astype(np.uint8),np.ones((3,3)))>0,:3]=(30,38,58)
    if n=='PA0': # lengua en su rosa, no magenta
        x=F[...,:3].astype(np.float32);b,g,r=x[...,0],x[...,1],x[...,2];w=np.clip((r-np.maximum(g,b)-55)/60,0,1)*np.clip((r-120)/60,0,1)
        t=np.stack([b*.35+88,g*.45+88,r*.86],-1);yy=np.zeros(F.shape[1]);yy[95:215]=1;w*=yy[None,:,None];F[...,:3]=np.clip(x*(1-w[...,None])+t*w[...,None],0,255).astype(np.uint8)
    return F
class G:
    def __getitem__(s,n): return tune(color(raw(n),n),n)
C=G()
def put(name,n,k0=None,k1=None,rng=None):
    F=C[n] if rng is None else C[n][rng[0]:rng[1]+1];N=len(F);I=np.array([1,0,0.])
    v0=register(F[0],un(k0))[0] if k0 is not None else None;v1=register(F[-1],un(k1))[0] if k1 is not None else None
    if v0 is None:v0=v1
    if v1 is None:v1=v0
    o=np.zeros((N,480,854,4),np.uint8)
    for i,f in enumerate(F): o[i]=np.clip(warp(pre(f),*(v0+(v1-v0)*i/max(1,N-1))),0,255).round()
    e=lambda a,b:float(np.abs(a.astype(np.float32)-b).mean())
    print(n,rng or '','v0',v0.round(3),'v1',v1.round(3),'costura inicio %.2f'%(e(o[0],k0) if k0 is not None else -1),'fin %.2f'%(e(o[-1],k1) if k1 is not None else -1));np.save(f'k2/p_{name}.npy',o);return o[[0,-1]].astype(np.float32)
def un(p): a=np.maximum(p[...,3:]/255,1e-3);return np.dstack([np.clip(p[...,:3]/a,0,255),p[...,3]]).astype(np.uint8)
def ident(n):
    F=C[n];o=np.zeros(F.shape,np.uint8)
    for i,f in enumerate(F): o[i]=np.clip(pre(f),0,255).round()
    np.save(f'k2/p_{n}.npy',o);return o
TF=ident('TF')[[0,33,45]].astype(np.float32);TB=ident('TB')[[32,51]].astype(np.float32);K=TF[0]
put('W0','W0',K,K);put('DR','DR',K,K);put('W45','W45',TF[1],TF[1]);put('W90','W90',TF[2],TF[2]);put('X45','X45',TB[0],TB[0]);put('X90','X90',TB[1],TB[1])
S=put('SE','SE',K,None,(0,61))[-1];put('FS','FS',TF[2],S);put('LA','SE',S,S,(61,120))
D=put('SL','SL',S,None)[-1];put('PA','PA0',S,S);put('ID','ID0',S,S);put('WK','WK0',D,S)
np.save('k2/key_S.npy',S);print('piso',np.where(K[...,3]>60)[0].max())
