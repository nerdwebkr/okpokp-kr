// 모래시계 (사이트에 들어오면 제일 먼저 나옴): 모래알 100개 = 100%. 한 알이 좁은 목을 지날 때마다 1%씩 올라감
{
const $ = id => document.getElementById(id);                     // 화면 요소 찾는 짧은 이름
const tex = (el, t) => {                                          // 수식을 예쁘게 그리는 함수
  if (window.katex) katex.render(t, el, { throwOnError: false }); // KaTeX가 있으면 수식으로
  else el.textContent = t;                                        // 못 받았으면 글자 그대로
};
window.tex = tex;                                                 // 다른 파일에서도 쓰게 열어 둠

const land = $("land"), cv = $("hg"), ctx = cv.getContext("2d");
const N = 100, TAU = Math.PI * 2;
// 2026-12-21 사용자 "모래시계만 크롭해서 바꿔줘" → 실제 사진만 오려 같은 회전 애니메이션으로 표시.
const photo = new Image();
photo.onload = () => { if (S && !land.classList.contains("out")) draw(performance.now()); };
photo.src = "hourglass-photo.webp";
let S, H, R, r, neck, dpr, grains;                       // 크기들: H=위아래 반 높이, R=유리 반지름, r=모래알 반지름
let angle, spin, count, state, timer, half, raf = 0, last, acc = 0; // 진행 상태

const width = y => {                                              // 높이 y에서 유리의 반너비 (모래시계 곡선)
  const t = Math.min(1, Math.abs(y) / H);
  const s = Math.pow(Math.sin(Math.min(1, t / .66) * Math.PI / 2), 1.7);
  return neck + (R - neck) * s * (t > .66 ? 1 - .1 * ((t - .66) / .34) ** 2 : 1);
};

function setup() {                                                // 화면 크기에 맞춰 처음 상태 만들기
  const vw = innerWidth, vh = innerHeight;
  S = Math.max(36, Math.min(45, vh * .05));                       // 모래시계 전체 크기 (2026-12-20 사용자 "반으로 더 줄여줘")
  H = S * .40; R = S * .215; r = S * .0172; neck = r * 1.5;
  dpr = Math.min(3, Math.max(2, devicePixelRatio || 1));
  const box = S * 1.18; // 사진을 뒤집을 때 모서리가 잘리지 않을 여유
  cv.width = cv.height = box * dpr; cv.style.width = cv.style.height = box + "px";
  grains = Array.from({ length: N }, (_, i) => ({                 // 모래알 100개를 아래 칸에 쌓기
    x: (i % 9 - 4) * r * 2.05 + (Math.floor(i / 9) % 2) * r, y: H - r - Math.floor(i / 9) * r * 1.9, px: 0, py: 0, side: 1, go: false, a: Math.random() * TAU,
  }));
  grains.forEach(g => { g.px = g.x; g.py = g.y; });
  angle = 0; spin = null; count = 0; half = 0; timer = 0; last = 0; state = "wait";
  $("now").textContent = "";
}

function flip() { spin = { from: angle, to: angle + Math.PI, t: 0 }; state = "flip"; }  // 180도 뒤집기 시작

const STEPS = Object.keys(FORMULAS).map(Number);                  // 보여 줄 %: formulas.js에 적힌 숫자만
function tick(n) {                                                // 1% 올리기: 숫자 대신 값이 같은 수식 + %
  if (!STEPS.includes(n)) return;
  // 2026-12-26 모래시계가 다시 첫 화면이라 수식 도구(KaTeX)가 아직 안 왔을 수 있음 → 그동안은 TeX 글자 대신 숫자 %만
  if (!window.katex || $("katexCss").media !== "all") { $("now").textContent = n + "%"; $("now").setAttribute("aria-valuenow", n); return; }
  tex($("now"),String.raw`\textstyle ` + FORMULAS[n] + String.raw`\mkern1.5mu\%`); $("now").setAttribute("aria-valuenow", n);
}

const gap = n => { const i = STEPS.findIndex(x => x > n); return i < 0 ? 0 : 130 / (STEPS[i] - (STEPS[i - 1] || 0)); }; // 수식 하나가 0.13초씩 보이게 모래 떨어지는 속도 맞추기(ms)

function physics(dt) {                                            // 모래알 움직임 계산
  const gx = Math.sin(angle) * 1500 * S / 500, gy = Math.cos(angle) * 1500 * S / 500;     // 중력 방향 (모래시계가 돌면 같이 바뀜)
  for (const g of grains) {
    const vx = (g.x - g.px) * .985, vy = (g.y - g.py) * .985; g.px = g.x; g.py = g.y;
    g.x += vx + gx * dt * dt; g.y += vy + gy * dt * dt; g.a += vx / r * .6;
    if (g.go) { g.x *= .8; if (g.y * g.side < -r * 1.1) { g.side *= -1; g.go = false; count++; tick(count); } } // 목을 지나감 → 1%
  }
  for (let k = 0; k < 5; k++) {                                   // 서로 겹치지 않게 여러 번 밀어내기
    for (let i = 0; i < N; i++) { const a = grains[i]; if (a.go) continue;
      for (let j = i + 1; j < N; j++) { const b = grains[j]; if (b.go || a.side !== b.side) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = r * 2;
        if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), p = (m - d) / d * .5; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } } }
    for (const g of grains) {                                     // 유리 벽 안에 가두기
      if (g.y > H - r) g.y = H - r; if (g.y < -H + r) g.y = -H + r;
      if (!g.go && g.y * g.side < r * .9) g.y = r * .9 * g.side;  // 목은 차례가 된 알만 통과
      const w = width(g.y), sl = (width(g.y + 1) - width(g.y - 1)) / 2, L = Math.hypot(1, sl), d = (Math.abs(g.x) - w) / L + r;
      if (d > 0 && !g.go) { g.x -= Math.sign(g.x) * d / L; g.y += sl * d / L; }
    }
  }
}

function step(ms) {                                               // 한 장면 진행
  const dt = 1 / 120;
  if (state === "wait") { timer += ms; if (timer > 120) { timer = 0; flip(); } }
  else if (state === "flip") {
    spin.t = Math.min(1, spin.t + ms / 420); const e = spin.t < .5 ? 4 * spin.t ** 3 : 1 - (-2 * spin.t + 2) ** 3 / 2; // 부드럽게 시작하고 멈춤
    angle = spin.from + (spin.to - spin.from) * e; if (spin.t === 1) { state = "pour"; timer = 50; }
  } else if (state === "pour") {
    timer -= ms; const up = -Math.sign(Math.cos(angle)); let sent;
    while (timer <= 0 && (sent = count + grains.filter(g => g.go).length) < (half + 1) * 50) { // 빠를 땐 한 번에 여러 알                   // 목에 제일 가까운 알 하나를 떨어뜨림
      let best = null; for (const g of grains) if (!g.go && g.side === up && (!best || Math.abs(g.y) < Math.abs(best.y))) best = g;
      if (best) { best.go = true; best.y = r * .5 * up; best.x *= .3; best.px = best.x; best.py = best.y + 2.2 * up; }
      timer += gap(sent);
    }
    if (count >= (half + 1) * 50) { half++; timer = 0; state = half < 2 ? "rest" : "done"; }
  } else if (state === "rest") { timer += ms; if (timer > 80) { timer = 0; flip(); } }   // 50%에서 한 번 더 뒤집기
  else if (state === "done") { timer += ms; if (timer > 350) { state = "end"; finish(); } }
  acc += ms; while (acc > 8.4) { physics(dt); acc -= 8.4; }       // 화면 주사율이 달라도 같은 속도로
}

function draw(now) {                                             // 모래시계 사진만 회전시키고 원래 진행 시간은 그대로 둔다.
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,cv.width,cv.height);
  if (!photo.complete || !photo.naturalWidth) return;
  ctx.translate(cv.width/2,cv.height/2); ctx.rotate(angle); ctx.scale(dpr,dpr);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  const h=S, w=h*photo.naturalWidth/photo.naturalHeight;
  ctx.drawImage(photo,-w/2,-h/2,w,h);
}

const FAST = 1.58;                                                // 2026-12-22 사용자 "모래시계 2.5초로" → 빠르기 배수 (키우면 더 빨리 끝남)
function loop(now) {                                              // 화면이 새로 그려질 때마다 반복
  const ms = Math.min(34, now - (last || now - 16)); last = now; step(ms * FAST); draw(now);
  raf = state === "end" ? 0 : requestAnimationFrame(loop);
}
// 2026-12-26 사용자 "다시 모래시계가 제일 처음에" → 끝나면 우주(#globe)로. replace = 우주에서 뒤로 가기 해도 모래시계가 또 안 나옴
function finish() { letIn(); location.replace(globeOK ? "#globe" : "#room"); }
let born = 0;                                                     // 모래시계가 뜬 시각
window.startHourglass = () => {                                   // 처음부터 시작
  born = performance.now();
  cancelAnimationFrame(raf); land.classList.remove("out"); setup();
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) { draw(0); tick(100); setTimeout(() => { if (!land.classList.contains("out")) finish(); }, 1500); return; } // 움직임 줄이기 설정이면 멈춘 그림만
  raf = requestAnimationFrame(loop);
};
window.stopHourglass = () => { cancelAnimationFrame(raf); raf = 0; land.classList.add("out"); }; // 랜딩 치우기
window.hgTest = { step, draw, get count() { return count; }, get state() { return state; } };
$("skip").onclick = () => { if (performance.now() - born > 500) finish(); }; // 화면 아무 데나 누르면 바로 넘어감 (버튼을 두 번 눌렀을 때 건너뛰지 않게 처음 0.5초는 무시)
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!land.classList.contains("out")) startHourglass(); }, 250); }); // 창 크기가 바뀌면 다시 맞춤
}
