// Les sept exercices : fabriquer une question, puis dire si une réponse est juste et pourquoi.
// Sans écran. Dans les explications, [[id]] désigne un mot à afficher.

import { unite, phrase, sonPhrase, motsDe, ton, memeSon } from './contenu.js';

export const TYPES = ['ecouter', 'lire', 'paires', 'ton', 'completer', 'ordre', 'reconstruire'];

export const TONS = {
  hsk: { 1: 'haut et plat', 2: 'monte', 3: 'descend, puis remonte', 4: "descend d'un coup" },
  hk: { 1: 'haut et plat', 2: 'monte haut', 3: 'milieu, plat', 4: 'descend très bas', 5: 'monte un peu', 6: 'bas, plat' },
};
// Tons trop proches pour être opposés au début (dits seuls, 3 et 6 se ressemblent dans la voix du Mac).
const TONS_PROCHES = { hk: { 1: [], 2: [5], 3: [6], 4: [6], 5: [2], 6: [3, 4] }, hsk: {} };

export function melanger(liste, hasard) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Mots de sens voisin, dans les deux sens : l'un ne sert jamais de piège pour l'autre. */
const voisins = (contenu, a, b) => (unite(contenu, a).proche ?? []).includes(b) || (unite(contenu, b).proche ?? []).includes(a);

/** Mauvaises réponses : même langue, jamais un mot qui serait juste aussi. */
export function mauvaisChoix(contenu, bonne, candidats, nombre, hasard, exclus = [], forces = []) {
  const b = unite(contenu, bonne);
  const interdits = new Set([bonne, ...exclus]);
  const possible = (id) => {
    const u = unite(contenu, id);
    return !interdits.has(id) && u.ligne === b.ligne && u.fr !== b.fr && u.trad !== b.trad && !memeSon(contenu, id, bonne) && !voisins(contenu, id, bonne);
  };
  const imposes = [...new Set(forces)].filter(possible).slice(0, nombre);
  const libres = [...new Set(candidats)].filter((id) => possible(id) && !imposes.includes(id));
  return [...imposes, ...melanger(libres, hasard)].slice(0, nombre);
}

/** `forces` : mots déjà confondus avec le bon, à proposer en premier. */
const choix = (contenu, bonne, vus, hasard, forces) =>
  melanger([bonne, ...mauvaisChoix(contenu, bonne, vus, 3, hasard, [], forces)], hasard);

export function ecouter(contenu, mot, vus, hasard, forces) {
  return { type: 'ecouter', mot, son: mot, bonne: mot, choix: choix(contenu, mot, vus, hasard, forces) };
}

/** Test de départ : on entend un mot, on choisit son sens. Lire la prononciation ne suffit pas. */
export function entendre(contenu, mot, vus, hasard) {
  return { ...ecouter(contenu, mot, vus, hasard), forme: 'sens' };
}

/** Correspondance : on entend un mot, on dit de quelle langue il vient. */
export function quelleLangue(contenu, mot) {
  return { type: 'ecouter', forme: 'langue', mot, son: mot, bonne: unite(contenu, mot).ligne, choix: ['hsk', 'hk'] };
}

/** forme 'sens' : du caractère au français. forme 'mot' : du français au caractère. */
export function lire(contenu, mot, vus, hasard, forme = 'sens', forces) {
  return { type: 'lire', forme, mot, bonne: mot, choix: choix(contenu, mot, vus, hasard, forces) };
}

/** Correspondance : du mot d'une langue au mot de l'autre. */
export function traduire(contenu, depart, arrivee, vus, hasard) {
  return { type: 'lire', forme: 'langue', mot: depart, bonne: arrivee, choix: choix(contenu, arrivee, vus, hasard) };
}

export function paires(contenu, mots, hasard) {
  return { type: 'paires', paires: mots.map((m) => [m, m]), gauche: melanger(mots, hasard), droite: melanger(mots, hasard), cote: 'sens' };
}

export function pairesDeLangues(contenu, couples, hasard) {
  return {
    type: 'paires', paires: couples, cote: 'mot',
    gauche: melanger(couples.map((c) => c[0]), hasard), droite: melanger(couples.map((c) => c[1]), hasard),
  };
}

/** Syllabe dont on peut demander le ton, ou -1 : ni légère, ni changée par sa voisine. */
export function syllabeAvecTon(u) {
  return u.sansTon || u.nom ? -1 : u.pron.findIndex((s) => ton(s, u.ligne) > 0);
}

export function trouverTon(contenu, mot, hasard, syllabe = syllabeAvecTon(unite(contenu, mot))) {
  const u = unite(contenu, mot);
  const bonne = ton(u.pron[syllabe], u.ligne);
  const autres = Object.keys(TONS[u.ligne]).map(Number)
    .filter((t) => t !== bonne && !(TONS_PROCHES[u.ligne][bonne] ?? []).includes(t));
  return { type: 'ton', mot, son: mot, syllabe, bonne, choix: [bonne, ...melanger(autres, hasard).slice(0, 3)].sort() };
}

/** On retire un mot de la phrase. `pieges` : mots de l'autre langue, pour les correspondances. */
export function completer(contenu, mot, n, trou, vus, hasard, pieges = []) {
  const p = phrase(contenu, mot, n);
  const mots = motsDe(p.suite);
  const bonne = mots[trou];
  const exclus = [...mots, ...(p.eviter ?? [])];
  const mauvais = [...pieges, ...mauvaisChoix(contenu, bonne, vus, 3 - pieges.length, hasard, exclus)];
  return { type: 'completer', mot, n, trou, bonne, choix: melanger([bonne, ...mauvais], hasard) };
}

function avecTuiles(type, contenu, mot, n, vus, hasard, pieges) {
  const p = phrase(contenu, mot, n);
  const mots = motsDe(p.suite);
  // Des petits mots comme 的 ou 了 s'ajoutent presque partout : la phrase resterait juste.
  const petits = contenu.plan.lignes.find((l) => l.id === unite(contenu, mot).ligne).jamaisEnTrop ?? [];
  const exclus = [...mots, ...(p.eviter ?? []), ...petits];
  const sosies = vus.filter((v) => mots.some((m) => memeSon(contenu, v, m) || voisins(contenu, v, m)));
  const enTrop = pieges ?? mauvaisChoix(contenu, mots[0], vus, 6, hasard, [...exclus, ...sosies])
    .filter((x, i, tous) => !tous.slice(0, i).some((y) => memeSon(contenu, x, y))).slice(0, 2);
  // Par oreille, un seul ordre est juste : celui qu'on entend.
  const solutions = type === 'ordre' ? [mots, ...(p.aussi ?? [])] : [mots];
  let tuiles = melanger([...mots, ...enTrop], hasard);
  if (solutions.some((s) => s.every((m, i) => tuiles[i] === m))) tuiles = tuiles.reverse();
  return { type, mot, n, tuiles, solutions, ...(type === 'reconstruire' && { son: sonPhrase(mot, n) }) };
}
export const ordre = (contenu, mot, n, vus, hasard, pieges) => avecTuiles('ordre', contenu, mot, n, vus, hasard, pieges);
export const reconstruire = (contenu, mot, n, vus, hasard, pieges) => avecTuiles('reconstruire', contenu, mot, n, vus, hasard, pieges);

/** Mêmes données, autre ordre à l'écran : pour une question qui revient. */
export function remelanger(q, hasard) {
  const n = { ...q, retour: true };
  if (q.choix && q.type !== 'ton' && q.forme !== 'langue') n.choix = melanger(q.choix, hasard);
  if (q.tuiles) n.tuiles = melanger(q.tuiles, hasard);
  return n;
}

const LANGUES = { hsk: 'mandarin', hk: 'cantonais' };
const rang = (t) => (t === 1 ? '1er' : `${t}e`);

export function estJuste(q, reponse) {
  if (q.type === 'paires') return reponse.length === 0;
  if (q.solutions) return q.solutions.some((s) => s.length === reponse.length && s.every((m, i) => m === reponse[i]));
  return q.bonne === reponse;
}

/** Pourquoi c'était cette réponse. `reponse` : ce qui a été choisi. */
export function expliquer(contenu, q, reponse) {
  const sens = (id) => `« ${unite(contenu, id).fr} »`;
  const veutDire = (id) => `[[${id}]] veut dire ${sens(id)}.`;
  if (reponse == null) return `${veutDire(q.bonne)} ${unite(contenu, q.bonne).note ?? ''}`.trim(); // « Je ne sais pas »
  const juste = estJuste(q, reponse);
  if (q.type === 'paires') return juste ? '' : reponse.map(veutDire).join(' ');
  if (q.type === 'ton') {
    const { ligne } = unite(contenu, q.mot);
    const dit = (t) => `${rang(t)} ton (${TONS[ligne][t]})`;
    return juste ? `[[${q.mot}]] : ${dit(q.bonne)}.` : `C'est le ${dit(q.bonne)}. Tu as choisi le ${dit(reponse)}.`;
  }
  if (q.type === 'ecouter' && q.forme === 'langue') {
    return `[[${q.mot}]] : c'est du ${LANGUES[q.bonne]}, ${sens(q.mot)}.`;
  }
  if (q.solutions) {
    const { regle, fr } = phrase(contenu, q.mot, q.n);
    const bon = q.solutions[0].map((m) => `[[${m}]]`).join(' ');
    if (juste) return q.type === 'reconstruire' ? `« ${fr} »` : '';
    return `Il fallait : ${bon}. ${regle ?? `« ${fr} »`}`;
  }
  if (juste) return q.type === 'ecouter' ? veutDire(q.bonne) : (unite(contenu, q.bonne).note ?? '');
  const b = unite(contenu, q.bonne);
  const c = unite(contenu, reponse);
  const faux = c.ligne === b.ligne ? `Tu as choisi [[${reponse}]], ${sens(reponse)}.` : `[[${reponse}]] est du ${LANGUES[c.ligne]}.`;
  const suite = q.type === 'completer' ? phrase(contenu, q.mot, q.n).regle : b.note;
  return `${faux} Ici, c'était [[${q.bonne}]], ${sens(q.bonne)}. ${suite ?? ''}`.trim();
}

/** Mots à noter faux quand la réponse est fausse. */
export function motsRates(q, reponse) {
  if (q.type === 'paires') return q.paires.filter((c) => reponse.includes(c[0])).flat();
  if (q.solutions) return [q.mot];
  return [...new Set([q.mot, ...(q.type === 'completer' ? [q.bonne] : [])])];
}

