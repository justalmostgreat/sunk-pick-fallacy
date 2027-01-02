import sys; sys.path.insert(0,'.')
from ink import *
rng=np.random.default_rng(4)
im=cv2.cvtColor(cv2.imread('src/53722/viviane_003.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
im=im[22:766,26:580]; im=cv2.resize(im,(942,1265),interpolation=cv2.INTER_CUBIC)
im[1205:1262,835:942]=im[1130:1187,720:827]          # lose the signature block (credited in the page footer)
H,W=im.shape
sky=np.zeros((H,W),np.uint8)
sl=[(0,246),(28,262),(60,283),(100,296),(132,304),(165,310),(200,331),(238,328),(276,312),(330,311),(368,310),(408,322),(418,345),(430,378),(441,352),(460,348),(470,358),(484,338),(504,330),(512,308),(528,306),(552,308),(568,330),(584,330),(604,338),(626,346),(632,402),(642,424),(660,420),(686,438),(706,436),(728,460),(737,540),(738,592),(770,600),(802,607),(830,612),(858,640),(876,650),(884,690),(900,718),(916,760),(934,778),(942,800),(942,0),(0,0)]
cv2.fillPoly(sky,[np.array(sl,np.int32)],1,cv2.LINE_AA)
sea=np.zeros((H,W),np.uint8); cv2.fillPoly(sea,[np.array([(470,870),(600,845),(740,840),(942,780),(942,1265),(560,1265),(700,1010),(600,960)],np.int32)],1)
def stretch(a,lo,hi,g=1.): return np.clip((a-lo)/(hi-lo),0,1)**g
loc=cv2.GaussianBlur(im,(0,0),38); det=im-loc                      # local contrast brings the fluting out
ice=np.clip(.60+det*4.6+(loc-.36)*1.5,0,1)
yy=np.linspace(0,1,H)[:,None]
ice*=np.clip(1.18-.55*np.clip((yy-.24)/.34,0,1),0,1.2)             # lit at the lip, dark at the foot
ground=np.clip(.52+det*4.2+(loc-.42)*1.7,0,1)
g0=cv2.GaussianBlur((np.arange(H)[:,None]>np.interp(np.arange(W),[0,190,300,420,520,600,720,942],[672,690,676,716,748,760,740,790])[None,:]).astype(np.float32),(0,0),5)
land=ice*(1-g0)+ground*g0
night=stretch(im,.50,.95,1.7)*.50                                   # clouds survive as faint drifts
out=land*(1-sky)+night*sky
fig=np.zeros((H,W),np.float32)
wide=np.hstack([out[:,0:430][:,::-1],out]); widesky=np.hstack([sky[:,0:430][:,::-1],sky])
def snow(a,n,smax,s=1):
    a=a.copy(); h,w=a.shape
    for _ in range(n):
        x,y=rng.integers(0,w),rng.integers(0,h); r=rng.random()**3*smax+.5; cv2.circle(a,(int(x),int(y)),max(1,int(round(r))),float(.8+.2*rng.random()),-1)
    return a
def dither(a,w,gamma=1.,kind='atk'):
    h=int(a.shape[0]*w/a.shape[1]); s=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); s=np.clip(s+(s-cv2.GaussianBlur(s,(0,0),1.1))*.9,0,1)**gamma
    o=np.zeros((h,w),np.uint8); s=s.copy()
    for y in range(h):
        for x in range(w):
            v=s[y,x]; q=1. if v>.5 else 0.; o[y,x]=int(q); e=(v-q)/8
            for dx,dy in((1,0),(2,0),(-1,1),(0,1),(1,1),(0,2)):
                X,Y=x+dx,y+dy
                if 0<=X<w and Y<h: s[Y,X]+=e
    return o
def save(o,cell,path):
    a=np.kron(o,np.ones((cell,cell),np.uint8))*255; rgba=np.dstack([np.full_like(a,232),np.full_like(a,224),np.full_like(a,207),a]); cv2.imwrite(path,rgba,[cv2.IMWRITE_PNG_COMPRESSION,9])
def prev(o,path,cell):
    a=np.kron(o,np.ones((cell,cell),np.uint8))[...,None]; v=np.array([20,15,10])*(1-a)+np.array([232,224,207])*a; cv2.imwrite(path,v.astype(np.uint8))
tall=snow(out[90:1180,40:800],260,3.2); p=dither(tall,300); save(p,4,'wall_tall.png'); prev(p,'wall_tall_prev.png',3)
w2=snow(wide[150:960],420,3); q=dither(w2,860); save(q,3,'wall_wide.png'); prev(q,'wall_wide_prev.png',2)
print(p.shape,q.shape)
