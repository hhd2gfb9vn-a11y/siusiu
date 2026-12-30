// Le plan des lignes : deux lignes, des correspondances qui les relient, le tram au prochain arrêt.

import { h, TRAM, LANGUES, quand } from './dom.js';
import { estMot } from './contenu.js';
import { cleLecon } from './sauvegarde.js';
import { aReviser, jour } from './revision.js';
import { serie, semaine, minutes } from './habitude.js';

export const leconsFaites = (etat, arret) => arret.lecons.filter((_, i) => etat.lecons[cleLecon(arret.id, i)]).length;

/** Étages du plan, de haut en bas : les arrêts de même rang, puis les correspondances qu'ils ouvrent. */
export function etages(contenu) {
  const { lignes, correspondances } = contenu.plan;
  const rang = (id) => Math.max(...lignes.map((l) => l.arrets.indexOf(id)));
  const sortie = [];
  for (let i = 0; i < Math.max(...lignes.map((l) => l.arrets.length)); i++) {
    sortie.push({ arrets: lignes.map((l) => l.arrets[i] ?? null) });
    for (const c of correspondances) if (Math.max(...contenu.arrets.get(c).apres.map(rang)) === i) sortie.push({ correspondance: c });
  }
  return sortie;
}

/** Première leçon pas encore faite, dans l'ordre du plan. Un arrêt commencé passe d'abord. */
export function prochaine(contenu, etat) {
  const ids = etages(contenu).flatMap((e) => e.arrets?.filter(Boolean) ?? [e.correspondance]);
  const entame = (id) => { const a = contenu.arrets.get(id); const n = leconsFaites(etat, a); return n > 0 && n < a.lecons.length; };
  for (const id of [...ids.filter(entame), ...ids]) {
    const arret = contenu.arrets.get(id);
    const n = arret.lecons.findIndex((_, i) => !etat.lecons[cleLecon(id, i)]);
    if (n >= 0) return { arret, n };
  }
  return null;
}

export const motsDeLigne = (contenu, ligne) => [...contenu.unites.values()].filter((u) => estMot(u) && u.ligne === ligne).map((u) => u.id);

const etatArret = (faites, total) => (faites === total ? 'Terminé' : total === 1 ? '1 leçon' : faites ? `Leçon ${faites + 1} sur ${total}` : `${total} leçons`);

// Hauteurs en rem, comme dans style.css.
const TETE = 5.5;
const ARRET = 7;
const CORRESPONDANCE = 7;
const dernieres = {}; // où était chaque tram la dernière fois, pour le voir avancer

function placesDesTrams(contenu, etat, rangees) {
  const places = {};
  contenu.plan.lignes.forEach((l, cote) => {
    let y = TETE;
    let place = TETE + 0.1; // sous le titre de la ligne
    for (const r of rangees) {
      const milieu = y + (r.arrets ? ARRET : CORRESPONDANCE) / 2;
      const id = r.arrets?.[cote];
      if (id) {
        const a = contenu.arrets.get(id);
        const faites = leconsFaites(etat, a);
        if (faites) place = milieu - (faites === a.lecons.length ? 1.9 : 2.7);
        if (faites < a.lecons.length) break;
      }
      y += r.arrets ? ARRET : CORRESPONDANCE;
    }
    places[l.id] = place;
  });
  return places;
}

export function afficherPlan({ contenu, etat, garde, avis, ouvrirArret, lancer, reviser, continuer, reglages, mots, tons }) {
  const aujourdhui = jour();
  const suite = prochaine(contenu, etat);
  const lignes = contenu.plan.lignes.map((l) => {
    const ids = motsDeLigne(contenu, l.id);
    const appris = ids.filter((i) => etat.mots[i]);
    return { ...l, appris, dus: aReviser(etat.mots, ids, aujourdhui), prochain: appris.map((i) => etat.mots[i].du).sort()[0] };
  });
  const rangees = etages(contenu);

  const arretBouton = (id, classe) => {
    if (!id) return h('span', {});
    const a = contenu.arrets.get(id);
    const faites = leconsFaites(etat, a);
    return h('button', { class: `arret ${classe} ${faites === a.lecons.length ? 'fini' : ''}`, onclick: () => ouvrirArret(a) },
      h('span', { class: 'rond' }), h('span', { class: 'plaque' }, h('strong', {}, a.nom), h('small', {}, etatArret(faites, a.lecons.length))));
  };
  const places = placesDesTrams(contenu, etat, rangees);
  const trams = contenu.plan.lignes.map((l) => h('span', { class: `tram ${l.id}`, style: `top:${dernieres[l.id] ?? places[l.id]}rem`, html: TRAM }));
  requestAnimationFrame(() => requestAnimationFrame(() => trams.forEach((t, i) => { t.style.top = `${places[contenu.plan.lignes[i].id]}rem`; })));
  Object.assign(dernieres, places);

  const revision = (l) => {
    if (!l.appris.length) return null;
    const n = l.dus.length;
    return h('section', { class: `a-reviser ${l.id}` },
      h('div', {}, h('h2', {}, l.langue[0].toUpperCase() + l.langue.slice(1)),
        h('p', {}, n ? `${n} mot${n > 1 ? 's' : ''} à réviser aujourd'hui` : `Prochaine révision ${quand(l.prochain, aujourdhui)}`)),
      h('button', { class: 'contour', 'aria-label': `${n ? 'Réviser' : "S'entraîner"} en ${l.langue}`, onclick: () => reviser(l.id, n > 0) }, n ? 'Réviser' : "S'entraîner"));
  };
  const due = lignes.find((l) => l.dus.length);

  // Un seul bouton plein : la leçon interrompue, puis les révisions, puis la leçon suivante.
  const action = () => {
    if (garde) return h('button', { class: 'principal', onclick: continuer }, `Reprendre « ${contenu.arrets.get(garde.arret).nom} »`);
    if (due) return h('button', { class: 'principal', onclick: () => reviser(due.id, true) }, `Réviser le ${due.langue}`);
    if (!suite) return h('p', {}, 'Tu as fait tous les arrêts ouverts. Reviens demain pour réviser.');
    return h('button', { class: 'principal', onclick: () => lancer(suite.arret, suite.n) },
      suite.arret.ligne === 'corr' ? 'Prendre la correspondance' : `Leçon ${suite.n + 1} de ${LANGUES[suite.arret.ligne]}`);
  };

  const faites = minutes(etat, aujourdhui);
  const { objectif } = etat.reglages;
  const n = serie(etat, aujourdhui);
  const tickets = semaine(etat, aujourdhui);
  const habitude = Object.keys(etat.jours).length > 0 && h('section', { class: 'habitude', 'aria-label': 'Tes tickets' },
    h('ol', { class: 'tickets', 'aria-label': `${tickets.filter((t) => t.ticket).length} tickets en sept jours` }, tickets.map((t) => h('li', { class: t.ticket ? 'pris' : '' }))),
    h('p', {}, n ? (n > 1 ? `${n} tickets d'affilée` : 'Premier ticket') : 'Un ticket par jour où tu pratiques',
      h('small', {}, faites >= objectif ? `Objectif atteint : ${faites} min` : `${faites} min sur ${objectif} aujourd'hui`)));

  return h('div', { class: 'ecran plan' },
    h('header', { class: 'girouette' },
      h('div', { class: 'enseigne' }, h('h1', {}, 'Siu Siu'), h('span', { lang: 'yue-Hant-HK' }, '少少')),
      h('button', { class: 'reglages', onclick: reglages }, 'Réglages'),
      h('p', { class: 'defile' }, h('span', { class: 'etiquette' }, suite ? 'Prochain arrêt' : 'Terminus'),
        h('span', { class: 'destination' }, suite ? suite.arret.nom : 'Tout est fait'))),
    avis,
    habitude,
    h('div', { class: 'carte' },
      h('div', { class: 'tete' }, contenu.plan.lignes.map((l) => h('p', { class: `terminus ${l.id}` }, h('strong', {}, l.nom), h('span', {}, l.langue)))),
      rangees.map((r) => (r.arrets
        ? h('div', { class: 'rangee' }, r.arrets.map((id, i) => arretBouton(id, contenu.plan.lignes[i].id)))
        : h('div', { class: 'rangee' }, arretBouton(r.correspondance, 'correspondance')))),
      trams, h('p', { class: 'suite' }, 'Arrêts suivants en construction')),
    lignes.some((l) => l.appris.length) && h('div', { class: 'revisions' }, lignes.map(revision),
      h('nav', { class: 'deux' }, h('button', { class: 'contour', onclick: mots }, 'Mes mots'), h('button', { class: 'contour', onclick: tons }, 'Tons'))),
    h('footer', { class: 'action' }, action()));
}
