from k2lib import *
from scipy.optimize import minimize
def pre(f): a=f[...,3:].astype(np.float32)/255; return np.dstack([f[...,:3]*a,a*255])
def warp(p,s,tx,ty): # escala alrededor de (427,430)
    M=np.float32([[s,0,427*(1-s)+tx],[0,s,430*(1-s)+ty]]);return cv2.warpAffine(p,M,(p.shape[1],p.shape[0]),flags=cv2.INTER_LINEAR)
def register(src,dst):
    """escala y desplazamiento que llevan src a dst"""
    A,B=pre(src),pre(dst);best=None
    a2,b2=cv2.resize(A,None,fx=.5,fy=.5),cv2.resize(B,None,fx=.5,fy=.5)
    def box(p): ys,xs=np.where(p[...,3]>100);return xs.min(),xs.max(),ys.min(),ys.max()
    ba,bb=box(A),box(B);s0=(bb[3]-bb[2])/(ba[3]-ba[2])
    x0=[s0,(bb[0]+bb[1])/2-(427+((ba[0]+ba[1])/2-427)*s0),bb[3]-(430+(ba[3]-430)*s0)]
    def cost(v): return float(np.abs(warp(A,1+(v[0]-1),v[1],v[2])[::2,::2]-B[::2,::2]).mean())
    r=minimize(cost,x0,method='Nelder-Mead',options=dict(xatol=.002,fatol=.002,maxiter=160,initial_simplex=np.array([x0,[x0[0]+.02,*x0[1:]],[x0[0],x0[1]+3,x0[2]],[x0[0],x0[1],x0[2]+3]])))
    return r.x,cost([1,0,0]),r.fun
if __name__=='__main__':
    L={n:np.load(f'k2/{n}.npy',mmap_mode='r') for n in ['TF','TB','W45','W90','X45','X90','sentarse'] if n!='sentarse'};Q=np.load('sentarse.npy',mmap_mode='r')
    for a,i,b,j in [('W45',0,'TF',33),('W90',0,'TF',45),('X45',0,'TB',32),('X90',0,'TB',51),('TB',0,'TF',0),('TF',96,'TB',96)]:
        v,c0,c1=register(L[a][i],L[b][j]);print(a,i,'→',b,j,'escala %.3f dx %.1f dy %.1f'%tuple(v),'error %.2f→%.2f'%(c0,c1))
    for i in (0,61): 
        v,c0,c1=register(Q[i],L['TF'][0]) if i==0 else ((0,0,0),0,0); print('sentarse',i,v,c0,c1)
