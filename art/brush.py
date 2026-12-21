import cairocffi as cairo, math, random, numpy as np
PAPER='#eae6dd'; INK='#1f1b17'; GREEN='#46614f'; RED='#a8534a'; GOLD='#c2a04e'; BLUE='#8ba3b3'; PINK='#d19a9a'; CORK='#cdb98f'; LEAF='#6f8a68'
def rgb(h): return [int(h[i:i+2],16)/255 for i in (1,3,5)]
class Brush:
    def __init__(s,w,h,k=1,seed=1,bg=None):
        s.s=cairo.ImageSurface(cairo.FORMAT_ARGB32,int(w*k),int(h*k)); s.c=cairo.Context(s.s); s.c.scale(k,k); s.r=random.Random(seed); s.jit=1
        if bg: s.c.set_source_rgb(*rgb(bg)); s.c.paint()
    def spline(s,P):
        if len(P)==2: return P
        Q=[P[0]]+list(P)+[P[-1]]; out=[]
        for i in range(1,len(Q)-2):
            a,b,c,d=Q[i-1:i+3]
            for t in np.linspace(0,1,14,endpoint=False):
                out.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
        return out+[P[-1]]
    def stroke(s,P,w=8,col=INK,wob=None,smooth=True):
        """붓 선 한 번: 굵기와 위치가 손처럼 흔들림"""
        P=s.spline(P) if smooth else list(P); D=[0]
        for a,b in zip(P,P[1:]): D.append(D[-1]+math.dist(a,b))
        L=D[-1] or 1; n=max(4,int(L/4)); t=np.linspace(0,L,n); X=np.interp(t,D,[p[0] for p in P]); Y=np.interp(t,D,[p[1] for p in P])
        wob=(min(3.2,.7+L*.006) if wob is None else wob)*s.jit; R=s.r
        def noise(per,amp):
            m=max(3,int(L/per)+2); return np.interp(np.linspace(0,m-1,n),range(m),[R.gauss(0,amp) for _ in range(m)])
        X=X+noise(115,wob)+noise(14,w*.035); Y=Y+noise(115,wob)+noise(14,w*.035)
        W=w*.5*(1+noise(45,.16)+noise(9,.06)); e=np.minimum(np.arange(n),np.arange(n)[::-1])*(L/n); W=np.maximum(W*np.clip(.62+e/(w*2.2),0,1),w*.18)
        dx=np.gradient(X); dy=np.gradient(Y); l=np.hypot(dx,dy)+1e-6; nx=-dy/l*W; ny=dx/l*W; c=s.c; c.set_source_rgb(*rgb(col))
        c.move_to(X[0]+nx[0],Y[0]+ny[0])
        for i in range(n): c.line_to(X[i]+nx[i],Y[i]+ny[i])
        for i in range(n-1,-1,-1): c.line_to(X[i]-nx[i],Y[i]-ny[i])
        c.close_path(); c.set_fill_rule(cairo.FILL_RULE_WINDING); c.fill()
        for i in (0,-1): c.arc(X[i],Y[i],W[i],0,7); c.fill()
    def line(s,a,b,w=8,over=None,col=INK):
        L=math.dist(a,b) or 1; o=(min(16,L*.07) if over is None else over); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; R=s.r
        p=(a[0]-ux*o*R.uniform(.2,1.2),a[1]-uy*o*R.uniform(.2,1.2)); q=(b[0]+ux*o*R.uniform(.2,1.2),b[1]+uy*o*R.uniform(.2,1.2)); bow=R.gauss(0,min(4,L*.008))
        s.stroke([p,((p[0]+q[0])/2-uy*bow,(p[1]+q[1])/2+ux*bow),q],w,col)
    def fill(s,P,col,off=0,smooth=False):
        P=s.spline(P+[P[0]]) if smooth else P; c=s.c; c.set_source_rgb(*rgb(col))
        for i,p in enumerate(P): (c.line_to if i else c.move_to)(p[0]+off+s.r.gauss(0,.8),p[1]+off*.6+s.r.gauss(0,.8))
        c.close_path(); c.fill()
    def poly(s,P,w=8,fill=PAPER,off=0,over=None,col=INK):
        if fill: s.fill(P,fill,off)
        if w:
            for a,b in zip(P,P[1:]+P[:1]): s.line(a,b,w,over,col)
    def loop(s,cx,cy,rx,ry,w=7,fill=None,col=INK,a0=-2,turn=6.7):
        if fill: s.fill([(cx+rx*math.cos(a),cy+ry*math.sin(a)) for a in np.linspace(0,6.28,20)[:-1]],fill)
        if w: s.stroke([(cx+rx*(1+.02*k)*math.cos(a),cy+ry*math.sin(a)) for k,a in enumerate(np.linspace(a0,a0+turn,15))],w,col)
    def hatch(s,P,ang,gap,w=5,col=INK,miss=.1):
        c=s.c; c.save(); [(c.line_to if i else c.move_to)(*p) for i,p in enumerate(P)]; c.close_path(); c.clip()
        xs=[p[0] for p in P]; ys=[p[1] for p in P]; cx,cy=sum(xs)/len(P),sum(ys)/len(P); D=math.hypot(max(xs)-min(xs),max(ys)-min(ys))/2; ux,uy=math.cos(ang),math.sin(ang); d=-D
        while d<D:
            if s.r.random()>miss: a=D*s.r.uniform(.6,.95); b=D*s.r.uniform(.6,.95); s.stroke([(cx-uy*d-ux*a,cy+ux*d-uy*a),(cx-uy*d+ux*b,cy+ux*d+uy*b)],w,col)
            d+=gap*s.r.uniform(.75,1.3)
        c.restore()
    def paint(s,x0,y0,x1,y1,col,w=34):
        """넓은 마커로 칠한 면: 끝이 들쭉날쭉"""
        s.fill([(x0+w*.5,y0+w*.3),(x1-w*.5,y0+w*.3),(x1-w*.5,y1-w*.3),(x0+w*.5,y1-w*.3)],col); y=y0+w*.42
        while y<y1+w*.2:
            yy=min(y,y1-w*.45); s.stroke([(x0+w*.3+s.r.uniform(0,16),yy),((x0+x1)/2,yy+s.r.uniform(-3,3)),(x1-w*.3-s.r.uniform(0,16),yy)],w*.8,col,wob=1.5); y+=w*s.r.uniform(.42,.62)
    def save(s,f): 
        from PIL import Image
        a=np.ndarray((s.s.get_height(),s.s.get_width(),4),np.uint8,bytes(s.s.get_data()))[:,:,[2,1,0,3]].copy(); m=a[:,:,3:]/255.; a[:,:,:3]=np.where(m>0,np.minimum(255,a[:,:,:3]/np.maximum(m,1e-3)),0); im=Image.fromarray(a); im.save(f); return im
