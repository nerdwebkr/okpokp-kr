# 강의실 정면을 찍어서 frontshot.png로 저장 (globe.py가 공 앞면에 붙여 씀)
# 먼저 다른 터미널에서: cd dist 다음에 python3 -m http.server 3000
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)   # 크롬 위치를 직접 알려 줄 때만 CHROME 사용
    pg = b.new_page(viewport={"width": 2240, "height": 1260})                 # 그림 원본과 같은 크기여야 함
    pg.goto(os.environ.get("CLASSROOM_URL", "http://localhost:3000"), wait_until="domcontentloaded")
    pg.wait_for_timeout(1000); pg.evaluate("letIn()")                         # 우주와 모래시계 건너뛰기
    pg.wait_for_timeout(1500); pg.evaluate("document.getElementById('guide').style.display='none'; location.hash='room'")            # 강의실로
    pg.wait_for_timeout(3000)
    # 2026-12-21: 화면을 확대해도 공의 원본 투영은 눈높이·배율 1을 유지한다.
    pg.evaluate('document.getElementById("world").classList.remove("move"); document.getElementById("world").style.transform="translate(0px,0px) scale(1)"')
    # 2026-12-27: PC 화면을 멀리서 보게 바꾼 뒤(room.js FAR)로 그림이 화면보다 작아지고 다가가는 움직임도 생겨서, 찍을 때만 움직임을 끄고 그림 폭을 원본 크기(2240)로 맞춘다. 안 맞추면 공에서 의자가 두 겹으로 보임
    pg.evaluate('(()=>{const s=document.getElementById("world").style; s.transition="none"; s.width="2240px"; s.height="1260px"; s.setProperty("--u","22.4px")})()')
    pg.add_style_tag(content=".turn,#menu,#proj i{display:none!important}")   # 화살표·메뉴와 깜빡이는 불은 빼고
    pg.wait_for_timeout(300); pg.screenshot(path="frontshot.png"); b.close()
