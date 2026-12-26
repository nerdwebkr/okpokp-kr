// 교실: 그림 위 누르는 자리, 카메라 이동, 영상 화면, 문서 펼치기
{
const $ = id => document.getElementById(id);
// 그림 속 물건 위치 [왼쪽%, 위%, 너비%, 높이%] (루멕의 pos와 같은 방식)
// 2026-12-21 사용자 "강사 위치를 조금 더 오른쪽으로 옮겨주면서 크기도 살짝 줄여줘" → 32cm 이동, 90% 크기로 교탁에 맞춤.
// 2026-12-21 사용자 "칠판은 선생님이 있는 곳까지만 ... 게시판도 칠판 왼쪽에만"
// 2026-12-21 실제 강의실 사진 기준 전자칠판, 안내판, 오른쪽 교탁 위치 재정렬.
// 2026-12-21 사용자: 다섯 줄 가운데 통로로 옮긴 시점과 교탁·문 간격에 맞춘 좌표.
// 2026-12-21 사진과 동일한 좌우 두 자리씩 배치에 맞춰 앞벽의 클릭 영역 유지.
// 2026-12-27 앞벽을 0.8m 당기며(art/draw360.py EYE 8.55→7.75) 깊이별로 눈높이 점 중심 확대: 벽 위 물건(칠판·게시판·시계) ×8.51/7.71, 교탁 뒤 강사 ×7.55/6.75, 천장 프로젝터 ×4.56/3.76
const POS = { board: [38.327, 37.208, 25.106, 19.764], left: [27.024, 34.409, 9.357, 18.776], projector: [46.726, 0.125, 6.549, 10.551], teacher: [63.688, 41.624, 8.202, 25.188], lens: [50.0, 9.827], clock: [51.319, 28.518, 2.365, 4.205] };
const FOOT = document.body.classList.contains("notext") ? 0 : 66;   // 폰 아래 버튼 줄 높이 (글씨를 숨기면 버튼 줄도 없음)
const world = $("world"), view = $("view"), RATIO = 16 / 9;
const put = (el, [l, t, w, h]) => Object.assign(el.style, { left: l + "%", top: t + "%", width: w + "%", height: h + "%" }); // 물건 자리에 놓기
put($("chalk"), POS.board); put($("lit"), POS.board); put($("pinL"), POS.left); put($("proj"), POS.projector); put($("teacher"), POS.teacher); put($("clock"), POS.clock);

// 게시판에 문서 붙이기
for (const [id, d] of Object.entries(DOCS)) {
  const b = document.createElement("button"); b.className = "pin"; b.setAttribute("aria-label", d.title); b.innerHTML = `<b>${d.title}</b>${d.mini}`; put(b, d.at);
  b.style.cssText += `--c:${d.c};--p:${d.p};--r:${d.r}deg`; b.onclick = () => { if (!dragged) location.hash = id; };
  $("pinL").append(b);
}
// 빛줄기 모양: 렌즈에서 칠판 네 모서리로
const [bl, bt, bw, bh] = POS.board; document.querySelector("#beam path").setAttribute("d", `M${POS.lens[0] - 1} ${POS.lens[1]}H${POS.lens[0] + 1}L${bl + bw} ${bt}V${bt + bh}H${bl}V${bt}Z`);
// 날짜와 시계 (지금 시간)
const now0 = new Date(); $("day").innerHTML = `${now0.getMonth() + 1}월 ${now0.getDate()}일<br>${"일월화수목금토"[now0.getDay()]}요일`;
const clock = () => { const d = new Date(), m = d.getMinutes(), h = d.getHours() % 12 + m / 60; $("clock").innerHTML = Array.from({ length: 12 }, (_, i) => `<line y1="-41" y2="${i % 3 ? -36 : -31}" stroke-width="0" transform="rotate(${i * 30})"/>`).join("") + `<line y1="5" y2="-19" stroke-width="8" transform="rotate(${h * 30})"/><line y1="7" y2="-29" stroke-width="5.5" transform="rotate(${m * 6})"/>`; };
clock(); setInterval(clock, 20000);

// ---- 카메라: 모래시계에서 강의실로 들어올 때 그림 전체를 옮기고 키움
let W, Ht, vw, vh, half = 36.5, where = "room", zm = 1, zx = 0, zy = 0, zmin = 1;   // zmin = 손가락으로 줄일 수 있는 가장 작은 배율, half = 화면 한가운데에서 가장자리까지 보이는 각도(도), zm·zx·zy = 폰에서 손가락으로 확대한 배율과 옮긴 만큼(px)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function size() {                                                  // 화면을 빈틈없이 덮는 그림 크기 구하기
  vw = innerWidth; vh = innerHeight; const narrow = vw / vh < 1.28; document.body.classList.toggle("narrow", narrow);
  // 2026-12-26 사용자 "휴대폰에서는 화면을 축소해서 한 화면에 다 보이게" → 세로로 긴 화면(narrow)은 그림 폭을 화면 폭에 맞춰 양옆이 안 잘리게 (남는 위아래는 빈 곳). 넓은 화면은 전처럼 꽉 채움
  // 2026-12-27 사용자 "지금 사이트보면 너무 가까워. 사진처럼 좀 띄워주라" → 두 안(A: 천장부터 바닥까지 다 보임, B: 중간) 중 "중간 거리로" 결정.
  // 넓은 화면에서 그림 폭을 화면 높이 ÷ FAR보다 크게 하지 않아 조금 멀리서 봄. FAR가 클수록 멀어짐 (.892857이면 벽 그림 높이 89.286u 전체가 보임, .5625면 예전처럼 꽉 채움)
  const FAR = .676;
  // 2026-12-27 사용자 "모바일에서는 지금 위 아래 여백이 생겨있는데 여백 없어졌음 좋겠어. balmingtiger.com 이 사이트를 참고해서" → 12-26의 "한 화면에 다 보이게"를 바꿈.
  // 세로로 긴 화면도 참고 사이트처럼 화면을 꽉 채움: 벽 그림 높이(폭의 0.892857배)가 화면 높이보다 크게. 벽 조각이 만나는 곳은 위아래가 조금 짧아 보여서(최대 약 9%) .80으로 넉넉히.
  // 대신 양옆이 잘리므로 손가락으로 밀어서 둘러본다(아래 "밀어서 둘러보기")
  // 2026-12-27 사용자 "휴대폰에서도 좀 더 멀리서 보이게" → 폰 거리 NEAR를 .80에서 키움 (클수록 멀어짐, .892857이면 벽 가운데 위아래가 화면에 딱 맞음).
  // 그보다 멀면 벽 그림 위아래가 화면보다 짧아지는데, 그림 맨 위는 민무늬 천장·맨 아래는 민무늬 바닥이라 남는 곳을 같은 색으로 칠해 이어 보이게 함(아래 view 배경)
  const NEAR = 1.6;                                                     // 12-27 처음 1.1 → "조금만 더 멀리" 1.25 → "앞 화면 끝자리가 짤려"로 1.6 (1.25·1.6·1.8·2.0 비교 그림 중 추천)
  // 2026-12-27 사용자 "천장이 중간에 끊켜있어서 ... 전체가 다 정육면체로 이어진 느낌" → 민무늬로 칠하던 위아래에 천장(등·격자)·바닥 그림(-up/-dn.webp)을 이어 붙임.
  // (index.html의 .face>img.up/.dn) view 배경색은 그 그림이 오기 전까지 위아래를 메워 줌
  // 2026-12-27 사용자 "구 누르면 뜨는 화면 내가 보낸 사진 정도로 확대 해줘" → 폰의 처음 크기를 보낸 사진(402×674 화면, 그림 폭 약 623px)에 맞춰 약 1.5배 가깝게.
  // CLOSE = 화면 높이 기준, WIDE = 화면 폭 기준(길쭉한 폰에서도 사진만큼 양옆이 보이게). 예전 거리 NEAR는 손가락으로 오므렸을 때 가장 멀리 보는 크기로 남김(zmin)
  const CLOSE = 1.08, WIDE = 1.55;
  const h = vh - (narrow ? FOOT : 0); W = narrow ? Math.max(vw, h / NEAR, Math.min(h / CLOSE, vw * WIDE)) : Math.min(Math.max(vw, h * RATIO), h / FAR); Ht = W / RATIO;
  half = Math.max(36.5, Math.atan(vw / 2 / (W * .714286)) * 57.2958 + 1.5);   // 멀리서 보면 옆으로 더 넓게 보이므로 그만큼 옆벽 조각도 그림
  zmin = narrow ? Math.max(vw, h / NEAR) / W : 1;
  zm = 1; zx = zy = 0;                                                 // 창 크기가 바뀌면 손가락 확대는 처음으로
  world.style.width = W + "px"; world.style.height = Ht + "px"; world.style.setProperty("--u", W / 100 + "px"); camera(false);
}
function camera(move) {                                            // where 값에 맞는 곳을 비추기
  world.classList.toggle("move", move);
  if (!move) world.style.transitionDuration = "";                    // 느린 움직임을 꺼서 바로 따라오게
  let cx = .5, cy = .44, s = 1; const at = (p, k) => { cx = (p[0] + p[2] / 2) / 100; cy = (p[1] + p[3] / 2) / 100; s = k; };
  if (where === "land") at(POS.board, Math.max(vw / (W * bw / 100), vh / (Ht * bh / 100)));
  const foot = document.body.classList.contains("narrow") ? FOOT : 0, sx = vw - W * s, sy = vh - foot - Ht * s;   // sx, sy = 화면에 남는 폭·높이 (그림이 화면보다 작으면 양수)
  const x = sx >= 0 ? sx / 2 : clamp(vw / 2 - cx * W * s, sx, 0), y = sy >= 0 ? (vh - foot) * (document.body.classList.contains("narrow") ? .47 : .5) - .507143 * Ht * s : clamp((vh - foot) / 2 - cy * Ht * s, sy, 0);   // 남으면 가운데(세로는 눈높이 .507143이 화면 한가운데, 폰은 보낸 사진처럼 살짝 위 47%에 오게: 벽 그림이 눈높이 위아래로 똑같이 뻗어 있어서), 모자라면 보고 싶은 곳에 맞추되 빈틈 없이
  // 손가락 확대(zm, zx, zy)는 지금 화면 위에 한 번 더 겹쳐서: 화면 점 p → zm·p + (zx, zy)
  world.style.transform = `translate(${zx}px,${zy}px) scale(${zm}) translate(${x}px,${y}px) scale(${s})`;
  // 벽 그림 위·아래 남는 곳: 눈높이 위는 천장색, 아래는 바닥색 (벽 그림 맨 위·아래 색과 같음). 확대하면 눈높이도 따라 움직임
  const eye = (zy + zm * (y + .507143 * Ht * s)).toFixed(1);
  view.style.background = document.body.classList.contains("narrow") ? `linear-gradient(#e3e8eb ${eye}px, #a9b0b5 ${eye}px)` : "";
}

// ---- 360도 돌아보기: yaw = 지금 보는 방향(도). 0 앞, 90 오른쪽, 180 뒤, 270 왼쪽
let yaw = 0, goal = null, spin = 0, tick0 = 0, rear = false, speed = 0;   // goal = 자동으로 돌아갈 방향, rear = 지금 뒤(뒷자리)를 보는지, speed = 손을 뗀 뒤 미끄러지는 속도
const cube = $("cube"), faces = [...document.querySelectorAll(".face")].map(el => ({ el, a: -parseFloat(el.style.getPropertyValue("--a")) + (el.matches(".wl") ? -34.8 : el.matches(".wr") ? 34.8 : 0), h: el.matches(".mid3") ? 24.7 : 10.4 })); // a = 조각이 있는 방향, h = 조각 반너비(도)
const gapTo = a => ((a - yaw) % 360 + 540) % 360 - 180;              // 지금 방향에서 a까지 가장 가까운 각도 차이
function turn() {                                                    // yaw만큼 벽들을 돌리고, 안 보이는 조각은 숨김 (폰이 덜 힘들게)
  cube.style.setProperty("--yaw", yaw + "deg");
  for (const f of faces) f.el.style.visibility = Math.abs(gapTo(f.a)) - f.h < half ? "visible" : "hidden";
  const k = Math.abs(gapTo(0)) < 12 ? "C" : gapTo(0) > 0 ? "L" : "R"; document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.x === k));
  if (where === "guide") place();                                    // 안내 창 설명도 같이 따라 움직임
}
function roll(now) {                                                 // 매 장면마다: 목표로 돌거나, 관성으로 미끄러지기
  const ms = Math.min(40, now - (tick0 || now - 16)); tick0 = now;
  if (goal !== null) { const d = goal - yaw; yaw += d * (1 - Math.exp(-ms / 170)); if (Math.abs(d) < .05) { yaw = goal; goal = null; } }
  else { yaw += speed * ms; speed *= Math.exp(-ms / 320); if (Math.abs(speed) < .002) speed = 0; }   // 밀 수 있는 끝에서 멈춤
  turn(); spin = goal !== null || speed ? requestAnimationFrame(roll) : 0; if (!spin) tick0 = 0;
}
const go = () => { if (!spin) spin = requestAnimationFrame(roll); };
const still = matchMedia("(prefers-reduced-motion:reduce)");
function lookAt(a) { goal = yaw + gapTo(a); speed = 0; if (still.matches) { yaw = goal; goal = null; turn(); } else go(); } // a 방향으로 돌기 (가까운 쪽으로)
// 2026-12-26 사용자 "직접 드래그해서 강의실을 돌리는 게 아니라 화살표를 누르면 뒷자석들이 보이게 해줘. 그래야만 앉아있는 캐릭터 하나 하나에 기능을 넣을 수 있으니까"
// → 손으로 끌기·휠로 돌리기를 없애고, 보는 방향을 앞(칠판)과 뒤(뒷자리) 두 곳으로만 고정. 화살표 한 번 = 반 바퀴. ← 는 왼쪽으로, → 는 오른쪽으로 돌아서 감
function flip(k) {                                                   // 앞 ↔ 뒤
  unzoom(); const from = goal ?? yaw; rear = Math.abs(((180 - from) % 360 + 540) % 360 - 180) >= 90;
  const to = rear ? 180 : front(), d = ((k > 0 ? to - from : from - to) % 360 + 360) % 360;
  goal = from + k * d; speed = 0; if (still.matches) { yaw = goal; goal = null; turn(); } else go();
}
// ---- 손가락으로 확대·축소 (폰처럼 세로로 긴 화면만). PC는 전처럼 화살표로만
// 2026-12-27 사용자 "구 눌러서 교실 들어간 다음에 교실도 손가락으로 확대 축소 되게 만들어줘. 지금처럼 왼쪽 오른쪽 살짝 움직이게 하는 게 아니라"
// → 12-27의 "밀어서 좌우로 살짝 돌리기"를 없애고, 두 손가락으로 지금 화면을 사진처럼 확대(1~ZMAX배), 확대한 상태에서 한 손가락으로 끌면 이동.
// 확대해도 처음 화면 밖으로는 안 나감. 화살표로 앞·뒤를 바꾸거나 우주로 나가면 처음 크기로
const ZMAX = 3, fingers = new Map();
let dragged = false;                                                 // dragged = 방금 손가락을 밀었는지 (밀다가 뗀 걸 게시판·프로젝터 누르기로 치지 않게)
function zoomBy(dx, dy, k, mx, my) {                                 // dx,dy만큼 옮기고 (mx,my)를 중심으로 k배
  const z = clamp(zm * k, zmin, ZMAX); k = z / zm;
  zx = mx + dx - (mx - zx) * k; zy = my + dy - (my - zy) * k; zm = z;   // 손가락 밑 그림이 계속 손가락 밑에
  if (zm < 1) { zx = vw * (1 - zm) / 2; zy = vh * (1 - zm) / 2; }        // 처음보다 멀리 볼 때는 늘 화면 가운데
  else { zx = clamp(zx, vw - vw * zm, 0); zy = clamp(zy, vh - vh * zm, 0); }
  camera(false);
}
function unzoom() { if (zm !== 1 || zx || zy) { zm = 1; zx = zy = 0; camera(false); } }
view.addEventListener("pointerdown", e => {
  if (!fingers.size) dragged = false;
  if (where !== "room" || !document.body.classList.contains("narrow") || e.target.closest(".turn,#nav,#again")) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]);   // 지금 자리, 처음 자리
  if (fingers.size > 1) dragged = true;
});
addEventListener("pointermove", e => {
  const f = fingers.get(e.pointerId); if (!f) return;
  if (Math.hypot(e.clientX - f[2], e.clientY - f[3]) > 7) dragged = true;
  if (fingers.size === 1) { if (dragged) zoomBy(e.clientX - f[0], e.clientY - f[1], 1, f[0], f[1]); }
  else {
    const o = [...fingers].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(f[0] - o[0], f[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
    zoomBy((e.clientX - f[0]) / 2, (e.clientY - f[1]) / 2, d0 > 4 ? d1 / d0 : 1, (f[0] + o[0]) / 2, (f[1] + o[1]) / 2);
  }
  f[0] = e.clientX; f[1] = e.clientY;
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => fingers.delete(e.pointerId));
addEventListener("keydown", e => { if (where !== "room") return; if (e.key === "ArrowLeft") flip(-1); if (e.key === "ArrowRight") flip(1); });
$("tl").onclick = () => flip(-1); $("tr").onclick = () => flip(1);
document.querySelectorAll("#nav button").forEach(b => b.onclick = () => lookAt({ L: -22, C: 0, R: 22 }[b.dataset.x]));

// 지구본이 다 펼쳐졌을 때 강의실 화면과 딱 맞도록, 눈높이 위치와 크기를 알려 줌
window.roomEye = () => { const m = new DOMMatrix(world.style.transform); return { x: m.e + W / 2 * m.a, y: m.f + Ht * .507143 * m.a, F: W * .714286 * m.a }; };

// ---- 안내 창: 교실을 살짝 어둡게 하고 버튼마다 무엇인지 알려 줌
// 2026-12-22 사용자 "매번 띄우는 걸로" → 모래시계나 지구본에서 들어올 때마다 guide = true, X를 눌러야 false
let guide = true, wait;
const tips = [...Object.entries(DOCS).map(([id, d]) => ({ id, ...d, icon: `<i style="background:${d.c}">${d.mini}</i>` })), { id: "video", title: "영상 수업", tell: VIDEO_TELL, icon: `<i style="background:#f7f4ea url(projector.webp) center/88% auto no-repeat"></i>` }].map(t => {
  const b = document.createElement("button"); b.className = "tip"; b.innerHTML = `${t.icon}<span><b>${t.title}</b><small>${t.tell}</small></span>`; b.onclick = () => { location.hash = t.id; }; $("tips").append(b); return b;
});
const roomy = () => vw / 2 + (POS.left[0] / 100 - .5) * W >= 236;     // 게시판 왼쪽에 설명 놓을 자리가 있는지 (폰은 없음)
function front() {                                                   // 앞을 볼 때의 방향. 폰: 게시판이 화면 밖에 있으니 왼쪽 끝에 보일 만큼만 살짝 돈 방향
  const F = .714286, deg = x => Math.atan(x / F) * 57.2958; return roomy() ? 0 : Math.min(0, deg(POS.left[0] / 100 - .5) - deg((16 - vw / 2) / W));
}
function aim() { rear = false; lookAt(front()); }                    // 안내 창: 앞을 봄
function place() {                                                   // 밝게 남길 자리를 뚫고, 설명을 그 옆에 놓기
  const box = (id, k) => { const r = $(id).getBoundingClientRect(); return { l: r.left - k, r: r.right + k, t: r.top - k, b: r.bottom + k, y: (r.top + r.bottom) / 2 }; };
  const B = box("pinL", 8), P = box("proj", 10), hole = r => `M${r.l} ${r.t}H${r.r}V${r.b}H${r.l}Z`, wires = [];
  const set = (i, x, w) => { tips[i].style.width = Math.round(w) + "px"; tips[i].x = x; return tips[i].offsetHeight; };
  const move = (i, y) => { tips[i].style.transform = `translate(${Math.round(tips[i].x)}px,${Math.round(y)}px)`; };
  const wire = (x1, y1, x2, y2) => wires.push(`M${x1} ${y1}Q${(x1 + x2) / 2} ${y1} ${x2} ${y2}`);
  if (roomy()) {                                                     // PC: 왼쪽 종이는 왼쪽에, 오른쪽 종이는 오른쪽에
    const lw = Math.min(330, B.l - 52), rw = Math.min(330, vw - B.r - 52), ph = set(4, P.r + 40, Math.min(330, vw - P.r - 128)), py = Math.max(12, P.y - ph / 2);
    move(4, py); wire(P.r, P.y, P.r + 36, py + ph / 2);
    for (const [col, x, w, from, to] of [[0, B.l - 40 - lw, lw, B.l, B.l - 36], [1, B.r + 40, rw, B.r, B.r + 36]]) {
      const h = [set(col, x, w), set(col + 2, x, w)], top = Math.max(col ? py + ph + 10 : 12, Math.min(B.y - 7 - h[0], vh - 12 - h[0] - h[1] - 14)), y = [top, top + h[0] + 14];
      for (const k of [0, 1]) { move(col + k * 2, y[k]); const p = $("pinL").children[col + k * 2].getBoundingClientRect(); wire(from, (p.top + p.bottom) / 2, to, y[k] + h[k] / 2); }
    }
  } else {                                                           // 폰: 게시판 오른쪽에 네 개를 세로로. 그림이 같아서 짝을 알 수 있음
    // 2026-12-26 폰은 강의실이 화면 폭에 맞게 작아져 위에 빈 곳이 생김 → 자리가 되면 영상 설명을 프로젝터 위 빈 곳에 넓게 놓음
    // 2026-12-27 폰 화면을 가깝게 하면서 설명이 위로 올라가 X 버튼과 겹침 → 오른쪽 끝이 X 버튼(폭 약 66px) 앞에서 끝나게
    const uw = Math.min(320, vw - 24, 2 * (vw - 66 - (P.l + P.r) / 2)), uh = set(4, clamp((P.l + P.r) / 2 - uw / 2, 12, vw - 12 - uw), uw), up = P.t - 22 - uh >= 12;
    let pw, ph, py;
    if (up) { ph = uh; py = P.t - 22 - uh; move(4, py); wire((P.l + P.r) / 2, P.t, tips[4].x + uw / 2, py + uh); }
    else { pw = Math.min(280, P.l - 40); ph = set(4, P.l - 28 - pw, pw); py = Math.max(12, P.y - ph / 2); move(4, py); wire(P.l, P.y, P.l - 24, py + ph / 2); }
    const n = vh < 480 ? 2 : 1, x = B.r + 12, w = Math.min(300, (vw - x - 10 - 8 * (n - 1)) / n);   // n = 몇 줄로 나눌지 (눕힌 폰은 높이가 모자라서 두 줄)
    const h = [0, 1, 2, 3].map(i => set(i, x + i % n * (w + 8), w)), rows = n === 1 ? h : [Math.max(h[0], h[1]), Math.max(h[2], h[3])], all = rows.reduce((a, b) => a + b, 8 * (rows.length - 1));
    let y = Math.max(Math.max(P.b, up ? 0 : py + ph) + 12, Math.min(B.y - all / 2, vh - 12 - all)); rows.forEach((k, j) => { for (let c = 0; c < n; c++) move(j * n + c, y); y += k + 8; });
  }
  $("shadow").setAttribute("d", `M0 0H${vw}V${vh}H0Z${hole(B)}${hole(P)}`); $("wires").setAttribute("d", wires.join(""));
}
function showGuide(on) { $("guide").classList.toggle("show", on); view.classList.toggle("guiding", on); }
$("enterRoom").onclick = () => { guide = false; where = "room"; showGuide(false); };  // X = 비로소 교실로

// ---- 영상 화면
let cat = Object.keys(VIDEOS)[0], cur = 0;
const shot = (v, size) => `<img src="https://i.ytimg.com/vi/${v.youtube}/${size}${v.frame || "default"}.jpg" alt="" decoding="sync" draggable="false">`; // 유튜브 썸네일 (hq = 목록용, maxres = 큰 화면용)
function tv(play) {                                                // 지금 고른 카테고리와 영상 보여 주기 (play = 바로 재생)
  $("cats").innerHTML = Object.keys(VIDEOS).map(k => `<button role="tab" aria-selected="${k === cat}">${k}</button>`).join("");
  [...$("cats").children].forEach(b => b.onclick = () => { cat = b.textContent; cur = 0; tv(); });
  const L = VIDEOS[cat], v = L[cur];
  $("list").innerHTML = L.map((x, i) => `<button aria-current="${i === cur}"><span>${shot(x, "hq")}</span><span>${x.title}<small>${x.len}</small></span></button>`).join("");
  [...$("list").children].forEach((b, i) => { b.onclick = () => { cur = i; tv(true); }; });
  // 2026-12-22 사용자 "유튜브 영상 사이트에서 바로 볼 수 있게, 링크 연동이 아니라" → 새 창 링크 대신 이 자리에서 재생
  const film = `<div id="screen"><iframe src="https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&rel=0&playsinline=1&hl=ko" title="유튜브 영상" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  $("play").innerHTML = (play ? film : `<button id="screen" aria-label="재생">${shot(v, "maxres")}<u></u></button>`) + `<div><h3></h3><p>${cat}, ${v.len}</p></div>`;
  if (!play) $("screen").onclick = () => tv(true);
  $("play").querySelector("h3").textContent = v.title;
}
// ---- 주소 끝 #이름 하나 = 화면 하나 (뒤로가기가 닫기가 됨)
let back = null, entered = false;                                  // entered = 이번에 열고 나서 모래시계를 지나왔는지
window.letIn = () => { entered = true; };
function route() {
  // 2026-12-26 사용자 "다시 모래시계가 제일 처음에" → 순서: #start 모래시계 → #globe 우주(행성이 이미 다 나와 있음) → 공을 누르면 펼쳐지며 #room 강의실
  // 주소에 #room 등이 남아 있어도 처음엔 항상 모래시계부터
  let h = location.hash.slice(1);
  if (!entered && h !== "start") { location.replace("#start"); return; }
  if (!(h === "start" || h === "room" || h === "video" || DOCS[h])) h = "globe";
  if (h === "globe" && !globeOK) { location.replace("#room"); return; }   // 3D를 못 쓰는 기기는 우주를 건너뛰고 강의실로
  clearTimeout(wait); showGuide(false);
  $("tvBox").classList.remove("show"); $("docBox").classList.remove("show"); $("play").innerHTML = ""; world.classList.toggle("on", h === "video");
  if (h === "globe" || h === "start") {
    where = h === "globe" ? "globe" : "land"; guide = true; goal = null; rear = false; yaw = 0; zm = 1; zx = zy = 0; fingers.clear(); turn(); camera(false); view.inert = true;
    if (h === "globe") { stopHourglass(); showGlobe(); } else { hideGlobe(); startHourglass(); }
    return;
  }
  hideGlobe();
  const first = where === "land"; stopHourglass(); view.inert = h !== "room"; const wasOpen = where === "popup";
  if (h === "room") {
    where = guide ? "guide" : "room"; world.style.transitionDuration = first ? "1.9s" : ""; camera(true);
    const open = () => { if (guide) { aim(); place(); showGuide(true); } (wasOpen && back ? back : guide ? $("enterRoom") : view).focus({ preventScroll: true }); };
    if (first && guide && !still.matches) wait = setTimeout(open, 1900); else open(); return;   // 모래시계에서 바로 오면 다가가는 게 끝난 뒤에
  }
  world.style.transitionDuration = ""; back = document.activeElement === document.body ? null : document.activeElement;
  // 2026-12-22 사용자 "확대하지 말고 그 자리에서 창을 띄우자" → 다가가거나 돌아보지 않고, 보던 화면 위에 바로 창을 띄움
  where = "popup"; camera(true); const box = $(h === "video" ? "tvBox" : "docBox");
  if (h === "video") tv();
  else { const d = DOCS[h]; $("docT").textContent = d.title; $("docS").textContent = d.sub; $("docB").innerHTML = d.html(); $("doc").scrollTop = 0; }
  box.classList.add("show"); box.querySelector(".close").focus();
}
const close = () => location.replace("#room");                     // 닫기 = 교실로
$("proj").onclick = () => { if (!dragged) location.hash = "video"; };
$("again").onclick = () => { location.hash = "start"; };
document.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
for (const id of ["tvBox", "docBox"]) $(id).onclick = e => { if (e.target.id === id) close(); }; // 바깥 누르면 닫기
addEventListener("keydown", e => { if (e.key === "Escape" && where === "guide") $("enterRoom").click(); else if (e.key === "Escape" && !["", "#room"].includes(location.hash)) close(); });
addEventListener("hashchange", route); addEventListener("resize", () => { size(); if (where === "guide") { aim(); place(); } });
where = "globe"; size(); route();
}
