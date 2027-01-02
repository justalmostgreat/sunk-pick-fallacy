import sys; sys.path.insert(0,'.')
from ink import *; from pen import *
# --- king: cut out of Pyle's plate -------------------------------------------------
d=paper_flat('pg/storyofkingarthu00pylerich_0025_w3000.jpg',(200,960,2720,3800)); a=levels(d,.28,.6)
k=1260/2520; a=cv2.resize(a,None,fx=1.0,fy=1.0)  # full size, preview coords *2
ink=a.copy(); h,w=ink.shape
inner=np.zeros((h,w),np.uint8); cv2.fillPoly(inner,[np.array([(100,96),(2412,46),(2436,2740),(100,2764)],np.int32)],1)
solid=((ink>.45)&(inner>0)).astype(np.uint8); solid=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
free=((solid==0)&(inner>0)).astype(np.uint8)
bgm=np.zeros((h+2,w+2),np.uint8); ff=free.copy()
for p in((140,140),(2300,140),(2300,1200),(140,1400),(200,2300),(800,150),(1700,150),(2424,2640)):
    if ff[p[1],p[0]]==1: cv2.floodFill(ff,bgm,p,2)
out=(ff==2).astype(np.uint8); out=cv2.dilate(out,np.ones((5,5),np.uint8))   # pull the cut back to the ink line
body=((inner>0)&(out==0)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(body,connectivity=4); big=1+np.argmax(st[1:,4]); body=(lab==big).astype(np.float32)
# the sceptre head is a separate island; keep its shaft only
ink=ink*body
np.savez_compressed('king.npz',ink=ink.astype(np.float16),body=body.astype(np.uint8))
v=np.full((h,w,3),(60,60,60),np.float32); v=v*(1-body[...,None])+255*body[...,None]; v=v*(1-ink[...,None]); cv2.imwrite('king_cut.png',cv2.resize(v.astype(np.uint8),(1260,1420),interpolation=cv2.INTER_AREA))
