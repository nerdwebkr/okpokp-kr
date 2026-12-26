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
