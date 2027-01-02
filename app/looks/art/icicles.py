import sys; sys.argv=['x']; sys.path.insert(0,'.')
from ink import *; from pen import *
from PIL import Image
W,H=1800,150; C=Canvas(W,H,12); r=C.r; x=0
C.fill([(0,0),(W,0),(W,12),(0,12)],8)
while x<W: w=7+r.random()*10; l=22+r.random()**2.2*112; C.fill([(x,0),(x+w*2,0),(x+w*2,10),(x+w+r.normal(0,1.5),l),(x,10)],8); C.line([(x,9),(x+w-1,l),(x+w*2,9)],3,.4,0); C.line([(x+w*1.3,8),(x+w+1,l*.62)],1.8,.2,.3); x+=w*2+r.random()**2*26
i,b,t=C.out(); rgb=np.array([232,239,241])*(1-i[...,None])+np.array([10,15,20])*i[...,None]; Image.fromarray(np.dstack([rgb,np.maximum(b,i)*255]).astype(np.uint8),'RGBA').save('/home/user/sunk-pick-fallacy/public/looks/icicles.webp',quality=86,method=4)
