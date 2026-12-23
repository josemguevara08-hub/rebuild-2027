import cv2,numpy as np,json,os
os.makedirs('out',exist_ok=True)
REF={}
def meds(F):
    px=np.concatenate([f[f[...,3]>250][::7,:3] for f in F[::10]]).astype(np.float32); l=px.sum(1)/3
    rb=px[:,2]-px[:,0]
    dark=px[(l>55)&(l<95)&(rb<22)]; cr=px[(l>185)&(rb>25)&(rb<90)]
    return np.median(dark,0),np.median(cr,0)
C={}
raw={n:np.load(n+'.npy') for n in ['caminar','sentarse','dormir','jadear','beber']}
T=meds(raw['sentarse']); print({n:[x.round() for x in meds(F)] for n,F in raw.items()})
def norm(F,n):
    d,c=meds(F); k=(T[1]-T[0])/(c-d); lut=[np.clip((np.arange(256)-d[i])*k[i]+T[0][i],0,255).astype(np.uint8) for i in range(3)]
    G=F.copy()
    for i in range(3): G[...,i]=lut[i][F[...,i]]
    return G
D=raw['beber']; vid=cv2.VideoCapture('clips/beber.mp4'); o=[]
for f in D:
    ok,v=vid.read(); v=v.astype(np.float32); ex=v[...,1]-np.maximum(v[...,0],v[...,2])
    bad=np.zeros(f.shape[:2],bool); band=slice(400,440)
    b,g,r=v[...,0],v[...,1],v[...,2]
    bad[band]=((ex[band]>.13*g[band])|((b[band]>r[band]+18))|((g[band]>=r[band]-2)&(g[band]<135)&(np.arange(400,440)[:,None]>=413)))
    # huecos entre patas en la franja del piso: ahí no hay perro
    bad[416:]|=(g[416:]>=r[416:]-6)&(g[416:]<150)
    m=cv2.dilate(bad.astype(np.uint8),np.ones((3,3)))>0
    f=f.copy(); f[...,3][m]=0
    a=(f[...,3]>100).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(a)
    keep=cv2.dilate((lab==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((3,3))); f[...,3]=f[...,3]*keep; o.append(f)
raw['beber']=np.array(o)
raw={n:norm(F,n) for n,F in raw.items()}
# parpadeo sentada: párpados sobre el cuadro 61
def lid(f,amt=1):
    f=f.copy()
    for (x,y) in EY:
        col=[int(v) for v in np.median(f[y-8:y+2,428:436,:3].reshape(-1,3),0)]
        cv2.ellipse(f,(x-1,y),(9,12),0,0,360,(*col,255),-1,cv2.LINE_AA)
        cv2.ellipse(f,(x,y+1),(9,5),0,15,165,(22,26,38,255),2,cv2.LINE_AA)
    return f
g=raw['sentarse'][61]; z=cv2.resize(g[80:135,375:490,:3],None,fx=6,fy=6); cv2.imwrite('ojos.png',z)
EY=[(405,107),(458,107)]
z2=cv2.resize(lid(g)[80:135,375:490,:3],None,fx=6,fy=6); cv2.imwrite('ojos.png',np.vstack([z,z2]))
odd=lambda a,b:list(range(a,b,2))
CL={'caminar':(1.0,408,415,list(range(59,99)),24),
 'sentarse':(.874,None,435,odd(1,61),12),
 'ladear':(.874,None,435,odd(61,121),12),
 'parpadeo':(.874,None,435,[61,'lid'],12),
 'jadear':(.874,None,None,odd(1,121),12),
 'dormir':(1.0,None,460,odd(1,121),12),
 'beber':(.887,424,None,odd(1,121),12)}
SRC={'ladear':'sentarse','parpadeo':'sentarse'}
M={}
for n,(s,gy,ax,ids,fps) in CL.items():
    F=raw[SRC.get(n,n)]
    if n=='jadear': m=F[101][...,3]>40; xs=np.where(m.any(0))[0]; ax=413
    if n=='beber': ax=int(np.mean([np.where((F[1][...,3]>40).any(0))[0][k] for k in (0,-1)]))
    items=[]
    for i in ids:
        f=lid(F[61]) if i=='lid' else F[i]
        ys,xs=np.where(f[...,3]>24); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        base=gy if gy else y1
        c=f[y0:y1,x0:x1].astype(np.float32); c[...,:3]*=c[...,3:]/255
        w,h=max(1,round((x1-x0)*s)),max(1,round((y1-y0)*s)); c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA)
        c[...,:3]=c[...,:3]/np.maximum(c[...,3:]/255,1e-3); items.append((np.clip(c,0,255).astype(np.uint8),round((x0-ax)*s,1),round((y1-base)*s,1)))
    W=2048;x=y=row=0;R=[]
    for c,ox,oy in items:
        h,w=c.shape[:2]
        if x+w>W: x=0;y+=row+2;row=0
        R.append([x,y,w,h,ox,oy]); x+=w+2; row=max(row,h)
    A=np.zeros((y+row,W,4),np.uint8)
    for (c,_,_),r in zip(items,R): A[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=c
    cv2.imwrite(f'out/{n}.webp',A,[cv2.IMWRITE_WEBP_QUALITY,86]); M[n]={'fps':fps,'f':R}
    print(n,len(R),A.shape,os.path.getsize(f'out/{n}.webp')//1024,'KB')
json.dump(M,open('out/kiara.json','w'),separators=(',',':'))
