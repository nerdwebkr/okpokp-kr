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
// 2026-12-28 사용자 "강사 이미지도 다른 캐릭터처럼 테두리 없애줘, 크기를 아주 살짝 키워도" → 테두리 없는 teacher.webp(art/cut.py), 아래쪽을 고정하고 6% 크게
// 2026-12-28 사용자 "선생님과 교탁 위치를 칠판과 살짝 겹치게 살짝만 왼쪽으로" → 강사 63.533→61.733 (0.17m), 교탁은 art/classroom.py podium(1.50)
// 2026-12-28 ebd = 전자칠판 사진 전체(테두리 포함), board = 그 안의 화면. 크기는 예전 검은 칠판과 같다
const POS = { ebd: [37.277, 35.635, 26.652, 24.048], board: [38.327, 37.208, 25.106, 19.764], left: [27.024, 34.409, 9.357, 18.776], projector: [46.726, 0.125, 6.549, 10.551], teacher: [61.733, 40.457, 8.513, 26.355], lens: [50.0, 9.827], clock: [51.319, 28.518, 2.365, 4.205] };
const FOOT = document.body.classList.contains("notext") ? 0 : 66;   // 폰 아래 버튼 줄 높이 (글씨를 숨기면 버튼 줄도 없음)
const world = $("world"), view = $("view"), RATIO = 16 / 9;
const put = (el, [l, t, w, h]) => Object.assign(el.style, { left: l + "%", top: t + "%", width: w + "%", height: h + "%" }); // 물건 자리에 놓기
put($("spongeHotspot"), [28.3, 71.8, 15.2, 11.2]); put($("spongeBody"), [23.929, 34.048, 23.214, 64.286]); put($("ebd"), POS.ebd); put($("chalk"), POS.board); put($("lit"), POS.board); put($("pinL"), POS.left); put($("proj"), POS.projector); put($("teacher"), POS.teacher); put($("clock"), POS.clock);

// 게시판에 문서 붙이기
for (const [id, d] of Object.entries(DOCS)) {
  const b = document.createElement("button"); b.className = d.mini.startsWith("<img") ? "pin sheet" : "pin"; b.dataset.id = id; b.setAttribute("aria-label", "게시판 크게 보기, " + d.title); b.innerHTML = `<b>${d.title}</b>${d.mini.replace("<img src=", "<img data-src=")}`; put(b, d.at);
  b.style.cssText += `--c:${d.c};--p:${d.p};--r:${d.r}deg`;
  $("pinL").append(b);
}
$("pinL").onclick = e => { const p = e.target.closest(".pin"); if (dragged) return; if (where === "room") location.hash = "board"; else if (p) location.hash = p.dataset.id; };   // 교실에서는 큰 게시판 창(friends.js board), 안내 창에서는 그 종이를 바로
// 빛줄기 모양: 렌즈에서 칠판 네 모서리로
const [bl, bt, bw, bh] = POS.board; document.querySelector("#beam path").setAttribute("d", `M${POS.lens[0] - 1} ${POS.lens[1]}H${POS.lens[0] + 1}L${bl + bw} ${bt}V${bt + bh}H${bl}V${bt}Z`);
// 날짜와 시계 (지금 시간)
const now0 = new Date(); $("day").innerHTML = `${now0.getMonth() + 1}월 ${now0.getDate()}일<br>${"일월화수목금토"[now0.getDay()]}요일`;
const clock = () => { const d = new Date(), m = d.getMinutes(), h = d.getHours() % 12 + m / 60; $("clock").innerHTML = Array.from({ length: 12 }, (_, i) => `<line y1="-41" y2="${i % 3 ? -36 : -31}" stroke-width="0" transform="rotate(${i * 30})"/>`).join("") + `<line y1="5" y2="-19" stroke-width="8" transform="rotate(${h * 30})"/><line y1="7" y2="-29" stroke-width="5.5" transform="rotate(${m * 6})"/>`; };
clock(); setInterval(clock, 20000);

// ---- 교실 그림 받기. 2026-12-29 사용자 "랜딩 느린 부분 체크해서 빠르게": 예전엔 교실 그림 약 7MB가 우주 그림과 한꺼번에 내려와 우주가 늦었다
// → 우주에 필요한 그림이 다 온 뒤(globe.js) 들어가면 보이는 앞벽부터, 다음에 나머지 벽. 교실로 바로 갈 때(now)는 기다리지 않고 보는 쪽부터 모두
const walls = [...document.querySelectorAll("#world img[data-src]")];
const isNear = im => im.closest(".face").style.getPropertyValue("--a") === (rear ? "180deg" : "0deg");
const take = im => im.src ? im.got : im.got = new Promise(ok => { im.onload = im.onerror = ok; im.src = im.dataset.src; });
let started = false;
window.fetchWalls = async now => {
  if (started && !now) return; const first = !started; started = true; const open = () => document.documentElement.classList.add("walls"); if (now) open(); else window.landRest.then(open);   // walls = 가려 둔 교실의 배치를 계산해도 됨 (index.html)
  const near = walls.filter(isNear).map(im => { if (now) im.fetchPriority = "high"; return take(im); }); if (!now) await Promise.all(near);
  await Promise.all(walls.map(take)); if (first) { await window.ballBig?.catch(() => {}); navigator.serviceWorker?.register("/sw.js").catch(() => {}); }   // 다 받았으면 인터넷이 끊겼을 때 보여 줄 게임(offline.html, 약 3.3MB)을 저장
};
Promise.resolve(window.ballSmall).catch(() => {}).then(() => fetchWalls()); setTimeout(() => fetchWalls(), 4000);                                        // 공 그림이 안 오거나 3D를 못 쓰는 기기도 늦어도 4초 뒤에는

// 친구들 누르는 자리 (2026-12-29 사용자 할 일 목록 초안. 자리·내용은 friends.js)
const { HOTS, MENU, PALS } = window.FRIENDS;
for (const [id, h] of Object.entries(HOTS)) {
  const b = document.createElement("button"); b.className = "hot"; b.id = "hot-" + id; b.setAttribute("aria-label", h.label); put(b, h.at);
  const i = document.createElement("i"); if (id === "ant" || id === "teacher") i.className = "round"; else i.style.setProperty("--m", `url(glow-${id}.webp?v=20261229-31)`); if (h.plain) b.tabIndex = -1, b.classList.add("plain"); else if (id !== "teacher") b.append(i);   // 선생님은 오린 사진이 따로 있어 사진째로 밝힘 (friends.css #teacher)
  if (h.wall === "back" && MENU.some(m => m[1] === id)) {                                 // 메뉴로 부르면 살짝 커지는 친구: 뒤쪽 벽 그림에서 그 자리만 오려 겹침 (크기와 움직임은 friends.css .hot>u)
    const u = document.createElement("u"), [x, y] = h.at; u.style.cssText = `--m:${i.style.getPropertyValue("--m")};background-image:url(${document.querySelector('.mid3 > img[data-src^="back.webp"]').dataset.src});background-position:calc(var(--u)*${-21.607 - x}) calc(var(--u)*${-16.116 - y * .5625})`; b.prepend(u);
  }
  b.onclick = () => { if (dragged || where !== "room") return; if (h.act) h.act(b); else location.hash = h.go; };
  $(h.wall === "back" ? "hotBack" : "hotFront").append(b);
}

// ---- 카메라: 모래시계에서 강의실로 들어올 때 그림 전체를 옮기고 키움
let W, Ht, vw, vh, half = 36.5, where = "room", zm = 1, zx = 0, zy = 0, zmin = 1, narrow = false;
// half = 화면 한가운데에서 가장자리까지 보이는 각도(도), zm·zx·zy = 폰에서 손가락으로 확대한 배율과 옮긴 만큼(px), zmin = 손가락으로 줄일 수 있는 가장 작은 배율, narrow = 폰처럼 세로로 긴 화면인지
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function size() {                                                  // 화면을 빈틈없이 덮는 그림 크기 구하기
  vw = innerWidth; vh = innerHeight; narrow = vw / vh < 1.28; document.body.classList.toggle("narrow", narrow);
  // 숫자가 클수록 멀리서 봄 (그림 폭 = 화면 높이 ÷ 숫자)
  // PC: 2026-12-27 사용자 "너무 가까워. 좀 띄워주라" → 두 안 중 "중간 거리로" (.5625면 예전처럼 꽉 채움, .892857이면 벽 그림 전체가 보임)
  const FAR = .676;
  // 폰: 2026-12-27 사용자 "위 아래 여백 없어졌음 좋겠어 (balmingtiger.com 참고)" → 화면을 위아래까지 꽉 채움. 벽 그림보다 긴 위아래는 천장·바닥 그림(-up/-dn.webp)이 이어짐
  // 같은 날 "구 누르면 뜨는 화면 내가 보낸 사진 정도로 확대 해줘" → 처음 크기를 보낸 사진(402×674 화면, 그림 폭 약 623px)에 맞춤
  // CLOSE = 화면 높이 기준, WIDE = 화면 폭 기준(길쭉한 폰에서도 사진만큼 양옆이 보이게), NEAR = 손가락으로 오므렸을 때 가장 멀리 보는 크기(zmin)
  const CLOSE = 1.08, WIDE = 1.55, NEAR = 1.6;
  const h = vh - (narrow ? FOOT : 0); W = narrow ? Math.max(vw, h / NEAR, Math.min(h / CLOSE, vw * WIDE)) : Math.min(Math.max(vw, h * RATIO), h / FAR); Ht = W / RATIO;
  half = Math.max(36.5, Math.atan(vw / 2 / (W * .714286)) * 57.2958 + 1.5);   // 멀리서 보면 옆으로 더 넓게 보이므로 그만큼 옆벽 조각도 그림
  zmin = narrow ? Math.max(vw, h / NEAR) / W : 1;
  world.style.width = W + "px"; world.style.height = Ht + "px"; world.style.setProperty("--u", W / 100 + "px"); unzoom(false);   // 창 크기가 바뀌면 손가락 확대는 처음으로
}
function camera(move) {                                            // where 값에 맞는 곳을 비추기
  world.classList.toggle("move", move);
  if (!move) world.style.transitionDuration = "";                    // 느린 움직임을 꺼서 바로 따라오게
  let cx = .5, cy = .44, s = 1; const at = (p, k) => { cx = (p[0] + p[2] / 2) / 100; cy = (p[1] + p[3] / 2) / 100; s = k; };
  if (where === "land") at(POS.board, Math.max(vw / (W * bw / 100), vh / (Ht * bh / 100)));
  const foot = narrow ? FOOT : 0, sx = vw - W * s, sy = vh - foot - Ht * s;   // sx, sy = 화면에 남는 폭·높이 (그림이 화면보다 작으면 양수)
  const x = sx >= 0 ? sx / 2 : clamp(vw / 2 - cx * W * s, sx, 0), y = sy >= 0 ? (vh - foot) * (narrow ? .47 : .5) - .507143 * Ht * s : clamp((vh - foot) / 2 - cy * Ht * s, sy, 0);   // 남으면 가운데(세로는 눈높이 .507143이 화면 한가운데, 폰은 보낸 사진처럼 살짝 위 47%에 오게: 벽 그림이 눈높이 위아래로 똑같이 뻗어 있어서), 모자라면 보고 싶은 곳에 맞추되 빈틈 없이
  // 손가락 확대(zm, zx, zy)는 지금 화면 위에 한 번 더 겹쳐서: 화면 점 p → zm·p + (zx, zy)
  world.style.transform = `translate(${zx}px,${zy}px) scale(${zm}) translate(${x}px,${y}px) scale(${s})`;
  // 천장·바닥 그림이 오기 전까지 위아래를 메우는 색: 눈높이 위는 천장색, 아래는 바닥색 (벽 그림 맨 위·아래 색과 같음). 확대하면 눈높이도 따라 움직임
  const eye = (zy + zm * (y + .507143 * Ht * s)).toFixed(1);
  view.style.background = narrow ? `linear-gradient(#e3e8eb ${eye}px, #a9b0b5 ${eye}px)` : "";
}

// ---- 360도 돌아보기: yaw = 지금 보는 방향(도). 0 앞, 90 오른쪽, 180 뒤, 270 왼쪽
let yaw = 0, goal = null, spin = 0, tick0 = 0, rear = false;   // goal = 자동으로 돌아갈 방향, rear = 지금 뒤(뒷자리)를 보는지
const cube = $("cube"), faces = [...document.querySelectorAll(".face")].map(el => ({ el, a: -parseFloat(el.style.getPropertyValue("--a")) + (el.matches(".wl") ? -34.8 : el.matches(".wr") ? 34.8 : 0), h: el.matches(".mid3") ? 24.7 : 10.4 })); // a = 조각이 있는 방향, h = 조각 반너비(도)
const gapTo = a => ((a - yaw) % 360 + 540) % 360 - 180;              // 지금 방향에서 a까지 가장 가까운 각도 차이
function turn() {                                                    // yaw만큼 벽들을 돌리고, 안 보이는 조각은 숨김 (폰이 덜 힘들게)
  cube.style.setProperty("--yaw", yaw + "deg");
  for (const f of faces) f.el.style.visibility = Math.abs(gapTo(f.a)) - f.h < half ? "visible" : "hidden";
  const k = Math.abs(gapTo(0)) < 12 ? "C" : gapTo(0) > 0 ? "L" : "R"; document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.x === k));
  if (where === "guide") place();                                    // 안내 창 설명도 같이 따라 움직임
}
function roll(now) {                                                 // 매 장면마다 목표 방향으로 부드럽게 돌기
  const ms = Math.min(40, now - (tick0 || now - 16)); tick0 = now;
  if (goal !== null) { const d = goal - yaw; yaw += d * (1 - Math.exp(-ms / 170)); if (Math.abs(d) < .05) { yaw = goal; goal = null; } }
  turn(); spin = goal !== null ? requestAnimationFrame(roll) : 0; if (!spin) tick0 = 0;
}
const still = matchMedia("(prefers-reduced-motion:reduce)");
function spinTo(a) {                                                 // a도까지 돌기 (움직임 줄이기 설정이면 바로)
  goal = a; if (still.matches) { yaw = goal; goal = null; turn(); } else if (!spin) spin = requestAnimationFrame(roll);
}
const lookAt = a => spinTo(yaw + gapTo(a));                           // a 방향으로 돌기 (가까운 쪽으로)
// 2026-12-26 사용자 "직접 드래그해서 강의실을 돌리는 게 아니라 화살표를 누르면 뒷자석들이 보이게 해줘. 그래야만 앉아있는 캐릭터 하나 하나에 기능을 넣을 수 있으니까"
// → 손으로 끌기·휠로 돌리기를 없애고, 보는 방향을 앞(칠판)과 뒤(뒷자리) 두 곳으로만 고정. 화살표 한 번 = 반 바퀴. ← 는 왼쪽으로, → 는 오른쪽으로 돌아서 감
function flip(k) {                                                   // 앞 ↔ 뒤
  const from = goal ?? yaw; rear = Math.abs(((180 - from) % 360 + 540) % 360 - 180) >= 90; unzoom(true);
  const to = rear ? 180 : front(), d = ((k > 0 ? to - from : from - to) % 360 + 360) % 360;
  spinTo(from + k * d); note();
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
// 처음 크기로. 2026-12-27 사용자 "뒤쪽화면만 조금 멀리서 보자. 조금은 잘려도 괜찮아" → 폰에서 뒤(뒷자리)를 볼 때만 REAR배로 멀리, 앞은 1배. PC는 그대로
function unzoom(move) {
  const REAR = .74; zm = rear && narrow ? clamp(REAR, zmin, 1) : 1; zx = vw * (1 - zm) / 2; zy = vh * (1 - zm) / 2; camera(move);
}
view.addEventListener("pointerdown", e => {
  if (!fingers.size) dragged = false;
  if (where !== "room" || !narrow || e.target.closest(".turn,#nav,#again")) return;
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
// ---- 왼쪽 위 메뉴: 가로선 세 개를 누르면 아래로 열린다. 게시판은 바로 큰 창으로, 나머지는 그것이 있는 쪽으로 돌아서 반짝인다 (여는 건 그림을 직접 눌러서)
const burger = document.createElement("button"), sheet = document.createElement("div"); let turning = 0;
function openMenu(on) { $("menu").classList.toggle("open", on); burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "메뉴 닫기" : "메뉴 열기"); sheet.inert = !on; }
function show(id) {
  openMenu(false); clearTimeout(turning); if (!id) { location.hash = "board"; return; } const h = HOTS[id], back = h?.wall === "back", there = back === rear;
  if (!there) flip(back ? -1 : 1); else if (narrow) unzoom(true);
  // 폰에서는 치이카와가 화면 밖으로 반쯤 나가서, 메뉴로 부르면 다 보일 만큼만(약 7도) 그쪽으로 더 돈다. 화살표를 누르면 원래 방향으로 (2026-12-29)
  // 앞쪽은 폰에서 게시판이 보이게 왼쪽으로 조금 돌아 있어서(front) 그만큼도 더한다: 오른쪽에 있는 강사까지 (2027-01-02)
  const deg = 57.2958, from = goal ?? yaw, base = back ? 180 : front(), seen = Math.atan(vw / 2 / zm / (W * .714286)) * deg, l = h ? h.at[0] - 50 : 0, r = h ? l + h.at[2] : 0, end = Math.atan(Math.max(-l, r) / 71.4286) * deg + 2, way = Math.sign(l + r), off = back ? 0 : base;
  spinTo(from + ((base - from) % 360 + 540) % 360 - 180 + Math.max(0, end - seen - way * off) * way);
  if (there) { flash(id); return; } turning = setTimeout(() => { if (where === "room") flash(id); }, still.matches ? 0 : 900);   // 다 돌아선 다음에
}
const ul = document.createElement("ul"); for (const [name, id] of MENU) { const li = document.createElement("li"), b = document.createElement("button"); b.textContent = name; b.onclick = () => show(id); li.append(b); ul.append(li); }
burger.className = "burger"; burger.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><g><path d="M10 13H34"/><path d="M10 22H34"/><path d="M10 31H34"/></g><g><path d="M10 13H34"/><path d="M10 22H34"/><path d="M10 31H34"/></g></svg>'; burger.setAttribute("aria-controls", "menuList"); sheet.id = "menuList"; sheet.append(ul);
$("menu").append(burger, sheet); openMenu(false); burger.onclick = () => openMenu(sheet.inert);
addEventListener("pointerdown", e => { if (!sheet.inert && !e.target.closest("#menu")) openMenu(false); }); addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.inert) { openMenu(false); burger.focus(); } });
let glow = 0, shining = [];
function flash(id) {                                                  // 1.1초씩 네 번 천천히 (2026-12-29 사용자 "조금 더 천천히 오래 깜빡깜빡")
  clearTimeout(glow); shining.forEach(([el, c]) => el.classList.remove(c)); shining = id === "proj" ? [[$("proj"), "lit"]] : [[$("hot-" + id), "flash"]]; if (id === "teacher") shining.push([$("teacher"), "shine"]);
  void view.offsetWidth; shining.forEach(([el, c]) => el.classList.add(c)); glow = setTimeout(() => shining.forEach(([el, c]) => el.classList.remove(c)), 4500);
}
$("tl").onclick = () => flip(-1); $("tr").onclick = () => flip(1);
document.querySelectorAll("#nav button").forEach(b => b.onclick = () => lookAt({ L: -22, C: 0, R: 22 }[b.dataset.x]));

// 지구본이 다 펼쳐졌을 때 강의실 화면과 딱 맞도록, 눈높이 위치와 크기를 알려 줌
window.roomEye = () => { const m = new DOMMatrix(world.style.transform); return { x: m.e + W / 2 * m.a, y: m.f + Ht * .507143 * m.a, F: W * .714286 * m.a }; };

// ---- 안내 창: 교실을 살짝 어둡게 하고 버튼마다 무엇인지 알려 줌
// 2026-12-22 사용자 "매번 띄우는 걸로" → 모래시계나 지구본에서 들어올 때마다 guide = true, X를 눌러야 false
let guide = true, wait;
const tips = [...Object.entries(DOCS).map(([id, d]) => ({ id, ...d })), { id: "video", title: "영상 수업", tell: VIDEO_TELL }].map(t => {
  const b = document.createElement("button"); b.className = "tip"; b.innerHTML = `<b>${t.title}</b><small>${t.tell}</small>`; b.onclick = () => { location.hash = t.id; }; $("tips").append(b); return b;
});
const roomy = () => vw / 2 + (POS.left[0] / 100 - .5) * W >= 236;     // 게시판 왼쪽에 설명 놓을 자리가 있는지 (폰은 없음)
function front() {                                                   // 앞을 볼 때의 방향. 폰: 게시판이 화면 밖에 있으니 왼쪽 끝에 보일 만큼만 살짝 돈 방향
  const F = .714286, deg = x => Math.atan(x / F) * 57.2958; return roomy() ? 0 : Math.min(0, deg(POS.left[0] / 100 - .5) - deg((16 - vw / 2) / W));
}
function aim() { if (rear) { rear = false; unzoom(false); } lookAt(front()); }                    // 안내 창: 앞을 봄
function place() {                                                   // 밝게 남길 자리를 뚫고, 설명을 그 옆에 놓기
  const box = (id, k) => { const r = $(id).getBoundingClientRect(); return { l: r.left - k, r: r.right + k, t: r.top - k, b: r.bottom + k, y: (r.top + r.bottom) / 2 }; };
  const B = box("pinL", 8), P = box("proj", 10), hole = r => `M${r.l} ${r.t}H${r.r}V${r.b}H${r.l}Z`, wires = [];
  const set = (i, x, w) => { tips[i].style.width = Math.round(w) + "px"; tips[i].x = x; return tips[i].offsetHeight; };
  const move = (i, y) => { tips[i].style.transform = `translate(${Math.round(tips[i].x)}px,${Math.round(y)}px)`; };
  const wire = (x1, y1, x2, y2) => wires.push(`M${x1} ${y1}L${x2} ${y2}`), end = f => tips.forEach((t, i) => t.classList.toggle("end", f(i)));   // end = 선이 글 오른쪽에 닿으면 글도 오른쪽 맞춤
  if (roomy()) {                                                     // PC: 왼쪽 종이는 왼쪽에, 오른쪽 종이는 오른쪽에
    end(i => i === 0 || i === 2);
    const lw = Math.min(330, B.l - 52), rw = Math.min(330, vw - B.r - 52), ph = set(4, P.r + 40, Math.min(330, vw - P.r - 128)), py = Math.max(12, P.y - ph / 2);
    move(4, py); wire(P.r, P.y, P.r + 36, py + ph / 2);
    for (const [col, x, w, from, to] of [[0, B.l - 40 - lw, lw, B.l, B.l - 36], [1, B.r + 40, rw, B.r, B.r + 36]]) {
      const h = [set(col, x, w), set(col + 2, x, w)], top = Math.max(col ? py + ph + 10 : 12, Math.min(B.y - 7 - h[0], vh - 12 - h[0] - h[1] - 14)), y = [top, top + h[0] + 14];
      for (const k of [0, 1]) { move(col + k * 2, y[k]); const p = $("pinL").children[col + k * 2].getBoundingClientRect(); wire(from, (p.top + p.bottom) / 2, to, y[k] + h[k] / 2); }
    }
  } else {                                                           // 폰: 게시판 오른쪽에 네 개를 세로로. 2026-12-29 그림 대신 선이 짝을 알려 줌
    // 2026-12-26 폰은 강의실이 화면 폭에 맞게 작아져 위에 빈 곳이 생김 → 자리가 되면 영상 설명을 프로젝터 위 빈 곳에 넓게 놓음
    // 2026-12-27 폰 화면을 가깝게 하면서 설명이 위로 올라가 X 버튼과 겹침 → 오른쪽 끝이 X 버튼(폭 약 66px) 앞에서 끝나게
    const uw = Math.min(320, vw - 24, 2 * (vw - 66 - (P.l + P.r) / 2)), uh = set(4, clamp((P.l + P.r) / 2 - uw / 2, 12, vw - 12 - uw), uw), up = P.t - 22 - uh >= 12;
    let pw, ph, py;
    if (up) { ph = uh; py = P.t - 22 - uh; move(4, py); wire((P.l + P.r) / 2, P.t, tips[4].x + uw / 2, py + uh); }
    else { pw = Math.min(280, P.l - 40); ph = set(4, P.l - 28 - pw, pw); py = Math.max(12, P.y - ph / 2); move(4, py); wire(P.l, P.y, P.l - 24, py + ph / 2); }
    end(() => false);
    const link = (i, ty) => {                                          // 왼쪽 종이는 위아래로 나와 꺾이고, 오른쪽 종이는 옆으로 → 선끼리 안 겹침
      const p = $("pinL").children[i].getBoundingClientRect(), cx = (p.left + p.right) / 2; if (i % 2) wire(B.r, (p.top + p.bottom) / 2, x + 4, ty); else wires.push(`M${cx} ${i ? B.b : B.t}V${ty}H${x + 4}`);
    };
    const low = vh < 480, gap = low ? 0 : 8, x = B.r + 16, w = Math.min(low ? 420 : 300, vw - x - 10);   // 눕힌 폰은 낮으니 글을 한 줄로 넓게, 붙여서
    const seq = [0, 1, 3, 2], h = seq.map(i => set(i, x, w)), all = h.reduce((a, b) => a + b, gap * 3);
    let y = Math.max(Math.max(P.b, up ? 0 : py + ph) + (low ? 4 : 12), Math.min(B.y - all / 2, vh - 12 - all)); seq.forEach((i, j) => { move(i, y); link(i, y + 18); y += h[j] + gap; });
  }
  $("shadow").setAttribute("d", `M0 0H${vw}V${vh}H0Z${hole(B)}${hole(P)}`); $("wires").setAttribute("d", wires.join(""));
}
function showGuide(on) { $("guide").classList.toggle("show", on); view.classList.toggle("guiding", on); }
$("enterRoom").onclick = () => { guide = false; where = "room"; showGuide(false); note(); };  // X = 비로소 교실로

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
// 2026-12-29 사용자 "랜딩페이지는 제일 처음에만 실행되는 거고 새로고침하면 페이지 위치는 유지해줘": 랜딩을 한 번 지나면 이 탭에 적어 두고(okpIn), 새로고침이면 index.html 맨 위 짧은 코드가 <html class="again">을 붙인다
let last = "", via = false;                                         // last = 바로 앞 화면, via = 큰 게시판 창에서 연 문서이거나 공책에서 연 그림판인지
let back = null, pal = null, entered = document.documentElement.classList.contains("again");   // entered = 랜딩을 지나왔는지
const note = () => { try { sessionStorage.okpIn = JSON.stringify({ guide, rear }); } catch {} };       // 안내 창을 닫았는지, 뒤를 보고 있는지도 같이
window.letIn = () => { entered = true; note(); };
function route() {
  // 2026-12-26 사용자 "다시 모래시계가 제일 처음에" → 순서: #start 모래시계 → #globe 우주(행성이 이미 다 나와 있음) → 공을 누르면 펼쳐지며 #room 강의실
  // 주소에 #room 등이 남아 있어도 처음엔 항상 모래시계부터 (새로고침은 보던 자리 그대로)
  let h = location.hash.slice(1);
  if (!entered && h !== "start") { location.replace("#start"); return; }
  if (!(h === "start" || h === "room" || h === "video" || h === "sponge" || DOCS[h] || PALS[h])) h = "globe";
  if (h === "globe" && !globeOK) { location.replace("#room"); return; }   // 3D를 못 쓰는 기기는 우주를 건너뛰고 강의실로
  if (h === "start") document.documentElement.classList.remove("again");
  const from = last; last = h; via = (!!DOCS[h] && from === "board") || (h === "doodle" && from === "note");
  clearTimeout(wait); openMenu(false); showGuide(false); document.querySelectorAll(".say").forEach(e => e.remove()); if (h !== "sponge") window.spongeRun?.close();
  $("tvBox").classList.remove("show"); $("docBox").classList.remove("show"); $("palBox").classList.remove("show"); pal?.close?.(); pal = null; $("play").innerHTML = ""; world.classList.toggle("on", h === "video");
  if (h === "globe" || h === "start") {
    where = h === "globe" ? "globe" : "land"; guide = true; goal = null; rear = false; yaw = 0; zm = 1; zx = zy = 0; fingers.clear(); turn(); camera(false); view.inert = true;
    if (h === "globe") { stopHourglass(); showGlobe(); note(); } else { hideGlobe(); startHourglass(); }
    return;
  }
  hideGlobe(); fetchWalls(true);
  const first = where === "land"; stopHourglass(); view.inert = h !== "room"; const wasOpen = where === "popup";
  if (h === "room") {
    where = guide ? "guide" : "room"; world.style.transitionDuration = first ? "1.9s" : ""; camera(true);
    const open = () => { if (guide) { aim(); place(); showGuide(true); } (wasOpen && back ? back : guide ? $("enterRoom") : view).focus({ preventScroll: true }); };
    if (first && guide && !still.matches) wait = setTimeout(open, 1900); else open(); return;   // 모래시계에서 바로 오면 다가가는 게 끝난 뒤에
  }
  world.style.transitionDuration = ""; back = document.activeElement === document.body ? null : document.activeElement;
  // 2026-12-22 사용자 "확대하지 말고 그 자리에서 창을 띄우자" → 다가가거나 돌아보지 않고, 보던 화면 위에 바로 창을 띄움
  where = "popup"; camera(true);
  if (h === "sponge") { window.spongeRun?.open(); return; }          // 2026-12-28 스폰지밥 클릭 → 미니게임(sponge-game.js). 다른 화면으로 가면 위에서 close()
  if (PALS[h]) {                                                     // 친구들 창 (friends.js)
    pal = PALS[h]; $("palT").textContent = pal.title; $("pal").dataset.k = h; $("palB").replaceWith(Object.assign(document.createElement("div"), { id: "palB" })); $("palBox").classList.add("show"); pal.open($("palB"), from); $("palX").focus({ preventScroll: true }); return;
  }
  const box = $(h === "video" ? "tvBox" : "docBox");
  if (h === "video") tv();
  else { const d = DOCS[h]; $("docT").textContent = d.title; $("docS").textContent = d.sub; $("docB").innerHTML = d.html(); $("doc").scrollTop = 0; }
  box.classList.add("show"); box.querySelector(".close").focus();
}
const close = () => via ? history.back() : location.replace("#room");   // 닫기 = 교실로. 큰 게시판 창에서 연 문서와 공책에서 연 그림판은 그 창으로
$("proj").onclick = () => { if (!dragged) location.hash = "video"; };
// 스폰지밥 몸 일으키기: 동작 12장을 늘 한 장씩만 넘긴다. CSS steps()로 넘기면 도중에 커서가 나갔다 들어올 때 두 장이 반씩 걸쳐 몸이 갈라져 보였다 (2026-12-29 사용자 신고)
const spot = $("spongeHotspot"), hover = matchMedia("(hover:hover)"); let pose = 0, posing = 0;
const wantUp = () => spot.classList.contains("up") || spot.matches(":focus-visible") || (hover.matches && spot.matches(":hover"));
function nextPose() {
  const goal = wantUp() ? 11 : 0; posing = 0; if (pose === goal) return;
  pose = still.matches ? goal : pose + Math.sign(goal - pose); $("spongeBody").style.backgroundPosition = pose / 11 * 100 + "% 0"; posing = setTimeout(nextPose, 41);
}
const moveSponge = () => { if (!posing) nextPose(); };
for (const t of ["pointerenter", "pointerleave", "focus", "blur"]) spot.addEventListener(t, moveSponge);
spot.onclick = e => {                                  // 마우스는 커서를 올렸을 때 이미 일어나 있으니 바로, 손가락은 일어나는 걸 보여 주고 게임으로
  if (dragged || where !== "room") return; const b = e.currentTarget, play = () => { b.classList.remove("up"); moveSponge(); if (where === "room") location.hash = "sponge"; };
  if (still.matches || hover.matches) play(); else if (!b.classList.contains("up")) { b.classList.add("up"); moveSponge(); setTimeout(play, 650); }
};
$("again").onclick = () => { location.hash = "start"; };
document.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
for (const id of ["tvBox", "docBox", "palBox"]) $(id).onclick = e => { if (e.target.id === id && !pal?.keep) close(); }; // 바깥 누르면 닫기
addEventListener("keydown", e => { if (e.key === "Escape" && where === "guide") $("enterRoom").click(); else if (e.key === "Escape" && !["", "#room", "#sponge"].includes(location.hash) && !pal?.only) close(); });   // 게임(#sponge)은 오른쪽 위 ×로만 닫는다 (2026-12-28 사용자)
addEventListener("hashchange", route); addEventListener("resize", () => { size(); if (where === "guide") { aim(); place(); } });
if (entered) { try { ({ guide = true, rear = false } = JSON.parse(sessionStorage.okpIn)); } catch {} }
where = "globe"; size(); if (entered && !["", "#globe"].includes(location.hash)) { yaw = rear ? 180 : front(); turn(); } route();
setTimeout(() => { openBoard.warm(); openNotebook.warm(); openPage.warm(); }, 300);                                    // 게시판 글을 미리 받아 두기 (첫 화면 그림이 먼저)
}
