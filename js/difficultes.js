// Retient ce qui est confondu, et en fait des exercices. Sans écran.
// etat.confusions : { "bon>choisi": poids } ; etat.tons : { "hsk:2>4": poids }.

import { unite, estMot, ton, memeSon } from './contenu.js';
import * as ex from './exercices.js';

const RATE = 2;
const REUSSI = 1;
const PLAFOND = 12;

const changer = (table, cle, de) => {
  const n = Math.min(PLAFOND, (table[cle] ?? 0) + de);
  if (n > 0) table[cle] = n; else delete table[cle];
};

/** À appeler après chaque réponse. Une question qui revient n'efface rien : la réponse vient d'être donnée. */
export function retenir(etat, contenu, q, reponse) {
  const juste = ex.estJuste(q, reponse);
  if (juste && q.retour) return;
  if (q.type === 'ton') {
    const { ligne } = unite(contenu, q.mot);
    if (!juste) changer(etat.tons, `${ligne}:${q.bonne}>${reponse}`, RATE);
    else for (const t of q.choix) if (t !== q.bonne && etat.tons[`${ligne}:${q.bonne}>${t}`]) changer(etat.tons, `${ligne}:${q.bonne}>${t}`, -REUSSI);
    return;
  }
  if (q.type === 'paires') {
    for (const [mot] of q.paires) {
      if (reponse.includes(mot)) changer(etat.confusions, `${mot}>`, RATE);
      else if (etat.confusions[`${mot}>`]) changer(etat.confusions, `${mot}>`, -REUSSI);
    }
    return;
  }
  const bon = q.solutions || q.forme === 'langue' && q.type === 'ecouter' ? q.mot : q.bonne;
  if (!juste) {
    changer(etat.confusions, `${bon}>${contenu.unites.has(reponse) ? reponse : ''}`, RATE);
    return;
  }
  for (const autre of ['', ...(q.choix ?? [])]) if (etat.confusions[`${bon}>${autre}`]) changer(etat.confusions, `${bon}>${autre}`, -REUSSI);
}

/** Mots difficiles d'une langue, les plus ratés d'abord : [{ mot, poids, avec: [mots confondus] }]. */
export function motsDifficiles(etat, contenu, ligne) {
  const parMot = new Map();
  for (const [cle, poids] of Object.entries(etat.confusions)) {
    const [mot, autre] = cle.split('>');
    const u = contenu.unites.get(mot);
    if (!u || !estMot(u) || u.ligne !== ligne) continue;
    const d = parMot.get(mot) ?? { mot, poids: 0, avec: [] };
    d.poids += poids;
    if (contenu.unites.get(autre)?.ligne === ligne) d.avec.push([autre, poids]);
    parMot.set(mot, d);
  }
  return [...parMot.values()].sort((a, b) => b.poids - a.poids)
    .map((d) => ({ ...d, avec: d.avec.sort((a, b) => b[1] - a[1]).map(([id]) => id) }));
}

/** Tons confondus d'une langue : [{ bon, choisi, poids }]. */
export function tonsDifficiles(etat, ligne) {
  return Object.entries(etat.tons).filter(([c]) => c.startsWith(`${ligne}:`)).map(([c, poids]) => {
    const [bon, choisi] = c.slice(ligne.length + 1).split('>').map(Number);
    return { bon, choisi, poids };
  }).sort((a, b) => b.poids - a.poids);
}

const NOMBRE = 10;

/** Dix questions sur les mots difficiles, avec le mot confondu parmi les choix. */
export function creerDifficultes(contenu, etat, ligne, vus, { sons, hasard }) {
  const mots = motsDifficiles(etat, contenu, ligne).slice(0, NOMBRE);
  const formes = [
    (d) => ex.ecouter(contenu, d.mot, vus, hasard, d.avec),
    (d) => ex.lire(contenu, d.mot, vus, hasard, 'mot', d.avec),
    (d) => ex.lire(contenu, d.mot, vus, hasard, 'sens', d.avec),
  ];
  const questions = [];
  for (let tour = 0; tour < formes.length && questions.length < NOMBRE; tour++) {
    for (const [i, d] of mots.entries()) {
      if (questions.length === NOMBRE) break;
      const q = formes[(tour + i) % formes.length](d);
      questions.push(q.son && !sons.has(q.son) ? ex.lire(contenu, d.mot, vus, hasard, 'sens', d.avec) : q);
    }
  }
  return questions;
}

const A_DIRE = 8;
/** Mots appris à dire à voix haute : quelques mots difficiles d'abord, puis d'autres au hasard. */
export function motsADire(contenu, etat, ligne, sons, hasard) {
  const possibles = [...contenu.unites.values()].filter((u) => estMot(u) && u.ligne === ligne && etat.mots[u.id] && sons.has(u.id)).map((u) => u.id);
  const durs = motsDifficiles(etat, contenu, ligne).map((d) => d.mot).filter((id) => possibles.includes(id)).slice(0, A_DIRE / 2);
  return [...durs, ...ex.melanger(possibles.filter((id) => !durs.includes(id)), hasard)].slice(0, A_DIRE);
}

/** Syllabes dont on peut demander le ton : mots appris, plus la liste d'entraînement en mandarin. */
export function syllabesPossibles(contenu, etat, ligne, sons) {
  const sortie = [];
  for (const u of contenu.unites.values()) {
    if (u.ligne !== ligne || u.nom || u.sansTon || !sons.has(u.id) || !(u.syllabe || etat.mots[u.id])) continue;
    u.pron.forEach((s, i) => { if (ton(s, ligne)) sortie.push({ mot: u.id, syllabe: i, ton: ton(s, ligne) }); });
  }
  return sortie;
}

/** Une série équilibrée : chaque ton à son tour, en commençant par ceux qu'on confond. */
export function creerTons(contenu, etat, ligne, { sons, hasard }) {
  const parTon = new Map();
  for (const s of ex.melanger(syllabesPossibles(contenu, etat, ligne, sons), hasard)) {
    const deja = parTon.get(s.ton) ?? [];
    if (!deja.some((d) => memeSon(contenu, d.mot, s.mot) && d.syllabe === s.syllabe)) parTon.set(s.ton, [...deja, s]);
  }
  const poids = (t) => tonsDifficiles(etat, ligne).filter((d) => d.bon === t).reduce((n, d) => n + d.poids, 0);
  const tons = ex.melanger([...parTon.keys()], hasard).sort((a, b) => poids(b) - poids(a));
  const choisies = [];
  while (choisies.length < NOMBRE && tons.some((t) => parTon.get(t).length)) {
    for (const t of tons) if (choisies.length < NOMBRE && parTon.get(t).length) choisies.push(parTon.get(t).pop());
  }
  return ex.melanger(choisies, hasard).map((s) => ex.trouverTon(contenu, s.mot, hasard, s.syllabe));
}
