// 只缓存本游戏目录。按内容指纹换版，防止新旧入口混用。
const root = self.registration.scope,
  prefix = 'owlpost-' + root + '-',
  cacheName = prefix + '@revision@';
const assets = ['index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'].map(
  (x) => new URL(x, root).href,
);
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(assets))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((n) => n.startsWith(prefix) && n !== cacheName).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  u.search = '';
  u.hash = '';
  let key = u.href === root ? assets[0] : u.href;
  if (e.request.method !== 'GET' || !assets.includes(key)) return;
  const cached = () => caches.open(cacheName).then((c) => c.match(key));
  if (key === assets[0])
    e.respondWith(
      fetch(e.request)
        .then((res) => (res.ok ? res : cached().then((hit) => hit || res)))
        .catch(cached),
    );
  else e.respondWith(cached().then((hit) => hit || fetch(e.request)));
});
