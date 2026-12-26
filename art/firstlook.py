# 첫 화면(우주)을 바로 띄우기 위한 작은 그림 만들기. 원본 화질은 그대로 두고, 먼저 보여 줄 작은 그림만 따로 만든다.
# 2026-12-22 사용자 "행성 바로 뜨게 할 방법 없어?"  실행: art 폴더에서 python firstlook.py (globe.webp를 다시 만들었거나 planetcut.py를 돌렸으면 꼭 실행)
import re
from PIL import Image
D = "../dist/"
Image.open(D + "globe.webp").convert("RGB").resize((2048, 512), Image.LANCZOS).save(D + "globe-s.webp", quality=85, method=6)   # 공: 작은 것 → 도착하면 8K로 바뀜
hq = Image.open(D + "solar-system-hq.png").convert("RGB")
hq.save(D + "solar-system-hq.webp", lossless=True, quality=100, method=6)                                  # 행성 원본: 픽셀은 똑같고 용량만 작음
# 행성 자리: index.html에 적힌 자리(%) 그대로 놓아서 원본이 와도 움직이지 않게. 나머지는 투명 (공이 이 그림 뒤에 있어서, 까맣게 칠하면 공이 가려짐)
W, H = 1200, 561
s = Image.new("RGBA", (W, H))
num = r"left:(-?[\d.]+)%;top:(-?[\d.]+)%;width:([\d.]+)%;height:([\d.]+)%"
spots = re.findall(r'<div class="planet" style="' + num + r'[^"]*"><img[^>]*style="' + num, open(D + "index.html", encoding="utf8").read())
assert len(spots) == 8, len(spots)
# 2026-12-26 행성을 끌어 옮길 수 있게 되면서, 태양 말고는 검은 배경을 뺀 그림(planetcut.py가 만든 solar-system-cut.webp)에서 가져옴
cut = Image.open(D + "solar-system-cut.webp").convert("RGBA")
for i, v in enumerate(spots):
    src = hq if i == 0 else cut
    l, t, w, h, il, it, iw, ih = [float(x) / 100 for x in v]
    x0, y0, x1, y1 = round(l * W), round(t * H), round((l + w) * W), round((t + h) * H)
    a, b = src.size; box = (-il / iw * a, -it / ih * b, (1 - il) / iw * a, (1 - it) / ih * b)                # 원본에서 잘라 올 부분
    s.paste(src.resize((x1 - x0, y1 - y0), Image.LANCZOS, box=(max(0, box[0]), max(0, box[1]), min(a, box[2]), min(b, box[3]))), (x0, y0))
s.save(D + "solar-system-s.webp", quality=80, method=6)                                                     # 행성: 원본이 오기 전 바탕
