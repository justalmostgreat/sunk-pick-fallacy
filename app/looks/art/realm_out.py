
import sys; sys.path.insert(0,'.')
from realm import *; from PIL import Image
im=color(dict(land='#EBDDBE',sea='#B4C6BC',snow='#F6F2E8',red='#A8321F',ice='#E3ECEC'),'#2A1E14')
def paste(path,x,y,w,flip=False,a=1.):
    q=Image.open(path).convert('RGBA'); q=q.resize((w,round(q.height*w/q.width)),Image.LANCZOS); q=np.asarray(q).astype(np.float32)
    if flip: q=q[:,::-1]
    h=q.shape[0]; A=q[...,3:]/255*a; im[y:y+h,x:x+w]=im[y:y+h,x:x+w]*(1-A)+q[...,:3]*A
paste('out/bs-sealion.webp',968,86,214); paste('out/ic-ship.webp',16,1290,140); paste('out/bs-seahorse.webp',972,1968,214); 
# compass rose
D=Canvas(W,H,31); c=(140,196); 
for k in range(16):
    a=k*math.pi/8; R0=(112 if k%4==0 else 78 if k%2==0 else 46); w=15 if k%4==0 else 12 if k%2==0 else 6; t=xf([(0,R0)],c,a)[0]; l=xf([(-w,w*1.2)],c,a)[0]; q=xf([(w,w*1.2)],c,a)[0]
    if k%2==0: continue
    D.fill([c,l,t,q],1); D.line([c,t],2,.2,.1); D.line([l,t,q],2.2,.2,0)
for k in(1,3,5,7,0,2,4,6):
    a=k*math.pi/4; R0=112 if k%2==0 else 78; w=17 if k%2==0 else 13; t=xf([(0,R0)],c,a)[0]; l=xf([(-w,w*1.15)],c,a)[0]; q=xf([(w,w*1.15)],c,a)[0]; D.fill([c,l,t,q],1); D.black([c,t,q]); D.line([c,l,t,q,c],2.6,.2,0)
th=np.linspace(0,2*math.pi,60)
for rr,w in((60,2.4),(66,2)): D.line(np.c_[c[0]+rr*np.cos(th),c[1]+rr*np.sin(th)],w,.5,0)
n=(c[0],c[1]-136); D.line([(n[0]-10,n[1]+14),(n[0]-10,n[1]-12),(n[0]+10,n[1]+13),(n[0]+10,n[1]-13)],5,.2,0)
i,b,t=D.out(); im=im*(1-b[...,None])+np.array([244,239,226])*b[...,None]; im=im*(1-i[...,None])+np.array([42,30,20])*i[...,None]
Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('out/realm.webp',quality=82,method=4); Image.fromarray(np.clip(im,0,255).astype(np.uint8)).resize((600,1060),Image.LANCZOS).save('realm_prev.png')
