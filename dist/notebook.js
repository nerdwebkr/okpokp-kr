// 친구들 그림 공책 (2027-01-02 사용자 "심슨을 누르면 공책이 먼저 뜨고, 그 공책을 누르면 친구들의 그림들이 한 페이지에 4개 정도 … 클릭하면 확대 … 그림 그리기 버튼 누르면 지금의 그림 그리는 판")
// 표지 → 펼친 공책(4장씩) → 누르면 크게. 그림은 그림판(paint.js)의 "공책에 올리기"로 들어온다. 표와 함수는 supabase/boards.sql의 doodles
window.openNotebook = (() => {
"use strict";
const { call, rpc, make, button, why, day, erase, admin } = window.openBoard.tools, { zoom, SAFE } = window.boardPics, SIZE = 4;
let all = null, asking = null; const pics = new Map();                // all = 그림 목록(최신순), pics = 받아 둔 그림
const load = () => asking ||= call("doodles?select=id,nickname,created_at&order=id.desc&limit=1000").then(d => { all = d; }).finally(() => { asking = null; });
async function fetchPics(list) { const need = list.filter(x => !pics.has(x.id)).map(x => x.id); if (need.length) for (const x of await call(`doodles?id=in.(${need.join()})&select=id,data`, null, 20000)) if (SAFE.test(x.data)) pics.set(x.id, x.data); }
const rings = (cls, n) => { const e = make("span", "nb-rings " + cls); e.setAttribute("aria-hidden", "true"); for (let i = 0; i < n; i++) e.append(make("i")); return e; };
const calm = matchMedia("(prefers-reduced-motion:reduce)");

// 종이 한 장이 책등을 축으로 넘어간다 (2027-01-02 사용자 "눌렀을 때 공책이 넘어가는 애니메이션"). 진짜 공책 위에 잠깐 얹었다가 다 넘어가면 치운다
// front·back = 넘어가는 장의 앞뒤, flat = 그동안 그대로 보일 옆 장, away = 다음 장으로(오른쪽→왼쪽), from = 표지에서 펼칠 때 표지가 있던 자리(여기서 커지며 펼쳐진다)
function flip(book, { front, back, flat, away = true, from, ms }) {
  const fly = make("div", "nb-fly"), leaf = make("div", "nb-leaf"), spine = make("div", "nb-spine"), b = book.getBoundingClientRect(), half = b.width / 2, ease = "cubic-bezier(.45,.05,.3,1)", time = { duration: ms, easing: ease, fill: "both" };
  fly.inert = true; front.classList.add("front"); back.classList.add("back"); leaf.append(front, back); if (flat) { flat.classList.add("flat"); fly.append(flat); }
  const under = from && make("div", "nb-page r"), ring = rings("side", 17); spine.append(ring); if (under) fly.append(under); fly.append(leaf, spine); book.append(fly); fly.style.setProperty("--ms", ms + "ms");
  const end = { left: half + "px", top: "0px", width: half + "px", height: b.height + "px" };
  if (from) { const start = { left: from.left - b.left + "px", top: from.top - b.top + "px", width: from.width + "px", height: from.height + "px" }; for (const e of [under, leaf, spine]) e.animate([start, end], time); } else for (const e of [leaf, spine]) Object.assign(e.style, end);
  const turn = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }]; if (!away) turn.reverse();
  return leaf.animate(turn, time).finished.catch(() => {}).then(() => fly.remove());
}

function open(root, from) {
  let page = 0, turn = 0; load().catch(() => {});
  function cover() {                                                 // 공책만 보인다 (2027-01-02 사용자 "심슨 공책만 나오게 해줘. 배경이나 글씨 빼고"). 바깥을 누르거나 Esc로 닫는다
    const b = button("nb-cover", null, () => { const r = b.parentNode.getBoundingClientRect(); pages({ left: r.left + b.offsetLeft, top: r.top + b.offsetTop, width: b.offsetWidth, height: b.offsetHeight }, img); }), img = make("img"); img.src = "notebook-cover.webp?v=20270102-02"; img.alt = ""; img.width = 880; img.height = 1240; b.setAttribute("aria-label", "공책 펼치기"); b.append(img, rings("side", 17));
    const box = make("div", "nb first"); box.append(b); root.replaceChildren(box); setTimeout(() => { if (b.isConnected) b.focus({ preventScroll: true }); });
  }
  function pages(at, img) {                                         // at = 표지가 있던 자리, img = 표지 그림
    const box = make("div", "nb"), book = make("div", "nb-book"), left = make("div", "nb-page l"), right = make("div", "nb-page r"), foot = make("div", "nb-foot"), count = make("span"), prev = button("nb-turn", "‹", () => go(page - 1)), next = button("nb-turn", "›", () => go(page + 1));
    prev.setAttribute("aria-label", "앞 장"); next.setAttribute("aria-label", "다음 장"); count.setAttribute("role", "status"); book.append(left, rings("mid", 17), right);
    const nav = make("div", "nb-nav"); nav.append(prev, count, next); foot.append(nav, button("line-btn", "그림 그리기", () => { location.hash = "doodle"; })); box.append(book, foot); box.classList.toggle("opening", !!at && !calm.matches); root.replaceChildren(box);
    if (at) { document.getElementById("palX").focus({ preventScroll: true }); if (!calm.matches) { flip(book, { front: img, back: make("div", "nb-page l"), from: at, ms: 950 }).then(() => { box.classList.remove("opening"); box.classList.add("opened"); }); } }
    const note = text => { left.replaceChildren(make("p", "nb-note", text)); right.replaceChildren(); };
    const fail = e => note(e.status === 404 || e.info?.code === "42P01" ? "공책을 준비하고 있습니다." : why(e));
    async function go(to) {
      const mine = ++turn, was = page, last = Math.max(0, Math.ceil(all.length / SIZE) - 1); page = Math.max(0, Math.min(last, to)); count.textContent = `${page + 1} / ${last + 1}`; prev.disabled = !page; next.disabled = page >= last;
      if (!all.length) { note("아직 그림이 없습니다. 첫 그림을 그려 주세요."); return; }
      const part = all.slice(page * SIZE, page * SIZE + SIZE); try { await fetchPics(part); } catch (e) { if (mine === turn) fail(e); return; }
      const cards = part.map(x => {
        const b = button("nb-pic", null, () => look(x)), f = make("span", "nb-frame"), src = pics.get(x.id); b.disabled = !src; b.setAttribute("aria-label", `${x.nickname}의 그림 크게 보기`); b.append(f, make("small", "", x.nickname)); if (src) { const img = make("img"); img.src = src; img.alt = ""; f.append(img); } return b;
      }); await Promise.all(cards.map(b => b.querySelector("img")?.decode().catch(() => {}))); if (mine !== turn) return;
      book.querySelector(".nb-fly.leafing")?.remove(); if (page !== was) box.classList.remove("opened"); const old = page !== was && left.querySelector(".nb-pic") && !calm.matches && [left.cloneNode(true), right.cloneNode(true)];
      left.replaceChildren(...cards.slice(0, 2)); right.replaceChildren(...cards.slice(2));
      if (old) { const away = page > was; flip(book, { front: away ? old[1] : right.cloneNode(true), back: away ? left.cloneNode(true) : old[0], flat: old[away ? 0 : 1], away, ms: 700 }); book.lastChild.classList.add("leafing"); }
      fetchPics(all.slice((page + 1) * SIZE, (page + 2) * SIZE)).catch(() => {});   // 다음 장을 미리
    }
    function look(x) {
      const bar = make("div", "zoom-foot bd"), ask = make("div"), line = make("p"); line.append(make("b", "", x.nickname), " ", day(x.created_at)); let close;
      const gone = () => { pics.delete(x.id); all = all.filter(y => y.id !== x.id); close(); go(page); };
      bar.append(line, button("bd-line", "삭제", () => erase(ask, "그림이 지워지고 되돌릴 수 없습니다.", pw => admin.token ? admin.act("doodle", x.id, "delete") : rpc("delete_doodle", { p_id: x.id, p_password: pw }), gone, !!admin.token)), ask); close = zoom(pics.get(x.id), `${x.nickname}의 그림`, bar);
    }
    note("불러오는 중…"); prev.disabled = next.disabled = true; (all && !asking ? Promise.resolve() : load()).then(() => { if (box.isConnected) go(0); }).catch(e => { if (box.isConnected) fail(e); });
  }
  admin.knock = () => admin.ask(() => {}); if (from === "doodle") pages(); else cover();
}
return Object.assign(open, { fresh: () => { all = null; } });
})();
