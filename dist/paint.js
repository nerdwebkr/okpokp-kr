// 그림 낙서장 = 옛 윈도우 그림판 (2026-12-29 사용자 "낙서장 레이아웃은 사진처럼 윈도우 그림판으로 바꿔줘"). friends.js의 doodle이 openPaint(자리)로 연다. 모양은 paint.css
// 그림은 이 화면 안에만 있고, 저장하면 보는 사람의 기기에만 남는다. "공책에 올리기"를 눌렀을 때만 친구들 그림 공책(notebook.js)에 올라간다 (2027-01-02). 창을 닫았다 다시 열면 이어서 그린다
window.openPaint = (() => {
"use strict";
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ───── 도구 16개: [이름, 상태 표시줄 설명, 그림(16×16)] 사진과 같은 순서 ─────
const TOOLS = {
  free: ["자유형 선택", "원하는 모양대로 골라 옮깁니다.", '<path d="M8 1.500l1.500 4 5-1-3 4 3 3.500-4.500-.5-2 3.500-1.500-4-5 .5 3-3.500-2-4 4 1z" fill="none" stroke="#000" stroke-dasharray="1.500 1"/>'],
  pick: ["선택", "사각형으로 골라 옮깁니다.", '<path d="M1.500 3.500h13v9h-13z" fill="none" stroke="#000" stroke-dasharray="2 1"/>'],
  erase: ["지우개", "그림을 지웁니다.", '<path d="M6 3.500h8.500l-5 6H1z" fill="#ffff80" stroke="#000"/><path d="M1 9.500h8.500v3.500H1zM9.500 9.500l5-6v3.500l-5 6z" fill="#fff" stroke="#000"/>'],
  fill: ["색 채우기", "막힌 곳을 색으로 채웁니다.", '<path d="M8.500 2l6 6-6 6-6-6z" fill="#fff" stroke="#000"/><path d="M4 7.500h10l-5.500 5.500z" fill="#008080"/><path d="M6 6V1.500h2.500V7" fill="none" stroke="#000"/><path d="M3 8C1 9 1 11 1.500 14" fill="none" stroke="#008080" stroke-width="2"/>'],
  drop: ["색 선택", "그림에 있는 색을 씁니다.", '<path d="M1.500 14.500l1-3.500L8 5.500 10.500 8 5 13.500z" fill="#80ffff" stroke="#000"/><path d="M8 3.500L12.500 8l1-1-1.500-1.500 2.500-2.500-1.500-1.500L10.500 4 9 2.500z"/>'],
  zoom: ["돋보기", "그림을 크게 봅니다.", '<circle cx="6.500" cy="6.500" r="4.500" fill="#c0ffff" stroke="#000" stroke-width="1.400"/><path d="M10 10l5 5" stroke="#000" stroke-width="2.600"/>'],
  pencil: ["연필", "가는 선을 그립니다.", '<path d="M4 11.500l6-10 3.500 2-6 10z" fill="#ffd24a" stroke="#000"/><path d="M4 11.500l3.500 2L3.500 15.500z"/>'],
  brush: ["붓", "고른 모양으로 그립니다.", '<path d="M8 1v6" stroke="#000" stroke-width="3"/><path d="M8 1.500v5.500" stroke="#ffd24a"/><path d="M5.500 7h5v3h-5z" fill="#c0c0c0" stroke="#000"/><path d="M5.500 10h5l1 5h-7z" fill="#808000" stroke="#000"/>'],
  spray: ["에어브러시", "스프레이처럼 뿌립니다.", '<path d="M8 6.500l5-2 2 8-5 2.500z" fill="#8080ff" stroke="#000"/><path d="M8.500 5.500l3-1.500-.5-2-2.500 1z"/><path d="M1 2h1.500v1.500H1zM4 4h1.500v1.500H4zM1 6h1.500v1.500H1zM4 1h1.500v1.500H4zM3 8h1.500v1.500H3z" fill="#000080"/>'],
  text: ["텍스트", "적은 뒤 글 바깥을 누르세요.", '<path d="M8 1.500L3 13H1.500v1.500h4.500V13H5l1-2.500h4.500l1 2.500H10v1.500h5V13h-1.500L9 1.500zM8.200 5l1.700 4H6.600z"/>'],
  line: ["선", "곧은 선을 긋습니다.", '<path d="M2 3l12 10" stroke="#000" stroke-width="1.400"/>'],
  curve: ["곡선", "선을 긋고 두 번 끌어 휩니다.", '<path d="M9 1c-7 4 6 6-1 13.500" fill="none" stroke="#000" stroke-width="1.400"/>'],
  rect: ["사각형", "사각형을 그립니다.", '<path d="M1.500 3.500h13v9h-13z" fill="none" stroke="#000"/>'],
  poly: ["다각형", "차례로 누르고 처음 점에서 닫습니다.", '<path d="M2.500 2.500H8v5h6.500l-3 6h-9z" fill="none" stroke="#000"/>'],
  oval: ["타원", "타원을 그립니다.", '<ellipse cx="8" cy="8" rx="6.500" ry="4.500" fill="none" stroke="#000"/>'],
  round: ["둥근 사각형", "둥근 사각형을 그립니다.", '<rect x="1.500" y="3.500" width="13" height="9" rx="3" fill="none" stroke="#000"/>'],
};
const COLORS = ["000000", "808080", "800000", "808000", "008000", "008080", "000080", "800080", "808040", "004040", "0080ff", "004080", "4000ff", "804000",
  "ffffff", "c0c0c0", "ff0000", "ffff00", "00ff00", "00ffff", "0000ff", "ff00ff", "ffff80", "00ff80", "80ffff", "8080ff", "ff0080", "ff8040"].map(c => "#" + c);
const WIDTHS = [1, 2, 4, 7, 12], ERASE = [8, 14, 24, 40], SPRAY = [8, 15, 26], TEXT = [18, 28, 44], ZOOM = [1, 2, 4, 8], BRUSH = ["dot", "box", "/", "\\"].flatMap(k => [14, 8, 4].map(n => [k, n]));

// ───── 이어지는 것: 창을 닫아도 남는다 ─────
const sheet = make("canvas", "wp-sheet"), g = sheet.getContext("2d", { willReadFrequently: true }); sheet.width = sheet.height = 1;
sheet.setAttribute("role", "img"); sheet.setAttribute("aria-label", "손가락이나 마우스로 그림을 그리는 칸");
let tool = "brush", ink = "#000000", paper = "#ffffff", undo = [], redo = [], clip = null; const opt = { erase: 1, brush: 1, spray: 1, text: 1, line: 1, shape: 0, zoom: 0 };

// ───── 옛 그림판처럼 점으로 찍기: 가장자리가 번지지 않아서 색 채우기가 깨끗하다 ─────
const tips = {};
function tip(kind, n) {                                              // 붓 모양 = 가로줄 묶음 [y, x, 길이]
  return tips[kind + n] ||= Array.from({ length: n }, (_, i) => {
    const y = i - (n >> 1); if (kind === "box") return [y, -(n >> 1), n]; if (kind === "/") return [y, -y - 1, 2]; if (kind === "\\") return [y, y, 2];
    const r = n / 2, half = Math.round(Math.sqrt(Math.max(0, r * r - (i + .5 - r) ** 2))) || .5; return [y, Math.ceil(-half + (n % 2 ? .5 : 0)), Math.max(1, Math.round(half * 2))];
  });
}
function line([x0, y0], [x1, y1], t) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { for (const [y, x, w] of t) g.fillRect(x0 + x, y0 + y, w, 1); if (x0 === x1 && y0 === y1) return; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
const path = (p, t, shut) => { for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], t); if (shut || p.length === 1) line(p.at(-1), p[0], t); };
function area(p, c = g) {                                             // 도형 안쪽을 가로줄로 채우기
  const ys = p.map(q => q[1]);
  for (let y = Math.max(0, Math.min(...ys)); y <= Math.min(c.canvas.height, Math.max(...ys)); y++) {
    const xs = []; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (y + .5 - ay) * (bx - ax) / (by - ay)); }); xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) c.fillRect(a, y, b - a, 1); }
  }
}
function outline(kind, [ax, ay], [bx, by]) {                         // 두 모서리 → 도형의 점들
  const l = Math.min(ax, bx), r = Math.max(ax, bx), t = Math.min(ay, by), b = Math.max(ay, by); if (kind === "rect") return [[l, t], [r, t], [r, b], [l, b]];
  const rx = kind === "oval" ? (r - l) / 2 : Math.min(18, (r - l) / 2), ry = kind === "oval" ? (b - t) / 2 : Math.min(18, (b - t) / 2), n = 16, p = [];
  for (const [cx, cy, a] of [[r - rx, t + ry, -.5], [r - rx, b - ry, 0], [l + rx, b - ry, .5], [l + rx, t + ry, 1]]) for (let i = 0; i <= n; i++) { const w = (a + i / n / 2) * Math.PI; p.push([Math.round(cx + rx * Math.cos(w)), Math.round(cy + ry * Math.sin(w))]); }
  return p;
}
function flood(x, y, color) {
  const W = sheet.width, H = sheet.height, d = g.getImageData(0, 0, W, H), px = new Uint32Array(d.data.buffer), n = parseInt(color.slice(1), 16), to = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0, from = px[y * W + x]; if (from === to) return;
  const todo = [y * W + x];
  while (todo.length) {
    let i = todo.pop(); if (px[i] !== from) continue; const row = i - i % W; while (i > row && px[i - 1] === from) i--;
    for (let up = false, dn = false; i < row + W && px[i] === from; i++) {
      px[i] = to; const u = i >= W && px[i - W] === from, v = i + W < px.length && px[i + W] === from; if (u && !up) todo.push(i - W); if (v && !dn) todo.push(i + W); up = u; dn = v;
    }
  }
  g.putImageData(d, 0, 0);
}
const curveOf = ([a, b], c, d) => Array.from({ length: 49 }, (_, i) => { const t = i / 48, u = 1 - t; return [0, 1].map(k => Math.round(u * u * u * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t * t * t * b[k])); });
const hex = (x, y) => "#" + [...g.getImageData(x, y, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("");

let shutDown = null;
function open(root, posted) {                                         // posted = 공책에 올린 다음 할 일
  const pal = root.closest("#pal"), head = pal.querySelector("header"), closeBtn = pal.querySelector("#palX"), bar = make("div", "wp-menu"), mid = make("div", "wp-mid"), side = make("div", "wp-side"), box = make("div", "wp-tools"), opts = make("div", "wp-opts"),
    view = make("div", "wp-view"), stage = make("div", "wp-stage"), low = make("div", "wp-low"), foot = make("div", "wp-foot"), now = make("span", "wp-now"), grid = make("div", "wp-colors"), say = make("span"), where = make("span"), dim = make("span");
  const ants = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ants.setAttribute("class", "wp-ants"); ants.innerHTML = "<path/><path/>";
  let zoom = 1, base = null, hold = null, draft = null, picked = null, writing = null, pan = null, spraying = 0, menuOpen = null; const fingers = new Map();
  const live = new AbortController(), on = (el, type, fn, cap) => el.addEventListener(type, fn, { signal: live.signal, capture: !!cap });

  // ── 창: 제목 줄의 작게·크게 단추는 여기서 붙이고 닫을 때 뗀다
  const cap = (cls, name, fn) => { const b = make("button", "wp-cap " + cls); b.type = "button"; b.setAttribute("aria-label", name); b.onclick = fn; closeBtn.before(b); return b; };
  const caps = [cap("min", "창 내리기 (그림은 그대로 남습니다)", () => closeBtn.click()), cap("max", "창 크게", () => { pal.classList.toggle("wp-full"); fit(); })];
  side.append(box, opts); view.append(stage); stage.append(sheet, ants); stage.tabIndex = -1; mid.append(side, view); low.append(now, grid); foot.append(say, where, dim); root.replaceChildren(bar, mid, low, foot);

  // ── 되돌리기
  const shot = () => g.getImageData(0, 0, sheet.width, sheet.height);
  const snap = () => { base = shot(); undo.push(base); if (undo.length > 20) undo.shift(); redo = []; };
  function put(d) { if (d.width !== sheet.width || d.height !== sheet.height) { sheet.width = d.width; sheet.height = d.height; } g.putImageData(d, 0, 0); fit(); }
  function step(from, to) { settle(); if (!from.length) return; to.push(shot()); put(from.pop()); }
  const back = () => step(undo, redo), again = () => step(redo, undo);
  function fit() {                                                   // 종이는 보이는 칸만큼. 창이 커지면 하얗게 늘리고, 작아지면 그대로 두고 스크롤
    const w = Math.max(sheet.width, Math.floor(view.clientWidth) - 6), h = Math.max(sheet.height, Math.floor(view.clientHeight) - 6);
    if (view.clientWidth > 60 && (w !== sheet.width || h !== sheet.height)) { const d = shot(); sheet.width = w; sheet.height = h; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); if (d.width > 1) g.putImageData(d, 0, 0); if (draft || hold || picked) { draft = hold = picked = null; march(); } }
    const s = stage.style; s.width = sheet.width * zoom + "px"; s.height = sheet.height * zoom + "px"; stage.classList.toggle("big", zoom > 1); ants.setAttribute("viewBox", `0 0 ${sheet.width} ${sheet.height}`);
  }
  function magnify(z, x = sheet.width / 2, y = sheet.height / 2) { settle(); zoom = z; opt.zoom = ZOOM.indexOf(z); fit(); view.scrollLeft = x * z - view.clientWidth / 2; view.scrollTop = y * z - view.clientHeight / 2; options(); }

  // ── 고른 곳을 두른 점선
  const march = p => { const d = p ? "M" + p.map(q => q.join(" ")).join("L") + "Z" : ""; [...ants.children].forEach(e => e.setAttribute("d", d)); };
  const corners = f => [[f.x, f.y], [f.x + f.cv.width, f.y], [f.x + f.cv.width, f.y + f.cv.height], [f.x, f.y + f.cv.height]];
  const ring = f => f.p ? f.p.map(([x, y]) => [x + f.x, y + f.y]) : corners(f);
  function choose(p) {                                               // 점들 안쪽을 골라 둔다. 아직 그림은 안 건드림
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x = clamp(Math.min(...xs), 0, sheet.width), y = clamp(Math.min(...ys), 0, sheet.height), w = clamp(Math.max(...xs), 0, sheet.width) - x, h = clamp(Math.max(...ys), 0, sheet.height) - y; if (w < 2 || h < 2) { picked = null; march(); return; }
    const cv = make("canvas"), c = cv.getContext("2d"), q = p.map(([a, b]) => [a - x, b - y]); cv.width = w; cv.height = h; area(q, c); c.globalCompositeOperation = "source-in"; c.drawImage(sheet, -x, -y); picked = { cv, x, y, p: q, hole: null }; march(ring(picked));
  }
  function lift() { if (picked.hole) return; snap(); g.fillStyle = paper; area(ring(picked)); picked.hole = shot(); }
  const lay = () => { g.putImageData(picked.hole, 0, 0); g.drawImage(picked.cv, picked.x, picked.y); march(ring(picked)); };
  const wipe = () => { if (!picked) return; lift(); g.putImageData(picked.hole, 0, 0); picked = null; march(); };
  const copy = () => { if (picked) { const cv = make("canvas"); cv.width = picked.cv.width; cv.height = picked.cv.height; cv.getContext("2d").drawImage(picked.cv, 0, 0); clip = { cv, p: picked.p }; } };
  const paste = () => { if (!clip) return; settle(); setTool("pick"); snap(); picked = { ...clip, x: Math.round(view.scrollLeft / zoom), y: Math.round(view.scrollTop / zoom), hole: base }; lay(); };

  // ── 글 적기
  function write(x, y, color) {
    const t = make("textarea", "wp-text"), n = TEXT[opt.text]; t.rows = 1; t.spellcheck = false; t.setAttribute("aria-label", "그림에 적을 글"); t.wrap = "off"; stage.append(t); writing = { t, x, y, n, color };
    const grow = () => { g.font = font(n); const L = t.value.split("\n"); t.style.width = (Math.max(...L.map(s => g.measureText(s).width), n * 3) + n) * zoom + "px"; t.style.height = L.length * n * 1.25 * zoom + "px"; };
    Object.assign(t.style, { left: x * zoom + "px", top: y * zoom + "px", font: font(n * zoom), lineHeight: 1.25, color }); t.oninput = grow; grow(); t.focus({ preventScroll: true });
  }
  const font = n => `${n}px Gulim, "Malgun Gothic", "IBM Plex Sans KR", sans-serif`;
  function wrote() {
    const w = writing; if (!w) return; writing = null; w.t.remove(); if (!w.t.value.trim()) return;
    snap(); g.font = font(w.n); g.fillStyle = w.color; g.textBaseline = "middle"; w.t.value.split("\n").forEach((s, i) => g.fillText(s, w.x, w.y + (i + .5) * w.n * 1.25));
  }
  // 하던 일을 마무리: 다른 도구나 메뉴를 고를 때
  function settle() { clearInterval(spraying); hold = null; wrote(); if (draft?.kind === "poly") shape(draft, true); draft = null; picked = null; march(); }

  // ── 도형
  const thick = () => tip("dot", WIDTHS[opt.line]);
  function shape(d, shut) {                                          // 고른 채우기: 0 테두리만, 1 테두리와 안쪽, 2 안쪽만
    g.putImageData(d.base, 0, 0); const p = d.kind === "poly" || !d.b ? d.p : outline(d.kind, d.a, d.b), closed = d.kind !== "poly" || shut;
    if (closed && opt.shape && p.length > 2) { g.fillStyle = opt.shape === 1 ? d.off : d.on; area(p); }
    if (!closed || opt.shape < 2 || p.length < 3) { g.fillStyle = d.on; path(p, thick(), closed); }
  }
  function bend(d) { g.putImageData(d.base, 0, 0); g.fillStyle = d.on; path(d.c ? curveOf(d.p, d.c, d.d || d.c) : d.p, thick()); }

  // ── 누르고 끌기. 두 손가락이면 종이를 민다
  const at = e => { const r = sheet.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * sheet.width), Math.floor((e.clientY - r.top) / r.height * sheet.height)]; };
  const tellAt = ([x, y]) => { where.textContent = x >= 0 && y >= 0 && x < sheet.width && y < sheet.height ? x + "," + y : ""; };
  const square = (a, b, e) => { if (!e.shiftKey) return b; const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); return [a[0] + (b[0] < a[0] ? -n : n), a[1] + (b[1] < a[1] ? -n : n)]; };   // Shift = 정사각형과 원
  on(stage, "contextmenu", e => e.preventDefault());
  on(stage, "pointerdown", e => {
    if (e.target === writing?.t) return; e.preventDefault(); if (e.button === 1) return; const p = at(e); fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { clearInterval(spraying); if (hold?.drew) { g.putImageData(base, 0, 0); undo.pop(); draft = null; } hold = null; if (!picked) march(); pan = true; return; }
    if (fingers.size > 2 || pan) return; stage.setPointerCapture(e.pointerId); if (writing) { wrote(); return; } stage.focus({ preventScroll: true });
    const swap = e.button === 2, on = swap ? paper : ink, off = swap ? ink : paper; hold = { id: e.pointerId, a: p, last: p, on, off, swap, e };
    const begin = () => { snap(); hold.drew = true; };
    if (tool === "free" || tool === "pick") {
      if (picked && inside(p)) { lift(); hold.from = [picked.x, picked.y]; hold.drew = false; } else { picked = null; march(); hold.p = [p]; }
    } else if (tool === "erase") { begin(); hold.on = swap ? ink : paper; hold.tip = tip("box", ERASE[opt.erase]); dab(p); }
    else if (tool === "pencil") { begin(); hold.tip = tip("dot", 1); dab(p); }
    else if (tool === "brush") { begin(); hold.tip = tip(...BRUSH[opt.brush]); dab(p); }
    else if (tool === "spray") { begin(); spray(); spraying = setInterval(spray, 25); }
    else if (tool === "fill") { if (p[0] >= 0 && p[1] >= 0 && p[0] < sheet.width && p[1] < sheet.height) { begin(); flood(...p, on); } hold = null; }
    else if (tool === "drop") { suck(p, swap); }
    else if (tool === "zoom") { hold = null; magnify(zoom > 1 ? 1 : ZOOM[opt.zoom] > 1 ? ZOOM[opt.zoom] : 4, ...p); }
    else if (tool === "text") { hold = null; write(...p, on); }
    else if (tool === "curve") {
      if (!draft) { begin(); draft = { kind: "curve", base, on, p: [p, p], n: 0 }; } else { draft.n++; draft[draft.n === 1 ? "c" : "d"] = p; } bend(draft);
    } else if (tool === "poly") {
      if (!draft) { begin(); draft = { kind: "poly", base, on, off, p: [p, p] }; }
      else { const s = draft.p[0]; if (draft.p.length > 2 && Math.hypot(p[0] - s[0], p[1] - s[1]) * zoom < (e.pointerType === "touch" ? 20 : 9)) { shape(draft, true); draft = hold = null; return; } draft.p.push(p); } shape(draft);
    } else { begin(); draft = { kind: tool, base, on, off, a: p, b: tool === "line" ? null : p, p: [p, p] }; tool === "line" ? bend(draft) : shape(draft); }
  });
  on(stage, "pointermove", e => {
    if (pan && fingers.has(e.pointerId)) { const f = fingers.get(e.pointerId); view.scrollLeft -= (e.clientX - f[0]) / fingers.size; view.scrollTop -= (e.clientY - f[1]) / fingers.size; fingers.set(e.pointerId, [e.clientX, e.clientY]); return; }
    let p = at(e); tellAt(p); if (!hold || hold.id !== e.pointerId) return; hold.e = e;
    if (hold.tip) { for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) dab(at(x)); return; }
    if (tool === "spray") { hold.last = p; return; } if (tool === "drop") { suck(p, hold.swap); return; }
    if (hold.from) { picked.x = hold.from[0] + p[0] - hold.a[0]; picked.y = hold.from[1] + p[1] - hold.a[1]; lay(); return; }
    if (tool === "free") { hold.p.push(p); march(hold.p); return; }
    if (tool === "pick") { hold.last = p; march(outline("rect", hold.a, p)); size(hold.a, p); return; }
    if (!draft) return;
    if (tool === "curve") { if (draft.n) draft[draft.n === 1 ? "c" : "d"] = p; else draft.p[1] = p; bend(draft); }
    else if (tool === "poly") { draft.p[draft.p.length - 1] = p; shape(draft); }
    else if (tool === "line") { if (e.shiftKey) { const a = Math.round(Math.atan2(p[1] - draft.a[1], p[0] - draft.a[0]) / (Math.PI / 4)) * Math.PI / 4, n = Math.hypot(p[0] - draft.a[0], p[1] - draft.a[1]); p = [Math.round(draft.a[0] + Math.cos(a) * n), Math.round(draft.a[1] + Math.sin(a) * n)]; } draft.p[1] = p; bend(draft); size(draft.a, p); }
    else { draft.b = square(draft.a, p, e); shape(draft); size(draft.a, draft.b); }
  });
  const up = e => {
    fingers.delete(e.pointerId); if (pan) { if (!fingers.size) pan = null; return; } if (!hold || hold.id !== e.pointerId) return; clearInterval(spraying); const h = hold; hold = null; dim.textContent = "";
    if (tool === "free" && h.p) choose(h.p); else if (tool === "pick" && h.p) choose(outline("rect", h.a, h.last)); else if (draft && !["curve", "poly"].includes(draft.kind)) draft = null; else if (draft?.kind === "curve" && draft.n === 2) draft = null;
  };
  on(stage, "pointerup", up); on(stage, "pointercancel", up); on(stage, "pointerleave", () => { if (!hold) where.textContent = ""; });
  const size = (a, b) => { dim.textContent = Math.abs(b[0] - a[0]) + "x" + Math.abs(b[1] - a[1]); };
  const dab = p => { g.fillStyle = hold.on; line(hold.last, p, hold.tip); hold.last = p; };
  const inside = ([x, y]) => x >= picked.x && y >= picked.y && x < picked.x + picked.cv.width && y < picked.y + picked.cv.height;
  function spray() { if (!hold) return; const r = SPRAY[opt.spray]; g.fillStyle = hold.on; for (let i = 0; i < r * 1.2; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * r; g.fillRect(Math.round(hold.last[0] + Math.cos(a) * d), Math.round(hold.last[1] + Math.sin(a) * d), 1, 1); } }
  function suck([x, y], swap) { if (x < 0 || y < 0 || x >= sheet.width || y >= sheet.height) return; if (swap) paper = hex(x, y); else ink = hex(x, y); inks(); }

  // ── 도구 상자와 그 아래 고르는 칸
  for (const [id, [name, , icon]] of Object.entries(TOOLS)) { const b = make("button"); b.type = "button"; b.dataset.t = id; b.title = name; b.setAttribute("aria-label", name); b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${icon}</svg>`; b.onclick = () => setTool(id); box.append(b); }
  function setTool(id) { settle(); tool = id; [...box.children].forEach(b => b.setAttribute("aria-pressed", b.dataset.t === id)); say.textContent = TOOLS[id][1]; stage.dataset.t = id; options(); }
  function options() {
    const rows = (key, list, draw, cls) => { opts.className = "wp-opts " + cls; opts.replaceChildren(...list.map((v, i) => { const b = make("button"); b.type = "button"; b.setAttribute("aria-pressed", opt[key] === i); const [name, inner] = draw(v, i); b.setAttribute("aria-label", name); b.innerHTML = inner; b.onclick = () => { opt[key] = i; if (key === "zoom") magnify(v); else options(); }; return b; })); };
    if (tool === "erase") rows("erase", ERASE, v => [`지우개 ${v}`, `<i style="width:${v / 2.6 + 2}px;height:${v / 2.6 + 2}px"></i>`], "wp-list");
    else if (tool === "brush") rows("brush", BRUSH, ([k, n]) => [{ dot: "둥근", box: "네모", "/": "빗금", "\\": "반대 빗금" }[k] + " 붓 " + n, `<svg viewBox="-8 -8 16 16">${k === "dot" ? `<circle r="${n / 2.2}"/>` : k === "box" ? `<path d="M${-n / 2.2} ${-n / 2.2}h${n / 1.1}v${n / 1.1}h${-n / 1.1}z"/>` : `<path d="M${-n / 2.2} ${k === "/" ? n / 2.2 : -n / 2.2}L${n / 2.2} ${k === "/" ? -n / 2.2 : n / 2.2}" stroke="currentColor" stroke-width="1.600"/>`}</svg>`], "three");
    else if (tool === "spray") rows("spray", SPRAY, v => [`뿌리는 크기 ${v}`, `<svg viewBox="-13 -13 26 26">${Array.from({ length: v * 2 }, (_, i) => { const a = i * 2.4, d = Math.sqrt(i / v / 2) * v / 2.2; return `<path d="M${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}h1.500v1.500h-1.500z"/>`; }).join("")}</svg>`], "wp-list");
    else if (tool === "text") rows("text", TEXT, v => [`글자 크기 ${v}`, `<b style="font-size:${10 + v / 4}px">가</b>`], "wp-list");
    else if (tool === "zoom") rows("zoom", ZOOM, v => [`${v}배`, `<span>${v}x</span>`], "wp-list");
    else if (["line", "curve"].includes(tool)) rows("line", WIDTHS, v => [`선 굵기 ${v}`, `<u style="height:${Math.min(v, 9)}px"></u>`], "wp-list");
    else if (["rect", "poly", "oval", "round"].includes(tool)) rows("shape", ["테두리만", "테두리와 안쪽", "안쪽만"], (v, i) => [v, `<em class="s${i}"></em>`], "wp-list");
    else { opts.className = "wp-opts"; opts.replaceChildren(); }
  }

  // ── 색 상자: 왼쪽 단추 = 앞색, 오른쪽 단추 = 바탕색. 겹친 네모를 누르면 두 색이 바뀐다
  const swapBtn = make("button"); swapBtn.type = "button"; swapBtn.setAttribute("aria-label", "앞색과 바탕색 바꾸기"); swapBtn.title = "앞색과 바탕색 바꾸기"; swapBtn.append(make("i"), make("i")); now.append(swapBtn); swapBtn.onclick = () => { [ink, paper] = [paper, ink]; inks(); };
  const inks = () => { swapBtn.children[0].style.background = paper; swapBtn.children[1].style.background = ink; if (writing) writing.t.style.color = writing.color = ink; };
  for (const c of COLORS) { const b = make("button"); b.type = "button"; b.style.background = c; b.setAttribute("aria-label", "색 " + c); b.onclick = () => { ink = c; inks(); }; b.oncontextmenu = e => { e.preventDefault(); paper = c; inks(); }; b.onpointerdown = e => { if (writing) e.preventDefault(); }; grid.append(b); }
  const mixer = make("input", "wp-mixer"); mixer.type = "color"; mixer.tabIndex = -1; mixer.setAttribute("aria-label", "색 편집"); mixer.oninput = () => { ink = mixer.value; inks(); }; low.append(mixer);

  // ── 메뉴
  const whole = fn => { settle(); snap(); const c = make("canvas"); c.width = sheet.width; c.height = sheet.height; c.getContext("2d").drawImage(sheet, 0, 0); fn(c); };
  const mirror = (sx, sy) => whole(c => { g.save(); g.setTransform(sx, 0, 0, sy, sx < 0 ? sheet.width : 0, sy < 0 ? sheet.height : 0); g.drawImage(c, 0, 0); g.restore(); });
  const blank = () => whole(() => { g.fillStyle = "#fff"; g.fillRect(0, 0, sheet.width, sheet.height); });
  const save = () => { settle(); sheet.toBlob(b => { const a = make("a"); a.href = URL.createObjectURL(b); a.download = "제목 없음.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); };
  const all = () => { setTool("pick"); choose([[0, 0], [sheet.width, 0], [sheet.width, sheet.height], [0, sheet.height]]); };
  function post() {                                                  // 공책에 올리기: 닉네임과 비밀번호를 적으면 친구들도 볼 수 있다
    settle(); drop(null); if (root.querySelector(".wp-about")) return; const { rpc, field, passField, onSend, sayLine, oneLine } = window.openBoard.tools, d = make("div", "wp-about wp-post"), f = make("form"), say = sayLine(), no = make("button", "", "취소"), ok = make("button", "", "올리기");
    const px = new Uint32Array(shot().data.buffer), empty = px.every(v => v === px[0]), [ln, name] = field("input", "닉네임", { maxLength: 10 }), [lp, pw] = passField(true); no.type = "button"; no.dataset.esc = ""; no.onclick = () => { d.remove(); stage.focus({ preventScroll: true }); };
    d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "공책에 올리기"); const row = make("div", "wp-yes"); row.append(ok, no); f.append(make("p", "", empty ? "그림을 먼저 그려 주세요." : "친구들 그림 공책에 올립니다.\n누구나 볼 수 있습니다."), ...(empty ? [] : [ln, lp, make("small", "", "비밀번호는 나중에 삭제할 때 필요합니다.")]), say, row); ok.hidden = empty; if (empty) no.textContent = "확인"; d.append(make("div", "", "공책에 올리기"), f); root.append(d); (empty ? no : name).focus();
    onSend(f, say, empty ? [] : [[name, "닉네임을 적어 주세요."], [pw, "비밀번호를 적어 주세요."]], async () => { if (empty) return; let data = sheet.toDataURL("image/png"); if (data.length > window.boardPics.MOST) data = sheet.toDataURL("image/jpeg", .85); await rpc("add_doodle", { p_nickname: oneLine(name.value), p_data: data, p_password: pw.value }, 60000); sheet.width = sheet.height = 1; undo = []; redo = []; d.remove(); posted?.(); });   // 올린 다음에는 새 종이 (2027-01-02 사용자 "그림 올린 다음 그림 그리기 버튼을 누르면 기존의 그림이 남아있어"). 안 올리고 닫은 그림은 그대로 남는다
  }
  function about() {
    const d = make("div", "wp-about"), b = make("button", "", "확인"), h = make("div", "", "그림판 정보"), was = document.activeElement; b.type = "button"; b.dataset.esc = ""; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-label", "그림판 정보"); d.append(h, make("p", "", "[파일 - 저장]을 누르면 이 기기에 저장됩니다.\n[공책에 올리기]를 누르면 친구들도 볼 수 있습니다."), b); b.onclick = () => { d.remove(); was?.focus?.({ preventScroll: true }); }; root.append(d); b.focus();
  }
  const MENUS = { "파일": [["새로 만들기", "", blank], ["저장", "Ctrl+S", save], ["공책에 올리기", "", post], null, ["끝내기", "", () => closeBtn.click()]],
    "편집": [["실행 취소", "Ctrl+Z", back, () => undo.length], ["다시 실행", "Ctrl+Y", again, () => redo.length], null, ["잘라내기", "Ctrl+X", () => { copy(); wipe(); }, () => picked], ["복사", "Ctrl+C", copy, () => picked], ["붙여넣기", "Ctrl+V", paste, () => clip], ["선택한 곳 지우기", "Del", wipe, () => picked], ["모두 선택", "Ctrl+A", all]],
    "보기": ZOOM.map(z => [z === 1 ? "보통 크기" : z + "배", "", () => magnify(z)]),
    "이미지": [["좌우로 뒤집기", "", () => mirror(-1, 1)], ["위아래로 뒤집기", "", () => mirror(1, -1)], ["색 반전", "", () => whole(() => { const d = shot(); for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] = 255 - d.data[i]; g.putImageData(d, 0, 0); })], ["이미지 지우기", "", blank]],
    "색": [["색 편집...", "", () => { mixer.value = ink; mixer.click(); }]], "도움말": [["그림판 정보", "", about]] };
  function drop(name) {                                              // 펼치기 (null = 접기)
    menuOpen?.remove(); menuOpen = null; [...bar.children].forEach(b => b.setAttribute("aria-expanded", b.dataset.m === name)); if (!name) return;
    const top = [...bar.children].find(b => b.dataset.m === name), ul = make("div", "wp-drop"); ul.setAttribute("role", "menu");
    for (const it of MENUS[name]) { if (!it) { ul.append(make("hr")); continue; } const b = make("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.append(make("span", "", it[0]), make("span", "", it[1])); b.disabled = !!it[3] && !it[3](); b.onclick = () => { drop(null); it[2](); }; ul.append(b); }
    ul.style.top = bar.offsetTop + bar.offsetHeight + "px"; root.append(ul); ul.style.left = Math.max(0, Math.min(top.offsetLeft, root.clientWidth - ul.offsetWidth - 3)) + "px"; menuOpen = ul;
  }
  for (const name of Object.keys(MENUS)) { const b = make("button", "", name); b.type = "button"; b.dataset.m = name; b.setAttribute("aria-haspopup", "menu"); b.setAttribute("aria-expanded", false); b.onclick = () => drop(b.getAttribute("aria-expanded") === "true" ? null : name); b.onpointerenter = e => { if (menuOpen && e.pointerType === "mouse") drop(name); }; bar.append(b); }
  const send = make("button", "wp-send", "공책에 올리기"); send.type = "button"; send.onclick = post; bar.append(send);
  on(pal, "pointerdown", e => { if (menuOpen && !e.target.closest(".wp-drop,.wp-menu")) { drop(null); if (e.target.closest(".wp-stage")) { e.stopPropagation(); e.preventDefault(); } } }, true);

  // ── 글쇠. 한글 입력 상태에서도 되게 글쇠 자리(code)로 본다
  on(window, "keydown", e => {
    const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === "Escape") { const a = root.querySelector(".wp-about [data-esc]"); if (a) { done(); a.click(); } else if (menuOpen) { done(); drop(null); } else if (writing || draft || picked) { done(); settle(); stage.focus({ preventScroll: true }); } return; }
    if (e.target === writing?.t || root.querySelector(".wp-post")) return; if (e.key === "Delete" && picked) { done(); wipe(); return; } if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const f = { KeyZ: e.shiftKey ? again : back, KeyY: again, KeyS: save, KeyX: () => { copy(); wipe(); }, KeyC: copy, KeyV: paste, KeyA: all }[e.code]; if (f) { done(); drop(null); f(); }
  }, true);
  on(window, "resize", fit);

  shutDown = () => { settle(); live.abort(); caps.forEach(b => b.remove()); pal.classList.remove("wp-full"); shutDown = null; };
  inks(); fit(); setTool(tool);
}
return Object.assign(open, { close: () => shutDown?.() });
})();
