import sys; sys.path.insert(0,'.')
from ink import *; from PIL import Image
for n,k in((53,'H'),(65,'I'),(251,'P')):
    a=levels(paper_flat(f'pg/storyofkingarthu00pylerich_{n:04d}_w3000.jpg',(0,0,1000,1000)),.28,.6); m,lab,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8),connectivity=8)
    b=[tuple(int(v) for v in q) for q in st[1:] if 200<q[2]<560 and 200<q[3]<560 and .7<q[2]/q[3]<1.4]; print(k,b)
    x,y,w,h,_=max(b,key=lambda q:q[4]); c=a[max(y-3,0):y+h+3,max(x-3,0):x+w+3]; c=cv2.resize(c,(360,round(c.shape[0]*360/c.shape[1])),interpolation=cv2.INTER_AREA); c=(c*255).astype(np.uint8)
    Image.fromarray(np.dstack([np.full_like(c,255)]*3+[c]),'RGBA').save(f'out/cap-{k}.webp',quality=85,method=4)
