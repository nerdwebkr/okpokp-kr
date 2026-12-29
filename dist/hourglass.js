// 첫 로딩 화면: 흰 바탕에 1%부터 100%까지, 숫자 대신 값이 같은 수식(formulas.js)이 차례로 나옴
// 2026-12-27 사용자 "랜딩에서 모래시계 빼자. 숫자만 넣고" → 모래시계 그림은 없음. 같은 날 코드 정리로 안 보이는 모래알 100개 계산도 빼고, 숫자가 나오는 시각만 그대로 옮김
// (파일·함수 이름의 hourglass와 주소의 #start는 예전 모래시계 때 이름)
{
const $ = id => document.getElementById(id);                     // 화면 요소 찾는 짧은 이름
const land = $("land"), now = $("now");
const calm = matchMedia("(prefers-reduced-motion:reduce)");      // 움직임 줄이기 설정

// 2026-12-22 사용자 "모래시계 2.5초로" → 전체 길이 END. 50%까지 나온 다음 한 번 쉬고 나머지가 나옴 (1000 = 1초)
const END = 2500, HALVES = [[0, 1450], [1917, 2250]];          // [첫 숫자, 마지막 숫자]가 나오는 시각: 50% 이하, 50% 초과. 2026-12-29 첫 숫자 앞의 빈 0.4초를 없앰
const nums = Object.keys(FORMULAS).map(Number);                   // 보여 줄 %: formulas.js에 적힌 숫자만
const plan = [nums.filter(n => n <= 50), nums.filter(n => n > 50)].flatMap((list, k) => {
  const [a, b] = HALVES[k]; return list.map((n, i) => ({ n, at: a + (b - a) * i / Math.max(1, list.length - 1) }));   // 그 사이에 고르게
});

// 2026-12-29 화면을 잠깐 붙잡는 무거운 일(공 준비, 교실 배치)이 숫자를 늦추지 않게 알려 주는 신호. landFirst = 첫 숫자가 나왔음(globe.js), landRest = 50%에서 쉬는 때(room.js)
const signal = () => { let go; const p = new Promise(r => go = r); p.go = go; return p; };
const first = window.landFirst = signal(), rest = window.landRest = signal();
const mathReady = () => window.katex && $("katexCss").media === "all";
function show(n) {                                                // 숫자 하나 보여 주기
  // 2026-12-26 수식 도구(KaTeX)가 아직 안 왔을 수 있음 → 그동안은 숫자 %만
  if (mathReady()) katex.render(String.raw`\textstyle ` + FORMULAS[n] + String.raw`\mkern1.5mu\%`, now, { throwOnError: false });
  else now.textContent = n + "%";
  now.setAttribute("aria-valuenow", n); first.go(); if (n >= 50) rest.go();
}

let raf = 0, wait = 0, last = 0, time = 0, next = 0, born = 0;     // time = 흐른 시간, next = 다음에 보여 줄 순서, born = 로딩 화면이 뜬 시각
function loop(t) {                                                // 화면이 새로 그려질 때마다 반복
  if (!time && !mathReady() && performance.now() - born < 700) { last = t; raf = requestAnimationFrame(loop); return; }   // 첫 숫자부터 수식으로 나오게 수식 도구를 잠깐(길어도 0.7초) 기다림
  time += Math.min(34, t - (last || t - 16)); last = t;          // 그림을 받느라 화면이 멈칫하면 숫자를 건너뛰지 않고 그만큼 늦게
  while (next < plan.length && time >= plan[next].at) show(plan[next++].n);
  if (time >= END) finish(); else raf = requestAnimationFrame(loop);
}
// 2026-12-26 사용자 "다시 모래시계가 제일 처음에" → 끝나면 우주(#globe)로. replace = 우주에서 뒤로 가기 해도 로딩 화면이 또 안 나옴
function finish() {
  stop(); if (!window.letIn) { wait = setTimeout(finish, 50); return; }   // 2026-12-29 숫자가 먼저 시작하므로, 느린 인터넷에서는 나머지 코드(room.js)가 올 때까지 마지막 숫자에서 기다림
  letIn(); location.replace(globeOK ? "#globe" : "#room");
}
window.startHourglass = () => {                                   // 처음부터 시작
  if (raf || wait) return;                                          // 이미 돌고 있으면 그대로 (맨 아래에서 먼저 시작해 둠)
  born = performance.now(); last = time = next = 0; now.textContent = ""; land.classList.remove("out");
  if (calm.matches) { show(nums.at(-1)); wait = setTimeout(finish, 1500); }   // 움직임 줄이기 설정이면 마지막 숫자만
  else raf = requestAnimationFrame(loop);
};
const stop = () => { cancelAnimationFrame(raf); clearTimeout(wait); raf = wait = 0; };
window.stopHourglass = () => { stop(); first.go(); rest.go(); land.classList.add("out"); };   // 로딩 화면 치우기
$("skip").onclick = () => { if (performance.now() - born > 500) finish(); }; // 화면 아무 데나 누르면 바로 넘어감 (버튼을 두 번 눌렀을 때 건너뛰지 않게 처음 0.5초는 무시)
if (!document.documentElement.classList.contains("again")) startHourglass();   // 다른 파일을 기다리지 않고 바로 시작 (새로고침이면 랜딩을 건너뜀)
}
