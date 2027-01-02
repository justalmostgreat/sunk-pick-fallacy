from pen import *
def football(C,o,ang,L,B,lw=5,tint=3,stripe=1,stem=0):
    """upright American football: lemon outline, laces, end stripes, form-following hatch"""
    T=lambda p:xf(p,o,ang); t=np.linspace(0,2*math.pi,90)
    X=lambda u:B*np.sign(np.sin(u))*np.abs(np.sin(u))**1.18; Y=lambda u:L*np.cos(u)
    out=np.c_[X(t),Y(t)]; C.fill(T(out),tint)
    wid=lambda y:B*np.abs(np.sin(np.arccos(np.clip(y/L,-1,1))))**1.18
    if stripe:                      # the two white bands
        for s in(-1,1):
            ys=[s*L*.60,s*L*.74]; xs=np.linspace(-1,1,15); bow=lambda y:np.c_[xs*wid(y),y+s*-L*.045*(1-xs**2)*-1]
            band=np.vstack([bow(ys[0]),bow(ys[1])[::-1]]); C.fill(T(band),1)
            for y in ys: C.line(T(bow(y)),lw*.6,.4,0)
    m=C.mask(T(out))
    for i in range(26):             # shadow down one side, curving with the ball
        y0=-L*.94+i*L*1.88/25; x1=-wid(y0); d=(.34+.16*C.r.random())*(1-abs(y0/L)**3*.5)
        xs=np.linspace(0,1,7); C.line(T(np.c_[x1*(1-xs*d*1.25),y0+L*.03*np.sin(xs*2)]),lw*.62,.4,.35,m)
        if i%2: C.line(T(np.c_[x1*(1-xs*d*.6),y0+L*.036+L*.03*np.sin(xs*2)]),lw*.55,.4,.35,m)
    sx=B*.30; ys=np.linspace(-L*.97,L*.97,20); seam=np.c_[sx*np.sqrt(np.clip(1-(ys/L)**2,0,1)),ys]; C.line(T(seam),lw*.55,.4,.1)
    lx=lambda y:sx*math.sqrt(1-(y/L)**2)
    la=[(lx(y)-B*.055,y) for y in np.linspace(-L*.36,L*.36,8)]+[(lx(y)+B*.055,y) for y in np.linspace(L*.36,-L*.36,8)]; C.fill(T(la),1); C.line(T(la+[la[0]]),lw*.5,.3,0)
    for y in np.linspace(-L*.31,L*.31,8):
        q=[(lx(y)-B*.25,y-L*.018),(lx(y)+B*.25,y-L*.018),(lx(y)+B*.25,y+L*.02),(lx(y)-B*.25,y+L*.02)]; C.fill(T(q),1); C.line(T(q+[q[0]]),lw*.5,.25,0)
    C.line(T(np.vstack([out,out[:2]])),lw*1.15,.5,0)
