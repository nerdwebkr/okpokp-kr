// 교실 친구들: 누르면 열리는 창과 소리 (2026-12-29 사용자 할 일 목록의 초안). 글과 일정은 content.js, 메뉴·반짝임·여닫기는 room.js, 모양은 friends.css
// 게시판과 별 피하기 전체 랭킹은 Supabase SQL Editor에서 supabase/boards.sql을 한 번 실행하면 켜진다. 그 전에는 게시판은 "준비 중", 랭킹은 이 기기에만 저장
(() => {
"use strict";
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const still = matchMedia("(prefers-reduced-motion:reduce)");

// ───────── 누르는 자리 [왼쪽%, 위%, 너비%, 높이%]: 뒷벽·앞벽 그림 기준. 반짝임 그림(glow-*.webp)을 만드는 art/friends.py의 HOTS와 같은 값 ─────────
const HOTS = {
  faker: { wall: "front", at: [69.4, 52.6, 7, 17], act: speak, label: "공부 명언 듣기" },
  bunny: { wall: "front", at: [35.6, 52.2, 9.8, 17], go: "month", label: "이달의 학생 보기" },
  teacher: { wall: "front", at: [62.4, 40.6, 7.2, 19.4], go: "contact", label: "오케이박 정보 보기" },
  // 통창 밖 따봉 공룡: 두 번 누르면 관리자 모드 (2027-01-02 사용자). plain = 반짝임도 손 모양도 없음. 폰 첫 화면에서도 보이는 마지막 창 칸에 있다(art/dinos.py)
  dino: { wall: "front", at: [17.7, 57.4, 6.6, 13.6], plain: true, act: b => openBoard.tools.admin.dino(t => pop(b, [t], 2600, .5, .1)), label: "관리자 모드" },
  cat: { wall: "back", at: [7, 64.5, 15.6, 27.5], act: meow, label: "고양이 울음소리 듣기" },
  man: { wall: "back", at: [21.6, 41, 11.7, 18.4], act: welcome, label: "어서오삼 아저씨 인사 듣기" },
  burger: { wall: "back", at: [37, 52, 11, 18], go: "event", label: "이벤트 일정 보기" },
  monkey: { wall: "back", at: [52.6, 49.5, 8.4, 26], go: "ask", label: "질문게시판 열기" },
  bart: { wall: "back", at: [67.4, 50.8, 5.3, 15.4], go: "note", label: "심슨의 공책 열기" },
  chiikawa: { wall: "back", at: [78.6, 65, 16.6, 24.5], go: "free", label: "자유게시판 열기" },
  ant: { wall: "back", at: [22.8, 84.5, 5, 10.5], go: "dodge", label: "별 피하기 게임 열기" },
};
// 왼쪽 위 메뉴: 가로선 세 개를 누르면 아래로 열린다 (2026-12-29 사용자 "심플하게"). [이름, 반짝일 것] 게시판만은 반짝이지 않고 바로 큰 게시판 창이 열린다
// 맨 위 "강사 정보"는 2027-01-02 사용자 "카테고리 제일 위에 강사 정보도 넣어주고" → 칠판 앞 강사가 반짝이고, 강사를 누르면 오케이박 정보 창
const MENU = [["강사 정보", "teacher"], ["게시판", ""], ["영상강의", "proj"], ["질문게시판", "monkey"], ["자유게시판", "chiikawa"]];

// ───────── 제자리에서 소리 내는 친구 ─────────
// 세 친구 모두 같은 말풍선 (2026-12-29 사용자 "야옹 스피커도 어서오삼 말풍선 안에 … 명언 말풍선도 같은 말풍선으로"). head = 버튼 왼쪽 끝 0 ~ 오른쪽 끝 1에서 머리가 있는 곳
function pop(btn, inside, ms, head = .5, lean = .5) {   // lean = 말풍선의 어디쯤에 꼬리를 둘지 (0 왼쪽 끝, .5 한가운데)
  btn.querySelector(".say")?.remove(); const e = make("span", "say"); e.setAttribute("role", "status"); e.append(...inside); btn.append(e);
  const r = btn.getBoundingClientRect(), k = r.width / btn.offsetWidth || 1, w = e.offsetWidth, at = btn.offsetWidth * head, x = Math.max((8 - r.left) / k, Math.min(at - w * lean, (innerWidth - 8 - r.left) / k - w));   // 화면 밖으로 안 나가게 옮기고, 꼬리는 늘 머리를 가리킴
  e.style.left = x + "px"; e.style.setProperty("--tail", Math.max(20, Math.min(w - 20, at - x)) + "px"); clearTimeout(btn.sayT); btn.sayT = setTimeout(() => e.remove(), ms);
}
const SPEAKER = '<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M2 8.500h5L13.500 3v18L7 15.500H2z" fill="currentColor"/><path d="M17 8.200q2.600 3.800 0 7.600M20.200 5.400q5 6.600 0 13.200" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';   // 검은 스피커
let meowing;
function meow(btn) {                                                 // 소리: 2026-12-29 사용자가 준 "고양이 울음소리.mp3"에서 소리가 시작되는 곳부터 1초
  meowing ||= new Audio("meow.mp3?v=20261229-36"); meowing.currentTime = 0; meowing.play().catch(() => {}); const i = make("i"); i.innerHTML = SPEAKER; pop(btn, [i], 1600, .6);
}
function welcome(btn) {                                              // 음성: 기기에 있는 한국어 읽어 주기 목소리 (실제 인물의 목소리를 흉내 내지 않는다). 없으면 말풍선만
  pop(btn, ["어서오삼~\n빨리오삼~"], 3000);
  const s = window.speechSynthesis; if (!s) return; s.cancel();
  const u = new SpeechSynthesisUtterance("어서 오삼! 빨리 오삼!"); u.lang = "ko-KR"; u.rate = 1.1; u.pitch = .85; const v = s.getVoices().find(v => v.lang.replace("_", "-").startsWith("ko")); if (v) u.voice = v; s.speak(u);
}

// 명언: 머리 위 말풍선에 하나만 (2026-12-29 사용자 "말풍선 안에 랜덤으로 … 다른 명언 클릭 그런 건 필요 없어"). 사진 속 사람이 한 말로 오해하지 않게 출처를 작게 적는다
let lastQuote = -1;
function speak(btn) {
  let i; do i = Math.floor(Math.random() * QUOTES.length); while (i === lastQuote && QUOTES.length > 1); lastQuote = i;
  pop(btn, [make("b", "", QUOTES[i][0]), make("small", "", QUOTES[i][1])], 3000, .36, .1);   // 3초 뒤 저절로 닫힘 (2026-12-29 사용자). 오른쪽으로 비켜서 옆의 선생님 얼굴을 안 가리게
}

// ───────── 별 피하기: 앤트맨을 움직여 날아오는 별을 피한다. 1초에 10점 ─────────
let stopDodge = null;
function dodge(root) {
  const cv = make("canvas"), g = cv.getContext("2d"), hud = make("p", "dg-score"), card = make("div", "dg-card"), ant = new Image(); ant.src = "dodge-ant.webp"; ant.onload = () => { if (phase !== "play") draw(); };
  // 2026-12-29 사용자가 준 옛 닷지 사진: "창 더 작게 정사각형, 앤트맨 훨씬 작게, 별은 저런 점으로, 난이도 조금 더". 게임 안은 늘 400×400칸이라 어느 기기든 난이도가 같다(랭킹)
  cv.tabIndex = -1; cv.setAttribute("aria-label", "별 피하기 게임 화면"); root.replaceChildren(cv, hud, card);
  const F = 400, ANT = 25, sheet = make("canvas"), glow = make("canvas");   // F = 경기장 한 변, ANT = 앤트맨 키 (칸)
  let phase = "ready", soon = 0, frame = 0, last = 0, t = 0, rest = 0, stars = [], me = { x: F / 2, y: F / 2 }, keys = new Set(), drag = null, scale = 1, owed = 0;
  const sky = Array.from({ length: 110 }, () => [Math.random() * F, Math.random() * F, .5 + Math.random() * .5, .2 + Math.random() * .55]);
  { glow.width = glow.height = 64; const q = glow.getContext("2d"), c = q.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, col] of [[0, "#fffbe0"], [.2, "#ffe08a"], [.36, "#ff8b2e"], [.52, "#e0451499"], [1, "#c0300000"]]) c.addColorStop(at, col); q.fillStyle = c; q.fillRect(0, 0, 64, 64); }   // 사진 속 총알 같은 주황 빛점
  const size = () => { const w = cv.getBoundingClientRect().width, d = Math.min(devicePixelRatio || 1, 3); if (!w) return; cv.width = cv.height = Math.round(w * d); scale = w / F; g.setTransform(cv.width / F, 0, 0, cv.width / F, 0, 0); sheet.width = 0; draw(); };
  const score = () => Math.floor(t * 10);
  // 갈수록 어렵게: 떠 있는 별 수와 빠르기가 함께 는다
  const crowd = () => Math.min(120, 30 + t * .6), pace = () => 54 + Math.min(75, t * .6);
  function add() {                                                   // 네 변 중 한 곳에서 나와 앤트맨 둘레로 날아온다. 셋 중 하나는 거의 똑바로 겨눠서 한자리에 숨을 수 없다
    const side = Math.floor(Math.random() * 4), u = Math.random() * F, x = side === 0 ? -6 : side === 1 ? F + 6 : u, y = side === 2 ? -6 : side === 3 ? F + 6 : u;
    const wide = Math.random() < .33 ? 25 : 170, a = Math.atan2(me.y + (Math.random() - .5) * wide * 2 - y, me.x + (Math.random() - .5) * wide * 2 - x), v = pace() * (.7 + Math.random() * .6);
    stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
  }
  function draw() {
    g.fillStyle = "#000"; g.fillRect(0, 0, F, F); for (const [x, y, r, a] of sky) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, y, r, r); }
    const w = ANT * 194 / 400; if (ant.complete && ant.naturalWidth) {   // 작아도 또렷하게: 이 크기로 한 번만 줄여 두고(조금 밝게) 쓴다
      if (!sheet.width) { const k = cv.width / F; sheet.width = Math.ceil(w * k); sheet.height = Math.ceil(ANT * k); const q = sheet.getContext("2d"); q.imageSmoothingQuality = "high"; q.filter = "brightness(1.6) saturate(1.2)"; q.drawImage(ant, 0, 0, sheet.width, sheet.height); }
      g.drawImage(sheet, me.x - w / 2, me.y - ANT / 2, w, ANT);
    } else { g.fillStyle = "#d8404a"; g.fillRect(me.x - w / 2, me.y - ANT / 2, w, ANT); }
    for (const s of stars) g.drawImage(glow, s.x - 5, s.y - 5, 10, 10);
  }
  function step(dt) {
    t += dt; const dx = keys.has("R") - keys.has("L"), dy = keys.has("D") - keys.has("U"), n = Math.hypot(dx, dy) || 1, v = 150;
    me.x = Math.max(7, Math.min(F - 7, me.x + dx / n * v * dt)); me.y = Math.max(ANT / 2, Math.min(F - ANT / 2, me.y + dy / n * v * dt));
    owed = Math.min(3, owed + dt * 38); while (owed >= 1) { owed--; if (stars.length < crowd()) add(); }   // 나간 만큼 바로 채우되 한꺼번에 쏟아지지 않게
    for (const s of stars) { s.x += s.vx * dt; s.y += s.vy * dt; } stars = stars.filter(s => s.x > -8 && s.x < F + 8 && s.y > -8 && s.y < F + 8);
    if (stars.some(s => Math.hypot(s.x - me.x, s.y - Math.max(me.y - 8, Math.min(me.y + 7, s.y))) < 4.6)) end();   // 머리~다리 몸통에 점이 닿았을 때만. 팔 끝은 봐준다
  }
  const board = () => { hud.replaceChildren(make("span", "", "별 " + stars.length), make("span", "", t.toFixed(2) + "초")); };
  function tick(now) { if (phase !== "play") return; rest += Math.min(.08, Math.max(0, (now - last) / 1000)); last = now; while (rest >= 1 / 120 && phase === "play") { rest -= 1 / 120; step(1 / 120); } board(); draw(); if (phase === "play") frame = requestAnimationFrame(tick); }
  function start() { phase = "play"; t = rest = owed = 0; stars = []; keys.clear(); drag = null; me = { x: F / 2, y: F / 2 }; card.hidden = true; last = performance.now(); cv.focus({ preventScroll: true }); frame = requestAnimationFrame(tick); }
  function show(title, text, btn) { const b = make("button", "line-btn", btn); b.type = "button"; b.onclick = start; const rank = make("div", "dg-rank"); card.replaceChildren(make("h3", "", title), make("p", "", text), b, rank); card.hidden = false; return { b, rank }; }
  function end() { phase = "over"; cancelAnimationFrame(frame); const s = score(), r = show("별에 맞았어요", `${s.toLocaleString("ko-KR")}점 · ${t.toFixed(1)}초`, "다시 하기"); window.spongeRank.mount(r.rank, s, "dodge"); card.scrollTop = 0; }
  const way = e => ({ ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R", ArrowUp: "U", KeyW: "U", ArrowDown: "D", KeyS: "D" })[e.code];
  const down = e => { const k = way(e); if (k && phase === "play" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(k); } }, up = e => { keys.delete(way(e)); }, blur = () => keys.clear(), seen = () => { last = performance.now(); keys.clear(); };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur); addEventListener("resize", size); document.addEventListener("visibilitychange", seen);
  cv.onpointerdown = e => { if (phase !== "play") return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };   // 화면 아무 데나 대고 밀면 그만큼 움직인다 (손가락이 앤트맨을 가리지 않게)
  cv.onpointermove = e => { if (drag?.id !== e.pointerId || phase !== "play") return; me.x += (e.clientX - drag.x) * 1.15 / scale; me.y += (e.clientY - drag.y) * 1.15 / scale; drag.x = e.clientX; drag.y = e.clientY; };
  cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  stopDodge = () => { phase = "closed"; clearTimeout(soon); cancelAnimationFrame(frame); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); removeEventListener("resize", size); document.removeEventListener("visibilitychange", seen); stopDodge = null; };
  // 2027-01-02 사용자 "이 문구만 2초간 띄워주고 자동으로 시작되게끔"
  card.replaceChildren(make("p", "dg-how", matchMedia("(pointer:coarse)").matches ? "화면을 밀어서 별을 피하세요." : "방향키나 W A S D로 별을 피하세요.")); size(); soon = setTimeout(start, 2000);
  if (window.dodgeTest) window.dodgeTest({ start: () => { clearTimeout(soon); start(); }, step, draw, keys, state: () => ({ phase, t, stars, me, F }), cancel: () => cancelAnimationFrame(frame) });   // 자동 검사용
}

// ───────── 창 내용 ─────────
const PALS = {
  // 교실 게시판을 크게: 종이를 누르면 그 내용이 열리고, 닫으면 여기로 돌아온다 (2026-12-29 사용자 "게시판이 비동기창으로 확대되고 그 안에서 클릭하는 로직으로")
  board: { title: "게시판", open(root, from) {
    const wall = make("div", "papers"); for (const [id, d] of Object.entries(DOCS)) { const b = make("button"), s = make("span", "paper"); b.type = "button"; s.style.cssText = `--p:${d.p};--r:${d.r}deg`; s.innerHTML = d.mini; b.append(s, make("b", "", d.title)); b.onclick = () => { location.hash = id; }; wall.append(b); } root.replaceChildren(wall);
    const pal = root.closest("#pal"), small = document.getElementById("pinL"), a = small.getBoundingClientRect(), z = pal.getBoundingClientRect();
    if (from === "room" && !still.matches && getComputedStyle(small).visibility === "visible" && a.width > 20) pal.animate([{ transform: `translate(${a.x + a.width / 2 - z.x - z.width / 2}px,${a.y + a.height / 2 - z.y - z.height / 2}px) scale(${a.width / z.width})` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });   // 벽에 걸린 자리에서 커지며 나온다
  } },
  contact: { title: "오케이박 정보", open(root) {
    const c = BOARD.contact, dl = make("dl", "rows");
    for (const [name, text, href] of [["유튜브", c.youtube, CHANNEL], ["인스타그램", c.instagram && "@" + c.instagram, "https://www.instagram.com/" + c.instagram], ["전화", c.phone, "tel:" + c.phone], ["이메일", c.email, "mailto:" + c.email], ["학원", c.academy], ["위치", c.address]]) {
      const dd = make("dd"); if (text && href) { const a = make("a", "", text); a.href = href; if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; } dd.append(a); } else { dd.textContent = text || "준비 중"; if (!text) dd.className = "soon"; } dl.append(make("dt", "", name), dd);
    } root.replaceChildren(dl);
  } },
  // 이달의 학생과 이벤트 일정은 관리자가 등록한 것(pages.js)을 보여 주고, 없으면 아래 함수가 content.js의 것을 그린다
  month: { title: "이달의 학생", open(root) { openPage(root, "month", at => {
    const m = STUDENT_OF_MONTH, box = make("div", "month"); if (m.photo) { const i = make("img"); i.src = m.photo; i.alt = ""; box.append(i); } else box.append(make("div", "frame")); box.append(make("h3", "", m.name || " "), make("p", "", m.text || "아직 선정된 학생이 없습니다.")); at.replaceChildren(box);
  }, on => { PALS.month.keep = on; }); } },
  free: { title: "자유게시판", keep: true, open(root) { openBoard(root, "free"); } },
  event: { title: "이벤트 일정", open(root) { openPage(root, "event", at => { const dl = make("dl", "rows"); for (const [d, t] of EVENTS) dl.append(make("dt", "", d), make("dd", "", t)); at.replaceChildren(EVENTS.length ? dl : make("p", "empty", "예정된 이벤트가 없습니다.")); }, on => { PALS.event.keep = on; }); } },
  ask: { title: "질문게시판", keep: true, open(root) { openBoard(root, "question"); } },
  note: { title: "심슨의 공책", open: openNotebook },           // notebook.js. 여기서 "그림 그리기"를 누르면 아래 그림판, 그림판을 닫으면 다시 공책
  doodle: { title: "제목 없음 - 그림판", keep: true, open: (root, from) => openPaint(root, () => { openNotebook.fresh(); if (from === "note") history.back(); else location.replace("#note"); }), close: () => openPaint.close() },   // paint.js
  dodge: { title: "별 피하기", keep: true, only: true, open: dodge, close() { stopDodge?.(); } },   // keep = 바깥을 눌러도 안 닫힘, only = Esc로도 안 닫힘 (게임은 닫기 단추로만)
};
window.FRIENDS = { HOTS, MENU, PALS };
})();
