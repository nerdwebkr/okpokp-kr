# 2026-12-20 사용자 "학생 하나를 이 사진으로 대체" → 파이맨 대신 사진을 오려 붙임.
# classroom.py에서 사용한다.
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
PATRICK = load_photo("student_patrick_suit.webp")
BART = load_photo("student_bart_source.webp")
CHIIKAWA = load_photo("student_chiikawa_source.webp")
SPONGE = load_photo("student_sponge.png")
HEART = load_photo("student_heart.png")

def load_window():
    """window.py가 만든 통창 사진 (여백까지 그대로)"""
    return cairo.ImageSurface.create_from_png(str(Path(__file__).with_name("window.png")))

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


def paint_facing_photo(b, X, y, top, bottom, photo, clip_fraction=None):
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
    if clip_fraction is not None:
        b.c.rectangle(0, 0, photo.get_width(), photo.get_height()*clip_fraction)
        b.c.clip()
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
    # 2026-12-27 사용자: 옆의 졸고 있는 아이 쪽으로 상체만 12cm 이동.
    paint_facing_photo(b, X - .12, Y - .09, 1.21, .703, CAT)


def paint_bunny_photo(b, X, Y):
    # 2026-12-21 사용자 요청: 왼쪽 두 번째 줄의 책상 앞에 앉아 공부하는 토끼 뒷모습.
    paint_facing_photo(b, X, Y - .47, 1.42, .45, BUNNY)


def paint_burger_photo(b, X, Y):
    # 정면 사진의 손과 햄버거가 상판 위에 자연스럽게 닿게 한다.
    paint_facing_photo(b, X, Y - .09, 1.43, .715, BURGER)


def paint_monkey_photo(b, X, Y):
    # 2026-12-27 의자 방석을 딛고 서도록 상체를 올린다. 원래 사진 크기는 유지.
    paint_facing_photo(b, X, Y - .43, 1.555, .853, MONKEY)


def paint_nap_desk_figure(b, X, Y):
    # 2026-12-27 사용자: 졸고 있는 아이 책상 왼쪽 아래 흰 상판 모서리로 피규어를 이동.
    # 뒷면 화면에서는 X가 증가하는 방향이 화면 왼쪽. 기존 피규어 크기 그대로.
    paint_facing_photo(b, X + .26, Y + .205, .842, .737, FIGURE)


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
            'heart': ('#293044', '#455067', '#252629', '#51535a'),
            'bunny': ('#efe7c8', '#fff5dc', '#efe7c8', '#efe7c8'),
        }
        cloth, light, shoe, sole = colors[kind]
        bunny = kind == 'bunny'
        # 토끼는 의자 위의 작은 체구라 발을 짧게 내려뜨린다.
        # 사람은 앞쪽(+Y)으로 무릎을 굽히고 발바닥을 바닥에 둔다.
        # 2026-12-27 사용자: 졸고 있는 학생과 햄버거 먹는 학생 하체를 원래 옷 톤에 맞춰 더 굵게.
        gap = .093 if bunny else (.126 if kind == 'burger' else .118 if kind == 'nap' else .117 if kind == 'heart' else .107)
        w = .069 if bunny else (.103 if kind == 'burger' else .096 if kind == 'nap' else .102 if kind == 'heart' else .072)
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
            if kind in ('nap','burger','heart'):
                # 바지에 옆면의 부드러운 음영을 추가해 납작한 도형처럼 보이지 않게 한다.
                shade = '#65646f' if kind=='nap' else '#202735' if kind=='heart' else '#796e60'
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


def paint_patrick_legs(b, X, Y):
    """2026-12-27 사용자: 참고 이미지처럼 둥근 분홍 다리와 연두색 반바지를 책상 밑에 그린다."""
    state=b.r.getstate()
    try:
        def p(x,y,z): return (X+x,Y+y,z)
        def shape(pts, col, edge, weight=3.5):
            b.fill(pts,col,0,True)
            b.stroke(pts+pts[:2],weight,edge,.14)
        # 짧고 둥근 발: 방석 앞에서 아래로 자연스럽게 내려오고 바지에 일부 가려진다.
        for sign in (-1,1):
            cx=sign*.111
            toe=[p(cx-.064,-.13,.365),p(cx+.063,-.13,.36),
                 p(cx+.068,-.10,.27),p(cx+.048,-.06,.18),
                 p(cx+.014,-.035,.139),p(cx-.023,-.04,.148),
                 p(cx-.056,-.08,.21),p(cx-.071,-.13,.29)]
            shape(toe,'#f39a93','#d95f50',3.7)
            b.stroke([p(cx-sign*.030,-.045,.236),p(cx-sign*.026,-.046,.214)],1.7,'#da645c',.10)
        # 앉은 몸통과 무릎을 잇는 넓은 반바지. 꽃무늬는 원본 색을 참고한다.
        shorts=[p(-.206,-.43,.62),p(.206,-.43,.62),
                p(.227,-.22,.52),p(.204,-.075,.365),
                p(.177,-.065,.315),p(.081,-.065,.305),
                p(.032,-.08,.342),p(.001,-.12,.424),
                p(-.032,-.08,.34),p(-.089,-.063,.308),
                p(-.175,-.063,.315),p(-.210,-.075,.37),p(-.227,-.22,.52)]
        shape(shorts,'#cbdc39','#283025',3.8)
        # 반바지 위 작은 보라색 꽃무늬: 같은 면 안에서만 그린다.
        flower=[p(-.166,-.067,.396),p(-.199,-.091,.418),p(-.171,-.10,.459),
                p(-.143,-.11,.442),p(-.112,-.09,.469),p(-.101,-.073,.419),
                p(-.119,-.065,.390),p(-.146,-.064,.416)]
        b.fill(flower,'#a69bc8',0,True)
        flower=[p(.151,-.065,.331),p(.181,-.068,.340),p(.199,-.08,.374),
                p(.168,-.075,.396),p(.142,-.07,.370),p(.120,-.065,.353),
                p(.136,-.065,.334)]
        b.fill(flower,'#a69bc8',0,True)
        # 사진의 남색 정장 아랫단은 책상 아래의 반바지까지 이어 숨김이 자연스럽도록 한다.
        coat=[p(-.194,-.41,.765),p(.194,-.41,.765),
              p(.208,-.35,.59),p(.154,-.28,.55),p(.03,-.26,.559),
              p(0,-.25,.58),p(-.03,-.26,.559),p(-.154,-.28,.55),p(-.208,-.35,.59)]
        shape(coat,'#155373','#172b36',3.3)
    finally:
        b.r.setstate(state)


def paint_patrick_photo(b, X, Y):
    """2026-12-27 사용자: 기존 뚱이 자리에 정장 입은 정면 뚱이 사진으로 교체.
    원본 사진을 보존하고, 교실에 합성할 때 인물·손·종이의 윤곽만 표시한다.
    """
    c = b.c
    y, top, bottom = Y+.015, 1.455, .713
    # 원본 1080×1080의 (229,74)~(826,1006). 세로가 긴 머리의 비율 그대로 유지.
    width = (top-bottom)*597/932
    p0,p1=b.proj([(X-width/2,y,top),(X+width/2,y,top)])
    p2=b.proj([(X,y,bottom)])[0]
    py=(p0[1]+p1[1])/2
    c.save()
    c.translate(min(p0[0],p1[0]),py)
    c.scale(abs(p1[0]-p0[0])/597,(p2[1]-py)/932)
    c.translate(-229,-74)
    c.new_path()
    c.move_to(401,558)
    c.curve_to(415,475,432,369,450,277)
    c.curve_to(465,191,490,127,521,97)
    c.curve_to(538,80,554,72,568,75)
    c.curve_to(598,84,607,117,607,150)
    c.curve_to(609,180,593,213,591,229)
    c.curve_to(592,263,610,320,622,375)
    c.curve_to(633,430,643,505,653,566)
    c.curve_to(680,568,718,608,742,636)
    c.curve_to(786,682,812,746,822,800)
    c.curve_to(834,851,822,874,789,889)
    c.curve_to(769,898,741,903,714,904)
    # 종이는 캐릭터 아래의 흰 종이만 남겨 실제 상판 위에 맞춘다.
    c.line_to(773,1003)
    c.curve_to(678,998,575,1002,502,1003)
    c.curve_to(449,1007,396,1001,351,1001)
    c.line_to(385,920)
    c.curve_to(322,913,258,889,237,864)
    c.curve_to(218,843,229,806,242,770)
    c.curve_to(270,696,322,632,376,579)
    c.curve_to(387,566,392,557,401,558)
    c.close_path()
    c.clip()
    c.set_source_surface(PATRICK,0,0)
    c.paint()
    c.restore()


def paint_bart_photo(b, X, Y):
    """2026-12-27 사용자: 뒷줄 원숭이 오른쪽. 원본 사진은 변경하지 않고 캐릭터와 종이만 합성."""
    c = b.c
    y, top, bottom = Y+.005, 1.48, .716
    # 원본 960×720의 (211,82)~(854,674), 상판 폭에 맞춘다.
    width = .79
    p0,p1=b.proj([(X-width/2,y,top),(X+width/2,y,top)])
    p2=b.proj([(X,y,bottom)])[0]
    py=(p0[1]+p1[1])/2
    c.save()
    c.translate(min(p0[0],p1[0]),py)
    c.scale(abs(p1[0]-p0[0])/643,(p2[1]-py)/592)
    c.translate(-211,-82)
    c.new_path()
    c.move_to(412,98)
    # 머리와 머리카락 외곽
    for x,yy in [(436,119),(461,86),(471,115),(498,87),(515,117),(535,86),
                 (558,122),(586,89),(608,129),(625,103),(647,141),(661,115),(681,142),(688,124)]:
        c.line_to(x,yy)
    c.curve_to(679,174,665,229,658,268)
    c.curve_to(659,282,674,293,661,307)
    c.curve_to(671,322,671,346,664,362)
    c.curve_to(659,374,649,386,636,389)
    c.curve_to(637,407,635,433,632,444)
    c.curve_to(617,473,594,471,561,467)
    c.curve_to(537,464,518,458,503,456)
    c.curve_to(511,469,511,484,499,489)
    c.curve_to(531,498,548,518,540,535)
    # 오른팔과 연필
    c.curve_to(573,553,612,547,635,534)
    c.curve_to(646,529,647,525,647,511)
    c.line_to(647,498)
    c.curve_to(651,493,660,493,663,499)
    c.line_to(662,544)
    c.curve_to(683,552,686,572,671,585)
    c.curve_to(677,598,667,607,662,610)
    # 책상 위 종이의 외곽
    c.line_to(852,618)
    c.line_to(699,664)
    c.line_to(592,663)
    c.curve_to(577,671,563,667,546,663)
    c.curve_to(506,659,467,659,428,654)
    c.curve_to(375,650,342,637,321,624)
    c.line_to(243,640)
    c.curve_to(231,641,227,650,226,665)
    c.curve_to(213,649,209,630,212,612)
    c.curve_to(222,580,251,556,296,535)
    c.curve_to(322,498,344,471,369,447)
    c.curve_to(380,433,387,414,390,396)
    c.curve_to(376,397,368,389,366,375)
    c.curve_to(365,358,379,343,399,345)
    c.curve_to(401,259,407,174,412,98)
    c.close_path()
    c.clip()
    c.set_source_surface(BART,0,0)
    c.paint()
    c.restore()


def paint_chiikawa_photo(b, X, Y):
    """2026-12-27 사용자: 뚱이 옆 빈자리. 상체만 뚱이 쪽 14cm 가까이 배치."""
    c=b.c
    X += .14  # 뒷면 화면에서 X 증가 방향은 왼쪽(뚱이 방향)
    # 2026-12-27 사용자: 치이카와 크기를 조금만 줄임(세로·가로 약 8%, 하단 위치 유지).
    y, top, bottom=Y+.005,1.211,.709
    # 원본 735×675에서 캐릭터와 펼친 노트만 표시. 가구·배경은 원래 교실을 유지한다.
    width=(top-bottom)*507/433
    p0,p1=b.proj([(X-width/2,y,top),(X+width/2,y,top)])
    p2=b.proj([(X,y,bottom)])[0]
    py=(p0[1]+p1[1])/2
    c.save()
    c.translate(min(p0[0],p1[0]),py)
    c.scale(abs(p1[0]-p0[0])/507,(p2[1]-py)/433)
    c.translate(-87,-242)
    c.new_path()
    c.move_to(230,297)
    c.curve_to(213,287,208,266,222,252)
    c.curve_to(237,235,269,242,273,278)
    c.curve_to(323,258,382,255,435,278)
    c.curve_to(435,250,454,240,474,243)
    c.curve_to(495,245,510,271,495,293)
    c.curve_to(553,323,586,368,594,421)
    c.curve_to(602,469,582,508,551,536)
    c.curve_to(557,546,558,563,550,575)
    c.line_to(584,675)
    c.line_to(87,675)
    c.line_to(170,582)
    c.curve_to(178,577,190,575,197,574)
    c.curve_to(188,564,185,548,194,533)
    c.curve_to(160,509,141,478,138,445)
    c.curve_to(134,385,172,333,222,299)
    c.close_path()
    c.clip()
    c.set_source_surface(CHIIKAWA,0,0)
    c.paint()
    c.restore()


def paint_block_student(b, X, Y, kind):
    """2026-12-27 사용자: 오른쪽 뒷자리 두 칸, 칠판을 보는 블록형 캐릭터.
    정면 사진을 붙이는 대신 뒷면을 3차원 직육면체로 그리고 무릎을 책상 밑으로 굽힌다.
    """
    import math
    c=b.c
    # 의자 위치는 유지하고, 학생만 옆자리 쪽으로 9cm 이동.
    X += .09 if kind == 'steve' else -.09
    q=lambda x,y,z:(X+x,Y+y,z)
    def rgb(h):
        return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
    def shade(h,amt):
        return '#'+''.join(f'{max(0,min(255,round(v*255+amt))):02x}' for v in rgb(h))
    def poly(pts, h):
        ps=b.proj([q(*p) for p in pts])
        c.new_path(); c.move_to(*ps[0])
        for p in ps[1:]: c.line_to(*p)
        c.close_path(); c.set_source_rgb(*rgb(h)); c.fill()
    def box(x0,x1,y0,y1,z0,z1,h,grid=0,pattern=None):
        # 오른쪽 좌석은 카메라에서 왼쪽 면, 뒤쪽 면, 윗면이 보인다.
        poly([(x0,y0,z0),(x0,y1,z0),(x0,y1,z1),(x0,y0,z1)],shade(h,-23))
        poly([(x0,y0,z1),(x0,y1,z1),(x1,y1,z1),(x1,y0,z1)],shade(h,15))
        poly([(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)],h)
        if grid:
            # 픽셀은 3D 뒷면 위에 직접 그린다. 해상도와 원근을 보존.
            for j in range(grid):
                for i in range(grid):
                    f=pattern(i,j) if pattern else shade(h,(-11,1,6,-4,11,0,-7)[(i*5+j*3)%7])
                    a=x0+(x1-x0)*i/grid; d=x0+(x1-x0)*(i+1)/grid
                    top=z1-(z1-z0)*j/grid; bot=z1-(z1-z0)*(j+1)/grid
                    poly([(a,y0,bot),(d,y0,bot),(d,y0,top),(a,y0,top)],f)
    def rounded_head(x0,x1,y0,y1,z0,z1):
        # 둥근 모서리와 부드러운 명암을 가진 노란 원통형 머리의 뒷면.
        n=28; rad=(x1-x0)/2; cx=(x0+x1)/2; cy=(y0+y1)/2
        ry=(y1-y0)/2
        levels=[(z0,.82),(z0+.024,.96),(z0+.047,1),(z1-.052,1),(z1-.022,.96),(z1,.80)]
        ring=lambda z,r:[(cx+rad*r*math.cos(2*math.pi*i/n),cy+ry*r*math.sin(2*math.pi*i/n),z) for i in range(n)]
        rings=[ring(z,r) for z,r in levels]
        sides=[]
        for j in range(len(rings)-1):
            for i in range(n):
                k=(i+1)%n; p=[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]
                # 가까운 면은 마지막에 그려서 둥근 머리의 옆면을 가리지 않도록 한다.
                dep=sum(v[1] for v in p)/4
                t=2*math.pi*(i+.5)/n
                col=shade('#d9b32a',round(-19*math.cos(t)-13*math.sin(t)+[0,4,0,9,15][j]))
                sides.append((dep,p,col))
        for _,p,col in sorted(sides,key=lambda k:-k[0]): poly(p,col)
        poly(rings[-1],'#f1d658')
    c.save()
    try:
        steve=kind=='steve'
        shirt,pants,skin=('#06a9ac','#4a42a2','#ab8068') if steve else ('#0b5480','#829b38','#d7b22b')
        # 두 다리를 책상 밑에 앉은 형태로 꺾고, 발은 바닥에 놓는다.
        for s in (-1,1):
            a=s*.086; w=.079
            box(a-w,a+w,-.225,-.064,.05,.42,pants)
            box(a-w,a+w,-.53,-.075,.38,.49,pants)
            box(a-w,a+w,-.24,.005,.015,.075,'#64656b' if steve else '#789035')
        # 상체. 바지와 셔츠가 방석 위에서 연결된다.
        box(-.185,.185,-.57,-.265,.48,.69,pants,4 if steve else 0)
        box(-.185,.185,-.56,-.255,.67,1.075,shirt,8 if steve else 0)
        # 팔꿈치는 굽혀 책상 상판에 팔을 얹은 형태. 팔 길이를 과도하게 늘리지 않는다.
        for s in (-1,1):
            a=s*.245; w=.065
            box(a-w,a+w,-.465,-.325,.82,1.055,shirt)
            box(a-w,a+w,-.34,.06,.755,.865,skin,4 if steve else 0)
            box(a-w,a+w,-.44,-.315,.755,.92,skin)
        if steve:
            box(-.10,.10,-.445,-.27,1.05,1.16,skin)
            def hair(i,j):
                # 앞쪽 눈과 입이 없는 갈색 픽셀 머리 뒤통수.
                if j >= 6 and i in (0,7):
                    return shade('#a67b64',(-6,5,0)[(i+j)%3])
                return ('#372817','#422f1b','#4a3520','#3a2919','#4e3822','#382719','#45311d')[(i*11+j*7+i*j)%7]
            box(-.163,.163,-.586,-.25,1.09,1.415,'#402c19',8,hair)
        else:
            box(-.085,.085,-.43,-.29,1.06,1.115,skin)
            rounded_head(-.156,.156,-.55,-.254,1.10,1.405)
    finally: c.restore()


def paint_heart_student(b,X,Y):
    """2026-12-27 사용자: 몸만 뒤돌린 채 앉은 하트 포즈.
    다리와 골반은 칠판(+Y) 방향. 사진은 상체까지만 쓰고 등받이는 호출부에서 나중에 그린다.
    """
    state=b.r.getstate()
    try:
        # 옆 학생 쪽으로 이동한 의자와 같은 중심에서 하체를 새로 그림.
        x=X+.18
        paint_seated_legs(b,x,Y,"heart")
        q=lambda dx,y,z:(x+dx,Y+y,z)
        # 방석 위의 엉덩이/허리. 사진의 잘린 허리와 이어지고 등받이 뒤로 가려진다.
        pts=[q(-.185,-.54,.46),q(.185,-.54,.46),q(.20,-.52,.61),
             q(.17,-.49,.72),q(-.17,-.49,.72),q(-.20,-.52,.61)]
        b.fill(pts,'#293044',0,True)
        # 사진의 하트 포즈와 검은 티셔츠를 보존하고 원래 사진의 앞으로 향했던 다리만 자른다.
        paint_facing_photo(b,x-.005,Y-.55,1.605,.035,HEART,clip_fraction=.59)
    finally:
        b.r.setstate(state)


# 2026-12-28 사용자 "커서를 얹으면 스폰지밥이 벌떡 일어나지는 애니메이션": sponge_up.py가 이 값을 바꿔 가며 여러 장 그린다.
# (허리 펴기 0~1, 뛰어오른 높이 m, 뒤로 젖힌 각도 rad). (0,0,0) = 책상에 엎드린 원래 그림, None = 안 그림
SPONGE_POSE = (0., 0., 0.)

def paint_sponge_photo(b, X, Y):
    """2026-12-27 사용자: 방향은 유지하되 몸통이 중간에 끊겨 보이지 않게.
    +Y = 칠판. 스펀지, 흰 셔츠, 갈색 반바지는 하나의 길게 엎드린 몸의
    연속된 단면이다. 2026-12-27 사용자: 허리를 거의 직각으로 접고 엉덩이는
    의자 방석까지 내려서, 상판 위에는 노란 상체만 보이도록 한다.
    """
    import math
    import numpy as np
    if SPONGE_POSE is None: return
    up, hop, back = SPONGE_POSE
    lift = .30*up+hop                      # 의자 방석 위로 올라선 높이
    c = b.c
    q = lambda x,y,z:(X+x,Y+y,z)
    st = b.r.getstate()
    ink = '#555129'

    def color(hex_):
        c.set_source_rgb(*[int(hex_[i:i+2],16)/255 for i in (1,3,5)])

    def path(points, smooth=True):
        """부드럽게 이어진 윤곽. 같은 3D 경계를 두 면이 함께 쓰므로 틈이 없다."""
        ps = b.proj(points)
        c.new_path()
        c.move_to(*ps[0])
        if smooth:
            for i in range(len(ps)):
                a, v, w, d = ps[(i-1)%len(ps)], ps[i], ps[(i+1)%len(ps)], ps[(i+2)%len(ps)]
                c.curve_to(v[0]+(w[0]-a[0])/6,v[1]+(w[1]-a[1])/6,
                           w[0]-(d[0]-v[0])/6,w[1]-(d[1]-v[1])/6,*w)
        else:
            for x,y in ps[1:]: c.line_to(x,y)
        c.close_path()

    def solid(points, fill, edge=ink, weight=2.5, smooth=True):
        path(points, smooth)
        color(fill); c.fill_preserve()
        color(edge); c.set_line_width(weight); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()

    def quad_texture(src, dst, outline, fill, edge=ink):
        """참고 사진의 표면만 가져오고, 물결 모양의 스펀지 윤곽으로 마스킹한다."""
        dest = b.proj(dst)
        c.save()
        path(outline); color(fill); c.fill_preserve(); c.clip()
        for tri in ((0,1,2),(0,2,3)):
            A = np.array([[src[i][0],src[i][1],1] for i in tri],dtype=float)
            B = np.array([dest[i] for i in tri],dtype=float)
            if abs(np.linalg.det(A)) < 1e-8: continue
            T = np.linalg.solve(A,B)
            c.save()
            c.new_path()
            for j,i in enumerate(tri):
                (c.move_to if j==0 else c.line_to)(*dest[i])
            c.close_path(); c.clip()
            c.transform(cairo.Matrix(T[0,0],T[0,1],T[1,0],T[1,1],T[2,0],T[2,1]))
            c.set_source_surface(SPONGE,0,0); c.paint(); c.restore()
        c.restore()
        path(outline); color(edge); c.set_line_width(2.7); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()

    def prop(poly,box,x,y,width,top,bottom,mirror=False):
        sx,sy,ex,ey=box
        a,d=b.proj([q(x-width/2,y,top),q(x+width/2,y,top)])
        e=b.proj([q(x,y,bottom)])[0]
        left,right=sorted((a[0],d[0])); py=(a[1]+d[1])/2
        c.save(); c.translate(right if mirror else left,py)
        c.scale((left-right if mirror else right-left)/(ex-sx),(e[1]-py)/(ey-sy))
        c.translate(-sx,-sy); c.new_path()
        for i,(u,v) in enumerate(poly): (c.move_to if i==0 else c.line_to)(u,v)
        c.close_path(); c.clip(); c.set_source_surface(SPONGE,0,0); c.paint(); c.restore()

    def lerp(a,d,t): return tuple((1-t)*x+t*y for x,y in zip(a,d))
    def edge(a,d,axis=0,amp=.009):
        # 작은 물결이 몸 전체에 이어지도록 모든 이웃 면에서 동일한 점을 사용한다.
        out=[]
        n=12
        for j in range(n+1):
            t=j/n; p=list(lerp(a,d,t))
            p[axis]+=amp*math.sin(t*math.pi*6)*math.sin(t*math.pi)**.5
            out.append(tuple(p))
        return out
    def rev(a): return list(reversed(a))
    def join(*parts): return [p for seq in parts for p in seq[:-1]]

    try:
        # 책상 위 종이. 몸보다 멀리 있으니 먼저 그린다.
        b.poly([q(-.17,.07,.74),q(.16,.07,.74),q(.15,.27,.74),q(-.15,.27,.74)],
               1.8,'#f5f4ef',0,0,'#55819a')
        if up:                             # 일어선 자세: 다리(대부분 등받이 뒤) → 바지·허리띠·셔츠의 옆면과 뒷면
            for s in (-1,1):
                leg=[q(s*.09,-.42,.50+lift),q(s*.09,-.42,.47+hop)]
                b.stroke(leg,13,'#5b512b',.08); b.stroke(leg,9,'#ecdc35',.08)
            yb=-.59+.09*up                 # 엉덩이가 들어가며 등과 나란해진다
            for z0,z1,back_,side,edge_ in ((.475,.615,'#987044','#7c5a35','#533e28'),(.615,.655,'#946039','#774c2c','#634a30'),(.655,.70,'#fff7e2','#ded6bf','#7f7961')):
                z0+=lift; z1+=lift
                solid([q(.197,yb,z0),q(.197,-.30,z0),q(.197,-.30,z1),q(.197,yb,z1)],side,edge_,2,False)
                solid([q(-.197,yb,z0),q(.197,yb,z0),q(.197,yb,z1),q(-.197,yb,z1)],back_,edge_,2,False)
        else:
            # 엉덩이는 실제 방석 높이(.46m)에 있고 바지의 위 끝도 상판(.735m)보다 아래.
            # 의자 등받이를 나중에 그리므로 대부분 가려지는 것이 정상이다.
            solid([q(-.19,-.59,.475),q(.19,-.59,.475),q(.202,-.57,.615),
                   q(.18,-.39,.64),q(-.18,-.39,.64),q(-.202,-.57,.615)],
                  '#987044','#533e28',2.1)
            # 바지 위에 얇은 허리띠/셔츠 밑단을 세로 몸통에 붙인다.
            solid([q(-.195,-.57,.615),q(.195,-.57,.615),q(.195,-.51,.655),
                   q(-.195,-.51,.655)],'#946039','#634a30',2,False)
            solid([q(-.195,-.51,.655),q(.195,-.51,.655),q(.195,-.485,.695),
                   q(-.195,-.485,.695)],'#fff7e2','#7f7961',2,False)
        # 왼팔은 노란 몸 옆에 닿은 채 테이블 쪽으로 뻗는다(대부분 몸 뒤에 가림). 일어서면 위로 번쩍 든다.
        move=lambda A,B:[q(*[m+(n-m)*up for m,n in zip(u,w)]) for u,w in zip(A,B)]
        larm=move([(-.197,-.09,.84),(-.245,.06,.76),(-.18,.20,.75)],[(-.19,-.40,.92+lift),(-.285,-.40,.90+lift),(-.325,-.40,1.06+lift)])
        b.stroke(larm,10.5+2.5*up,'#555129',.10)
        b.stroke(larm,7.5+1.7*up,'#e5dc35',.10)
        if up: b.stroke([larm[-1],larm[-1][:2]+(larm[-1][2]+.03,)],27*up,'#555129',.10); b.stroke([larm[-1],larm[-1][:2]+(larm[-1][2]+.03,)],22*up,'#ecdc35',.10)

        # 2026-12-27 사용자: "몸이 분리됐어 자연스럽게 곡선으로 이어지게".
        # 몸통과 머리를 따로 그리는 방식 폐기. 방석 쪽 허리에서 원호를 따라
        # 부드럽게 90도 휘었다가 책상 위로 뻗는 하나의 연속된 표면이다.
        # 윗면-등 사이에 단면 경계나 수평 먹선을 넣지 않는다.
        # 허리를 펴면(up) 휘는 각도 bend가 90도 → 0도가 되고, 길게 뻗은 몸이 제 키로 돌아온다.
        cz = .695+lift
        arc_len = .245*math.pi/2
        length = (arc_len + .45)*(1-.42*up)
        bend = math.pi/2*(1-up)-back
        if abs(bend)<1e-4: bend=1e-4
        radius = arc_len/bend

        def surface(t,u,v=0.):
            """t: 허리→머리, u: 가로, v: 등에서 안쪽 면으로. 이웃 면이 같은 좌표를 공유."""
            dist=max(0.,min(1.,t))*length
            thickness=.188
            a=min(dist,arc_len)/radius; rest=max(0.,dist-arc_len)
            ny,nz=-math.cos(a),math.sin(a)                      # 등 바깥쪽 방향
            y=-.49+radius*(1-math.cos(a))+rest*math.sin(a)-thickness*v*ny
            z=cz+radius*math.sin(a)+rest*math.cos(a)-thickness*v*nz
            # 모서리가 직선 자처럼 딱딱하지 않게 작은 굴곡을 준다.
            # 중간에 갑자기 폭이 바뀌지 않고 원호에 맞춰 부드럽게 변화한다.
            w=.195+.020*t+.006*math.sin(2*math.pi*3.7*t)*math.sin(math.pi*t)
            bulge=(1-u*u)*(.012+.004*math.sin(6*math.pi*t))*(1-v)
            scallop=.0035*math.sin(3*math.pi*u+5*t)*math.sin(math.pi*t)
            return q(w*u,y+ny*(bulge+scallop),z+nz*(bulge+scallop))

        n=48
        ts=[i/n for i in range(n+1)]
        us=[-1+2*i/16 for i in range(17)]
        L=[surface(t,-1) for t in ts]
        R=[surface(t,1) for t in ts]
        I=[surface(t,1,1) for t in ts]
        # 오른쪽 옆면과 등/윗면은 서로 맞닿는 한 경계만 공유한다.
        # 몸 중간에 별도의 경계를 그리지 않으므로 상체가 이어져 보인다.
        side_outline=R+list(reversed(I))
        outer_outline=L+[surface(1,u) for u in us[1:-1]]+list(reversed(R))+[surface(0,u) for u in reversed(us[1:-1])]

        def paint_sheet(outline, stops, pores, point):
            """면 전체를 한 번 칠한 뒤, 같은 곡면 좌표에 구멍을 배치한다."""
            pp=b.proj(outline)
            top=min(y for _,y in pp); bottom=max(y for _,y in pp)
            c.save(); path(outline); c.clip()
            shade=cairo.LinearGradient(0,top,0,bottom)
            for t,r,g,bb in stops: shade.add_color_stop_rgb(t,r,g,bb)
            c.set_source(shade); c.paint()
            for t,u,rt,ru,fill in pores:
                pts=[]
                for i in range(32):
                    a=2*math.pi*i/32
                    wobble=1+.065*math.sin(3*a+.7)+.035*math.cos(5*a)
                    pts.append(point(t+rt*math.sin(a)*wobble,u+ru*math.cos(a)*wobble))
                path(pts); color(fill); c.fill()
            c.restore()
            path(outline); color(ink); c.set_line_width(2.4); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()

        # 안쪽 옆면의 올리브색 구멍과 은은한 음영. 한 장이므로 꺾이는 점에도 선이 없다.
        paint_sheet(side_outline,[(0,.74,.77,.28),(.6,.64,.70,.26),(1,.62,.66,.24)],
                    [(.26,.45,.042,.16,'#768b31'),(.48,.62,.04,.20,'#7c8f32'),
                     (.68,.4,.047,.21,'#778b2f'),(.91,.62,.032,.20,'#77882c')],
                    lambda t,v:surface(t,1,v))

        # 참고 사진의 노란색과 올리브색 구멍을 곡면에 직접 그린다.
        # 등에서 정수리까지 동일한 색/조명/구멍 크기. 수평 상판과 세로 허리 사이
        # 별도 사각형 투영이나 절단선을 만들지 않아 한 덩어리로 보인다.
        paint_sheet(outer_outline,[(0,.94,.88,.15),(.42,.93,.86,.16),
                                   (.77,.89,.83,.17),(1,.84,.79,.18)],
                    [(.14,-.52,.031,.16,'#9ba438'),(.22,.26,.04,.21,'#97a13a'),
                     (.36,-.48,.039,.18,'#99a238'),(.43,.48,.046,.22,'#8e9b37'),
                     (.53,.02,.026,.12,'#a4a740'),(.63,-.61,.029,.15,'#939e35'),
                     (.73,.34,.043,.22,'#8f9c36'),(.84,-.27,.036,.18,'#98a13a'),
                     (.92,.68,.026,.14,'#9da53a')],
                    lambda t,u:surface(t,u))

        # 몸 옆의 짧은 흰 소매와 노란 팔. 연필을 잡은 손에 물리적으로 이어지게 한다. 일어서면 연필을 번쩍 든다.
        sleeve=move([(.208,-.16,.875),(.228,-.105,.905),(.254,-.065,.864),(.247,-.068,.807),(.217,-.115,.793),(.207,-.158,.817)],
                    [(.205,-.46,.93+lift),(.228,-.43,.965+lift),(.262,-.40,.935+lift),(.262,-.38,.885+lift),(.222,-.39,.862+lift),(.205,-.44,.875+lift)])
        solid(sleeve,'#fff6e0','#716b41',2.1)
        arm=move([(.238,-.073,.822),(.265,-.012,.77),(.293,.055,.769),(.293,.118,.83)],
                 [(.25,-.40,.91+lift),(.30,-.40,.90+lift),(.345,-.40,.95+lift),(.355,-.40,1.06+lift)])
        b.stroke(arm,13,'#5b512b',.08); b.stroke(arm,9.2,'#ecdc35',.08)
        hx,hy,ht,hb=[m+(n-m)*up for m,n in zip((.293,.118,.934,.747),(.355,-.40,1.16+lift,.985+lift))]
        prop([(0,57),(40,57),(40,97),(35,102),(39,123),(32,159),(0,159)],
             (0,57,40,159),hx,hy,.064,ht,hb,True)
    finally:
        b.r.setstate(st)
