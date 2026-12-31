// Le cadre de la version Mac : le menu à gauche. Sur un écran étroit, il n'existe pas et l'app garde sa colonne.

import { h } from './dom.js';
import { jour } from './revision.js';
import { serie, semaine, minutes } from './habitude.js';

export const grand = matchMedia('(min-width: 860px) and (min-height: 500px)') /* comme dans style.css */;

const icone = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
const ENTREES = [
  ['accueil', 'Accueil', '<path d="M4 3h12v12H4zM4 9h12M10 3v6"/><path d="M7 15v2M13 15v2"/>'],
  ['mots', 'Mes mots', '<path d="M4 3h9l3 3v11H4z"/><path d="M7 8h6M7 11h6M7 14h4"/>'],
  ['carnet', 'Carnet', '<path d="M5 3h11v14H5zM8 3v14"/><path d="M11 7h3M11 10h3"/><path d="M3 6h3M3 10h3M3 14h3"/>'],
  ['tons', 'Tons', '<path d="M3 6h5M3 14l5-4M11 10l3 4 3-8"/>'],
  ['parler', 'Parler', '<path d="M10 3a2.500 2.500 0 0 1 2.500 2.500v4a2.500 2.500 0 0 1-5 0v-4A2.500 2.500 0 0 1 10 3z"/><path d="M5 9.500a5 5 0 0 0 10 0M10 14.500V17M7 17h6"/>'],
  ['examen', 'Examen', '<path d="M5 3h10v14H5z"/><path d="M8 7.500l1.200 1.200L12 6M8 13l1.200 1.200L12 11.500"/>'],
  ['reglages', 'Réglages', '<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>'],
];

export const lesTickets = (etat, aujourdhui) => {
  const t = semaine(etat, aujourdhui);
  return h('ol', { class: 'tickets', 'aria-label': `${t.filter((x) => x.ticket).length} tickets en sept jours` }, t.map((x) => h('li', { class: x.ticket ? 'pris' : '' })));
};
export const texteSerie = (n) => (n ? (n > 1 ? `${n} tickets d'affilée` : 'Premier ticket') : 'Un ticket par jour où tu pratiques');

/** Crée le menu une fois ; la fonction rendue le met à jour à chaque écran, sans perdre le focus du clavier. */
export function creerMenu(zone, aller) {
  const boutons = new Map(ENTREES.map(([id, nom, d]) => [id, h('button', { class: 'entree', onclick: () => aller[id](), html: icone(d) }, h('span', {}, nom))]));
  const jourdhui = h('section', { class: 'jour', 'aria-label': "Aujourd'hui" });
  zone.replaceChildren(h('p', { class: 'marque' }, 'Siu Siu', h('span', { lang: 'yue-Hant-HK' }, '少少')), h('nav', { 'aria-label': 'Menu' }, [...boutons.values()]), jourdhui);
  return (etat, actif) => {
    for (const [id, b] of boutons) { if (id === actif) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    const faites = minutes(etat, jour()), { objectif } = etat.reglages;
    jourdhui.replaceChildren(h('strong', {}, texteSerie(serie(etat, jour()))), lesTickets(etat, jour()),
      h('div', { class: 'jauge', style: `--fait:${Math.min(1, faites / objectif)}` }),
      h('small', {}, faites >= objectif ? `Objectif atteint : ${faites} min` : `${faites} min sur ${objectif} aujourd'hui`));
  };
}
