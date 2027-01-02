"""The Realm of Sunk Picks: an original ink map. Coast from noise, everything on it drawn with the pen kit."""
import sys; sys.path.insert(0,'.')
from ink import *; from pen import *
W,H=1200,2120; C=Canvas(W,H,21); r=C.r
def fbm(n,oct,seed,base):
    g=np.random.default_rng(seed); x=np.linspace(0,1,n); o=np.zeros(n)
    for k in range(oct): m=int(base*2**k)+2; o+=np.interp(x,np.linspace(0,1,m),g.normal(0,1,m))/2**(k*.85)
    return o
ys=np.arange(H); env=np.interp(ys,[0,70,150,300,520,700,800,900,1050,1250,1400,1560,1720,1880,1990,2060,2120],[0,0,210,360,395,330,372,425,400,455,400,455,430,380,270,0,0])
mid=600+np.interp(ys,[0,300,800,1200,1600,2120],[40,-20,10,-15,25,40]); L=mid-env-fbm(H,7,3,9)*30*(env>20); R=mid+env+fbm(H,7,12,9)*30*(env>20)
land=np.zeros((H,W),np.uint8); cv2.fillPoly(land,[np.vstack([np.c_[L,ys],np.c_[R,ys][::-1]])[:, :].astype(np.int32)],1)
def blob(cx,cy,rx,ry,seed,v):
    t=np.linspace(0,2*np.pi,200,endpoint=False); n=fbm(200,5,seed,6); n=n-np.linspace(n[0],n[-1],200)+n[0]; k=1+.17*n; cv2.fillPoly(land,[np.c_[cx+rx*k*np.cos(t),cy+ry*k*np.sin(t)].astype(np.int32)],v)
for a in((150,1010,95,62,1,0),(1075,1330,105,70,2,0),(170,1470,80,90,4,0),(1085,640,85,60,5,0),(1010,1930,120,70,6,0)): blob(*a)     # bays
for a in((95,560,46,70,11,1),(120,690,26,30,12,1),(1110,1110,52,80,13,1),(1130,985,24,22,14,1),(70,1760,40,62,15,1),(1120,1800,34,30,16,1),(300,2050,60,26,17,1)): blob(*a)
land=cv2.medianBlur(land,5); dist=cv2.distanceTransform(1-land,cv2.DIST_L2,5)
din=cv2.distanceTransform(land,cv2.DIST_L2,5)
# --- positions: 1 = the throne, far south; 7-10 north of the Wall
POS={1:(610,1850),2:(395,1680),3:(800,1585),4:(405,1425),5:(795,1275),6:(440,1115),7:(775,640),8:(405,525),9:(775,400),10:(520,262)}
LABEL={k:(x-200,y+8,x+200,y+124) for k,(x,y) in POS.items()}
WALLY=lambda x:868+14*math.sin(x/170)+.012*(x-600)
busy=np.zeros((H,W),np.uint8)
for k,(x,y) in POS.items(): cv2.rectangle(busy,(x-105,y-125),(x+105,y+15),1,-1); a=LABEL[k]; cv2.rectangle(busy,(a[0],a[1]),(a[2],a[3]),1,-1)
cv2.rectangle(busy,(0,800),(W,945),1,-1)
road=smooth([(512,1828),(560,1752),(535,1690),(462,1664),(560,1612),(735,1570),(690,1520),(628,1488),(590,1430),(472,1408),(560,1338),(610,1272),(728,1256),(690,1215),(628,1180),(590,1118),(505,1098),(590,1030),(641,950),(641,868),(641,785),(580,742),(556,690),(600,640),(712,622),(670,585),(620,560),(570,512),(466,506),(530,470),(570,408),(712,384),(735,322),(684,268),(582,246)],5)
for x,y in road[::3]: cv2.circle(busy,(int(x),int(y)),24,1,-1)
for a,b,c,e in((830,1425,1085,1520),(180,1795,415,1905),(160,345,395,440)): cv2.rectangle(busy,(a,b),(c,e),1,-1)
ok=lambda x,y,m=0: 0<=int(y)<H and 0<=int(x)<W and land[int(y),int(x)] and din[int(y),int(x)]>18+m and not busy[int(y),int(x)]
# --- pieces
def peak(x,y,s,snow=False):
    h=s*(1.05+.35*r.random()); wl,wr=s*(.55+.2*r.random()),s*(.6+.25*r.random()); t=(x+r.normal(0,s*.06),y-h)
    lf=[(x-wl,y),(x-wl*.62+r.normal(0,2),y-h*.36),(x-wl*.28,y-h*.7),t]; rt=[t,(x+wr*.24,y-h*.66),(x+wr*.55+r.normal(0,2),y-h*.34),(x+wr,y)]
    P=lf+rt[1:]; C.fill(P,1); ridge=[t,(x+s*.05,y-h*.74),(x-s*.05,y-h*.5),(x+s*.07,y-h*.26),(x,y-h*.05)]
    sh=[t]+rt[1:]+[(x,y)]+ridge[::-1]; C.hatch(sh,math.radians(64),max(4.6,s*.105),max(1.5,s*.028),jit=.5)
    if snow: C.fill([t,(x+wr*.2,y-h*.72),(x+wr*.1,y-h*.64),(x,y-h*.7),(x-wl*.1,y-h*.62),(x-wl*.24,y-h*.72)],1)
    w=max(2.3,s*.05); C.line(lf,w*.85,.7,.12); C.line(rt,w*1.25,.7,.12); C.line(ridge,w*.55,.6,.3)
    for k in range(3): a=.3+.2*k; C.line([(x-wl*(.72-.6*a)+s*.08,y-h*a),(x-wl*(.5-.45*a)+s*.02,y-h*(a-.16))],w*.45,.4,.3)
def pine(x,y,s):
    C.fill([(x,y-s*1.5),(x+s*.42,y),(x-s*.42,y)],1); C.line([(x,y-s*1.5),(x,y+s*.16)],max(1.8,s*.1),.3,.1)
    for k in range(5): q=y-s*1.32+k*s*.31; ww=s*(.14+.085*k); C.line([(x-ww,q+s*.16),(x,q),(x+ww,q+s*.17)],max(1.9,s*.105),.4,.2)
def tree(x,y,s):
    a=np.linspace(0,2*np.pi,14); rr=s*.5*(1+.13*np.sin(a*3+r.random()*6)); P=np.c_[x+rr*np.cos(a)*1.05,y-s*.62+rr*np.sin(a)*.86]; C.line([(x,y-s*.2),(x,y+s*.16)],max(2,s*.12),.3,.1); C.fill(P,1); C.line(smooth(np.vstack([P,P[:1]]),4),max(1.9,s*.085),.5,0)
    for k in range(4): C.line([(x+s*(.05+.1*k),y-s*(.95-.14*k)),(x+s*(.12+.09*k),y-s*(.45-.06*k))],max(1.4,s*.06),.3,.3)
def tower(x,y,w,h,roof=None,lw=3,win=1,tint=1):
    C.fill([(x-w/2,y),(x-w/2,y-h),(x+w/2,y-h),(x+w/2,y)],tint); C.hatch([(x+w*.1,y),(x+w*.1,y-h),(x+w/2,y-h),(x+w/2,y)],math.radians(90),max(3.6,w*.11),lw*.5,jit=.3)
    for e in(-1,1): C.line([(x+e*w/2,y),(x+e*w/2,y-h)],lw,.4,.02)
    for k in range(int(h/(w*.36))): yy=y-8-k*w*.36; C.line([(x-w*.42+r.random()*w*.1,yy),(x-w*.16+r.random()*w*.14,yy)],lw*.42,.3,.2)
    c=w*.62; C.fill([(x-c,y-h),(x-c,y-h-w*.26),(x+c,y-h-w*.26),(x+c,y-h)],tint); C.line([(x-c,y-h),(x+c,y-h)],lw*.8,.3,0); C.line([(x-c,y-h),(x-c,y-h-w*.28)],lw,.2,0); C.line([(x+c,y-h),(x+c,y-h-w*.28)],lw,.2,0)
    if roof: 
        t=y-h-w*.2; C.fill([(x-c*1.08,t),(x,t-w*roof),(x+c*1.08,t)],tint if roof<0 else 4); C.hatch([(x,t),(x,t-w*roof),(x+c*1.08,t)],math.radians(66),max(3.6,w*.11),lw*.5); C.line([(x-c*1.1,t),(x,t-w*roof),(x+c*1.1,t)],lw,.3,0); C.line([(x-c*1.1,t),(x+c*1.1,t)],lw*.8,.3,0)
    else:
        n=4
        for k in range(n): a=x-c+(2*c)*(k+.0)/n+c*.06; b=a+c*.34; C.fill([(a,y-h-w*.24),(a,y-h-w*.48),(b,y-h-w*.48),(b,y-h-w*.24)],tint); C.line([(a,y-h-w*.24),(a,y-h-w*.48),(b,y-h-w*.48),(b,y-h-w*.24)],lw*.85,.2,0)
    if win: C.black([(x-w*.1,y-h*.55),(x-w*.1,y-h*.78),(x,y-h*.86),(x+w*.1,y-h*.78),(x+w*.1,y-h*.55)])
def flag(x,y,h,lw=3,d=1): C.line([(x,y),(x,y-h)],lw*.8,.2,0); f=[(x,y-h),(x+d*h*.5,y-h*.92),(x+d*h*.9,y-h*.99),(x+d*h*.72,y-h*.82),(x+d*h*.86,y-h*.64),(x+d*h*.45,y-h*.6),(x,y-h*.66)]; C.fill(f,4); C.line(f+[f[0]],lw*.8,.4,0)
def wallseg(x0,x1,y,h,lw=3):
    C.fill([(x0,y),(x0,y-h),(x1,y-h),(x1,y)],1); C.line([(x0,y-h),(x1,y-h)],lw*.8,.3,0); C.line([(x0,y),(x1,y)],lw,.4,0); n=max(2,int((x1-x0)/13))
    for k in range(n): a=x0+(x1-x0)*(k+.15)/n; b=a+(x1-x0)/n*.55; q=[(a,y-h),(a,y-h-8),(b,y-h-8),(b,y-h)]; C.fill(q,1); C.line(q,lw*.75,.2,0)
    for k in range(int((x1-x0)*h/260)): a=x0+6+r.random()*(x1-x0-16); b=y-5-r.random()*(h-10); C.line([(a,b),(a+8+r.random()*7,b)],lw*.42,.2,.2)
def door(x,y,w,h): P=[(x-w/2,y),(x-w/2,y-h*.6)]+[(x-w/2*math.cos(a),y-h*.6-h*.4*math.sin(a)) for a in np.linspace(0,np.pi,9)]+[(x+w/2,y-h*.6),(x+w/2,y)]; C.black(P)
def castle(x,y,s,kind):
    lw=max(2.4,s*.042)
    if kind=='throne':
        for dx,w,h,f in((-.62,.2,.62,1.5),(.62,.2,.62,1.5),(-.36,.24,.95,1.7),(.36,.24,.95,1.7)): tower(x+dx*s,y-s*.14,w*s,h*s,f,lw)
        tower(x,y-s*.14,.36*s,1.22*s,1.5,lw); wallseg(x-s*.86,x+s*.86,y,s*.36,lw); door(x,y,s*.24,s*.3); 
        for dx in(-.86,.86): tower(x+dx*s,y+2,.2*s,.46*s,None,lw,0)
        flag(x,y-s*.14-1.22*s-.36*s*1.6,s*.34,lw)
    elif kind=='keep': tower(x-.4*s,y-s*.06,.22*s,.62*s,1.5,lw); tower(x+.4*s,y-s*.06,.22*s,.5*s,None,lw); tower(x,y-s*.06,.34*s,.86*s,None,lw); wallseg(x-s*.56,x+s*.56,y,s*.3,lw); door(x,y,s*.2,s*.24); flag(x,y-s*.06-.86*s-.1*s,s*.3,lw)
    elif kind=='tower': tower(x-.24*s,y,.26*s,.5*s,None,lw); tower(x+.16*s,y,.3*s,.84*s,1.4,lw); wallseg(x-.52*s,x+.46*s,y+1,s*.2,lw); flag(x+.16*s,y-.84*s-.3*s*1.5,s*.26,lw)
    elif kind=='ruin':
        P=[(x-.5*s,y),(x-.5*s,y-.5*s),(x-.36*s,y-.44*s),(x-.3*s,y-.66*s),(x-.18*s,y-.3*s),(x-.02*s,y-.36*s),(x+.06*s,y-.8*s),(x+.18*s,y-.92*s),(x+.26*s,y-.7*s),(x+.34*s,y-.78*s),(x+.38*s,y-.2*s),(x+.52*s,y-.14*s),(x+.56*s,y)]
        C.fill(P,1); C.line(P+[P[0]],lw,.8,0); C.hatch([(x+.18*s,y),(x+.18*s,y-.9*s),(x+.37*s,y-.7*s),(x+.38*s,y)],math.radians(90),6,lw*.5); C.hatch([(x-.34*s,y),(x-.3*s,y-.62*s),(x-.19*s,y-.3*s),(x-.14*s,y)],math.radians(90),6,lw*.5); door(x-.42*s,y,s*.13,s*.24); C.black([(x+.16*s,y-.5*s),(x+.16*s,y-.62*s),(x+.22*s,y-.67*s),(x+.27*s,y-.62*s),(x+.27*s,y-.5*s)])
        for k in range(7): a=x+r.normal(0,.4)*s; C.line([(a,y+r.random()*10),(a+12,y-4+r.random()*10)],lw*.9,.6,.3)
# --- draw, north to south so nearer things overlap farther ones
items=[]
g=np.random.default_rng(5)
def rng_field(cx,cy,rx,ry,n,fn,smin,smax,**k):
    for _ in range(n*6):
        if n<=0: break
        x,y=cx+g.normal(0,.5)*rx,cy+g.normal(0,.5)*ry; s=g.uniform(smin,smax)
        if ok(x,y,s*.35) and ok(x,y-s) and ok(x-s*.5,y) and ok(x+s*.5,y) and all((x-a)**2/1.2+(y-b)**2>(.5*(s+c))**2*(1.0 if fn==peak else .55) for b,a,c,*_ in items): items.append((y,x,s,fn,k)); n-=1
rng_field(880,1060,220,150,10,peak,50,86); rng_field(270,1260,150,90,4,peak,44,70); rng_field(330,1565,150,40,4,peak,42,64); rng_field(940,1700,120,90,4,peak,44,66)
rng_field(360,755,260,50,7,peak,56,84,snow=True); rng_field(600,180,240,80,3,peak,44,62,snow=True); rng_field(280,330,110,110,4,peak,48,74,snow=True); rng_field(900,560,110,60,3,peak,46,66,snow=True)
for a in((330,690,200,50,8),(890,290,110,90,8),(700,170,160,60,6),(480,730,120,40,5),(250,640,90,60,5)): rng_field(*a,pine,26,38)
for a in((760,1010,140,40,6),(240,1330,110,90,9),(640,1560,120,40,5),(960,1560,90,70,8),(880,1810,150,90,16),(560,1990,220,40,9),(250,1030,90,60,7),(960,1210,70,90,6)): rng_field(*a,tree,27,39)
# river: from the middle range to the eastern bay
riv=smooth([(660,1425),(640,1452),(700,1472),(780,1448),(860,1470),(930,1425),(1000,1390),(1060,1352)],5)
p=stroke(riv,13,1.5,0,r,26); C.fill(p,6); C.line(p[:len(p)//2],3,.5,0); C.line(p[len(p)//2:],3,.5,0)
# road
seg=0; rr=road[::1]; i=0
while i<len(rr)-9: C.line(rr[i:i+6],6.5,.3,.12); k0=stroke(rr[i:i+6],6.5,.2,.1,r); C.paint(k0,7); i+=10
for y,x,s,fn,k in sorted(items): fn(x,y,s,**k)
# the Wall
xs=np.arange(0,W,1); yy=np.array([WALLY(x) for x in xs]); onland=[x for x in xs if land[int(yy[x]),x]]; x0,x1=min(onland)-6,max(onland)+6; top=lambda x:WALLY(x)-78
F=[(x,top(x)) for x in range(x0,x1,8)]+[(x,WALLY(x)+8) for x in range(x1,x0,-8)]; C.fill(F,8); fm=C.mask(F)
for k in range(int((x1-x0)/6.2)):
    x=x0+k*6.2+r.normal(0,1.3); a=top(x)+10+r.random()*16; b=a+12+r.random()**1.5*58; C.line([(x,a),(x+r.normal(0,1.5),(a+b)/2),(x+r.normal(0,1.5),b)],2.1+r.random()*1.6,.6,.45,fm)
for k in range(7): yk=.18+.12*k; 
C.line([(x,top(x)) for x in range(x0,x1,10)],5,.5,0); C.line([(x,WALLY(x)+8) for x in range(x0,x1,10)],4,.9,0); C.line([(x,top(x)+13) for x in range(x0,x1,10)],2,.5,0)
for x in range(x0,x1-10,22): q=[(x,top(x)),(x,top(x)-11),(x+12,top(x+12)-11),(x+12,top(x+12))]; C.fill(q,8); C.line(q,3,.2,0)
for x in range(x0+10,x1,17):
    if r.random()<.62: l=9+r.random()*19; C.fill([(x-5,WALLY(x)+8),(x+5,WALLY(x)+8),(x,WALLY(x)+8+l)],8); C.line([(x-5,WALLY(x)+8),(x,WALLY(x)+8+l),(x+5,WALLY(x)+8)],2.6,.3,0)
for x in(300,455,815,930): tower(x,WALLY(x)+6,40,92,None,3.2)
tower(598,WALLY(600)+6,38,104,None,3.4,0); tower(684,WALLY(684)+6,38,104,None,3.4,0); wallseg(612,670,WALLY(641)+8,88,3.2); door(641,WALLY(641)+8,40,58)
for k in(634,641,648): C.line([(k,WALLY(641)+6),(k,WALLY(641)-46)],0.1,0,0)
KIND={1:('throne',104),2:('keep',100),3:('keep',98),4:('keep',94),5:('tower',104),6:('tower',98),7:('ruin',84),8:('ruin',80),9:('ruin',78),10:('ruin',76)}
for k in sorted(POS,key=lambda k:POS[k][1]): castle(*POS[k],KIND[k][1],KIND[k][0])
ink,body,tint=C.out(); LN=land.astype(np.float32); ink=ink*np.maximum(LN,(tint>0))  # nothing spills into the sea but the Wall and towers
# coast and water lines
n1=cv2.GaussianBlur(np.random.default_rng(2).normal(0,1,(H,W)).astype(np.float32),(0,0),9); n1/=n1.std(); n2=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32),(0,0),4); n2/=n2.std()
d=dist+n1*1.1; line=lambda c,w:np.clip(w/2+.5-np.abs(d-c),0,1)
coast=np.clip(4.2-np.abs(cv2.distanceTransform(land,cv2.DIST_L2,5)-dist+.5)*1.3+n2*.35,0,1)*(1-np.clip((tint>0).astype(np.float32),0,1)*(dist>0)); w=np.zeros((H,W),np.float32)
for c,wd,drop in((10,2.4,-9),(20,2.1,-1.6),(32,1.9,-1.0),(46,1.7,-.55),(62,1.6,-.15),(80,1.4,.2)): w=np.maximum(w,line(c,wd)*np.clip((n1+n2*.3-drop)*3,0,1))
sea=(1-LN)*(1-(tint>0)*(body>.5)); ink=np.clip(np.maximum(ink,np.maximum(coast,w*sea*.9)),0,1)
np.savez_compressed('realm.npz',ink=ink.astype(np.float16),tint=tint,land=land,body=body.astype(np.float16)); print('items',len(items),x0,x1)
HEX=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def color(pal,inkc,path=None,scale=1.):
    rgb=np.where(LN[...,None]>0,HEX(pal['land']),HEX(pal['sea'])); nor=np.clip((WALLY(600)-np.arange(H)[:,None]-0)/1,0,1)*LN; rgb=rgb*(1-nor[...,None])+HEX(pal['snow'])*nor[...,None]
    for t,c in((4,'red'),(6,'sea'),(7,'red'),(8,'ice')): m=(tint==t)&((body>.5)|(t==7)); rgb[m]=HEX(pal[c])
    i=ink*(tint!=7)+0; rgb=rgb*(1-i[...,None])+HEX(inkc)*i[...,None]; return rgb
if __name__=='__main__':
    im=color(dict(land='#EBDDBE',sea='#B9C9BD',snow='#F4EFE2',red='#A8321F',ice='#E6EEEC'),'#2A1E14'); cv2.imwrite('realm_prev.png',cv2.resize(im[...,::-1],(820,int(H*820/W)),interpolation=cv2.INTER_AREA))
