// 글에 넣는 사진과 그림 (2027-01-02 사용자 "휴대폰에 있는 사진도 업로드 … 수학이다보니 그림을 그려야만 하는 경우도 있을텐데 그림 그릴 수 있는 도구")
// boardPics.fromFile(파일) = 사진을 올리기 좋은 크기로, boardPics.draw() = 그림 도구를 열고 다 그리면 그림을 돌려준다, layer = 창 위에 한 겹 더 띄우기
// 사진은 이 기기에서 다시 그려 보내므로 찍은 곳(GPS) 같은 정보는 서버에 가지 않는다
window.boardPics = (() => {
"use strict";
const MOST = 880000, SAFE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;   // MOST = supabase/boards.sql이 받는 크기(900000)보다 조금 작게
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (cls, text, fn) => { const b = make("button", cls, text); b.type = "button"; b.onclick = fn; return b; };

// ───── 창 위에 한 겹: 확대한 그림, 그림 도구, 관리자 비밀번호 ─────
function layer(cls, name, closed) {
  const box = document.getElementById("palBox"), pal = document.getElementById("pal"), el = make("div", "layer " + cls), was = document.activeElement, live = new AbortController();
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", name); el.tabIndex = -1;
  const view = document.getElementById("view"), room = !box.classList.contains("show"); if (room) { box.classList.add("show", "bare"); view.inert = true; el.addEventListener("keydown", e => e.stopPropagation()); }   // room = 창 없이 교실에서 바로(공룡). 글자를 적는 동안 화살표로 교실이 돌아가지 않게
  const close = () => { if (live.signal.aborted) return; live.abort(); el.remove(); pal.inert = false; if (room) { box.classList.remove("bare"); if (location.hash === "#room") { box.classList.remove("show"); view.inert = false; } } if (was?.isConnected) was.focus({ preventScroll: true }); closed?.(); };
  addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, { capture: true, signal: live.signal });
  addEventListener("hashchange", close, { signal: live.signal }); box.append(el); pal.inert = true; el.focus({ preventScroll: true }); return { el, close };
}
// 누르면 크게 보기. foot = 아래에 붙일 것
function zoom(src, name, ...foot) {
  const { el, close } = layer("zoom", name), img = make("img"), x = button("zoom-x", "×", close); x.setAttribute("aria-label", "닫기"); img.src = src; img.alt = name; el.append(x, img, ...foot);
  el.onclick = e => { if (e.target === el || e.target === img) close(); }; return close;
}

// ───── 사진 ─────
async function picture(from) {                                        // from = 파일이나 이미 넣은 사진(data:)
  const url = typeof from === "string" ? from : URL.createObjectURL(from), img = new Image(); img.src = url;
  try { await img.decode(); } catch { throw new Error("열 수 없는 사진입니다. JPG나 PNG 사진을 골라 주세요."); } finally { if (url !== from) setTimeout(() => URL.revokeObjectURL(url), 1000); } return img;
}
const fromFile = async file => { const img = await picture(file), w = img.naturalWidth, h = img.naturalHeight; return pack(w, h, Math.min(1, 1600 / Math.max(w, h)), [.88, .8, .7], (g, W, H) => g.drawImage(img, 0, 0, W, H)); };   // 긴 쪽 1600px
function pack(w, h, from, quality, paint) {                            // 서버가 받는 크기가 될 때까지 조금씩 줄인다
  for (let k = from; k > .01; k *= .8) {
    const cv = make("canvas"), g = cv.getContext("2d"); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); paint(g, cv.width, cv.height);
    for (const q of quality) { const data = cv.toDataURL("image/jpeg", q); if (data.length <= MOST && SAFE.test(data)) return { data, w: cv.width, h: cv.height }; }
  }
  throw new Error("사진이 너무 큽니다.");
}

// ───── 정사각형에 맞추기 (2027-01-02 사용자 "이달의 학생 사진은 정사각형 크기로 … 가로사진이면 증명사진 크기 안에 맞춰서 … 세로 사진도 확대해서 위치"): 끌어서 옮기고, 막대·휠·두 손가락으로 키운다 ─────
// 돌려주는 값 { data, w, h, src }, 취소하면 null. src = 자르기 전 사진(다시 맞출 때 처음 사진부터). 모든 길이는 틀 한 변을 1로 센다
async function crop(from) {
  const img = await picture(from), iw = img.naturalWidth, ih = img.naturalHeight;
  return new Promise(finish => {
    let out = null; const { el, close } = layer("sk crop", "사진 자리 맞추기", () => finish(out)), FULL = 1 / Math.min(iw, ih), ALL = 1 / Math.max(iw, ih), MAX = FULL * 5;   // FULL = 틀이 꽉 차는 배율, ALL = 사진이 다 들어가는 배율
    const card = make("div", "sk-card"), head = make("div", "sk-head"), cv = make("canvas"), g = cv.getContext("2d"), row = make("div", "crop-row"), size = make("input"), l = make("label"), hold = new Map(); let k = FULL, x = 0, y = 0;
    const paint = (g, n) => g.drawImage(img, (.5 + x - iw * k / 2) * n, (.5 + y - ih * k / 2) * n, iw * k * n, ih * k * n);
    const show = () => { const n = cv.width; g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, n, n); paint(g, n); size.value = Math.log(k / ALL) / Math.log(MAX / ALL) * 100; };
    function to(nk, nx = x, ny = y) { k = Math.max(ALL, Math.min(MAX, nk)); const a = Math.max(0, (iw * k - 1) / 2), b = Math.max(0, (ih * k - 1) / 2); x = Math.max(-a, Math.min(a, nx)); y = Math.max(-b, Math.min(b, ny)); show(); }   // 사진이 틀보다 큰 쪽은 빈틈이 안 생길 만큼만 움직인다
    const zoomAt = (r, px, py) => { const nk = Math.max(ALL, Math.min(MAX, k * r)); r = nk / k; to(nk, px - (px - x) * r, py - (py - y) * r); };                     // (px, py)를 그 자리에 두고 키우기
    const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5]; };
    cv.onpointerdown = e => { if (e.button) return; cv.setPointerCapture(e.pointerId); hold.set(e.pointerId, spot(e)); };
    cv.onpointermove = e => {
      const was = hold.get(e.pointerId); if (!was) return; const now = spot(e), other = [...hold].find(([id]) => id !== e.pointerId)?.[1]; hold.set(e.pointerId, now);
      if (!other) { to(k, x + now[0] - was[0], y + now[1] - was[1]); return; }
      const d = p => Math.hypot(p[0] - other[0], p[1] - other[1]), mid = i => (now[i] + other[i]) / 2; to(k, x + (now[0] - was[0]) / 2, y + (now[1] - was[1]) / 2); if (d(was) > .02) zoomAt(d(now) / d(was), mid(0), mid(1));
    };
    cv.onpointerup = cv.onpointercancel = e => hold.delete(e.pointerId); cv.addEventListener("wheel", e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0015)), ...spot(e)); }, { passive: false });
    cv.tabIndex = 0; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "사진 자리. 끌거나 화살표 키로 옮기기"); cv.onkeydown = e => { const m = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key]; if (m) { e.preventDefault(); to(k, x + m[0], y + m[1]); } };
    size.type = "range"; size.min = 0; size.max = 100; size.step = "any"; size.oninput = () => zoomAt(ALL * (MAX / ALL) ** (size.value / 100) / k, 0, 0); l.append(make("span", "", "크기"), size);
    const done = button("bd-main", "완료", () => { const n = Math.min(1600, Math.max(400, Math.round(1 / k))); try { out = { ...pack(n, n, 1, [.92, .88, .8, .7], paint), src: from }; } catch {} close(); });   // 잘라 낸 자리의 원래 화소 그대로(1600px까지)
    head.append(make("b", "", "사진 자리 맞추기"), button("bd-line", "취소", close), done); row.append(l, button("bd-line", "꽉 차게", () => to(FULL, 0, 0)), button("bd-line", "사진 전체", () => to(ALL, 0, 0))); card.append(head, cv, make("p", "crop-how", "사진을 끌어서 옮기고, 막대로 크기를 맞추세요."), row); el.append(card);
    cv.width = cv.height = Math.round(cv.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 3)) || 600; to(FULL); cv.focus({ preventScroll: true });
  });
}

// ───── 그림 도구: 수학 문제에 쓸 만큼만 ─────
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TOOLS = { pen: ["펜", I('<path d="M4 20l1.200-4.500L16.500 4.200l3.300 3.300L8.500 18.800z"/>')], line: ["직선", I('<path d="M4 20L20 4"/>')], dash: ["점선", I('<path d="M4 20L20 4" stroke-dasharray="4 3.500"/>')], rect: ["네모", I('<path d="M4 6h16v12H4z"/>')], oval: ["동그라미", I('<circle cx="12" cy="12" r="8"/>')],
  axis: ["좌표축", I('<path d="M3 15h18M9 21V3M18.500 12.500L21 15l-2.500 2.500M6.500 5.500L9 3l2.500 2.500"/>')], text: ["글자", I('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>')], erase: ["지우개", I('<path d="M9 19l-5-5L14 4l6 6-9 9zM9 9l6 6"/>')] };
const COLORS = [["검정", "#1b1c22"], ["빨강", "#d8303c"], ["파랑", "#2456d6"], ["초록", "#16834a"]], WIDTHS = [["가늘게", 5], ["보통", 9], ["굵게", 16]];
function paintOp(g, o) {                                              // 그린 것 하나
  g.save(); g.strokeStyle = g.fillStyle = o.c; g.lineWidth = o.w; g.lineCap = g.lineJoin = "round"; g.beginPath();
  const [ax, ay] = o.p[0], [bx, by] = o.p.at(-1);
  if (o.t === "pen" || o.t === "erase") {
    if (o.t === "erase") { g.globalCompositeOperation = "destination-out"; g.lineWidth = o.w * 5; }
    g.moveTo(ax, ay); for (let i = 1; i < o.p.length - 1; i++) { const [x, y] = o.p[i], [nx, ny] = o.p[i + 1]; g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); } g.lineTo(bx, by + (o.p.length < 2 ? .1 : 0)); g.stroke();
  } else if (o.t === "line" || o.t === "dash") { if (o.t === "dash") g.setLineDash([o.w * 2.5, o.w * 2.5]); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  else if (o.t === "rect") g.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
  else if (o.t === "oval") { g.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, 7); g.stroke(); }
  else if (o.t === "axis") {
    const l = Math.min(ax, bx), r = Math.max(ax, bx), t = Math.min(ay, by), b = Math.max(ay, by), x = (l + r) / 2, y = (t + b) / 2, k = 12 + o.w * 1.4;
    g.moveTo(l, y); g.lineTo(r, y); g.moveTo(x, b); g.lineTo(x, t); g.moveTo(r - k, y - k * .7); g.lineTo(r, y); g.lineTo(r - k, y + k * .7); g.moveTo(x - k * .7, t + k); g.lineTo(x, t); g.lineTo(x + k * .7, t + k); g.stroke();
    g.font = `italic ${30 + o.w * 2}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; const s = 24 + o.w * 1.6; g.fillText("x", r - 8, y + s); g.fillText("y", x - s, t + 14); g.fillText("O", x - s, y + s);
  } else if (o.t === "text") { g.font = `500 ${30 + o.w * 3}px "IBM Plex Sans KR", "Noto Sans KR", sans-serif`; g.textBaseline = "middle"; g.fillText(o.s, ax, ay); }
  g.restore();
}
function draw() {
  return new Promise(finish => {
    let out = null; const { el, close } = layer("sk", "그림 그리기", () => finish(out));
    const W = 1200, H = innerWidth / innerHeight < .8 ? 1260 : 820, cv = make("canvas"), g = cv.getContext("2d"), done = make("canvas"), d = done.getContext("2d"); cv.width = done.width = W; cv.height = done.height = H;
    let tool = "pen", color = COLORS[0][1], width = WIDTHS[0][1], grid = false, ops = [], undone = [], now = null, id = null, typing = null;
    const card = make("div", "sk-card"), head = make("div", "sk-head"), bar = make("div", "sk-bar"), low = make("div", "sk-bar"), view = make("div", "sk-view"), say = make("p", "sk-say"); say.setAttribute("role", "status");
    const live = op => op.t !== "clear", rebuild = () => { d.clearRect(0, 0, W, H); ops.slice(ops.findLastIndex(o => !live(o)) + 1).forEach(o => paintOp(d, o)); show(); };
    const back = c => { c.globalCompositeOperation = "source-over"; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); if (!grid) return; c.strokeStyle = "#cfd9ea"; c.lineWidth = 2; c.beginPath(); for (let x = W / 2 % 50; x < W; x += 50) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = H / 2 % 50; y < H; y += 50) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); };
    const top = make("canvas"), q = top.getContext("2d"); top.width = W; top.height = H;
    function show() { back(g); if (now?.t === "erase") { q.clearRect(0, 0, W, H); q.drawImage(done, 0, 0); paintOp(q, now); g.drawImage(top, 0, 0); } else { g.drawImage(done, 0, 0); if (now) paintOp(g, now); } undo.disabled = !ops.length; redo.disabled = !undone.length; }
    const add = op => { ops.push(op); undone = []; if (op.t === "clear") rebuild(); else { paintOp(d, op); show(); } say.textContent = ""; };
    const undo = button("", "되돌리기", () => { write(); if (ops.length) { undone.push(ops.pop()); rebuild(); } }), redo = button("", "다시", () => { write(); if (undone.length) { ops.push(undone.pop()); rebuild(); } });
    // 글자: 누른 곳에 바로 적는다
    function write() { if (!typing) return; const { i, p } = typing; typing = null; const s = i.value.trim(); i.remove(); if (s) add({ t: "text", c: color, w: width, p: [p], s }); }
    function type(p) {
      const i = make("input", "sk-text"), k = cv.getBoundingClientRect().width / W; i.maxLength = 40; i.setAttribute("aria-label", "그림에 적을 글자"); typing = { i, p }; view.append(i);
      Object.assign(i.style, { left: p[0] / W * 100 + "%", top: p[1] / H * 100 + "%", width: `min(${Math.max(120, 240 * k)}px, ${100 - p[0] / W * 100}%)`, color, fontSize: Math.max(16, (30 + width * 3) * k) + "px" }); i.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); write(); } }; i.onblur = () => write(); setTimeout(() => i.focus({ preventScroll: true }));
    }
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.onpointerdown = e => { if (id !== null || e.button > 0) return; e.preventDefault(); if (typing) { write(); return; } const p = at(e); if (tool === "text") { type(p); return; } id = e.pointerId; cv.setPointerCapture(id); now = { t: tool, c: color, w: width, p: tool === "pen" || tool === "erase" ? [p] : [p, p] }; show(); };
    cv.onpointermove = e => { if (e.pointerId !== id || !now) return; if (now.t === "pen" || now.t === "erase") for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) now.p.push(at(x)); else now.p[1] = at(e); show(); };
    cv.onpointerup = e => {
      if (e.pointerId !== id) return; id = null; const o = now; now = null; if (!o) return;
      if (o.t !== "pen" && o.t !== "erase") { const [[ax, ay], [bx, by]] = o.p, tap = Math.hypot(bx - ax, by - ay) < 14; if (tap && o.t !== "axis") { show(); return; } if (o.t === "axis" && Math.min(Math.abs(bx - ax), Math.abs(by - ay)) < 60) o.p = [[ax - 300, ay - 300], [ax + 300, ay + 300]]; }   // 좌표축은 누르기만 해도 알맞은 크기로
      add(o);
    };
    cv.onpointercancel = e => { if (e.pointerId === id) { id = null; now = null; show(); } };
    const group = (list, name, get, set) => { const box = make("div", "sk-group"); box.setAttribute("role", "group"); box.setAttribute("aria-label", name); const mark = () => [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", list[i][1] === get())); for (const [label, v, html] of list) { const b = button("", null, () => { write(); set(v); mark(); }); b.innerHTML = html; b.title = label; b.setAttribute("aria-label", label); box.append(b); } mark(); return box; };
    bar.append(group(Object.entries(TOOLS).map(([k, [label, icon]]) => [label, k, icon + `<small>${label}</small>`]), "도구", () => tool, v => { tool = v; }));
    const sheet = button("", "모눈", () => { grid = !grid; sheet.setAttribute("aria-pressed", grid); show(); }); sheet.setAttribute("aria-pressed", false);
    low.append(group(COLORS.map(([label, c]) => [label, c, `<i style="background:${c}"></i>`]), "색", () => color, v => { color = v; }), group(WIDTHS.map(([label, w]) => [label, w, `<u style="height:${w / 2}px"></u>`]), "굵기", () => width, v => { width = v; }), sheet, undo, redo, button("", "모두 지우기", () => { write(); if (ops.length && live(ops.at(-1))) add({ t: "clear" }); }));
    const ok = button("bd-main", "글에 넣기", () => {
      write(); if (!ops.slice(ops.findLastIndex(o => !live(o)) + 1).some(o => o.t !== "erase")) { say.textContent = "그림을 먼저 그려 주세요."; return; }
      show(); let data = cv.toDataURL("image/png"); if (data.length > MOST) data = cv.toDataURL("image/jpeg", .85); out = { data, w: W, h: H }; close();
    });
    head.append(make("b", "", "그림 그리기"), button("bd-line", "취소", close), ok); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "손가락이나 마우스로 그리는 칸"); view.append(cv); view.style.setProperty("--r", W / H); card.append(head, bar, low, say, view); el.append(card); show();
  });
}
return { layer, zoom, fromFile, crop, draw, SAFE, MOST };
})();
