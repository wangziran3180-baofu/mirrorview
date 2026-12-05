/* 面镜 MirrorView Service Worker
   策略：应用壳预缓存（秒开+离线）；voices/*.mp3 按需 cache-first（129MB 资产不预灌）；
   导航 network-first 兜底离线；静态资源 stale-while-revalidate。版本更新自动清旧缓存。 */
const VERSION = "mirrorview-v37-10";
const SHELL_CACHE = VERSION + "-shell";
const AUDIO_CACHE = VERSION + "-audio";
const STATIC_CACHE = VERSION + "-static";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./icons/icon-maskable-512.png",
  "./libs/pdf.min.js",
  "./libs/pdf.worker.min.js",
  "./libs/mammoth.browser.min.js"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(SHELL_CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 导航：网络优先，断网回退缓存壳。
     v37.3：仅 ok 响应才回填/交付——隧道 530/1016 错误页若被当壳缓存，会毁掉离线兜底并让用户反复看到错误页 */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        if (!res.ok) throw new Error("bad status");
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put("./index.html", copy)).catch(() => {});
        return res;
      }).catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  /* v37.3：版本核对（sw.js 含 ?upd= 查询）直通网络、不缓存——
     SWR 旧缓存会让离线/死链页面读到过期 VERSION，挂出永远刷不掉的假更新横幅 */
  if (/\/sw\.js$/.test(url.pathname)) {
    e.respondWith(fetch(req));
    return;
  }

  /* 情感语音资产：缓存优先，首次播放后离线可用 */
  if (/\/voices\/.+\.mp3$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(AUDIO_CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  /* v37.1：大模型资产（onnx/wasm/大 tokenizer）缓存优先、miss 直通不 clone 回填——
     118MB 单流 clone 回填在 SW 里产生无界 tee 缓冲，弱网易停滞；
     改由应用侧分块断点下载后主动写缓存，SW 只负责命中交付与离线兜底 */
  if (/\/libs\/(models\/.+\.onnx|ort\/.+\.wasm|models\/.+\/tokenizer\.json)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }

  /* 其余同源静态：stale-while-revalidate */
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});