/* sw.js — guarda o app no aparelho e responde dali. Cada versão tem o seu próprio cofre. */
const V = 'poker-4e92ebfb0c', TUDO = ["./", "css/app.css", "css/instalado.css", "fonts/archivo.woff2", "manifest.webmanifest", "js/app.js", "js/bots.js", "js/core.js", "js/data.js", "js/ferramentas.js", "js/instalado.js", "js/mesa.js", "js/motor.js", "js/teoria.js", "js/treino.js", "js/worker.js", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/icone-mascara-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(TUDO.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('poker-') && k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'atualiza') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })) || fetch(r)));
});
