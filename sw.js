// sw.js: la app abre sin conexión. Primero la red, para tener siempre la última versión; si no responde, la copia guardada.
// Comparte dominio con otras apps, así que solo toca sus propias cachés y se rehace sola si otra las borra.
const CACHE = 'kilo-v2', RAIZ = new URL('./', location).pathname;
const ARCHIVOS = ['./', 'index.html', 'app.css', 'motor.js', 'figuras.js', 'datos.js', 'ejercicios.js', 'plan.js', 'egipto.js', 'config.js', 'nube.js', 'entreno.js', 'app.js', 'manifest.json', 'egipcia-800.woff', 'fira-400.woff', 'fira-600.woff', 'logo.svg', 'logo-192.png', 'logo-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kilo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// 'no-cache' pregunta siempre a GitHub si hay versión nueva; si no, el navegador puede dar una de hasta 10 minutos antes
const deRed = async r => { const res = await (new URL(r.url).origin === location.origin ? fetch(r, { cache: 'no-cache' }) : fetch(r)); if (res.ok) { const c = await caches.open(CACHE); await c.put(r, res.clone()); } return res; };
const guardado = async r => (await caches.match(r, { ignoreSearch: true, cacheName: CACHE })) || (r.mode === 'navigate' ? caches.match(RAIZ, { cacheName: CACHE }) : undefined);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // La librería de Firebase tiene versión fija: se guarda una vez
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) { e.respondWith(guardado(r).then(c => c || deRed(r))); return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(RAIZ)) return;
  const red = deRed(r);
  // Con mala cobertura no se espera más de 3 segundos si hay copia
  e.respondWith(Promise.race([red, new Promise(ok => setTimeout(ok, 3000))]).catch(() => null).then(async x => x || (await guardado(r)) || red));
  e.waitUntil(red.catch(() => { }));
});
