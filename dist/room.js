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

// ---- 카메라: 그림 전체를 옮기고 키워서 "다가가는" 느낌을 냄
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
  if (where === "board") at(POS.board, Math.max(1.25, Math.min(vw * .92 / (W * bw / 100), vh * .84 / (Ht * bh / 100))));
  if (where === "L") at(POS.left, Math.max(1.5, Math.min(2.3, vh * .8 / (Ht * .22))));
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

// ---- 영상 화면
let cat = Object.keys(VIDEOS)[0], cur = 0;
function tv(started) {                                             // 지금 고른 카테고리와 영상 보여 주기
  $("cats").innerHTML = Object.keys(VIDEOS).map(k => `<button role="tab" aria-selected="${k === cat}">${k}</button>`).join("");
  [...$("cats").children].forEach(b => b.onclick = () => { cat = b.textContent; cur = 0; tv(); });
  const L = VIDEOS[cat], v = L[cur];
  $("list").innerHTML = L.map((x, i) => `<button aria-current="${i === cur}"><span></span><span>${x.title}<small>${x.len}</small></span></button>`).join("");
  [...$("list").children].forEach((b, i) => { tex(b.firstChild, String.raw`\textstyle ` + L[i].tex); const f = b.firstChild.firstChild; if (f && f.style) f.style.fontSize = L[i].tex.length > 34 ? ".66em" : L[i].tex.length > 18 ? ".74em" : "1em"; b.onclick = () => { cur = i; tv(); }; });
  // 새 사이트로 옮기면 여기를 유튜브 재생창(iframe)으로 바꿈. 이 미리보기에서는 막혀 있어서 새 창 링크로 열림
  $("play").innerHTML = (v.youtube ? `<a id="screen" href="https://www.youtube.com/watch?v=${v.youtube}" target="_blank" rel="noopener" aria-label="유튜브에서 재생"><span class="f"></span><u></u></a>` : `<button id="screen" aria-label="재생"><span class="f"></span>${started ? "<em>유튜브 영상이 나올 자리예요. 영상 주소를 받으면 연결돼요.</em>" : ""}<u></u></button>`) + `<div><h3></h3><p>${cat}, ${v.len}</p></div>`;
  tex($("play").querySelector(".f"), String.raw`\displaystyle ` + v.tex); $("play").querySelector("h3").textContent = v.title;
  if (!v.youtube) $("screen").onclick = () => tv(true);
}
// ---- 주소 끝 #이름 하나 = 화면 하나 (뒤로가기가 닫기가 됨)
let back = null, wait, entered = false;                             // entered = 이번에 열고 나서 모래시계를 지나왔는지
window.letIn = () => { entered = true; };
function route() {
  // 2026-12-20 사용자 "모래시계로 시작해야 하는데" → 주소에 #room이 남아 있어도 처음엔 항상 모래시계부터
  if (!entered && !["", "#start"].includes(location.hash)) location.replace("#start");
  const h = entered ? location.hash.slice(1) : ""; clearTimeout(wait);
  $("tvBox").classList.remove("show"); $("docBox").classList.remove("show"); world.classList.toggle("on", h === "video");
  if (!h || !(h === "globe" || h === "room" || h === "video" || DOCS[h])) { where = "land"; goal = null; speed = 0; yaw = 0; turn(); hideGlobe(); camera(false); view.inert = true; startHourglass(); return; } // 주소가 비었으면 모래시계
  if (h === "globe") { stopHourglass(); where = "globe"; goal = null; speed = 0; yaw = 0; turn(); camera(false); view.inert = true; showGlobe(); return; } // 지구본
  hideGlobe();
  if (h !== "room") lookAt(0);                                        // 영상·문서는 앞벽에 있으니 앞으로 돌면서 열기
  const first = where === "land"; stopHourglass(); view.inert = h !== "room"; const wasOpen = where !== "room" && where !== "globe" && !first;
  if (h === "room") { where = "room"; world.style.transitionDuration = first ? "1.9s" : ""; camera(true); if (wasOpen && back) back.focus({ preventScroll: true }); return; }
  world.style.transitionDuration = ""; back = document.activeElement === document.body ? null : document.activeElement;
  // 2026-12-22 사용자 "확대되는 딜레이가 너무 길어" → 기다리는 시간을 줄임: 영상 0.65+0.8초 → 0.25+0.3초, 종이 0.48초 → 0.25초 (1000 = 1초)
  if (h === "video") { tv(); wait = setTimeout(() => { where = "board"; camera(true); wait = setTimeout(() => { $("tvBox").classList.add("show"); $("tvBox").querySelector(".close").focus(); }, 300); }, 250); } // 빛 켜짐 → 다가감 → 화면
  else { const d = DOCS[h]; $("docT").textContent = d.title; $("docS").textContent = d.sub; $("docB").innerHTML = d.html(); $("doc").scrollTop = 0; where = d.side; camera(true); wait = setTimeout(() => { $("docBox").classList.add("show"); $("docBox").querySelector(".close").focus(); }, 250); }
}
const close = () => location.replace("#room");                     // 닫기 = 교실로
$("proj").onclick = () => { if (!dragged) location.hash = "video"; };
$("again").onclick = () => { location.hash = "start"; };                 // 교실 이름이 아닌 주소면 모래시계부터
document.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
for (const id of ["tvBox", "docBox"]) $(id).onclick = e => { if (e.target.id === id) close(); }; // 바깥 누르면 닫기
addEventListener("keydown", e => { if (e.key === "Escape" && !["", "#room"].includes(location.hash)) close(); });
addEventListener("hashchange", route); addEventListener("resize", size);
where = "land"; size(); route();
}
