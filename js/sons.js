// Les voix viennent des sons fabriqués sur le Mac, jamais de la voix de l'appareil.
// Sur le Mac, le petit serveur les donne. Sur l'iPhone, ils sont importés une fois et rangés dans l'appareil.

let connus = new Set();
const memoire = new Map();
const lecteur = new Audio();
let contexte;
let duMac = false;
let debloque = false;
const SILENCE = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0Ya' + 'A'.repeat(218) + '';
let demande = 0; // seule la dernière demande a le droit de jouer

// ---- Sons rangés dans l'appareil

const ouvrir = () => new Promise((oui, non) => {
  const r = indexedDB.open('siusiu-sons', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('sons');
  r.onsuccess = () => oui(r.result);
  r.onerror = () => non(r.error);
});
/** Une seule transaction : tout est rangé, ou rien ne change. La base est rouverte à chaque fois, car iOS la ferme en arrière-plan. */
async function ranges(mode, action) {
  const base = await ouvrir();
  try {
    return await new Promise((oui, non) => {
      const t = base.transaction('sons', mode);
      const r = action(t.objectStore('sons'));
      t.oncomplete = () => oui(r?.result);
      t.onerror = () => non(t.error);
      t.onabort = () => non(t.error);
    });
  } finally { base.close(); }
}

const octets = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const estM4a = (o) => o.length > 500 && String.fromCharCode(...o.subarray(4, 8)) === 'ftyp';

/** Lit le fichier fabriqué par outils/sons.py et remplace les sons de l'appareil. Rend le nombre de sons. */
export async function importer(texte) {
  let sons;
  try {
    const d = JSON.parse(texte);
    if (d.app !== 'siusiu-sons' || d.version !== 1) throw new Error();
    sons = Object.entries(d.sons).map(([id, b64]) => [id, octets(b64)]);
    if (!sons.length || !sons.every(([id, o]) => /^[\w-]+$/.test(id) && estM4a(o))) throw new Error();
  } catch { throw new Error("Ce fichier n'est pas le fichier de sons de Siu Siu, ou il est abîmé. Rien n'a été changé."); }
  try {
    await ranges('readwrite', (boite) => { boite.clear(); for (const [id, o] of sons) boite.put(o.buffer, id); });
  } catch { throw new Error("L'appareil refuse de ranger les sons. Libère un peu de place, puis réessaie."); }
  for (const p of memoire.values()) p.then(URL.revokeObjectURL, () => {});
  memoire.clear();
  connus = new Set(sons.map(([id]) => id));
  return connus.size;
}

export async function preparer(surMac) {
  duMac = surMac;
  try {
    if (!duMac) connus = new Set(await ranges('readonly', (boite) => boite.getAllKeys()));
    else {
      const r = await fetch('/sons/index.json');
      if (r.ok) connus = new Set(Object.keys(await r.json()));
    }
  } catch { connus = new Set(); }
  return connus;
}

export const disponibles = () => connus;

async function chercher(id) {
  if (!duMac) {
    const o = await ranges('readonly', (boite) => boite.get(id));
    if (!o) throw new Error(`Son manquant : ${id}`);
    return URL.createObjectURL(new Blob([o], { type: 'audio/mp4' }));
  }
  const r = await fetch(`/sons/${id}.m4a`);
  if (!r.ok) throw new Error(`Son manquant : ${id}`);
  return URL.createObjectURL(await r.blob());
}

function adresse(id) {
  if (!memoire.has(id)) {
    const promesse = chercher(id);
    memoire.set(id, promesse);
    promesse.catch(() => memoire.delete(id)); // on pourra réessayer
  }
  return memoire.get(id);
}

/** Charge d'avance les sons d'une leçon, pour qu'ils partent sans attendre. */
export const charger = (ids) => Promise.allSettled(ids.filter((i) => connus.has(i)).map(adresse));

export function arreter() {
  demande++;
  lecteur.pause();
}

/** Vrai si le son existe et a pu être chargé, même si le navigateur attend un clic pour le jouer. */
export async function dire(id, vitesse = 1) {
  arreter();
  const moi = demande;
  if (!connus.has(id)) return false;
  let source;
  try { source = await adresse(id); } catch (e) { console.warn(e.message); return false; }
  return moi !== demande || jouer(source, vitesse);
}

/** Rejoue ce que la personne vient d'enregistrer. */
export function rejouer(url) {
  arreter();
  return jouer(url, 1);
}

async function jouer(source, vitesse) {
  lecteur.src = source;
  lecteur.preservesPitch = true; // ralentir sans changer les tons
  lecteur.defaultPlaybackRate = vitesse;
  lecteur.playbackRate = vitesse;
  try { await lecteur.play(); } catch (e) {
    if (!['AbortError', 'NotAllowedError'].includes(e.name)) { console.warn(e.message); return false; }
  }
  return true;
}

/** Les points d'un son et leur nombre par seconde, pour dessiner sa courbe. */
export async function decoder(octets) {
  contexte ??= new AudioContext();
  const son = await contexte.decodeAudioData(octets);
  return [son.getChannelData(0), son.sampleRate];
}
export const points = async (id) => decoder(await (await fetch(await adresse(id))).arrayBuffer());

/** À appeler pendant un clic : Safari n'autorise le son qu'à ce moment. */
export function reveiller() {
  contexte ??= new AudioContext();
  if (contexte.state !== 'running') contexte.resume();
  // Un premier son vide, joué pendant le clic, autorise le lecteur pour la suite.
  if (!debloque) {
    debloque = true;
    lecteur.src = SILENCE;
    lecteur.play().catch(() => {});
  }
}

/** La cloche du tram, calculée : quelques partiels qui s'éteignent. */
export function cloche(coups = 1) {
  if (!contexte) return;
  for (let c = 0; c < coups; c++) {
    const t = contexte.currentTime + 0.02 + c * 0.24;
    for (const [rapport, force, duree] of [[1, 0.2, 0.9], [2.01, 0.09, 0.6], [2.76, 0.07, 0.4], [5.4, 0.035, 0.18]]) {
      const o = contexte.createOscillator();
      const g = contexte.createGain();
      o.frequency.value = 1180 * rapport;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(force, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(g).connect(contexte.destination);
      o.start(t);
      o.stop(t + duree + 0.05);
    }
  }
}
