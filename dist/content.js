// ★ 내용은 이 파일만 고치면 돼. (루멕의 objs.ts 같은 역할)

// 1) 영상: youtube 칸에 영상 주소 끝의 ID만 넣으면 연결됨. 예) https://youtu.be/abc123 → "abc123"
// 2026-12-22 사용자가 준 채널(@okpmath_)의 실제 영상. 제목은 앞의 과목 이름만 떼고 그대로, 수식은 썸네일용
const CHANNEL = "https://www.youtube.com/@okpmath_";
const VIDEOS = {
  // 2026-12-22 tex가 19자 이상이면 썸네일 글씨가 작아진다(room.js tv). 아래 두 식의 띄어쓰기는 그래서 넣은 것이니 지우지 말 것
  "공통수학1": [
    { title: "항등식과 나머지정리", len: "32:30", tex: String.raw`f(x) = (x-a)Q(x) + R`, youtube: "PAX0uL4hZno" },
    { title: "인수분해", len: "40:06", tex: String.raw`a^2-b^2 = (a+b)(a-b)`, youtube: "4puqo86f4h8" },
    { title: "복소수", len: "1:03:56", tex: String.raw`i^2=-1`, youtube: "j3EwNjONqqw" },
    { title: "이차방정식의 근과 계수의 관계", len: "44:59", tex: String.raw`\alpha+\beta=-\frac{b}{a}`, youtube: "0zIU3x8tmss" },
    { title: "이차함수", len: "34:48", tex: String.raw`y=a(x-p)^2+q`, youtube: "4_64bp8IIlI" },
    { title: "삼차·사차방정식", len: "40:11", tex: String.raw`x^3-1=0`, youtube: "4fbWMDzmWLM" },
    { title: "이차부등식", len: "34:35", tex: String.raw`ax^2+bx+c>0`, youtube: "JW3yN1jjAIU" },
    { title: "경우의 수, 순열", len: "38:06", tex: String.raw`{}_nP_r=\frac{n!}{(n-r)!}`, youtube: "3LyKt8UodJE" },
  ],
  "공통수학2": [
    { title: "내분점", len: "1:06:31", tex: String.raw`\frac{mx_2+nx_1}{m+n}`, youtube: "QzkPnMvQRyQ" },
    { title: "원의 방정식", len: "1:08:08", tex: String.raw`(x-a)^2+(y-b)^2=r^2`, youtube: "aB535_hv_Nw" },
    { title: "도형의 이동", len: "45:49", tex: String.raw`f(x-a,\,y-b)=0`, youtube: "fFbMFLdNac8" },
    { title: "집합의 연산", len: "1:11:08", tex: String.raw`(A\cup B)^c=A^c\cap B^c`, youtube: "b4zm9mMai5c" },
    { title: "명제", len: "35:26", tex: String.raw`p\Rightarrow q`, youtube: "ePA-fjal2-I" },
    { title: "함수", len: "44:46", tex: String.raw`f:X\to Y`, youtube: "2O8udTuN47g" },
    { title: "유리함수", len: "44:55", tex: String.raw`y=\frac{k}{x-p}+q`, youtube: "fzOW5tXWIzY" },
  ],
  "대수": [
    { title: "거듭제곱과 거듭제곱근", len: "56:44", tex: String.raw`\sqrt[n]{a^m}=a^{\frac{m}{n}}`, youtube: "ej8hkwtQmoU" },
    { title: "지수의 확장", len: "1:18:20", tex: String.raw`a^{x+y}=a^xa^y`, youtube: "7L91vASJSrI" },
    { title: "로그", len: "1:33:58", tex: String.raw`\log_a b=c \iff a^c=b`, youtube: "AdKwbBk-suU" },
    { title: "삼각함수의 그래프", len: "24:03", tex: String.raw`y=\sin x`, youtube: "EZ7d_CWul-0" },
    { title: "사인법칙, 코사인법칙", len: "50:49", tex: String.raw`\frac{a}{\sin A}=2R`, youtube: "rVGwd3eC-PI" },
    { title: "등비수열", len: "25:47", tex: String.raw`a_n=ar^{n-1}`, youtube: "Kas7fHU__7Q" },
    { title: "수열의 합", len: "36:32", tex: String.raw`\sum_{k=1}^n k=\frac{n(n+1)}{2}`, youtube: "RQtH3oewFz8" },
  ],
  "미적분1·기하": [
    { title: "함수의 극한", len: "1:24:19", tex: String.raw`\lim_{x\to a}f(x)=L`, youtube: "-fjfIdpXHlw" },
    { title: "함수의 연속", len: "43:26", tex: String.raw`\lim_{x\to a}f(x)=f(a)`, youtube: "_azSEhQFUCs" },
    { title: "포물선, 타원의 방정식", len: "2:11:48", tex: String.raw`y^2=4px`, youtube: "RTwPTzq6y1Y" },
    { title: "벡터의 연산", len: "1:57:16", tex: String.raw`\vec{a}+\vec{b}`, youtube: "xG4pZRbC52I" },
    { title: "벡터의 내적", len: "1:10:25", tex: String.raw`\vec{a}\cdot\vec{b}=|\vec{a}||\vec{b}|\cos\theta`, youtube: "rOk822b6qnQ" },
  ],
  "확률과 통계": [
    { title: "중복조합", len: "1:35:28", tex: String.raw`{}_nH_r={}_{n+r-1}C_r`, youtube: "cIjkQJ0JGME" },
    { title: "이항정리", len: "1:46:05", tex: String.raw`(a+b)^n=\sum_{r=0}^n{}_nC_r\,a^{n-r}b^r`, youtube: "0vYAhul0Qvg" },
    { title: "확률", len: "1:19:54", tex: String.raw`P(A)=\frac{n(A)}{n(S)}`, youtube: "6OA7kYEjsU0" },
    { title: "조건부확률", len: "2:01:23", tex: String.raw`P(B|A)=\frac{P(A\cap B)}{P(A)}`, youtube: "8tJCab6d864" },
    { title: "기댓값, 분산, 표준편차", len: "1:48:51", tex: String.raw`E(X)=\sum x_i p_i`, youtube: "taQ2yBp3Gj4" },
    { title: "이항분포", len: "1:03:58", tex: String.raw`X\sim B(n,p)`, youtube: "zZNL4ZGFHDI" },
    { title: "통계적 추정", len: "1:11:28", tex: String.raw`\bar{X}\sim N\left(m,\frac{\sigma^2}{n}\right)`, youtube: "DEcFfC2gPdQ" },
  ],
  "중2": [
    { title: "일차함수와 그래프", len: "43:30", tex: String.raw`y=ax+b`, youtube: "ftThdc_5SB4" },
    { title: "이등변삼각형, 외심", len: "1:02:12", tex: String.raw`\overline{OA}=\overline{OB}=\overline{OC}`, youtube: "yD2jI7ViuKw" },
    { title: "피타고라스 정리", len: "41:07", tex: String.raw`a^2+b^2=c^2`, youtube: "KCVR_6CWSsU" },
    { title: "경우의 수", len: "38:23", tex: String.raw`m\times n`, youtube: "r05W9fJULD4" },
  ],
  "기출 풀이": [
    { title: "해송고1 25년도 2학기 기말고사", len: "1:13:59", tex: String.raw`\text{2학기 기말}`, youtube: "KeOHM4YWN6Y" },
    { title: "옥련여고1 25년도 2학기 기말고사", len: "1:10:36", tex: String.raw`\text{2학기 기말}`, youtube: "LGl4DDQnNuk" },
    { title: "인명여고1 25년도 2학기 기말고사", len: "34:15", tex: String.raw`\text{2학기 기말}`, youtube: "iGfQbnq5Jt0" },
    { title: "인화여고1 25년도 2학기 기말고사", len: "27:26", tex: String.raw`\text{2학기 기말}`, youtube: "6UFBIuTBzi0" },
    { title: "인일여고1 25년도 2학기 기말고사", len: "37:49", tex: String.raw`\text{2학기 기말}`, youtube: "1tYaW-UNuVs" },
    { title: "인천고1 25년도 2학기 기말고사", len: "1:18:53", tex: String.raw`\text{2학기 기말}`, youtube: "4SdUjFepLUg" },
    { title: "인성여고1 25년도 2학기 기말고사", len: "54:56", tex: String.raw`\text{2학기 기말}`, youtube: "KdQkgjSEJlE" },
    { title: "고1 25년도 9월 모의고사", len: "44:07", tex: String.raw`\text{9월 모의고사}`, youtube: "ZghbdbAtWtg" },
  ],
};

// 2) 게시판 내용. 2026-12-22 사용자 결정: 수강후기, 1년 커리큘럼, 강사 소개 및 교육철학, 수업방식 4개로 구성
// 2026-12-22 사용자 결정: DB 테이블 대신 여기에 직접 적기 (루멕과 같은 방식). 사진은 dist 폴더에 넣고 photo_path에 파일 이름 적기
// 2026-12-22 내용 출처: 사용자가 준 "2027 오케이박 수학 팜플렛"
// ⚠ 후기, 학생 이름과 사진은 본인(학생이면 보호자도) 동의를 받은 다음에만 넣기. 지어낸 후기는 넣지 않기. 저장소가 공개라 지워도 기록에 남음
const BOARD = {
  // 수강생 성과. 팜플렛에 있는 학생 한 명의 학교와 이름 일부는 개인정보라 뺌
  results: [
    { who: "중등 탑클래스반", what: "전원 90점대 이상", more: "100점 다수 배출" },
    { who: "고1 수강생", what: "60점대 → 100점", more: "고1 중간고사 → 2학기 기말고사" },
    { who: "광성고, 인명여고, 학익여고", what: "1등급 다수 배출", more: "2026년 공통수학2, 기하 100점" },
  ],
  reviews: [
    { author: "인명여고 학생", body: "반복적인 오답 풀이를 통해 취약한 유형이 무엇인지 파악할 수 있었고 대비할 수 있었습니다.", photo_path: "" },
    { author: "인성여고 학생", body: "수업 내용의 이해가 쉽게 되고 선생님이 너무 재밌게 수업을 해주셔서 수업시간이 지루하지 않았습니다.", photo_path: "" },
    { author: "인항고 학생", body: "놓친 부분이나 까먹은 학생들이 있다면 이를 위해 동영상을 올려주셔서 혼자서도 복습할 수 있었습니다.", photo_path: "" },
  ],
  // 막대표: [시작 달, 몇 달, 이름]
  bars: {
    "중2": [[1, 3, "중3-1 선행"], [4, 1, "내신"], [5, 1, "중3-1"], [6, 1, "내신"], [7, 2, "중3-2 선행"], [9, 1, "내신"], [10, 1, "중3-2"], [11, 1, "내신"], [12, 1, "공수1"]],
    "고1": [[1, 6, "공통수학1"], [7, 5, "공통수학2"], [12, 1, "대수"]],
    "고2": [[1, 6, "대수"], [7, 5, "미적분1"], [12, 1, "확통"]],
    "고3 확통": [[3, 4, "확통"], [7, 1, "종강"]],
    "고3 정시": [[7, 5, "미적분1, 확통 준비"]],
  },
  // 월별 진도: 1월부터 12월까지 한 줄에 한 달
  months: [
    { "중2": "중3-1 선행 + 중2-1 심화", "고1": "공통수학1 개념 및 유형별 문제 풀이 + 공통수학2 특강", "고2": "대수 개념 및 유형별 문제 풀이 + 미적분1·기하 특강" },
    { "중2": "중3-1 선행 + 중2-1 심화", "고1": "공통수학1 개념 및 유형별 문제 풀이 + 공통수학2 특강", "고2": "대수 개념 및 유형별 문제 풀이 + 미적분1·기하 특강" },
    { "중2": "중3-1 선행 + 중2-1 심화", "고1": "공통수학1 유형별 문제 풀이", "고2": "대수 유형별 문제 풀이", "고3 확통": "확통 유형별 문제 풀이" },
    { "중2": "내신 대비", "고1": "인근 학교 기출문제 풀이", "고2": "인근 학교 기출문제 풀이", "고3 확통": "인근 학교 기출문제 풀이" },
    { "중2": "중3-1 선행 + 중2-1 심화", "고1": "공통수학1 유형별 문제 풀이", "고2": "대수 유형별 문제 풀이", "고3 확통": "확통 유형별 문제 풀이" },
    { "중2": "내신 대비", "고1": "인근 학교 기출문제 풀이", "고2": "인근 학교 기출문제 풀이", "고3 확통": "인근 학교 기출문제 풀이" },
    { "중2": "중3-2 선행 + 중2-2 심화", "고1": "공통수학2 개념", "고2": "미적분1 개념", "고3 확통": "종강 및 정시 준비", "고3 정시": "미적분1, 확통 준비" },
    { "중2": "중3-2 선행 + 중2-2 심화", "고1": "공통수학2 개념", "고2": "미적분1 개념", "고3 정시": "미적분1, 확통 준비" },
    { "중2": "내신 대비", "고1": "공통수학2 유형별 문제 풀이", "고2": "미적분1 유형별 문제 풀이", "고3 정시": "미적분1, 확통 준비" },
    { "중2": "중3-2 선행 + 중2-2 심화", "고1": "공통수학2 유형별 문제 풀이", "고2": "미적분1 유형별 문제 풀이", "고3 정시": "미적분1, 확통 준비" },
    { "중2": "내신 대비", "고1": "인근 학교 기출문제 풀이", "고2": "인근 학교 기출문제 풀이", "고3 정시": "미적분1, 확통 준비" },
    { "중2": "공통수학1 선행", "고1": "대수 개념", "고2": "확률과 통계 개념" },
  ],
  days: { "중2 탑클래스": "월수금 / 화목", "고1": "월수금 / 화목", "고2": "월수", "고3 확통": "금토" },
  teacher: {
    name: "박기윤", headline: "수학의힘 용현캠퍼스 수학 강사, 오케이박", photo_path: "teacher.webp",
    // 학부모님께 드리는 편지. *로 시작하는 줄은 강조
    letter_title: "저도 처음부터 수학을 잘했던 학생은 아니었습니다.",
    letter: [
      "안녕하세요. 수학의힘 강사 박기윤입니다.",
      "중학교 시절, 저는 수준별 A, B, C, D반 중 C반에 속해 있었습니다. 공부를 왜 해야 하는지조차 잘 몰랐고, 친구들과 놀고 운동하는 것이 마냥 좋았던 평범한 학생이었습니다.",
      "그러던 어느 날, 학생으로서 공부를 해봐야겠다는 생각이 들었고 남들보다 조금 늦게 공부를 시작했습니다.",
      "방정식조차 제대로 풀지 못했던 제가 하나둘 문제를 풀어내기 시작했고, 어렵게만 느껴졌던 함수도 이름에 비해 생각보다 어렵지 않은 개념이라는 사실을 깨달았습니다.",
      "*그때 처음으로 수학이 재미있다는 감정을 느꼈습니다.",
      "새로운 개념을 배울 때마다 호기심이 생겼고, 머릿속에는 수많은 질문이 떠올랐습니다. 그 답을 스스로 찾아보거나 좋아하는 선생님께 질문하는 일이 어느새 제 일상이 되었습니다.",
      "그렇게 수학의 재미에 빠졌던 학생은 이제 수학을 가르치는 강사가 되었습니다.",
      "어쩌면 지금 자녀분들도 그때의 저처럼 공부를 왜 해야 하는지 모를 수 있습니다. 공부의 이유를 처음부터 알고 시작할 필요는 없다고 생각합니다. 공부하는 과정에서 그 이유를 발견하고, 작은 성취를 경험하며 재미를 느낄 수도 있으니까요.",
      "다만 한 가지 전제가 있습니다.",
      "*먼저 책상 앞에 앉아 공부를 시작해야 한다는 것입니다.",
      "수학이 어렵고 재미없었던 학생이 수학강사가 되었듯, 아이들에게도 충분히 새로운 가능성이 있다고 믿습니다.",
      "*그 첫걸음, 저와 함께 내디뎌 보면 어떨까요?",
      "수학의 재미를 발견하고, 그 재미가 실력과 성적으로 이어질 수 있도록 아이들 곁에서 함께하겠습니다.",
    ],
  },
  contact: { phone: "010-8477-1056", academy: "수학의힘 용현캠퍼스", address: "인천 미추홀구 독배로 309, 7층", youtube: "오케이박의 재미난 수학" },
  methods: [
    { title: "정규 수업과 영상 보강", body: "개념을 이해하는 재미를 느끼고 다양한 문제를 풀어 봅니다. 불가피한 결석은 유튜브 녹화 강의로 보강해 다음 수업의 공백을 줄입니다." },
    { title: "데일리 테스트", body: "매 수업마다 테스트를 실시해 학생들이 수업을 잘 따라오고 있는지 점검합니다." },
    { title: "숙제 검사 및 인증", body: "숙제 풀이 과정을 검사하고 인증하며 꾸준히 공부하는 수학 습관을 만들어 갑니다." },
    { title: "오답노트 3회 작성", body: "틀린 문제를 세 번 다시 풀며 같은 실수를 줄이고 스스로 해결하는 힘을 기릅니다." },
    { title: "개인별 클리닉", body: "학생마다 부족한 부분을 파악하고 개인별 피드백을 통해 취약점을 채워 나갑니다." },
    { title: "이달의 오케이박 MVP", body: "매월 말, 각 반에서 수업을 성실히 따라온 최고의 학생을 선정합니다. 상장과 특별제작 상품을 수여하여 꾸준한 노력에 보람을 더합니다." },
  ],
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`).replace(/\n/g, "<br>"); // 글자를 안전하게 화면에 넣기 (줄바꿈은 유지)

// 3) 게시판 종이: at = 게시판 안 위치 [왼쪽%, 위%, 너비%, 높이%], c = 종이색, p = 압정색, r = 기울기
const DOCS = {
  reviews: {
    side: "L", at: [5, 5, 43, 41], c: "#e3bebb", p: "#a8534a", r: -0.8, title: "수강후기", sub: "재미로 시작해, 성적으로 증명하다",
    mini: `<svg viewBox="0 0 60 60"><path d="M5 5h50v32H30L18 49V37H5z" fill="#f5f2e8" stroke="#1f1b17" stroke-width="2.6" stroke-linejoin="round"/><path d="m30 10 3.300 6.700 7.400 1.100-5.300 5.200 1.200 7.300L30 26.900l-6.600 3.400 1.200-7.300-5.300-5.200 7.400-1.100z" fill="#c2a04e"/><path d="M27 48h28M27 56h20" stroke="#1f1b17" stroke-width="2.600"/></svg>`,
    html: () => `<div class="cols results" style="margin-top:0">${BOARD.results.map(r => `<div><p>${esc(r.who)}</p><h3>${esc(r.what)}</h3><p>${esc(r.more)}</p></div>`).join("")}</div>
      <div class="cols">${BOARD.reviews.map(r => `<figure class="review">${r.photo_path ? `<img src="${esc(r.photo_path)}" alt="${esc(r.author)} 후기 사진" loading="lazy">` : ""}<blockquote>${esc(r.body)}</blockquote><figcaption>${esc(r.author)}</figcaption></figure>`).join("")}</div>
      <p class="sample" style="margin-top:18px">강사 제공 수강생 성과 및 실제 후기 발췌. 개인별 성적은 다를 수 있습니다.</p>`,
  },
  curriculum: {
    side: "L", at: [52, 5, 43, 41], c: "#f5f2e8", p: "#5f7f93", r: 1.4, title: "1년 커리큘럼", sub: "2027 수학 정복 로드맵",
    mini: `<svg viewBox="0 0 60 60"><path d="M4 10h26" stroke="#46614f" stroke-width="9"/><path d="M30 24h26" stroke="#5f7f93" stroke-width="9"/><path d="M12 38h10M40 38h10" stroke="#d19a9a" stroke-width="9"/><path d="M34 52h22" stroke="#c2a04e" stroke-width="9"/></svg>`,
    html: () => {
      const color = [["#46614f"], ["#5f7f93"], ["#c2a04e", "#1f1b17"]];                 // [막대색, 글자색(없으면 흰색)]
      const bar = ([a, n, t], i) => { const [c, k] = t === "내신" ? ["#e3bebb", "#1f1b17"] : color[Math.floor((a - 1) / 6) + (a === 12 ? 1 : 0)]; // 상반기 초록, 하반기 파랑, 12월 노랑, 내신 분홍
        return `<div class="${n === 1 ? "t" : ""}" style="--a:${a};--n:${n};--c:${c};${k ? `--t:${k};` : ""}${n === 1 ? "padding-inline:0;text-align:center" : ""}">${esc(t)}</div>`; };
      const names = Array.from({ length: 12 }, (_, i) => `<span>${i + 1}<i>월</i></span>`).join("");           // 맨 윗줄 달 이름
      return `<div class="gantt">${names}${Object.entries(BOARD.bars).map(([g, b]) => `<b>${esc(g)}</b>${b.map(bar).join("")}`).join("")}</div>
        <h3 style="margin-top:30px">월별 진도</h3><table><tbody>${BOARD.months.map((m, i) => `<tr><td class="mon">${i + 1}월</td><td>${Object.entries(m).map(([g, t]) => `<p><b>${esc(g)}</b> ${esc(t)}</p>`).join("")}</td></tr>`).join("")}</tbody></table>
        <h3 style="margin-top:30px">수업 요일</h3><table><tbody>${Object.entries(BOARD.days).map(([g, d]) => `<tr><td>${esc(g)}</td><td>${esc(d)}</td></tr>`).join("")}</tbody></table>`;
    },
  },
  teacher: {
    side: "L", at: [5, 52, 43, 41], c: "#b9c8d1", p: "#46614f", r: 1.1, title: "강사 소개 및 교육철학", sub: "수학은 사실 재미난 과목이다",
    mini: `<svg viewBox="0 0 60 60"><circle cx="30" cy="16" r="11" fill="#1f1b17"/><path d="M9 46q3-18 21-18t21 18z" fill="#46614f"/><path d="M12 55h36" stroke="#1f1b17" stroke-width="2.800"/></svg>`,
    html: () => { const t = BOARD.teacher, c = BOARD.contact; return `<div class="person"><img src="${esc(t.photo_path)}" alt="${esc(t.name)} 선생님 사진"><div><h3>${esc(t.name)}</h3><p>${esc(t.headline)}</p></div></div>
      <div class="letter"><p>학부모님께 드리는 편지</p><h3>${esc(t.letter_title)}</h3>${t.letter.map(p => p[0] === "*" ? `<p><strong>${esc(p.slice(1))}</strong></p>` : `<p>${esc(p)}</p>`).join("")}</div>
      <h3>수업 및 상담 문의</h3><ul class="rows"><li><time>전화</time><p><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></p></li><li><time>학원</time><p>${esc(c.academy)}</p></li><li><time>위치</time><p>${esc(c.address)}</p></li><li><time>유튜브</time><p><a href="${CHANNEL}" target="_blank" rel="noopener">${esc(c.youtube)}</a></p></li></ul>`; },
  },
  method: {
    side: "L", at: [52, 52, 43, 41], c: "#e3d09a", p: "#c2a04e", r: -1.3, title: "수업방식", sub: "재미로 시작한 수학, 꾸준한 관리로 성적 향상까지",
    mini: `<svg viewBox="0 0 60 60" fill="none" stroke="#1f1b17" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h13v13H6zM6 24h13v13H6zM6 42h13v13H6z" fill="#f5f2e8"/><path d="m8 12 4 4 9-11M8 30l4 4 9-11" stroke="#a8534a" stroke-width="3.400"/><path d="M28 13h26M28 31h26M28 49h18"/></svg>`,
    html: () => `<ul class="rows">${BOARD.methods.map(m => `<li class="wide"><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p></li>`).join("")}</ul>`,
  },
};
