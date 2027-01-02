"""Pen-and-ink kit: wobbly, pressure-sensitive strokes, hatching, painter's-order fills. Everything is polygons, drawn at 2x and reduced."""
import numpy as np, cv2, math
SS=2
class Canvas:
    def __init__(s,w,h,seed=1):
        s.w,s.h=w,h; s.ink=np.zeros((h*SS,w*SS),np.float32); s.body=np.zeros_like(s.ink); s.tint=np.zeros((h*SS,w*SS),np.uint8); s.r=np.random.default_rng(seed)
    def _poly(s,p): return [np.round(np.asarray(p,float)*SS*16).astype(np.int32)]
    def _mask(s,p):
        m=np.zeros(s.ink.shape,np.uint8); cv2.fillPoly(m,s._poly(p),255,cv2.LINE_AA,4); return m.astype(np.float32)/255
    def _box(s,p,pad=2):
        p=np.asarray(p,float)*SS; x0,y0=np.floor(p.min(0)-pad).astype(int); x1,y1=np.ceil(p.max(0)+pad).astype(int)
        return max(x0,0),max(y0,0),min(x1,s.ink.shape[1]),min(y1,s.ink.shape[0])
    def _local(s,p):
        x0,y0,x1,y1=s._box(p)
        if x1<=x0 or y1<=y0: return None
        q=np.round((np.asarray(p,float)*SS-[x0,y0])*16).astype(np.int32); m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(m,[q],255,cv2.LINE_AA,4)
        return (slice(y0,y1),slice(x0,x1)),m.astype(np.float32)/255
    def fill(s,p,tint=0):           # opaque paper: hides whatever is behind it
        L=s._local(p)
        if L is None: return
        k,m=L; s.ink[k]*=1-m; s.body[k]=np.maximum(s.body[k],m); s.tint[k]=np.where(m>.5,tint,s.tint[k])
    def black(s,p):
        L=s._local(p)
        if L is None: return
        k,m=L; s.ink[k]=np.maximum(s.ink[k],m); s.body[k]=np.maximum(s.body[k],m)
    def paint(s,p,tint):            # colour only, no effect on the line work
        L=s._local(p)
        if L is not None: k,m=L; s.tint[k]=np.where(m>.5,tint,s.tint[k])
    def line(s,pts,w=3,wob=.6,taper=.35,clip=None,w_end=None):
        p=stroke(pts,w,wob,taper,s.r,w_end)
        if p is None: return
        L=s._local(p)
        if L is None: return
        k,m=L
        if clip is not None: m=m*clip[k]
        s.ink[k]=np.maximum(s.ink[k],m)
    def mask(s,p): return s._mask(p)
    def hatch(s,poly,ang,gap,w=1.6,clip=None,jit=.35,wob=.5,skip=0,fade=None,taper=.5):
        """parallel strokes inside poly; fade(x,y)->0..1 thins/drops lines"""
        poly=np.asarray(poly,float); c=poly.mean(0); R=np.linalg.norm(poly-c,axis=1).max()+gap; m=s._mask(poly) if clip is None else s._mask(poly)*clip
        d=np.array([math.cos(ang),math.sin(ang)]); n=np.array([-d[1],d[0]])
        for t in np.arange(-R,R,gap):
            if s.r.random()<skip: continue
            o=c+n*(t+s.r.normal(0,gap*jit*.4)); a,b=-R*(1+s.r.normal(0,.03)),R
            ts=np.linspace(a,b,max(3,int((b-a)/14))); pts=o+np.outer(ts,d)
            ww=w
            if fade is not None:
                f=np.array([fade(x,y) for x,y in pts]); run=[]
                for p,v in zip(pts,f):
                    if v>.12: run.append((p,v))
                    else:
                        if len(run)>2: s.line(np.array([q for q,_ in run]),w*np.mean([v for _,v in run]),wob,taper,m)
                        run=[]
                if len(run)>2: s.line(np.array([q for q,_ in run]),w*np.mean([v for _,v in run]),wob,taper,m)
            else: s.line(pts,ww,wob,0,m)
    def out(s):
        f=lambda a: cv2.resize(a,(s.w,s.h),interpolation=cv2.INTER_AREA)
        return f(s.ink),f(s.body),cv2.resize(s.tint,(s.w,s.h),interpolation=cv2.INTER_NEAREST)
def smooth(pts,step=6):
    pts=np.asarray(pts,float)
    if len(pts)<3: 
        n=max(2,int(np.linalg.norm(pts[1]-pts[0])/step)); return np.linspace(pts[0],pts[1],n+1)
    P=np.vstack([2*pts[0]-pts[1],pts,2*pts[-1]-pts[-2]]); out=[]
    for i in range(1,len(P)-2):
        p0,p1,p2,p3=P[i-1:i+3]; n=max(2,int(np.linalg.norm(p2-p1)/step)); t=np.linspace(0,1,n,endpoint=False)[:,None]
        out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t**2+(-p0+3*p1-3*p2+p3)*t**3))
    out.append(pts[-1:]); return np.vstack(out)
def stroke(pts,w,wob,taper,r,w_end=None):
    p=smooth(pts); n=len(p)
    if n<2: return None
    d=np.gradient(p,axis=0); L=np.linalg.norm(d,axis=1); L[L==0]=1; nrm=np.c_[-d[:,1],d[:,0]]/L[:,None]
    k=max(3,n//7); ctrl=r.normal(0,wob,k+2); off=np.interp(np.linspace(0,k+1,n),np.arange(k+2),ctrl); p=p+nrm*off[:,None]
    u=np.linspace(0,1,n); ww=np.full(n,float(w)) if w_end is None else np.linspace(w,w_end,n)
    if taper>0: ww=ww*np.clip(np.minimum(u,1-u)/taper,0,1)**.6
    ww=ww*(1+np.interp(np.linspace(0,k+1,n),np.arange(k+2),r.normal(0,.13,k+2))); ww=np.maximum(ww,.25)
    return np.vstack([p+nrm*ww[:,None]/2,(p-nrm*ww[:,None]/2)[::-1]])
def xf(pts,o,ang,sc=1):
    """local (x across, y up-the-blade) -> canvas; ang 0 = pointing up, clockwise positive"""
    c,s=math.cos(ang),math.sin(ang); p=np.asarray(pts,float)*sc; return np.c_[o[0]+p[:,0]*c+p[:,1]*s, o[1]+p[:,0]*s-p[:,1]*c]
def sword(C,o,ang,L,W,kind=0,lw=4,guard=True,shade=1,tint=0,gt=0,tipdark=False):
    """Sword with its guard at o, blade pointing along ang."""
    r=C.r; T=lambda p:xf(p,o,ang); tip=W*(1.6+.9*r.random()); hw=W/2; tw=hw*(.62+.2*r.random())
    nick=[(-hw,0),(-tw,L-tip),(0,L),(tw,L-tip),(hw,0)]
    C.fill(T(nick),tint)
    # shadow side: short hatch strokes along one edge, denser toward the guard
    side=1 if shade>0 else -1
    n=int(L/11)
    for i in range(n):
        y=L*.02+i*11+r.normal(0,2)
        if y>L-tip*.6: break
        x1=side*np.interp(y,[0,L-tip],[hw,tw]); k=.25+.75*r.random()**1.6; x0=x1*(1-.72*k)
        C.line(T([(x1,y),((x0+x1)/2,y+4),(x0,y+9)]),lw*.55,.3,.2)
    if kind%3!=2: C.line(T([(0,W*.2),(r.normal(0,.5),L*.55),(0,L-tip*.9)]),lw*.55,.5,.15)
    if kind%3==1: C.line(T([(-hw*.38,W*.2),(-tw*.3,L*.62)]),lw*.4,.4,.3)
    for e in(-1,1): C.line(T([(e*hw,0),(e*(hw+tw)/2+r.normal(0,.8),L*.5),(e*tw,L-tip),(0,L)]),lw,.6,.02)
    if guard:
        g=W*(1.9+1.3*r.random()); gh=W*.34; gl=W*(2.6+r.random())
        C.fill(T([(-hw*.55,0),(-hw*.5,-gl),(hw*.5,-gl),(hw*.55,0)]),gt)
        for i in range(int(gl/9)): C.line(T([(-hw*.55,-i*9-4),(0,-i*9-8),(hw*.55,-i*9-3)]),lw*.9,.3,.05)
        for e in(-1,1): C.line(T([(e*hw*.55,0),(e*hw*.5,-gl)]),lw*.8,.3,.02)
        drop={0:0,1:W*.45,2:-W*.45}[kind%3]
        G=[(-g,drop+gh*.55),(-g*.5,drop*.4+gh*.5),(0,gh*.75),(g*.5,drop*.4+gh*.5),(g,drop+gh*.55),(g*1.04,drop-gh*.5),(g*.5,drop*.4-gh*.45),(0,-gh*.7),(-g*.5,drop*.4-gh*.45),(-g*1.04,drop-gh*.5)]
        C.fill(T(G),gt); C.line(T(G+[G[0]]),lw*.95,.4,0); C.hatch(T([(0,-gh*.7),(g,drop-gh*.5),(g,drop),(0,0)]),ang+math.pi/2+.5,7,lw*.5)
        a=np.linspace(0,2*math.pi,26); pr=W*(.55+.2*r.random()); P=np.c_[np.cos(a)*pr,-gl-pr*.8+np.sin(a)*pr]
        C.fill(T(P),gt); C.line(T(P),lw*.95,.4,0); C.line(T(P*[.45,1]+[pr*.3,0]),lw*.45,.3,.3)
