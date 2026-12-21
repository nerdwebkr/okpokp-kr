// 교실: 그림 위 누르는 자리, 카메라 이동, 영상 화면, 문서 펼치기
{
const $ = id => document.getElementById(id);
// 그림 속 물건 위치 [왼쪽%, 위%, 너비%, 높이%] (루멕의 pos와 같은 방식)
// 2026-12-21 사용자 "강사 위치를 조금 더 오른쪽으로 옮겨주면서 크기도 살짝 줄여줘" → 32cm 이동, 90% 크기로 교탁에 맞춤.
// 2026-12-21 사용자 "칠판은 선생님이 있는 곳까지만 ... 게시판도 칠판 왼쪽에만"
// 2026-12-21 실제 강의실 사진 기준 전자칠판, 안내판, 오른쪽 교탁 위치 재정렬.
// 2026-12-21 사용자: 다섯 줄 가운데 통로로 옮긴 시점과 교탁·문 간격에 맞춘 좌표.
// 2026-12-21 사진과 동일한 좌우 두 자리씩 배치에 맞춰 앞벽의 클릭 영역 유지.
const POS = { board: [39.424, 38.478, 22.746, 17.906], left: [29.184, 35.942, 8.477, 17.011], projector: [47.3, 9.0, 5.4, 8.7], teacher: [62.238, 42.587, 7.333, 22.519], lens: [50, 17], clock: [51.195, 30.605, 2.143, 3.810] };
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
let W, Ht, vw, vh, where = "room";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function size() {                                                  // 화면을 빈틈없이 덮는 그림 크기 구하기
  vw = innerWidth; vh = innerHeight; const narrow = vw / vh < 1.28; document.body.classList.toggle("narrow", narrow);
  const h = vh - (narrow ? FOOT : 0); W = Math.max(vw, h * RATIO); Ht = W / RATIO;
  world.style.width = W + "px"; world.style.height = Ht + "px"; world.style.setProperty("--u", W / 100 + "px"); camera(false);
}
function camera(move) {                                            // where 값에 맞는 곳을 비추기
  world.classList.toggle("move", move);
  if (!move) world.style.transitionDuration = "";                    // 느린 움직임을 꺼서 바로 따라오게
  let cx = .5, cy = .44, s = 1; const at = (p, k) => { cx = (p[0] + p[2] / 2) / 100; cy = (p[1] + p[3] / 2) / 100; s = k; };
  if (where === "land") at(POS.board, Math.max(vw / (W * bw / 100), vh / (Ht * bh / 100)));
  const foot = document.body.classList.contains("narrow") ? FOOT : 0, x = clamp(vw / 2 - cx * W * s, vw - W * s, 0), y = clamp((vh - foot) / 2 - cy * Ht * s, vh - foot - Ht * s, 0);
  world.style.transform = `translate(${x}px,${y}px) scale(${s})`;
}

// ---- 360도 돌아보기: yaw = 지금 보는 방향(도). 0 앞, 90 오른쪽, 180 뒤, 270 왼쪽
let yaw = 0, speed = 0, goal = null, spin = 0, tick0 = 0;            // speed = 손을 뗀 뒤 미끄러지는 속도, goal = 자동으로 돌아갈 방향
const cube = $("cube"), faces = [...document.querySelectorAll(".face")].map(el => ({ el, a: -parseFloat(el.style.getPropertyValue("--a")) + (el.matches(".wl") ? -34.8 : el.matches(".wr") ? 34.8 : 0), h: el.matches(".mid3") ? 24.7 : 10.4 })); // a = 조각이 있는 방향, h = 조각 반너비(도)
const gapTo = a => ((a - yaw) % 360 + 540) % 360 - 180;              // 지금 방향에서 a까지 가장 가까운 각도 차이
function turn() {                                                    // yaw만큼 벽들을 돌리고, 안 보이는 조각은 숨김 (폰이 덜 힘들게)
  cube.style.setProperty("--yaw", yaw + "deg");
  for (const f of faces) f.el.style.visibility = Math.abs(gapTo(f.a)) - f.h < 36.5 ? "visible" : "hidden";
  const k = Math.abs(gapTo(0)) < 12 ? "C" : gapTo(0) > 0 ? "L" : "R"; document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.x === k));
  if (where === "guide") place();                                    // 안내 창 설명도 같이 따라 움직임
}
function roll(now) {                                                 // 매 장면마다: 목표로 돌거나, 관성으로 미끄러지기
  const ms = Math.min(40, now - (tick0 || now - 16)); tick0 = now;
  if (goal !== null) { const d = goal - yaw; yaw += d * (1 - Math.exp(-ms / 170)); if (Math.abs(d) < .05) { yaw = goal; goal = null; } }
  else if (!drag) { yaw += speed * ms; speed *= Math.exp(-ms / 320); if (Math.abs(speed) < .002) speed = 0; }
  turn(); spin = goal !== null || speed ? requestAnimationFrame(roll) : 0; if (!spin) tick0 = 0;
}
const go = () => { if (!spin) spin = requestAnimationFrame(roll); };
const still = matchMedia("(prefers-reduced-motion:reduce)");
function lookAt(a) { goal = yaw + gapTo(a); speed = 0; if (still.matches) { yaw = goal; goal = null; turn(); } else go(); } // a 방향으로 돌기
const step90 = k => lookAt((Math.round((goal ?? yaw) / 45) + k) * 45); // 화살표 한 번 = 45도

let drag = null, dragged = false;
view.addEventListener("pointerdown", e => { dragged = false; if (where === "room" && !e.target.closest(".turn,#nav,#again")) { goal = null; speed = 0; drag = { x: e.clientX, x0: e.clientX, t: performance.now() }; } });
addEventListener("pointermove", e => {                               // 끄는 만큼 돌기 (폰은 화면이 좁아서 1.6배)
  if (!drag) return; const now = performance.now(), d = e.clientX - drag.x;
  if (Math.abs(e.clientX - drag.x0) > 7) dragged = true; if (!dragged) return;
  const deg = -d / (W * .714286) * 57.2958 * (vw < 700 ? 1.6 : 1); yaw += deg; speed = speed * .6 + deg / Math.max(8, now - drag.t) * .4; drag.x = e.clientX; drag.t = now; turn();
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { if (!drag) return; if (performance.now() - drag.t > 90 || still.matches) speed = 0; drag = null; go(); });
view.addEventListener("wheel", e => { if (where !== "room") return; e.preventDefault(); goal = null; yaw += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .06; turn(); }, { passive: false }); // 휠·트랙패드
addEventListener("keydown", e => { if (where !== "room") return; if (e.key === "ArrowLeft") step90(-1); if (e.key === "ArrowRight") step90(1); });
$("tl").onclick = () => step90(-1); $("tr").onclick = () => step90(1);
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
function aim() {                                                     // 폰: 게시판이 화면 밖에 있으니 왼쪽 끝에 보일 만큼만 살짝 돌기
  const F = .714286, deg = x => Math.atan(x / F) * 57.2958; lookAt(roomy() ? 0 : Math.min(0, deg(POS.left[0] / 100 - .5) - deg((16 - vw / 2) / W)));
}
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
    const pw = Math.min(280, P.l - 40), ph = set(4, P.l - 28 - pw, pw), py = Math.max(12, P.y - ph / 2); move(4, py); wire(P.l, P.y, P.l - 24, py + ph / 2);
    const n = vh < 480 ? 2 : 1, x = B.r + 12, w = Math.min(300, (vw - x - 10 - 8 * (n - 1)) / n);   // n = 몇 줄로 나눌지 (눕힌 폰은 높이가 모자라서 두 줄)
    const h = [0, 1, 2, 3].map(i => set(i, x + i % n * (w + 8), w)), rows = n === 1 ? h : [Math.max(h[0], h[1]), Math.max(h[2], h[3])], all = rows.reduce((a, b) => a + b, 8 * (rows.length - 1));
    let y = Math.max(Math.max(P.b, py + ph) + 12, Math.min(B.y - all / 2, vh - 12 - all)); rows.forEach((k, j) => { for (let c = 0; c < n; c++) move(j * n + c, y); y += k + 8; });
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
let back = null, entered = false, booted = false;                  // entered = 이번에 열고 나서 모래시계를 지나왔는지, booted = 첫 화면을 정했는지
window.letIn = () => { entered = true; };
function route() {
  // 2026-12-22 사용자 "스타트를 우주로 하고 공을 누르면 모래시계가 뜬 다음 넘어가는 거로" → 순서: #globe 우주 → #start 모래시계 → (공이 펼쳐짐) → #room 강의실
  // 주소에 #room이 남아 있어도 처음엔 항상 우주부터
  let h = location.hash.slice(1); const fresh = !booted; booted = true;
  if (!entered && h && h !== "globe" && (fresh || h !== "start")) { location.replace("#globe"); return; }
  if (!(h === "start" || h === "room" || h === "video" || DOCS[h])) h = "globe";
  if (h === "globe" && !globeOK) { location.replace("#start"); return; }   // 3D를 못 쓰는 기기는 모래시계부터
  clearTimeout(wait); showGuide(false);
  $("tvBox").classList.remove("show"); $("docBox").classList.remove("show"); $("play").innerHTML = ""; world.classList.toggle("on", h === "video");
  if (h === "globe" || h === "start") {
    where = h === "globe" ? "globe" : globeOK ? "start" : "land"; guide = true; goal = null; speed = 0; yaw = 0; turn(); camera(false); view.inert = true;
    if (h === "globe") { stopHourglass(); showGlobe(); } else { if (globeOK) restGlobe(); startHourglass(); }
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
$("again").onclick = () => { location.hash = "globe"; };
document.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
for (const id of ["tvBox", "docBox"]) $(id).onclick = e => { if (e.target.id === id) close(); }; // 바깥 누르면 닫기
addEventListener("keydown", e => { if (e.key === "Escape" && where === "guide") $("enterRoom").click(); else if (e.key === "Escape" && !["", "#room"].includes(location.hash)) close(); });
addEventListener("hashchange", route); addEventListener("resize", () => { size(); if (where === "guide") { aim(); place(); } });
where = "globe"; size(); route();
}
