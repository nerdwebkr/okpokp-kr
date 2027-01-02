// 자유게시판·질문게시판 화면: 목록 → 글(댓글) → 쓰기·고치기. friends.js가 openBoard(자리, "free" | "question")로 연다
// 2026-12-29 사용자 "나만의 비밀번호를 치게 해서 수정 삭제 … 댓글도 … 게시판 레이아웃 사진 참고해서 실제 레이아웃처럼"
// 2027-01-02 사용자 "휴대폰 사진도 업로드 … 네이버 블로그처럼 … 그림 그릴 수 있는 도구 … 제목을 더블클릭하면 비밀번호가 뜨고 … 글 관리"로 사진·그림(sketch.js)과 관리자를 더함
// 표와 함수는 supabase/boards.sql. 방문자가 쓴 글은 모두 textContent로만 넣는다 (글 속의 코드가 실행되지 않게)
window.openBoard = (() => {
"use strict";
const DB = window.spongeRank.db, SIZE = 10, { layer, zoom, fromFile, crop, draw, SAFE } = window.boardPics;
const HINT = { free: "하고 싶은 이야기를 적어 주세요", question: "궁금한 문제나 개념을 적어 주세요" };
const SAID = { wrong: "비밀번호가 맞지 않습니다.", locked: "비밀번호를 여러 번 틀려서 10분 동안 잠겼습니다.", nokey: "비밀번호 없이 올라온 글이라 여기서는 바꿀 수 없습니다.", gone: "이미 지워진 글입니다." };
const drafts = {}, seen = new Set(); let myName = "";                // 쓰다가 창을 닫아도 다시 열면 이어 쓰게. 비밀번호는 기억하지 않는다

const make = (tag, cls = "", text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (cls, text, fn) => { const b = make("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ICON = {
  date: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14v12.500H3zM3 8.500h14M6.500 2.500v3M13.500 2.500v3M6.500 11.500h1M9.500 11.500h1M12.500 11.500h1M6.500 14h1M9.500 14h1"/></svg>',
  views: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.500 10Q10 1.800 18.500 10Q10 18.200 1.500 10z"/><circle cx="10" cy="10" r="2.600"/></svg>',
};
const info = (icon, name, text) => { const e = make("span", "bd-" + icon); e.innerHTML = ICON[icon]; e.append(make("span", "bd-sr", name + " "), String(text)); return e; };
const day = t => { const d = new Date(t), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const time = t => { const d = new Date(t); return day(t) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

// ───── 빠르게 (2026-12-29 사용자 "게시판 로딩이 너무 느린데"): 서버가 답 하나에 0.3~1.2초 걸린다. 그래서
// ① 교실에 들어오는 동안 두 게시판 목록을 한 번에 미리 받고 ② 보이는 쪽의 글과 댓글도 미리 받고 ③ 받아 둔 것을 먼저 보여 준 다음 뒤에서 새것으로 바꾼다
// ④ 열쇠를 머리글이 아니라 주소에 넣고 폼 모양으로 보내서, 브라우저가 요청마다 서버에 먼저 허락을 묻는 왕복(CORS preflight)을 없앤다
// ⑤ 2027-01-02 사용자 "로딩이 너무 느려 … 가장 빠르게": 재 보니 보통 0.3초인데 셋 중 하나는 1.1초가 걸린다(데이터베이스를 안 쓰는 요청도). 읽기만 하는 요청은 0.35초 안에 답이 없으면 하나 더 보내서 먼저 온 답을 쓴다
//   keep = 한 번 올라오면 안 바뀌는 사진·그림: 브라우저가 받아 둔 것이 있으면 서버에 묻지 않는다
const WAIT = 350, TRIES = 3;                                          // no-store: 크롬은 같은 주소를 또 부르면 앞 요청이 끝날 때까지 세워 두므로, 저장소를 안 거치게 해야 두 번째가 바로 떠난다
function ask(url, opt, ms, twice) {
  const all = AbortSignal.timeout(ms); if (!twice) return fetch(url, { ...opt, signal: all });
  return new Promise((ok, no) => {
    const sent = []; let left = 0, done = false, timer;
    const go = () => {
      if (done || sent.length >= TRIES) return; clearTimeout(timer); const c = new AbortController(); sent.push(c); left++; if (sent.length < TRIES) timer = setTimeout(go, WAIT);
      fetch(url, { ...opt, ...(sent.length > 1 && { cache: "no-store" }), signal: AbortSignal.any ? AbortSignal.any([all, c.signal]) : all }).then(r => { left--; if (done) return; if (r.status >= 500 && (left || sent.length < TRIES)) { go(); return; } done = true; clearTimeout(timer); sent.forEach(x => { if (x !== c) x.abort(); }); ok(r); },
        e => { left--; if (done) return; if (!all.aborted && sent.length < TRIES) go(); else if (!left) { done = true; clearTimeout(timer); no(e); } });
    }; go();
  });
}
async function call(path, form, ms = 8000, { twice = !form, keep = false } = {}) {
  const url = DB.url + "/rest/v1/" + path + (path.includes("?") ? "&" : "?") + "apikey=" + DB.key, get = cache => ask(url, form ? { method: "POST", body: new URLSearchParams(form) } : { cache }, ms, twice);
  const read = async r => { const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch {} if (!r.ok) throw Object.assign(new Error("게시판 " + r.status), { status: r.status, info: data || {} }); return data; };
  const data = await read(await get(keep ? "force-cache" : "no-store")); return keep && !data?.length ? read(await get("reload")) : data;
}
const rpc = (name, form, ms, opt) => call("rpc/" + name, form, ms, opt);
const COLS = "select=id,board,title,nickname,created_at,views,replies,notice,answer", MOST = 400, KEEP = "okpokp_board_v1";
let shelf = null, asking = null, wrote = 0;                                     // shelf = 받아 둔 목록 { rows, at, more }, more = MOST개보다 많아서 다 못 받음
const full = new Map(), going = new Map();                           // full = 받아 둔 글 내용과 댓글
try { shelf = JSON.parse(sessionStorage.getItem(KEEP)); if (shelf) shelf.at = 0; } catch {}
function stock(rows, more = shelf?.more) { shelf = { rows, more, at: Date.now() }; try { sessionStorage.setItem(KEEP, JSON.stringify({ rows: rows.slice(0, 60), more: more || rows.length > 60 })); } catch {} }
const refresh = () => asking ||= (async () => { for (;;) { const w = wrote, d = await call(`posts?${COLS}&order=id.desc&limit=${MOST}`); if (w === wrote) { stock(d, d.length === MOST); return; } } })().finally(() => { asking = null; });   // wrote = 내가 쓰거나 지운 횟수. 받는 사이에 바뀌었으면 옛 목록이니 다시 받는다
const ofBoard = kind => shelf.rows.filter(p => p.board === kind);
// 관리자가 보는 목록(숨긴 글까지)은 따로, 이 탭의 기억에만 둔다. bossed = { free: […], question: […] }
const bossed = {}, bossing = {};
const change = (id, f) => { const on = L => L.map(p => p.id === id ? { ...p, ...f(p) } : p); if (shelf) stock(on(shelf.rows).filter(p => !p.hidden)); for (const k in bossed) bossed[k] = on(bossed[k]); };
const drop = id => { const off = L => L.filter(p => p.id !== id); full.delete(id); if (shelf) stock(off(shelf.rows)); for (const k in bossed) bossed[k] = off(bossed[k]); };
const bossList = kind => bossing[kind] ||= (async () => { for (;;) { const w = wrote, d = await admin.rpc("admin_list", { p_board: kind }); if (w !== wrote) continue; bossed[kind] = d; for (const p of d) full.set(p.id, { ...full.get(p.id), ...p }); return; } })().finally(() => { bossing[kind] = null; });   // 목록에 내용이 들어 있어서 글을 누르면 바로 보인다(댓글만 뒤따라옴)
function details(ids) {                                              // 글 내용과 댓글을 한 번에. 같은 것을 두 번 묻지 않는다
  const need = ids.filter(id => !going.has(id)); if (!need.length) return Promise.all(ids.map(id => going.get(id)));
  const job = admin.token ? Promise.all(need.map(id => admin.rpc("admin_post", { p_id: id }).then(p => { if (p) { full.set(id, p); pics.set(picKey(p), Promise.resolve(p.photos)); } else full.delete(id); }))).finally(() => need.forEach(id => going.delete(id))) : call(`posts?id=in.(${need.join()})&select=id,board,title,nickname,body,answer,created_at,edited_at,views,comments(id,nickname,body,created_at,edited_at)&comments.order=id.asc`).then(d => { need.forEach(id => full.delete(id)); d.forEach(p => full.set(p.id, p)); }).finally(() => need.forEach(id => going.delete(id)));
  need.forEach(id => going.set(id, job)); return Promise.all(ids.map(id => going.get(id)));
}
// ───── 글 속 사진: 내용의 [[사진:1:가로x세로]] 자리에 첫째 사진. 사진은 커서 글을 열 때만 받는다. open = 누구나 보는 글(pages.js) ─────
const MARK = /\[\[사진:(\d+)(?::(\d+)x(\d+))?\]\]/, pics = new Map(), picKey = p => p.id + "|" + (p.edited_at || ""), hasPics = p => MARK.test(p.body);
const stamp = p => 100 + (p.edited_at ? Date.parse(p.edited_at) % 2e9 : 0);   // 글을 고치면 주소가 달라져서 옛 사진이 안 나오게 (no는 늘 5 이하라 결과는 그대로)
function photoOf(p, no) {                                            // 한 장씩 따로 받아 온 것부터 보인다
  if (admin.token && !p.open) return photosOf(p).then(L => L.find(x => x.no === no)); const k = picKey(p) + "|" + no;
  if (!pics.has(k)) pics.set(k, call(`board_photos?post_id=eq.${p.id}&no=eq.${no}&no=lt.${stamp(p)}&select=id,no,data`, null, 30000, { keep: true }).then(d => d[0]).catch(e => { pics.delete(k); throw e; })); return pics.get(k);
}
function photosOf(p) {
  if (!hasPics(p)) return Promise.resolve([]);
  if (admin.token && !p.open) return pics.get(picKey(p)) || details([p.id]).then(() => { const q = full.get(p.id); return q && pics.get(picKey(q)) || []; });   // 관리자는 글과 함께 온다 (숨긴 글의 사진도)
  return Promise.all(pieces(p.body).filter(x => x.no).map(x => photoOf(p, x.no))).then(L => L.filter(Boolean));
}
const peek = id => { const p = full.get(id); (p?.comments ? Promise.resolve() : details([id])).then(() => { const q = full.get(id); if (q) return photosOf(q); }).catch(() => {}); };   // 글 제목에 마우스를 올리거나 손가락을 대는 순간 미리
// 내용 → ["글", { no, w, h }, "글", …]
const pieces = body => { const out = []; let s = body, m; while ((m = MARK.exec(s))) { out.push(s.slice(0, m.index).replace(/\n$/, ""), { no: +m[1], w: +m[2] || 4, h: +m[3] || 3 }); s = s.slice(m.index + m[0].length).replace(/^\n/, ""); } out.push(s); return out; };
function bodyOf(p) {
  const box = make("div", "bd-body"); if (!hasPics(p)) { box.textContent = p.body; return box; } const spots = [];
  for (const x of pieces(p.body)) { if (typeof x === "string") { if (x) box.append(make("div", "", x)); continue; } const b = button("bd-photo"); b.disabled = true; b.setAttribute("aria-label", "사진 크게 보기"); b.style.cssText = `--w:${x.w};--h:${x.h}`; b.append(make("span", "", "사진 불러오는 중…")); spots.push([b, x.no]); box.append(b); }
  for (const [b, no] of spots) photoOf(p, no).then(x => {
    if (!x || !SAFE.test(x.data)) { b.remove(); return; } const img = make("img"); img.src = x.data; img.alt = "글에 넣은 사진"; b.replaceChildren(img); b.disabled = false; b.onclick = () => zoom(x.data, "글에 넣은 사진");
  }).catch(() => { b.firstChild.textContent = "사진을 불러오지 못했습니다."; });
  return box;
}
// square = 사진을 넣을 때마다 정사각형에 맞추는 창(sketch.js crop)이 뜨고, 넣은 뒤에도 다시 맞출 수 있다 (이달의 학생)
// 쓰는 칸: 글칸과 사진이 위아래로 이어진다. 사진은 커서 자리에 들어가고 그 아래에 이어서 쓸 칸이 생긴다 (네이버 블로그처럼)
const PICS = 5;
function editor(body, photos, hint, changed, square) {
  const box = make("div", "bd-edit"); let last = null;
  const grow = t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
  const hints = () => { const L = [...box.querySelectorAll("textarea")]; L.forEach((t, i) => { t.placeholder = L.length === 1 ? hint : i === L.length - 1 ? "이어서 적어 주세요" : ""; t.classList.toggle("thin", L.length > 1 && i < L.length - 1 && !t.value); }); };
  function area(text) { const t = make("textarea"); t.rows = 1; t.maxLength = 1000; t.value = text; t.setAttribute("aria-label", "내용"); t.onfocus = () => { last = t; }; t.oninput = () => { grow(t); hints(); changed(); }; return t; }
  function figure(x) {
    const f = make("figure"), img = make("img"); img.src = x.data; img.alt = "넣은 사진"; f.pic = x; f.append(img, button("bd-off", "×", () => { const a = f.previousSibling, b = f.nextSibling; a.value = [a.value, b.value].filter(Boolean).join("\n"); b.remove(); f.remove(); last = a; grow(a); hints(); changed(); })); f.lastChild.setAttribute("aria-label", "사진 빼기");
    if (square) f.append(button("bd-fit", "자리 맞추기", async () => { const y = await crop(f.pic.src || f.pic.data).catch(() => null); if (y && f.isConnected) { f.pic = y; img.src = y.data; changed(); } })); return f;
  }
  const count = () => box.querySelectorAll("figure").length;
  function add(x) {
    const t = last?.isConnected ? last : box.lastChild, i = t.selectionStart ?? t.value.length, next = area(t.value.slice(i).replace(/^\n/, "")); t.value = t.value.slice(0, i).replace(/\n$/, ""); t.after(figure(x), next); grow(t); grow(next); last = next; next.setSelectionRange(0, 0); hints(); changed();
  }
  for (const x of pieces(body)) { if (typeof x === "string") { box.append(area(x)); continue; } const pic = photos.find(y => y.no === x.no); if (pic && SAFE.test(pic.data)) box.append(figure({ id: pic.id, data: pic.data, src: pic.src, w: x.w, h: x.h })); else box.append(make("i")); }
  box.querySelectorAll(":scope>i").forEach(i => { const a = i.previousSibling, b = i.nextSibling; a.value = [a.value, b.value].filter(Boolean).join("\n"); b.remove(); i.remove(); });   // 사진이 없어진 자리는 글을 이어 붙인다
  box.onclick = e => { if (e.target === box) box.lastChild.focus(); }; hints();
  return { box, add, take: async file => { const x = await (square ? crop(file) : fromFile(file)); if (x && box.isConnected) add(x); }, count, fit: () => box.querySelectorAll("textarea").forEach(grow), focus: () => (last?.isConnected ? last : box.firstChild).focus(), get: () => {
    const list = [], text = []; for (const e of box.children) if (e.pic) { list.push(e.pic); text.push(`[[사진:${list.length}:${e.pic.w}x${e.pic.h}]]`); } else if (e.value.trim()) text.push(e.value.replace(/\s+$/, "")); return { body: text.join("\n"), photos: list.map((x, i) => ({ ...x, no: i + 1 })) };
  } };
}

// 사진 넣기·그림 그리기 단추 줄. 폰에서는 사진첩이나 카메라를 고르는 창이 뜬다 (pages.js도 쓴다)
// 복사한 사진 붙여넣기 (2027-01-02 사용자 "사진을 복사해서 글에 붙힐 수 있도록"): 쓰는 화면 어디서든 Ctrl+V. 폰은 글칸에 사진을 붙이는 메뉴가 안 나오기도 해서 단추를 하나 더 둔다
let pasteTo = null; document.addEventListener("paste", e => pasteTo?.(e));
function addBar(ed, say, f) {
  const adds = make("div", "bd-adds"), file = make("input"), many = `사진은 글 하나에 ${PICS}장까지 넣을 수 있습니다.`;
  file.type = "file"; file.accept = "image/*"; file.multiple = true; file.hidden = true; const room = () => { if (ed.count() < PICS) return true; say.textContent = many; return false; };
  let busy = false; const put = async L => { if (busy) return; busy = true; say.textContent = "사진을 넣는 중…"; let msg = ""; for (const x of L) { if (ed.count() >= PICS) { msg = many; break; } try { await ed.take(x); } catch (e) { msg = e.message; } } busy = false; say.textContent = msg; if (!msg && f.isConnected) ed.focus(); };
  file.onchange = () => { const L = [...file.files]; file.value = ""; put(L); };
  pasteTo = e => {                                                    // 글과 사진이 같이 복사된 것(한글, 워드, 엑셀)은 글로 붙인다. 파일을 복사하면 글자 쪽에 파일 이름이 오기도 한다
    if (!f.isConnected || document.querySelector(".layer")) return; const L = [...e.clipboardData?.files || []].filter(x => x.type.startsWith("image/")), text = (e.clipboardData?.getData("text/plain") || "").trim();
    if (L.length && (!text || L.some(x => text.includes(x.name)))) { e.preventDefault(); put(L); }
  };
  const fromBoard = async () => {
    say.textContent = ""; if (!room()) return; let L = [], msg = "복사한 사진이 없습니다. 사진을 먼저 복사해 주세요.";
    try { for (const c of await navigator.clipboard.read()) { const t = c.types.find(t => t.startsWith("image/")); if (t) L.push(await c.getType(t)); } } catch { msg = "복사한 사진을 읽지 못했습니다. 사진 넣기로 골라 주세요."; } if (L.length) put(L); else say.textContent = msg;
  }, touch = matchMedia("(pointer:coarse)").matches;
  adds.append(button("bd-line", "사진 넣기", () => { say.textContent = ""; if (room()) file.click(); }), button("bd-line", "그림 그리기", async () => { say.textContent = ""; if (!room()) return; const x = await draw(); if (x && f.isConnected) { ed.add(x); ed.focus(); } }), ...(touch ? navigator.clipboard?.read ? [button("bd-line", "붙여넣기", fromBoard)] : [] : [make("small", "", "복사한 사진은 Ctrl+V로 붙여넣을 수 있습니다.")]), file); return adds;
}

// ───── 관리자: 창 제목을 두 번 누르고 비밀번호를 적으면 12시간 동안 글을 관리한다. 비밀번호는 기억하지 않고 서버가 준 표(token)만 이 탭에 둔다 ─────
// stay = 창밖의 따봉 공룡을 두 번 눌러 켠 것 (같은 날 사용자 "공룡 더블클릭하고 비밀번호치면 관리자모드 계속 켜져있고 끄고 싶을 땐 다시 공룡 더블클릭해서"): 창을 닫았다 와도 켜져 있게 localStorage에 둔다. 서버가 준 표는 12시간이면 끝난다
const ADMIN = "okpokp_board_admin", admin = { token: null, stay: false, knock: null };
try { const long = localStorage.getItem(ADMIN); admin.stay = !!long; admin.token = long || sessionStorage.getItem(ADMIN); document.documentElement.classList.toggle("boss", !!admin.token); } catch {}
const keepToken = (t, stay = false) => { admin.token = t; admin.stay = !!t && stay; full.clear(); pics.clear(); for (const k in bossed) delete bossed[k]; document.documentElement.classList.toggle("boss", !!t); try { sessionStorage.removeItem(ADMIN); localStorage.removeItem(ADMIN); if (t) (stay ? localStorage : sessionStorage).setItem(ADMIN, t); } catch {} };   // 숨긴 글이 섞이지 않게 받아 둔 것도 비운다
admin.rpc = async (name, form, ms = 30000) => {
  const t = admin.token; let d; try { d = await rpc(name, { p_token: t, ...form }, ms, { twice: name === "admin_list" || name === "admin_post" }); } catch (e) { if (admin.token === t && /^관리자 시간/.test(e.info?.message || "")) keepToken(null); throw e; }
  if (admin.token !== t) throw new Error("나간 뒤에 온 답"); return d;   // 나간 다음 숨긴 글이 다시 들어오지 않게
};
admin.act = (kind, id, act, text = "") => admin.rpc("admin_do", { p_kind: kind, p_id: id, p_act: act, p_text: text });
admin.leave = () => { if (admin.token) rpc("admin_logout", { p_token: admin.token }).catch(() => {}); keepToken(null); };
admin.ask = (done, stay) => {
  const { el, close } = layer("ask bd", "관리자"), f = make("form", "bd-ask"), say = sayLine(); f.append(make("b", "", "관리자"));
  if (admin.token) { f.append(make("p", "", "지금 관리자 모드입니다."), button("bd-main", "관리자 모드 나가기", () => { admin.leave(); close(); done(); }), button("bd-line", "닫기", close)); el.append(f); return; }
  const [l, pw] = field("input", "관리자 비밀번호", { cls: "wide", type: "password", maxLength: 40, autocomplete: "off" }); f.append(l, make("button", "bd-main", "들어가기"), button("bd-line", "취소", close), say); el.append(f); pw.focus();
  onSend(f, say, [[pw, "비밀번호를 적어 주세요."]], async () => {
    const r = await rpc("admin_login", { p_password: pw.value }); if (r.state === "ok") { keepToken(r.token, stay); close(); done(); return; }
    pw.value = ""; pw.focus(); say.textContent = { wrong: "비밀번호가 맞지 않습니다.", locked: "비밀번호를 여러 번 틀려서 5분 동안 잠겼습니다.", unset: "관리자 비밀번호를 아직 정하지 않았습니다." }[r.state];
  });
};
{ const t = document.getElementById("palT"); let was = 0; t.addEventListener("click", () => { const now = performance.now(); if (now - was < 450 && ["free", "ask", "note", "month", "event"].includes(document.getElementById("pal").dataset.k)) { was = 0; admin.knock?.(); } else was = now; }); }   // 폰에서도 되게 dblclick 대신 누른 간격으로

admin.off = draw => admin.stay ? make("span", "", "끄려면 창밖의 공룡을 두 번 누르세요.") : button("bd-small", "나가기", () => { admin.leave(); draw(); });   // 공룡으로 켰으면 공룡으로만 끈다
let knocked = 0; admin.dino = said => {                               // 공룡을 두 번 누르면 켜고, 켜져 있으면 끈다 (friends.js)
  const now = performance.now(); if (now - knocked > 450) { knocked = now; return; } knocked = 0;
  if (admin.token) { admin.leave(); said("관리자 모드를 껐습니다."); } else admin.ask(() => { said("관리자 모드를 켰습니다."); openBoard.warm(); }, true);
};

// 새로고침해도 보던 글로 (2026-12-29 사용자 "새로고침하면 페이지 위치는 유지해줘")
const PLACE = "okpokp_board_at"; let place = null; try { if (performance.getEntriesByType("navigation")[0]?.type === "reload") place = JSON.parse(sessionStorage.getItem(PLACE)); } catch {}
const mark = v => { try { sessionStorage.setItem(PLACE, JSON.stringify(v)); } catch {} };
const notReady = e => e.status === 404 || e.info?.code === "42703";   // 표나 칸이 아직 없음 = boards.sql을 아직 실행하지 않음
const why = e => e.info?.code === "P0001" ? e.info.message : notReady(e) ? "게시판을 준비하고 있습니다." : "연결하지 못했습니다. 잠시 뒤 다시 해 주세요.";   // P0001 = boards.sql이 알려 주는 까닭

function field(tag, name, opt = {}) {                                 // 이름표가 붙은 입력칸
  const l = make("label", "bd-field " + (opt.cls || "")), e = make(tag); l.append(make("span", "", name), e); delete opt.cls; Object.assign(e, { autocomplete: "off" }, opt); return [l, e];
}
const passField = isNew => field("input", "비밀번호", { cls: "bd-pw", type: "password", minLength: 4, maxLength: 20, placeholder: isNew ? "4~20자" : "", autocomplete: isNew ? "new-password" : "off" });
const oneLine = s => s.replace(/\s+/g, " ").trim();
// 보내기: 빈 칸 확인 → 보내는 동안 단추 잠그기 → 안 되면 까닭 보여 주기
function onSend(form, say, need, go) {
  form.noValidate = true; let busy = false;
  form.onsubmit = async e => {
    e.preventDefault(); if (busy) return;
    for (const [el, msg] of need) if (!el.value.trim()) { say.textContent = msg; el.focus(); return; }
    const pw = form.querySelector("[type=password]"); if (pw && pw.minLength > 0 && pw.value.length < 4) { say.textContent = "비밀번호는 4~20자로 적어 주세요."; pw.focus(); return; }
    busy = true; form.classList.add("busy"); say.textContent = "";
    try { const r = await go(); if (SAID[r]) { say.textContent = SAID[r]; if (r === "wrong") { pw.value = ""; pw.focus(); } } } catch (x) { say.textContent = why(x); }
    busy = false; form.classList.remove("busy");
  };
}
const sayLine = () => { const p = make("p", "bd-say"); p.setAttribute("role", "status"); return p; };
// 지우기: 단추 아래에 비밀번호 칸이 펼쳐진다. free = 관리자라서 비밀번호 없이
function erase(at, warn, send, done, free) {
  if (at.firstChild) { at.replaceChildren(); return; }
  const f = make("form", "bd-ask"), [l, pw] = passField(false), say = sayLine(), ok = make("button", "bd-main red", "삭제"); f.append(make("p", "", warn), ...(free ? [] : [l]), ok, button("bd-line", "취소", () => at.replaceChildren()), say);
  onSend(f, say, free ? [] : [[pw, "비밀번호를 적어 주세요."]], async () => { const r = await send(pw.value); if (r === "ok" || r === "gone") { done(); return; } return r; }); at.replaceChildren(f); (free ? ok : pw).focus();
}

function openBoard(root, kind) {
  const box = make("div", "bd"); root.replaceChildren(box);
  let page = 0, find = { by: "title", word: "" }, turn = 0;           // turn = 늦게 도착한 옛 답이 새 화면을 덮지 않게
  const top = () => { const s = root.closest("#palB") || root; s.scrollTop = 0; };
  const message = text => { const p = make("p", "bd-empty", text); return p; };
  const fresh = () => { if (shelf) shelf.at = 0; list(page); };
  // 2027-01-02 사용자 "글을 처음 들어왔을 땐 나가기 말고 뒤로가기 해서 목록으로 가게 해주고, 목록에선 나가기로 해서 완전히 나갈 수 있도록"
  const banner = inPost => { if (!admin.token) return []; const e = make("div", "bd-admin"); e.append(make("b", "", "관리자 모드"), make("span", "", inPost ? "이 글을 공지, 답변, 숨기기, 삭제할 수 있습니다." : "글을 누르면 공지, 답변, 숨기기, 삭제를 할 수 있습니다."), inPost ? button("bd-small", "뒤로가기", () => list()) : admin.off(fresh)); return [e]; };
  admin.knock = () => admin.ask(fresh);

  // ───── 목록 ─────
  let showing = null;                                                 // 지금 보이는 목록을 새것으로 바꾸는 함수
  function list(to = page) {
    page = to; const mine = ++turn; draft(); mark({ kind, page }); showing = null;
    const bar = make("form", "bd-find"), by = make("select"), word = make("input"), go = make("button", "bd-main", "검색"); bar.setAttribute("role", "search");
    for (const [v, t] of [["title", "제목"], ["body", "내용"], ["nickname", "글쓴이"]]) by.append(new Option(t, v)); by.value = find.by; by.setAttribute("aria-label", "찾을 곳");
    word.value = find.word; word.placeholder = "검색어를 입력해 주세요."; word.setAttribute("aria-label", "검색어"); word.maxLength = 40; word.enterKeyHint = "search"; bar.append(by, word, go);
    bar.onsubmit = e => { e.preventDefault(); find = { by: by.value, word: word.value.trim() }; word.blur(); list(0); };
    const head = make("div", "bd-head"), count = make("p", "", "불러오는 중…"), rows = make("ol", "bd-rows"), pages = make("nav", "bd-pages"); count.setAttribute("role", "status"); pages.setAttribute("aria-label", "쪽");
    const write = button("bd-main", "글쓰기", () => edit()); write.hidden = true; head.append(count, write); box.replaceChildren(...banner(), bar, head, rows, pages); top();
    const w = find.word, q = w && `&${find.by}=ilike.${encodeURIComponent("*" + w.replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_") + "*")}`;
    const step = (t, name, n, off) => { const b = button("", t, () => list(n)); b.setAttribute("aria-label", name); b.disabled = off; return b; };
    // found = 찾은 글이 모두 들어 있는 배열, plus = 그보다 더 있음
    function show(found, plus) {
      const total = found.length, last = Math.max(0, Math.ceil(total / SIZE) - 1); if (page > last) return list(last);   // 마지막 쪽의 하나 남은 글을 지웠을 때
      const part = found.slice(page * SIZE, page * SIZE + SIZE), top5 = page || q ? [] : found.filter(p => p.notice).slice(0, 5), sig = JSON.stringify([total, part, top5]); if (sig === rows.sig) return; rows.sig = sig;
      count.replaceChildren(q ? "검색 결과 " : "전체 ", make("b", "", total + (plus ? "+" : "") + " 건")); write.hidden = false;
      const old = rows.contains(document.activeElement) && document.activeElement.dataset.id;
      rows.replaceChildren(...top5.map(p => row(p, "공지")), ...part.map((p, i) => row(p, plus ? "" : total - page * SIZE - i))); if (old) rows.querySelector(`[data-id="${old}"]`)?.focus({ preventScroll: true });
      if (!rows.children.length) { const li = make("li"); li.append(message(q ? "찾는 글이 없습니다." : "아직 글이 없습니다. 첫 글을 남겨 주세요.")); rows.append(li); }
      const from = Math.min(Math.max(0, page - 2), Math.max(0, last - 4)); pages.replaceChildren(step("«", "맨 앞 쪽", 0, !page), step("‹", "앞 쪽", page - 1, !page));
      for (let i = from; i <= Math.min(last, from + 4); i++) { const b = step(i + 1, i + 1 + "쪽", i, false); if (i === page) b.setAttribute("aria-current", "page"); pages.append(b); }
      pages.append(step("›", "다음 쪽", page + 1, page >= last), step("»", "맨 뒤 쪽", last, page >= last));
      const ids = [...new Set([...top5, ...part].map(p => p.id))].filter(id => !full.has(id)); if (ids.length && !admin.token) details(ids).catch(() => {});   // 누르기 전에 미리
    }
    const fail = e => { if (mine !== turn || rows.sig) return; count.textContent = ""; const li = make("li"); li.append(message(why(e))); rows.replaceChildren(li); };
    if (admin.token) {                                                 // 숨긴 글까지 모두. 받아 둔 것을(처음이면 방문자 목록이라도) 먼저 보여 주고 뒤에서 새것으로
      showing = () => { const d = bossed[kind] || (shelf && !q ? ofBoard(kind) : null); if (mine === turn && d) show(q ? d.filter(p => String(p[find.by]).toLowerCase().includes(w.toLowerCase())) : d, false); };
      showing(); if (mine === turn) bossList(kind).then(() => { if (mine === turn) showing(); }).catch(e => { if (mine === turn && !admin.token) fresh(); else fail(e); }); return;
    }
    if (q) { call(`posts?board=eq.${kind}&${COLS}&order=id.desc${q}&limit=${MOST}`).then(d => { if (mine === turn) show(d, d.length === MOST); }).catch(fail); return; }
    showing = () => { if (mine === turn) show(ofBoard(kind), shelf.more); }; if (shelf) showing();
    if (mine === turn && (!shelf || Date.now() - shelf.at > 5000)) refresh().then(() => showing?.()).catch(fail);
  }
  function row(p, no) {
    const li = make("li", (no === "공지" ? "notice" : "") + (p.hidden ? " off" : "")), b = button("bd-row", null, () => read(p.id)), t = make("span", "bd-title"); t.append(make("span", "t", p.title));
    b.dataset.id = p.id; b.onfocus = () => peek(p.id); let near; b.onpointerenter = e => { near = setTimeout(peek, e.pointerType === "mouse" ? 80 : 0, p.id); }; b.onpointerleave = () => clearTimeout(near); if (p.replies) { const n = make("span", "n", `[${p.replies}]`); n.setAttribute("aria-label", `댓글 ${p.replies}개`); t.append(n); } if (p.answer) t.append(make("span", "a", "답변")); if (p.hidden) t.append(make("span", "a", "숨김"));
    b.append(make("span", "bd-no", no), t, make("span", "bd-who", p.nickname), info("date", "날짜", day(p.created_at)), info("views", "조회", p.views)); li.append(b); return li;
  }

  // ───── 글 읽기 ─────
  async function read(id) {
    const mine = ++turn; draft(); mark({ kind, page, id }); let shown = "", warn = "";
    const show = () => {                                              // 받아 둔 글이 있으면 바로, 그다음 새것이 다르면 다시
      const p = full.get(id); if (!p) { drop(id); box.replaceChildren(message(SAID.gone), back()); return; }
      const sig = JSON.stringify([p.title, p.body, p.answer, p.edited_at, p.nickname, p.hidden, p.notice]); if (sig !== shown) { shown = sig; page_(p); } else talk.fill?.();
    };
    let talk;
    function page_(p) {
      const art = make("article", "bd-post"), h = make("h3", "", p.title), meta = make("p", "bd-meta"); h.tabIndex = -1;
      meta.append(make("b", "", p.nickname), info("date", "날짜", time(p.created_at)), info("views", "조회", p.views + (seen.has(id) ? 0 : 1))); if (p.edited_at) meta.append(make("span", "", "수정됨")); if (p.hidden) meta.append(make("b", "", "숨긴 글"));
      art.append(h, meta, bodyOf(p)); if (p.answer) { const a = make("div", "bd-answer"); a.append(make("b", "", "오케이박 답변"), document.createTextNode(p.answer)); art.append(a); }
      const tools = make("div", "bd-tools"), ask = make("div"), act = (patch, a, text) => {   // 관리자: 화면을 먼저 바꾸고 서버에는 뒤에서 알린다. 안 되면 되돌린다
        const old = full.get(id), undo = Object.fromEntries(Object.keys(patch).map(k => [k, old[k]])), put = x => { wrote++; if (full.has(id)) full.set(id, { ...full.get(id), ...x }); change(id, () => x); };
        warn = ""; put(patch); show(); admin.act("post", id, a, text).then(() => { put(patch); if (shelf) shelf.at = 0; }, e => { if (!admin.token) { if (mine === turn) { list(); admin.knock(); } return; } put(undo); if (mine !== turn) { showing?.(); return; } warn = why(e); shown = ""; show(); });
      };
      if (warn) ask.append(make("p", "bd-say", warn));
      if (admin.token) tools.append(back(), button("bd-line", p.notice ? "공지 내리기" : "공지로 올리기", () => act({ notice: !p.notice }, p.notice ? "unnotice" : "notice")), button("bd-line", p.answer ? "답변 고치기" : "답변 쓰기", () => answer(ask, p, act)), button("bd-line", p.hidden ? "다시 보이기" : "숨기기", () => act({ hidden: !p.hidden }, p.hidden ? "show" : "hide")),
        button("bd-line", "삭제", () => erase(ask, "글과 댓글이 모두 지워지고 되돌릴 수 없습니다.", () => admin.act("post", id, "delete"), () => { wrote++; drop(id); list(); }, true)));
      else tools.append(back(), button("bd-line", "수정", () => edit(full.get(id) || p)), button("bd-line", "삭제", () => erase(ask, "글과 댓글이 모두 지워지고 되돌릴 수 없습니다.", pw => rpc("delete_post", { p_id: id, p_password: pw }), () => { wrote++; drop(id); list(); })));
      const first = !talk; talk ||= make("section", "bd-talk"); box.replaceChildren(...banner(true), art, tools, ask, talk); if (first) { h.focus({ preventScroll: true }); top(); comments(talk, id, mine); } else talk.fill();
    }
    const had = full.has(id); if (had) show(); else { box.replaceChildren(message("불러오는 중…")); top(); }
    try { await details([id]); if (mine === turn) show(); } catch (e) { if (mine === turn && !had) box.replaceChildren(message(why(e)), back()); else if (mine === turn) { const w = talk?.querySelector(".bd-wait"); if (w) w.textContent = why(e); } }
    if (mine === turn && full.has(id) && !seen.has(id) && !admin.token) { seen.add(id); full.get(id).views++; change(id, p => ({ views: p.views + 1 })); rpc("view_post", { p_id: id }).catch(() => {}); }
  }
  const back = () => button("bd-line", "목록", () => list());
  function answer(at, p, act) {                                      // 관리자: 오케이박 답변
    if (at.firstChild) { at.replaceChildren(); return; }
    const f = make("form", "bd-ask"), [l, t] = field("textarea", "오케이박 답변", { cls: "wide", maxLength: 2000, rows: 5, value: p.answer || "", placeholder: "비워 두고 저장하면 답변이 지워집니다" }); f.append(l, make("button", "bd-main", "저장"), button("bd-line", "취소", () => at.replaceChildren()));
    f.onsubmit = e => { e.preventDefault(); act({ answer: t.value.trim() || null }, "answer", t.value); }; at.replaceChildren(f); t.focus();
  }

  // ───── 댓글 ─────
  function comments(at, id, mine) {
    const head = make("h4", "", "댓글"), ol = make("ol"), f = make("form", "bd-add"), [ln, name] = field("input", "닉네임", { maxLength: 10, value: myName }), [lp, pw] = passField(true), [lb, text] = field("textarea", "댓글", { cls: "wide", maxLength: 300, rows: 2, placeholder: "댓글을 적어 주세요", value: drafts["c" + id] || "" }), say = sayLine();
    text.oninput = () => { drafts["c" + id] = text.value; }; f.append(ln, lp, lb, make("button", "bd-main", "등록"), say); at.replaceChildren(head, ol, f);
    onSend(f, say, [[name, "닉네임을 적어 주세요."], [pw, "비밀번호를 적어 주세요."], [text, "댓글을 적어 주세요."]], async () => {
      myName = oneLine(name.value); await rpc("add_comment", { p_post: id, p_nickname: myName, p_body: text.value, p_password: pw.value }); text.value = ""; delete drafts["c" + id]; pw.value = ""; await load();
    });
    const load = async () => { while (going.has(id)) await going.get(id).catch(() => {}); await details([id]); if (mine === turn && full.has(id)) at.fill(); };   // 댓글을 쓰거나 고친 다음: 먼저 떠난 요청은 옛 내용이라 기다렸다가 새로 묻는다
    let drawn = "";
    at.fill = () => {
      const data = full.get(id)?.comments; if (!data) { if (!drawn) ol.replaceChildren(make("li", "bd-wait", "불러오는 중…")); return; } const sig = JSON.stringify(data); change(id, () => ({ replies: data.filter(c => !c.hidden).length })); if (sig === drawn || (drawn && ol.querySelector("form"))) return; drawn = sig;   // 댓글을 고치는 중이면 건드리지 않음
      head.replaceChildren("댓글 ", make("b", "", data.length)); ol.replaceChildren(...data.map(c => {
        const li = make("li"), m = make("p", "bd-meta"), body = make("div", "bd-body", c.body), ask = make("div"); m.append(make("b", "", c.nickname), make("span", "", time(c.created_at))); if (c.edited_at) m.append(make("span", "", "수정됨"));
        const fix = () => {                                          // 고치기: 그 자리에서 바로
          ask.replaceChildren(); const e = make("form", "bd-ask"), [lt, t] = field("textarea", "댓글", { cls: "wide", maxLength: 300, rows: 2, value: c.body }), [l, pw2] = passField(false), s = sayLine();
          e.append(lt, l, make("button", "bd-main", "저장"), button("bd-line", "취소", () => { e.replaceWith(body); }), s); body.replaceWith(e); t.focus();
          onSend(e, s, [[t, "댓글을 적어 주세요."], [pw2, "비밀번호를 적어 주세요."]], async () => { const r = await rpc("edit_comment", { p_id: c.id, p_password: pw2.value, p_body: t.value }); if (r === "ok") { e.replaceWith(body); drawn = "-"; await load(); } return r; });
        };
        if (admin.token) { const act = a => admin.act("comment", c.id, a).then(load).catch(e => ask.replaceChildren(make("p", "bd-say", why(e)))); li.classList.toggle("off", !!c.hidden); m.append(button("bd-small", c.hidden ? "보이기" : "숨기기", () => act(c.hidden ? "show" : "hide")), button("bd-small", "삭제", () => erase(ask, "댓글이 지워지고 되돌릴 수 없습니다.", () => admin.act("comment", c.id, "delete"), () => { ask.replaceChildren(); load().catch(() => {}); }, true))); }
        else m.append(button("bd-small", "수정", () => { if (body.isConnected) fix(); }), button("bd-small", "삭제", () => erase(ask, "댓글이 지워지고 되돌릴 수 없습니다.", p => rpc("delete_comment", { p_id: c.id, p_password: p }), () => { ask.replaceChildren(); load().catch(() => {}); }))); li.append(m, body, ask); return li;
      }));
    };
    at.fill();
  }

  // ───── 쓰기와 고치기 ─────
  let keep = null; const draft = () => { keep?.(); keep = null; };     // 다른 화면으로 갈 때 쓰던 글을 남겨 둠
  async function edit(p) {
    const mine = ++turn; draft(); let had = []; if (p && hasPics(p)) { box.replaceChildren(message("불러오는 중…")); try { had = await photosOf(p); } catch (e) { if (mine === turn) box.replaceChildren(message(why(e)), back()); return; } if (mine !== turn) return; }
    const old = p || drafts[kind] || {}, f = make("form", "bd-write"), [lt, title] = field("input", "제목", { cls: "wide", maxLength: 60, value: old.title || "" }), [ln, name] = field("input", "닉네임", { maxLength: 10, value: p ? p.nickname : old.name || myName, disabled: !!p }), [lp, pw] = passField(!p), say = sayLine(), tools = make("div", "bd-tools"), ed = editor(old.body || "", p ? had : old.photos || [], HINT[kind], () => keep?.()), part = make("div", "bd-field wide");
    part.append(make("span", "", "내용"), addBar(ed, say, f), ed.box);
    f.append(make("h3", "", p ? "글 수정" : "글쓰기"), ln, lp, lt, part, make("p", "bd-note", p ? "글을 쓸 때 정한 비밀번호를 적어 주세요." : "비밀번호는 나중에 수정하거나 삭제할 때 필요합니다."), say, tools);
    tools.append(button("bd-line", "취소", () => p ? read(p.id) : list()), make("button", "bd-main", p ? "저장" : "등록")); if (!p) { const save = () => { drafts[kind] = { title: title.value, name: name.value, ...ed.get() }; }; f.oninput = save; keep = save; }
    onSend(f, say, [...(p ? [] : [[name, "닉네임을 적어 주세요."]]), [pw, "비밀번호를 적어 주세요."], [title, "제목을 적어 주세요."], [{ get value() { return ed.get().body; }, focus: ed.focus }, "내용을 적어 주세요."]], async () => {
      const { body, photos } = ed.get(); if (body.length > 1000) { say.textContent = `내용은 1000자까지 적을 수 있습니다. 지금 ${body.length}자입니다.`; return; }
      const extra = photos.length || had.length ? { p_photos: JSON.stringify(photos.map(x => x.id || x.data)) } : {}, ms = photos.length ? 90000 : 8000;   // 사진이 없으면 boards.sql을 다시 실행하기 전에도 글은 올라간다
      if (photos.length) say.textContent = "사진을 올리는 중…";
      if (p) { const r = await rpc("edit_post", { p_id: p.id, p_password: pw.value, p_title: title.value, p_body: body, ...extra }, ms); say.textContent = ""; if (r === "ok") { wrote++; full.delete(p.id); change(p.id, () => ({ title: oneLine(title.value) })); read(p.id); } return r; }
      myName = oneLine(name.value); const id = await rpc("add_post", { p_board: kind, p_title: title.value, p_nickname: myName, p_body: body, p_password: pw.value, ...extra }, ms); keep = null; delete drafts[kind]; find = { by: "title", word: "" };
      wrote++; if (shelf) { stock([{ id, board: kind, title: oneLine(title.value), nickname: myName, created_at: new Date().toISOString(), views: 0, replies: 0, notice: false, answer: null }, ...shelf.rows.filter(p => p.id !== id)]); shelf.at = 0; } list(0);   // 내 글을 바로 보여 주고 뒤에서 새로 받는다
    });
    box.replaceChildren(f); ed.fit(); top(); (p ? title : name.value ? pw : name).focus({ preventScroll: true });
  }
  const was = place?.kind === kind ? place : null; place = null; page = was?.page || 0; if (was?.id) read(was.id); else list();
}
// 미리 받기 (room.js가 부른다): 목록과 두 게시판 첫 쪽의 글·댓글까지. 사진은 커서 누를 때만 (무료 서버의 한 달 전송량 5GB)
openBoard.warm = () => {
  if (admin.token) { bossList("free").catch(() => {}); bossList("question").catch(() => {}); } if (shelf && Date.now() - shelf.at < 60000) return;
  refresh().then(() => { if (admin.token) return; const ids = ["free", "question"].flatMap(k => ofBoard(k).slice(0, SIZE)).map(p => p.id).filter(id => !full.has(id)); if (ids.length) return details(ids); }).catch(() => {});
};
openBoard.tools = { call, rpc, make, button, field, passField, onSend, sayLine, erase, why, day, admin, oneLine, editor, addBar, bodyOf, photosOf };   // notebook.js, paint.js, pages.js가 같이 쓴다
return openBoard;
})();
