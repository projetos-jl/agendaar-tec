// Service worker do AgendaAr Tec: rede primeiro (sempre pega a versão nova); o cache só serve se estiver sem internet ou com sinal muito ruim.
// Não mexe em nada fora do próprio site (Supabase etc.).
// IMPORTANTE: sempre que mudar o index.html, troque o número da versão abaixo (aat-v1 -> aat-v2 ...) e suba este arquivo junto.
const V = 'aat-v10';
const ASSETS = ['./', './index.html', './manifest.json', './logo-completa.png', './supabase.js', './qrcode.min.js', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});

async function redePrimeiro(req, chave) {
  const cache = await caches.open(V);
  const guardado = await cache.match(chave);
  const rede = fetch(req).then(res => { if (res.ok) cache.put(chave, res.clone()); return res; });
  rede.catch(() => {});
  if (!guardado) return rede;
  try {
    // com sinal ruim, depois de 5s usa a cópia guardada em vez de ficar travado
    return await Promise.race([rede, new Promise((_, rej) => setTimeout(rej, 5000))]);
  } catch (_e) {
    return guardado;
  }
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // a página abre igual com ?qr=... e ?pedido=...: guarda uma cópia só, do index.html
  e.respondWith(redePrimeiro(r, r.mode === 'navigate' ? './index.html' : r));
});
