// Garde l'app dans l'appareil, pour le mode avion. Les sons et la progression sont rangés ailleurs.
// Les deux lignes suivantes sont écrites par outils/publier.py.
const VERSION = '125b46211cb2';
const FICHIERS = ["contenu/corr-01.json", "contenu/hk-01.json", "contenu/hk-02.json", "contenu/hk-03.json", "contenu/hk-04.json", "contenu/hsk-01.json", "contenu/hsk-02.json", "contenu/hsk-03.json", "contenu/hsk-04.json", "contenu/hsk-05.json", "contenu/hsk-06.json", "contenu/index.json", "contenu/tons.json", "icone.svg", "icones/180.png", "icones/192.png", "icones/512.png", "index.html", "js/app.js", "js/cadre.js", "js/contenu.js", "js/difficultes.js", "js/dom.js", "js/exercices.js", "js/habitude.js", "js/lecon.js", "js/plan.js", "js/revision.js", "js/rue.js", "js/sauvegarde.js", "js/sons.js", "js/vue-lecon.js", "js/vue-mots.js", "js/vue-reglages.js", "manifest.webmanifest", "style.css"];

const PREFIXE = 'siusiu-app-';
const CACHE = PREFIXE + VERSION;
const adresse = (f) => new URL(f, self.registration.scope).href;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FICHIERS.map(async (f) => {
    // « ?v= » évite de recevoir l'ancien fichier gardé par l'hébergeur.
    const r = await fetch(`${adresse(f)}?v=${VERSION}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`${f} : ${r.status}`);
    await cache.put(adresse(f), new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') } }));
  }));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nom of await caches.keys()) if (nom.startsWith(PREFIXE) && nom !== CACHE) await caches.delete(nom);
  await self.clients.claim();
})()));

// La page demande la nouvelle version quand aucune leçon n'est en cours.
self.addEventListener('message', (e) => { if (e.data === 'prendre') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const { method, url, mode } = e.request;
  if (method !== 'GET' || !url.startsWith(self.registration.scope)) return;
  const cle = mode === 'navigate' ? adresse('index.html') : url.split(/[?#]/)[0];
  e.respondWith((async () => (await (await caches.open(CACHE)).match(cle)) ?? fetch(e.request))());
});
