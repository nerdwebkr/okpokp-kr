// ★ 내용은 이 파일만 고치면 돼. (루멕의 objs.ts 같은 역할)

// 1) 영상: youtube 칸에 영상 주소 끝의 ID만 넣으면 연결됨. 예) https://youtu.be/abc123 → "abc123"
const VIDEOS = {
  "개념 정리": [
    { title: "이차함수, 그래프로 한 번에 이해하기", len: "14:20", tex: String.raw`y=a(x-p)^2+q`, youtube: "" },
    { title: "미분이 기울기인 진짜 이유", len: "11:05", tex: String.raw`f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}{h}`, youtube: "" },
    { title: "로그는 왜 만들었을까", len: "09:48", tex: String.raw`\log_a b=c \iff a^c=b`, youtube: "" },
    { title: "순열과 조합, 헷갈리지 않는 기준", len: "12:31", tex: String.raw`{}_nC_r=\frac{{}_nP_r}{r!}`, youtube: "" },
  ],
  "문제 풀이": [
    { title: "절댓값 함수, 그림부터 그리는 풀이", len: "08:12", tex: String.raw`y=|x^2-4|`, youtube: "" },
    { title: "넓이 문제를 적분 한 줄로 줄이기", len: "10:40", tex: String.raw`S=\int_a^b|f(x)-g(x)|\,dx`, youtube: "" },
    { title: "경우의 수, 빠짐없이 세는 순서", len: "13:27", tex: String.raw`\binom{n}{r}=\binom{n-1}{r-1}+\binom{n-1}{r}`, youtube: "" },
  ],
  "1분 공식": [
    { title: "근의 공식 유도하기", len: "00:58", tex: String.raw`x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`, youtube: "" },
    { title: "등차수열의 합, 가우스처럼", len: "00:52", tex: String.raw`S_n=\frac{n(a_1+a_n)}{2}`, youtube: "" },
    { title: "코사인법칙 외우지 않는 법", len: "01:00", tex: String.raw`a^2=b^2+c^2-2bc\cos A`, youtube: "" },
  ],
  "공부법": [
    { title: "오답 노트, 이렇게 쓰면 다시 안 틀려", len: "07:33", tex: String.raw`\times\;\to\;\bigcirc`, youtube: "" },
    { title: "시험 4주 전부터 하는 일", len: "09:10", tex: String.raw`D-28`, youtube: "" },
  ],
};

// 2) 게시판 문서: at = 게시판 안 위치 [왼쪽%, 위%, 너비%, 높이%], c = 종이색, p = 압정색, r = 기울기
const SAMPLE = "내용은 자리를 보여 주려고 넣은 예시예요.";
const DOCS = {
  curriculum: {
    side: "L", at: [5, 5, 43, 27], c: "#f5f2e8", p: "#a8534a", r: -0.8, title: "1년 커리큘럼", sub: "고1 기준, 3월부터 다음 해 2월까지. " + SAMPLE,
    mini: `<svg viewBox="0 0 100 34" preserveAspectRatio="none"><path d="M0 4h40" stroke="#46614f" stroke-width="7"/><path d="M40 14h42" stroke="#5f7f93" stroke-width="7"/><path d="M82 24h18M34 30h12" stroke="#d19a9a" stroke-width="7"/></svg>`,
    html: () => {
      const months = [3,4,5,6,7,8,9,10,11,12,1,2].map(m => `<span>${m}<i>월</i></span>`).join("");           // 맨 윗줄 달 이름
      const bars = [[1,5,"#46614f","공통수학1"],[6,5,"#5f7f93","공통수학2"],[2,1,"#e3bebb","중간","#1f1b17"],[4,1,"#e3bebb","기말","#1f1b17"],[8,1,"#e3bebb","중간","#1f1b17"],[10,1,"#e3bebb","기말","#1f1b17"],[11,2,"#c2a04e","대수 예습","#1f1b17"]] // [시작칸, 칸수, 색, 이름, 글자색]
        .map(([a,n,c,t,k]) => `<div class="${n === 1 ? "t" : ""}" style="--a:${a};--n:${n};--c:${c};${k ? `--t:${k};` : ""}${n === 1 ? "padding-inline:0;text-align:center" : ""}">${t}</div>`).join("");
      return `<div class="gantt">${months}${bars}</div><div class="cols">
        <div><h3>1학기, 3~7월</h3><p>다항식, 방정식과 부등식, 경우의 수, 행렬</p></div>
        <div><h3>2학기, 8~12월</h3><p>도형의 방정식, 집합과 명제, 함수와 그래프</p></div>
        <div><h3>겨울방학, 1~2월</h3><p>지수와 로그, 삼각함수, 수열 예습</p></div></div>`;
    },
  },
  timetable: {
    side: "L", at: [52, 5, 43, 27], c: "#e3d09a", p: "#5f7f93", r: 1.4, title: "시간표", sub: SAMPLE,
    mini: `<svg viewBox="0 0 60 44"><path d="M2 4h56M2 16h56M2 28h56M2 40h56M2 4v36M21 4v36M40 4v36M58 4v36" stroke="#1f1b17" stroke-width="2"/><path d="M23 6h15v8H23zM4 18h15v8H4zM42 30h14v8H42z" fill="#46614f"/></svg>`,
    html: () => `<table><thead><tr><th>반</th><th>요일</th><th>시간</th><th>정원</th></tr></thead><tbody>${
      [["고1 기본","월·수","18:00~20:00","8명"],["고1 심화","화·목","18:00~20:00","8명"],["고2 대수","월·수","20:10~22:00","8명"],["고2 미적분Ⅰ","화·목","20:10~22:00","8명"],["질문 교실","토","13:00~17:00","자유"]]
        .map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
  },
  notice: {
    side: "L", at: [5, 36, 43, 27], c: "#f5f2e8", p: "#c2a04e", r: -1.6, title: "공지사항", sub: SAMPLE,
    mini: `<svg viewBox="0 0 60 44"><path d="M2 6h50M2 15h56M2 24h44M2 33h52" stroke="#1f1b17" stroke-width="2.4"/></svg>`,
    html: () => `<ul class="rows">${[["1월 4일","겨울방학 특강 시작","대수 예습반은 월·수 오전 10시에 모여요."],["12월 28일","교재 안내","첫 수업 전까지 교재를 준비해 주세요."],["12월 25일","휴강","성탄절에는 수업이 없어요. 보강은 토요일 질문 교실에서 해요."]]
      .map(([d,t,b]) => `<li><time>${d}</time><div><h3>${t}</h3><p>${b}</p></div></li>`).join("")}</ul>`,
  },
  student: {
    side: "L", at: [52, 36, 43, 27], c: "#e3bebb", p: "#d19a9a", r: 0.9, title: "이달의 학생", sub: "12월. 이름과 이유는 예시예요.",
    mini: `<svg viewBox="0 0 100 34"><path d="m17 2 4.600 9.400 10.400 1.500-7.500 7.300 1.800 10.300L17 25.600 7.700 30.500 9.500 20.200 2 12.900l10.400-1.500z" fill="#c2a04e"/><path d="M42 9h50M42 18h42M42 27h30" stroke="#1f1b17" stroke-width="2.600"/></svg>`,
    // ⚠ 실제 학생 이름·사진·성적은 본인과 보호자 동의를 받은 다음에만 넣기
    html: () => `<div class="star"><svg viewBox="0 0 90 100" stroke="#1f1b17" stroke-width="3.5" stroke-linejoin="round"><path d="M28 58 18 98l14-7 10 9 6-34z" fill="#a8534a"/><path d="M62 58l10 40-14-7-10 9-6-34z" fill="#d19a9a"/><circle cx="45" cy="38" r="34" fill="#c2a04e"/><circle cx="45" cy="38" r="26" fill="#f5f2e8"/><path d="m45 20 5.300 11.200 12.200 1.700-8.900 8.500 2.200 12.200L45 47.800l-10.800 5.800 2.200-12.200-8.900-8.500 12.200-1.700z" fill="#c2a04e"/></svg><strong>김ㅇㅇ</strong><p>한 달 동안 질문을 가장 많이 한 학생</p></div>
      <ul class="rows">${[["끈기상","이ㅇㅇ","어려운 문제 하나를 사흘 동안 붙잡고 끝까지 풀었어요."],["풀이상","박ㅇㅇ","정답보다 깔끔한 풀이를 친구들에게 보여 줬어요."],["성장상","최ㅇㅇ","매일 10문제 풀기를 하루도 빠지지 않았어요."]]
      .map(([d,t,b]) => `<li><time>${d}</time><div><h3>${t}</h3><p>${b}</p></div></li>`).join("")}</ul>`,
  },
  teacher: {
    side: "L", at: [5, 67, 43, 27], c: "#f5f2e8", p: "#46614f", r: -1.3, title: "강사 소개", sub: "친구에게 받아서 채울 칸이에요.",
    mini: `<svg viewBox="0 0 60 44"><circle cx="16" cy="13" r="8" fill="#1f1b17"/><path d="M2 40q2-17 14-17t14 17z" fill="#46614f"/><path d="M36 10h20M36 20h20M36 30h14" stroke="#1f1b17" stroke-width="2.400"/></svg>`,
    html: () => `<ul class="rows">${[["이름","강사 이름"],["한 줄 소개","어떤 수업을 하는 사람인지 한 문장"],["경력·학력","확인된 사실만 적기"],["가르치는 방식","수업 순서, 숙제, 피드백 방법"],["유튜브 채널","채널 주소"]]
      .map(([a,b]) => `<li><time>${a}</time><span><span class="blank">${b}</span></span></li>`).join("")}</ul>`,
  },
  contact: {
    side: "L", at: [52, 67, 43, 27], c: "#b9c8d1", p: "#a8534a", r: 1.5, title: "상담 안내", sub: "순서는 예시고, 연락처는 정해지면 넣을 칸이에요.",
    mini: `<svg viewBox="0 0 60 44"><path d="M4 4h40q5 0 5 5v14q0 5-5 5H22l-9 9v-9H9q-5 0-5-5z" fill="#5f7f93"/><path d="M13 12h26M13 20h18" stroke="#fff" stroke-width="2.400"/></svg>`,
    html: () => `<div class="cols" style="margin:0 0 8px">${[["먼저 연락하기","학년과 지금 고민을 짧게 남겨 주세요."],["30분 진단","문제 몇 개를 같이 풀며 막히는 곳을 찾아요."],["반 정하기","시간표를 보고 맞는 반을 골라요."]].map(([t,b]) => `<div><h3>${t}</h3><p>${b}</p></div>`).join("")}</div>
      <ul class="rows">${[["전화","전화번호"],["카카오톡","채널 주소"],["위치","수업 장소"]].map(([a,b]) => `<li><time>${a}</time><span><span class="blank">${b}</span></span></li>`).join("")}</ul>`,
  },
};
