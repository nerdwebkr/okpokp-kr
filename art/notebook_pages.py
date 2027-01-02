# 친구들 그림 공책의 속지와 스프링 (2027-01-02 사용자 "공책 내지 이 사진으로 바꿔줘 … 첫번째 사진은 휴대폰, 두번째 사진 공책 검정 테두리 뺀 게 컴퓨터")
# 사용자가 준 사진(art/notebook_page_pc.png, art/notebook_page_phone.png. 이 PC에만 보관)에서 종이와 스프링을 따로 오려 dist/notebook-*.webp로 만든다. 자리는 notebook.css
#   컴퓨터: -l, -r = 어두운 겉표지를 뺀 왼쪽·오른쪽 종이, -ring = 가운데 스프링
#   휴대폰: -one = 겉표지와 종이, -leaf = 종이만(넘어가는 장), -coil = 왼쪽 스프링. -one-w, -leaf-w = 가로로 눕힌 휴대폰용(무늬 없는 가운데만 늘림)
# 실행: uv run --no-project --with opencv-python-headless --with scipy --with numpy python art/notebook_pages.py
import cv2, numpy as np
from pathlib import Path
from scipy.ndimage import percentile_filter, gaussian_filter1d
here = Path(__file__).resolve().parent
read = lambda n: cv2.imdecode(np.fromfile(here / n, np.uint8), cv2.IMREAD_COLOR).astype(np.float32)
K = 3
def save(name, rgb, a, q=94):
    cv2.imencode(".webp", np.dstack([rgb, a * 255]).clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(here.parent / "dist" / f"notebook-{name}.webp"); print(name, rgb.shape[1], rgb.shape[0])
def shape(size, quad, r, square=None):                # 모서리가 둥근 종이 모양 (K배, 부드러운 가장자리). square = 둥글게 하지 않을 세로 띠(x0, x1)
    S = 2; h, w = size; n = K * S; pad = 20 * n; m = np.zeros((h * n + 2 * pad, w * n + 2 * pad), np.uint8); cv2.fillPoly(m, [np.round(np.float32(quad) * n + pad).astype(np.int32)], 255)
    far = lambda v: cv2.distanceTransform(v, cv2.DIST_L2, cv2.DIST_MASK_PRECISE); core = np.uint8(far(m) > r * n) * 255; o = np.uint8(far(255 - core) <= r * n) * 255     # 안으로 r만큼 줄였다가 다시 r만큼 키우면 모서리가 둥글다
    if square: a, b = (int(v * n + pad) for v in square); o[:, a:b] = m[:, a:b]
    o = o[pad:-pad, pad:-pad]; return cv2.resize(o, (w * K, h * K), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def spread(im, ok, s=2.0):                            # ok가 아닌 곳을 둘레의 색으로 채운다 (종이 가장자리에 겉표지 색이 비치지 않게)
    out = im.copy(); done = ok.copy()
    for k in range(7):
        w = cv2.GaussianBlur(done.astype(np.float32), (0, 0), s * 1.6 ** k); f = cv2.GaussianBlur(im * done[..., None], (0, 0), s * 1.6 ** k) / np.maximum(w, 1e-4)[..., None]; new = ~done & (w > .02); out[new] = f[new]; im = out; done = done | new
    return out
big = lambda im: cv2.resize(im, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
def coil(im, cols, rows, tall, pct, lo, hi, live):   # 스프링이 있는 자리 → 스프링을 지운 사진, 스프링만의 투명도와 색(K배)
    (x0, x1), (y0, y1) = cols, rows; s = im[y0:y1, x0:x1]; bg = np.stack([percentile_filter(s[..., c], pct, size=(tall, 1)) for c in range(3)], -1); bg = gaussian_filter1d(bg, 6, axis=0)
    S, B = big(s), big(bg); d = np.abs(S - B).max(-1); a = ((d - lo) / (hi - lo)).clip(0, 1); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5)))                  # 철사의 반짝이는 가운데가 비치지 않게
    a *= cv2.GaussianBlur(cv2.dilate((cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5))) > .5).astype(np.float32), np.ones((15, 15))), (0, 0), 2)                                  # 점처럼 흩어진 얼룩은 버린다
    a[:(live[0] - y0) * K] = 0; a[(live[1] - y0) * K:] = 0                # live = 첫 고리부터 끝 고리까지
    c = ((S - B * (1 - a[..., None])) / np.maximum(a, .2)[..., None]).clip(0, 255); hide = cv2.GaussianBlur(cv2.dilate((a > .03).astype(np.float32), np.ones((9, 9))), (0, 0), 2.5)[..., None]
    flat = big(im); flat[y0 * K:y1 * K, x0 * K:x1 * K] = S * (1 - hide) + B * hide; return flat, a, c
def ring(name, a, c, rows, box):                      # rows = a가 시작하는 y, box = 공책의 위아래
    A, C = (np.zeros(((box[1] - box[0]) * K, a.shape[1]) + n, np.float32) for n in ((), (3,))); y = (rows - box[0]) * K; A[y:y + len(a)] = a; C[y:y + len(a)] = c; C = C + .3 * (C - cv2.GaussianBlur(C, (0, 0), 2)); save(name, C * (A[..., None] > 0), A, 90)

# ── 컴퓨터 ── 펼친 공책 = x 72~673, y 38~440, 가운데 372.5
im = read("notebook_page_pc.png"); X0, X1, Y0, Y1, C = 72, 673, 38, 440, 372.5
flat, a, c = coil(im, (336, 410), (44, 430), 61, 62, 8, 60, (45, 429))
# 겉표지가 보이던 틈(x 367~380)의 철사는 겉표지 색이 섞여 있어서, 양옆 종이 위의 철사를 이어서 그린다. 고리마다 양쪽 높이 차이(shift)를 재서 비스듬히 잇는다
p, q = (365 - 336) * K, (382 - 336) * K; L, R = a[:, p - 3:p].mean(1), a[:, q:q + 3].mean(1); Lc, Rc = c[:, p - 3:p].mean(1), c[:, q:q + 3].mean(1); ys = np.arange(len(a), dtype=np.float32); mid = [(54 + 30.1 * i - 44) * K for i in range(13)]
shift = []
for m in mid: w = np.arange(max(0, int(m) - 42), min(len(a), int(m) + 42)); shift.append(max(range(-9, 10), key=lambda d: (L[w] * np.interp(w + d, ys, R)).sum()))
sh = np.interp(ys, mid, shift)
for x in range(p, q):
    u = (x - p) / (q - p); f = lambda v, d: np.interp(ys + d, ys, v); al, ar = f(L, -sh * u), f(R, sh * (1 - u)); a[:, x] = al * (1 - u) + ar * u
    for k in range(3): c[:, x, k] = (f(Lc[:, k], -sh * u) * al * (1 - u) + f(Rc[:, k], sh * (1 - u)) * ar * u) / np.maximum(a[:, x], .02)
ring("ring", a, c, 44, (Y0, Y1))
def page(name, quad, sq, box):
    m = shape(im.shape[:2], quad, 14, sq); ok = cv2.erode(m, np.ones((3, 3)), iterations=2 * K) > .99; p = spread(flat, ok); x0, x1 = (round(v * K) for v in box); s = np.s_[Y0 * K:Y1 * K, x0:x1]; save(name, p[s], m[s])
page("l", [(73.4, 39), (368.4, 39), (368.6, 438.8), (74.2, 438.8)], (350, 372), (X0, C)); page("r", [(377.3, 39.4), (671.6, 38.8), (672.4, 437), (379, 438.2)], (374, 395), (C, X1))

# ── 휴대폰 ── 공책 = 겉표지 x 44~627, y 73~901. 스프링은 왼쪽으로 30px 넘어간다
im = read("notebook_page_phone.png"); X0, X1, Y0, Y1 = 44, 627, 73, 901
flat, a, c = coil(im, (8, 108), (78, 897), 101, 70, 8, 75, (100, 875)); ring("coil", a[:, 6 * K:], c[:, 6 * K:], 78, (Y0, Y1))
cover = shape(im.shape[:2], [(46.6, 75.3), (625.3, 74), (625.6, 899.2), (46, 899.2)], 18); leaf = shape(im.shape[:2], [(55.5, 89.8), (608.3, 90.2), (607.6, 893), (55, 892.4)], 17)
ok = cv2.erode(cover, np.ones((3, 3)), iterations=2 * K) > .99; whole = spread(flat, ok); ok = cv2.erode(leaf, np.ones((3, 3)), iterations=2 * K) > .99; sheet = spread(flat, ok)
s = np.s_[Y0 * K:Y1 * K, X0 * K:X1 * K]
def wide(v, more=640):                                # 가운데(무늬 없는 곳)만 가로로 늘림
    p, q = 130 * K, 500 * K; return np.concatenate([v[:, :p], cv2.resize(v[:, p:q], (q - p + more * K, v.shape[0]), interpolation=cv2.INTER_LINEAR), v[:, q:]], 1)
for n, v, m in (("one", whole, cover), ("leaf", sheet, leaf)):
    save(n, v[s], m[s]); w, k = wide(np.dstack([v[s], m[s]])), 2 / 3; w = cv2.resize(w, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); save(n + "-w", w[..., :3], w[..., 3])
