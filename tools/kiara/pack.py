import numpy as np,cv2,json,os
from fill import dif,mids,X0,Y0
SC=240/ (417-20)  # Kiara parada mide 240 px
AX,AY=427,417.5
def L(n): return np.load(f'k2/f_{n}.npy',mmap_mode='r'),json.load(open(f'k2/f_{n}.json'))
def sm(I): return np.array([cv2.resize(x,(128,112),interpolation=cv2.INTER_AREA).astype(np.float32) for x in I])
def D(A,B): return np.array([np.sqrt(((B-a)**2).mean((1,2,3))) for a in A])
out={};os.makedirs('out2',exist_ok=True)
def emit(name,seq,eq=1.3,fps=24,**k):
    """seq: imágenes en orden de tiempo (24 por segundo); junta las que casi no cambian"""
    imgs=[];t=[];last=None
    for im in seq:
        im=im.astype(np.float32)
        if last is None or dif(last,im)>eq: imgs.append(im);last=im
        t.append(len(imgs)-1)
    it=[]
    for f in imgs:
        a=f[...,3];ys,xs=np.where(a>20);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        c=f[y0:y1,x0:x1];w,h=max(1,round((x1-x0)*SC)),max(1,round((y1-y0)*SC));c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA)
        c[...,:3]=c[...,:3]/np.maximum(c[...,3:]/255,1e-3);it.append((np.clip(c,0,255).round().astype(np.uint8),round((x0+X0-AX)*SC,1),round((y1+Y0-AY)*SC,1)))
    W=2048;x=y=row=0;R=[]
    for c,ox,oy in it:
        h,w=c.shape[:2]
        if x+w>W:x=0;y+=row+2;row=0
        R.append([x,y,w,h,ox,oy]);x+=w+2;row=max(row,h)
    A=np.zeros((y+row,W,4),np.uint8)
    for (c,_,_),r in zip(it,R):A[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=c
    cv2.imwrite(f'out2/{name}.webp',A,[cv2.IMWRITE_WEBP_QUALITY,76]);out[name]=dict(fps=fps,f=R,t=t,**k)
    print(f'{name:10s} {len(seq)/24:.1f}s {len(imgs)} img {A.shape[0]}px {os.path.getsize(f"out2/{name}.webp")//1024} KB',{a:(b if not isinstance(b,list) else '…') for a,b in k.items()})
def seqof(n): I,t=L(n);return [I[i] for i in t]
def soft(seq,lim=20):
    """si dos cuadros seguidos brincan mucho, agrega los intermedios (y ese instante dura un poquito más)"""
    o=[seq[0]]
    for a,b in zip(seq,seq[1:]):
        j=dif(a,b)
        if j>lim:o+=mids(a,b,min(3,int(j//lim)))
        o.append(b)
    return o
def trim(seq,thr=.8):
    """quita lo quieto de los extremos: la pose maestra se queda"""
    k=sm(seq);i=0
    while i<len(seq)-2 and dif(seq[0],seq[i+1])<thr:i+=1
    j=len(seq)-1
    while j>i+2 and dif(seq[-1],seq[j-1])<thr:j-=1
    return seq[i:j+1]
P=lambda n,i:np.load(f'k2/p_{n}.npy',mmap_mode='r')[i][0:448,150:662].astype(np.float32)
KEY=dict(K=P('TF',0),F45=P('TF',33),F90=P('TF',45),B45=P('TB',32),B90=P('TB',51),S=P('LA',0),D=P('SL',-1))
def anchor(seq,a=None,b=None):
    """los extremos quedan en la pose maestra exacta; si difieren, el paso se reparte en intermedios"""
    if a is not None:
        k=KEY[a];j=dif(seq[0],k);seq=[k]+(mids(k,seq[0],2) if j>4 else [])+list(seq)[(0 if j>4 else 1):]
    if b is not None:
        k=KEY[b];j=dif(seq[-1],k);seq=list(seq)[:(None if j>4 else -1)]+(mids(seq[-1],k,2) if j>4 else [])+[k]
    return seq
# giros
for n,name,i in (('TF','giroF',45),('TB','giroB',51)):
    s=seqof(n)[:i+1];s[0]=KEY['K'];s[-1]=KEY[dict(TF='F90',TB='B90')[n]];emit(name,s+list(np.load(f'k2/v_{n}.npy')),.6)
# caminatas
for n,name in (('W0','p0'),('W45','p45'),('W90','p90'),('X45','n45'),('X90','n90')):
    q=dict(p0='K',p45='F45',p90='F90',n45='B45',n90='B90')[name];s=anchor(trim(seqof(n)),q,q);N=len(s);S=sm(s);M=D(S,S);st=np.array([M[i,i+1] for i in range(N-1)])
    act=np.where(st>st.max()*.22)[0];end=int(act.max())+1
    best=None
    for a in range(9,34):
        for b in range(a+11,min(a+50,end-26)):
            c=np.mean([M[a+q,b+q] for q in (-1,0,1)])+ (0 if b-a>=20 else 1.5)+a*.03
            if best is None or c<best[0]:best=(c,a,b)
    _,a,b=best;e0=max(b,end-20)
    tw=[min(range(e0,end-6),key=lambda j:M[i,j]+M[min(i+1,b-1),j+1]+.05*j) for i in range(0,b)]
    e1=min(tw);cut=sorted(range(a,b),key=lambda i:M[i,0])[:4]
    seq=s[:b]+s[e1:];off=b-e1
    # puente: del paso más parecido a estar parada, a la pose parada (sirve en los dos sentidos)
    c=cut[0]
    # avance en el piso por cuadro (px), medido de la pata que apoya; al arrancar y frenar baja con el movimiento
    V,rate=dict(p0=(12.5,.6),p45=(7.5,.95),p90=(7.5,.95),n45=(4.1,1.5),n90=(6,1.1))[name]
    w=np.convolve(np.pad(st,3,mode='edge'),np.ones(7)/7,'valid')/st[a:b].mean();w=np.clip(w,0,1);w[a:b]=1;w[end:]=0
    adv=np.concatenate([w[:b],w[e1:],[0]])[:len(seq)]*V
    X2=2 if name=='p0' else 1 # la de perfil da zancadas largas: el doble de dibujos
    if X2==2:
        z=[]
        for p,q in zip(seq,seq[1:]): z+=[p]+(mids(p,q,1) if dif(p,q)>4 else [p])
        # el brinco de b a e1 no existe al reproducir: ese intermedio cierra la vuelta b→a
        z[2*b-1]=mids(seq[b-1],seq[a],1)[0];z.append(seq[-1]);seq=z;adv=np.repeat(adv,2)[:len(seq)]/2
        tw=[q for i in tw for q in (2*i,2*i+1)];off*=2;end*=2;a*=2;b*=2;c*=2
    br=len(seq);seq=seq+mids(s[c//X2],s[0],3 if X2==1 else 6)
    emit(name,seq,fps=24*X2,a=a,b=b,out=[j+off for j in tw],end=end+off,stop=br-1,cut=c,br=br,rate=rate,s=[round(float(x),1) for x in np.concatenate([[0],np.cumsum(adv)])])
    print('    ciclo %.1f  salida máx %.1f  corte %.1f  paso medio %.1f'%(M[a//X2,b//X2],max(M[i,j] for i,j in zip(range(6,b//X2),[(t//X2) for t in tw[6*X2::X2]])),M[cut[0],0],st[a//X2:b//X2].mean()))
# acciones
emit('sentarse',soft(anchor(trim(seqof('SE')),'K','S')));fs=seqof('FS')
emit('sentarseF',soft(anchor(trim(fs[:62]),'F90','S')))
emit('ladear',anchor(trim(soft(seqof('LA'))),'S','S'));emit('mirar',anchor(trim(soft(seqof('ID'))),'S','S'),2)
emit('dormir',anchor(trim(soft(seqof('SL'))),'S','D'),2);emit('despertar',anchor(trim(soft(seqof('WK'),20)),'D','S'),2)
def cyc(name,n,lo,hi,mn,mx,lim=20,q='S'):
    s=anchor(trim(seqof(n)),q,q);S=sm(s);M=D(S,S);_,a,b=min((M[a,b]+M[a+1,b+1]+M[a-1,b-1]-.04*(b-a),a,b) for a in range(lo,hi-mn) for b in range(a+mn,min(a+mx,hi)))
    pre=soft(s[:a+1],lim)[:-1];mid=soft(s[a:b+1],lim)[:-1];emit(name,pre+mid+soft(s[b:],lim),2.4,a=len(pre),b=len(pre)+len(mid));print('    ciclo %.1f'%M[a,b])
cyc('jadear','PA',30,92,14,52);cyc('beber','DR',32,74,8,40,34,'K')
# parpadeo: solo la franja de los ojos cambia, sobre la pose sentada exacta
k=np.load('k2/f_LA.npy')[0].astype(np.float32);I=np.load('k2/f_FS.npy');t=json.load(open('k2/f_FS.json'))
gg=lambda x:cv2.cvtColor(np.clip(x[40:200,180:350,:3],0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
sh=[cv2.phaseCorrelate(gg(I[t[i]].astype(np.float32)),gg(k),cv2.createHanningWindow((170,160),cv2.CV_32F))[0] for i in (78,96)];print('corrimiento',sh)
m=np.zeros(k.shape[:2],np.float32);cv2.ellipse(m,(259,80),(50,27),0,0,360,1,-1);m=cv2.GaussianBlur(m,(0,0),4)[...,None]
seq=[k]
for i in range(79,90):
    w=(i-78)/18;dx,dy=[sh[0][c]*(1-w)+sh[1][c]*w for c in (0,1)]
    f=cv2.warpAffine(I[t[i]].astype(np.float32),np.float32([[1,0,dx],[0,1,dy]]),(k.shape[1],k.shape[0]));seq.append(k*(1-m)+f*m)
seq.append(k);emit('parpadeo',seq,.4);print('    extremos',round(dif(seq[1],k),1),round(dif(seq[-2],k),1))
out['giro']=dict(F=[[0,0],[8,10],[20,19],[33,25],[45,33],[68,39],[90,45]],B=[[0,0],[6,12],[18,19],[33,26],[45,32],[68,41],[90,51]],unionF=45,unionB=51)
json.dump(out,open('out2/kiara.json','w'),separators=(',',':'))
print('total',sum(os.path.getsize('out2/'+f) for f in os.listdir('out2'))//1024,'KB',sum(len(v['f']) for k,v in out.items() if k!='giro'),'imágenes', sum(f[2]*f[3]*4 for k,v in out.items() if k!='giro' for f in v['f'])//2**20,'MB descomprimidas')
