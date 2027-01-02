// 인터넷이 끊겼을 때만 일하는 도우미. 평소에는 늘 인터넷에서 새로 받으므로 사이트 수정이 늦게 보이는 일이 없다.
// 2026-12-28 사용자 "인터넷 끊겼을 때도 스폰지밥 게임으로" → offline.html과 스폰지밥 게임 파일(약 3.3MB)만 저장한다.
// offline.html을 고치거나 게임 파일을 더하고 뺄 때는 BOX 이름의 숫자를 올린다.
const BOX = "okpokp-offline-v16", PAGE = "/offline.html";
const FILES = [PAGE,
  "/sponge-animal-angler.png",
  "/sponge-animal-clown.jpg",
  "/sponge-animal-dumbo.jpg",
  "/sponge-animal-grenadier.jpg",
  "/sponge-animal-hatchet.png",
  "/sponge-animal-isopod-new.jpg",
  "/sponge-animal-lantern.png",
  "/sponge-animal-puffer.jpg",
  "/sponge-animal-tang.jpg",
  "/sponge-animal-vampire.jpg",
  "/sponge-animal-viper.png",
  "/sponge-animal-moorish.webp",
  "/sponge-animal-lionfish.webp",
  "/sponge-animal-turtle.webp",
  "/sponge-animal-barracuda.webp",
  "/sponge-animal-nautilus.webp",
  "/sponge-animal-mola.webp",
  "/sponge-animal-cookie.webp",
  "/sponge-animal-swordfish.webp",
  "/sponge-animal-seapig.webp",
  "/sponge-animal-tripod.webp",
  "/sponge-animal-frilled.webp",
  "/sponge-animal-goblin.webp",
  "/sponge-coral-source-1.webp",
  "/sponge-coral-source-2.webp",
  "/sponge-game.css",
  "/sponge-game.js",
  "/sponge-net-reference.webp",
  "/sponge-obstacle-marlin.png",
  "/sponge-obstacle-orca.jpg",
  "/sponge-obstacle-shark.jpg",
  "/sponge-photo-credits.html",
  "/sponge-gameover.png",
  "/sponge-hearts.png",
  "/sponge-medals.png",
  "/sponge-pixel.woff2",
  "/sponge-questions.js",
  "/sponge-rank.js",
  "/sponge-run-bg.webp",
  "/sponge-run-player.webp",
  "/sponge-species-info.json",
  "/sponge-species.js",
];
// 서버가 /offline.html을 /offline으로 넘겨 주는 경우, 넘겨받은 응답은 화면으로 못 쓰므로 새 응답으로 다시 담는다
const keep = async (path, res) => { if (res.status === 200) await (await caches.open(BOX)).put(path, new Response(await res.blob(), { headers: { "Content-Type": res.headers.get("Content-Type") || "" } })); };
const saved = async path => (await caches.open(BOX)).match(path);
self.addEventListener("install", e => e.waitUntil((async () => {
  const left = [...FILES], work = async () => { for (let p; (p = left.shift());) { const r = await fetch(p, { cache: "no-cache" }); if (!r.ok) throw new Error(p); await keep(p, r); } };
  await Promise.all([work(), work(), work()]);                       // 세 개씩만 받아서 화면 그림 받는 것을 방해하지 않게
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("okpokp-offline-") && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const mine = FILES.includes(u.pathname);
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(async () => (mine && await saved(u.pathname)) || (await saved(PAGE)) || Response.error()));
  else if (mine) e.respondWith(fetch(e.request).then(r => { e.waitUntil(keep(u.pathname, r.clone())); return r; }).catch(async () => (await saved(u.pathname)) || Response.error()));
});
