# 2026-12-20 사용자 "학생 하나를 이 사진으로 대체" → 파이맨 대신 사진을 오려 붙임.
# 이 함수는 draw360.py와 globe.py 양쪽에서 똑같이 사용한다.
import io
from pathlib import Path
from PIL import Image
import cairocffi as cairo

# 투명 여백만 잘라내고 사진 자체는 수정하지 않는다.
def load_photo(filename):
    with Image.open(Path(__file__).with_name(filename)) as im:
        im = im.convert("RGBA")
        im = im.crop(im.getchannel("A").getbbox())
        data = io.BytesIO()
        im.save(data, format="PNG")
        data.seek(0)
        return cairo.ImageSurface.create_from_png(data)

PHOTO = load_photo("student_photo.png")
# 2026-12-21 사용자 "랜덤으로" → 졸고 있는 아이와 자막을 지운 아저씨 사진도 배치한다.
CHILD = load_photo("student_child.png")
ADULT = load_photo("student_adult.png")
FRONT_RIGHT = load_photo("student_front_right.png")
CAT = load_photo("student_cat.png")
BUNNY = load_photo("student_bunny.png")
# 2026-12-27 사용자: 졸고 있는 아이 뒤에는 햄버거 먹는 친구, 그 오른쪽 책상에는 원숭이.
BURGER = load_photo("student_burger.png")
MONKEY = load_photo("student_monkey.png")
# 2026-12-27 사용자: 고양이 책상 오른쪽 아래 모서리에 아주 작은 피규어.
FIGURE = load_photo("desk_figure.png")
# 2026-12-27 사용자: 고양이 옆에 첫 번째 캐릭터, 토끼 뒤에 두 번째 캐릭터.
# 첨부 원본의 배경만 윤곽으로 잘라내고 자세/원본 색은 유지한다.
PATRICK = load_photo("student_patrick.png")
SPONGE = load_photo("student_sponge.png")

def hide_original(b):
    """기존 붓질의 난수는 그대로 소비하되 그림만 숨겨, 다른 학생/가구가 달라지지 않게 한다."""
    b.c.save()
    b.c.new_path()
    b.c.rectangle(0, 0, 0, 0)
    b.c.clip()

def paint_student_photo(b, X, Y):
    """파이맨의 망토가 있던 자리(의자 앞쪽)에 정면 사진을 놓는다."""
    y = Y - .47
    top, bottom = 1.37, .025
    height = top - bottom
    width = height * PHOTO.get_width() / PHOTO.get_height()
    # 원통 좌표계의 투영 크기를 사용해 공과 강의실에서 같은 자리/크기로 보이게 한다.
    p0, p1 = b.proj([(X - width / 2, y, top), (X + width / 2, y, top)])
    p2 = b.proj([(X, y, bottom)])[0]
    x, py = p0[0], (p0[1] + p1[1]) / 2
    b.c.save()
    b.c.translate(x, py)
    b.c.scale((p1[0] - p0[0]) / PHOTO.get_width(), (p2[1] - py) / PHOTO.get_height())
    b.c.set_source_surface(PHOTO, 0, 0)
    b.c.paint()
    b.c.restore()


def paint_facing_photo(b, X, y, top, bottom, photo):
    """카메라를 향하는 사진. 뒤벽을 볼 때는 x 방향이 반대이므로 좌우를 정렬한다."""
    height = top - bottom
    width = height * photo.get_width() / photo.get_height()
    p0, p1 = b.proj([(X - width / 2, y, top), (X + width / 2, y, top)])
    p2 = b.proj([(X, y, bottom)])[0]
    x = min(p0[0], p1[0])
    py = (p0[1] + p1[1]) / 2
    b.c.save()
    b.c.translate(x, py)
    b.c.scale(abs(p1[0] - p0[0]) / photo.get_width(), (p2[1] - py) / photo.get_height())
    b.c.set_source_surface(photo, 0, 0)
    b.c.paint()
    b.c.restore()

def paint_adult_photo(b, X, Y):
    # 정면 사진을 배치한다. 2026-12-21 사용자 요청으로 자는 학생 바로 뒤로 이동.
    paint_facing_photo(b, X, Y - .47, 1.48, .045, ADULT)

def paint_child_photo(b, X, Y):
    # 뒤쪽에서 정면으로 보이는 졸던 학생. 팔꿈치가 책상 위에 닿게 배치.
    paint_facing_photo(b, X, Y - .09, 1.325, .743, CHILD)


def paint_front_right_photo(b, X, Y):
    # 2026-12-21 사용자 요청: 오른쪽 맨 앞자리. 상체 사진이 의자에 가려지도록 한다.
    paint_facing_photo(b, X, Y - .47, 1.43, .45, FRONT_RIGHT)


def paint_cat_photo(b, X, Y):
    # 2026-12-21 사용자 요청: 고양이 앞모습. 두 앞발이 책상 위에 오도록 배치한다.
    # 2026-12-27: 뒤쪽에서 보는 고양이 앞발이 상판 뒤쪽 선이 아니라 흰 상판 위에 닿도록 내림.
    paint_facing_photo(b, X, Y - .09, 1.21, .703, CAT)


def paint_bunny_photo(b, X, Y):
    # 2026-12-21 사용자 요청: 왼쪽 두 번째 줄의 책상 앞에 앉아 공부하는 토끼 뒷모습.
    paint_facing_photo(b, X, Y - .47, 1.42, .45, BUNNY)


def paint_burger_photo(b, X, Y):
    # 정면 사진의 손과 햄버거가 상판 위에 자연스럽게 닿게 한다.
    paint_facing_photo(b, X, Y - .09, 1.43, .715, BURGER)


def paint_monkey_photo(b, X, Y):
    # 2026-12-27 의자 방석을 딛고 서도록 상체를 올린다. 원래 사진 크기는 유지.
    paint_facing_photo(b, X, Y - .43, 1.555, .853, MONKEY)


def paint_cat_desk_figure(b, X, Y):
    # 뒤편 화면에서는 X가 감소하는 쪽이 오른쪽, Y가 증가하는 쪽이 앞쪽.
    # 고양이 앞발을 가리지 않도록 상판의 오른쪽 앞 모서리에 높이 10.5cm로 놓는다.
    paint_facing_photo(b, X - .32, Y + .205, .842, .737, FIGURE)

# 2026-12-27 사용자: 고양이는 그대로, 원숭이는 의자 위에 서고 다른 학생은 다리를 추가한다.
# 원본 사진의 얼굴/상체에는 손대지 않고, 같은 3D 붓으로 가려지지 않는 하체만 그린다.
def paint_seated_legs(b, X, Y, kind):
    """앉은 골반 → 무릎 → 발. 책상/의자와 같은 좌표를 사용하며 신발은 바닥에 닿는다."""
    state = b.r.getstate()
    try:
        # 바지와 신발의 색은 위쪽 옷과 어울리도록 선택한다.
        colors = {
            'nap': ('#777681', '#9b99a5', '#55535c', '#c1bec5'),
            'burger': ('#918473', '#b5a796', '#686052', '#d4cbbb'),
            'front_right': ('#292a2f', '#494a51', '#27272a', '#c9c9c9'),
            'bunny': ('#efe7c8', '#fff5dc', '#efe7c8', '#efe7c8'),
        }
        cloth, light, shoe, sole = colors[kind]
        bunny = kind == 'bunny'
        # 토끼는 의자 위의 작은 체구라 발을 짧게 내려뜨린다.
        # 사람은 앞쪽(+Y)으로 무릎을 굽히고 발바닥을 바닥에 둔다.
        # 2026-12-27 사용자: 졸고 있는 학생과 햄버거 먹는 학생 하체를 원래 옷 톤에 맞춰 더 굵게.
        gap = .093 if bunny else (.126 if kind == 'burger' else .118 if kind == 'nap' else .107)
        w = .069 if bunny else (.103 if kind == 'burger' else .096 if kind == 'nap' else .072)
        knee, ankle, ground = (.36, .24, .20) if bunny else (.42, .075, .025)
        yk = -.19 if bunny else -.105
        # 무릎보다 발을 조금 의자 쪽에 두어 실제 앉은 자세처럼 보이게 한다.
        yf = -.225 if bunny else -.205
        # 기존 손그림과 같은 선 굵기. 바지 윤곽은 가구보다 가늘게.
        import math
        d = max(1.6, math.hypot(X, Y+7.75))
        lw = min(4.8, 1600/d/120+.65)
        def shape(points, color, outline='#302d2b', weight=lw):
            # 바지와 운동화는 가구처럼 각지게 그리지 않고 윤곽을 부드럽게 연결한다.
            b.fill(points,color,0,True)
            b.stroke(points+points[:2],weight,outline,.26)
        for s in (-1,1):
            x = X+s*gap
            # 한쪽 다리를 약간 비틀어 두 다리가 로봇처럼 똑같이 보이지 않게 한다.
            bend = (.014 if kind in ('nap','burger') else .025)*s if not bunny else 0
            def p(dx,y,z): return (x+dx, Y+y, z)
            # 허벅지부터 복사뼈까지 한 윤곽으로 이어서 무릎에 네모난 이음새가 생기지 않게 한다.
            leg=[p(-w,-.45,.49),p(w,-.45,.49),p(w,yk,knee+.035),
                 p(w*.82+bend,yk+.015,knee-.06),p(w*.72+bend,yf,ankle+.01),
                 p(-w*.69+bend,yf,ankle+.01),p(-w*.70+bend,yk-.012,knee-.075),
                 p(-w*.85,yk,knee+.016)]
            shape(leg,cloth,outline=('#585760' if kind=='nap' else '#685d4e' if kind=='burger' else '#302d2b'))
            if kind in ('nap','burger'):
                # 바지에 옆면의 부드러운 음영을 추가해 납작한 도형처럼 보이지 않게 한다.
                shade = '#65646f' if kind=='nap' else '#796e60'
                b.fill([p(w*.50,-.43,.475),p(w*.76,yk,knee+.005),
                        p(w*.68+bend,yk+.01,knee-.075),p(w*.58+bend,yf,ankle+.022),
                        p(w*.12+bend,yf,ankle+.04),p(w*.30+bend,yk,knee-.07)],shade,0,True)
            if not bunny:
                b.stroke([p(-w*.30,yk+.012,knee-.008),p(-w*.23+bend,yk+.01,knee-.085),
                          p(-w*.18+bend,yf+.003,ankle+.06)],max(1,lw*.50),light,.18)
                b.stroke([p(-w*.46,yk+.015,knee+.009),p(w*.24,yk+.015,knee-.018)],max(1,lw*.40),light,.18)
            # 작은 둥근 발과 밑창. 발끝은 앞쪽으로 향한다.
            toe = .095 if bunny else .15
            ww = w*.84
            def footq(dx,y,z): return p(dx+bend,y,z)
            shape([footq(-ww,yf-.05,ground+.018),footq(ww,yf-.05,ground+.018),
                   footq(ww,yf+toe-.02,ground+.016),footq(0,yf+toe,ground+.016),
                   footq(-ww,yf+toe-.02,ground+.016)],sole,weight=max(1,lw*.60))
            shape([footq(-ww*.78,yf-.05,ground+.028),footq(-ww*.62,yf-.045,ankle+.025),
                   footq(ww*.62,yf-.045,ankle+.025),footq(ww*.98,yf+.082,ground+.049),
                   footq(ww*.67,yf+toe,ground+.027),footq(-ww*.72,yf+toe,ground+.027)],shoe)
            if not bunny:
                for t in (.045,.075):
                    b.stroke([footq(-ww*.37,yf+t,ground+.055),footq(ww*.37,yf+t,ground+.055)],max(1,lw*.39),sole,.12)
    finally:
        b.r.setstate(state)


def paint_monkey_standing_legs(b, X, Y):
    """의자에 올라선 원숭이: 골반부터 발까지 한 덩어리로 연결한다."""
    state = b.r.getstate()
    try:
        # 2026-12-27 사용자: 상체와 다리가 따로 보이지 않게. 이미지에는 전구가 오른쪽에 있어
        # 몸 중심은 사진 가운데보다 왼쪽(뒤벽 좌표 X+0.078)에 있다.
        fur, ink, shade = '#b97654', '#271b15', '#a16648'
        cx = X+.078
        def p(dx,dy,z): return (cx+dx,Y+dy,z)
        # 골반의 윗부분을 상체 안쪽까지 겹치고, 발가락까지 한 윤곽으로 칠한다.
        # 상체가 올라갈 윗변은 선을 그리지 않아 목재 테이블 위에서 절단선이 보이지 않는다.
        body=[p(-.163,-.43,.925),p(-.171,-.43,.845),p(-.145,-.415,.73),
              p(-.149,-.40,.54),p(-.18,-.35,.49),p(-.15,-.29,.467),
              p(-.057,-.29,.467),p(-.036,-.36,.52),p(-.045,-.415,.69),
              p(0,-.43,.74),p(.043,-.415,.69),p(.037,-.36,.52),
              p(.056,-.29,.467),p(.15,-.29,.467),p(.176,-.35,.49),
              p(.143,-.40,.54),p(.143,-.415,.73),p(.164,-.43,.845),p(.15,-.43,.925)]
        b.fill(body,fur,0,True)
        b.stroke(body,4.1,ink,.22)
        for sg in (-1,1):
            b.stroke([p(sg*.119,-.42,.77),p(sg*.103,-.40,.57)],1.7,shade,.18)
            for x in (.081,.12):
                b.stroke([p(sg*x,-.32,.493),p(sg*x,-.30,.476)],1.3,ink,.12)
    finally:
        b.r.setstate(state)


def paint_patrick_photo(b, X, Y):
    """고양이 바로 옆, 첨부 첫 사진의 상체와 책을 상판에 올린다."""
    paint_facing_photo(b, X, Y+.015, 1.355, .713, PATRICK)


def paint_sponge_photo(b, X, Y):
    """2026-12-27 사용자: 의자에 앉은 채 칠판 방향의 책상 위로 엎드린다.
    +Y는 칠판. 허리는 의자 방석(.46m)에 닿고, 가슴과 머리는
    책상 상판(.735m) 위에서 낮아지도록 실제 깊이 좌표를 사용한다.
    첨부 컷아웃에 있는 재질과 색만 투영해 자세를 바꾼다.
    """
    import numpy as np
    c = b.c
    q=lambda x,y,z:(X+x,Y+y,z)
    st=b.r.getstate()

    def panel(src, dst, fill, edge='#5d602f'):
        """원본 사진의 사각형 재질을 실제 3D 면의 두 삼각형에 붙인다."""
        target=b.proj(dst)
        # 가장자리의 알파 틈을 같은 사진 톤으로 채운다.
        c.save()
        c.new_path()
        for i,(u,v) in enumerate(target):
            (c.move_to if i==0 else c.line_to)(u,v)
        c.close_path()
        c.set_source_rgb(*[int(fill[i:i+2],16)/255 for i in (1,3,5)])
        c.fill()
        for tri in ((0,1,2),(0,2,3)):
            A=np.array([[src[i][0],src[i][1],1] for i in tri],dtype=float)
            B=np.array([target[i] for i in tri],dtype=float)
            if abs(np.linalg.det(A))<1e-8: continue
            T=np.linalg.solve(A,B)
            c.save()
            c.new_path()
            for j,i in enumerate(tri):
                (c.move_to if j==0 else c.line_to)(*target[i])
            c.close_path(); c.clip()
            c.transform(cairo.Matrix(T[0,0],T[0,1],T[1,0],T[1,1],T[2,0],T[2,1]))
            c.set_source_surface(SPONGE,0,0);c.paint();c.restore()
        c.new_path()
        for i,(u,v) in enumerate(target):
            (c.move_to if i==0 else c.line_to)(u,v)
        c.close_path()
        c.set_source_rgb(*[int(edge[i:i+2],16)/255 for i in (1,3,5)])
        c.set_line_width(2.1)
        c.set_line_join(cairo.LINE_JOIN_ROUND)
        c.stroke()
        c.restore()

    def prop(poly,box,x,y,width,top,bottom,mirror=False):
        """첨부 원본의 연필과 손을 그대로 분리하여 칠판 쪽으로 놓는다."""
        sx,sy,ex,ey=box
        a,d=b.proj([q(x-width/2,y,top),q(x+width/2,y,top)])
        e=b.proj([q(x,y,bottom)])[0]
        left,right=sorted((a[0],d[0])); py=(a[1]+d[1])/2
        c.save(); c.translate(right if mirror else left,py)
        c.scale((left-right if mirror else right-left)/(ex-sx),(e[1]-py)/(ey-sy))
        c.translate(-sx,-sy);c.new_path()
        for i,(u,v) in enumerate(poly): (c.move_to if i==0 else c.line_to)(u,v)
        c.close_path();c.clip();c.set_source_surface(SPONGE,0,0);c.paint();c.restore()

    try:
        # 2026-12-27 사용자: 머리가 뒤를 보고 있음 → 몸통과 머리의 앞뒤를 분리.
        # +Y가 칠판. 의자 쪽에는 갈색 반바지와 흰 셔츠(등), 머리는 그보다
        # 0.4m 앞의 책상 위에 놓인다. 가까운 면에 얼굴이나 노란 머리를 두지 않는다.
        def solid(points, color, edge):
            b.fill(points,color)
            b.stroke(points+points[:1],2.1,edge,.15,False)

        # 실제 방석에서 이어지는 반바지. 등받이 뒤에서는 대부분 가려진다.
        solid([q(-.18,-.59,.47),q(.18,-.59,.47),q(.19,-.51,.78),
               q(.175,-.31,.78),q(-.175,-.31,.78),q(-.19,-.51,.78)],
              '#8c633b','#493e2d')
        # 머리보다 멀리, 칠판 쪽에 종이와 연필을 놓는다.
        b.poly([q(-.17,.06,.74),q(.16,.06,.74),q(.15,.25,.74),q(-.17,.25,.74)],
               1.8,'#f5f4ef',0,0,'#55819a')
        prop([(0,57),(40,57),(41,99),(93,90),(96,105),(40,121),(34,159),(0,159)],
             (0,57,96,159),.255,.115,.135,.945,.741,True)

        # 원본 노란 몸의 무늬를 머리의 등/윗면에만 붙인다.
        # 머리는 책상의 깊이 안에서 칠판 방향(+Y)을 향해 낮게 기울어 있다.
        shoulder_l=q(-.215,-.23,.96); shoulder_r=q(.215,-.23,.96)
        far_l=q(-.215,.19,.99); far_r=q(.215,.19,.99)
        far_lb=q(-.215,.19,.743); far_rb=q(.215,.19,.743)
        shoulder_lb=q(-.215,-.23,.81); shoulder_rb=q(.215,-.23,.81)
        panel([(344,73),(441,22),(444,81),(339,122)],
              [shoulder_r,far_r,far_rb,shoulder_rb],'#a4aa47')
        panel([(108,59),(330,69),(439,20),(274,9)],
              [shoulder_l,shoulder_r,far_r,far_l],'#e6d82b')
        panel([(147,45),(322,26),(330,63),(137,55)],
              [shoulder_l,shoulder_r,shoulder_rb,shoulder_lb],'#d1c74d')

        # 흰 셔츠 등판이 머리 뒤에서 반바지로 이어져 방향이 확실히 보이게 한다.
        a=q(-.18,-.56,.94); d=q(.18,-.56,.94)
        a1=q(-.18,-.56,.905); d1=q(.18,-.56,.905)
        a2=q(-.185,-.56,.735); d2=q(.185,-.56,.735)
        sl=q(-.18,-.23,.92); sr=q(.18,-.23,.92)
        solid([d,sr,shoulder_rb,d2],'#d8d5cb','#6e6552')
        solid([a,d,sr,sl],'#f4efdc','#7e7963')
        solid([a1,d1,d2,a2],'#8c623d','#513923')
        solid([a,d,d1,a1],'#f7f1dc','#776b53')
        # 등 쪽 검은 허리띠와 네모난 고리: 머리 대신 허리가 의자 쪽임을 표시.
        for x in (-.151,-.05,.05,.151):
            solid([q(x-.025,-.562,.898),q(x+.025,-.562,.898),
                   q(x+.025,-.562,.879),q(x-.025,-.562,.879)],'#392d23','#392d23')
    finally:
        b.r.setstate(st)
