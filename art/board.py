# 전자칠판 그림 만들기: 사용자가 준 전자칠판 사진(board_photo.png)의 테두리·아래 도구줄은 그대로 쓰고, 화면 안은 하얗게 비운 뒤 수학 내용을 적어 ../dist/board.webp로 저장
# 2026-12-28 사용자 "우리 칠판 이 전자칠판 사진으로 바꿔주라. 배경은 하얗게 놔두고 안에 내용들은 수학 내용으로 ... 크기도 지금이랑 같게"
# 실행: art 폴더에서 python board.py (pillow, playwright 필요. 크롬 위치는 환경변수 CHROME)
# 왼쪽 그래프는 여기 없고 index.html의 #chalk svg에 있다. 자리는 room.js의 POS.ebd(칠판 전체)와 POS.board(화면 안쪽).
import base64, io, os
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
W, H, K = 597, 303, 3                                  # 교실 그림(폭 2240)에서 차지하는 크기, K배로 크게 저장해 확대해도 선명하게
X0, Y0, X1, Y1 = 267, 55, 938, 461                     # 사진 속 칠판 바깥 테두리
IX0, IY0, IX1, IY1 = 281, 69, 924, 430                 # 사진 속 하얀 화면
im = Image.open("board_photo.png").convert("RGB"); s = H * K / (Y1 - Y0); PW, PH = W * K, H * K
def cut(box): a = im.crop(box); return a.resize((round(a.width * s), round(a.height * s)), Image.LANCZOS)
out = Image.new("RGB", (PW, PH), "#1a1d26")
# 테두리: 지금 칠판이 사진보다 옆으로 길어서, 모서리·상표·단자는 비율 그대로 두고 민무늬 부분만 늘림
def row(y0, y1, keep):
    """keep: (사진 x0, x1, 놓을 자리: 0=왼쪽 끝, .5=가운데, 1=오른쪽 끝) 사이사이는 늘려서 채움"""
    h = round((y1 - y0) * s); y = round((y0 - Y0) * s); prev = 0
    for i, (a, b, at) in enumerate(keep):
        p = cut((a, y0, b, y1)); x = round((PW - p.width) * at)
        if i: g = keep[i - 1][1]; out.paste(im.crop((g - 1, y0, a + 1, y1)).resize((x - prev, h), Image.LANCZOS), (prev, y))
        out.paste(p, (x, y)); prev = x + p.width
row(Y0, IY0, [(X0, 300, 0), (905, X1, 1)])
row(IY1, Y1, [(X0, 400, 0), (425, 775, .5), (800, X1, 1)])
for a, b, x in ((X0, IX0, 0), (IX1, X1, PW - round((X1 - IX1) * s))): out.paste(cut((a, IY0 - 1, b, IY1 + 1)), (x, round((IY0 - 1 - Y0) * s)))
# 화면: 하얗게. 도구줄은 회색빛 바탕을 흰색으로 밝혀서 세 묶음을 왼쪽·가운데·오른쪽에
l, t, r, d = round((IX0 - X0) * s), round((IY0 - Y0) * s), PW - round((X1 - IX1) * s), round((IY1 - Y0) * s)
out.paste("#fbfcfc", (l, t, r, d))
TY0, TY1 = 402, 429
for a, b, at in ((284, 362, 0), (476, 708, .5), (820, 917, 1)):
    p = cut((a, TY0, b, TY1)); p = Image.merge("RGB", [c.point(lambda v, m=m, w=w: min(w, round(v * w / m))) for c, m, w in zip(p.split(), (203, 214, 218), (251, 252, 252))])
    out.paste(p, (round(l + 6 + (r - l - 12 - p.width) * at), round((TY0 - Y0) * s)))
buf = io.BytesIO(); out.save(buf, "PNG"); src = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
# 수학 내용: 그래프(포물선과 직선)에 맞춰 두 그래프 사이 넓이, 오른쪽에는 사진에 있던 구
AL = '<tspan font-family="Segoe Print" font-weight="400" font-size=".8em">α</tspan>'   # Ink Free의 α는 a와 똑같이 생겨서 이것만 다른 글씨체
def T(x, y, t, size=19, extra=""): return f'<text x="{x}" y="{y}" font-size="{size}" {extra}>{t}</text>'
sup = lambda t: f'<tspan dy="-6" font-size="12">{t}</tspan><tspan dy="6" dx="4" font-size="1"> </tspan>'
BLUE, RED = "#2c6d9e", "#c5463b"
body = "".join([
    # 그래프 이름표 (그래프는 #chalk svg)
    T(229, 209, "x", 14), T(84, 60, "y", 14), T(85, 208, "O", 13), T(150, 210, AL, 14), T(182, 210, "β", 14),
    T(168, 58, "y=f(x)", 14, f'fill="{BLUE}"'), T(222, 100, "y=g(x)", 14, f'fill="{RED}"'),
    # 가운데: 이차함수와 넓이
    T(290, 50, f"f(x) = ax{sup('2')}+ bx + c", 20),
    T(290, 108, "S =", 20), '<path d="M335 82Q329 76 327 86L323 114Q321 124 315 118"/>', T(335, 84, "β", 12), T(326, 124, AL, 13),
    T(343, 108, "{g(x) − f(x)} dx", 20),
    T(306, 163, "=", 20), '<path d="M326 157Q338 155 349 157"/>', T(328, 151, "|a|", 16), T(333, 175, "6", 17), T(356, 163, f"(β − {AL}){sup('3')}", 20),
    f'<path stroke="{RED}" stroke-width="2" d="M303 185Q360 181 428 184"/>',
    T(290, 219, f"D = b{sup('2')}− 4ac", 19),
    # 오른쪽: 구의 부피
    '<circle cx="520" cy="62" r="36"/><path d="M484 62A36 15 0 0 0 556 62"/><path stroke-dasharray="3 3" d="M484 62A36 15 0 0 1 556 62"/><path stroke-dasharray="3 3" d="M520 62H556"/><circle cx="520" cy="62" r="1.4" fill="#22262b"/>', T(533, 59, "r", 12),
    T(474, 142, "V =", 18), '<path d="M509 136Q515 135 521 136"/>', T(510, 131, "4", 14), T(510, 151, "3", 14), T(525, 142, f"πr{sup('3')}", 18),
    T(474, 184, f"S = 4πr{sup('2')}", 18),
])
page = f'''<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block">
<image href="{src}" width="{W}" height="{H}"/><g fill="none" stroke="#22262b" stroke-width="1.5" stroke-linecap="round"><g style="font-family:'Ink Free','Segoe Print'" font-weight="700">
<style>text{{stroke:none;white-space:pre}}text:not([fill]){{fill:#22262b}}</style><g transform="translate(8 0)">{body}</g></g></g></svg>'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=K); pg.set_content(page); pg.wait_for_timeout(300)
    shot = pg.screenshot(); b.close()
Image.open(io.BytesIO(shot)).convert("RGB").save("../dist/board.webp", lossless=True, method=6)
