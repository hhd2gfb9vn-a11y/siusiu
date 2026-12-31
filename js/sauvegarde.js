// Progression gardée sur l'appareil, avec export et import d'un fichier.

import { jour, nouvelle, noter } from './revision.js';

const CLE = 'siusiu';
const CLE_LECON = 'siusiu-lecon';
export const VERSION = 2;
export const vide = () => ({
  app: 'siusiu', version: VERSION, lecons: {}, mots: {}, confusions: {}, tons: {}, jours: {}, examens: [], reglages: { ecriture: 'trad', objectif: 10 },
});

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const objet = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const partie = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) && p[0] >= 0 && p[0] <= p[1] && p[1] <= 40;
const poids = (n) => Number.isInteger(n) && n > 0 && n <= 99;

/** Vérifie un fichier de progression, et met à jour une ancienne version. Lève une erreur en français simple s'il ne va pas. */
export function lire(texte) {
  let d;
  try { d = JSON.parse(texte); } catch { throw new Error("Ce fichier n'est pas une sauvegarde de Siu Siu."); }
  if (!objet(d) || d.app !== 'siusiu' || !objet(d.lecons) || !objet(d.mots)) throw new Error("Ce fichier n'est pas une sauvegarde de Siu Siu.");
  if (d.version > VERSION) throw new Error("Cette sauvegarde vient d'une version plus récente de l'app.");
  if (d.version === 1) {
    // La version 1 n'avait pas de tickets : un jour de leçon en vaut un.
    d = { ...d, confusions: {}, tons: {}, jours: Object.fromEntries(Object.values(d.lecons).map((j) => [j, { s: 0, ticket: true }])) };
  }
  const bon = [1, 2].includes(d.version) && objet(d.confusions) && objet(d.tons) && objet(d.jours)
    && Object.values(d.lecons).every((j) => DATE.test(j))
    && Object.values(d.mots).every((f) => Number.isInteger(f?.n) && f.n >= 0 && f.n <= 4 && DATE.test(f.du))
    && Object.values(d.confusions).every(poids) && Object.values(d.tons).every(poids)
    && Object.entries(d.jours).every(([j, x]) => DATE.test(j) && Number.isInteger(x?.s) && x.s >= 0 && typeof x.ticket === 'boolean')
    && (d.examens === undefined || (Array.isArray(d.examens) && d.examens.every((x) => DATE.test(x?.jour) && partie(x.ecoute) && partie(x.lecture)))); // absents avant l'étape 4
  if (!bon) throw new Error("Cette sauvegarde est abîmée : rien n'a été changé.");
  return {
    ...vide(), lecons: d.lecons, mots: d.mots, confusions: d.confusions, tons: d.tons, jours: d.jours, examens: d.examens ?? [],
    reglages: { ecriture: d.reglages?.ecriture === 'simp' ? 'simp' : 'trad', objectif: [5, 10, 15].includes(d.reglages?.objectif) ? d.reglages.objectif : 10 },
  };
}

export const estVide = (etat) => !Object.keys(etat.lecons).length && !Object.keys(etat.mots).length;

export function charger(stockage) {
  let texte;
  try { texte = stockage.getItem(CLE); } catch { return vide(); }
  if (!texte) return vide();
  try { return lire(texte); } catch {
    ecrire(stockage, `${CLE}-illisible`, texte); // on garde une copie avant de repartir de zéro
    return vide();
  }
}

/** Faux si le navigateur refuse (mémoire pleine, navigation privée). */
function ecrire(stockage, cle, texte) {
  try { stockage.setItem(cle, texte); return true; } catch { return false; }
}

export const enregistrer = (stockage, etat) => ecrire(stockage, CLE, JSON.stringify(etat));
export const exporter = (etat) => JSON.stringify(etat, null, 1);
export const concerne = (cle) => cle === CLE || cle === null; // null : tout a été effacé

export function importer(stockage, texte) {
  const etat = lire(texte);
  const avant = stockage.getItem(CLE);
  if (avant) ecrire(stockage, `${CLE}-avant-import`, avant);
  if (!enregistrer(stockage, etat)) throw new Error('Le navigateur refuse de garder la progression.');
  return etat;
}

export function garderLecon(stockage, garde) {
  if (garde) return ecrire(stockage, CLE_LECON, JSON.stringify(garde));
  try { stockage.removeItem(CLE_LECON); } catch { /* rien à effacer */ }
  return true;
}

export function lireLecon(stockage) {
  try { return JSON.parse(stockage.getItem(CLE_LECON)); } catch { return null; }
}

export const cleLecon = (arret, numero) => `${arret}/${numero + 1}`;

/** À la fin d'une leçon : elle est faite, et ses mots entrent dans la révision. */
export function finirLecon(etat, arret, numero, mots, rates, aujourdhui = jour()) {
  etat.lecons[cleLecon(arret, numero)] = aujourdhui;
  for (const id of mots) etat.mots[id] = etat.mots[id] ? noter(etat.mots[id], !rates.has(id), aujourdhui) : nouvelle(aujourdhui);
  for (const id of rates) if (etat.mots[id]) etat.mots[id] = noter(etat.mots[id], false, aujourdhui);
}

export function noterMot(etat, id, juste, aujourdhui = jour()) {
  if (etat.mots[id]) etat.mots[id] = noter(etat.mots[id], juste, aujourdhui);
}
