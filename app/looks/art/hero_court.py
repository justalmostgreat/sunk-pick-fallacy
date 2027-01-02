import sys; sys.path.insert(0,'.')
from ink import *; from pen import *; from football import football
W,H=2760,2180; Z=np.load('throne_back.npz'); ink=Z['ink'].astype(np.float32); body=Z['body'].astype(np.float32); tint=Z['tint'].copy()
K=np.load('king.npz'); ki=K['ink'].astype(np.float32); kb=K['body'].astype(np.float32)
# --- tints, in 1260-wide preview coordinates
C=Canvas(1260,1420,11); S=ki.shape[1]/1260
GOLD,LEATHER,CRIM=2,3,4
P=lambda *p:np.array(p,float)
C.paint(P((470,252),(500,165),(560,108),(632,92),(708,110),(765,168),(798,202),(768,238),(700,226),(640,224),(570,230),(505,246)),GOLD)
C.paint(P((232,425),(292,425),(322,640),(338,800),(402,1130),(362,1135),(298,800),(276,640)),GOLD)
C.paint(P((395,1310),(445,1310),(445,1385),(395,1385)),GOLD); C.paint(P((452,1245),(870,1245),(905,1345),(870,1352),(452,1352)),GOLD)
C.paint(P((838,1150),(900,1150),(900,1220),(838,1220)),GOLD); C.paint(P((1010,1300),(1108,1290),(1108,1340),(985,1385),(985,1350)),GOLD)
C.paint(P((325,622),(225,655),(186,745),(192,805),(224,880),(262,735),(300,700),(340,690),(470,800),(560,862),(700,935),(820,1005),(960,1108),(1080,1172),(1146,1386),(1225,1250),(1172,1030),(1115,985),(1010,770),(980,640),(905,578),(800,655),(690,690),(560,655),(400,635),(360,600)),CRIM)
C.paint(P((445,848),(478,822),(565,880),(640,930),(700,980),(752,1015),(742,1110),(705,1235),(640,1236),(560,1205),(545,1178),(562,1152),(640,1182),(676,1176),(684,1142),(632,1112),(632,1082),(700,1064),(690,1034),(640,1008),(605,1046),(575,1062),(532,1118),(462,1040),(452,1018),(470,985),(498,995),(505,1040),(535,1060),(545,930),(498,908)),CRIM)
th=np.linspace(0,2*math.pi,20); C.paint(np.c_[437+19*np.cos(th),944+21*np.sin(th)],CRIM); C.paint(np.c_[488+12*np.cos(th),1180+22*np.sin(th)],CRIM)
# wipe the orb, then the crown's cropped ornament
wipe=np.zeros(ki.shape,np.uint8); cv2.fillPoly(wipe,[np.int32(P((180,210),(310,210),(312,428),(180,428))*S)],1); cv2.fillPoly(wipe,[np.int32(P((560,20),(700,20),(700,88),(560,88))*S)],1)
ki*=1-wipe; kb*=1-wipe
# --- place the king
w=1330; sc=w/ki.shape[1]; kh=int(ki.shape[0]*sc); rs=lambda a,i=cv2.INTER_AREA:cv2.resize(a,(w,kh),interpolation=i)
ki,kb=rs(ki),rs(kb); kt=cv2.resize(C.tint,(w,kh),interpolation=cv2.INTER_NEAREST); cut=int(1372*w/1260); ki,kb,kt=ki[:cut],kb[:cut],kt[:cut]
ox,oy=(W-w)//2-20,H-cut; sl=(slice(oy,H),slice(ox,ox+w))
# a dark seat behind him so the blades don't crowd his outline
halo=cv2.GaussianBlur(cv2.dilate(kb,np.ones((15,15),np.uint8)),(0,0),2); ink[sl]=np.maximum(ink[sl]*(1-halo),halo*body[sl]); 
body[sl]=np.maximum(body[sl]*(1-kb),kb); ink[sl]=np.clip(ink[sl]*(1-kb)+ki,0,1); tint[sl]=np.where(kb>.5,np.maximum(kt,1),tint[sl]); body=np.maximum(body,ink*0)
# --- new ornaments, drawn on top
D=Canvas(W,H,5); q=lambda x,y:(ox+x*w/1260,oy+y*w/1260)
football(D,q(243,318),-.10,142,86,6,LEATHER)
c=q(634,92); a=np.linspace(0,2*math.pi,30); ball=np.c_[c[0]+17*np.cos(a),c[1]-8+17*np.sin(a)]; D.fill(ball,GOLD); D.line(ball,5,.3,0); D.line([(c[0]+4,c[1]-18),(c[0]+10,c[1]-8),(c[0]+4,c[1]+3)],3,.2,.3)
fl=[(c[0],c[1]-84),(c[0]+11,c[1]-58),(c[0]+5,c[1]-40),(c[0]+24,c[1]-46),(c[0]+32,c[1]-34),(c[0]+18,c[1]-25),(c[0],c[1]-22),(c[0]-18,c[1]-25),(c[0]-32,c[1]-34),(c[0]-24,c[1]-46),(c[0]-5,c[1]-40),(c[0]-11,c[1]-58),(c[0],c[1]-84)]
D.fill(fl,GOLD); D.line(fl,4.6,.3,0)
di,db,dt=D.out(); g=cv2.dilate(db,np.ones((9,9),np.uint8)); ink=np.clip(np.maximum(np.maximum(ink*(1-db),g*(1-db)),di),0,1); body=np.clip(np.maximum(body,g),0,1); tint=np.where(db>.5,dt,tint)
np.savez_compressed('court_hero.npz',ink=ink.astype(np.float16),body=body.astype(np.float16),tint=tint)
PAL={0:(232,220,196),1:(232,220,196),2:(203,152,58),3:(150,84,44),4:(158,38,40)}
def render(ink,body,tint,pal,inkc,path,ww,off=(3,3)):
    rgb=np.zeros(ink.shape+(3,),np.float32); tt=np.roll(tint,off,(0,1)); tt=np.where((tt==0)|(tt==1),1,tt)   # colour plate a hair off register
    for k,c in pal.items(): rgb[tt==k]=c
    rgb=cv2.GaussianBlur(rgb,(0,0),1.1); rgb=rgb*(1-ink[...,None])+np.array(inkc,np.float32)*ink[...,None]
    im=np.dstack([rgb[...,::-1],np.clip(body,0,1)*255]); hh=int(ink.shape[0]*ww/ink.shape[1]); cv2.imwrite(path,cv2.resize(im,(ww,hh),interpolation=cv2.INTER_AREA).astype(np.uint8))
render(ink,body,tint,PAL,(20,15,13),'court_hero.png',2100)
from PIL import Image
im=Image.open('court_hero.png'); bg=Image.new('RGBA',im.size,(110,22,26,255)); bg.alpha_composite(im); bg.convert('RGB').resize((1380,1090),Image.LANCZOS).save('court_hero_prev.png')
