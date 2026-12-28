# 2026-12-28 사용자 "커서를 얹으면 ... 스폰지밥이 벌떡 일어나지는 애니메이션을 넣어줘"
# 만드는 것 두 장 (draw360.py 다음에 실행):
#   dist/front.webp        = 스폰지밥만 뺀 앞 책상 층
#   dist/front-sponge.webp = 스폰지밥 동작 N장을 가로로 이은 그림. 0번이 엎드린 원래 모습이고 의자에 가린 부분은 이미 빠져 있다
# 자리(BOX)를 바꾸면 끝에 출력되는 값을 room.js POS.sponge에 넣고, N을 바꾸면 index.html #spongeBody의 숫자도 맞춘다.
import math, sys, cv2, numpy as np, student_photo
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from classroom import draw_classroom, F, STRIP
N, BOX = 12, (1020, 790, 1540, 1600)     # 벽 그림(3208×2000)에서 자를 자리: 왼쪽, 위, 오른쪽, 아래
def pose(i):
    t = i/(N-1); k = min(1, t/.62); up = 1-(1-k)**2.2                              # 허리를 빠르게 편다
    h = max(0, (t-.12)/.88); w = max(0, (t-.45)/.55)
    return up, .17*math.sin(math.pi*h)**1.2 if 0 < h < 1 else 0., .10*math.sin(math.pi*w) if 0 < w < 1 else 0.   # 폴짝, 살짝 젖힘
def layer(p):                            # 앞 책상 층을 앞벽 그림으로 펴기 (draw360.py face()의 yaw=0과 같은 계산)
    student_photo.SPONGE_POSE = p; _, b = draw_classroom(); H, W = b.s.get_height(), b.s.get_width()
    a = np.ndarray((H, W, 4), np.uint8, bytes(b.s.get_data()))
    u, v = np.meshgrid(np.arange(3208)+.5-1604, np.arange(2000)+.5-1000); u, v = u.astype(np.float32), v.astype(np.float32)
    x = (np.arctan(u/F)*F+STRIP/2) % STRIP; y = v/np.hypot(u, F)*F+H/2
    return cv2.remap(np.concatenate([a, a[:, :8]], 1), (x-.5).astype(np.float32), (y-.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def un(a): m = a[..., 3:]/255.; c = np.where(m > 0, np.minimum(255, a[..., :3]/np.maximum(m, 1e-3)), 0).astype(np.uint8); return Image.fromarray(np.dstack([c[..., ::-1], a[..., 3]]))
if __name__ == '__main__':
    O = sys.argv[1] if len(sys.argv) > 1 else '../dist/'; x0, y0, x1, y1 = BOX; sheet = Image.new('RGBA', ((x1-x0)*N, y1-y0))
    with ProcessPoolExecutor(4) as ex: none, *frames = ex.map(layer, [None]+[pose(i) for i in range(N)])
    un(none).save(O+'front.webp', lossless=True, method=4)
    for i, a in enumerate(frames):
        d = np.abs(a.astype(int)-none).max(-1) > 0; ys, xs = np.where(d); at = (xs.min(), ys.min(), xs.max(), ys.max())
        assert at[0] > x0 and at[1] > y0 and at[2] < x1-1 and at[3] < y1-1, ('BOX 밖으로 나감', i, at)
        c = a.copy(); c[~d] = 0; sheet.paste(un(c).crop(BOX), ((x1-x0)*i, 0))
    sheet.save(O+'front-sponge.webp', lossless=True, method=4)
    print('room.js POS.sponge =', [round(v, 3) for v in ((x0-484)/22.4, (y0-361)/12.6, (x1-x0)/22.4, (y1-y0)/12.6)])
