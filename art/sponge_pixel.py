"""바닷속 달리기의 픽셀 그림과 글꼴 (2026-12-29 사용자 "GAME OVER 문구는 사진에서 크롭, 하트도 사진 하트로, 폰트도 그 폰트처럼 다")
사용자가 준 사진 art/gameover_photo.png(로컬 보관)는 작아서 그대로 오리면 흐리다. 사진 속 도트 한 칸(2.446px)마다 색을 하나씩 읽어 같은 그림을 또렷하게 다시 찍는다.
  dist/sponge-gameover.png  GAME OVER
  dist/sponge-hearts.png    하트: 꽉 참 | 반 | 빈
  dist/sponge-medals.png    금 1 | 은 2 | 동 3 (사진에 없어 같은 도트로 새로 그림)
  dist/sponge-pixel.woff2   한글 픽셀 글꼴 Galmuri11 Bold(OFL 1.1). 굵은 글꼴에 없는 수학 기호는 Galmuri11 보통 글꼴을 한 칸 두껍게 해서 넣음
실행: uv run --no-project --with pillow --with numpy --with fonttools --with brotli python art/sponge_pixel.py <Galmuri11-Bold.ttf> <Galmuri11.ttf>
글꼴 원본: https://cdn.jsdelivr.net/npm/galmuri/dist/
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
ART = Path(__file__).parent; DIST = ART.parent / "dist"; P = 2.446; K = 10
photo = Image.open(ART / "gameover_photo.png").convert("RGB"); big = np.asarray(photo.resize((photo.width * K, photo.height * K), Image.LANCZOS)).astype(float)

def cells(ox, oy, nx, ny):                       # 도트 한 칸의 가운데 색
    r = .22 * P * K; at = lambda o, i: (o + (i + .5) * P) * K
    return np.array([[np.median(big[int(at(oy, j) - r):int(at(oy, j) + r) + 1, int(at(ox, i) - r):int(at(ox, i) + r) + 1].reshape(-1, 3), axis=0) for i in range(nx)] for j in range(ny)])
def snap(a, colors):                             # 가장 가까운 물감 하나로. 파란 하늘이면 투명
    c = np.array(colors, float); out = np.zeros(a.shape[:2] + (4,), np.uint8); k = ((a[:, :, None] - c) ** 2).sum(-1).argmin(-1)
    out[..., :3] = c[k]; out[..., 3] = np.where((a[..., 2] > a[..., 0] + 60) & (a[..., 2] > 120), 0, 255); return out
def save(a, name, k): Image.fromarray(a, "RGBA").resize((a.shape[1] * k, a.shape[0] * k), Image.NEAREST).quantize(64).save(DIST / name, optimize=True)

INK = (16, 12, 30)
over = snap(cells(139.35 - P, 83.21 - P, 136, 19), [INK, (238, 178, 52), (255, 212, 128), (226, 117, 32), (160, 48, 38)])
ys, xs = np.nonzero(over[..., 3]); over = over[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
stray = (over[..., :3] == (255, 212, 128)).all(-1); stray[7] = False; over[stray, :3] = (238, 178, 52); save   # 밝은 줄은 가운데 한 줄뿐, 나머지는 사진 번짐(over, "sponge-gameover.png", 12)

h = np.mean([cells(236 - P + 13 * i * P, 36.71 - P, 13, 12) for i in range(3)], axis=0); h = (h + 0)[1:, 1:12]
full = snap(h, [INK, (255, 236, 240), (240, 150, 170), (222, 16, 32), (180, 14, 26), (128, 16, 20)])
e = cells(236 - P + 13 * 3 * P, 36.71 - P, 13, 12)[1:, 1:12]; line = full[..., 3] > 0
empty = np.zeros_like(full); edge = line & (np.abs(full[..., :3].astype(int) - INK).sum(-1) == 0); empty[line] = (255, 255, 255, 80); empty[edge] = INK + (255,)   # 빈 하트 속은 어두운 바다에서도 보이게 살짝 희게
half = empty.copy(); half[:, :6] = full[:, :6]
gap = np.zeros((full.shape[0], 1, 4), np.uint8); save(np.concatenate([full, gap, half, gap, empty, gap], 1), "sponge-hearts.png", 16)

DIGIT = ["..##..,.###..,..##..,..##..,..##..,..##..,.####.", ".####.,##..##,....##,..###.,.##...,##....,######", ".####.,##..##,....##,..###.,....##,##..##,.####."]
METAL = [((255, 205, 46), (255, 240, 150), (206, 134, 14)), ((205, 214, 224), (250, 252, 255), (134, 148, 166)), ((222, 142, 78), (250, 196, 142), (156, 84, 36))]
def medal(n):
    a = np.zeros((20, 16, 4), np.uint8); base, light, dark = METAL[n]
    for y in range(7):                           # 리본: 위에서 안쪽으로 모이는 두 줄
        for x0, c in ((1 + y // 2, (214, 40, 52)), (10 - y // 2, (52, 104, 196))):
            a[y, x0:x0 + 5] = INK + (255,); a[y, x0 + 1:x0 + 4] = c + (255,)
    a[0, 1:6] = a[0, 10:15] = INK + (255,)
    for y in range(5, 20):
        for x in range(15):
            d = np.hypot(x - 7, y - 12)
            if d < 7.6: a[y, x] = (INK if d >= 6.6 else (dark if x + y > 19 else light) if d >= 5.5 else base) + (255,)
    for j, row in enumerate(DIGIT[n].split(",")):
        for i, c in enumerate(row):
            if c == "#": a[9 + j, 4 + i] = INK + (255,)
    return a
save(np.concatenate([medal(i) for i in range(3)], 1), "sponge-medals.png", 12)

if len(sys.argv) > 2:
    from fontTools.ttLib import TTFont
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools import subset
    bold, thin = TTFont(sys.argv[1]), TTFont(sys.argv[2]); have, src, gs = bold.getBestCmap(), thin.getBestCmap(), thin.getGlyphSet()
    want = set(range(0x20, 0x17F)) | set(range(0x391, 0x3CA)) | set(range(0x2010, 0x2070)) | set(range(0x2070, 0x209F)) | set(range(0x2150, 0x2200)) | set(range(0x2200, 0x2300)) | set(range(0x25A0, 0x2670)) | set(range(0x3000, 0x3020)) | set(range(0x3131, 0x3190)) | set(range(0xAC00, 0xD7A4))
    order = bold.getGlyphOrder()
    def put(code, name, shift=0):                # 보통 글꼴의 기호를 오른쪽으로 한 칸 겹쳐 두껍게
        new = f"sg{code:04X}"; pen = TTGlyphPen(None)
        for dx, dy in ((0, 0), (100, 0)) + (((0, 100), (100, 100)) if code == 0x2212 else ()): gs[name].draw(TransformPen(pen, (1, 0, 0, 1, dx, shift + dy)))   # 빼기는 위로도 한 칸
        order.append(new); bold["glyf"][new] = pen.glyph(); bold["hmtx"][new] = (thin["hmtx"][name][0] + 100, 0)
        for t in bold["cmap"].tables:
            if t.isUnicode() and t.format in (4, 12): t.cmap[code] = new
    for c in sorted(want - set(have)):
        if c in src: put(c, src[c])
    put(0x2218, src[0xB0], -400)                 # 합성함수 ∘ = 도(°)를 가운데로
    bold.setGlyphOrder(order); o = subset.Options(); o.flavor = "woff2"; o.layout_features = []; o.name_IDs = [0, 13, 14]; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=want | {0x2218}); s.subset(bold); bold.flavor = "woff2"; bold.save(DIST / "sponge-pixel.woff2")
for f in ("sponge-gameover.png", "sponge-hearts.png", "sponge-medals.png", "sponge-pixel.woff2"): print(f, (DIST / f).stat().st_size, Image.open(DIST / f).size if f.endswith("png") else "")
