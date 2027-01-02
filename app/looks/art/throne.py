import sys; sys.path.insert(0,'.')
from ink import *; from pen import *
W,H=2760,2180; C=Canvas(W,H,7); cx,cy=1380,1330; rad=math.radians
r=C.r
# back to front: a sunburst of captured blades
for rng,n,L0,w,drop in((128,37,1230,46,.17),(116,28,1010,50,.13),(96,19,800,54,.10)):
    A=np.linspace(-rng,rng,n); order=sorted(range(n),key=lambda i:-abs(A[i]))
    for i in order:
        a=A[i]+r.normal(0,1.5); L=L0*(1-drop*(abs(a)/90)**1.5)*(1+r.normal(0,.055)); w0=w*(1+r.normal(0,.16))
        o=(cx+math.sin(rad(a))*120,cy-math.cos(rad(a))*120)
        sword(C,o,rad(a),L-120,w0,int(r.integers(0,3)),4.2,guard=False,shade=1 if a<0 else -1)
# hilts turned outward, wedged between the blades
for a,rr in((-83,760),(-66,900),(-47,1010),(-29,930),(31,960),(49,1000),(64,880),(82,770),(-104,820),(-121,900),(101,800),(118,880)):
    o=(cx+math.sin(rad(a))*rr,cy-math.cos(rad(a))*rr); sword(C,o,rad(a+180+r.normal(0,3)),rr-150,44+r.random()*10,int(r.integers(0,3)),4.4,True,shade=-1 if a<0 else 1,gt=2)
ink,body,tint=C.out(); np.savez_compressed('throne_back.npz',ink=ink.astype(np.float16),body=body.astype(np.float16),tint=tint)
v=np.full((H,W,3),(20,16,15),np.float32); P=np.array([195,218,230],np.float32); G=np.array([60,140,190],np.float32)
base=np.where(tint[...,None]==2,G,P); v=v*(1-body[...,None])+base*body[...,None]; v=v*(1-ink[...,None])+np.array([18,15,14])*ink[...,None]
cv2.imwrite('throne_back.png',cv2.resize(v.astype(np.uint8),(1380,1090),interpolation=cv2.INTER_AREA))
