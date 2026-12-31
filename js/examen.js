// Petit examen blanc du HSK 1 : la moitié de l'examen, avec ses huit parties. Sans écran.
// Structure officielle : 20 questions d'écoute (environ 12 minutes) et 20 de lecture (20 minutes), quatre parties de cinq chacune
// (汉考国际, « 新版HSK（1-6级）考试结构与样题示例 », décembre 2025, appliqué depuis juillet 2026).

import { phrase, motsDe, unite } from './contenu.js';
import { melanger, completer } from './exercices.js';

export const PARTIES = {
  ecoute: [['image', 2], ['reponse', 3], ['sens', 2], ['question', 3]],
  lecture: [['image', 2], ['reponse', 3], ['trou', 3], ['question', 2]],
};
export const DUREE_LECTURE = 10 * 60; // secondes, pour dix questions : la moitié de l'officiel
export const ECOUTES = 2; // choix de l'app
const GARDES = 20;

/** « hsk-cha-p1 » désigne la première phrase du mot, comme son fichier de son. */
export function lirePhrase(contenu, id) {
  const [, mot, n] = id.match(/^(.+)-p(\d+)$/);
  return { ...phrase(contenu, mot, n - 1), mot, n: n - 1 };
}
export const motsDePhrase = (contenu, id) => motsDe(lirePhrase(contenu, id).suite);

/** Part de mots en commun entre deux phrases, de 0 à 1. */
export function ressemblance(contenu, a, b) {
  const [x, y] = [a, b].map((id) => new Set(motsDePhrase(contenu, id)));
  return [...x].filter((m) => y.has(m)).length / new Set([...x, ...y]).size;
}
const PROCHES = 0.4; // au-delà, une mauvaise réponse pourrait être juste aussi

export function creerExamen(contenu, banque, hasard) {
  const { arrets } = contenu.plan.lignes.find((l) => l.id === 'hsk');
  const mots = arrets.flatMap((a) => contenu.arrets.get(a).lecons.flat());
  const toutes = mots.flatMap((m) => unite(contenu, m).phrases.map((_, n) => `${m}-p${n + 1}`));
  const longues = toutes.filter((id) => new Set(motsDePhrase(contenu, id)).size > 2);
  const prises = new Set(); // aucune phrase ne sert deux fois, ni comme question ni comme bonne réponse
  const piles = {
    image: melanger(banque.images, hasard), reponse: melanger(banque.reponses, hasard),
    question: melanger(banque.questions, hasard), sens: melanger(longues, hasard), trou: melanger(longues, hasard),
  };
  const tirer = (pile, phrasesDe) => {
    const i = piles[pile].findIndex((x) => phrasesDe(x).every((id) => !prises.has(id)));
    const [x] = piles[pile].splice(i, 1);
    phrasesDe(x).forEach((id) => prises.add(id));
    return x;
  };
  const fabriques = {
    image() {
      const mot = tirer('image', (m) => [`${m}-p1`]);
      const dedans = motsDePhrase(contenu, `${mot}-p1`);
      const autres = banque.images.filter((m) => !dedans.includes(m) && !banque.imagesProches.some((g) => g.includes(m) && g.includes(mot)));
      return { phrase: `${mot}-p1`, bonne: mot, fausses: melanger(autres, hasard).slice(0, 2), mots: [mot] };
    },
    reponse() {
      const r = tirer('reponse', (x) => [x.question, x.bonne]);
      return { phrase: r.question, bonne: r.bonne, fausses: melanger(r.fausses, hasard).slice(0, 2), mots: [] };
    },
    sens() {
      const id = tirer('sens', (x) => [x]);
      const autres = melanger(longues.filter((x) => x !== id), hasard);
      const possibles = autres.filter((x) => ressemblance(contenu, id, x) < PROCHES);
      const voisines = possibles.filter((x) => ressemblance(contenu, id, x) > 0); // un mot en commun : il faut tout écouter
      const [a] = voisines.length ? voisines : possibles;
      const b = possibles.find((x) => x !== a && ressemblance(contenu, a, x) < PROCHES);
      return { phrase: id, bonne: id, fausses: [a, b], mots: [] };
    },
    question() {
      const q = tirer('question', (x) => [x.phrase]);
      return { phrase: q.phrase, question: q.question, bonne: q.bonne, fausses: q.fausses, mots: [q.bonne] };
    },
    trou() {
      const id = tirer('trou', (x) => [x]);
      const { mot, n } = lirePhrase(contenu, id);
      const q = completer(contenu, mot, n, motsDePhrase(contenu, id).indexOf(mot), mots, hasard);
      return { phrase: id, trou: q.trou, bonne: q.bonne, fausses: q.choix.filter((c) => c !== q.bonne), mots: [q.bonne] };
    },
  };
  return Object.entries(PARTIES).flatMap(([epreuve, parties]) => parties.flatMap(([forme, nombre]) => Array.from({ length: nombre }, () => {
    const { fausses, ...q } = fabriques[forme]();
    return { epreuve, forme, ...q, choix: melanger([q.bonne, ...fausses], hasard) };
  })));
}

/** Les sons à charger avant de commencer : les phrases de l'écoute, puis celles de la correction. */
export const sonsDe = (questions) => [...new Set(questions.map((q) => q.phrase))];

/** Une question dont le son n'est pas parti est annulée : elle ne compte pas. Sans réponse, c'est faux. */
export function noter(questions, reponses) {
  const bilan = { ecoute: [0, 0], lecture: [0, 0], erreurs: [], mots: [] };
  questions.forEach((q, i) => {
    if (reponses[i] === 'annulee') return;
    bilan[q.epreuve][1]++;
    if (reponses[i] === q.bonne) { bilan[q.epreuve][0]++; return; }
    bilan.erreurs.push({ q, reponse: reponses[i] ?? null });
    bilan.mots.push(...q.mots);
  });
  bilan.mots = [...new Set(bilan.mots)];
  return bilan;
}

export function ranger(etat, bilan, jour) {
  etat.examens = [...etat.examens, { jour, ecoute: bilan.ecoute, lecture: bilan.lecture }].slice(-GARDES);
}
