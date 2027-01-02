import sys; sys.path.insert(0,'.')
from ink import *; from pen import *; from football import football
import os; os.makedirs('sig',exist_ok=True)
SW,SH=580,730
def load(n):
    a=np.load(f'sh/{n}.npz')['ink'].astype(np.float32); return cv2.resize(a,(SW,SH),interpolation=cv2.INTER_AREA)
def split(a,holes=()):
    """-> inside mask, outline ink, charge ink, charge body"""
    b=(a>.45).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8); o=1+np.argmax([st[i][2]*st[i][3] for i in range(1,n)])
    frame=(lab==o).astype(np.uint8); cs,_=cv2.findContours(frame,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); ins=np.zeros_like(b); cv2.drawContours(ins,[max(cs,key=cv2.contourArea)],-1,1,-1)
    solid=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); free=((solid==0)&(ins>0)).astype(np.uint8); m=np.zeros((SH+2,SW+2),np.uint8)
    for p in((40,40),(SW-40,40),(60,SH//2+60),(SW-60,SH//2+60),(40,200),(SW-40,200),(SW//2,SH-50))+tuple(holes):
        if free[p[1],p[0]]==1: cv2.floodFill(free,m,p,2)
    field=(free==2); fr=cv2.dilate(frame,np.ones((3,3),np.uint8))
    outline=a*fr; charge=a*(1-fr); body=((ins>0)&(~field)&(cv2.erode(ins,np.ones((17,17),np.uint8))>0)).astype(np.uint8)
    body=cv2.morphologyEx(body,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,lab,st,_=cv2.connectedComponentsWithStats(body)
    for i in range(1,n):
        if st[i][4]<260 or (st[i][2]>SW*.84 and st[i][4]<9000): body[lab==i]=0
    e=cv2.erode(ins,np.ones((29,29),np.uint8)); charge=charge*e; body=body*e
    u=((body>0)|(charge>.18)).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(u,connectivity=8)   # slivers left over from the outline
    for i in range(1,n):
        w,h,ar=st[i][2],st[i][3],st[i][4]
        if (min(w,h)<14 and max(w,h)>24) or ar/(w*h)<.07 or ar<14: body[lab==i]=0; charge[lab==i]=0
    return ins.astype(np.float32),outline,charge,body.astype(np.float32)
blank=load('0340_0'); INS,OUT,_,_=split(blank)
def compose(ink,body,tint=None):  # drawn charge on the blank shield
    return dict(ins=INS,ink=np.clip(OUT+ink*INS,0,1),body=body*INS,tint=tint if tint is not None else np.ones(INS.shape,np.uint8))
def book(n,tint=1,holes=()):
    i,o,c,b=split(load(n),holes); return dict(ins=i,ink=np.clip(o+c,0,1),body=b,tint=np.where(b>0,tint,1).astype(np.uint8))
S={}
TH=lambda n=60:np.linspace(0,2*math.pi,n)
# --- Jag: a heart struck by a dart
C=Canvas(SW,SH,3); cx,cy=290,345
t=TH(120); hx=16*np.sin(t)**3; hy=13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t); heart=np.c_[cx+hx*12.2,cy-hy*12.2]
o=(470,112); ang=math.atan2(-(470-110),-(112-560))+math.pi  # dart from upper right to lower left
d=np.array([110-470,560-112],float); L=np.linalg.norm(d); ang=math.atan2(d[0],-d[1])
shaft=lambda a,b,w,tt: (C.fill(xf([(-w,a),(w,a),(w,b),(-w,b)],o,ang),tt),C.line(xf([(-w,a),(-w,b)],o,ang),4.5,.4,0),C.line(xf([(w,a),(w,b)],o,ang),4.5,.4,0))
shaft(20,L-60,6.5,2)
C.fill(heart,4); C.line(np.vstack([heart,heart[:3]]),8.5,.8,0); hm=C.mask(heart)
C.hatch(heart,math.radians(62),11,3,hm,fade=lambda x,y:np.clip((x-cx)/120+(y-cy)/170-.28,0,1)); C.hatch(heart,math.radians(118),12,2.6,hm,fade=lambda x,y:np.clip((x-cx)/120+(y-cy)/170-.75,0,1))
C.line([(208,262),(190,300),(200,338)],5,.6,.4)
# the half in front of the heart: entry from the right lobe, tip out the left side
def part(a,b): shaft(a,b,6.5,2)
part(20,L*.36); q=xf([(0,L*.36)],o,ang)[0]; C.line([(q[0]-26,q[1]-10),(q[0]-4,q[1]+2),(q[0]+8,q[1]+26)],5,.5,.3)
q=xf([(0,L*.74)],o,ang)[0]; C.line([(q[0]-10,q[1]-24),(q[0]+4,q[1]+2),(q[0]+24,q[1]+10)],5,.5,.3); part(L*.745,L-60)
tip=xf([(0,L+6),(-21,L-66),(0,L-52),(21,L-66)],o,ang); C.fill(tip,1); C.line(np.vstack([tip,tip[:1]]),6,.3,0); C.line(xf([(0,L),(0,L-54)],o,ang),3.5,.2,.2)
for s in(-1,1):
    for k in range(2):
        fl=xf([(s*5,8+k*46),(s*34,-26+k*46),(s*34,14+k*46),(s*5,50+k*46)],o,ang); C.fill(fl,1); C.line(np.vstack([fl,fl[:1]]),5,.4,0)
        for j in range(5): C.line(xf([(s*7,14+k*46+j*8),(s*32,-20+k*46+j*8)],o,ang),2.4,.2,.1)
i,b,tt=C.out(); S['jag']=compose(i,b,tt)
# --- Andrew: crystal ball with the projection rising inside
C=Canvas(SW,SH,8); cx,cy,R=290,300,168
stand=[(168,470),(200,440),(380,440),(412,470),(396,500),(440,580),(470,596),(462,618),(398,618),(352,530),(324,522),(312,600),(330,628),(250,628),(268,600),(256,522),(228,530),(182,618),(118,618),(110,596),(140,580),(184,500)]
C.fill(stand,2); C.line(smooth(stand+[stand[0]],8),7.5,.5,0); C.hatch(stand,math.radians(70),11,3,fade=lambda x,y:np.clip((x-250)/180,0,1)); C.line([(172,470),(290,486),(408,470)],5,.5,.1)
ball=np.c_[cx+R*np.cos(TH(90)),cy+R*np.sin(TH(90))]; C.fill(ball,1); m=C.mask(ball)
for k in range(30):  # stippled-line shading that hugs the sphere
    r=R*(.965-.0165*k); a0=math.radians(-28+k*2.2); a1=math.radians(122-k*2.6)
    if a1-a0<.15: break
    th=np.linspace(a0,a1,24); C.line(np.c_[cx+r*np.cos(th),cy+r*np.sin(th)],3.3-.07*k,.5,.3,m)
for a0,a1,r in((196,246,.80),(204,232,.70)): th=np.radians(np.linspace(a0,a1,14)); C.line(np.c_[cx+R*r*np.cos(th),cy+R*r*np.sin(th)],6,.5,.4)
z=[(178,372),(222,330),(252,352),(292,288),(322,312),(370,222)]; 
for p,q in zip(z,z[1:]): C.line([p,q],13,.5,0)
ah=[(392,184),(338,214),(394,250)]; C.black(ah)
C.line(np.vstack([ball,ball[:3]]),8.5,.6,0); i,b,tt=C.out(); S['andrew']=compose(i,b,tt)
# --- Adi: lotus on the water
C=Canvas(SW,SH,5); base=(290,470)
def petal(ang,L,W,tt=1,seed=0):
    u=np.linspace(0,1,16); w=W*np.sin(np.pi*u**.78)**.9; l=np.c_[-w,u*L]; r=np.c_[w,u*L][::-1]; P=xf(np.vstack([l,[[0,L*1.045]],r]),base,math.radians(ang)); C.fill(P,tt); C.line(np.vstack([P,P[:1]]),6.5,.6,0)
    for k in np.linspace(-.66,.66,7): C.line(xf(np.c_[k*w[1:13]*.9,u[1:13]*L*(1-.2*abs(k))],base,math.radians(ang)),2.7,.4,.45)
for a,L,W in((-84,205,44),(84,205,44),(-62,262,50),(62,262,50),(-38,305,54),(38,305,54),(-16,322,54),(16,322,54),(0,300,62)): petal(a,L,W)
for a,L,W in((-52,176,42),(52,176,42),(-26,196,46),(26,196,46),(0,188,50)): petal(a,L,W,3)
for k,(y,w) in enumerate(((492,205),(518,160),(546,108),(572,58))): C.line([(290-w,y+6),(290-w*.45,y-6),(290,y+5),(290+w*.45,y-6),(290+w,y+6)],7-k,.6,.25)
i,b,tt=C.out(); S['adi']=compose(i,b,tt)
# --- Mateo: the schedule, pinned by a dagger
C=Canvas(SW,SH,9); pg=[(128,196),(446,176),(462,520),(430,536),(404,522),(372,544),(338,526),(300,550),(262,530),(226,552),(188,534),(142,548)]
C.fill([(x+12,y+12) for x,y in pg],5); C.hatch([(x+14,y+14) for x,y in pg],math.radians(45),9,4); C.fill(pg,1); C.line(pg+[pg[0]],7.5,.8,0)
E=lambda u,v:(128+318*u+(8+ 0)*v+0*u, 196-20*u+ (330+0)*v)
C.fill([E(0,0),E(1,0),E(1,.17),E(0,.17)],4); C.line([E(0,.17),E(1,.17)],6,.6,0); C.line([E(0,0),E(1,0)],7.5,.6,0)
for k in range(1,6): C.line([E(k/6,.17),E(k/6,.99)],3.6,.7,.02)
for k in range(1,5): C.line([E(0,.17+k*.17),E(1,.17+k*.17)],3.6,.7,.02)
for k in range(5):
    for j in range(6):
        if C.r.random()<.62 and not(k==2 and j==4): x,y=E((j+.5)/6,.17+(k+.52)*.165); C.line([(x-11,y-7+C.r.normal(0,2)),(x+10,y-6+C.r.normal(0,2))],3,.5,.2); C.line([(x-11,y+5),(x+3,y+5)],3,.5,.2)
c=E(4.5/6,.17+2.5*.17); 
for q in(0,1): C.line(np.c_[c[0]+(33+q*4)*np.cos(TH(40)*1.05+q),c[1]+(27+q*3)*np.sin(TH(40)*1.05+q)],5.5,1.1,.1)
C.line([(c[0]-13,c[1]-11),(c[0]+13,c[1]+12)],6,.3,.1); C.line([(c[0]+13,c[1]-12),(c[0]-13,c[1]+11)],6,.3,.1)
sword(C,(300,150),math.pi,178,40,0,5.2,True,gt=2); i,b,tt=C.out(); S['mateo']=compose(i,b,tt)
# --- Jorge: horned samurai helm with a grim face guard
C=Canvas(SW,SH,12)
for s in(-1,1):
    X=lambda p:[(290+s*x,y) for x,y in p]
    for k in range(5):  # neck guard lames
        y=330+k*40; l=X([(118+k*17,y),(182+k*24,y+18),(186+k*24,y+60),(116+k*17,y+44)]); C.fill(l,4); C.line(l+[l[0]],6,.5,0)
        for j in range(5): C.line(X([(128+k*17+j*14,y+8+j*3),(126+k*17+j*14,y+40+j*3)]),3,.3,.1)
    h=X([(44,236),(122,214),(190,160),(214,92),(206,34),(250,92),(252,164),(210,232),(146,280),(62,292)]); sh=smooth(h+[h[0]],7); C.fill(sh,2); C.line(sh,7.5,.6,0)
    hm=C.mask(sh); 
    for j in range(13): a=j/12; C.line(X([(70+a*150,290-a*100-a*a*38),(92+a*150,262-a*92-a*a*40)]),3.2,.4,.3,hm)
dome=[(290-148,330),(290-146,262),(290-108,190),(290-52,154),(290,146),(290+52,154),(290+108,190),(290+146,262),(290+148,330)]; sd=smooth(dome,7); C.fill(sd,5); C.line(np.vstack([sd,sd[:1]]),7.5,.5,0)
for k in(-.72,-.38,0,.38,.72): C.line([(290+k*148,328),(290+k*140,262),(290+k*92,196),(290+k*20,150)],4.2,.5,.05)
brim=[(290-172,322),(290,300),(290+172,322),(290+178,352),(290,334),(290-178,352)]; C.fill(brim,2); C.line(smooth(brim+[brim[0]],8),6.5,.4,0)
face=[(196,346),(290,332),(384,346),(392,424),(364,506),(326,552),(290,566),(254,552),(216,506),(188,424)]; sf=smooth(face+[face[0]],7); C.fill(sf,5); C.line(sf,7.5,.5,0)
for s in(-1,1):
    X=lambda p:[(290+s*x,y) for x,y in p]
    C.black(X([(18,392),(80,368),(78,390),(30,408)])); C.line(X([(10,372),(44,352),(92,350)]),7.5,.5,.3); C.line(X([(20,420),(54,446),(86,500)]),4.6,.5,.3); C.line(X([(30,410),(70,430),(94,470)]),3.6,.5,.3); C.line(X([(8,470),(50,462),(78,488)]),8,.7,.4)
C.line([(276,398),(270,436),(290,446),(310,436),(304,398)],4.6,.4,.15); mouth=[(240,492),(290,476),(340,492),(326,520),(290,512),(254,520)]; C.black(mouth)
for x in(256,272,290,308,324): C.fill([(x-7,488),(x+7,488),(x+4,505),(x-4,505)],1)
crest=np.c_[290+30*np.cos(TH(30)),252+30*np.sin(TH(30))]; C.fill(crest,4); C.line(np.vstack([crest,crest[:2]]),6,.3,0); i,b,tt=C.out(); S['jorge']=compose(i,b,tt)
# --- Pranav: the ghost starter
C=Canvas(SW,SH,15); g=[(290,112),(358,126),(410,182),(430,270),(438,370),(456,470),(476,560),(440,540),(412,588),(376,548),(340,606),(304,556),(262,612),(232,556),(190,596),(166,546),(122,572),(142,478),(146,374),(152,270),(172,182),(222,126)]
sg=smooth(g+[g[0]],7); C.fill(sg,1); gm=C.mask(sg); C.line(sg,8,.8,0)
for s,e in(((-.5,(290,250)),(-60,0)),): pass
for x0,x1,y0,y1 in((222,196,330,540),(262,256,360,548),(318,330,350,556),(362,390,320,542),(398,430,300,530)): C.line([(x0,y0),((x0+x1)/2+6,(y0+y1)/2),(x1,y1)],5.5,.9,.45,gm)
C.hatch(sg,math.radians(78),12,3.2,gm,fade=lambda x,y:np.clip((x-330)/120-.15,0,1)*np.clip((y-120)/160,0,1))
for x in(246,330): C.black(np.c_[x+24*np.cos(TH(40)),258+37*np.sin(TH(40))])
C.black(np.c_[290+17*np.cos(TH(40)),336+25*np.sin(TH(40))]); i,b,tt=C.out(); S['pranav']=compose(i,b,tt)
# --- from the book: phoenix, worm, bomb, cat
S['jit']=book('0279_1',2); S['arjun']=book('0298_0',1,((414,303),(234,337),(134,379),(377,393))); S['kartik']=book('0327_2',1)
_,_,ci,cb=split(load('0233_1')); s=.87; M=np.float32([[s,0,SW*(1-s)/2+4],[0,s,SH*(1-s)-12]]); ci=cv2.warpAffine(ci,M,(SW,SH),flags=cv2.INTER_AREA); cb=cv2.warpAffine(cb,M,(SW,SH),flags=cv2.INTER_NEAREST)
C=Canvas(SW,SH,2); ys,xs=np.where(cb>0); top=ys.min(); hx=int(np.median(xs[ys<top+70])); y=top+27; cr=[(hx-50,y),(hx-62,y-62),(hx-30,y-34),(hx,y-80),(hx+30,y-34),(hx+62,y-62),(hx+50,y)]
C.fill(cr,1); C.line(cr+[cr[0]],7,.3,0); C.line([(hx-50,y-14),(hx+50,y-14)],4.5,.3,0)
for px,py in((hx-62,y-66),(hx,y-86),(hx+62,y-66)): q=np.c_[px+9*np.cos(TH(18)),py+9*np.sin(TH(18))]; C.fill(q,1); C.line(np.vstack([q,q[:1]]),5,.2,0)
i,b,tt=C.out(); S['cody']=compose(np.clip(ci*(1-b)+i,0,1),np.maximum(cb,b),np.where(b>.5,tt,3).astype(np.uint8))
# --- the league: a football, sunk on an anchor
_,_,ai,ab=split(load('0324_0'),((290,118),(290,110),(290,126))); C=Canvas(SW,SH,6); football(C,(290,372),math.radians(52),150,88,7,3); i,b,tt=C.out()
S['league']=dict(ins=INS,ink=np.clip(OUT+ai*(1-b)+i,0,1),body=np.maximum(ab,b),tint=np.where(b>.5,tt,1).astype(np.uint8)); S['league_charge']=dict(ins=np.maximum(ab,b),ink=np.clip(ai*(1-b)+i,0,1),body=np.maximum(ab,b),tint=S['league']['tint'])
np.save('sig/all.npy',S,allow_pickle=True)
HEX=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5))
LIV=dict(jag='#A32A2A',andrew='#4A3470',adi='#2F6044',jit='#C4601F',jorge='#232021',kartik='#4D5F6B',mateo='#1F4E7C',pranav='#6E2A4C',arjun='#70502E',cody='#C6982F',league='#14384A')
PAL={1:'#EADFC8',2:'#D9A441',3:'#C9763A',4:'#B23030',5:'#8D8F93'}; X=dict(adi={3:'#E8A9A0'},jorge={4:'#A32A2A',5:'#6B5B52',1:'#EADFC8'},cody={3:'#D9803A'},arjun={1:'#D8A48F'},kartik={1:'#C9CED1'},jag={4:'#EADFC8'},league={3:'#A8602F'})
def render(k,w=480,inkc=(24,19,17)):
    s=S[k]; pal={**PAL,**X.get(k,{})}; f=np.array(HEX(LIV.get(k,'#14384A')),np.float32); rgb=np.ones(s['ink'].shape+(3,),np.float32)*f
    for t,c in pal.items(): rgb[(s['body']>.5)&(s['tint']==t)]=HEX(c)
    rgb[(s['body']>.5)&(s['tint']==0)]=HEX(pal[1]); rgb=cv2.GaussianBlur(rgb,(0,0),.7); rgb=rgb*(1-s['ink'][...,None])+np.array(inkc,np.float32)*s['ink'][...,None]
    al=np.maximum(s['ins'],s['ink']); im=np.dstack([rgb[...,::-1],al*255]); return cv2.resize(im,(w,int(SH*w/SW)),interpolation=cv2.INTER_AREA).astype(np.uint8)
if __name__=='__main__':
    for k in LIV: cv2.imwrite(f'sig/{k}.png',render(k))
