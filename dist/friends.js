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

// ───────── 게시판 (Supabase posts 테이블) ─────────
const DB = window.spongeRank.db, SIZE = 10;
const call = async (path, body) => {
  const r = await fetch(DB.url + "/rest/v1/" + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000), headers: { apikey: DB.key, ...(body ? { "Content-Type": "application/json" } : { Prefer: "count=exact" }) } });
  if (!r.ok) throw Object.assign(new Error("게시판 " + r.status), { status: r.status, info: await r.json().catch(() => ({})) });
  return r;
};
function board(root, kind, hint) {
  const form = make("form", "write"), name = make("input"), text = make("textarea"), row = make("div", "row"), send = make("button", "line-btn", "올리기"), say = make("p", "note"), list = make("ol", "posts"), more = make("button", "line-btn", "더 보기"); let page = 0, last = 0;
  name.maxLength = 10; name.placeholder = "닉네임"; name.setAttribute("aria-label", "닉네임 (10자까지)"); name.autocomplete = "off"; text.maxLength = 500; text.rows = 3; text.placeholder = hint; text.setAttribute("aria-label", hint);
  say.setAttribute("role", "status"); say.textContent = "누구나 볼 수 있으니 이름, 학교, 전화번호는 적지 말아 주세요."; more.type = "button"; more.hidden = true; row.append(name, send); form.append(text, row, say); form.hidden = true; root.replaceChildren(form, list, more);
  const item = p => {                                                // 글은 모두 textContent로만 넣는다 (방문자가 쓴 코드가 실행되지 않게)
    const li = make("li"), h = make("p", "who"), d = new Date(p.created_at); h.append(make("b", "", p.nickname), make("time", "", `${d.getMonth() + 1}월 ${d.getDate()}일`)); li.append(h, make("p", "body", p.body));
    if (p.answer) { const a = make("p", "answer"); a.append(make("b", "", "오케이박 답변"), document.createTextNode(p.answer)); li.append(a); } return li;
  };
  async function load(first) {
    const mine = ++last; if (first) { page = 0; list.replaceChildren(make("li", "empty", "불러오는 중…")); }
    try {
      const r = await call(`posts?board=eq.${kind}&select=id,nickname,body,answer,created_at&order=id.desc&limit=${SIZE}&offset=${page * SIZE}`), L = await r.json(); if (mine !== last) return;
      if (first) list.replaceChildren(); form.hidden = false; L.forEach(p => list.append(item(p))); page++;
      if (!list.children.length) list.append(make("li", "empty", "아직 글이 없습니다. 첫 글을 남겨 주세요.")); more.hidden = page * SIZE >= (Number((r.headers.get("Content-Range") || "").split("/")[1]) || 0);
    } catch (e) { if (mine !== last) return; more.hidden = true; list.replaceChildren(make("li", "empty", e.status === 404 ? "게시판을 준비하고 있습니다." : "글을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.")); }
  }
  more.onclick = () => load(false);
  form.onsubmit = async e => {
    e.preventDefault(); if (send.disabled) return; const n = name.value.replace(/\s+/g, " ").trim(), b = text.value.trim();
    if (!b) { say.textContent = "내용을 적어 주세요."; text.focus(); return; } if (!n) { say.textContent = "닉네임을 적어 주세요."; name.focus(); return; }
    send.disabled = true; say.textContent = "올리는 중…";
    try { await call("rpc/add_post", { p_board: kind, p_nickname: n, p_body: b }); text.value = ""; say.textContent = "올렸습니다."; await load(true); }
    catch (x) { say.textContent = x.info?.code === "P0001" ? x.info.message : "올리지 못했습니다. 잠시 뒤 다시 눌러 주세요."; }   // P0001 = boards.sql이 알려 주는 이유(전화번호, 너무 잦은 글 등)
    send.disabled = false;
  };
  load(true);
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
  const cv = make("canvas"), g = cv.getContext("2d"), hud = make("p", "dg-score", "0점"), card = make("div", "dg-card"), ant = new Image(); ant.src = "dodge-ant.webp"; ant.onload = () => { if (phase !== "play") draw(); };
  cv.tabIndex = -1; cv.setAttribute("aria-label", "별 피하기 게임 화면"); root.replaceChildren(cv, hud, card);
  let W = 900, H = 560, phase = "ready", frame = 0, last = 0, t = 0, rest = 0, spawn = 0, stars = [], me = { x: 0, y: 0, tilt: 0 }, keys = new Set(), drag = null;
  const sky = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .4 + Math.random() * 1.1, .25 + Math.random() * .6]);
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return; const k = [me.x / W, me.y / H]; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); me.x = (phase === "ready" ? .5 : k[0]) * W; me.y = (phase === "ready" ? .5 : k[1]) * H; draw(); };
  const tall = () => Math.max(54, Math.min(88, H * .15)), score = () => Math.floor(t * 10);
  function add() {                                                   // 화면 밖 네 방향 중 한 곳에서 나와 앤트맨 쪽(조금 빗나가게)으로 날아온다
    const side = Math.floor(Math.random() * 4), u = Math.random(), x = side === 0 ? -20 : side === 1 ? W + 20 : u * W, y = side === 2 ? -20 : side === 3 ? H + 20 : u * H;
    const spread = Math.min(W, H) * .42, a = Math.atan2(me.y + (Math.random() - .5) * spread * 2 - y, me.x + (Math.random() - .5) * spread * 2 - x), v = (105 + Math.min(150, t * 3.2)) * (.8 + Math.random() * .5);
    stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7 + Math.random() * 7, a: Math.random() * 6, s: (Math.random() - .5) * 5 });
  }
  function star(s) { g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s.r * .46 : s.r, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = "#ffd95a"; g.shadowColor = "#ffcf3f"; g.shadowBlur = 10; g.fill(); g.restore(); }
  function draw() {
    g.fillStyle = "#05070f"; g.fillRect(0, 0, W, H); for (const [x, y, r, a] of sky) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fill(); }
    stars.forEach(star); const h = tall(), w = h * 194 / 400; g.save(); g.translate(me.x, me.y); g.rotate(me.tilt); if (ant.complete && ant.naturalWidth) g.drawImage(ant, -w / 2, -h / 2, w, h); else { g.fillStyle = "#b3313a"; g.fillRect(-w / 2, -h / 2, w, h); } g.restore();
  }
  function step(dt) {
    t += dt; const dx = keys.has("R") - keys.has("L"), dy = keys.has("D") - keys.has("U"), n = Math.hypot(dx, dy) || 1, h = tall(), v = 285;
    me.x += dx / n * v * dt; me.y += dy / n * v * dt; me.x = Math.max(h * .25, Math.min(W - h * .25, me.x)); me.y = Math.max(h * .5, Math.min(H - h * .5, me.y)); me.tilt += (dx * .28 - me.tilt) * Math.min(1, dt * 12);
    spawn -= dt; if (spawn <= 0) { add(); spawn = Math.max(.13, .62 - t * .011) * Math.sqrt(500000 / Math.max(180000, W * H)); }   // 화면이 좁으면 별도 그만큼 드물게
    for (const s of stars) { s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.s * dt; }
    stars = stars.filter(s => s.x > -40 && s.x < W + 40 && s.y > -40 && s.y < H + 40);
    // 맞았는지: 몸통(가운데 세로로 긴 칸)과 별의 거리. 팔다리 끝은 봐준다
    if (stars.some(s => { const y = Math.max(me.y - h * .32, Math.min(me.y + h * .28, s.y)); return Math.hypot(s.x - me.x, s.y - y) < s.r * .72 + h * .115; })) end();
  }
  function tick(now) { if (phase !== "play") return; rest += Math.min(.08, Math.max(0, (now - last) / 1000)); last = now; while (rest >= 1 / 120 && phase === "play") { rest -= 1 / 120; step(1 / 120); } hud.textContent = score().toLocaleString("ko-KR") + "점"; draw(); if (phase === "play") frame = requestAnimationFrame(tick); }
  function start() { phase = "play"; t = rest = 0; spawn = .5; stars = []; keys.clear(); drag = null; me = { x: W / 2, y: H / 2, tilt: 0 }; card.hidden = true; last = performance.now(); cv.focus({ preventScroll: true }); frame = requestAnimationFrame(tick); }
  function show(title, text, btn) { const b = make("button", "line-btn", btn); b.type = "button"; b.onclick = start; const rank = make("div", "dg-rank"); card.replaceChildren(make("h3", "", title), make("p", "", text), b, rank); card.hidden = false; return { b, rank }; }
  function end() { phase = "over"; cancelAnimationFrame(frame); const s = score(), r = show("별에 맞았어요", `${s.toLocaleString("ko-KR")}점 · ${t.toFixed(1)}초`, "다시 하기"); window.spongeRank.mount(r.rank, s, "dodge"); card.scrollTop = 0; }
  const way = e => ({ ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R", ArrowUp: "U", KeyW: "U", ArrowDown: "D", KeyS: "D" })[e.code];
  const down = e => { const k = way(e); if (k && phase === "play" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(k); } }, up = e => { keys.delete(way(e)); }, blur = () => keys.clear(), seen = () => { last = performance.now(); keys.clear(); };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur); addEventListener("resize", size); document.addEventListener("visibilitychange", seen);
  cv.onpointerdown = e => { if (phase !== "play") return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };   // 화면 아무 데나 대고 밀면 그만큼 움직인다 (손가락이 앤트맨을 가리지 않게)
  cv.onpointermove = e => { if (drag?.id !== e.pointerId || phase !== "play") return; me.x += (e.clientX - drag.x) * 1.25; me.y += (e.clientY - drag.y) * 1.25; drag.x = e.clientX; drag.y = e.clientY; };
  cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  stopDodge = () => { phase = "closed"; cancelAnimationFrame(frame); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); removeEventListener("resize", size); document.removeEventListener("visibilitychange", seen); stopDodge = null; };
  show("별 피하기", matchMedia("(pointer:coarse)").matches ? "화면을 밀어서 별을 피하세요." : "방향키나 W A S D로 별을 피하세요.", "시작하기"); size();
  if (window.dodgeTest) window.dodgeTest({ start, step, draw, state: () => ({ phase, t, stars, me, W, H }), cancel: () => cancelAnimationFrame(frame) });   // 자동 검사용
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
  month: { title: "이달의 학생 · 자유게시판", open(root) {
    const tabs = make("div", "tabs"), body = make("div"), show = { "이달의 학생"() {
      const m = STUDENT_OF_MONTH, box = make("div", "month"); if (m.photo) { const i = make("img"); i.src = m.photo; i.alt = ""; box.append(i); } else box.append(make("div", "frame")); box.append(make("h3", "", m.name || " "), make("p", "", m.text || "아직 선정된 학생이 없습니다.")); body.replaceChildren(box);
    }, "자유게시판"() { board(body, "free", "하고 싶은 이야기를 적어 주세요"); } };
    tabs.setAttribute("role", "tablist"); for (const k of Object.keys(show)) { const b = make("button", "", k); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = () => { [...tabs.children].forEach(x => x.setAttribute("aria-selected", x === b)); show[k](); }; tabs.append(b); }
    root.replaceChildren(tabs, body); tabs.firstChild.onclick();
  } },
  event: { title: "이벤트 일정", open(root) { const dl = make("dl", "rows"); for (const [d, t] of EVENTS) dl.append(make("dt", "", d), make("dd", "", t)); root.replaceChildren(EVENTS.length ? dl : make("p", "empty", "예정된 이벤트가 없습니다.")); } },
  ask: { title: "질문게시판", open(root) { board(root, "question", "궁금한 문제나 개념을 적어 주세요"); } },
  doodle: { title: "그림 낙서장", keep: true, open: doodle },
  dodge: { title: "별 피하기", keep: true, only: true, open: dodge, close() { stopDodge?.(); } },   // keep = 바깥을 눌러도 안 닫힘, only = Esc로도 안 닫힘 (게임은 닫기 단추로만)
};
window.FRIENDS = { HOTS, MENU, PALS };
})();
