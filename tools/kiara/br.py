import numpy as np,cv2
from fill import mids,dif
for n,k,c in(('TF',45,3),('TB',51,7)):
    p=np.load(f'k2/p_{n}.npy',mmap_mode='r')[k][0:448,150:662].astype(np.float32)
    m=np.float32([[-1,0,554],[0,1,0]]);q=cv2.warpAffine(p,m,(512,448))
    u=mids(p,q,c);s=[p]+u+[q];print(n,[round(dif(a,b),1) for a,b in zip(s,s[1:])]);np.save(f'k2/v_{n}.npy',np.array(u))
    h=[ (x[...,:3]*(x[...,3:]/255)+200*(1-x[...,3:]/255))[20:430,130:420] for x in s];cv2.imwrite(f'v_{n}.png',cv2.resize(np.hstack(h),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
