import sys; sys.path.insert(0,'.')
from ink import *; from PIL import Image
HEX=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def beast(n,name,w,lo=.26,hi=.55,box=None,col='#EADFC8',close=5,holes=()):
    a=levels(paper_flat(f'pg/fictitioussymbol00vinyuoft_{n:04d}_w3000.jpg'),lo,hi); b=(a>.45).astype(np.uint8)
    if box is None:
        m=cv2.dilate(b,np.ones((25,25),np.uint8)); k,lab,st,_=cv2.connectedComponentsWithStats(m); i=1+np.argmax([s[4] if s[2]>500 and s[3]>380 and s[3]<1900 else 0 for s in st[1:]]); x,y,W,H,_=st[i]
        keep=(lab[y:y+H,x:x+W]==i); 
    else: x,y,W,H=box; keep=np.ones((H,W),bool)
    a=a[y:y+H,x:x+W]*keep; a=np.pad(a,20); s=cv2.morphologyEx((a>.4).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((close,close),np.uint8)); f=(s==0).astype(np.uint8); mm=np.zeros((f.shape[0]+2,f.shape[1]+2),np.uint8); cv2.floodFill(f,mm,(2,2),2)
    for hx,hy in holes:
        q=(int(hx*f.shape[1]),int(hy*f.shape[0]))
        if f[q[1],q[0]]==1: cv2.floodFill(f,mm,q,2)
        else: print('  hole missed',name,q)
    body=(f!=2).astype(np.uint8); k,lab,st,_=cv2.connectedComponentsWithStats(body); 
    for i in range(1,k):
        if st[i][4]<400: body[lab==i]=0
    a=a*cv2.dilate(body,np.ones((3,3),np.uint8)); rgb=HEX(col)*(1-a[...,None])+HEX('#17110E')*a[...,None]; im=np.dstack([rgb,np.maximum(body,a)*255]); h=round(im.shape[0]*w/im.shape[1]); print(name,im.shape)
    Image.fromarray(cv2.resize(im.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA).astype(np.uint8),'RGBA').save(f'out/{name}.webp',quality=88,method=4)
for n,k,hs in((119,'bs-dragon',((.69,.785),)),(192,'bs-phoenix',()),(230,'bs-salamander',()),(291,'bs-seahorse',((.765,.75),)),(296,'bs-sealion',((.5,.79),))): beast(n,k,760,holes=hs)
