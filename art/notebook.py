# 친구들 그림 공책의 표지 (2027-01-02 사용자 "두번째 사진의 아래 공책이 먼저 뜨고")
# 사용자가 준 사진(art/notebook_photo.png, 이 PC에만 보관)의 아래쪽 호머 공책 표지를 반듯하게 펴서 dist/notebook-cover.webp로 만든다.
# 사진 속 표지가 폭 140px뿐이라 6배로 키우면서 계단 모양과 압축 얼룩을 다듬는다. 스프링은 notebook.css가 그린다
import cv2, numpy as np
from pathlib import Path
here = Path(__file__).resolve().parent
im = cv2.imdecode(np.fromfile(here / "notebook_photo.png", np.uint8), cv2.IMREAD_COLOR)
K, W, H = 8, 880, 1240
big = cv2.resize(im[405:665, 70:275], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
at = lambda x, y: [(x - 70) * K, (y - 405) * K]
quad = np.float32([at(93.5, 449.5), at(229.5, 431.5), at(257, 626), at(122, 647)])          # 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래
out = cv2.warpPerspective(big, cv2.getPerspectiveTransform(quad, np.float32([[0, 0], [W, 0], [W, H], [0, H]])), (W, H), flags=cv2.INTER_CUBIC)
for _ in range(4): out = cv2.bilateralFilter(out, 15, 30, 9)                                    # 얼룩은 펴고 윤곽은 남긴다
soft = cv2.GaussianBlur(out, (0, 0), 5); out = cv2.addWeighted(out, 2.1, soft, -1.1, 0)
for _ in range(3): out = cv2.bilateralFilter(out, 11, 26, 6)
cv2.imencode(".webp", out, [cv2.IMWRITE_WEBP_QUALITY, 95])[1].tofile(here.parent / "dist" / "notebook-cover.webp")
