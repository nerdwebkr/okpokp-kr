# 강의실 손그림. 벽 그림(draw360.py)과 공 그림(globe.py)이 같이 쓴다. 좌석·가구·인물은 이 파일만 고치면 둘 다 바뀐다.
# 2026-12-20 사용자 "360도로 돌리면서 앞부터 뒤까지 보이게"
# 방법: 카메라(통로 가운데, 눈높이 1.5m)를 둘러싼 긴 띠에 손그림을 그림
# 2026-12-27 코드 정리: draw360.py와 globe.py에 똑같이 복사돼 있던 것을 하나로 합침 (합친 뒤에도 그림은 바이트까지 같음)
from brush import *
from student_photo import load_window, hide_original, paint_student_photo, paint_child_photo, paint_adult_photo, paint_front_right_photo, paint_cat_photo, paint_bunny_photo, paint_facing_photo, paint_burger_photo, paint_monkey_photo, paint_nap_desk_figure, paint_seated_legs, paint_monkey_standing_legs, paint_patrick_legs, paint_patrick_photo, paint_bart_photo, paint_chiikawa_photo, paint_sponge_photo, paint_block_student, paint_heart_student, ADULT
import window
from cairocffi import FILTER_BEST
WINDOW=load_window()

def draw_classroom(for_globe=False):
    """돌려주는 값: (배경, 앞에 놓이는 것들) 붓 두 개. for_globe = 공에 감을 그림이면 True (띠 높이, 해상도, 천장 격자 굵기가 조금 다름)"""
    f=1600; CW=int(round(2*math.pi*f)); CH=5600 if for_globe else 5400; KK=.85 if for_globe else 1; WX=2.7; BACK=-15.0; EYE=7.75   # 2026-12-27 사용자 "칠판과의 거리가 너무 멀어" → 앞벽(칠판·교탁·문)을 0.8m 당김: 카메라~앞벽 8.55→7.75. 책상과 뒷벽은 카메라 기준 그대로(아래 줄 Y와 BACK도 0.8씩 당김), 방 깊이 15.8→15.0
    # 2026-12-27 사용자 "천장이 중간에 끊켜있어서 ... 전체가 다 정육면체로 이어진 느낌" → 띠 높이 CH 2400→5400. 벽 그림 위아래로 천장·바닥을 더 그려 폰에서 끊김 없이 보이게(아래 face()의 -up/-dn 그림)
    # 2026-12-21 사용자 "선생님 오른쪽은 다 날리고 ... 책상은 2쌍으로 뒤로 줄 세우고"
    # 2026-12-21 새 참고 사진: 중앙 통로 양쪽에 두 개씩 붙인 형태를 유지하고 뒤로 다섯 줄 반복 (4×5, 총 20자리).
    WALL,SIDE,CARPET,FLECK,CEIL='#c2cfd8','#b8c7ce','#a9b0b5','#959ea5','#e3e8eb'; SILVER,DARK,MESH='#c5cbd1','#233b46','#355563'; TOP,EDGE='#f7f8f7','#afb8bd'; WOODC,WOODD='#39434b','#293137'; BROWN='#4b3527'; WHITE='#f7f8f8'; GREY='#596871'; SKIN='#f1ddca'
    def P(X,Y,Z): return (X,Y,Z)
    def rho(X,Y): return math.hypot(X,Y+EYE)
    class Cyl(Brush):
        """3차원 점을 받아 둥근 띠 위에 그리는 붓"""
        def proj(s,A):
            out=[]; last=None
            for X,Y,Z in A:
                r=max(.05,rho(X,Y)); t=math.atan2(X,Y+EYE)
                if last is not None:
                    while t-last>math.pi: t-=2*math.pi
                    while t-last<-math.pi: t+=2*math.pi
                last=t; out.append((CW/2+t*f,CH/2-(Z-1.5)/r*f))
            return out
        def sub(s,A):
            out=[A[0]]
            for a,b_ in zip(A,A[1:]):
                n=max(1,min(160,int(math.dist(a,b_)/max(.25,min(rho(*a[:2]),rho(*b_[:2])))/.03)))
                out+=[tuple(a[j]+(b_[j]-a[j])*k/n for j in range(3)) for k in range(1,n+1)]
            return out
        def spline3(s,A):
            if len(A)==2: return A
            Q=[A[0]]+list(A)+[A[-1]]; out=[]
            for i in range(1,len(Q)-2):
                a,b_,c,d=Q[i-1:i+3]
                for t in np.linspace(0,1,10,endpoint=False): out.append(tuple(.5*(2*b_[j]+(c[j]-a[j])*t+(2*a[j]-5*b_[j]+4*c[j]-d[j])*t*t+(3*b_[j]-a[j]-3*c[j]+d[j])*t**3) for j in range(3)))
            return out+[A[-1]]
        def wraps(s,xs):
            lo,hi=min(xs),max(xs); return [o for o in (-CW,0,CW) if hi+o>-30 and lo+o<CW+30]
        def stroke(s,A,w=8,col=INK,wob=None,smooth=True):
            if len(A[0])==3:
                p=s.proj(s.sub(s.spline3(A) if smooth else A)); runs=[[]]
                for q in p:
                    if -60<q[1]<CH+60: runs[-1].append(q)
                    elif runs[-1]: runs.append([])
                for r in runs:
                    if len(r)>1: s.s2(r,w,col,wob)
            else: s.s2(s.spline(A) if smooth else A,w,col,wob)
        def s2(s,A,w,col,wob):
            st=s.r.getstate()
            for o in s.wraps([p[0] for p in A]): s.r.setstate(st); Brush.stroke(s,[(p[0]+o,p[1]) for p in A],w,col,wob,False)
        def line(s,a,b_,w=8,over=None,col=INK):
            A=s.proj(s.sub([a,b_])) if len(a)==3 else [a,b_]; A=[p for p in A if -90<p[1]<CH+90]
            if len(A)<2: return
            L=sum(math.dist(p,q) for p,q in zip(A,A[1:])) or 1; o=min(16,L*.07) if over is None else over; R=s.r
            def ext(p,q): d=math.dist(p,q) or 1; k=o*R.uniform(.2,1.2)/d; return (p[0]+(p[0]-q[0])*k,p[1]+(p[1]-q[1])*k)
            s.s2([ext(A[0],A[1])]+A+[ext(A[-1],A[-2])],w,col,None)
        def fill(s,A,col,off=0,smooth=False):
            if len(A[0])==3: A=s.proj(s.sub((s.spline3(A+[A[0]]) if smooth else A+[A[0]])))
            elif smooth: A=s.spline(A+[A[0]])
            st=s.r.getstate(); c=s.c
            for o in s.wraps([p[0] for p in A]):
                s.r.setstate(st); c.set_source_rgb(*rgb(col))
                for i,p in enumerate(A): (c.line_to if i else c.move_to)(p[0]+o+off+s.r.gauss(0,.5),p[1]+off*.6+s.r.gauss(0,.5))
                c.close_path(); c.fill()
        def clip3(s,A): s.c.save(); [(s.c.line_to if i else s.c.move_to)(*p) for i,p in enumerate(s.proj(s.sub(A+[A[0]])))]; s.c.close_path(); s.c.clip()
        def blob(s,c,r,w,fill,col=INK):
            x,y=s.proj([c])[0]; s.loop(x,y,r,r*.92,w,fill,col)
    b=Cyl(CW,CH,KK,5); R=b.r
    ring=lambda z:[(x,y,z) for x,y in ((0,0),(WX,0),(WX,BACK),(0,BACK))]
    # ---- 벽·천장·바닥 색
    b.c.set_source_rgb(*rgb(SIDE)); b.c.paint()
    b.fill([(-WX,0,3),(WX,0,3),(WX,0,0),(-WX,0,0)],WALL); b.fill([(WX,BACK,3),(-WX,BACK,3),(-WX,BACK,0),(WX,BACK,0)],WALL)
    def band(z,edge,col):      # 천장/바닥: 벽과 만나는 선부터 화면 끝까지 칠함
        C=[(0,BACK+1e-4),(-WX,BACK),(-WX,0),(WX,0),(WX,BACK),(0,BACK)]; p=b.proj(b.sub([(x if i else -1e-3,y,z) for i,(x,y) in enumerate(C)]))
        c=b.c; c.set_source_rgb(*rgb(col)); c.move_to(-5,edge); c.line_to(-5,p[0][1]); [c.line_to(*q) for q in p]; c.line_to(CW+5,p[-1][1]); c.line_to(CW+5,edge); c.close_path(); c.fill()
    band(.13,CH+5,GREY); band(0,CH+5,CARPET); band(3,-5,CEIL)
    for k in range(1500):
        x,y=R.uniform(-WX+.1,WX-.1),R.uniform(BACK+.1,-.1); r=rho(x,y)
        if r<(2 if for_globe else 1): continue   # 벽 그림만: 2026-12-27 2→1m: 폰에서 발밑 가까운 바닥까지 보이게 돼서 무늬도 더 가까이까지
        p=b.proj([(x,y,0)])[0]; l=R.uniform(26,60)/r**.8; b.s2([p,(p[0]+l,p[1]+R.uniform(-1.5,1.5))],R.uniform(2,3.6),FLECK,.5)
    # 회색 타일 바닥과 흰 천장
    for x in np.arange(-2.25,2.26,.75):
        b.line((x,0,.003),(x,BACK,.003),2,0,'#949ea5')
    for y in np.arange(-.75,BACK,-.75):
        b.line((-WX,y,.003),(WX,y,.003),2,0,'#949ea5')
    grid=6 if for_globe else 3                          # 천장 격자 선 굵기
    for x in np.arange(-2.25,2.26,.75): b.line((x,0,3),(x,BACK,3),grid,0,'#aebbc3')
    for y in np.arange(-.75,BACK,-.75): b.line((-WX,y,3),(WX,y,3),grid,0,'#aebbc3')
    for y in (-1.15,-3.25,-5.40,-7.55,-9.65,-11.75,-13.85): b.poly([(-.7,y,2.99),(.7,y,2.99),(.7,y-.75,2.99),(-.7,y-.75,2.99)],6,'#fafdff',0,6)
    # 2026-12-28 사용자 "왼쪽 통창 그림을 그림 말고 사진으로 대체" → window.py가 만든 사진 통창. 벽 모서리 먹선보다 먼저 붙여서 경계가 선에 가려지게
    b.c.save(); b.c.translate(CW/2+window.X0,CH/2+window.Y0); b.c.set_source_surface(WINDOW,0,0); b.c.get_source().set_filter(FILTER_BEST); b.c.paint(); b.c.restore()
    for y0 in (0,BACK):
        for z,k in ((3,8),(0,6),(.13,4)): b.line((-WX,y0,z),(WX,y0,z),k,6)
        for x in (-WX,WX): b.line((x,y0,0),(x,y0,3),7,10)
    for x in (-WX,WX):
        for z,k in ((0,7),(3,8),(.13,4)): b.line((x,0,z),(x,BACK,z),k,6)
    hide_original(b)   # 예전 손그림 창: 난수만 쓰고 안 보이게 (다른 붓질이 안 바뀌게)
    # 2026-12-21 사용자 참고 사진: 왼쪽 흰 창틀과 불투명 유리, 오른쪽 짙은 남색 문
    W=lambda y,z:(-WX,y,z)
    G='#a5bdc0'; frame='#e8edef'
    for y0,y1 in ((-.12,-2.2),(-2.2,-4.3),(-4.3,-6.4),(-6.4,-8.5),(-8.5,-10.5),(-10.5,-12.6),(-12.6,BACK+.13)):
        Q=[W(y0,2.9),W(y1,2.9),W(y1,.18),W(y0,.18)]
        b.fill(Q,G)
        b.poly(Q,11,None,0,3,frame)
        b.line(W(y0,2.10),W(y1,2.10),11,1,frame)
        b.line(W(y0,.72),W(y1,.72),10,1,frame)
        b.line(W(y0,.2),W(y0,2.9),12,1,frame)
        b.stroke([W(y0-.15,1.02),W(y1+.15,1.62)],4,'#aec6c9')
        b.stroke([W(y0-.2,2.48),W(y1+.15,2.78)],4,'#b8cdd0')
    b.c.restore()
    # 오른쪽: 어두운 출입문과 복도 유리창. 문은 실제 사진 색으로
    D=lambda y,z:(WX,y,z)
    def door(y0):
        Q=[D(y0,0),D(y0,2.34),D(y0-1.13,2.34),D(y0-1.13,0)]
        b.poly(Q,9,'#24323f',0,5)
        b.poly([D(y0-.12,.12),D(y0-.12,2.22),D(y0-1.02,2.22),D(y0-1.02,.12)],4,'#303d49',0,2)
        b.poly([D(y0-.43,.9),D(y0-.43,1.57),D(y0-.72,1.57),D(y0-.72,.9)],4,'#b4c3c7',0,2)
        b.line(D(y0-.18,.93),D(y0-.18,1.02),9,0,'#bfc6ca')
        b.poly([D(y0-.40,2.60),D(y0-.40,2.80),D(y0-.83,2.80),D(y0-.83,2.60)],4,'#9bc9a7',0,2)
    door(-1.95)
    Q=[D(-3.48,2.72),D(-6.68,2.72),D(-6.68,.86),D(-3.48,.86)]
    b.fill(Q,'#a2b6bd'); b.clip3(Q)
    b.fill([D(-3.48,1.4),D(-6.68,1.4),D(-6.68,.86),D(-3.48,.86)],'#b6bfc3')
    for y in (-4.08,-5.48,-6.28):
        b.stroke([D(y,1.05),D(y-.4,2.5)],4,'#dce6e7')
    b.c.restore(); b.poly(Q,10,None,0,4)
    for y in (-4.51,-5.59): b.line(D(y,.86),D(y,2.72),10,2,'#273642')
    b.line(D(-3.48,1.77),D(-6.68,1.77),9,2,'#273642')
    # 액자는 사진의 오른쪽 창가 분위기를 참고해서 작은 풍경으로 표현
    Q=[D(-7.08,2.20),D(-8.15,2.20),D(-8.15,1.43),D(-7.08,1.43)]
    b.poly(Q,8,'#a3c3ce',0,4); b.clip3(Q)
    b.poly([D(-7.08,1.58),D(-7.53,1.95),D(-7.89,1.67),D(-8.15,1.9),D(-8.15,1.43),D(-7.08,1.43)],0,'#647964')
    b.c.restore()
    # ---- 앞벽: 큰 중앙 전자칠판과 오른쪽 녹색 칠판, 왼쪽 안내판
    w=lambda x,z:(x,-.04,z)
    # 참고 이미지의 칠판 배치: 청록색 칠판에 짙은 화면을 겹친 형태
    BD=[w(-1.31,2.42),w(2.12,2.42),w(2.12,.99),w(-1.31,.99)]
    b.poly(BD,14,'#31524b',0,4,'#3a3837')
    b.poly([w(-1.29,2.38),w(1.48,2.38),w(1.48,1.00),w(-1.29,1.00)],12,'#262e33',0,5,'#1f252b')
    # 얇은 금속 외곽과 아래쪽 흰색 베젤
    b.line(w(-1.28,2.35),w(1.47,2.35),5,0,'#becbd0')
    b.poly([w(-1.29,1.10),w(1.48,1.10),w(1.48,1.00),w(-1.29,1.00)],5,'#e6e9e9',0,1)
    for k in range(9):
        x=-1.16+k*.27; b.stroke([w(x,1.035),w(x+.09,1.035)],2.3,'#a7b0b3',.15)
    # 아주 은은한 전자칠판 반사 (거친 손그림의 톤은 유지)
    for k in range(3):
        b.stroke([w(-.80+k*.23,2.25),w(-.5+k*.23,2.08)],3,'#344048',.3)
    # 안내판은 아직 클릭할 수 있는 종이 4장이 왼쪽에 유지된다.
    Q=[w(-2.53,2.53),w(-1.42,2.53),w(-1.42,1.30),w(-2.53,1.30)]
    b.poly(Q,9,'#a6b9bd',0,4,'#e4ebeb'); b.poly(Q,3,None,0,2,'#63747b')
    # 참고 사진처럼 화면 위쪽 중앙에 원형 시계
    x,y=b.proj([w(.27,2.72)])[0]; b.loop(x,y,24,24,5,WHITE)
    for k in range(12):
        a=k*math.pi/6; b.stroke([(x+17*math.cos(a),y+17*math.sin(a)),(x+20*math.cos(a),y+20*math.sin(a))],3,wob=0)
    # ---- 뒷벽: 책장, 정수기, 사물함, 코르크판
    K=lambda x,z:(x*.55,BACK+.05,z)
    b.poly([K(2.95,2.15),K(.55,2.15),K(.55,0),K(2.95,0)],9,WOODC,0,8); b.fill([K(2.87,2.07),K(.63,2.07),K(.63,.07),K(2.87,.07)],'#8c6a43')
    for z in (.1,.6,1.1,1.6):
        x=2.83
        while x>.75:
            t=R.uniform(.045,.1); h=R.uniform(.28,.4)
            if R.random()<.86: b.poly([K(x,z+h),K(x-t,z+h),K(x-t,z),K(x,z)],3.5,R.choice((INK,INK,RED,GOLD,BLUE,WHITE,LEAF,'#4f7690')),0,1)
            x-=t+.008
        b.line(K(2.9,z-.02),K(.6,z-.02),8,0)
    b.line(K(1.75,2.12),K(1.75,.05),7,0); b.poly([K(2.95,2.15),K(.55,2.15),K(.55,0),K(2.95,0)],9,None,0,8)
    for i in range(4):                                   # 사물함
        for j in range(3):
            x=-.95-i*.5; z=1.75-j*.58; b.poly([K(x,z),K(x-.5,z),K(x-.5,z-.58),K(x,z-.58)],6,(('#8ba3b3','#a9b2b4')[(i+j)%2]),0,3); b.stroke([K(x-.4,z-.3),K(x-.4,z-.36)],6,INK,.3)
            for q in range(3): b.line(K(x-.14,z-.1-q*.045),K(x-.36,z-.1-q*.045),2.6,0)
    b.poly([K(-1.2,2.02),K(-1.65,2.02),K(-1.65,1.77),K(-1.2,1.77)],5,WOODD,0,3); b.poly([K(-2.1,1.95),K(-2.6,1.95),K(-2.6,1.77),K(-2.1,1.77)],5,WHITE,0,3)
    K2=lambda x,z:(x,BACK+.35,z); b.poly([K2(.2,1.15),K2(-.2,1.15),K2(-.2,0),K2(.2,0)],8,WHITE,0,4); b.poly([K2(.14,.98),K2(-.14,.98),K2(-.14,.68),K2(.14,.68)],5,DARK,0,2); b.stroke([K2(.06,.9),K2(.06,.84)],7,'#4f7690'); b.stroke([K2(-.06,.9),K2(-.06,.84)],7,RED)
    b.fill([K2(.14,1.55),K2(-.14,1.55),K2(-.15,1.2),K2(.15,1.2)],'#b5cbd6'); b.stroke([K2(.07,1.16),K2(.15,1.22),K2(.15,1.5),K2(.1,1.58),K2(-.1,1.58),K2(-.15,1.5),K2(-.15,1.22),K2(-.07,1.16)],6)
    x,y=b.proj([K(0,2.5)])[0]; b.loop(x,y,30,30,7,WHITE); b.stroke([(x,y),(x,y-17)],5); b.stroke([(x,y),(x+13,y+5)],5)
    # ---- 앞에 놓이는 것들: 앞쪽 벽은 선생님 사진이 끼어야 해서 따로 한 장
    bg=b; b=Cyl(CW,CH,KK,0); b.r=R
    # 2026-12-21 사용자: 강사를 오른쪽으로 옮겨 교탁 위치도 함께 맞춘다.
    def same_random_after(new, old):
        # 붓 떨림 난수는 선 길이에 따라 쓰는 개수가 달라서, 자리를 옮기면 뒤에 그리는 가운데 줄 붓질까지 바뀜.
        # 그래서 옛 자리로 한 번 더 그려 본(아주 작은 버리는 캔버스에) 뒤의 난수 상태로 이어 가서 나머지 그림은 예전과 똑같이 유지.
        nonlocal b
        s0=R.getstate(); new(); real=b
        R.setstate(s0); b=Cyl(CW,CH,.02,0); b.r=R
        try: old()
        finally: b=real
    def podium(cx):
        L=.43; P0=lambda x,y,z:(x+cx,y,z); b.fill([P0(-L-.03,-1.2,.03),P0(L+.12,-1.2,.03),P0(L+.2,-1.35,-.02),P0(-L+.05,-1.35,-.02)],'#8d989d'); b.fill([P0(-L,-1.2,1.0),P0(L,-1.2,1.0),P0(L,-1.2,0),P0(-L,-1.2,0)],WOODC)
        for k in range(11): x=-L+.05+k*.076; b.stroke([P0(x,-1.2,R.uniform(.8,.93)),P0(x+.01,-1.2,.5),P0(x,-1.2,R.uniform(.08,.3))],3,WOODD)
        b.poly([P0(-L,-1.2,.96),P0(L,-1.2,.96),P0(L,-1.2,0),P0(-L,-1.2,0)],8.5,None,0,6); b.line(P0(0,-1.2,.94),P0(0,-1.2,.09),4,0); b.line(P0(-L,-1.2,.08),P0(L,-1.2,.08),5,2); b.stroke([P0(.035,-1.2,.87),P0(.04,-1.2,.83)],8)
        b.poly([P0(-L-.05,-1.25,1.02),P0(L+.05,-1.25,1.02),P0(L+.05,-1.25,.955),P0(-L-.05,-1.25,.955)],7.5,WOODC,0,5)
    # 2026-12-28 사용자 "선생님과 교탁 위치를 칠판과 살짝 겹치게 살짝만 왼쪽으로" → 1.67→1.50 (0.17m 왼쪽). 강사 사진은 room.js POS.teacher도 같은 만큼.
    same_random_after(lambda: podium(1.50), lambda: podium(1.67))
    def limb(q,A,W,col,lw,cut=(0,0)):
        """팔·다리: 뼈대 A=(x,y,z)를 따라 반두께 W(m)로 부드럽게 이어진 면 + 외곽선. 끝은 둥글게, 시작 쪽은 몸에 가려지므로 선을 열어 둠.
        두께는 카메라에서 본 방향으로 재서, 앞으로 뻗은 팔이나 허벅지도 납작해지지 않는다.
        cut = 외곽선의 양쪽 시작에서 덜 그릴 만큼(마디 하나 = 10). 몸통에 가려질 선이 어깨로 삐져나오지 않게"""
        V=[q(*p) for p in A]; uv=[(math.atan2(x,y+EYE),(z-1.5)/rho(x,y)) for x,y,z in V]; L,Rr=[],[]
        for i,(x,y,z) in enumerate(V):
            a,c=uv[max(i-1,0)],uv[min(i+1,len(V)-1)]; du,dv=c[0]-a[0],c[1]-a[1]; d=math.hypot(du,dv) or 1; du/=d; dv/=d; t=uv[i][0]
            at=lambda ou,ov:(x+ou*W[i]*math.cos(t),y-ou*W[i]*math.sin(t),z+ov*W[i])
            L.append(at(-dv,du)); Rr.append(at(dv,-du))
            if i==len(V)-1: tip=[at(-dv*.72+du*.7,du*.72+dv*.7),at(du,dv),at(dv*.72+du*.7,-du*.72+dv*.7)]
        O=b.spline3(L+tip+Rr[::-1]); b.fill(O,col); b.stroke(O[cut[0]:len(O)-cut[1]],lw,wob=.4,smooth=False)
    PANTS=dict(long='#6b6259',short='#4a5260',messy='#46525c',bob='#5a5a66',pony='#505b70',bun='#4a5260')
    def student_shins(X,Y,hair,lw):
        """의자 앞으로 내려온 정강이와 신발. 의자보다 먼저 그려서 의자가 앞을 가리게 함
        (2026-12-27 사용자 "다리가 의자를 뚫고 내려가")"""
        q=lambda x,y,z:P(X+x,Y-.47+y,z)
        for s in (-1,1):
            x=s*.112; H=[(-.044,.0),(-.047,.035),(-.036,.085),(0,.1),(.036,.085),(.047,.035),(.044,.0)]
            b.fill([q(x+a,.36,z) for a,z in H],'#3a3c42',0,True); b.stroke([q(x+a,.36,z) for a,z in H],lw*.8); b.stroke([q(x-.042,.355,.012),q(x+.042,.355,.012)],lw*.9,'#d9d6cd',wob=.2)
            limb(q,[(s*.105,.37,.52),(s*.108,.385,.3),(s*.112,.37,.105)],[.066,.058,.052],PANTS[hair],lw*.8)
    def student(X,Y,pose,hair,top,hc,lw):
        """뒤에서 본 학생 (다리는 student_shins가 먼저 그림). 좌표는 미터, 의자 가운데가 x=0
        2026-12-27 사용자 "너무 근육질" → "너무 말랐어 ... 관절이 꺾여있나 ... 디테일들 세세하게": 보통 체격, 둥글게 처진 어깨, 팔꿈치를 책상에 가볍게 얹고 두 손을 종이 위에."""
        q3=lambda x,y,z:P(X+x,Y-.47+y,z); q=lambda x,z:q3(x,0,z); S=lambda A,w=1,c=INK:b.stroke([q(*p) for p in A],lw*w,c)
        def C(A,col,w=.9): b.fill([q(*p) for p in A],col,0,True); b.stroke([q(*p) for p in A+A[:2]],lw*w,wob=.5)
        mix=lambda c,k:'#%02x%02x%02x'%tuple(min(255,int(int(c[i:i+2],16)*k+(255*(k-1) if k>1 else 0)*.35)) for i in (1,3,5)); shade=mix(top,.84); fold=mix(top,.68)
        low={'write':-.025,'sleep':-.16}.get(pose,0); hx=.012 if pose=='write' else 0; hz=1.155+low; sh=.968+low*.4; K=1.17
        # 허벅지: 의자 위에 얹혀 앞으로
        for s in (-1,1): limb(q3,[(s*.085,-.03,.515),(s*.095,.16,.52),(s*.105,.35,.515)],[.085,.076,.064],PANTS[hair],lw*.8)
        # 팔: 아래팔과 손 → 위팔. 오른손은 연필을 쥐고 왼손은 종이를 누름
        for s in (-1,1):
            limb(q3,[(s*.212,.13,.80),(s*.21,.25,.788),(s*.196,.35,.782)],[.047,.042,.034],top,lw*.85)
            hand=(.172,.43,.772) if s>0 else (-.18,.42,.77)
            hx_,hy,hz_=hand; H=[(hx_+a,hy,hz_+c) for a,c in ((s*.03,-.022),(s*.034,.012),(s*.012,.032),(-s*.022,.026),(-s*.036,.0),(-s*.02,-.022))]
            if s>0: b.stroke([q3(.15,.45,.75),q3(.165,.44,.79),q3(.21,.42,.875)],lw*1.5,INK,wob=.2); b.stroke([q3(.155,.447,.765),q3(.165,.44,.79),q3(.208,.421,.87)],lw*.75,GOLD,wob=.2)
            b.fill([q3(*p) for p in H],SKIN,0,True); b.stroke([q3(*p) for p in H+H[:2]],lw*.7)
            for k in (0,1): b.stroke([q3(hx_-s*(.028-k*.02),hy-.002,hz_+.02+k*.002),q3(hx_-s*(.024-k*.02),hy-.002,hz_+.002)],lw*.35)
            limb(q3,[(s*.168,.0,sh-.066),(s*.196,.03,.87),(s*.213,.1,.795)],[.053,.053,.05],top,lw*.85,cut=(0,13) if s>0 else (13,0))
            for A in ([(.236,.835),(.212,.822),(.195,.826)],[(.24,.808),(.218,.80)]): b.stroke([q3(s*x,.06,z) for x,z in A],lw*.42,fold)
        # 몸통
        half=[(.048,sh+.03),(.105,sh+.008),(.165,sh-.01),(.203,sh-.026),(.228,sh-.052),(.2,sh-.1),(.18,.85),(.174,.7),(.174,.56),(.17,.45)]
        b.fill(b.spline3([q(-x,z) for x,z in half[::-1]]+[q(*p) for p in half]),top)
        for s in (-1,1):
            S([(s*x,z) for x,z in half[:4]]+[(s*.221,sh-.043)],.9); S([(s*.176,.845),(s*.17,.76),(s*.17,.6),(s*.168,.46)],.8); S([(s*.176,sh-.045),(s*.17,sh-.09),(s*.176,.85)],.45,fold)
            S([(s*.16,.80),(s*.125,.785),(s*.1,.79)],.42,fold); S([(s*.163,.6),(s*.12,.575),(s*.07,.585)],.42,fold)
        S([(-.165,.5),(0,.487),(.165,.5)],.45,fold)
        # 목
        N=[(-.047+hx*.4,sh+.034),(-.043+hx,sh+.075),(-.044+hx,hz-.06),(.044+hx,hz-.06),(.043+hx,sh+.075),(.047+hx*.4,sh+.034),(0,sh+.01)]
        b.fill([q(*p) for p in N],SKIN); S(N[:3],.7); S(N[3:6],.7)
        if hair in ('short','messy'):    # 후드티
            C([(-.062,sh+.036),(-.1,sh+.0),(-.09,sh-.055),(-.045,sh-.098),(0,sh-.108),(.045,sh-.098),(.09,sh-.055),(.1,sh+.0),(.062,sh+.036),(.03,sh+.016),(0,sh+.01),(-.03,sh+.016)],shade,.75)
            S([(-.066,sh-.018),(-.04,sh-.06),(0,sh-.074),(.04,sh-.06),(.066,sh-.018)],.45,fold); S([(0,sh-.078),(.003,sh-.1)],.4,fold)
        else:                            # 둥근 깃
            C([(-.056,sh+.036),(-.03,sh+.014),(0,sh+.006),(.03,sh+.014),(.056,sh+.036),(.064,sh+.018),(.034,sh-.008),(0,sh-.016),(-.034,sh-.008),(-.064,sh+.018)],shade,.55)
        # 머리
        h=lambda A:[(hx+x*K,hz+z*K) for x,z in A]; hi=mix(hc,1.3); dk=mix(hc,.72)
        def ears():
            for s in (-1,1): C(h([(s*.074,.022),(s*.095,.026),(s*.102,.004),(s*.094,-.03),(s*.076,-.036)]),SKIN,.65); S(h([(s*.092,.012),(s*.086,-.012)]),.35)
        def strands(*L,w=.42,c=None): [S(h(A),w,c or hi) for A in L]
        if hair=='short':
            ears(); C(h([(-.083,.0),(-.082,.055),(-.056,.1),(-.012,.124),(.03,.12),(.066,.09),(.084,.045),(.083,-.005),(.074,-.045),(.052,-.082),(.026,-.09),(0,-.086),(-.026,-.09),(-.052,-.082),(-.074,-.045)]),hc)
            strands([(.012,.07),(-.02,.085),(-.052,.066),(-.064,.03)],[(.014,.064),(-.012,.05),(-.036,.015),(-.042,-.03)],[(.018,.062),(.012,.03),(.0,-.01),(-.004,-.05)],[(.022,.066),(.042,.045),(.046,.0),(.04,-.045)],[(.022,.072),(.05,.076),(.066,.04)])
            strands([(-.05,-.055),(-.046,-.078)],[(-.022,-.06),(-.02,-.082)],[(.012,-.06),(.012,-.08)],[(.046,-.055),(.042,-.078)],c=dk); S(h([(.004,.118),(.012,.138),(.03,.144)]),.8,hc)
        if hair=='messy':
            ears(); T=[(-.072,-.045),(-.092,-.028),(-.084,.008),(-.1,.034),(-.084,.058),(-.084,.092),(-.054,.1),(-.042,.13),(-.01,.12),(.018,.142),(.038,.114),(.072,.114),(.076,.078),(.1,.064),(.087,.032),(.098,.004),(.082,-.018),(.078,-.05),(.058,-.072),(.042,-.096),(.018,-.086),(-.004,-.1),(-.026,-.086),(-.046,-.094),(-.058,-.07)]
            C(h(T),hc); strands([(.01,.075),(-.03,.09),(-.062,.07)],[(.006,.066),(-.03,.04),(-.056,.0)],[(.012,.062),(-.004,.02),(-.022,-.03),(-.02,-.07)],[(.018,.064),(.032,.02),(.03,-.04),(.036,-.075)],[(.022,.07),(.055,.05),(.066,.01)],[(.018,.08),(.04,.098),(.064,.092)])
        if hair=='bob':
            C(h([(-.088,.03),(-.1,-.03),(-.106,-.09),(-.096,-.125),(-.06,-.118),(-.03,-.128),(0,-.12),(.03,-.128),(.062,-.118),(.096,-.125),(.106,-.09),(.1,-.03),(.088,.03),(.071,.084),(.032,.119),(-.032,.119),(-.071,.084)]),hc)
            strands([(-.012,.106),(-.046,.084),(-.07,.03),(-.08,-.06),(-.076,-.105)],[(-.004,.1),(-.028,.06),(-.042,-.02),(-.04,-.1)],[(.002,.098),(.006,.03),(.0,-.05),(.004,-.1)],[(.008,.1),(.036,.06),(.05,-.02),(.044,-.1)],[(.016,.106),(.054,.084),(.076,.03),(.084,-.06),(.08,-.105)])
        if hair=='long':
            C(h([(-.086,.035),(-.096,-.03),(-.108,-.1),(-.112,-.18),(-.104,-.25),(-.088,-.292),(-.07,-.272),(-.048,-.312),(-.024,-.286),(.0,-.32),(.024,-.288),(.05,-.312),(.072,-.274),(.09,-.29),(.106,-.24),(.11,-.17),(.106,-.09),(.096,-.02),(.086,.035),(.071,.086),(.032,.119),(-.032,.119),(-.071,.086)]),hc)
            strands([(-.012,.106),(-.05,.08),(-.076,.02),(-.088,-.09),(-.09,-.2),(-.08,-.26)],[(-.004,.1),(-.032,.05),(-.046,-.05),(-.058,-.16),(-.05,-.27)],[(.002,.098),(-.004,.03),(-.012,-.08),(-.006,-.19),(-.014,-.27)],[(.008,.1),(.03,.05),(.036,-.05),(.03,-.16),(.036,-.27)],[(.016,.106),(.052,.08),(.076,.02),(.084,-.09),(.08,-.2),(.082,-.255)])
            strands([(-.075,-.13),(-.076,-.22)],[(.012,-.13),(.016,-.24)],[(.06,-.12),(.058,-.23)],c=dk)
        if hair=='pony':
            ears(); C(h([(-.084,.0),(-.082,.055),(-.056,.1),(-.012,.124),(.03,.12),(.066,.09),(.084,.045),(.083,-.005),(.07,-.05),(.046,-.085),(0,-.094),(-.046,-.085),(-.07,-.05)]),hc)
            strands([(-.07,.01),(-.04,.03),(-.012,.035)],[(-.058,-.045),(-.034,-.005),(-.01,.026)],[(-.02,-.08),(-.012,-.03),(-.002,.02)],[(.03,-.078),(.018,-.03),(.008,.02)],[(.062,-.04),(.036,.0),(.014,.026)],[(.072,.02),(.04,.034),(.014,.035)],[(-.045,.085),(-.022,.06),(-.004,.044)],[(.05,.085),(.026,.06),(.008,.044)],[(.002,.112),(.002,.07),(.002,.046)])
            C(h([(-.016,.036),(-.036,.0),(-.044,-.06),(-.036,-.13),(-.03,-.2),(-.012,-.262),(.006,-.236),(.024,-.262),(.034,-.19),(.044,-.12),(.046,-.05),(.036,.0),(.018,.036)]),hc,.8)
            strands([(-.01,.02),(-.024,-.05),(-.016,-.14),(-.012,-.22)],[(.002,.02),(.004,-.06),(.01,-.15),(.006,-.21)],[(.014,.02),(.028,-.05),(.028,-.13),(.022,-.21)])
            C(h([(-.024,.044),(.0,.052),(.026,.044),(.025,.022),(.0,.016),(-.024,.022)]),RED,.6)
    def s_front(X,Y,hair,top,hc,glass,mood,lw):
        """앞에서 본 학생 (뒤를 돌아봤을 때). 화면 오른쪽 = -X"""
        q=lambda x,z:(X-x,Y-.47,z); S=lambda A,w=1,c=INK:b.stroke([q(*p) for p in A],lw*w,c); F=lambda A,c:b.fill([q(*p) for p in A],c,0,True)
        nap=mood=='nap'; hz=1.15-(.03 if mood=='write' else .05 if nap else 0); ca,sa=(math.cos(.42),math.sin(.42)) if nap else (1,0); h=lambda A:[(x*ca+(z+.1)*sa,hz-.1+(z+.1)*ca-x*sa) for x,z in A]
        if hair=='long': F(h([(-.09,.05),(-.115,-.1),(-.12,-.27),(0,-.2),(.12,-.27),(.115,-.1),(.09,.05),(0,.12)]),hc)
        if hair=='bob': F(h([(-.09,.05),(-.108,-.06),(-.095,-.125),(0,-.1),(.095,-.125),(.108,-.06),(.09,.05),(0,.12)]),hc)
        B=[(-.17,.5),(-.18,.75),(-.2,.92),(-.13,.985),(0,1.0),(.13,.985),(.2,.92),(.18,.75),(.17,.5)]; b.fill([q(*p) for p in B],top,0,True); S(B[:4]); S(B[5:])
        F([(-.045,1.0),(-.04,1.08),(.04,1.08),(.045,1.0),(0,.955)],PAPER); S([(-.06,1.0),(0,.95),(.06,1.0)],1.1); S([(-.04,1.07),(-.045,1.0)],.6); S([(.04,1.07),(.045,1.0)],.6); S([(0,.93),(.004,.75)],.45)
        if hair in('short','messy','crop'):
            for s in(-1,1): F(h([(s*.078,.02),(s*.1,.018),(s*.096,-.03),(s*.074,-.035)]),PAPER); S(h([(s*.078,.02),(s*.102,.014),(s*.095,-.032),(s*.074,-.034)]),.6)
        face=[(-.08,.04),(-.078,-.02),(-.06,-.075),(0,-.108),(.06,-.075),(.078,-.02),(.08,.04),(0,.1)]; F(h(face),PAPER); S(h(face[:7]),.85)
        cap=[(-.088,.0),(-.09,.06),(-.05,.12),(.02,.13),(.07,.105),(.092,.05),(.086,-.005),(.07,.045),(.03,.035),(-.01,.05),(-.05,.035),(-.07,.045)]; F(h(cap),hc); S(h(cap[:7]),.8,hc if hair!='crop' else INK)
        if hair=='messy':
            for k in range(11): a=R.uniform(.1,3.0); S(h([(.06*math.cos(a),.05+.05*math.sin(a)),(.1*math.cos(a+.2),.045+.095*math.sin(a+.2)),(.115*math.cos(a+.45),.05+.1*math.sin(a+.45))]),1.1,hc)
        if hair in('long','bob'): S(h([(0,.12),(-.06,.06),(-.086,-.06)]),1.3,hc); S(h([(0,.12),(.06,.06),(.086,-.06)]),1.3,hc); S(h([(.01,.12),(.03,.05)]),.4,'#7a6a5c')
        for s in(-1,1):
            e=s*.034; S(h([(e-.017,.026),(e+.016,.027+.004*s)]),.65)
            if mood in('write','nap'): S(h([(e-.014,.0),(e,-.006),(e+.014,.0)]),.65)
            elif mood=='sleepy': S(h([(e-.016,.002),(e+.016,.0)]),.75)
            else: S(h([(e-.013,.007),(e+.014,.007)]),.5); S(h([(e+.002,.004),(e+.002,-.003)]),1.15)
            if glass: g=[(e-.026,.016),(e+.026,.016),(e+.023,-.018),(e-.023,-.018)]; b.poly([q(*p) for p in h(g)],lw*.5,None,0,1)
        if glass: S(h([(-.009,.004),(.009,.004)]),.45)
        S(h([(.004,.0),(-.01,-.034),(.004,-.037)]),.5)
        if nap: M=[(-.018,-.062),(.004,-.054),(.026,-.062),(.018,-.084),(.002,-.09),(-.012,-.082)]; F(h(M),RED); S(h(M+M[:2]),.6)
        else: S(h([(-.02,-.064),(.004,-.067),(.022,-.063)]),.65)
        if nap: S([(-.12,.96),(0,.8),(.12,.96)],.9); S([(-.17,.78),(-.13,.95)],.6); S([(.17,.78),(.13,.95)],.6)   # 니트 조끼 목선
    def s_side(X,Y,hair,top,hc,lw,draw_chair=True):
        """옆에서 본 학생 (앞쪽 = +Y)"""
        q=lambda t,z:(X,Y-.47+t,z); S=lambda A,w=1,c=INK:b.stroke([q(*p) for p in A],lw*w,c); F=lambda A,c:b.fill([q(*p) for p in A],c,0,True); hz=1.14; h=lambda A:[(t+.035,hz+z) for t,z in A]
        if draw_chair: S([(-.2,.5),(-.235,.7),(-.24,.875)],3.2,DARK)
        B=[(-.15,.45),(-.17,.75),(-.14,.93),(-.05,1.0),(.05,.985),(.11,.9),(.1,.7),(.1,.45)]; F(B,top); S(B[:4]); S(B[4:])
        F([(-.04,.98),(-.02,1.08),(.06,1.06),(.055,.98)],SKIN); S([(-.045,1.0),(-.02,1.06)],.7); S([(.055,.985),(.06,1.05)],.7); S([(-.06,1.0),(0,.975),(.065,.99)],1.1)
        fc=[(.0,.1),(.06,.075),(.074,.03),(.072,.012),(.1,-.022),(.078,-.032),(.08,-.05),(.07,-.06),(.066,-.09),(.035,-.1),(-.02,-.06),(-.06,0)]; b.fill([q(*p) for p in h(fc)],SKIN); S(h(fc[1:10]),.8); S(h([(.035,-.1),(-.01,-.075)]),.7)
        S(h([(.044,.012),(.06,.012)]),.6); S(h([(.052,.01),(.052,.002)]),1); S(h([(.038,.034),(.066,.036)]),.6); S(h([(.052,-.053),(.074,-.052)]),.6)
        H=[(.066,.05),(.07,.09),(.02,.128),(-.05,.12),(-.095,.06),(-.098,-.01),(-.07,-.07),(-.035,-.05),(-.015,.0),(.02,.03)]; F(h(H),hc); S(h(H[:7]),.9,hc)
        if hair=='pony': S(h([(-.08,.05),(-.15,.0),(-.16,-.14),(-.13,-.24)]),4,hc); S(h([(-.085,.06),(-.1,.025)]),1.4,RED)
        if hair=='long': F(h([(-.095,.04),(-.12,-.12),(-.12,-.3),(-.03,-.3),(-.02,-.1),(-.01,.02)]),hc); [S(h([(x*.7,.06),(x,-.1),(x*1.05,-.28)]),.5,'#7a6a5c') for x in (-.09,-.06)]
        if hair=='cut':
            F(h([(-.095,.05),(-.112,-.06),(-.108,-.19),(-.05,-.205),(.012,-.18),(.02,-.06),(.03,.04)]),hc); F(h([(.0,.1),(.07,.09),(.084,.04),(.072,.018),(.045,.022),(.02,.0)]),hc); [S(h(A),.5,'#6a625a') for A in ([(-.05,.08),(-.075,-.05),(-.07,-.17)],[(-.01,.07),(-.02,-.05),(-.015,-.16)])]
            S([(.06,.975),(.085,.9),(.075,.83)],1.7,'#34507a'); S([(.06,.975),(.11,.91)],1.5,'#34507a')
        else: F(h([(-.012,.012),(.012,.016),(.012,-.02),(-.004,-.026)]),SKIN); S(h([(-.01,-.02),(-.014,.008),(.008,.016),(.012,-.008),(.0,-.026)]),.6)
    def side_arm(X,Y,hair,top,lw):
        """옆에서 본 학생의 팔과 연필 쥔 손. 손이 책상 밑으로 들어가 보이지 않게 책상 상판 다음에 그림"""
        q=lambda t,z:(X,Y-.47+t,z); q3=lambda t,_,z:q(t,z); S=lambda A,w=1,c=INK:b.stroke([q(*p) for p in A],lw*w,c); F=lambda A,c:b.fill([q(*p) for p in A],c,0,True)
        if hair=='cut': limb(q3,[(.045,0,.83),(.1,0,.79),(.31,0,.785)],[.032,.031,.024],SKIN,lw*.8); limb(q3,[(.02,0,.91),(.03,0,.87),(.05,0,.82)],[.05,.05,.047],top,lw*.8)   # 반팔: 소매 아래는 맨팔
        else: limb(q3,[(.03,0,.91),(.045,0,.845),(.1,0,.79),(.31,0,.785)],[.05,.047,.043,.032],top,lw*.8); S([(.03,.80),(.055,.83)],.45); S([(.285,.808),(.29,.75)],.5)
        F([(.3,.8),(.36,.805),(.385,.77),(.36,.75),(.3,.752)],SKIN); S([(.3,.8),(.36,.806),(.388,.77),(.36,.748),(.3,.75)],.75); S([(.33,.745),(.41,.88)],.9)
    def tube(A,w,c=SILVER):
        """은색 철제 다리: 먹선 위에 은색을 덧칠"""
        st=R.getstate(); b.stroke(A,w*2.1,INK,wob=.7); R.setstate(st); b.stroke(A,w,c,wob=.7)
    def wheel(p,lw):
        # 짧은 짙은 고무발만 그린다 (실제 사진에는 바퀴가 없음).
        p=b.proj([p])[0]; b.stroke([(p[0]-lw*.28,p[1]),(p[0]+lw*.28,p[1])],lw*.65,'#4b545a',wob=.18)
    def desk(X,Y,who,mode='back',adult=False,front_right_photo=False,cat=False,bunny=False,nap_photo=False,front_layer=None,burger_photo=False,monkey_photo=False,patrick_photo=False,sponge_photo=False,bart_photo=False,chiikawa_photo=False,heart_photo=False,block_kind=None,side_person=None,tw=.42):
        d=max(1.6,rho(X,Y)); lw=min(11.5,1600/d/44+.8); q=lambda x,y,z:P(X+x,Y+y,z); td=.27
        if mode=='back':
            for s in (-1,1):                                  # 책상 다리와 바퀴
                for yy in (.2,-.2): tube([q(s*.3,yy*.3,.7),q(s*.33,yy*1.15,.05)],lw*.85); wheel(q(s*.33,yy*1.15,.03),lw)
            b.fill([q(-tw,-td,.735),q(tw,-td,.735),q(tw,-td,.7),q(-tw,-td,.7)],EDGE) if mode=='back' else b.fill([q(-tw,td,.735),q(tw,td,.735),q(tw,td,.69),q(-tw,td,.69)],EDGE)
            A=[q(-tw,-td,.735),q(tw,-td,.735),q(tw,td,.735),q(-tw,td,.735)]; b.poly(A,0,TOP,lw*.3); b.poly(A,lw,None,0,5); e=-td if mode=='back' else td; b.line(q(-tw,e,.69),q(tw,e,.69),lw*.75,3)
            if who and (mode!='back' or who[0] in ('write','chin','sit')): 
                b.poly([q(-.17,-.15,.74),q(.12,-.17,.74),q(.15,.13,.74),q(-.12,.15,.74)],lw*.4,'#fdfcf7',0,2)
                for k in range(4): b.stroke([q(-.12+k*.008,.1-k*.055,.742),q(.02,.095-k*.055,.742),q((.11,.09,.1,.04)[k],.09-k*.055,.742)],lw*.3,GREY)
            if bunny:
                st=R.getstate()
                b.poly([q(-.25,-.09,.75),q(-.01,-.12,.75),q(-.01,.12,.75),q(-.25,.10,.75)],lw*.58,'#f7f6f1',0,3)
                b.poly([q(-.01,-.12,.75),q(.23,-.09,.75),q(.23,.10,.75),q(-.01,.12,.75)],lw*.58,'#f7f6f1',0,3)
                for k in range(3):
                    yy=-.055+k*.055
                    b.stroke([q(-.2,yy,.753),q(-.05,yy,.753)],lw*.35,GREY)
                    b.stroke([q(.03,yy,.753),q(.18,yy,.753)],lw*.35,GREY)
                R.setstate(st)
            # 2026-12-27 사용자: 하트 학생을 스폰지밥 쪽으로 살짝 당긴다. 해당 의자만 21cm 이동.
            if heart_photo: q=lambda x,y,z:P(X+.21+x,Y+y,z)
            drawn=who and not (who[1]=='hero' or who[0]=='hand' or front_right_photo or bunny or cat or nap_photo)   # 손그림 학생인지 (사진이나 캐릭터가 앉으면 아님)
            if drawn: student_shins(X,Y,who[1],lw*.78)       # 정강이는 의자보다 멀리 있으니 먼저
            for s in (-1,1):                                  # 의자 다리
                tube([q(s*.2,-.5,.42),q(s*.23,-.28,.05)],lw*.75); tube([q(s*.2,-.5,.42),q(s*.24,-.74,.04)],lw*.85); wheel(q(s*.23,-.28,.03),lw*.9); wheel(q(s*.24,-.74,.03),lw)
            b.poly([q(-.22,-.66,.45),q(.22,-.66,.45),q(.2,-.26,.46),q(-.2,-.26,.46)],lw,DARK,0,2)
            if who:
                if drawn: student(X,Y,*who,lw*.78)
                if front_right_photo: paint_seated_legs(b,X,Y,"front_right")
                if bunny: paint_seated_legs(b,X,Y,"bunny")
                if front_right_photo: paint_front_right_photo(b,X,Y)  # 의자 등받이보다 먼저 그려 앉은 모습으로 보이게 함
                if bunny: paint_bunny_photo(b,X,Y)  # 칠판 바라보는 우사기의 뒷모습
                if cat: paint_cat_photo(b,X,Y)  # 요청대로 고양이 앞모습을 같은 책상에 배치
                if nap_photo:
                    paint_child_photo(b,X,Y)
                    for k,(c,d_) in enumerate(((BLUE,.0),(RED,.02),(GOLD,-.015),(WHITE,.01),('#46614f',-.01))):
                        z=.74+k*.042; b.poly([q(.2+d_,.02,z+.042),q(.36+d_,.02,z+.042),q(.36+d_,.02,z),q(.2+d_,.02,z)],lw*.6,c,0,2)
                    g=.034*f/rho(X,Y+.1); b.blob(q(.1,.1,.778),g,lw*.7,RED); b.stroke([q(.1,.1,.81),q(.092,.1,.835)],lw*.6)
            if sponge_photo: paint_sponge_photo(b,X,Y)
            if block_kind: paint_block_student(b,X,Y,block_kind)
            if heart_photo: paint_heart_student(b,X,Y)
            b.poly([q(-.21,-.67,.47),q(.21,-.67,.47),q(.2,-.67,.4),q(-.2,-.67,.4)],lw*.8,DARK,0,2)
            if not who and not sponge_photo:
                for s in (-1,1): b.stroke([q(s*.27,-.3,.66),q(s*.275,-.62,.66),q(s*.25,-.67,.5)],lw*2.1,DARK)
            # 실제 사진처럼 모서리가 둥근 짙은 청록색 플라스틱 등받이
            B=[(-.2,.5),(-.232,.66),(-.225,.83),(-.19,.865),(0,.875),(.19,.865),(.225,.83),(.232,.66),(.2,.5),(0,.49)]; pt=[q(x,-.71,z) for x,z in B]
            b.fill(b.spline3(pt+pt[:1]),MESH); b.clip3(b.spline3(pt+pt[:1]))
            b.stroke([q(-.19,-.713,.81),q(0,-.713,.825),q(.19,-.713,.81)],lw*.63,'#547381',wob=.25)
            b.c.restore(); b.stroke(pt+pt[:2],lw*2.3,DARK,wob=.8)
            b.stroke([q(-.17,-.715,.845),q(.12,-.715,.852)],lw*.4,'#52727f')
            if who and who[1]=='hero':                    # 기존 망토의 난수만 유지하고 출력은 숨김
                hide_original(b)
                w=lambda A:[q(x,-.78,z) for x,z in A]; C=[(-.12,1.0),(0,.975),(.12,1.0),(.2,.86),(.27,.64),(.31,.42),(.2,.385),(.1,.42),(0,.38),(-.1,.415),(-.2,.38),(-.3,.42),(-.265,.64),(-.2,.86)]
                b.fill(w(C),RED,0,True); b.stroke(w(C+C[:2]),lw); [b.stroke(w(A),lw*.55) for A in ([(-.16,.82),(-.2,.5)],[(.16,.82),(.21,.52)])]
                for A in ([(-.12,.845),(-.07,.875),(.04,.862),(.125,.88)],[(-.05,.865),(-.055,.77),(-.08,.69)],[(.05,.865),(.045,.74),(.06,.695),(.095,.70)]): b.stroke(w(A),lw*1.8,WHITE)
                b.c.restore()
                paint_student_photo(b,X,Y)  # 망토가 있던 위치에 사진을 배치
            # 이전 앞자리의 학생 붓질은 숨긴 상태로 유지하고 사진만 빼서 빈자리로 만든다.
        elif mode=='front':                               # 뒤돌아봤을 때: 의자 → 학생 → 책상 → 팔 순서
            # 2026-12-27 사용자: 뒷자리 책상과 의자가 겹치지 않도록 한 줄의 의자를 전부 그린 뒤 상판을 그린다.
            # 상판 사이에 6cm 간격을 둬 거친 먹선이 서로 겹치지 않게 한다.
            if front_layer: tw=.40
            if front_layer=='table': hide_original(b)
            for s in (-1,1):                                  # 의자 다리
                tube([q(s*.2,-.5,.42),q(s*.23,-.28,.05)],lw*.75); tube([q(s*.2,-.5,.42),q(s*.24,-.74,.04)],lw*.85); wheel(q(s*.23,-.28,.03),lw*.9); wheel(q(s*.24,-.74,.03),lw)
            b.poly([q(-.22,-.66,.45),q(.22,-.66,.45),q(.2,-.26,.46),q(-.2,-.26,.46)],lw,DARK,0,2)
            if who:
                if cat: hide_original(b)
                for s in (-1,1): b.stroke([q(s*.09,-.3,.44),q(s*.1,-.2,.25),q(s*.11,-.22,.04)],lw*6,'#3f4650'); b.stroke([q(s*.09,-.25,.02),q(s*.15,-.17,.02)],lw*3.6,INK)
                if mode=='back': student(X,Y,*who,lw*.92)
                if cat: b.c.restore()  # 고양이 자리에 원래 학생의 다리는 보이지 않도록
            b.poly([q(-.21,-.67,.47),q(.21,-.67,.47),q(.2,-.67,.4),q(-.2,-.67,.4)],lw*.8,DARK,0,2)
            if not who:
                for s in (-1,1): b.stroke([q(s*.27,-.3,.66),q(s*.275,-.62,.66),q(s*.25,-.67,.5)],lw*2.1,DARK)
            # 실제 사진처럼 모서리가 둥근 짙은 청록색 플라스틱 등받이
            B=[(-.2,.5),(-.232,.66),(-.225,.83),(-.19,.865),(0,.875),(.19,.865),(.225,.83),(.232,.66),(.2,.5),(0,.49)]; pt=[q(x,-.71,z) for x,z in B]
            b.fill(b.spline3(pt+pt[:1]),MESH); b.clip3(b.spline3(pt+pt[:1]))
            b.stroke([q(-.19,-.713,.81),q(0,-.713,.825),q(.19,-.713,.81)],lw*.63,'#547381',wob=.25)
            b.c.restore(); b.stroke(pt+pt[:2],lw*2.3,DARK,wob=.8)
            b.stroke([q(-.17,-.715,.845),q(.12,-.715,.852)],lw*.4,'#52727f')
            if front_layer=='table': b.c.restore()
            if front_layer=='chair': hide_original(b)
            if not who and nap_photo: paint_seated_legs(b,X,Y,'nap')
            if not who and burger_photo: paint_seated_legs(b,X,Y,'burger')
            if not who and patrick_photo: paint_patrick_legs(b,X,Y)
            if not who and monkey_photo:
                paint_monkey_standing_legs(b,X,Y)
                paint_monkey_photo(b,X,Y)
            if adult: paint_adult_photo(b,X,Y)  # 뒷자리 사진은 책상보다 먼저 그려 자연스럽게 가려지도록 한다.
            if side_person:
                # 중앙 줄은 시선 옆에서 보이는 독서/필기하는 학생으로 채운다.
                paint_seated_legs(b,X,Y,'front_right')
                s_side(X,Y,*side_person,lw*.8,draw_chair=False)
            if who:
                if who[4]=='nap' or cat: hide_original(b)  # 사진으로 교체할 학생만 그림 숨김
                s_front(X,Y,*who,lw*.8)
                if who[4]=='nap' or cat: b.c.restore()
            for s in (-1,1):                                  # 책상 다리와 바퀴
                for yy in (.2,-.2): tube([q(s*.3,yy*.3,.7),q(s*.33,yy*1.15,.05)],lw*.85); wheel(q(s*.33,yy*1.15,.03),lw)
            b.fill([q(-tw,-td,.735),q(tw,-td,.735),q(tw,-td,.7),q(-tw,-td,.7)],EDGE) if mode=='back' else b.fill([q(-tw,td,.735),q(tw,td,.735),q(tw,td,.69),q(-tw,td,.69)],EDGE)
            A=[q(-tw,-td,.735),q(tw,-td,.735),q(tw,td,.735),q(-tw,td,.735)]; b.poly(A,0,TOP,lw*.3); b.poly(A,lw,None,0,5); e=-td if mode=='back' else td; b.line(q(-tw,e,.69),q(tw,e,.69),lw*.75,3)
            if side_person or who and (mode!='back' or who[0] in ('write','chin','sit')): b.poly([q(-.16,-.1,.74),q(.08,-.12,.74),q(.11,.1,.74),q(-.1,.12,.74)],lw*.6,'#f7f6f1',0,3); b.line(q(.17,-.1,.74),q(.22,.08,.74),lw*.6,0)
            if side_person: side_arm(X,Y,side_person[0],side_person[1],lw*.8)
            if who:
                if who[4]=='nap' or cat: hide_original(b)  # 기존 손/팔을 숨기되 난수는 그대로 유지
                for s in (-1,1):
                    nap=who[4]=='nap' and s==-1; A=[q(s*.2,-.42,.9),q(s*.25,-.34,.79),q(s*.07,-.12,.775)] if not nap else [q(-.2,-.42,.9),q(-.27,-.2,.785),q(-.16,-.3,.99)]; w_=.08*f/rho(X,Y-.35); st=R.getstate(); b.stroke(A,w_+lw*1.7,INK,.6); R.setstate(st); b.stroke(A,w_,who[1],.6); b.blob(q(s*.05,-.1,.775) if not nap else q(-.135,-.31,1.03),w_*(.5 if not nap else .62),lw*.7,PAPER)
                if who[4]=='nap' or cat: b.c.restore()
                if who[4]=='nap':
                    paint_child_photo(b,X,Y)  # 책상 위에 사진을 겹치고 책/사과는 그대로 그린다
                if cat: paint_cat_photo(b,X,Y)  # 고양이 앞모습과 앞발을 책상 위로
                if who[4]=='nap':                          # 쌓아 둔 책과 사과
                    for k,(c,d_) in enumerate(((BLUE,.0),(RED,.02),(GOLD,-.015),(WHITE,.01),('#46614f',-.01))): z=.74+k*.042; b.poly([q(.2+d_,.02,z+.042),q(.36+d_,.02,z+.042),q(.36+d_,.02,z),q(.2+d_,.02,z)],lw*.6,c,0,2)
                    g=.034*f/rho(X,Y+.1); b.blob(q(.1,.1,.778),g,lw*.7,RED); b.stroke([q(.1,.1,.81),q(.092,.1,.835)],lw*.6)
            # 2026-12-27 사용자 "고양이와 졸고 있는 학생도 뒷자리에 앉혀줘. 둘다 칠판을 바라보게."
            # 뒤에서 보이는(칠판을 향한) 사진만 빈 책상 위에 배치해 기존 책상 그림과 난수는 보존한다.
            if not who and cat:
                paint_cat_photo(b,X,Y)
            if not who and nap_photo:
                paint_child_photo(b,X,Y)
                st=R.getstate()
                # 이전 졸던 학생의 책과 사과도 옮긴다. 뒷벽을 보면 좌우가 반대로 보인다.
                for k,(c,d_) in enumerate(((BLUE,.0),(RED,.02),(GOLD,-.015),(WHITE,.01),('#46614f',-.01))):
                    z=.74+k*.042; b.poly([q(-.2+d_,.02,z+.042),q(-.36+d_,.02,z+.042),q(-.36+d_,.02,z),q(-.2+d_,.02,z)],lw*.6,c,0,2)
                g=.034*f/rho(X,Y+.1); b.blob(q(-.1,.1,.778),g,lw*.7,RED); b.stroke([q(-.1,.1,.81),q(-.092,.1,.835)],lw*.6)
                R.setstate(st)
                paint_nap_desk_figure(b,X,Y)  # 2026-12-27 사용자: 아이 책상 왼쪽 아래 모서리
            if not who and burger_photo: paint_burger_photo(b,X,Y)
            if not who and patrick_photo: paint_patrick_photo(b,X,Y)
            if not who and bart_photo: paint_bart_photo(b,X,Y)
            if not who and chiikawa_photo: paint_chiikawa_photo(b,X,Y)
            if front_layer=='chair': b.c.restore()
        else:                                             # 옆자리
            for s in (-1,1):                                  # 책상 다리와 바퀴
                for yy in (.2,-.2): tube([q(s*.3,yy*.3,.7),q(s*.33,yy*1.15,.05)],lw*.85); wheel(q(s*.33,yy*1.15,.03),lw)
            b.fill([q(-tw,-td,.735),q(tw,-td,.735),q(tw,-td,.7),q(-tw,-td,.7)],EDGE) if mode=='back' else b.fill([q(-tw,td,.735),q(tw,td,.735),q(tw,td,.69),q(-tw,td,.69)],EDGE)
            A=[q(-tw,-td,.735),q(tw,-td,.735),q(tw,td,.735),q(-tw,td,.735)]; b.poly(A,0,TOP,lw*.3); b.poly(A,lw,None,0,5); e=-td if mode=='back' else td; b.line(q(-tw,e,.69),q(tw,e,.69),lw*.75,3)
            if who and (mode!='back' or who[0] in ('write','chin','sit')): b.poly([q(-.16,-.1,.74),q(.08,-.12,.74),q(.11,.1,.74),q(-.1,.12,.74)],lw*.6,'#f7f6f1',0,3); b.line(q(.17,-.1,.74),q(.22,.08,.74),lw*.6,0)
            if who: s_side(X,Y,*who,lw*.8); side_arm(X,Y,who[0],who[1],lw*.8)

    def lecture(Y,S,mode='back',adult_x=None,front_right_x=None,cat_x=None,bunny_x=None,nap_x=None,sponge_x=None,heart_x=None,tw=.42):
        for X,who in S:
            if X==heart_x:
                # 의자 좌표가 바뀌어도 다른 책걸상의 붓질 난수는 그대로.
                same_random_after(lambda:desk(X,Y,who,mode,heart_photo=True),lambda:desk(X,Y,who,mode))
            elif mode=='back' and who and X not in (adult_x,front_right_x,cat_x,bunny_x,nap_x,sponge_x):
                same_random_after(lambda:desk(X,Y,who,mode,tw=tw),lambda:desk(X,Y,None,mode,tw=tw))
            else: desk(X,Y,who,mode,adult=(X==adult_x),front_right_photo=(X==front_right_x),cat=(X==cat_x),bunny=(X==bunny_x),nap_photo=(X==nap_x),sponge_photo=(X==sponge_x),tw=tw)
    # 2026-12-21 사용자 사진: 왼쪽 두 책상 붙임 | 중앙 통로 | 오른쪽 두 책상 붙임.
    # 2026-12-21 사용자 "두개씩 다섯줄로 만들어줘": (2+2열) × 5줄 = 20개.
    # 2026-12-21 사용자 "첫화면에선 2.5줄 뒤로 돌리면 2.5줄": 학교 버전처럼 카메라를 중앙 통로에 둔다.
    # 앞 두 줄은 의자 뒷모습, 뒤 두 줄은 의자 앞모습, 가운데 한 줄은 카메라 양옆에서 보인다.
    # 기존 학생과 책상 폭, 좌우 간격, 앞쪽 두 줄은 유지한다.
    paint_facing_photo(b,2.12,BACK+.60,1.99,.04,ADULT)  # 2026-12-27 사용자: 뒤 모서리로, 조금 크게
    RX=(-1.38,1.38,-.52,.52)   # 2026-12-27 처음 (±1.54, ±.68) → 사용자 "끝자리가 짤리는데 책상간의 간격 좀 줄이자"로 통로를 0.2m까지 좁힘
    # 앞 두 줄 (칠판 쪽을 볼 때 보이는 여덟 자리)
    # 2026-12-27 사용자 "앞쪽화면 학생들의 간격도 좁혀줘. 너무 멀다" → 좌우: 책상 폭 .84→.72m, 옆자리 .86→.74m.
    # 앞뒤: 첫째 줄을 0.9m 당겨 줄 사이 2.65→1.75m. 둘째 줄은 그대로 둬서 카메라 앞 빈 바닥이 늘지 않게 함.
    # 바깥 자리를 먼저 그려야 옆 책상 다리가 안쪽 의자 위로 올라오지 않음.
    # 2026-12-27 사용자 "앞쪽줄 중간통로 간격을 키워줄래? 너무 붙어있다" → 옆자리 .74m는 그대로, 가운데 통로만 .14→.50m.
    FX,F1,F2,FW=(-1.35,1.35,-.61,.61),-2.9,-4.65,.36
    lecture(F1,[(FX[0],('write','short','#71879a',BROWN)),(FX[2],('sleep','messy','#8a9b84',INK)),
                (FX[1],('write','bun',PINK,BROWN)),(FX[3],('write','bob','#c3ad92',INK))],front_right_x=FX[1],bunny_x=FX[2],tw=FW)
    lecture(F2,[(FX[0],('write','long','#80948b',BROWN)),(FX[2],None),
                (FX[1],('write','pony','#8297ac',BROWN)),(FX[3],('write','messy','#a28f87',INK))],sponge_x=FX[2],tw=FW)
    R.seed(1227)   # 앞줄을 고쳐도 아래 뒷줄·가운데 줄의 붓질은 바뀌지 않게 여기서 난수를 새로 시작
    # 2026-12-27 사용자 "고양이 지금보다 한칸 앞으로 ... 남자애는 그 왼쪽자리 ... 테이블과 의자 ... 반듯하게".
    # 카메라 뒤편에선 X의 부호가 반대로 보인다. 4번째 줄, 통로 오른쪽 고양이 / 통로 왼쪽 아이.
    def rear_lecture(Y, cat_x=None, nap_x=None, burger_x=None, monkey_x=None, patrick_x=None, bart_x=None, chiikawa_x=None, xs=(-1.79,1.79,-.93,.93),fill_empty=False):
        # 먼저 같은 줄의 의자 전부, 그다음 책상 전부. 옆자리 등받이가 상판을 덮지 않도록 한다.
        # 각 자리의 원래 난수 상태를 재사용해 두 번 그려도 같은 붓질이 나오게 한다.
        seats=[]
        for X in xs:
            flags=dict(cat=(X==cat_x),nap_photo=(X==nap_x),burger_photo=(X==burger_x),monkey_photo=(X==monkey_x),patrick_photo=(X==patrick_x),bart_photo=(X==bart_x),chiikawa_photo=(X==chiikawa_x))
            # 사진이나 기존 캐릭터가 없던 맨 뒷줄 한 칸은 필기 중인 학생.
            who=('short','#758b9d',BROWN,True,'write') if fill_empty and not any(flags.values()) else None
            seats.append((X,flags,R.getstate(),who))
            if who:
                same_random_after(lambda:desk(X,Y,who,'front',front_layer='chair',**flags),
                                  lambda:desk(X,Y,None,'front',front_layer='chair',**flags))
            else: desk(X,Y,None,'front',front_layer='chair',**flags)
        after=R.getstate()
        for X,flags,state,who in seats:
            R.setstate(state)
            desk(X,Y,who,'front',front_layer='table',**flags)
        R.setstate(after)
    # 2026-12-27 사용자 "뒷 자리들 보여줄 때 책상간의 간격을 좀 줄이는 솔루션" → "좌우 간격"으로 결정.
    # 뒤쪽 두 줄(4·5번째)만 책상을 0.25m씩 통로 쪽으로 모아(안쪽 ±.93→±.68, 바깥 ±1.79→±1.54) 통로를 좁힘.
    # 폰으로 뒤를 볼 때 고양이와 아이가 화면 양끝에 잘리지 않고 가운데로 모여 보이게. (같은 날 앞·가운데 줄도 같은 간격으로 바꿈, 위 SX)
    def _rear_new():
        # 2026-12-27 사용자: 맨 뒷줄 원숭이 오른쪽 빈자리에 공부 중인 심슨.
        rear_lecture(-12.85,burger_x=RX[3],monkey_x=-RX[3],bart_x=RX[0],xs=RX)                       # 12-27 앞벽 당김에 맞춰 0.8씩 (카메라 기준 그대로)
        # 2026-12-27 사용자: 고양이와 피규어는 바깥쪽 옆자리로, 새 뚱이는 기존 고양이 자리로.
        # 2026-12-27 사용자: 졸고 있는 아이 왼쪽에 고양이를 옮김(책상 위 피규어도 함께).
        # 2026-12-27 사용자: 뚱이 오른쪽 자리에 공부하는 캐릭터를 가까이 배치.
        rear_lecture(-10.2,cat_x=RX[1],nap_x=RX[3],patrick_x=-RX[3],chiikawa_x=RX[0],xs=RX)
    def _rear_old():
        rear_lecture(-13.65)
        rear_lecture(-11.0,cat_x=-.93,nap_x=.93)
    same_random_after(_rear_new,_rear_old)
    # 가운데 줄은 카메라 바로 좌우(통로 쪽)에 배치. 벽쪽 책상을 먼저 그려 깊이 순서 유지.
    # 2026-12-27 사용자: 가운데 좌우 네 자리도 모두 공부하는 학생으로 채운다.
    for x,person in zip(RX,[('long','#b2a18f',INK),('short','#80949e',BROWN),
                            ('pony','#869c84',BROWN),('cut','#b59794',INK)]):
        same_random_after(lambda:desk(x,-7.5,None,'front',side_person=person),
                          lambda:desk(x,-7.5,None,'front'))
    return bg,b

F,STRIP=1600,int(round(2*math.pi*1600))   # 눈에서 띠까지 거리(px), 띠 한 바퀴 길이(px). 위 함수의 f, CW와 같은 값
