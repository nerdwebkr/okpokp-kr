# 가비아 도메인 + Cloudflare Pages 연결 가이드 (2026-12-22)

## 0. 지금은 로컬 개발만
친구가 가비아에서 등록한 도메인은 그대로 유지한다. 현재 ZIP은 기존 화면과 기능을 그대로 가져가는 작업본이다. 아직 외부 호스팅 프로젝트 생성, GitHub 업로드, DNS 변경, 공개 배포는 하지 않았다. 사용자가 명시적으로 공개를 승인할 때만 진행한다.

추천 구성: 가비아(도메인 등록) + Cloudflare Pages(정적 웹 호스팅) + GitHub 비공개 저장소(코드 이력) + VS Code / Claude Code(개발).
현재 프로젝트는 HTML/CSS/JavaScript와 정적 이미지로 완성되어 있으므로 Next.js, Supabase, 서버, npm 설치가 필요하지 않다.

## 1. PC에서 시작
1. ZIP 전체 압축 해제 후 VS Code에서 math-class-project 폴더(루트의 CLAUDE.md가 보이는 폴더)를 연다.
2. Ctrl+Shift+X → Claude Code (Anthropic, anthropic.claude-code) 확장 설치 → Claude 계정 로그인. 이미 설치했다면 생략. ChatGPT 구독과 별도로 Claude 사용 권한이 필요할 수 있다.
3. VS Code 터미널에서 다음 실행(Windows):
   ```powershell
   py -3 run_local.py
   ```
   또는 `python run_local.py`. Mac/Linux는 `python3 run_local.py`.
   Python 3가 없다면 https://www.python.org/downloads/ 에서 설치한다.
4. http://localhost:3000 에서 미리보기. 터미널 Ctrl+C로 서버 종료. 3000번이 이미 쓰이고 있으면 `py -3 run_local.py --port 3001`.
5. Claude Code 창에 다음을 입력:
   > CLAUDE.md와 AGENTS.md, README.md, docs/DEPLOY-CLOUDFLARE.md를 읽어. 먼저 현재 구조와 디자인을 5줄로 요약해. 아직 코드 수정, GitHub 업로드, 배포, DNS 변경은 하지 마. 로컬 서버를 실행해 현재 화면이 정상인지 확인해 줘. 이후 내가 요청한 부분만 수정해.

## 2. 공개 전 체크 (중요)
- 강사 친구와 사진 사용 동의 및 권리 확인. 실제 아동 사진, 유명인, 캐릭터, 행성 사진은 공개 및 상업 사이트 사용 권리를 확인하거나 권리 확인 가능한 대체 이미지로 교체한다. art/의 원본 사진도 함부로 업로드하거나 공개하지 않는다.
- 진짜 강의 내용, 연락처, 공지·시간표·영상 링크 확정. 실명/성적 게시에는 필요한 동의를 받는다.
- 친구가 기존 도메인으로 이메일이나 사이트를 쓰는지 확인한다. 현재 DNS 레코드를 백업한다.
- Windows Chrome, 모바일 Safari/Chrome, 360도 회전·영상·게시판·모래시계·행성 전환을 확인한다.
- 실제 출판물은 dist/ 안의 파일만. art/, docs/, 원본 사진, 인증정보는 배포하지 않는다.
- 비공개 GitHub 저장소이더라도 Pages 사이트는 별도 접근 제한이 없다면 공개될 수 있다. 검토가 끝나기 전에는 배포 버튼을 누르지 않는다.

## 3. GitHub (공개 승인 이후 연결 준비)
장기 관리용 저장소는 친구와 소유/관리 권한을 협의하고 비공개로 시작하는 것을 추천한다.
로컬에서 이력을 관리하려면 프로젝트 루트에서:
```bash
git init -b main
git add .
git status
git commit -m "Initial math classroom project"
```
원본 그림/사진까지 GitHub에 저장할 권한이 있는지 먼저 확인한다. 권한이 없다면 해당 원본은 로컬에만 보관하고 커밋·푸시 대상에서 제외한다. 위 명령은 로컬 이력만 생성한다.
저장소를 GitHub에 만들고, 정확한 비공개 저장소 URL을 받은 다음 VS Code의 Source Control 또는 Git 명령으로 연결한다.
예시(실제 URL로 대체):
```bash
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```
이미 Git 저장소 또는 origin이 있으면 새로 초기화하거나 덮어쓰지 말고 `git status`, `git remote -v`로 확인한다.

## 4. Cloudflare Pages 배포 (사용자가 명시적으로 승인한 이후)
Cloudflare Dashboard → Workers & Pages → Create application → Pages → Import an existing Git repository. 승인을 받은 GitHub 저장소를 선택한다. 현재 사이트를 그대로 배포할 때 설정:

| 항목 | 값 |
|---|---|
| Production branch | main |
| Framework preset | None |
| Build command | 비워둠 (필수 입력이면 exit 0) |
| Build output directory | dist |
| Root directory | 비워둠 (저장소 루트) |

이 설정은 저장소 최상위에 dist/와 CLAUDE.md가 있을 때 기준이다. 상위 폴더를 통째로 올리지 않는다. Cloudflare는 dist/만 웹에 올린다. 배포 결과로 부여된 실제 *.pages.dev 주소를 브라우저에서 먼저 테스트한다.
Git 연결을 하면 이후 브랜치 푸시가 자동 배포를 일으킬 수 있다. 실서비스는 사용자 승인 전 자동 갱신되지 않도록 운영 정책을 선택하고, 작업은 별도 브랜치에서 진행한다. 승인 없이 main에 병합·푸시하거나 공개 환경에 배포하지 않는다.

## 5. 가비아 도메인 연결 – 두 가지 중 하나
실제 도메인 이름 및 친구 사이트/메일 사용 여부가 아직 확인되지 않았다. 아래 주소는 설명용 예시다. 실제 DNS 값은 Cloudflare가 제공하는 값을 사용한다.

### 방법 A: www.도메인 또는 class.도메인 (기존 가비아 네임서버 유지)
기존 도메인/메일을 유지해야 하거나 특정 서브도메인만 사용하려면 추천.
1. Cloudflare Pages 프로젝트 → Custom domains → Set up a custom domain → 예: www.example.com 를 먼저 추가한다.
2. 가비아(My가비아 → 서비스 관리 → DNS 관리툴 → 도메인 설정)에서 새 레코드를 추가한다.
   - 종류: CNAME
   - 호스트: www (또는 class)
   - 값: Cloudflare Pages가 발급한 실제 프로젝트이름.pages.dev
   - TTL: 가비아 기본값 또는 운영 정책에 맞는 값
3. 같은 호스트에 기존 레코드가 있다면 무턱대고 삭제하지 않고 현재 연결과 친구의 승인 여부를 먼저 확인한다.
4. Cloudflare에서 연결 및 HTTPS 인증서 활성화 상태를 확인한다.
가비아 DNS가 실제 권한 있는 DNS 서비스인 경우에만 가비아에서 해당 레코드를 수정한다.

### 방법 B: 도메인 자체(example.com)를 홈페이지로 (Cloudflare 네임서버)
1. 같은 Cloudflare 계정에 해당 도메인을 DNS 영역(Zone)으로 추가한다.
2. 기존 가비아 DNS 레코드를 검토·백업하고 필요한 A, CNAME, MX, TXT 등 기존 연결을 Cloudflare에 먼저 정확히 옮긴다.
3. Cloudflare가 제공한 두 네임서버 이름을 친구에게 확인받는다.
4. 친구가 가비아에서 My가비아 → 서비스 관리 → 도메인 통합 관리툴 → 전체 도메인 → 해당 도메인 선택 → 네임서버로 이동해 Cloudflare에서 받은 네임서버를 입력한다.
5. Cloudflare에서 DNS 영역 활성화 후 Pages 프로젝트 Custom domains에 실제 루트 도메인을 연결한다. www도 필요하다면 추가하고 주 주소로 리다이렉트한다.
6. SSL/HTTPS 활성화 후 접속, 기존 이메일, DNS 레코드 정상 동작을 확인한다.
**도메인 등록업체를 가비아에서 옮기는 것이 아니라 DNS를 관리하는 곳을 바꾸는 것이다.** 네임서버 교체는 기존 홈페이지·이메일을 중단시킬 수 있어 친구 동의 및 DNS 이전 확인 전에는 실행하지 않는다.

## 공식 참고 자료
- Claude Code 확장: https://marketplace.visualstudio.com/items?itemName=anthropic.claude-code
- Claude Code 문서: https://code.claude.com/docs/en/overview
- Cloudflare Pages Git 연결: https://developers.cloudflare.com/pages/get-started/git-integration/
- 정적 HTML: https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- Cloudflare Pages 커스텀 도메인: https://developers.cloudflare.com/pages/configuration/custom-domains/
- 가비아 DNS 관리툴: https://customer.gabia.com/faq/detail/2929/2932
- 가비아 네임서버 관리: https://customer.gabia.com/faq/detail/286/26000
