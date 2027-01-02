import numpy as np, cv2
from PIL import Image
S=640; g=np.random.default_rng(3); fx=np.fft.fftfreq(S)[:,None]; fy=np.fft.fftfreq(S)[None,:]; f=np.hypot(fx,fy)
def band(lo,hi,p,ax=None):
    n=np.fft.fft2(g.normal(0,1,(S,S))); w=np.where((f>lo)&(f<hi),1/np.maximum(f,1e-4)**p,0)
    if ax: w=w*np.exp(-(ax[0]*fx*fx+ax[1]*fy*fy))
    o=np.real(np.fft.ifft2(n*w)); return o/o.std()
t=.55*band(.001,.02,1.2)+.35*band(.01,.2,1)+.22*band(.1,.5,.2)+.35*band(.004,.5,.7,(9000,30))*.5+.3*band(.004,.5,.7,(30,9000))*.5
m=np.clip(1+.021*t,0.9,1.06); sp=g.random((S,S))>.99985; sp=cv2.GaussianBlur(cv2.dilate(sp.astype(np.float32),np.ones((2,2))),(0,0),.8); m-=sp*.22
Image.fromarray(np.clip(np.array([233,220,193])*m[...,None],0,255).astype(np.uint8)).save('/home/user/sunk-pick-fallacy/public/looks/paper.webp',quality=72,method=4)
