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

// 2) 게시판 내용. 2026-12-22 사용자 결정: 수강후기, 1년 커리큘럼, 강사 소개 및 교육철학, 수업방식 4개로 구성
// 2026-12-22 사용자 결정: DB 테이블 대신 여기에 직접 적기 (루멕과 같은 방식). 사진은 dist 폴더에 넣고 photo_path에 파일 이름 적기
// ⚠ 후기, 학생 이름과 사진은 본인(학생이면 보호자도) 동의를 받은 다음에만 넣기. 지어낸 후기는 넣지 않기. 저장소가 공개라 지워도 기록에 남음
const BOARD = {
  reviews: [
    { role: "학생", author: "이름", body: "학생 후기가 들어갈 자리예요.", photo_path: "" },
    { role: "학부모", author: "이름", body: "학부모 후기가 들어갈 자리예요.", photo_path: "" },
  ],
  curriculums: [
    { month: 3, subject: "공통수학1", progress: "다항식", goal: "나머지정리와 인수분해를 스스로 쓰기", exam: "" },
    { month: 4, subject: "공통수학1", progress: "방정식과 부등식 1", goal: "이차방정식과 그래프를 함께 보기", exam: "중간" },
    { month: 5, subject: "공통수학1", progress: "방정식과 부등식 2", goal: "여러 가지 부등식 풀기", exam: "" },
    { month: 6, subject: "공통수학1", progress: "경우의 수", goal: "빠짐없이 세는 기준 세우기", exam: "기말" },
    { month: 7, subject: "공통수학1", progress: "행렬", goal: "행렬의 뜻과 연산 익히기", exam: "" },
    { month: 8, subject: "공통수학2", progress: "도형의 방정식 1", goal: "점과 직선을 식으로 나타내기", exam: "" },
    { month: 9, subject: "공통수학2", progress: "도형의 방정식 2", goal: "원과 도형의 이동 이해하기", exam: "" },
    { month: 10, subject: "공통수학2", progress: "집합과 명제", goal: "조건을 정확히 읽고 증명하기", exam: "중간" },
    { month: 11, subject: "공통수학2", progress: "함수와 그래프 1", goal: "합성함수와 역함수 다루기", exam: "" },
    { month: 12, subject: "공통수학2", progress: "함수와 그래프 2", goal: "유리함수와 무리함수 그리기", exam: "기말" },
    { month: 1, subject: "대수 예습", progress: "지수와 로그", goal: "지수와 로그를 자유롭게 바꾸기", exam: "" },
    { month: 2, subject: "대수 예습", progress: "삼각함수와 수열", goal: "그래프와 규칙으로 이해하기", exam: "" },
  ],
  teacher_profile: [
    { name: "강사 이름", headline: "어떤 수업을 하는 사람인지 한 문장", photo_path: "", career: "확인된 이력만 한 줄에 하나씩", philosophy: "교육 가치관이 들어갈 자리예요." },
  ],
  teaching_methods: [
    { title: "수업 진행", body: "한 번의 수업이 어떤 순서로 흘러가는지" },
    { title: "교재", body: "어떤 교재를 어떻게 쓰는지" },
    { title: "숙제", body: "숙제의 양과 확인하는 방법" },
    { title: "오답 관리", body: "틀린 문제를 다시 푸는 방법" },
  ],
};
const REAL = { reviews: false, curriculums: false, teacher_profile: false, teaching_methods: false }; // 진짜 내용으로 바꾼 것만 true → 예시 안내 문구가 빠짐
const note = (t, s) => REAL[t] ? s : (s + " 내용은 자리를 보여 주려고 넣은 예시예요.").trim();
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`).replace(/\n/g, "<br>"); // 글자를 안전하게 화면에 넣기 (줄바꿈은 유지)
const inSchoolYear = m => (m + 9) % 12;                             // 3월이 0번째, 다음 해 2월이 11번째

// 3) 게시판 종이: at = 게시판 안 위치 [왼쪽%, 위%, 너비%, 높이%], c = 종이색, p = 압정색, r = 기울기
const DOCS = {
  reviews: {
    side: "L", at: [5, 5, 43, 41], c: "#e3bebb", p: "#a8534a", r: -0.8, title: "수강후기", get sub() { return note("reviews", "학생과 학부모가 남긴 이야기."); },
    mini: `<svg viewBox="0 0 60 60"><path d="M5 5h50v32H30L18 49V37H5z" fill="#f5f2e8" stroke="#1f1b17" stroke-width="2.6" stroke-linejoin="round"/><path d="m30 10 3.300 6.700 7.400 1.100-5.300 5.200 1.200 7.300L30 26.900l-6.600 3.400 1.200-7.300-5.300-5.200 7.400-1.100z" fill="#c2a04e"/><path d="M27 48h28M27 56h20" stroke="#1f1b17" stroke-width="2.600"/></svg>`,
    html: () => `<div class="cols" style="margin-top:0">${BOARD.reviews.map(r => `<figure class="review">${r.photo_path ? `<img src="${esc(r.photo_path)}" alt="${esc(r.author)} 후기 사진" loading="lazy">` : ""}<blockquote>${esc(r.body)}</blockquote><figcaption>${esc(r.role)} ${esc(r.author)}</figcaption></figure>`).join("")}</div>`,
  },
  curriculum: {
    side: "L", at: [52, 5, 43, 41], c: "#f5f2e8", p: "#5f7f93", r: 1.4, title: "1년 커리큘럼", get sub() { return note("curriculums", "3월부터 다음 해 2월까지."); },
    mini: `<svg viewBox="0 0 60 60"><path d="M4 10h26" stroke="#46614f" stroke-width="9"/><path d="M30 24h26" stroke="#5f7f93" stroke-width="9"/><path d="M12 38h10M40 38h10" stroke="#d19a9a" stroke-width="9"/><path d="M34 52h22" stroke="#c2a04e" stroke-width="9"/></svg>`,
    html: () => {
      const rows = [...BOARD.curriculums].sort((a, b) => inSchoolYear(a.month) - inSchoolYear(b.month)), bars = [];
      for (const m of rows) {                                       // 같은 과목이 이어지는 달은 막대 하나로 합치기
        const at = inSchoolYear(m.month) + 1, last = bars.at(-1);
        if (last && last.t === m.subject && last.a + last.n === at) last.n++; else if (m.subject) bars.push({ a: at, n: 1, t: m.subject });
      }
      const color = [["#46614f"], ["#5f7f93"], ["#c2a04e", "#1f1b17"]];                 // [막대색, 글자색(없으면 흰색)]
      const bar = (b, [c, k]) => `<div class="${b.n === 1 ? "t" : ""}" style="--a:${b.a};--n:${b.n};--c:${c};${k ? `--t:${k};` : ""}${b.n === 1 ? "padding-inline:0;text-align:center" : ""}">${esc(b.t)}</div>`;
      const months = Array.from({ length: 12 }, (_, i) => `<span>${(i + 2) % 12 + 1}<i>월</i></span>`).join("");           // 맨 윗줄 달 이름
      return `<div class="gantt">${months}${bars.map((b, i) => bar(b, color[i % 3])).join("")}${rows.filter(m => m.exam).map(m => bar({ a: inSchoolYear(m.month) + 1, n: 1, t: m.exam }, ["#e3bebb", "#1f1b17"])).join("")}</div>
        <table style="margin-top:24px"><thead><tr><th>월</th><th>진도</th><th>학습 목표</th></tr></thead><tbody>${rows.map(m => `<tr><td style="white-space:nowrap">${m.month}월</td><td>${esc(m.progress)}</td><td>${esc(m.goal)}</td></tr>`).join("")}</tbody></table>`;
    },
  },
  teacher: {
    side: "L", at: [5, 52, 43, 41], c: "#b9c8d1", p: "#46614f", r: 1.1, title: "강사 소개 및 교육철학", get sub() { return note("teacher_profile", ""); },
    mini: `<svg viewBox="0 0 60 60"><circle cx="30" cy="16" r="11" fill="#1f1b17"/><path d="M9 46q3-18 21-18t21 18z" fill="#46614f"/><path d="M12 55h36" stroke="#1f1b17" stroke-width="2.800"/></svg>`,
    html: () => BOARD.teacher_profile.map(t => `<div class="person"><img src="${esc(t.photo_path || "teacher.webp")}" alt="${esc(t.name)} 사진"><div><h3>${esc(t.name)}</h3><p>${esc(t.headline)}</p></div></div>
      <ul class="rows"><li><time>이력</time><p>${esc(t.career)}</p></li><li><time>교육철학</time><p>${esc(t.philosophy)}</p></li></ul>`).join(""),
  },
  method: {
    side: "L", at: [52, 52, 43, 41], c: "#e3d09a", p: "#c2a04e", r: -1.3, title: "수업방식", get sub() { return note("teaching_methods", ""); },
    mini: `<svg viewBox="0 0 60 60" fill="none" stroke="#1f1b17" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h13v13H6zM6 24h13v13H6zM6 42h13v13H6z" fill="#f5f2e8"/><path d="m8 12 4 4 9-11M8 30l4 4 9-11" stroke="#a8534a" stroke-width="3.400"/><path d="M28 13h26M28 31h26M28 49h18"/></svg>`,
    html: () => `<ul class="rows">${BOARD.teaching_methods.map(m => `<li><time>${esc(m.title)}</time><p>${esc(m.body)}</p></li>`).join("")}</ul>`,
  },
};
