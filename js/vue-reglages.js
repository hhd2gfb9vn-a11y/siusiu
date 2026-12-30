// Réglages : écriture, objectif, progression, sons et sources.

import { h } from './dom.js';
import { OBJECTIFS } from './habitude.js';

const SOURCES = [
  ['Mots du HSK 1', 'HSKStory, HSK 3.0 Vocabulary Lists', 'https://github.com/bezlant/hsk-3-vocabulary', 'CC BY-SA 4.0'],
  ['Pinyin et définitions de cette liste', 'CC-CEDICT', 'https://www.mdbg.net/chinese/dictionary?page=cedict', 'CC BY-SA 4.0'],
  ['Grammaire, seconde liste de contrôle', 'Xue Chinese, HSK 3.0 Study Reference', 'https://github.com/yudistiraashadi/hsk-3-0-study-reference', 'MIT'],
  ['Contrôle du jyutping', 'CC-Canto, Pleco Software', 'https://cantonese.org', 'CC BY-SA 3.0'],
  ['Contrôle des traductions', 'CFDICT, Chine Informations', 'https://chine.in/mandarin/dictionnaire/CFDICT/', 'CC BY-SA 3.0'],
];

export function afficherReglages({ etat, nombreSons, manquants, surMac, horsConnexion, message, entete, changer, importer, importerSons, exporter }) {
  const avis = h('p', { class: 'avis', role: 'status', hidden: !message }, message);
  const choix = (nom, valeur, actuel, texte, clic) => h('label', {}, h('input', { type: 'radio', name: nom, value: valeur, checked: actuel === valeur, onchange: clic }), texte);
  const champ = (id, importer) => h('input', {
    type: 'file', accept: '.json,application/json', class: 'hors-ecran', id, tabindex: -1, 'aria-hidden': 'true',
    onchange: async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try { await importer(await f.text()); } catch (err) { avis.textContent = err.message; avis.hidden = false; avis.scrollIntoView({ block: 'nearest' }); }
    },
  });
  const fichier = champ('import', importer);
  const fichierSons = champ('import-sons', importerSons);
  const etatSons = !nombreSons ? "Les sons manquent : les exercices d'écoute sont masqués."
    : `${nombreSons} sons, voix du Mac : Tingting en mandarin, Sinji en cantonais.${manquants ? ` Il en manque ${manquants} : refais le fichier sur le Mac.` : ''}`;
  return h('div', { class: 'ecran detail page-reglages' }, entete, avis,
    h('section', {}, h('h2', {}, 'Écriture du mandarin'),
      h('fieldset', {}, h('legend', { class: 'hors-ecran' }, 'Écriture du mandarin'),
        choix('ecriture', 'trad', etat.reglages.ecriture, 'Traditionnelle, celle de Hong Kong', () => changer('ecriture', 'trad')),
        choix('ecriture', 'simp', etat.reglages.ecriture, 'Simplifiée, celle du HSK', () => changer('ecriture', 'simp'))),
      h('p', { class: 'note' }, "L'autre écriture reste visible sur les mots nouveaux. Le cantonais est toujours en traditionnel.")),
    h('section', {}, h('h2', {}, 'Objectif du jour'),
      h('fieldset', { class: 'en-rang' }, h('legend', { class: 'hors-ecran' }, 'Objectif du jour'),
        OBJECTIFS.map((n) => choix('objectif', n, etat.reglages.objectif, `${n} min`, () => changer('objectif', n)))),
      h('p', { class: 'note' }, 'Seul le temps actif compte. Un jour manqué ne casse pas ta série de tickets, deux de suite oui.')),
    h('section', {}, h('h2', {}, 'Progression'), h('p', { class: 'note' }, surMac
      ? 'Elle est gardée dans cette app, avec une copie dans le dossier du projet sur ton Mac. Importer remplace la progression actuelle.'
      : 'Elle est gardée dans cet appareil seulement. Exporte-la de temps en temps. Importer remplace la progression actuelle.'),
      h('div', { class: 'deux' }, h('button', { class: 'contour', onclick: exporter }, 'Exporter'), h('button', { class: 'contour', onclick: () => fichier.click() }, 'Importer')), fichier),
    h('section', {}, h('h2', {}, 'Sons'), h('p', { class: 'note' }, etatSons),
      !surMac && h('p', { class: 'note' }, "Envoie « siusiu-sons.json » depuis le Mac par AirDrop, enregistre-le dans Fichiers, puis choisis-le ici."),
      !surMac && h('button', { class: 'contour', onclick: () => fichierSons.click() }, nombreSons ? 'Remplacer les sons' : 'Ajouter les sons'), !surMac && fichierSons),
    !surMac && h('section', {}, h('h2', {}, 'Sans connexion'), h('p', { class: 'note' }, horsConnexion ? "L'app est rangée dans cet appareil : elle marche en mode avion." : "L'app n'est pas encore rangée dans cet appareil. Garde la connexion, puis rouvre-la.")),
    h('section', {}, h('h2', {}, 'Sources'), h('ul', { class: 'sources' }, SOURCES.map(([role, nom, url, licence]) =>
      h('li', {}, h('strong', {}, role), h('a', { href: url, target: '_blank', rel: 'noopener' }, nom), h('small', {}, licence)))),
    h('p', { class: 'note' }, "Quelques formes ont été corrigées pour suivre l'usage de Hong Kong. Les phrases en cantonais attendent la relecture d'une personne qui le parle.")));
}
