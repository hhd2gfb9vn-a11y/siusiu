// Le plan des lignes : deux lignes, des correspondances qui les relient, le tram au prochain arrêt.

import { h, TRAM, LANGUES, quand } from './dom.js';
import { estMot } from './contenu.js';
import { cleLecon } from './sauvegarde.js';
import { aReviser, jour } from './revision.js';
import { serie, minutes } from './habitude.js';
import { motsDifficiles } from './difficultes.js';
import { lesTickets, texteSerie } from './cadre.js';
import { creerRue } from './rue.js';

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

/** Mots d'une leçon ; ceux d'une correspondance vont par deux. */
export const motsDe = (arret, n) => (arret.idees ? arret.idees.flatMap((x) => [x.hsk, x.hk]) : arret.lecons[n]);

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
const PLI = 4;
const AVANT = 1, APRES = 4; // arrêts gardés autour du chemin en cours, quand le plan est replié
const deplie = { haut: false, bas: false };
const dernieres = {}; // où était chaque tram la dernière fois, pour le voir avancer

/** Le bout du plan à montrer : tout ce qui est en cours sur les lignes, correspondance comprise, avec quelques arrêts autour. */
export function bouts(contenu, etat, rangees) {
  const aFaire = (id) => id && leconsFaites(etat, contenu.arrets.get(id)) < contenu.arrets.get(id).lecons.length;
  const rangs = [rangees.findIndex((r) => aFaire(r.correspondance)), ...contenu.plan.lignes.map((l, cote) => rangees.findIndex((r) => aFaire(r.arrets?.[cote])))].filter((i) => i >= 0);
  if (!rangs.length) return [0, rangees.length];
  const [a, b] = [Math.max(0, Math.min(...rangs) - AVANT), Math.min(rangees.length, Math.max(...rangs) + 1 + APRES)];
  return [a < 2 ? 0 : a, rangees.length - b < 2 ? rangees.length : b]; // replier un seul arrêt ne gagne rien
}

function placesDesTrams(contenu, etat, rangees, debut, fin) {
  const places = {};
  contenu.plan.lignes.forEach((l, cote) => {
    let y = TETE + (debut ? PLI : 0);
    let place = debut ? null : TETE + 0.1; // sous le titre de la ligne, ou caché avec les arrêts repliés
    for (const r of rangees.slice(debut, fin)) {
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

export function afficherPlan({ contenu, etat, garde, avis, ouvrirArret, lancer, reviser, continuer, reglages, mots, carnet, tons, parler, examen, tester, redessiner, large, aff, exercer }) {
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
  const [de, a] = bouts(contenu, etat, rangees);
  const [debut, fin] = [deplie.haut ? 0 : de, deplie.bas ? rangees.length : a];
  const places = placesDesTrams(contenu, etat, rangees, debut, fin);
  const trams = contenu.plan.lignes.filter((l) => places[l.id] != null).map((l) => h('span', { class: `tram ${l.id}`, style: `top:${dernieres[l.id] ?? places[l.id]}rem`, html: TRAM }));
  requestAnimationFrame(() => requestAnimationFrame(() => trams.forEach((t) => { t.style.top = `${places[t.classList[1]]}rem`; })));
  Object.assign(dernieres, places);
  /** Longueur de chaque ligne : elle s'arrête à son terminus. */
  const bout = (cote) => {
    const dernier = rangees.findLastIndex((r) => r.arrets?.[cote]);
    if (dernier < debut) return 0;
    const y = rangees.slice(debut, Math.min(dernier, fin)).reduce((s, r) => s + (r.arrets ? ARRET : CORRESPONDANCE), TETE + (debut ? PLI : 0));
    return dernier < fin ? y + ARRET / 2 : y + (fin < rangees.length ? PLI : 0);
  };
  const pli = (texte, cle) => h('button', { class: 'pli', onclick: () => { deplie[cle] = true; redessiner(); if (cle === 'haut') requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, 0))); } }, texte);
  const nouveau = !Object.keys(etat.lecons).length && !garde;
  const essai = () => h('section', { class: 'essai' }, h('p', {}, 'Tu connais déjà un peu de chinois ? Un petit test trouve ton premier arrêt.'),
    h('div', { class: 'deux' }, contenu.plan.lignes.map((l) => h('button', { class: `contour ${l.id}`, onclick: () => tester(l.id) }, `Test de ${l.langue}`))));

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
  const habitude = Object.keys(etat.jours).length > 0 && h('section', { class: 'habitude', 'aria-label': 'Tes tickets' },
    lesTickets(etat, aujourdhui), h('p', {}, texteSerie(serie(etat, aujourdhui)),
      h('small', {}, faites >= objectif ? `Objectif atteint : ${faites} min` : `${faites} min sur ${objectif} aujourd'hui`)));

  if (large) return accueil();

  // Le plan s'ouvre devant le prochain arrêt, sauf s'il y a un avis à lire en haut.
  const devant = garde ? garde.arret : suite?.arret.id;
  requestAnimationFrame(() => {
    const [b, bas] = [document.querySelector('.carte .vise'), document.querySelector('.plan .action')];
    if (!b || !bas || document.querySelector('.plan > .avis')) return;
    const trop = b.getBoundingClientRect().bottom + 24 - bas.getBoundingClientRect().top;
    if (trop > 0) scrollBy(0, trop);
  });

  return h('div', { class: 'ecran plan' },
    h('header', { class: 'girouette' },
      h('div', { class: 'enseigne' }, h('h1', {}, 'Siu Siu'), h('span', { lang: 'yue-Hant-HK' }, '少少')),
      h('button', { class: 'reglages', onclick: reglages }, 'Réglages'),
      h('p', { class: 'defile cible' }, h('span', { class: 'etiquette' }, garde ? 'Leçon interrompue' : suite ? 'Prochain arrêt' : 'Terminus'),
        h('span', { class: 'destination' }, garde ? contenu.arrets.get(garde.arret).nom : suite ? suite.arret.nom : 'Tout est fait'))),
    avis,
    habitude,
    nouveau && essai(),
    h('div', { class: 'carte', style: `--fin-hsk:${bout(0)}rem;--fin-hk:${bout(1)}rem` },
      h('div', { class: 'tete' }, contenu.plan.lignes.map((l) => h('p', { class: `terminus ${l.id}` }, h('strong', {}, l.nom), h('span', {}, l.langue)))),
      debut > 0 && pli('Voir le début du plan', 'haut'),
      rangees.slice(debut, fin).map((r) => (r.arrets
        ? h('div', { class: 'rangee' }, r.arrets.map((id, i) => arretBouton(id, `${contenu.plan.lignes[i].id} ${id && id === devant ? 'vise' : ''}`)))
        : h('div', { class: 'rangee' }, arretBouton(r.correspondance, `correspondance ${r.correspondance === devant ? 'vise' : ''}`)))),
      fin < rangees.length ? pli('Voir la suite du plan', 'bas') : h('p', { class: 'suite' }, 'Terminus'), trams),
    lignes.some((l) => l.appris.length) && h('div', { class: 'revisions' }, lignes.map(revision),
      h('nav', { class: 'deux' }, h('button', { class: 'contour', onclick: mots }, 'Mes mots'), h('button', { class: 'contour', onclick: carnet }, 'Carnet'), h('button', { class: 'contour', onclick: tons }, 'Tons'), h('button', { class: 'contour', onclick: parler }, 'Parler'), h('button', { class: 'contour', onclick: examen }, 'Examen'))),
    h('footer', { class: 'action' }, action()));

  /** Grand écran : la rue sur toute la largeur, puis trois colonnes. */
  function accueil() {
    const avancee = Object.fromEntries(contenu.plan.lignes.map((l, cote) => {
      let a = null;
      rangees.forEach((e, rang) => {
        const id = e.arrets?.[cote];
        const n = id ? leconsFaites(etat, contenu.arrets.get(id)) : 0;
        if (n && (!a || a.part === 1)) a = { rang, part: n / contenu.arrets.get(id).lecons.length };
      });
      return [l.id, a];
    }));
    const cible = garde ? contenu.arrets.get(garde.arret) : due ? null : suite?.arret;
    const arret = (id, classe) => {
      const b = arretBouton(id, `${classe} ${id === cible?.id ? 'prochain' : ''}`);
      const a = contenu.arrets.get(id);
      // Au survol : les mots de l'arrêt.
      b.append(h('span', { class: 'apercu', 'aria-hidden': 'true' }, (a.idees ? a.idees.flatMap((x) => [x.hsk, x.hk]) : a.lecons.flat()).map((m) => aff.car(aff.u(m), `car ${aff.u(m).ligne}`))));
      return b;
    };
    const [etiquette, titre, liste] = garde ? ['Leçon interrompue', cible.nom, motsDe(cible, garde.numero)]
      : due ? ["C'est le moment de réviser", `${due.dus.length} mot${due.dus.length > 1 ? 's' : ''} de ${due.langue}`, due.dus]
        : suite ? ['Prochaine leçon', suite.arret.nom, motsDe(suite.arret, suite.n)] : ['Terminus', 'Tout est fait', []];
    const durs = contenu.plan.lignes.flatMap((l) => motsDifficiles(etat, contenu, l.id).map((d) => ({ ...d, ligne: l.id }))).sort((a, b) => b.poids - a.poids);
    return h('div', { class: 'ecran plan accueil' },
      h('header', { class: 'tete-accueil' }, h('h1', {}, 'Où veux-tu aller ?'), h('p', {}, 'Choisis un arrêt dans la rue, ou suis la prochaine étape.')),
      avis,
      creerRue({ contenu, etages: rangees, arret, avancee }),
      h('div', { class: 'colonnes' },
        h('section', { class: 'cible etape' }, h('p', { class: 'etiquette' }, etiquette), h('h2', { class: 'destination' }, titre),
          liste.length > 0 && h('p', { class: 'apercu-mots' }, liste.slice(0, 5).map((id) => aff.mot(id))),
          h('footer', { class: 'action' }, action(), (garde || due) && suite && suite.arret !== cible && h('button', { class: 'contour', onclick: () => lancer(suite.arret, suite.n) }, 'Leçon suivante'))),
        h('section', {}, h('h2', {}, 'À réviser'), lignes.some((l) => l.appris.length) ? lignes.map(revision) : nouveau ? essai() : h('p', { class: 'note' }, 'Les mots de tes leçons reviendront ici : demain, puis de moins en moins souvent.')),
        h('section', { class: 'difficultes' }, h('h2', {}, 'Mes difficultés'),
          durs.length ? [h('ul', {}, durs.slice(0, 3).map((d) => h('li', {}, aff.mot(d.mot, { classe: 'en-ligne' }), ...(d.avec.length ? [' confondu avec ', aff.mot(d.avec[0], { classe: 'en-ligne' })] : [' à revoir'])))),
            h('button', { class: 'contour', onclick: () => exercer(durs[0].ligne) }, `S'exercer en ${LANGUES[durs[0].ligne]}`)]
            : h('p', { class: 'note' }, "Rien pour le moment. Les mots que tu confonds viendront ici."))));
  }
}
