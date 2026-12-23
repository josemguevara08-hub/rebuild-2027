import sys,types,torch,numpy as np,importlib.util
P='/tmp/rf/vs-rife-master/vsrife/';pk=types.ModuleType('vr');pk.__path__=[P];sys.modules['vr']=pk
def imp(n):
    s=importlib.util.spec_from_file_location('vr.'+n,P+n+'.py');m=importlib.util.module_from_spec(s);sys.modules['vr.'+n]=m;s.loader.exec_module(m);return m
imp('warplayer');M=imp('IFNet_HDv3_v4_25')
sd=torch.load('/tmp/rf/flownet_v4.25.pkl',map_location='cpu',weights_only=True);sd={k.replace('module.',''):v for k,v in sd.items() if 'module.' in k} or sd
net=M.IFNet(1,False);net.load_state_dict(sd,strict=False);enc=M.Head();enc.load_state_dict({k.replace('encode.',''):v for k,v in sd.items() if k.startswith('encode.')});net.eval();enc.eval();torch.set_num_threads(2)
BG=np.array([60,200,40],np.float32)
def comp(p): # premultiplicado BGRA → RGB tensor sobre verde
    x=p[...,:3]+(1-p[...,3:]/255)*BG;return torch.from_numpy(x[...,::-1].copy().astype(np.float32)/255).permute(2,0,1)[None]
_f={}
@torch.inference_mode()
def mid(a,b,ts):
    """cuadros intermedios (BGR uint8 sobre verde) entre dos poses premultiplicadas"""
    A,B=comp(a),comp(b);h,w=A.shape[2:];ph,pw=(h+63)//64*64,(w+63)//64*64
    A,B=[torch.nn.functional.pad(x,(0,pw-w,0,ph-h),mode='replicate') for x in (A,B)]
    dv=torch.tensor([(pw-1)/2,(ph-1)/2]);g=torch.cat([torch.linspace(-1,1,pw).view(1,1,1,pw).expand(-1,-1,ph,-1),torch.linspace(-1,1,ph).view(1,1,ph,1).expand(-1,-1,-1,pw)],1)
    fa,fb=enc(A),enc(B);o=[]
    for t in ts:
        y=net(A,B,torch.full((1,1,ph,pw),float(t)),dv,g,fa,fb)[0,:,:h,:w].clamp(0,1);o.append((y.permute(1,2,0).numpy()[...,::-1]*255).round().astype(np.uint8))
    return o
