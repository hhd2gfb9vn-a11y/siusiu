// Ticket du jour, série et temps passé. Sans écran.

import { ajouterJours } from './revision.js';

export const OBJECTIFS = [5, 10, 15];
const PAUSE = 60; // au-delà, on considère que la personne est partie

const jourDe = (etat, j) => (etat.jours[j] ??= { s: 0, ticket: false });

/** Temps actif depuis le dernier geste, en secondes. Une longue pause compte une minute au plus. */
export const tempsActif = (avant, maintenant) => Math.max(0, Math.min(PAUSE, Math.round((maintenant - avant) / 1000)));

export function ajouterTemps(etat, j, secondes) {
  jourDe(etat, j).s += secondes;
}

/** Donne le ticket du jour. Vrai la première fois seulement. */
export function poinconner(etat, j) {
  const jour = jourDe(etat, j);
  if (jour.ticket) return false;
  jour.ticket = true;
  return true;
}

/** Tickets d'affilée. Un jour manqué est un jour de repos ; deux de suite terminent la série. */
export function serie(etat, aujourdhui) {
  let j = etat.jours[aujourdhui]?.ticket ? aujourdhui : ajouterJours(aujourdhui, -1);
  let n = 0;
  for (let repos = 0; repos < 2; j = ajouterJours(j, -1)) {
    if (etat.jours[j]?.ticket) { n++; repos = 0; } else repos++;
  }
  return n;
}

export const semaine = (etat, aujourdhui) =>
  Array.from({ length: 7 }, (_, i) => ajouterJours(aujourdhui, i - 6)).map((j) => ({ jour: j, ticket: Boolean(etat.jours[j]?.ticket) }));

export const minutes = (etat, j) => Math.floor((etat.jours[j]?.s ?? 0) / 60);
