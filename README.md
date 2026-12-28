# 오케이박의 수학교실 · 전체 프로젝트

2026-12-27 최종 교실·구체 인수인계판. HTML, CSS, JavaScript, 실제 사용 중인 모든 이미지와 그림 재생성 소스가 포함돼 있어.
**별도 빌드, npm 설치, 데이터베이스 없이 실행되는 정적 사이트야.**

## 가장 쉬운 실행 (Windows)

1. ZIP 파일의 압축을 전부 푼다.
2. `math-class-project` 폴더를 VS Code에서 연다.
3. Python 3가 설치되어 있으면 `start-windows.bat`를 더블클릭한다.
4. 브라우저가 자동으로 열리고 http://localhost:3000 에서 사이트가 실행된다.

VS Code 터미널에서 직접 실행하려면:

```powershell
python run_local.py
```

또는 터미널에서 `py -3 run_local.py`를 실행해도 돼. Mac/Linux에서는 `python3 run_local.py`를 사용해.
서버를 종료하려면 터미널에서 Ctrl+C.

Python 실행 스크립트 없이 VS Code Live Server 확장이 이미 있다면, `dist/index.html`을 Live Server로 열어도 돼.

**주의:** `dist/index.html`을 그냥 더블클릭(file://)하면 브라우저 보안 정책상 WebGL 텍스처가 안 읽힐 수 있어. localhost에서 열어야 해. 수식(KaTeX)과 웹폰트는 기존 사이트처럼 인터넷에서 불러와. 인터넷이 없으면 글꼴/수식 표시가 달라질 수 있어.

## Claude Code에서 이어서 작업하기

`math-class-project` 폴더를 VS Code에서 열고, Claude Code (Anthropic) VS Code 확장을 설치한 뒤 로그인해. 이미 설치되어 있으면 확장 창을 열면 돼.
처음에는 다음 문구를 넣어줘.

> CLAUDE.md를 먼저 읽어. dist/index.html과 5개 JS 파일, art 폴더를 확인해. 지금 화면과 기능을 유지하고 내가 요청한 사항만 수정해. 우선 코드 요약하고 로컬 서버를 띄워줘. GitHub 업로드, 배포, DNS 변경은 아직 하지 마.

프로젝트에서 새로 수정한 내용은 로컬 파일에 반영돼. 공개 사이트에는 자동 반영되지 않아.

## 가비아 도메인 연결

[가비아 + Cloudflare Pages 연결 가이드](docs/DEPLOY-CLOUDFLARE.md)를 먼저 읽어. 도메인·호스팅을 연결하는 설정값, 공개 승인 절차, GitHub 관리 방법을 포함했어. 아직 배포하거나 DNS를 변경하지 않았어.

## 파일 구조

- `CLAUDE.md`: 현재 버전 기준 인수인계. 구조, 결정, 주의사항, 남은 일.
- `AGENTS.md`: Codex 등 다른 개발 도구 안내.
- `dist/`: 사이트 자체. index.html, JS 5개, 모든 렌더링 이미지.
- `dist/sponge-game.js`, `dist/sponge-*`: 교실의 스폰지밥을 누르면 열리는 미니게임. 검사는 `node tests/sponge-game.test.cjs`.
- `dist/offline.html`, `dist/sw.js`: 인터넷이 끊겼을 때 같은 게임을 보여 주는 화면. `supabase/game_scores.sql`: 게임 랭킹용 DB.
- `supabase/schema.sql`: 나중을 위한 DB 기록. 지금 사이트는 쓰지 않음.
- `art/`: Python 그림 재생성 코드, 사진/캐릭터 소스와 2240×1260 앞벽 합성본.
- `run_local.py`, `start-windows.bat`, `start-mac-linux.sh`: 로컬 검토 편의용.
- `docs/CLAUDE-original-20261220.md`: 첫 인수인계 참고 자료. 현재 내용은 루트 CLAUDE.md 우선.

공개하기 전 인물 사진, 캐릭터, 행성 사진 등의 사용 권리를 확인해. 이 압축 파일은 개발 및 검토용이고, 사이트의 공개 설정이나 로그인 비밀을 포함하지 않아.
