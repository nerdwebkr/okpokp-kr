// 이달의 학생·이벤트 일정 창 (2027-01-02 사용자 "이달의 학생과 이벤트일정 관리자가 사진과 함께 폰트 등록할 수 있게")
// 창 제목을 두 번 누르고 관리자 비밀번호를 적으면 사진, 글, 글씨체를 등록하고 고치고 지운다. 글은 posts 표의 board가 month·event인 줄(supabase/boards.sql의 admin_save), 사진은 게시판과 같은 board_photos
// 등록한 것이 없으면 content.js의 STUDENT_OF_MONTH·EVENTS를 그대로 보여 준다. ⚠ 학생 이름과 사진은 학생과 보호자의 동의를 받은 다음에만
window.openPage = (() => {
"use strict";
const { call, make, button, field, onSend, sayLine, erase, why, admin, oneLine, editor, addBar, bodyOf, photosOf } = window.openBoard.tools;
const KIND = {
  month: { title: "학생 이름", label: "몇 월", ex: "예: 1월", hint: "칭찬이나 소개를 적어 주세요", add: "학생 등록하기" },
  event: { title: "이벤트 이름", label: "날짜", ex: "예: 1월 10일", hint: "이벤트 내용을 적어 주세요", add: "이벤트 등록하기" },
};
// 글씨체: [이름, 구글 글꼴, 굵기, 크기 맞춤]. 모두 누구나 쓸 수 있는 공개 글꼴이고, 쓰인 것만 그때 받는다
const FONTS = { base: ["기본", "", "", 1], myeongjo: ["명조", "Nanum Myeongjo", ":wght@400;700", 1], jua: ["둥근", "Jua", "", 1.04], dohyeon: ["반듯한", "Do Hyeon", "", 1.08], black: ["아주 굵은", "Black Han Sans", "", 1.04], gaegu: ["연필", "Gaegu", ":wght@400;700", 1.18], pen: ["손글씨", "Nanum Pen Script", "", 1.34] };
const SIZES = { s: ["작게", .88], m: ["보통", 1], l: ["크게", 1.28] }, got = new Set();
function need(name) { const f = FONTS[name]; if (!f[1] || got.has(name)) return; got.add(name); const l = make("link"); l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${f[1].replace(/ /g, "+")}${f[2]}&display=swap`; document.head.append(l); }
const lookOf = v => { const [f, s] = String(v || "").split("-"); return [FONTS[f] ? f : "base", SIZES[s] ? s : "m"]; };
function dress(e, [f, s]) { need(f); e.style.setProperty("--pf", FONTS[f][1] ? `"${FONTS[f][1]}"` : '"IBM Plex Sans KR"'); e.style.setProperty("--pz", (FONTS[f][3] * SIZES[s][1]).toFixed(3)); }

let rows = null, at = 0, asking = null; const drafts = {};            // select=*: boards.sql을 다시 실행하기 전에도 오류 없이 빈 목록이 온다
const load = force => !force && rows && Date.now() - at < 5000 ? Promise.resolve() : asking ||= call("posts?board=in.(month,event)&select=*&order=id.desc&limit=60").then(d => { rows = d.map(p => ({ ...p, open: true })); at = Date.now(); for (const p of rows) need(lookOf(p.look)[0]); }).finally(() => { asking = null; });

// empty = 등록한 것이 없을 때 그리는 함수, lock(true) = 쓰는 동안 바깥을 눌러도 안 닫히게
function open(root, kind, empty, lock) {
  const K = KIND[kind]; let drawn = "", writing = false; lock(false);
  const mine = () => (rows || []).filter(p => p.board === kind), fresh = () => load(true).catch(() => {}).then(() => { if (root.isConnected && !writing) draw(); });
  function card(p, _, all) {                                          // all = 같은 달 학생들. 몇 월은 줄 위에 한 번만
    const e = make("article", "pg-card"); dress(e, lookOf(p.look)); if (p.label && !all) e.append(make("p", "pg-label", p.label)); e.append(make("h3", "", p.title), bodyOf(p));
    if (admin.token) { const t = make("div", "pg-tools"), ask = make("div"); t.append(button("bd-line", "수정", () => edit(p)), button("bd-line", "삭제", () => erase(ask, "글과 사진이 지워지고 되돌릴 수 없습니다.", () => admin.act("post", p.id, "delete"), () => { rows = rows.filter(x => x.id !== p.id); draw(); }, true))); e.append(t, ask); } return e;
  }
  // 이달의 학생은 같은 달끼리 나란히 (2027-01-02 사용자 "1명이 아니라 2명, 3명도 등록할 수 있게끔"). 먼저 등록한 학생이 왼쪽, 새 달이 위
  function rowsOf(L) {
    if (kind !== "month") return L.map(p => card(p)); const by = new Map(); for (const p of L) { const k = (p.label || "").replace(/\s/g, "") || p.id; by.set(k, [p, ...by.get(k) || []]); }
    return [...by.values()].map(G => { const s = make("section", "pg-group"), r = make("div", "pg-row"); if (G[0].label) { const l = make("p", "pg-label", G[0].label); dress(l, lookOf(G[0].look)); s.append(l); } r.style.setProperty("--n", Math.min(3, G.length)); r.append(...G.map(card)); s.append(r); return s; });
  }
  function draw() {
    writing = false; lock(false); const L = mine(), sig = JSON.stringify([L, !!admin.token]); if (sig === drawn) return; drawn = sig;
    const list = make("div", "pg pg-" + kind), none = make("div"); if (!L.length) { empty(none); list.append(none); } else list.append(...rowsOf(L)); root.closest("#pal").style.setProperty("--many", Math.max(1, ...[...list.querySelectorAll(".pg-row")].map(r => r.children.length > 2 ? 3 : r.children.length)));
    if (!admin.token) { root.replaceChildren(list); return; }
    const box = make("div", "bd"), e = make("div", "bd-admin"); e.append(make("b", "", "관리자 모드"), button("bd-main", K.add, () => edit()), admin.off(draw)); box.append(e, list); root.replaceChildren(box);
  }
  async function edit(p) {
    writing = true; drawn = ""; lock(true); const old = p || drafts[kind] || {}, wait = make("div", "bd"); let had = [];
    if (p) { wait.append(make("p", "bd-empty", "불러오는 중…")); root.replaceChildren(wait); try { had = await photosOf(p); } catch (e) { if (root.isConnected) { wait.replaceChildren(make("p", "bd-empty", why(e)), button("bd-line", "뒤로가기", draw)); } return; } if (!root.isConnected) return; }
    const box = make("div", "bd"), f = make("form", "bd-write pg-form"), say = sayLine(), tools = make("div", "bd-tools"), part = make("div", "bd-field wide"); let look = lookOf(old.look);
    const [lt, title] = field("input", K.title, { maxLength: 60, value: old.title || "" }), [ll, label] = field("input", K.label, { maxLength: 20, value: old.label || "", placeholder: K.ex });
    const ed = editor(old.body || "", p ? had : old.photos || [], K.hint, () => save(), kind === "month"), save = () => { if (!p) drafts[kind] = { title: title.value, label: label.value, look: look.join("-"), ...ed.get() }; };
    const pick = (name, all, i, style) => { const w = make("div", "bd-field wide"), g = make("div", "pg-picks"); g.setAttribute("role", "group"); g.setAttribute("aria-label", name); for (const k in all) { const b = button("bd-line", all[k][0], () => { look[i] = k; paint(); save(); }); b.dataset.k = k; b.dataset.i = i; style?.(b, k); g.append(b); } w.append(make("span", "", name), g); return w; };
    const paint = () => { dress(f, look); f.querySelectorAll(".pg-picks button").forEach(b => b.setAttribute("aria-pressed", look[b.dataset.i] === b.dataset.k)); ed.fit(); };
    part.append(make("span", "", "사진과 내용"), addBar(ed, say, f), ed.box); if (kind === "month") ll.append(make("small", "", "같은 달로 등록한 학생은 나란히 보입니다."));
    tools.append(button("bd-line", "취소", draw), make("button", "bd-main", p ? "저장" : "등록")); f.append(make("h3", "", p ? "수정" : K.add.replace("하기", "")), lt, ll, pick("글씨체", FONTS, 0, (b, k) => { need(k); if (FONTS[k][1]) b.style.fontFamily = `"${FONTS[k][1]}"`; b.style.fontSize = Math.round(16 * FONTS[k][3]) + "px"; }), pick("글씨 크기", SIZES, 1), part, say, tools); f.oninput = save;
    onSend(f, say, [[title, K.title + "을 적어 주세요."], [{ get value() { return ed.get().body; }, focus: ed.focus }, "사진이나 내용을 넣어 주세요."]], async () => {
      const { body, photos } = ed.get(); if (body.length > 1000) { say.textContent = `내용은 1000자까지 적을 수 있습니다. 지금 ${body.length}자입니다.`; return; } say.textContent = "올리는 중…";
      try { await admin.rpc("admin_save", { p_board: kind, p_title: oneLine(title.value), p_body: body, p_label: oneLine(label.value), p_look: look.join("-"), p_photos: JSON.stringify(photos.map(x => x.id || x.data)), ...(p && { p_id: p.id }) }, 90000); }
      catch (e) { if (e.status === 404 || e.info?.code === "PGRST202") { say.textContent = "Supabase에서 boards.sql을 한 번 더 실행해야 등록할 수 있습니다."; return; } throw e; }
      if (!p) delete drafts[kind]; writing = false; at = 0; if (asking) await asking.catch(() => {}); await load(true).catch(() => {}); if (root.isConnected) draw();
    });
    box.append(f); root.replaceChildren(box); paint(); (root.closest("#palB") || root).scrollTop = 0; title.focus({ preventScroll: true });
  }
  admin.knock = () => admin.ask(() => { if (!(writing && admin.token)) draw(); });
  if (rows) draw(); else root.replaceChildren(make("p", "empty", "불러오는 중…"));
  load().then(() => { if (root.isConnected && !writing) draw(); }).catch(() => { if (root.isConnected && !rows) { rows = []; at = 0; draw(); rows = null; } });   // 못 받으면 적어 둔 것이라도
}
return Object.assign(open, { warm: () => { load().catch(() => {}); } });
})();
