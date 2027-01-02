import sys; sys.path.insert(0,'.')
from ink import *; from pen import *; from football import football
import sigils as G
from PIL import Image
HEX=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def put(ink,body,tint,path,pal,inkc='#17110E',w=None,q=88,reg=0):
    rgb=np.zeros(ink.shape+(3,),np.float32)+HEX(pal[1])
    for t,c in pal.items(): rgb[tint==t]=HEX(c)
    rgb=cv2.GaussianBlur(rgb,(0,0),.7); rgb=rgb*(1-ink[...,None])+HEX(inkc)*ink[...,None]; im=np.dstack([rgb,np.clip(np.maximum(body,ink),0,1)*255])
    if w: im=cv2.resize(im,(w,round(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA)
    Image.fromarray(im.astype(np.uint8),'RGBA').save(path,quality=q,method=4); return im.shape
def mask(a,path,w=None,q=80):  # ink only, white + alpha, to be tinted in CSS
    if w: a=cv2.resize(a,(w,round(a.shape[0]*w/a.shape[1])),interpolation=cv2.INTER_AREA)
    a=(np.clip(a,0,1)*255).astype(np.uint8); Image.fromarray(np.dstack([np.full_like(a,v) for v in(234,223,200)]+[a]),'RGBA').save(path,quality=q,method=4,alpha_quality=90)
P={1:'#EADFC8',2:'#C9973A',3:'#A8602F',4:'#A32A2A',5:'#8D8F93',8:'#DDE6E6'}
# 1. the Wall, as a wide band ---------------------------------------------------------
import types
src=open('realm.py').read(); fn=src[src.index('def tower('):src.index('def castle(')]
def wall_band(path,pal,seed=4,W=2400,H=330):
    C=Canvas(W,H,seed); r=C.r; ns=dict(C=C,r=r,math=math,np=np); exec(fn,ns); base=250; top=lambda x:96+7*math.sin(x/190)+4*math.sin(x/67)
    F=[(x,top(x)) for x in range(0,W+1,10)]+[(x,base+4*math.sin(x/90)) for x in range(W,-1,-10)]; C.fill(F,8); m=C.mask(F)
    for k in range(int(W/8)): x=k*8+r.normal(0,2); a=top(x)+20+r.random()*26; C.line([(x,a),(x+r.normal(0,2),a+20),(x+r.normal(0,3),a+30+r.random()**1.4*100)],2.2+r.random()*2.4,.8,.45,m)
    for k in range(26): x=r.random()*W; y=top(x)+40+r.random()*90; C.line([(x,y),(x+22+r.random()*50,y+r.normal(0,6)),(x+60+r.random()*60,y+r.normal(0,8))],2.6,1.2,.4,m)
    for x in range(0,W,34): q=[(x,top(x)),(x,top(x)-17),(x+19,top(x+19)-17),(x+19,top(x+19))]; C.fill(q,8); C.line(q,4,.3,0)
    C.line([(x,top(x)) for x in range(0,W+1,12)],6,.6,0); C.line([(x,top(x)+15) for x in range(0,W+1,12)],2.6,.6,0)
    x=0
    while x<W: l=14+r.random()**2*58; w=8+r.random()*7; y=base+4*math.sin(x/90)-2; C.fill([(x-w,y),(x+w,y),(x+r.normal(0,1.5),y+l)],8); C.line([(x-w,y),(x-1,y+l),(x+w,y)],3.4,.4,0); C.line([(x+w*.3,y+2),(x+1,y+l*.6)],1.8,.2,.3); x+=w*2+r.random()*16
    C.line([(x,base+4*math.sin(x/90)) for x in range(0,W+1,12)],5,.8,0)
    for x in(190,560,1840,2210): ns['tower'](x,base+8,74,170,None,5)
    for x in(1080,1320): ns['tower'](x,base+8,92,196,None,5.4)
    ns['wallseg'](1120,1280,base+10,172,5); ns['door'](1200,base+10,96,128)
    for k in range(-3,4): C.fill([(1200+k*13-2,base+8),(1200+k*13-2,base-100+abs(k)*9),(1200+k*13+2,base-100+abs(k)*9),(1200+k*13+2,base+8)],1)
    for k in range(5): C.fill([(1156,base-14-k*20),(1244,base-14-k*20),(1244,base-10-k*20),(1156,base-10-k*20)],1)
    return put(*C.out(),path,pal)
if 'band' in sys.argv: print('band',wall_band('out/wallband.webp',P))
# 2. scroll rods ----------------------------------------------------------------------
def rod(path,flip=False,W=1500,H=150):
    C=Canvas(W,H,3); y0,y1=36,112
    for s in(0,1):
        X=(lambda x:x) if s==0 else (lambda x:W-x)
        for a,b,h,t in((10,34,16,2),(34,56,27,2),(56,96,19,3)): q=[(X(a),74-h),(X(b),74-h),(X(b),74+h),(X(a),74+h)]; C.fill(q,t); C.line(smooth(q+[q[0]],9) if h==27 else q+[q[0]],5,.4,0)
        C.hatch([(X(56),76),(X(96),76),(X(96),93),(X(56),93)],0,5,2)
    B=[(90,y0),(W-90,y0),(W-90,y1),(90,y1)]; C.fill(B,1); m=C.mask(B)
    for k in range(7): y=y1-4-k*5.2; C.line([(96+C.r.random()*60,y),(W/2,y+C.r.normal(0,1)),(W-96-C.r.random()*60,y)],3.2-.32*k,.9,.06,m)
    for k in range(60): x=100+C.r.random()*(W-220); y=y0+8+C.r.random()*34; C.line([(x,y),(x+20+C.r.random()*60,y+C.r.normal(0,1))],1.8,.5,.4,m)
    for k in range(3): C.line([(96,y0+9+k*9),(140+k*26,y0+9+k*9)],2.2,.5,.3)
    C.line([(90,y0),(W-90,y0)],5.5,.8,0); C.line([(90,y1),(W-90,y1)],7,.8,0)
    for x in(90,W-90): C.line([(x,y0),(x,y1)],5,.5,0)
    i,b,t=C.out(); 
    if flip: i,b,t=i[::-1],b[::-1],t[::-1]
    put(i,b,t,path,{**P,1:'#E4D5B5',3:'#7A4A28'},'#2A1E14')
if 'rod' in sys.argv: rod('out/rod.webp')
# 3. wax seal with the league arms ------------------------------------------------------
def seal(path,wax='#9B2226',dark='#4E0E12',light='#C24A46'):
    S=620; C=Canvas(S,S,8); r=C.r; t=np.linspace(0,2*np.pi,120,endpoint=False); n=np.interp(np.linspace(0,18,120),np.arange(19),np.r_[r.normal(0,1,18),0]); n[-7:]=np.linspace(n[-7],n[0],7)
    R=276*(1+.045*n); E=np.c_[310+R*np.cos(t),310+R*np.sin(t)]; C.fill(E,4); em=C.mask(E); C.line(np.vstack([E,E[:3]]),7,.8,0)
    C.hatch(E,math.radians(40),12,3.4,em,fade=lambda x,y:np.clip((math.hypot(x-310,y-310)-214)/50,0,1)*np.clip((x+y-620)/260+.25,0,1))
    for rr,w in((206,7),(194,3)): C.line(np.c_[310+rr*np.cos(t),310+rr*np.sin(t)],w,.9,.04)
    for k in range(44): a=k*2*np.pi/44; C.black(np.c_[310+222*math.cos(a)+4.5*np.cos(t[::10]),310+222*math.sin(a)+4.5*np.sin(t[::10])])
    i,b,tt=C.out(); L=G.S['league_charge']; sc=.62; w,h=int(580*sc),int(730*sc); li=cv2.resize(L['ink'],(w,h),interpolation=cv2.INTER_AREA); lb=cv2.resize(L['body'],(w,h),interpolation=cv2.INTER_AREA); x0,y0=310-w//2,310-h//2+6
    i[y0:y0+h,x0:x0+w]=np.maximum(i[y0:y0+h,x0:x0+w]*(1-lb),li); tt[y0:y0+h,x0:x0+w]=np.where(lb>.5,9,tt[y0:y0+h,x0:x0+w]); put(i,b,tt,path,{1:wax,4:wax,9:light},dark,w=420)
if 'seal' in sys.argv: seal('out/seal.webp')
# 4. swords: a rail, and a crossed pair ---------------------------------------------------
C=Canvas(1700,190,6); sword(C,(330,95),math.pi/2,1330,46,0,5,True,gt=2); put(*C.out(),'out/sword.webp',P,w=1500)
C=Canvas(700,700,9); 
for s in(1,-1): sword(C,(350-s*150,520),s*math.radians(38),600,44,0 if s>0 else 1,6,True,shade=s,gt=2)
put(*C.out(),'out/crossed.webp',P,w=300)
# 5. quote icons, straight from the 1909 heraldry ------------------------------------------
for k,(n,tn,holes) in dict(ladder=('0328_2',1,((290,170),(290,230),(290,290),(290,350),(290,410),(290,470),(290,530))),bell=('0330_4',2,()),door=('0327_0',5,tuple((x,y) for x in range(120,470,12) for y in range(120,470,12))),fire=('0327_2',4,()),axe=('0326_1',5,()),raven=('0289_1',1,()),dragon=('0264_2',4,()),snow=('0335_3',1,()),beacon=('0327_1',2,()),horn=('0337_0',2,()),ship=('0339_0',1,()),owl=('0290_2',1,()),bone=('0339_2',1,()),castle=('0325_1',1,()),tower=('0325_0',1,()),cat=('0233_1',1,()),phoenix=('0279_1',1,()),worm=('0298_0',1,((414,303),(234,337),(134,379),(377,393))),sun=('0341_0',2,()),gauntlet=('0338_1',5,())).items():
    _,_,i,b=G.split(G.load(n),holes); ys,xs=np.where(np.maximum(b,i>.3)>0); y0,y1,x0,x1=max(ys.min()-4,0),ys.max()+5,max(xs.min()-4,0),xs.max()+5; i,b=i[y0:y1,x0:x1],b[y0:y1,x0:x1]
    put(i,b,np.full(i.shape,tn,np.uint8),f'out/ic-{k}.webp',P,w=int(i.shape[1]*260/i.shape[0])); mask(i,f'out/ink-{k}.webp',w=int(i.shape[1]*260/i.shape[0]))
# 6. houses -------------------------------------------------------------------------------
for k in G.LIV: im=G.render(k,420); Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA),'RGBA').save(f'out/h-{k}.webp',quality=88,method=4)
if 'plates' not in sys.argv: sys.exit()
# 7. Pyle and Bewick ------------------------------------------------------------------------
def plate(n,box,path,w,lo=.28,hi=.6,src='storyofkingarthu00pylerich'): mask(levels(paper_flat(f'pg/{src}_{n:04d}_w3000.jpg',box),lo,hi),path,w)
plate(179,(296,944,2644,3680),'out/merlin.webp',1100); plate(279,(322,770,1385,3616),'out/brother.webp',620); plate(77,(0,0,2800,4166),'out/_77.webp',700)
plate(103,(520,690,2200,2280),'out/raven.webp',1000,.22,.55,'historyofbritish11797bewi')
for n,k in((53,'H'),(65,'I'),(251,'P')):
    a=levels(paper_flat(f'pg/storyofkingarthu00pylerich_{n:04d}_w3000.jpg',(150,60,1400,900)),.28,.6); m,lab,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8),connectivity=8)
    b=[q for q in st[1:] if 250<q[2]<520 and 250<q[3]<520 and .75<q[2]/q[3]<1.3]; x,y,w,h,_=max(b,key=lambda q:q[4]); print(k,x,y,w,h); mask(a[y-3:y+h+3,x-3:x+w+3],f'out/cap-{k}.webp',360)
Image.open('court_hero.png').save('out/king.webp',quality=86,method=4); Image.open('wall_tall.png').save('out/wall-tall.png')
