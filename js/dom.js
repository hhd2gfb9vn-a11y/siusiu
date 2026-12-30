// Petits outils d'affichage communs à tous les écrans.

import { unite, prononciation, phrase, estPonctuation } from './contenu.js';
import { ajouterJours } from './revision.js';

export const LANGUES = { hsk: 'mandarin', hk: 'cantonais' };

/** Espaces insécables du français : « mot », mot ! mot ? mot : mot ; */
export const typo = (x) => (typeof x === 'string' ? x.replace(/« /g, '«\u00a0').replace(/ ([»!?:;])/g, '\u00a0$1') : x);

export function h(nom, attributs = {}, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x != null && x !== false).map(typo));
  return e;
}

/** Tout ce qui dépend du réglage d'écriture passe par ici. */
export function creerAffichage(contenu, etat) {
  const simplifie = (u) => u.ligne === 'hsk' && etat.reglages.ecriture === 'simp';
  const langue = (u) => (simplifie(u) ? 'zh-Hans-CN' : u.ligne === 'hk' ? 'yue-Hant-HK' : 'zh-Hant-HK');
  const signes = (u) => (simplifie(u) ? u.simp : u.trad);

  function car(u, classe = 'car') {
    return h('span', { class: classe, lang: langue(u) }, signes(u));
  }
  /** Le mot avec sa prononciation au-dessus. */
  function mot(id, { pron = true, classe = '' } = {}) {
    const u = unite(contenu, id);
    return h('span', { class: `mot ${u.ligne} ${classe}` }, pron && h('span', { class: 'pron' }, prononciation(u)), car(u));
  }
  /** L'autre écriture, seulement en mandarin et si elle diffère. */
  function autre(id) {
    const u = unite(contenu, id);
    if (u.ligne !== 'hsk' || u.trad === u.simp) return null;
    const s = simplifie(u);
    return h('p', { class: 'autre' }, s ? 'Traditionnel : ' : 'Simplifié : ',
      h('span', { class: 'car', lang: s ? 'zh-Hant-HK' : 'zh-Hans-CN' }, s ? u.trad : u.simp));
  }
  function phraseEntiere(idMot, n = 0, { trou = -1, contenuTrou = null, pron = () => true } = {}) {
    const boite = h('span', { class: 'phrase' });
    let rang = 0;
    for (const x of phrase(contenu, idMot, n).suite) {
      if (estPonctuation(x)) boite.append(h('span', { class: 'signe', lang: 'zh-Hant-HK' }, x));
      else {
        boite.append(rang === trou ? (contenuTrou ?? h('span', { class: 'trou' }, h('span', { class: 'hors-ecran' }, 'mot manquant'))) : mot(x, { pron: pron(x) }));
        rang++;
      }
    }
    return boite;
  }
  /** Texte français où [[id]] devient un mot chinois. */
  function riche(texte) {
    return texte.split(/\[\[(.+?)\]\]/).map((t, i) => (i % 2 ? mot(t, { classe: 'en-ligne' }) : typo(t)));
  }
  return { mot, car, autre, phraseEntiere, riche, u: (id) => unite(contenu, id) };
}

// Hauteur de la voix du début à la fin, de 1 (grave) à 5 (aigu).
const COURBES = {
  hsk: { 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1] },
  hk: { 1: [5, 5], 2: [2, 5], 3: [3, 3], 4: [2, 1], 5: [1, 3], 6: [2, 2] },
};

/** Dessin d'un ton. */
export function courbe(ligne, t) {
  const p = COURBES[ligne][t];
  const points = p.map((v, i) => `${6 + (i * 44) / (p.length - 1)},${34 - v * 5.6}`).join(' ');
  return `<svg viewBox="0 0 56 36" aria-hidden="true"><path class="portee" d="M2 6h52M2 17h52M2 28.500h52"/><polyline points="${points}"/></svg>`;
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « aujourd'hui », « demain » ou « le 15 janvier ». */
export function quand(j, aujourdhui) {
  if (j <= aujourdhui) return "aujourd'hui";
  if (j === ajouterJours(aujourdhui, 1)) return 'demain';
  const [, m, d] = j.split('-').map(Number);
  return `le ${d === 1 ? '1er' : d} ${MOIS[m - 1]}`;
}

/** Le tram à étage, vu de côté. La couleur vient du CSS. */
export const TRAM = `<svg viewBox="0 0 34 40" aria-hidden="true"><path class="caisse" d="M3 5q0-3 3-3h22q3 0 3 3v29H3z"/><path class="vitres" d="M6 7h6v7H6zM14 7h6v7h-6zM22 7h6v7h-6zM6 20h6v7H6zM14 20h6v7h-6zM22 20h6v7h-6z"/><path class="bande" d="M3 16h28v2H3z"/><path class="chassis" d="M3 34h28v2H3z"/><circle class="roue" cx="11" cy="37" r="2.6"/><circle class="roue" cx="23" cy="37" r="2.6"/></svg>`;
export const HAUT_PARLEUR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
