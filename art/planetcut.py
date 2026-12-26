# 행성 오려 내기: 행성 사진(solar-system-hq.png)의 검은 우주 배경을 투명하게 만든 그림을 만든다.
# 2026-12-26 사용자 "다른 행성들 클릭하거나 드래그해서 위치 아무곳에나 막 놓을 수 있도록"
# → 행성을 끌어서 공이나 태양 위에 올려도 검은 네모가 안 보이게. 픽셀 색은 원본 그대로, 투명도만 더한다.
# 실행: art 폴더에서 python planetcut.py → dist/solar-system-cut.webp (무손실). 그다음 python firstlook.py 로 작은 그림도 다시 만든다.
import re
from PIL import Image, ImageChops, ImageDraw, ImageFilter

D = "../dist/"
hq = Image.open(D + "solar-system-hq.png").convert("RGB")
A, B = hq.size
bright = hq.convert("HSV").split()[2]                                    # 밝기 = 가장 밝은 색 성분 (0~255)

# index.html에 적힌 행성 자리(%)를 원본 그림 위 자리(픽셀)로 바꾼다. 0번은 태양이라 그대로 둠
num = r"left:(-?[\d.]+)%;top:(-?[\d.]+)%;width:([\d.]+)%;height:([\d.]+)%"
spots = re.findall(r'<div class="planet" style="' + num + r'[^"]*"><img[^>]*style="' + num, open(D + "index.html", encoding="utf8").read())
assert len(spots) == 8, len(spots)

def ramp(lo, hi):                                                        # 밝기 lo 이하는 투명, hi 이상은 불투명, 사이는 부드럽게
    return bright.point(lambda v: 0 if v <= lo else 255 if v >= hi else round((v - lo) / (hi - lo) * 255))
soft, ring = ramp(10, 42), ramp(20, 60)                                  # 토성(ring)은 고리 사이 희미한 그늘이 얼룩처럼 남지 않게 조금 더 세게
half = lambda box: sum(bright.crop(box).get_flattened_data())            # 그 부분이 얼마나 밝은지
alpha = Image.new("L", (A, B), 0)
for i, v in enumerate(spots[1:], 1):
    l, t, w, h, il, it, iw, ih = [float(x) / 100 for x in v]
    x0, y0, x1, y1 = round(-il / iw * A), round(-it / ih * B), round((1 - il) / iw * A), round((1 - it) / ih * B)
    part = (ring if i == 5 else soft).crop((x0, y0, x1, y1))
    if i != 5:                                                           # 둥근 행성: 그늘진 쪽이 어두워도 구멍 나거나 깎이지 않게 원판 안은 꽉 채움 (5번 토성은 고리 사이가 실제로 비어 있어서 제외)
        on = part.point(lambda a: 255 if a >= 120 else 0)
        xs = [x for x in range(part.width) if on.crop((x, 0, x + 1, part.height)).getextrema()[1]]
        ys = [y for y in range(part.height) if on.crop((0, y, part.width, y + 1)).getextrema()[1]]
        r = max(xs[-1] - xs[0], ys[-1] - ys[0]) / 2                     # 밝은 쪽 지름이 진짜 지름에 가까움
        mx, my = (x0 + x1) // 2, (y0 + y1) // 2
        cx = xs[0] + r if half((x0, y0, mx, y1)) >= half((mx, y0, x1, y1)) else xs[-1] - r   # 밝은 쪽 끝에서 반지름만큼 들어간 곳이 가운데
        cy = ys[0] + r if half((x0, y0, x1, my)) >= half((x0, my, x1, y1)) else ys[-1] - r
        r -= .8
        disc = Image.new("L", part.size, 0); ImageDraw.Draw(disc).ellipse((cx - r, cy - r, cx + r + 1, cy + r + 1), fill=255)
        part = ImageChops.lighter(part, disc.filter(ImageFilter.GaussianBlur(.7)))
    alpha.paste(part, (x0, y0))

out = hq.convert("RGBA"); out.putalpha(alpha)
out.save(D + "solar-system-cut.webp", lossless=True, quality=100, method=6)
print("saved", out.size)
