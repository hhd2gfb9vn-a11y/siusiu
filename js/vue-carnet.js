// Le carnet à l'écran : une page par langue. Ce qui n'est pas encore appris reste caché, avec l'arrêt où le trouver.

import { h, LANGUES } from './dom.js';
import { PAGES, dessin } from './carnet.js';
import { choixLangue } from './vue-mots.js';

export function afficherCarnet({ contenu, etat, aff, ligne, changer, entete, ecouter, ouvrirArret }) {
  const pages = Object.entries(PAGES[ligne]);
  const toutes = pages.flatMap(([, liste]) => liste);
  const trouvees = toutes.filter(([id]) => etat.mots[id]).length;
  const carte = ([id, nom]) => {
    const u = aff.u(id);
    if (!etat.mots[id]) {
      const arret = contenu.arrets.get(u.arret);
      return h('li', {}, h('button', { class: 'carte-carnet cachee', 'aria-label': `Pas encore trouvé : arrêt « ${arret.nom} »`, onclick: () => ouvrirArret(arret) }, h('span', { class: 'inconnu', html: dessin(nom) }), h('small', {}, arret.nom)));
    }
    return h('li', { class: 'carte-carnet' }, h('span', { html: dessin(nom) }), aff.mot(id), h('span', { class: 'fr' }, u.fr), ecouter(id, `Écouter ${u.trad}`));
  };
  return h('div', { class: 'ecran detail page-carnet' }, entete, choixLangue(ligne, changer),
    h('p', { class: 'chapeau' }, `${trouvees} sur ${toutes.length} en ${LANGUES[ligne]}. Chaque plat et chaque lieu que tu apprends vient ici, avec son vrai nom.`),
    pages.map(([titre, liste]) => h('section', {}, h('h2', {}, titre), h('ul', { class: 'carnet' }, liste.map(carte)))));
}
