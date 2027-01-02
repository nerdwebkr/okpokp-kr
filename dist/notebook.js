// 친구들 그림 공책 (2027-01-02 사용자 "심슨을 누르면 공책이 먼저 뜨고, 그 공책을 누르면 친구들의 그림들이 한 페이지에 4개 정도 … 클릭하면 확대 … 그림 그리기 버튼 누르면 지금의 그림 그리는 판")
// 표지 → 펼친 공책(4장씩) → 누르면 크게. 그림은 그림판(paint.js)의 "공책에 올리기"로 들어온다. 표와 함수는 supabase/boards.sql의 doodles
window.openNotebook = (() => {
"use strict";
const { call, rpc, make, button, why, day, erase, admin } = window.openBoard.tools, { zoom, SAFE } = window.boardPics;
// all = 그림 목록(최신순), at = 받은 때, pics = 받아 둔 그림. 목록은 교실에 들어올 때, 그림은 표지가 뜰 때 미리 받고, 한 장씩 오는 대로 보인다
let all = null, at = 0, asking = null; const pics = new Map(), coming = new Map();
const load = () => all && Date.now() - at < 5000 ? Promise.resolve() : asking ||= call("doodles?select=id,nickname,created_at&order=id.desc&limit=1000").then(d => { all = d; at = Date.now(); }).finally(() => { asking = null; });
function fetchPic(id) {
  if (pics.has(id)) return Promise.resolve(); if (!coming.has(id)) coming.set(id, call(`doodles?id=eq.${id}&select=id,data`, null, 20000, { keep: true }).then(d => { if (!d[0] || !SAFE.test(d[0].data)) throw new Error("그림 없음"); pics.set(id, d[0].data); }).finally(() => coming.delete(id))); return coming.get(id);
}
const ahead = list => { for (const x of list) fetchPic(x.id).catch(() => {}); };
const rings = (n = 17) => { const e = make("span", "nb-rings"); e.setAttribute("aria-hidden", "true"); for (let i = 0; i < n; i++) e.append(make("i")); return e; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), one = matchMedia("(max-width:600px),(max-height:480px)");   // one = 휴대폰: 한 쪽만 띄우고 그 안에 네 개 (2027-01-02 사용자 "모바일에선 두 페이지가 아니라 한페이지만 띄운채로"). notebook.css의 @media와 같은 값
const many = () => one.matches ? 4 : 8;                               // 한 쪽에 네 개씩 (같은 날 사용자 "한 페이지 안에 두 장이 올라가는데 4장이 올라가게"). 컴퓨터는 두 쪽이라 여덟 개
const arrow = (d, label, act) => { const b = button("nb-turn", null, act); b.innerHTML = `<svg viewBox="0 0 44 72" aria-hidden="true"><path d="${d}"/></svg>`; b.setAttribute("aria-label", label); return b; };

// 종이 한 장이 책등을 축으로 넘어간다 (2027-01-02 사용자 "눌렀을 때 공책이 넘어가는 애니메이션"). 진짜 공책 위에 잠깐 얹었다가 다 넘어가면 치운다
// front·back = 넘어가는 장의 앞뒤, flat = 그동안 그대로 보일 옆 장, away = 다음 장으로(오른쪽→왼쪽), from = 표지에서 펼칠 때 표지가 있던 자리(여기서 커지며 펼쳐진다)
function flip(book, { front, back, flat, away = true, from, ms }) {
  const fly = make("div", "nb-fly"), leaf = make("div", "nb-leaf"), spine = make("div", "nb-spine"), b = book.getBoundingClientRect(), solo = book.classList.contains("one"), half = solo ? 0 : b.width / 2, wide = b.width - half, ease = "cubic-bezier(.45,.05,.3,1)", time = { duration: ms, easing: ease, fill: "both" };
  fly.inert = true; front.classList.add("front"); back.classList.add("back"); leaf.append(front, back); if (flat) { flat.classList.add("flat"); fly.append(flat); }
  const under = from && make("div", "nb-page r"); spine.append(rings()); if (under) fly.append(under); fly.append(leaf, spine); book.append(fly); fly.style.setProperty("--ms", ms + "ms");
  const end = { left: half + "px", top: "0px", width: wide + "px", height: b.height + "px" };
  if (from) { const start = { left: from.left - b.left + "px", top: from.top - b.top + "px", width: from.width + "px", height: from.height + "px" }; for (const e of [under, leaf, spine]) e.animate([start, end], time); } else for (const e of [leaf, spine]) Object.assign(e.style, end);
  const turn = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }]; const fade = [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }]; if (!away) { turn.reverse(); fade.reverse(); }
  if (solo) back.animate(fade, time);                                  // 한 쪽만 보일 때는 넘어간 장이 놓일 옆 쪽이 없으니 넘어가면서 사라진다
  return leaf.animate(turn, time).finished.catch(() => {}).then(() => fly.remove());
}

function open(root, from) {
  let page = 0, turn = 0; load().then(() => ahead(all.slice(0, many()))).catch(() => {});
  function cover() {                                                 // 공책만 보인다 (2027-01-02 사용자 "심슨 공책만 나오게 해줘. 배경이나 글씨 빼고"). 바깥을 누르거나 Esc로 닫는다
    const b = button("nb-cover", null, () => { const r = b.parentNode.getBoundingClientRect(); pages({ left: r.left + b.offsetLeft, top: r.top + b.offsetTop, width: b.offsetWidth, height: b.offsetHeight }, img); }), img = make("img"); img.src = "notebook-cover.webp?v=20270102-02"; img.alt = ""; img.width = 880; img.height = 1240; b.setAttribute("aria-label", "공책 펼치기"); b.append(img, rings());
    const box = make("div", "nb first"); box.append(b); root.replaceChildren(box); setTimeout(() => { if (b.isConnected) b.focus({ preventScroll: true }); });
  }
  function pages(at, img) {                                         // at = 표지가 있던 자리, img = 표지 그림
    const solo = one.matches, SIZE = many(), box = make("div", "nb"), row = make("div", "nb-row"), book = make("div", solo ? "nb-book one" : "nb-book"), left = solo ? null : make("div", "nb-page l"), right = make("div", "nb-page r"), first = left || right, foot = make("div", "nb-foot"), count = make("span"), prev = arrow("M29 14L15 36L29 58", "앞 장", () => go(page - 1)), next = arrow("M15 14L29 36L15 58", "다음 장", () => go(page + 1));
    count.setAttribute("role", "status"); if (left) book.append(left); book.append(right, rings()); book.tabIndex = -1; row.append(prev, book, next); foot.append(count, button("line-btn", "그림 그리기", () => { location.hash = "doodle"; })); box.append(row, foot); box.classList.toggle("opening", !!at && !calm.matches); root.replaceChildren(box);
    one.addEventListener("change", () => { if (box.isConnected) { turn++; page = Math.floor(page * SIZE / many()); pages(); } }, { once: true });   // 휴대폰을 돌리면 그 모양에 맞게 다시
    if (at) { book.focus({ preventScroll: true }); if (!calm.matches) flip(book, { front: img, back: make("div", "nb-page l"), from: at, ms: 700 }).then(() => { box.classList.remove("opening"); box.classList.add("opened"); }); }
    const fill = cards => { left?.replaceChildren(...cards.slice(0, 4)); right.replaceChildren(...cards.slice(left ? 4 : 0)); }, note = text => { right.replaceChildren(); first.replaceChildren(make("p", "nb-note", text)); };
    const fail = e => note(e.status === 404 || e.info?.code === "42P01" ? "공책을 준비하고 있습니다." : why(e));
    const put = x => { for (const b of book.querySelectorAll(`.nb-pic[data-id="${x.id}"]`)) { if (b.querySelector("img")) continue; const img = make("img"); img.src = pics.get(x.id); img.alt = ""; b.firstChild.replaceChildren(img); b.disabled = false; } };   // 넘어가는 중인 종이에도
    let drawn = "";
    async function go(to) {
      const mine = ++turn, was = page, last = Math.max(0, Math.ceil(all.length / SIZE) - 1); page = Math.max(0, Math.min(last, to)); count.textContent = `${page + 1} / ${last + 1}`; prev.disabled = !page; next.disabled = page >= last;
      if (!all.length) { note("아직 그림이 없습니다. 첫 그림을 그려 주세요."); return; }
      const part = all.slice(page * SIZE, page * SIZE + SIZE); drawn = JSON.stringify(all.map(x => x.id));
      const cards = part.map(x => {
        const b = button("nb-pic", null, () => look(x)), f = make("span", "nb-frame"), src = pics.get(x.id); b.disabled = !src; b.dataset.id = x.id; b.setAttribute("aria-label", `${x.nickname}의 그림 크게 보기`); b.append(f, make("small", "", x.nickname)); if (src) { const img = make("img"); img.src = src; img.alt = ""; f.append(img); } else f.append(make("span", "nb-wait")); return b;
      }); await Promise.race([Promise.all(cards.map(b => b.querySelector("img")?.decode().catch(() => {}))), new Promise(r => setTimeout(r, 150))]); if (mine !== turn) return;
      book.querySelector(".nb-fly.leafing")?.remove(); if (page !== was) box.classList.remove("opened"); const away = page > was, old = page !== was && first.querySelector(".nb-pic") && !calm.matches && [left?.cloneNode(true), right.cloneNode(true)];
      fill(cards);
      if (old) {
        const back = solo ? make("div", "nb-page l") : away ? left.cloneNode(true) : old[0], flat = away ? old[0] : old[1];
        flip(book, { front: away ? old[1] : right.cloneNode(true), back, flat, away, ms: 700 }); book.lastChild.classList.add("leafing");
      }
      await Promise.all(part.map(x => fetchPic(x.id).then(() => put(x), () => { for (const b of book.querySelectorAll(`.nb-pic[data-id="${x.id}"] .nb-wait`)) b.textContent = "불러오지 못했습니다."; })));
      if (mine === turn) ahead(all.slice((page + 1) * SIZE, (page + 2) * SIZE));   // 다음 장을 미리
    }
    function look(x) {
      const bar = make("div", "zoom-foot bd"), ask = make("div"), line = make("p"); line.append(make("b", "", x.nickname), " ", day(x.created_at)); let close;
      const gone = () => { pics.delete(x.id); all = all.filter(y => y.id !== x.id); close(); go(page); };
      bar.append(line, button("bd-line", "삭제", () => erase(ask, "그림이 지워지고 되돌릴 수 없습니다.", pw => admin.token ? admin.act("doodle", x.id, "delete") : rpc("delete_doodle", { p_id: x.id, p_password: pw }), gone, !!admin.token)), ask); close = zoom(pics.get(x.id), `${x.nickname}의 그림`, bar);
    }
    prev.disabled = next.disabled = true; if (all) go(page); else note("불러오는 중…");   // 받아 둔 목록이 있으면 바로, 새것이 다르면 다시
    load().then(() => { if (box.isConnected && drawn !== JSON.stringify(all.map(x => x.id))) go(page); }).catch(e => { if (box.isConnected && !all) fail(e); });
  }
  admin.knock = () => admin.ask(() => {});                             // 제목 "심슨의 공책"을 두 번 누르면 관리자
  if (from === "doodle") pages(); else cover();
}
return Object.assign(open, { fresh: () => { at = 0; }, warm: () => { load().catch(() => {}); } });
})();
