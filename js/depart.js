// Test de départ : on avance d'arrêt en arrêt tant que c'est su, puis on commence au premier arrêt qui ne l'est pas. Sans écran.

import { motsVus } from './contenu.js';
import { cleLecon } from './sauvegarde.js';
import { ajouterJours, jour, nouvelle } from './revision.js';
import * as ex from './exercices.js';
import * as L from './lecon.js';

export const QUESTIONS = 5; // par arrêt
const ERREURS_PERMISES = 1;
export const MOTS_PAR_JOUR = 10; // les mots sautés reviennent peu à peu en révision, pour vérifier

/** Cinq questions sur un arrêt, avec autant de mots de chaque leçon. */
function questions(contenu, id, { sons, hasard }) {
  const { lecons, ligne } = contenu.arrets.get(id);
  const vus = motsVus(contenu, id, lecons.length - 1, ligne);
  const piles = lecons.map((mots) => ex.melanger(mots, hasard));
  const mots = Array.from({ length: QUESTIONS }, (_, i) => piles[i % piles.length][Math.floor(i / piles.length)]);
  return mots.map((m, i) => (i % 2 && sons.has(m) ? ex.entendre(contenu, m, vus, hasard) : ex.lire(contenu, m, vus, hasard, i === 2 ? 'sens' : 'mot')));
}

/** Le test commence au premier arrêt pas encore fini. Null si toute la ligne est faite. */
export function creerTest(contenu, etat, ligne, options) {
  const tous = contenu.plan.lignes.find((l) => l.id === ligne).arrets;
  const debut = tous.findIndex((id) => contenu.arrets.get(id).lecons.some((_, i) => !etat.lecons[cleLecon(id, i)]));
  if (debut < 0) return null;
  const arrets = tous.slice(debut);
  return { ...L.demarrer(questions(contenu, arrets[0], options)), total: arrets.length * QUESTIONS, test: { ligne, arrets, reussis: [], erreurs: 0 } };
}

/** Après chaque réponse : l'arrêt est raté, réussi, ou pas encore décidé. */
export function suivre(session, contenu, juste, options) {
  const t = session.test;
  if (!juste && ++t.erreurs > ERREURS_PERMISES) { session.etapes.length = session.i + 1; return; }
  if (session.i < session.etapes.length - 1) return;
  t.reussis.push(t.arrets[t.reussis.length]);
  t.erreurs = 0;
  const suivant = t.arrets[t.reussis.length];
  if (suivant) session.etapes.push(...questions(contenu, suivant, options));
}

/** Le premier arrêt à apprendre, ou null si toute la ligne est sue. */
export const premierArret = (session) => session.test.arrets[session.test.reussis.length] ?? null;

/** Marque les arrêts réussis comme faits. Leurs mots reviennent en révision, dix par jour ; les mots ratés, dès demain. */
export function sauter(etat, contenu, session, aujourdhui = jour()) {
  let k = 0;
  for (const id of session.test.reussis) {
    contenu.arrets.get(id).lecons.forEach((mots, i) => {
      etat.lecons[cleLecon(id, i)] ??= aujourdhui;
      for (const m of mots) {
        if (etat.mots[m]) continue;
        etat.mots[m] = session.rates.has(m) ? nouvelle(aujourdhui) : { n: 1, du: ajouterJours(aujourdhui, 1 + Math.floor(k++ / MOTS_PAR_JOUR)) };
      }
    });
  }
}
