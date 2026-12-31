// Garde l'app dans l'appareil, pour le mode avion. Les sons et la progression sont rangés ailleurs.
// Les deux lignes suivantes sont écrites par outils/publier.py.
const VERSION = 'dc238ec4457f';
const FICHIERS = ["contenu/corr-01.json", "contenu/examen.json", "contenu/hk-01.json", "contenu/hk-02.json", "contenu/hk-03.json", "contenu/hk-04.json", "contenu/hk-05.json", "contenu/hk-06.json", "contenu/hk-07.json", "contenu/hk-08.json", "contenu/hk-09.json", "contenu/hk-10.json", "contenu/hk-11.json", "contenu/hk-12.json", "contenu/hsk-01.json", "contenu/hsk-02.json", "contenu/hsk-03.json", "contenu/hsk-04.json", "contenu/hsk-05.json", "contenu/hsk-06.json", "contenu/hsk-07.json", "contenu/hsk-08.json", "contenu/hsk-09.json", "contenu/hsk-10.json", "contenu/hsk-11.json", "contenu/hsk-12.json", "contenu/hsk-13.json", "contenu/hsk-14.json", "contenu/hsk-15.json", "contenu/hsk-16.json", "contenu/hsk-17.json", "contenu/hsk-18.json", "contenu/hsk-19.json", "contenu/hsk-20.json", "contenu/hsk-21.json", "contenu/hsk-22.json", "contenu/hsk-23.json", "contenu/hsk-24.json", "contenu/hsk-25.json", "contenu/hsk-26.json", "contenu/hsk-27.json", "contenu/hsk-28.json", "contenu/hsk-29.json", "contenu/hsk-30.json", "contenu/index.json", "contenu/tons.json", "icone.svg", "icones/180.png", "icones/192.png", "icones/512.png", "index.html", "js/app.js", "js/cadre.js", "js/carnet.js", "js/contenu.js", "js/depart.js", "js/difficultes.js", "js/dom.js", "js/examen.js", "js/exercices.js", "js/habitude.js", "js/lecon.js", "js/micro.js", "js/plan.js", "js/revision.js", "js/rue.js", "js/sauvegarde.js", "js/sons.js", "js/voix.js", "js/vue-carnet.js", "js/vue-examen.js", "js/vue-lecon.js", "js/vue-mots.js", "js/vue-parler.js", "js/vue-reglages.js", "manifest.webmanifest", "style.css"];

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
