// 자유게시판·질문게시판 화면: 목록 → 글(댓글) → 쓰기·고치기. friends.js가 openBoard(자리, "free" | "question")로 연다
// 2026-12-29 사용자 "나만의 비밀번호를 치게 해서 수정 삭제 … 댓글도 … 게시판 레이아웃 사진 참고해서 실제 레이아웃처럼"
// 표와 함수는 supabase/boards.sql. 방문자가 쓴 글은 모두 textContent로만 넣는다 (글 속의 코드가 실행되지 않게)
window.openBoard = (() => {
"use strict";
const DB = window.spongeRank.db, SIZE = 10;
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
async function call(path, form) {
  const r = await fetch(DB.url + "/rest/v1/" + path + (path.includes("?") ? "&" : "?") + "apikey=" + DB.key, { ...(form && { method: "POST", body: new URLSearchParams(form) }), signal: AbortSignal.timeout(8000) });
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch {}
  if (!r.ok) throw Object.assign(new Error("게시판 " + r.status), { status: r.status, info: data || {} });
  return data;
}
const rpc = (name, form) => call("rpc/" + name, form);
const COLS = "select=id,board,title,nickname,created_at,views,replies,notice,answer", MOST = 400, KEEP = "okpokp_board_v1";
let shelf = null, asking = null, wrote = 0;                                     // shelf = 받아 둔 목록 { rows, at, more }, more = MOST개보다 많아서 다 못 받음
const full = new Map(), going = new Map();                           // full = 받아 둔 글 내용과 댓글
try { shelf = JSON.parse(sessionStorage.getItem(KEEP)); if (shelf) shelf.at = 0; } catch {}
function stock(rows, more = shelf?.more) { shelf = { rows, more, at: Date.now() }; try { sessionStorage.setItem(KEEP, JSON.stringify({ rows: rows.slice(0, 60), more: more || rows.length > 60 })); } catch {} }
const refresh = () => asking ||= (async () => { for (;;) { const w = wrote, d = await call(`posts?${COLS}&order=id.desc&limit=${MOST}`); if (w === wrote) { stock(d, d.length === MOST); return; } } })().finally(() => { asking = null; });   // wrote = 내가 쓰거나 지운 횟수. 받는 사이에 바뀌었으면 옛 목록이니 다시 받는다
const ofBoard = kind => shelf.rows.filter(p => p.board === kind);
const change = (id, f) => { if (shelf) stock(shelf.rows.map(p => p.id === id ? { ...p, ...f(p) } : p)); };
function details(ids) {                                              // 글 내용과 댓글을 한 번에. 같은 것을 두 번 묻지 않는다
  const need = ids.filter(id => !going.has(id)); if (!need.length) return Promise.all(ids.map(id => going.get(id)));
  const job = call(`posts?id=in.(${need.join()})&select=id,board,title,nickname,body,answer,created_at,edited_at,views,comments(id,nickname,body,created_at,edited_at)&comments.order=id.asc`).then(d => { need.forEach(id => full.delete(id)); d.forEach(p => full.set(p.id, p)); }).finally(() => need.forEach(id => going.delete(id)));
  need.forEach(id => going.set(id, job)); return Promise.all(ids.map(id => going.get(id)));
}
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

function openBoard(root, kind) {
  const box = make("div", "bd"); root.replaceChildren(box);
  let page = 0, find = { by: "title", word: "" }, turn = 0;           // turn = 늦게 도착한 옛 답이 새 화면을 덮지 않게
  const top = () => { const s = root.closest("#palB") || root; s.scrollTop = 0; };
  const message = text => { const p = make("p", "bd-empty", text); return p; };

  // ───── 목록 ─────
  let showing = null;                                                 // 지금 보이는 목록을 새것으로 바꾸는 함수
  function list(to = page) {
    page = to; const mine = ++turn; draft(); mark({ kind, page }); showing = null;
    const bar = make("form", "bd-find"), by = make("select"), word = make("input"), go = make("button", "bd-main", "검색"); bar.setAttribute("role", "search");
    for (const [v, t] of [["title", "제목"], ["body", "내용"], ["nickname", "글쓴이"]]) by.append(new Option(t, v)); by.value = find.by; by.setAttribute("aria-label", "찾을 곳");
    word.value = find.word; word.placeholder = "검색어를 입력해 주세요."; word.setAttribute("aria-label", "검색어"); word.maxLength = 40; word.enterKeyHint = "search"; bar.append(by, word, go);
    bar.onsubmit = e => { e.preventDefault(); find = { by: by.value, word: word.value.trim() }; word.blur(); list(0); };
    const head = make("div", "bd-head"), count = make("p", "", "불러오는 중…"), rows = make("ol", "bd-rows"), pages = make("nav", "bd-pages"); count.setAttribute("role", "status"); pages.setAttribute("aria-label", "쪽");
    const write = button("bd-main", "글쓰기", () => edit()); write.hidden = true; head.append(count, write); box.replaceChildren(bar, head, rows, pages); top();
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
      const ids = [...new Set([...top5, ...part].map(p => p.id))].filter(id => !full.has(id)); if (ids.length) details(ids).catch(() => {});   // 누르기 전에 미리
    }
    const fail = e => { if (mine !== turn || rows.sig) return; count.textContent = ""; const li = make("li"); li.append(message(why(e))); rows.replaceChildren(li); };
    if (q) { call(`posts?board=eq.${kind}&${COLS}&order=id.desc${q}&limit=${MOST}`).then(d => { if (mine === turn) show(d, d.length === MOST); }).catch(fail); return; }
    showing = () => { if (mine === turn) show(ofBoard(kind), shelf.more); }; if (shelf) showing();
    if (mine === turn && (!shelf || Date.now() - shelf.at > 5000)) refresh().then(() => showing?.()).catch(fail);
  }
  function row(p, no) {
    const li = make("li", no === "공지" ? "notice" : ""), b = button("bd-row", null, () => read(p.id)), t = make("span", "bd-title"); t.append(make("span", "t", p.title));
    b.dataset.id = p.id; if (p.replies) { const n = make("span", "n", `[${p.replies}]`); n.setAttribute("aria-label", `댓글 ${p.replies}개`); t.append(n); } if (p.answer) t.append(make("span", "a", "답변"));
    b.append(make("span", "bd-no", no), t, make("span", "bd-who", p.nickname), info("date", "날짜", day(p.created_at)), info("views", "조회", p.views)); li.append(b); return li;
  }

  // ───── 글 읽기 ─────
  async function read(id) {
    const mine = ++turn; draft(); mark({ kind, page, id }); let shown = "";
    const show = () => {                                              // 받아 둔 글이 있으면 바로, 그다음 새것이 다르면 다시
      const p = full.get(id); if (!p) { full.delete(id); if (shelf) stock(shelf.rows.filter(x => x.id !== id)); box.replaceChildren(message(SAID.gone), back()); return; }
      const sig = JSON.stringify([p.title, p.body, p.answer, p.edited_at, p.nickname]); if (sig !== shown) { shown = sig; page_(p); } else talk.fill?.();
    };
    let talk;
    function page_(p) {
      const art = make("article", "bd-post"), h = make("h3", "", p.title), meta = make("p", "bd-meta"); h.tabIndex = -1;
      meta.append(make("b", "", p.nickname), info("date", "날짜", time(p.created_at)), info("views", "조회", p.views + (seen.has(id) ? 0 : 1))); if (p.edited_at) meta.append(make("span", "", "수정됨"));
      art.append(h, meta, make("div", "bd-body", p.body)); if (p.answer) { const a = make("div", "bd-answer"); a.append(make("b", "", "오케이박 답변"), document.createTextNode(p.answer)); art.append(a); }
      const tools = make("div", "bd-tools"), ask = make("div"); tools.append(back(), button("bd-line", "수정", () => edit(full.get(id) || p)), button("bd-line", "삭제", () => erase(ask, "글과 댓글이 모두 지워지고 되돌릴 수 없습니다.", pw => rpc("delete_post", { p_id: id, p_password: pw }), () => { wrote++; full.delete(id); if (shelf) stock(shelf.rows.filter(x => x.id !== id)); list(); })));
      const first = !talk; talk ||= make("section", "bd-talk"); box.replaceChildren(art, tools, ask, talk); if (first) { h.focus({ preventScroll: true }); top(); comments(talk, id, mine); } else talk.fill();
    }
    const had = full.has(id); if (had) show(); else { box.replaceChildren(message("불러오는 중…")); top(); }
    try { await details([id]); if (mine === turn) show(); } catch (e) { if (mine === turn && !had) box.replaceChildren(message(why(e)), back()); }
    if (mine === turn && full.has(id) && !seen.has(id)) { seen.add(id); full.get(id).views++; change(id, p => ({ views: p.views + 1 })); rpc("view_post", { p_id: id }).catch(() => {}); }
  }
  const back = () => button("bd-line", "목록", () => list());
  // 지우기: 단추 아래에 비밀번호 칸이 펼쳐진다
  function erase(at, warn, send, done) {
    if (at.firstChild) { at.replaceChildren(); return; }
    const f = make("form", "bd-ask"), [l, pw] = passField(false), say = sayLine(), ok = make("button", "bd-main red", "삭제"); f.append(make("p", "", warn), l, ok, button("bd-line", "취소", () => at.replaceChildren()), say);
    onSend(f, say, [[pw, "비밀번호를 적어 주세요."]], async () => { const r = await send(pw.value); if (r === "ok" || r === "gone") done(); return r; }); at.replaceChildren(f); pw.focus();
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
      const data = full.get(id)?.comments || [], sig = JSON.stringify(data); change(id, () => ({ replies: data.length })); if (sig === drawn || (drawn && ol.querySelector("form"))) return; drawn = sig;   // 댓글을 고치는 중이면 건드리지 않음
      head.replaceChildren("댓글 ", make("b", "", data.length)); ol.replaceChildren(...data.map(c => {
        const li = make("li"), m = make("p", "bd-meta"), body = make("div", "bd-body", c.body), ask = make("div"); m.append(make("b", "", c.nickname), make("span", "", time(c.created_at))); if (c.edited_at) m.append(make("span", "", "수정됨"));
        const fix = () => {                                          // 고치기: 그 자리에서 바로
          ask.replaceChildren(); const e = make("form", "bd-ask"), [lt, t] = field("textarea", "댓글", { cls: "wide", maxLength: 300, rows: 2, value: c.body }), [l, pw2] = passField(false), s = sayLine();
          e.append(lt, l, make("button", "bd-main", "저장"), button("bd-line", "취소", () => { e.replaceWith(body); }), s); body.replaceWith(e); t.focus();
          onSend(e, s, [[t, "댓글을 적어 주세요."], [pw2, "비밀번호를 적어 주세요."]], async () => { const r = await rpc("edit_comment", { p_id: c.id, p_password: pw2.value, p_body: t.value }); if (r === "ok") { e.replaceWith(body); drawn = "-"; await load(); } return r; });
        };
        m.append(button("bd-small", "수정", () => { if (body.isConnected) fix(); }), button("bd-small", "삭제", () => erase(ask, "댓글이 지워지고 되돌릴 수 없습니다.", p => rpc("delete_comment", { p_id: c.id, p_password: p }), () => { ask.replaceChildren(); load().catch(() => {}); }))); li.append(m, body, ask); return li;
      }));
    };
    at.fill();
  }

  // ───── 쓰기와 고치기 ─────
  let keep = null; const draft = () => { keep?.(); keep = null; };     // 다른 화면으로 갈 때 쓰던 글을 남겨 둠
  function edit(p) {
    ++turn; draft(); const old = p || drafts[kind] || {}, f = make("form", "bd-write"), [lt, title] = field("input", "제목", { cls: "wide", maxLength: 60, value: old.title || "" }), [ln, name] = field("input", "닉네임", { maxLength: 10, value: p ? p.nickname : old.name || myName, disabled: !!p }), [lp, pw] = passField(!p), [lb, text] = field("textarea", "내용", { cls: "wide", maxLength: 1000, rows: 7, placeholder: HINT[kind], value: old.body || "" }), say = sayLine(), tools = make("div", "bd-tools");
    f.append(make("h3", "", p ? "글 수정" : "글쓰기"), ln, lp, lt, lb, make("p", "bd-note", p ? "글을 쓸 때 정한 비밀번호를 적어 주세요." : "비밀번호는 나중에 수정하거나 삭제할 때 필요합니다. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요. 누구나 볼 수 있으니 이름, 학교, 전화번호는 적지 말아 주세요."), say, tools);
    tools.append(button("bd-line", "취소", () => p ? read(p.id) : list()), make("button", "bd-main", p ? "저장" : "등록")); if (!p) { const save = () => { drafts[kind] = { title: title.value, name: name.value, body: text.value }; }; f.oninput = save; keep = save; }
    onSend(f, say, [...(p ? [] : [[name, "닉네임을 적어 주세요."]]), [pw, "비밀번호를 적어 주세요."], [title, "제목을 적어 주세요."], [text, "내용을 적어 주세요."]], async () => {
      if (p) { const r = await rpc("edit_post", { p_id: p.id, p_password: pw.value, p_title: title.value, p_body: text.value }); if (r === "ok") { wrote++; full.delete(p.id); change(p.id, () => ({ title: oneLine(title.value) })); read(p.id); } return r; }
      myName = oneLine(name.value); const id = await rpc("add_post", { p_board: kind, p_title: title.value, p_nickname: myName, p_body: text.value, p_password: pw.value }); keep = null; delete drafts[kind]; find = { by: "title", word: "" };
      wrote++; if (shelf) { stock([{ id, board: kind, title: oneLine(title.value), nickname: myName, created_at: new Date().toISOString(), views: 0, replies: 0, notice: false, answer: null }, ...shelf.rows.filter(p => p.id !== id)]); shelf.at = 0; } list(0);   // 내 글을 바로 보여 주고 뒤에서 새로 받는다
    });
    box.replaceChildren(f); top(); (p ? title : name.value ? pw : name).focus({ preventScroll: true });
  }
  const was = place?.kind === kind ? place : null; place = null; page = was?.page || 0; if (was?.id) read(was.id); else list();
}
openBoard.warm = () => { if (!shelf || Date.now() - shelf.at > 60000) refresh().catch(() => {}); };   // 미리 받기 (room.js가 부른다)
return openBoard;
})();
