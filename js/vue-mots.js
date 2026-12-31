// « Mes mots », avec les difficultés, et l'entraînement des tons. Une langue à la fois.

import { h, LANGUES, quand, courbe } from './dom.js';
import { correspond, prononciation, sonPhrase } from './contenu.js';
import { TONS } from './exercices.js';
import { motsDifficiles, tonsDifficiles, syllabesPossibles } from './difficultes.js';
import { jour } from './revision.js';
import { motsDeLigne } from './plan.js';

/** Deux boutons, une langue. */
export function choixLangue(ligne, changer) {
  return h('div', { class: 'langues', role: 'group', 'aria-label': 'Langue' }, ['hsk', 'hk'].map((l) =>
    h('button', { class: l, 'aria-pressed': String(l === ligne), onclick: () => changer(l) }, LANGUES[l][0].toUpperCase() + LANGUES[l].slice(1))));
}

/** Grand écran : tout sur un mot, à droite de la liste. */
function fiche({ contenu, etat, aff, id, ecouter, durs }) {
  const u = aff.u(id);
  const dur = durs.find((d) => d.mot === id);
  return [h('div', { class: `mur ${u.ligne}` }, h('span', { class: 'pron' }, prononciation(u)), aff.car(u), ecouter(id)),
    h('div', { class: 'texte' }, h('h2', {}, u.fr), aff.autre(id), u.note && h('p', { class: 'note' }, aff.riche(u.note)),
      u.phrases.map((p, n) => h('div', { class: 'exemple' }, ecouter(sonPhrase(id, n), 'Écouter la phrase'), h('div', {}, aff.phraseEntiere(id, n), h('p', {}, p.fr), p.aRelire && h('p', { class: 'relire' }, 'Phrase à faire relire')))),
      h('p', { class: 'note' }, `Prochaine révision : ${quand(etat.mots[id].du, jour())}.`),
      dur?.avec.length > 0 && h('p', {}, 'Tu le confonds avec ', dur.avec.slice(0, 3).flatMap((a, i) => [i ? ', ' : '', aff.mot(a, { classe: 'en-ligne' })]), '.'))];
}

export function afficherMots({ contenu, etat, aff, ligne, changer, entete, motLigne, exercer, large, ecouter }) {
  const appris = motsDeLigne(contenu, ligne).filter((id) => etat.mots[id]);
  const durs = motsDifficiles(etat, contenu, ligne);
  const liste = h('ul', { class: 'mots' });
  const compte = h('p', { class: 'note', role: 'status' });
  const zone = h('article', { class: 'fiche', 'aria-live': 'polite' });
  let choisi = null;
  function choisir(id) {
    choisi = id;
    for (const b of liste.querySelectorAll('.choisir')) b.setAttribute('aria-pressed', String(b.dataset.id === id));
    zone.replaceChildren(...fiche({ contenu, etat, aff, id, ecouter, durs }));
  }
  const ligneCourte = (id) => h('li', {}, h('button', { class: 'choisir', 'data-id': id, 'aria-pressed': 'false', onclick: () => { choisir(id); zone.querySelector('.ecoute')?.click(); } }, aff.mot(id), h('span', { class: 'fr' }, aff.u(id).fr)));
  function filtrer(texte) {
    const vus = appris.filter((id) => correspond(aff.u(id), texte));
    if (large) {
      liste.replaceChildren(...vus.map(ligneCourte));
      if (vus.length) choisir(vus.includes(choisi) ? choisi : vus[0]);
    } else liste.replaceChildren(...vus.map((id) => motLigne(id, { detail: `Révision ${quand(etat.mots[id].du, jour())}` })));
    compte.textContent = !vus.length ? 'Aucun mot trouvé.' : `${vus.length} mot${vus.length > 1 ? 's' : ''}`;
  }
  filtrer('');
  return h('div', { class: `ecran detail page-mots ${appris.length ? '' : 'rien'}` }, entete, choixLangue(ligne, changer), large && appris.length > 0 && zone,
    !appris.length ? h('p', { class: 'chapeau' }, `Tes mots de ${LANGUES[ligne]} arriveront ici après ta première leçon.`) : [
      h('section', { class: 'difficultes' }, h('div', { class: 'ligne-titre' }, h('h2', {}, 'Mes difficultés'),
        durs.length > 0 && h('button', { class: 'principal', onclick: exercer }, "M'exercer")),
      durs.length ? h('ul', {}, durs.slice(0, 5).map((d) => h('li', {}, aff.mot(d.mot, { classe: 'en-ligne' }),
        ...(d.avec.length ? [' confondu avec ', aff.mot(d.avec[0], { classe: 'en-ligne' })] : [' à revoir']))))
        : h('p', { class: 'note' }, 'Rien pour le moment. Les mots que tu confonds viendront ici.')),
      h('section', {}, h('h2', {}, 'Mots appris'),
        h('label', { class: 'recherche' }, h('span', {}, 'Chercher'), h('input', {
          type: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: ligne === 'hsk' ? 'xiexie, merci…' : 'mgoi, merci…', oninput: (e) => filtrer(e.target.value),
        })), compte, liste)]);
}

export function afficherTons({ contenu, etat, sonsPresents, ligne, changer, entete, exercer }) {
  const n = Math.min(10, syllabesPossibles(contenu, etat, ligne, sonsPresents).length);
  const durs = tonsDifficiles(etat, ligne).slice(0, 3);
  const assez = n >= 5;
  return h('div', { class: 'ecran detail page-tons' }, entete, choixLangue(ligne, changer),
    h('ul', { class: 'table-tons' }, Object.entries(TONS[ligne]).map(([t, texte]) => h('li', { html: courbe(ligne, t) }, h('strong', {}, `Ton ${t}`), h('span', {}, texte)))),
    durs.length > 0 && h('section', {}, h('h2', {}, 'Tu confonds'),
      h('ul', {}, durs.map((d) => h('li', {}, `le ton ${d.bon} avec le ton ${d.choisi}`)))),
    ligne === 'hk' && h('p', { class: 'note' }, 'Dits seuls, les tons 3 et 6 se ressemblent beaucoup avec cette voix. Ils ne sont jamais opposés ici.'),
    h('footer', { class: 'action' }, assez
      ? h('button', { class: 'principal', onclick: exercer }, `${n} sons à reconnaître`)
      : h('p', {}, sonsPresents.size ? `Fais d'abord une leçon de ${LANGUES[ligne]}.` : 'Le fichier de sons manque.')));
}
