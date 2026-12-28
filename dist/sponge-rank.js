// 2026-12-28 사용자 "supabase 랭킹 붙여주고": 바닷속 수학 달리기 랭킹. 게임이 끝나면 sponge-game.js가 mount(자리, 점수)를 부른다.
// 켜는 법: ① Supabase SQL Editor에서 supabase/game_scores.sql 실행 ② 아래 DB에 주소와 공개용(publishable) 키 넣기 ③ index.html·offline.html의 쿼리 버전 올리기
// 공개용 키는 사이트에 보여도 되는 키다. secret / service_role 키는 절대 넣지 않는다.
(() => {
  "use strict";
  const DB = { url: "https://icdrjqwpnrdvaqvewrcf.supabase.co", key: "sb_publishable_nKGKxqjPmQ1tPUdgWsbCHA_qjt9BDgn" };   // 예) url: "https://abcd.supabase.co", key: "sb_publishable_..."
  const NAME = "okpokp_undersea_nickname_v1";
  // 게임마다 순위표 하나씩 (table·rpc는 Supabase 이름). dodge = 별 피하기(friends.js), supabase/boards.sql을 실행하기 전에는 이 기기 랭킹만 나온다
  const GAMES = {
    undersea: { table: "game_scores", rpc: "submit_score", local: "okpokp_undersea_rank_v1", waiting: "okpokp_undersea_rank_waiting_v1" },
    dodge: { table: "dodge_scores", rpc: "submit_dodge_score", local: "okpokp_dodge_rank_v1", waiting: "okpokp_dodge_rank_waiting_v1" },
  };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const ready = () => !!(DB.url && DB.key);
  const PAGE = 10;                                                    // 한 쪽에 10등씩 (2026-12-29 사용자)
  async function api(path, body) {                                    // 읽을 때는 전체 몇 명인지(total)도 같이 받는다
    const r = await fetch(DB.url + "/rest/v1/" + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000),
      headers: { apikey: DB.key, ...(body ? { "Content-Type": "application/json" } : { Prefer: "count=exact" }) } });
    if (!r.ok) throw Object.assign(new Error("랭킹 서버 " + r.status), { status: r.status });
    const data = await r.json(); return body ? data : { list: data, total: Number((r.headers.get("Content-Range") || "").split("/")[1]) || data.length };
  }
  const submit = async (G, nickname, score) => { const r = await api("rpc/" + G.rpc, { p_nickname: nickname, p_score: score }); return Array.isArray(r) ? r[0] : r; };
  function addLocal(G, nickname, score) {                               // 같은 닉네임은 가장 높은 기록 하나만
    const L = load(G.local, []), me = L.find(x => x.nickname === nickname);
    if (me) me.score = Math.max(me.score, score); else L.push({ nickname, score });
    L.sort((a, b) => b.score - a.score); save(G.local, L.slice(0, 100)); return L.findIndex(x => x.nickname === nickname) + 1;
  }
  // 인터넷이 끊긴 채로 등록한 점수는 모아 두었다가 다시 연결되면 올린다
  let sending = false;
  async function flush() {
    if (sending || !ready() || !navigator.onLine) return; sending = true;
    try { for (const G of Object.values(GAMES)) for (const [nickname, score] of Object.entries(load(G.waiting, {}))) {
      try { await submit(G, nickname, score); } catch (e) { if (!(e.status >= 400 && e.status < 500)) break; }   // 연결 문제면 다음에 다시, 서버가 거절한 점수는 버림
      const now = load(G.waiting, {}); if (now[nickname] === score) { delete now[nickname]; save(G.waiting, now); }
    } } finally { sending = false; }
  }
  async function add(G, nickname, score) {
    const place = addLocal(G, nickname, score);
    if (!ready()) return { place, where: "이 기기" };
    try { if (!navigator.onLine) throw new Error("offline"); return { place: (await submit(G, nickname, score)).place, where: "전체" }; }
    catch (e) {
      if (e.status === 404) return { place, where: "이 기기" };         // 순위표가 아직 안 만들어짐
      if (e.status) throw e;                                          // 서버가 대답은 했는데 거절 → 화면에 실패로 알림
      const w = load(G.waiting, {}); w[nickname] = Math.max(w[nickname] || 0, score); save(G.waiting, w); return { where: "대기" };
    }
  }
  async function top(G, page) {
    if (ready() && navigator.onLine) try { return { title: "전체 랭킹", ...await api(`${G.table}?select=nickname,score&order=score.desc,updated_at.asc&limit=${PAGE}&offset=${page * PAGE}`) }; } catch {}
    const L = load(G.local, []); return { title: "이 기기 랭킹", list: L.slice(page * PAGE, (page + 1) * PAGE), total: L.length };
  }
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function mount(root, score, game = "undersea") {
    const G = GAMES[game];
    const box = make("div"), form = make("form", "sg-rank-form"), input = make("input"), button = make("button", "sg-rank-save", "랭킹 등록"), say = make("p", "sg-rank-say"), title = make("h3", "", "랭킹"), list = make("ol", "sg-rank-list"), pager = make("nav", "sg-rank-pages"); let ask = 0;
    input.maxLength = 10; input.placeholder = "닉네임 (10자까지)"; input.setAttribute("aria-label", "닉네임"); input.autocomplete = "off"; input.value = load(NAME, ""); say.setAttribute("role", "status");
    form.append(input, button); if (score > 0) box.append(form); pager.setAttribute("aria-label", "랭킹 쪽"); box.append(say, title, list, pager); root.replaceChildren(box); root.hidden = false;
    async function show(me, page = 0) {
      const mine = ++ask; if (!list.children.length) list.append(make("li", "sg-rank-empty", "불러오는 중…"));
      const t = await top(G, page); if (mine !== ask) return;            // 쪽을 빨리 넘기면 마지막에 누른 쪽만 보인다
      title.textContent = t.title; list.replaceChildren(); list.start = page * PAGE + 1;
      if (!t.list.length) list.append(make("li", "sg-rank-empty", "아직 기록이 없어. 첫 번째로 등록해 봐!"));
      t.list.forEach((x, i) => {                                      // 1~3등은 숫자가 든 금·은·동메달
        const n = page * PAGE + i + 1, li = make("li", x.nickname === me ? "me" : ""); li.append(make("b", n < 4 ? "medal m" + n : "", n), make("span", "", x.nickname), make("em", "", Number(x.score).toLocaleString("ko-KR") + "점")); list.append(li);
      });
      const pages = Math.ceil(t.total / PAGE), from = Math.max(0, Math.min(page - 2, pages - 5)); pager.replaceChildren(); if (pages < 2) return;
      const go = (text, to, label) => { const b = make("button", "", text); b.type = "button"; b.setAttribute("aria-label", label); if (to === page) b.setAttribute("aria-current", "page"); b.disabled = to < 0 || to >= pages; b.addEventListener("click", () => show(me, to)); pager.append(b); };
      go("◀", page - 1, "앞 쪽"); for (let p = from; p < Math.min(pages, from + 5); p++) go(p + 1, p, p + 1 + "쪽"); go("▶", page + 1, "다음 쪽");
    }
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (button.disabled) return;
      const name = input.value.replace(/\s+/g, " ").trim(); if (!name) { say.textContent = "닉네임을 적어 줘."; input.focus(); return; }
      button.disabled = true; say.textContent = "등록하는 중…";
      try {
        const r = await add(G, name, score); save(NAME, name); form.remove();
        say.textContent = r.where === "대기" ? "인터넷이 다시 연결되면 전체 랭킹에 올릴게." : `${r.where} 랭킹 ${r.place}위!`; await show(name, r.place ? Math.floor((r.place - 1) / PAGE) : 0);   // 내 이름이 있는 쪽을 보여 준다
      } catch { say.textContent = "등록하지 못했어. 잠시 뒤에 다시 눌러 줘."; button.disabled = false; }
    });
    show(load(NAME, ""));
  }
  addEventListener("online", flush); flush();
  window.spongeRank = { mount, db: DB };
})();
