// Démarre l'app et passe d'un écran à l'autre.

import { assembler, sonPhrase, sonsAttendus } from './contenu.js';
import { creerAffichage, h, HAUT_PARLEUR, LANGUES, quand } from './dom.js';
import { creerMenu, grand } from './cadre.js';
import { afficherPlan, leconsFaites, motsDe, motsDeLigne, prochaine } from './plan.js';
import { afficherLecon } from './vue-lecon.js';
import { afficherMots, afficherTons } from './vue-mots.js';
import { afficherCarnet } from './vue-carnet.js';
import { dansLeCarnet } from './carnet.js';
import { afficherAccueilParler, afficherParler } from './vue-parler.js';
import { afficherAccueilExamen, afficherExamen, afficherBilan } from './vue-examen.js';
import { afficherReglages } from './vue-reglages.js';
import * as L from './lecon.js';
import * as D from './difficultes.js';
import * as T from './depart.js';
import * as E from './examen.js';
import * as sauvegarde from './sauvegarde.js';
import * as sons from './sons.js';
import * as habitude from './habitude.js';
import { aReviser, jour } from './revision.js';

const racine = document.getElementById('app');
const hasard = Math.random;
const surIphoneSansInstaller = navigator.standalone === false && navigator.maxTouchPoints > 1;
const stockage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw new Error('refusé'); }, removeItem() {} }; } })();

let contenu;
let surMac = false; // vrai si le petit serveur du Mac répond
let etat = sauvegarde.charger(stockage);
let stockageRefuse = false;
let copiePossible = false;
let affiche = null; // l'écran à redessiner si les données changent ailleurs, sauf pendant une leçon
let jourAffiche = jour();
let dernierGeste = Date.now();

// ---- Progression

let attente;
function copierSurMac() {
  clearTimeout(attente);
  attente = null;
  if (!copiePossible || sauvegarde.estVide(etat)) return;
  fetch('/progression', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: sauvegarde.exporter(etat), keepalive: true }).catch(() => {});
}
function garder() {
  stockageRefuse = !sauvegarde.enregistrer(stockage, etat);
  attente ??= setTimeout(copierSurMac, 800);
}
/** Compte le temps passé depuis le dernier geste. */
function geste() {
  const maintenant = Date.now();
  habitude.ajouterTemps(etat, jour(), habitude.tempsActif(dernierGeste, maintenant));
  dernierGeste = maintenant;
}

// ---- Écrans simples

const majMenu = creerMenu(document.getElementById('menu'), { accueil: () => plan(), mots: () => mots(), carnet: () => carnet(), tons: () => tons(), parler: () => parler(), examen: () => examen(), reglages: () => reglages() });
grand.addEventListener('change', () => affiche?.());

function ecran(titre, contenuEcran, redessiner = null, entree = '') {
  document.body.classList.remove('en-lecon');
  majMenu(etat, entree);
  sons.arreter();
  document.onkeydown = null;
  affiche = redessiner;
  jourAffiche = jour();
  document.title = titre ? `${titre} · Siu Siu` : 'Siu Siu';
  racine.replaceChildren(contenuEcran);
  scrollTo(0, 0);
}
const affichage = () => creerAffichage(contenu, etat);
const entete = (titre, classe = '') => h('header', { class: `barre titre ${classe}` },
  h('button', { class: 'fermer', 'aria-label': 'Retour au plan', onclick: plan }, '←'), h('h1', {}, titre));

function leconGardee() {
  const garde = sauvegarde.lireLecon(stockage);
  return garde && L.reprendre(contenu, garde) ? garde : null;
}

function plan() {
  const avis = stockageRefuse && h('p', { class: 'avis' }, 'Ce navigateur refuse de garder ta progression. Exporte-la dans les réglages avant de fermer.');
  ecran('', afficherPlan({
    contenu, etat, avis: [avis, avisSons()], garde: leconGardee(), ouvrirArret, lancer, reviser, continuer, reglages: () => reglages(), mots, carnet, tons, parler, examen, tester, redessiner: plan, large: grand.matches, aff: affichage(), exercer: difficultes,
  }), plan, 'accueil');
}

/** Dit quoi faire quand les sons manquent, selon l'appareil. */
function avisSons() {
  if (sons.disponibles().size) return null;
  if (surMac) return h('p', { class: 'avis' }, "Le fichier de sons manque : les exercices d'écoute sont masqués.");
  // Sur iPhone, l'app de l'écran d'accueil ne partage rien avec Safari : inutile d'importer les sons ici.
  if (surIphoneSansInstaller) return h('p', { class: 'avis' }, "Installe d'abord Siu Siu : menu Partager, puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis cet écran, avec son icône.");
  return h('div', { class: 'avis' }, h('p', {}, "Il manque les sons : les exercices d'écoute sont masqués."), h('button', { class: 'contour', onclick: () => reglages() }, 'Ajouter les sons'));
}

const ecouter = (id, texte = 'Écouter') => sons.disponibles().has(id) && h('button', { class: 'ecoute', 'aria-label': texte, onclick: () => sons.dire(id), html: HAUT_PARLEUR });

function motLigne(id, { rate = false, detail = '' } = {}) {
  const aff = affichage();
  const son = ecouter(id, `Écouter ${aff.u(id).trad}`);
  return h('li', {}, aff.mot(id), h('span', { class: 'fr' }, aff.u(id).fr, rate && h('small', { class: 'a-revoir' }, 'À revoir'), detail && h('small', {}, detail)), son);
}

function mots(ligne = 'hsk') {
  if (typeof ligne !== 'string') ligne = motsDeLigne(contenu, 'hsk').some((i) => etat.mots[i]) ? 'hsk' : 'hk';
  ecran('Mes mots', afficherMots({ contenu, etat, aff: affichage(), ligne, changer: mots, entete: entete('Mes mots'), motLigne, exercer: () => difficultes(ligne), large: grand.matches, ecouter }), () => mots(ligne), 'mots');
}

/** S'ouvre sur la langue où il y a le plus de cartes à voir : le cantonais, sauf si seul le mandarin a commencé. */
function carnet(ligne) {
  if (typeof ligne !== 'string') ligne = Object.keys(etat.mots).some((m) => dansLeCarnet(m) && m.startsWith('hk-')) || !Object.keys(etat.mots).some(dansLeCarnet) ? 'hk' : 'hsk';
  ecran('Carnet', afficherCarnet({ contenu, etat, aff: affichage(), ligne, changer: carnet, entete: entete('Carnet'), ecouter, ouvrirArret }), () => carnet(ligne), 'carnet');
}

function tons(ligne = 'hsk') {
  if (typeof ligne !== 'string') ligne = 'hsk';
  ecran('Tons', afficherTons({ contenu, etat, ligne, changer: tons, entete: entete('Tons'), sonsPresents: sons.disponibles(), exercer: () => exercerTons(ligne) }), () => tons(ligne), 'tons');
}

/** Un écran plein, sans menu, comme une leçon. */
function pleinEcran(titre) {
  sons.reveiller();
  dernierGeste = Date.now();
  affiche = null;
  document.body.classList.add('en-lecon');
  document.title = `${titre} · Siu Siu`;
  scrollTo(0, 0);
}

function parler(ligne = 'hsk') {
  if (typeof ligne !== 'string') ligne = 'hsk';
  const nombre = D.motsADire(contenu, etat, ligne, sons.disponibles(), hasard).length;
  ecran('Parler', afficherAccueilParler({ ligne, changer: parler, entete: entete('Parler'), nombre, sonsPresents: sons.disponibles().size > 0, commencer: () => direDesMots(ligne) }), () => parler(ligne), 'parler');
}

function direDesMots(ligne) {
  pleinEcran('Parler');
  const choisis = D.motsADire(contenu, etat, ligne, sons.disponibles(), hasard);
  afficherParler({
    racine, mots: choisis, ligne, aff: affichage(), surGeste: geste,
    quitter() { geste(); garder(); parler(ligne); },
    terminer(dits) {
      geste();
      const ticket = dits.length > 0 && habitude.poinconner(etat, jour());
      garder();
      arrivee({ etiquette: 'Parler', nom: 'Terminé', session: { rates: new Set() }, ticket, mots: choisis, retour: ['Parler encore', () => parler(ligne)],
        bilan: dits.length ? `${dits.length} mot${dits.length > 1 ? 's' : ''} dit${dits.length > 1 ? 's' : ''} à voix haute.` : 'Aucun mot enregistré cette fois.' });
    },
  });
}

function examen() {
  const tous = motsDeLigne(contenu, 'hsk');
  ecran('Examen blanc', afficherAccueilExamen({
    etat, entete: entete('Examen blanc'), total: tous.length, sus: tous.filter((m) => etat.mots[m]).length, sonsPresents: sons.disponibles().size > 0, commencer: passerExamen,
  }), examen, 'examen');
}

function passerExamen() {
  pleinEcran('Examen blanc');
  const questions = E.creerExamen(contenu, contenu.examen, hasard);
  sons.charger(E.sonsDe(questions));
  // Comme au vrai examen : toujours en simplifié, quel que soit le réglage.
  const aff = creerAffichage(contenu, { reglages: { ecriture: 'simp' } });
  afficherExamen({
    racine, contenu, aff, questions, surGeste: geste,
    quitter() { geste(); garder(); examen(); },
    terminer(reponses) {
      geste();
      const bilan = E.noter(questions, reponses);
      const revus = bilan.mots.filter((m) => etat.mots[m]);
      revus.forEach((m) => sauvegarde.noterMot(etat, m, false));
      E.ranger(etat, bilan, jour());
      const ticket = habitude.poinconner(etat, jour());
      garder();
      ecran('Examen blanc', afficherBilan({ contenu, aff, bilan, revus: revus.length, ticket: ticketDuJour(ticket), ecouter, plan, refaire: examen }));
      sons.cloche(2);
      racine.querySelector('.chapeau').focus({ preventScroll: true });
    },
  });
}

function reglages(message = '') {
  ecran('Réglages', afficherReglages({
    etat, message, surMac, nombreSons: sons.disponibles().size, manquants: sonsAttendus(contenu).filter((id) => !sons.disponibles().has(id)).length,
    horsConnexion: Boolean(navigator.serviceWorker?.controller), entete: entete('Réglages'),
    changer(nom, valeur) { etat.reglages[nom] = valeur; garder(); },
    importer(texte) {
      etat = sauvegarde.importer(stockage, texte);
      sauvegarde.garderLecon(stockage, null);
      garder();
      reglages('Progression importée.');
    },
    async importerSons(texte) { reglages(`${await sons.importer(texte)} sons ajoutés.`); },
    exporter() {
      const fichier = new File([sauvegarde.exporter(etat)], `siusiu-${jour()}.json`, { type: 'application/json' });
      const telecharger = () => {
        const url = URL.createObjectURL(fichier);
        h('a', { href: url, download: fichier.name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      };
      // Dans une app de l'écran d'accueil, iOS gère mal les téléchargements : on passe par la feuille de partage.
      if (surMac || !navigator.canShare?.({ files: [fichier] })) telecharger();
      else navigator.share({ files: [fichier] }).catch((e) => { if (e.name !== 'AbortError') telecharger(); });
    },
  }), reglages, 'reglages');
}

function ouvrirArret(arret) {
  const correspondance = arret.ligne === 'corr';
  const aFaire = arret.lecons.findIndex((_, i) => !etat.lecons[sauvegarde.cleLecon(arret.id, i)]);
  const finis = (a) => leconsFaites(etat, contenu.arrets.get(a)) === contenu.arrets.get(a).lecons.length;
  const ligne = contenu.plan.lignes.find((l) => l.id === arret.ligne)?.arrets ?? [];
  const avant = correspondance ? arret.apres : ligne.slice(0, ligne.indexOf(arret.id));
  ecran(arret.nom, h('div', { class: `ecran detail page-arret ${correspondance ? 'seule' : ''}` },
    entete(arret.nom, arret.ligne),
    h('p', { class: 'chapeau' }, correspondance ? 'Mandarin et cantonais, côte à côte.' : `Arrêt de ${LANGUES[arret.ligne]}, ${arret.lecons.flat().length} mots.`),
    !avant.every(finis) && h('div', { class: 'avis' }, h('p', {}, `Plus facile après ${avant.length > 1 ? 'les arrêts précédents' : "l'arrêt précédent"}, mais tu peux essayer maintenant.`),
      !correspondance && h('button', { class: 'contour', onclick: () => tester(arret.ligne) }, 'Je les connais déjà : faire le test')),
    arret.lecons.map((motsLecon, i) => {
      const faite = etat.lecons[sauvegarde.cleLecon(arret.id, i)];
      const nom = correspondance ? 'La leçon' : `Leçon ${i + 1}`;
      return h('section', {},
        h('div', { class: 'ligne-titre' }, h('h2', {}, nom),
          h('button', { class: i === aFaire ? 'principal' : 'contour', 'aria-label': `${faite ? 'Refaire' : 'Commencer'} : ${nom}`, onclick: () => lancer(arret, i) }, faite ? 'Refaire' : 'Commencer')),
        h('ul', { class: 'mots' }, motsDe(arret, i).map((id) => motLigne(id))));
    })), () => ouvrirArret(arret), 'accueil');
}

// ---- Leçons et exercices

function sonsDe(etapes) {
  return [...new Set(etapes.flatMap((q) => [q.son, q.mot, q.bonne, q.hsk, q.hk, ...(q.choix ?? []), ...(q.tuiles ?? []), ...(q.gauche ?? []),
    ...(contenu.unites.get(q.mot)?.phrases ?? []).map((_, n) => sonPhrase(q.mot, n))]))].filter((x) => typeof x === 'string');
}

/** Joue une suite d'étapes. `apresReponse` note chaque réponse, `finir` range le résultat et montre l'arrivée. */
function jouer({ session, titre, avis, depart = plan, avantEtape, apresReponse, finir }) {
  sons.reveiller();
  sons.charger(sonsDe(session.etapes));
  dernierGeste = Date.now();
  affiche = null;
  document.body.classList.add('en-lecon');
  afficherLecon({
    racine, contenu, aff: affichage(), etat, session, hasard, titre, avis, avantEtape, surGeste: geste,
    quitter() { garder(); depart(); },
    surReponse(q, reponse, juste) {
      if (!session.test) D.retenir(etat, contenu, q, reponse);
      apresReponse?.(q, juste);
      garder();
    },
    terminer() {
      geste();
      const ticket = habitude.poinconner(etat, jour());
      finir(ticket);
    },
  });
}

function lancerSession(arret, numero, session) {
  jouer({
    session, titre: arret.nom, avis: 'Tu pourras la reprendre à cet endroit.',
    avantEtape: () => sauvegarde.garderLecon(stockage, L.suspendre(session, arret.id, numero)),
    finir(ticket) {
      const nouvelles = motsDe(arret, numero).filter((m) => dansLeCarnet(m) && !etat.mots[m]);
      sauvegarde.garderLecon(stockage, null);
      sauvegarde.finirLecon(etat, arret.id, numero, arret.lecons[numero], session.rates);
      garder();
      arrivee({ etiquette: 'Arrivée', nom: arret.nom, arret, session, ticket, mots: motsDe(arret, numero), nouvelles, suite: true });
    },
  });
}
const lancer = (arret, numero) => lancerSession(arret, numero, L.demarrer(L.creerLecon(contenu, arret.id, numero, { sons: sons.disponibles(), hasard })));

function continuer() {
  const garde = leconGardee();
  if (!garde) { plan(); return; }
  lancerSession(contenu.arrets.get(garde.arret), garde.numero, L.reprendre(contenu, garde));
}

const COMPTE = 'Tes réponses sont déjà comptées.';

function reviser(ligne, dus) {
  const ids = motsDeLigne(contenu, ligne).filter((i) => etat.mots[i]);
  const choisis = (dus ? aReviser(etat.mots, ids, jour()) : [...ids].sort(() => hasard() - 0.5)).slice(0, 12);
  const session = L.demarrer(L.creerRevision(contenu, choisis, etat.mots, { sons: sons.disponibles(), hasard }));
  const notes = new Set();
  jouer({
    session, titre: 'Révision', avis: COMPTE,
    // Seule la première réponse compte.
    apresReponse(q, juste) {
      if (notes.has(q.mot)) return;
      notes.add(q.mot);
      sauvegarde.noterMot(etat, q.mot, juste);
    },
    finir(ticket) { garder(); arrivee({ etiquette: 'Révision', nom: 'Terminée', session, ticket, mots: choisis }); },
  });
}

function difficultes(ligne) {
  const vus = motsDeLigne(contenu, ligne).filter((i) => etat.mots[i]);
  const session = L.demarrer(D.creerDifficultes(contenu, etat, ligne, vus, { sons: sons.disponibles(), hasard }));
  const choisis = [...new Set(session.etapes.map((q) => q.mot))];
  jouer({
    session, titre: 'Mes difficultés', avis: COMPTE, depart: () => mots(ligne),
    finir(ticket) { garder(); arrivee({ etiquette: 'Mes difficultés', nom: 'Terminé', session, ticket, mots: choisis, retour: ['Mes mots', () => mots(ligne)] }); },
  });
}

function exercerTons(ligne) {
  const session = L.demarrer(D.creerTons(contenu, etat, ligne, { sons: sons.disponibles(), hasard }));
  const choisis = [...new Set(session.etapes.map((q) => q.mot))];
  jouer({
    session, titre: 'Tons', avis: COMPTE, depart: () => tons(ligne),
    finir(ticket) { garder(); arrivee({ etiquette: 'Tons', nom: 'Terminé', session, ticket, mots: choisis, tons: true, retour: ['Voir mes tons', () => tons(ligne)] }); },
  });
}

/** Test de départ : il s'arrête au premier arrêt mal connu. Rien n'est sauté sans l'accord de la personne. */
function tester(ligne) {
  const options = { sons: sons.disponibles(), hasard };
  const session = T.creerTest(contenu, etat, ligne, options);
  if (!session) { plan(); return; }
  const resultat = () => { garder(); if (session.reussies) bilanDuTest(ligne, session); else plan(); };
  jouer({
    session, titre: 'Test de départ', avis: 'Tu verras ton résultat jusqu\'ici.', depart: resultat,
    apresReponse(q, juste) {
      T.suivre(session, contenu, juste, options);
      sons.charger(sonsDe(session.etapes.slice(session.i + 1)));
    },
    finir: resultat,
  });
}

function bilanDuTest(ligne, session) {
  const { reussis } = session.test;
  const n = reussis.length;
  const id = T.premierArret(session);
  const arret = id && contenu.arrets.get(id);
  const rates = [...session.rates];
  const s = n > 1 ? 's' : '';
  ecran('Test de départ', h('div', { class: 'ecran detail arrivee' },
    h('header', { class: 'girouette' }, h('p', { class: 'defile' }, h('span', { class: 'etiquette' }, 'Test de départ'),
      h('span', { class: 'destination' }, arret ? `Commence à « ${arret.nom} »` : `Toute la ligne de ${LANGUES[ligne]}`))),
    h('h1', { class: 'chapeau', tabindex: -1 }, n ? `Tu connais déjà ${n} arrêt${s} : ${reussis.map((a) => `« ${contenu.arrets.get(a).nom} »`).join(', ')}.` : 'Cet arrêt est le bon pour commencer.'),
    n > 0 && h('p', { class: 'note' }, `Si tu commences là, ${n > 1 ? 'ces arrêts seront notés comme faits' : 'cet arrêt sera noté comme fait'}. Leurs mots reviendront en révision, ${T.MOTS_PAR_JOUR} par jour, pour vérifier.`),
    rates.length > 0 && h('section', {}, h('h2', {}, 'Mots à revoir'), h('ul', { class: 'mots' }, rates.map((m) => motLigne(m)))),
    h('footer', { class: 'action deux' }, n > 0
      ? [h('button', { class: 'contour', onclick: plan }, 'Ne rien sauter'), h('button', { class: 'principal', onclick: () => { T.sauter(etat, contenu, session); garder(); if (arret) lancer(arret, arret.lecons.findIndex((_, i) => !etat.lecons[sauvegarde.cleLecon(id, i)])); else plan(); } }, arret ? 'Commencer là' : 'Tout noter comme fait')]
      : [h('button', { class: 'contour', onclick: plan }, 'Voir le plan'), h('button', { class: 'principal', onclick: () => ouvrirArret(arret) }, "Ouvrir l'arrêt")])));
  racine.querySelector('.chapeau').focus({ preventScroll: true });
}

const ticketDuJour = (ticket) => {
  const serie = habitude.serie(etat, jour());
  return ticket && h('p', { class: 'ticket' }, h('strong', {}, 'Ticket du jour'), h('span', {}, `${serie > 1 ? `${serie} d'affilée` : 'Le premier de ta série'}, ${habitude.minutes(etat, jour())} min sur ${etat.reglages.objectif}`));
};

function arrivee({ etiquette, nom, arret, session, ticket, mots: liste, nouvelles = [], suite: avecSuite, tons: deTons, retour, bilan: dit }) {
  const suite = avecSuite && prochaine(contenu, etat);
  const n = liste.filter((id) => session.rates.has(id)).length;
  const bilan = dit ?? (deTons
    ? (n ? `${n} ton${n > 1 ? 's' : ''} manqué${n > 1 ? 's' : ''} sur ${liste.length} mots.` : 'Sans une erreur.')
    : n ? `${n} mot${n > 1 ? 's' : ''} à revoir : ${n > 1 ? 'ils reviennent' : 'il revient'} demain.` : `Sans une erreur.${arret ? ' Première révision demain.' : ''}`);
  ecran('Arrivée', h('div', { class: 'ecran detail arrivee' },
    h('header', { class: 'girouette' }, h('p', { class: 'defile' }, h('span', { class: 'etiquette' }, etiquette), h('span', { class: 'destination' }, nom))),
    ticketDuJour(ticket),
    h('h1', { class: 'chapeau', tabindex: -1 }, bilan),
    nouvelles.length > 0 && h('button', { class: 'contour trouvaille', onclick: () => carnet(contenu.unites.get(nouvelles[0]).ligne) }, `Dans ton carnet : ${nouvelles.map((id) => contenu.unites.get(id).fr).join(', ')}`),
    h('ul', { class: 'mots' }, liste.map((id) => motLigne(id, { rate: session.rates.has(id) }))),
    h('footer', { class: 'action deux' }, h('button', { class: 'contour', onclick: plan }, 'Voir le plan'),
      suite ? h('button', { class: 'principal', onclick: () => lancer(suite.arret, suite.n) }, suite.arret === arret ? `Leçon ${suite.n + 1}` : 'Arrêt suivant')
        : retour && h('button', { class: 'principal', onclick: retour[1] }, retour[0]))));
  sons.cloche(2);
  racine.querySelector('.chapeau').focus({ preventScroll: true });
}

/** Le navigateur est vide, mais le Mac a une copie : on la propose avant tout. */
function proposerCopie(copie) {
  const n = Object.keys(copie.mots).length;
  const finir = () => { copiePossible = true; garder(); plan(); };
  ecran('Reprendre', h('div', { class: 'ecran detail' }, h('header', { class: 'barre titre' }, h('h1', {}, 'Ta progression est sur le Mac')),
    h('p', { class: 'chapeau' }, `Ce navigateur n'a rien gardé, mais la copie du Mac contient ${n} mot${n > 1 ? 's' : ''} appris.`),
    h('footer', { class: 'action deux' }, h('button', { class: 'contour', onclick: finir }, 'Repartir de zéro'),
      h('button', { class: 'principal', onclick: () => { etat = copie; finir(); } }, 'La reprendre'))));
}

async function copieDuMac() {
  if (!surMac) return null;
  const r = await fetch('/progression').catch(() => null);
  copiePossible = r?.status === 200 || r?.status === 204;
  if (r?.status === 204) setTimeout(copierSurMac, 0); // progression commencée avant les copies : on la copie dès l'ouverture
  if (r?.status !== 200) return null;
  try { return sauvegarde.lire(await r.text()); } catch { return null; }
}

// ---- Départ

/** Garde l'app dans l'appareil pour le mode avion, et prend une nouvelle version quand le plan est affiché, jamais pendant une leçon. */
async function garderHorsConnexion() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const dejaGardee = Boolean(sw.controller);
  let recharge = false;
  sw.addEventListener('controllerchange', () => {
    if (!dejaGardee || recharge) return;
    recharge = true;
    location.reload();
  });
  const reg = await sw.register('sw.js', { updateViaCache: 'none' });
  const prendre = () => { if (reg.waiting && affiche === plan) reg.waiting.postMessage('prendre'); };
  prendre();
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', prendre));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { prendre(); reg.update().catch(() => {}); } });
}

const lireJson = async (nom) => { const r = await fetch(`contenu/${nom}.json`); if (!r.ok) throw new Error(`Contenu manquant : ${nom}`); return r.json(); };

try {
  surMac = ['localhost', '127.0.0.1'].includes(location.hostname) && await fetch('/present').then((r) => r.ok, () => false);
  const plans = await lireJson('index');
  const ids = [...plans.lignes.flatMap((l) => l.arrets), ...plans.correspondances];
  const [arrets, syllabes, banque, copie] = await Promise.all([Promise.all(ids.map(lireJson)), lireJson('tons'), lireJson('examen'), copieDuMac(), sons.preparer(surMac)]);
  contenu = { ...assembler(plans, arrets, syllabes), examen: banque };
  if (sauvegarde.estVide(etat) && copie && !sauvegarde.estVide(copie)) { copiePossible = false; proposerCopie(copie); } else plan();

  // Un autre onglet a changé la progression : on reprend la sienne.
  addEventListener('storage', (e) => {
    if (!sauvegarde.concerne(e.key)) return;
    etat = sauvegarde.charger(stockage);
    affiche?.();
  });
  // Au retour sur la page : nouveau jour, nouvelles révisions.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (attente) copierSurMac(); sons.arreter(); } else if (affiche && jourAffiche !== jour()) affiche();
  });
  addEventListener('pagehide', () => { if (attente) copierSurMac(); });
  navigator.storage?.persist?.().catch(() => {}); // demande à Safari de ne pas effacer la progression
  // Le petit serveur du Mac s'arrête seul quand la page est fermée depuis un moment.
  if (surMac) setInterval(() => fetch('/present').catch(() => {}), 5 * 60 * 1000);
  else garderHorsConnexion().catch((e) => console.warn(e.message));
} catch (e) {
  console.error(e);
  racine.replaceChildren(h('div', { class: 'ecran detail' }, h('h1', {}, "Siu Siu n'a pas pu s'ouvrir"),
    h('p', {}, location.hostname === 'localhost' ? "Ferme cette page et relance l'app depuis le Bureau." : "Ferme l'app et rouvre-la."), h('button', { class: 'principal', onclick: () => location.reload() }, 'Réessayer')));
}
