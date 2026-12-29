// 교실 친구들: 누르면 열리는 창과 소리 (2026-12-29 사용자 할 일 목록의 초안). 글과 일정은 content.js, 메뉴·반짝임·여닫기는 room.js, 모양은 friends.css
// 게시판과 별 피하기 전체 랭킹은 Supabase SQL Editor에서 supabase/boards.sql을 한 번 실행하면 켜진다. 그 전에는 게시판은 "준비 중", 랭킹은 이 기기에만 저장
(() => {
"use strict";
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const still = matchMedia("(prefers-reduced-motion:reduce)");

// ───────── 누르는 자리 [왼쪽%, 위%, 너비%, 높이%]: 뒷벽·앞벽 그림 기준. 반짝임 그림(glow-*.webp)을 만드는 art/friends.py의 HOTS와 같은 값 ─────────
const HOTS = {
  faker: { wall: "front", at: [69.4, 52.6, 7, 17], go: "quote", label: "공부 명언 보기" },
  teacher: { wall: "front", at: [62.4, 40.6, 7.2, 19.4], go: "contact", label: "강사 연락처 보기" },
  cat: { wall: "back", at: [7, 64.5, 15.6, 27.5], act: meow, label: "고양이 울음소리 듣기" },
  man: { wall: "back", at: [21.6, 41, 11.7, 18.4], act: welcome, label: "어서오삼 아저씨 인사 듣기" },
  burger: { wall: "back", at: [37, 52, 11, 18], go: "event", label: "이벤트 일정 보기" },
  monkey: { wall: "back", at: [52.6, 49.5, 8.4, 26], go: "ask", label: "질문게시판 열기" },
  bart: { wall: "back", at: [67.4, 50.8, 5.3, 15.4], go: "doodle", label: "그림 낙서장 열기" },
  chiikawa: { wall: "back", at: [78.6, 65, 16.6, 24.5], go: "month", label: "이달의 학생과 자유게시판 열기" },
  ant: { wall: "back", at: [22.8, 84.5, 5, 10.5], go: "dodge", label: "별 피하기 게임 열기" },
};
// 왼쪽 위 메뉴: 앞자리와 뒷자리에 있는 것들 (2026-12-29 사용자 "rumegrecords.com처럼 왼쪽 위에 카테고리명 넣고 누르면 해당 아이콘 반짝이게"). [반짝일 것, 이름]
const MENU = {
  front: [["doc:reviews", "수강후기"], ["doc:curriculum", "1년 커리큘럼"], ["doc:teacher", "강사 소개"], ["doc:method", "수업방식"], ["proj", "영상 수업"], ["teacher", "연락처"], ["faker", "공부 명언"], ["sponge", "바닷속 게임"]],
  back: [["chiikawa", "이달의 학생 · 자유게시판"], ["monkey", "질문게시판"], ["burger", "이벤트 일정"], ["bart", "그림 낙서장"], ["ant", "별 피하기 게임"], ["cat", "야옹"], ["man", "어서오삼"]],
};

// ───────── 제자리에서 소리 내는 친구 ─────────
function pop(btn, text, cls, ms) {                                   // 머리 위에 잠깐 뜨는 말풍선이나 이모지
  btn.querySelector(".say")?.remove(); const e = make("span", "say " + cls, text); btn.append(e); clearTimeout(btn.sayT); btn.sayT = setTimeout(() => e.remove(), ms);
}
let meowing;
function meow(btn) {                                                 // 소리: "Maullido de gata hembra joven" George Miquilena, CC0 (commons.wikimedia.org)
  meowing ||= new Audio("meow.mp3"); meowing.currentTime = 0; meowing.play().catch(() => {}); pop(btn, "🔊", "sound", 1500);
}
function welcome(btn) {                                              // 음성: 기기에 있는 한국어 읽어 주기 목소리 (실제 인물의 목소리를 흉내 내지 않는다). 없으면 말풍선만
  pop(btn, "어서오삼~\n빨리오삼~", "talk", 3000);
  const s = window.speechSynthesis; if (!s) return; s.cancel();
  const u = new SpeechSynthesisUtterance("어서 오삼! 빨리 오삼!"); u.lang = "ko-KR"; u.rate = 1.1; u.pitch = .85; const v = s.getVoices().find(v => v.lang.replace("_", "-").startsWith("ko")); if (v) u.voice = v; s.speak(u);
}

// ───────── 그림 낙서장: 그림은 이 화면 안에서만 있고, 저장하면 보는 사람의 기기에만 남는다 ─────────
let strokes = [];
function doodle(root) {
  const pen = { c: "#1f1b17", w: 5 }, bar = make("div", "tools"), cv = make("canvas"), g = cv.getContext("2d"); let cur = null;
  cv.width = 1200; cv.height = 750; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "손가락이나 마우스로 그림을 그리는 칸");
  const line = s => { g.strokeStyle = s.c; g.lineWidth = s.w; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...s.p[0]); if (s.p.length === 1) g.lineTo(s.p[0][0] + .1, s.p[0][1]); for (let i = 1; i < s.p.length; i++) { const [a, b] = s.p[i - 1], [x, y] = s.p[i]; g.quadraticCurveTo(a, b, (a + x) / 2, (b + y) / 2); } if (s.p.length > 1) g.lineTo(...s.p.at(-1)); g.stroke(); };
  const draw = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); strokes.forEach(line); };
  const pick = (group, b) => { bar.querySelectorAll(`[data-g=${group}]`).forEach(x => x.setAttribute("aria-pressed", x === b)); };
  const tool = (group, label, on, fn) => { const b = make("button"); b.type = "button"; b.dataset.g = group; b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", on); b.onclick = () => { fn(); pick(group, b); }; bar.append(b); return b; };
  for (const [c, n] of [["#1f1b17", "먹색"], ["#d8483c", "빨강"], ["#e3a51a", "노랑"], ["#3f8f5b", "초록"], ["#2c6d9e", "파랑"], ["#ffffff", "지우개"]]) tool("c", n, c === pen.c, () => { pen.c = c; }).append(c === "#ffffff" ? make("span", "", "지우개") : Object.assign(make("i"), { style: `background:${c}` }));
  for (const [w, n] of [[5, "가늘게"], [12, "보통"], [28, "굵게"]]) tool("w", n, w === pen.w, () => { pen.w = w; }).append(Object.assign(make("u"), { style: `height:${Math.max(2, w / 2.6)}px` }));
  for (const [n, fn] of [["되돌리기", () => { strokes.pop(); draw(); }], ["모두 지우기", () => { strokes = []; draw(); }], ["그림 저장", () => cv.toBlob(b => { const a = make("a"); a.href = URL.createObjectURL(b); a.download = "낙서.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); })]]) { const b = make("button", "word", n); b.type = "button"; b.onclick = fn; bar.append(b); }
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  cv.onpointerdown = e => { if (cur) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { id: e.pointerId, c: pen.c, w: pen.w, p: [at(e)] }; strokes.push(cur); draw(); };
  cv.onpointermove = e => { if (cur?.id !== e.pointerId) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) cur.p.push(at(x)); draw(); };
  cv.onpointerup = cv.onpointercancel = e => { if (cur?.id === e.pointerId) cur = null; };
  root.replaceChildren(bar, cv); draw();
}

// ───────── 별 피하기: 앤트맨을 움직여 날아오는 별을 피한다. 1초에 10점 ─────────
let stopDodge = null;
function dodge(root) {
  const cv = make("canvas"), g = cv.getContext("2d"), hud = make("p", "dg-score"), card = make("div", "dg-card"), ant = new Image(); ant.src = "dodge-ant.webp"; ant.onload = () => { if (phase !== "play") draw(); };
  // 2026-12-29 사용자가 준 옛 닷지 사진: "창 더 작게 정사각형, 앤트맨 훨씬 작게, 별은 저런 점으로, 난이도 조금 더". 게임 안은 늘 400×400칸이라 어느 기기든 난이도가 같다(랭킹)
  cv.tabIndex = -1; cv.setAttribute("aria-label", "별 피하기 게임 화면"); root.replaceChildren(cv, hud, card);
  const F = 400, ANT = 25, sheet = make("canvas"), glow = make("canvas");   // F = 경기장 한 변, ANT = 앤트맨 키 (칸)
  let phase = "ready", frame = 0, last = 0, t = 0, rest = 0, stars = [], me = { x: F / 2, y: F / 2 }, keys = new Set(), drag = null, scale = 1, owed = 0;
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
  stopDodge = () => { phase = "closed"; cancelAnimationFrame(frame); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); removeEventListener("resize", size); document.removeEventListener("visibilitychange", seen); stopDodge = null; };
  show("별 피하기", matchMedia("(pointer:coarse)").matches ? "화면을 밀어서 별을 피하세요." : "방향키나 W A S D로 별을 피하세요.", "시작하기"); size();
  if (window.dodgeTest) window.dodgeTest({ start, step, draw, keys, state: () => ({ phase, t, stars, me, F }), cancel: () => cancelAnimationFrame(frame) });   // 자동 검사용
}

// ───────── 창 내용 ─────────
let lastQuote = -1;
const PALS = {
  quote: { title: "공부 명언", open(root) {
    const q = make("blockquote"), by = make("p", "by"), b = make("button", "line-btn", "다른 명언"); b.type = "button";
    b.onclick = () => { let i; do i = Math.floor(Math.random() * QUOTES.length); while (i === lastQuote && QUOTES.length > 1); lastQuote = i; q.textContent = QUOTES[i][0]; by.textContent = QUOTES[i][1]; }; b.onclick(); root.setAttribute("aria-live", "polite"); root.replaceChildren(q, by, b);
  } },
  contact: { title: "오케이박 연락처", open(root) {
    const c = BOARD.contact, dl = make("dl", "rows");
    for (const [name, text, href] of [["유튜브", c.youtube, CHANNEL], ["인스타그램", c.instagram && "@" + c.instagram, "https://www.instagram.com/" + c.instagram], ["전화", c.phone, "tel:" + c.phone], ["이메일", c.email, "mailto:" + c.email], ["학원", c.academy], ["위치", c.address]]) {
      const dd = make("dd"); if (text && href) { const a = make("a", "", text); a.href = href; if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; } dd.append(a); } else { dd.textContent = text || "준비 중"; if (!text) dd.className = "soon"; } dl.append(make("dt", "", name), dd);
    } root.replaceChildren(dl);
  } },
  month: { title: "이달의 학생 · 자유게시판", keep: true, open(root) {
    const tabs = make("div", "tabs"), body = make("div"), show = { "이달의 학생"() {
      const m = STUDENT_OF_MONTH, box = make("div", "month"); if (m.photo) { const i = make("img"); i.src = m.photo; i.alt = ""; box.append(i); } else box.append(make("div", "frame")); box.append(make("h3", "", m.name || " "), make("p", "", m.text || "아직 선정된 학생이 없습니다.")); body.replaceChildren(box);
    }, "자유게시판"() { openBoard(body, "free"); } };
    tabs.setAttribute("role", "tablist"); for (const k of Object.keys(show)) { const b = make("button", "", k); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = () => { [...tabs.children].forEach(x => x.setAttribute("aria-selected", x === b)); show[k](); }; tabs.append(b); }
    root.replaceChildren(tabs, body); tabs.firstChild.onclick();
  } },
  event: { title: "이벤트 일정", open(root) { const dl = make("dl", "rows"); for (const [d, t] of EVENTS) dl.append(make("dt", "", d), make("dd", "", t)); root.replaceChildren(EVENTS.length ? dl : make("p", "empty", "예정된 이벤트가 없습니다.")); } },
  ask: { title: "질문게시판", keep: true, open(root) { openBoard(root, "question"); } },
  doodle: { title: "그림 낙서장", keep: true, open: doodle },
  dodge: { title: "별 피하기", keep: true, only: true, open: dodge, close() { stopDodge?.(); } },   // keep = 바깥을 눌러도 안 닫힘, only = Esc로도 안 닫힘 (게임은 닫기 단추로만)
};
window.FRIENDS = { HOTS, MENU, PALS };
})();
