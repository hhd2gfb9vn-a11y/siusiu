// Construit une leçon, une correspondance ou une révision, et suit son déroulement. Sans écran.

import { unite, phrase, motsDe, motsVus, estMot } from './contenu.js';
import * as ex from './exercices.js';

const QUESTIONS_ECOUTE = new Set(['ecouter', 'ton', 'reconstruire']);

/** Phrases d'au moins deux mots, donc utilisables pour compléter ou remettre en ordre. */
const phrasesLongues = (contenu, mots) => mots.flatMap((m) =>
  unite(contenu, m).phrases.map((p, n) => ({ mot: m, n, mots: motsDe(p.suite) })).filter((p) => p.mots.length > 1));

/** Sans le fichier de sons, l'écoute devient de la lecture. */
function selonSons(contenu, q, sons, vus, hasard) {
  if (!QUESTIONS_ECOUTE.has(q.type) || sons.has(q.son)) return q;
  if (q.type === 'reconstruire') return ex.ordre(contenu, q.mot, q.n, vus, hasard);
  if (q.forme === 'sens') return ex.lire(contenu, q.mot, vus, hasard);
  if (q.type === 'ecouter' && !q.forme) return ex.lire(contenu, q.mot, vus, hasard, 'mot');
  return null;
}

export function creerLecon(contenu, arretId, numero, { sons, hasard }) {
  const arret = contenu.arrets.get(arretId);
  if (arret.idees) return creerCorrespondance(contenu, arret, { sons, hasard });
  const mots = arret.lecons[numero];
  const vus = motsVus(contenu, arretId, numero, arret.ligne);
  const voir = (mot) => ({ type: 'mot', mot });
  const [a, b, c, d, e] = mots;
  const longues = phrasesLongues(contenu, mots);
  const anciennes = phrasesLongues(contenu, vus.filter((m) => !mots.includes(m)));
  // Les phrases de la leçon d'abord, puis d'anciennes s'il en manque.
  const dispo = ex.melanger(longues, hasard).concat(longues.length < 4 ? ex.melanger(anciennes, hasard) : []);
  const prise = (i) => dispo[i % dispo.length];
  const trou = (p) => {
    const nouveaux = p.mots.map((m, i) => [m, i]).filter(([m]) => !unite(contenu, m).nom);
    const du = nouveaux.find(([m]) => m === p.mot);
    return (du ?? nouveaux[0])[1];
  };
  const tons = ex.melanger(mots.filter((m) => ex.syllabeAvecTon(unite(contenu, m)) >= 0), hasard).slice(0, 2);
  const etapes = [
    voir(a), voir(b),
    ex.lire(contenu, a, vus, hasard), ex.ecouter(contenu, b, vus, hasard),
    voir(c), ex.lire(contenu, c, vus, hasard),
    voir(d), ex.ecouter(contenu, d, vus, hasard),
    ...(e ? [voir(e), ex.lire(contenu, e, vus, hasard, 'mot')] : []), // la toute dernière leçon n'a que quatre mots
    ex.paires(contenu, mots, hasard),
    ...tons.map((m) => ex.trouverTon(contenu, m, hasard)),
    ex.completer(contenu, prise(0).mot, prise(0).n, trou(prise(0)), vus, hasard),
    ex.ordre(contenu, prise(1).mot, prise(1).n, vus, hasard),
    ex.reconstruire(contenu, prise(2).mot, prise(2).n, vus, hasard),
    ex.completer(contenu, prise(3).mot, prise(3).n, trou(prise(3)), vus, hasard),
    ex.ordre(contenu, prise(0).mot, prise(0).n, vus, hasard),
    ex.reconstruire(contenu, prise(1).mot, prise(1).n, vus, hasard),
  ];
  return etapes.map((q) => selonSons(contenu, q, sons, vus, hasard)).filter(Boolean);
}

function creerCorrespondance(contenu, arret, { sons, hasard }) {
  const [etre, pas, il, revoir, merci, je] = arret.idees;
  const vus = (ligne) => arret.idees.map((i) => i[ligne]);
  const voir = (idee) => ({ type: 'idee', ...idee });
  const vers = (idee, ligne) => ex.traduire(contenu, idee[ligne === 'hk' ? 'hsk' : 'hk'], idee[ligne], vus(ligne), hasard);
  const langue = (idee) => ex.quelleLangue(contenu, hasard() < 0.5 ? idee.hsk : idee.hk);
  const etapes = [
    voir(etre), voir(pas), vers(etre, 'hk'), langue(pas),
    voir(il), vers(il, 'hk'), voir(revoir), langue(revoir),
    voir(merci), voir(je), langue(je), vers(pas, 'hsk'),
    ex.pairesDeLangues(contenu, [etre, pas, il, revoir, merci].map((i) => [i.hsk, i.hk]), hasard),
    ex.trouverTon(contenu, il.hsk, hasard),
    ex.completer(contenu, il.hk, 0, 1, vus('hk'), hasard, [etre.hsk]),
    ex.completer(contenu, il.hsk, 1, 1, vus('hsk'), hasard, [pas.hk]),
    ex.ordre(contenu, il.hk, 1, vus('hk'), hasard, [il.hsk, etre.hsk]),
    ex.ordre(contenu, il.hsk, 1, vus('hsk'), hasard, [il.hk, pas.hk]),
    ex.reconstruire(contenu, il.hk, 1, vus('hk'), hasard, [pas.hsk, etre.hsk]),
    ex.reconstruire(contenu, il.hsk, 0, vus('hsk'), hasard, [etre.hk, il.hk]),
  ];
  return etapes.map((q) => selonSons(contenu, q, sons, vus(q.mot && unite(contenu, q.mot).ligne) , hasard)).filter(Boolean);
}

/** Une question par mot, plus dure quand le mot est mieux su. */
export function creerRevision(contenu, ids, fiches, { sons, hasard }) {
  return ids.map((id) => {
    const u = unite(contenu, id);
    const appris = [...contenu.unites.values()].filter((v) => estMot(v) && v.ligne === u.ligne && fiches[v.id]).map((v) => v.id);
    const arretDuMot = [...contenu.arrets.values()].filter((a) => a.ligne === u.ligne).flatMap((a) => a.lecons.flat());
    const vus = appris.length > 3 ? appris : [...new Set([...appris, ...arretDuMot])];
    const longue = phrasesLongues(contenu, [id])[0];
    const n = fiches[id]?.n ?? 0;
    const faciles = [ex.lire(contenu, id, vus, hasard), ex.ecouter(contenu, id, vus, hasard)];
    const moyens = [ex.lire(contenu, id, vus, hasard, 'mot')];
    if (ex.syllabeAvecTon(u) >= 0) moyens.push(ex.trouverTon(contenu, id, hasard));
    if (longue) moyens.push(ex.completer(contenu, id, longue.n, longue.mots.indexOf(id), vus, hasard));
    const durs = longue
      ? [ex.ordre(contenu, id, longue.n, vus, hasard), ex.reconstruire(contenu, id, longue.n, vus, hasard)]
      : moyens;
    const liste = n === 0 ? faciles : n === 1 ? moyens : durs;
    const possibles = liste.filter((q) => !q.son || sons.has(q.son));
    return ex.melanger(possibles.length ? possibles : [faciles[0]], hasard)[0];
  });
}

export function demarrer(etapes) {
  return { etapes: [...etapes], i: 0, total: etapes.length, reussies: 0, rates: new Set(), erreurs: 0 };
}

export const courante = (s) => s.etapes[s.i];
export const finie = (s) => s.i >= s.etapes.length;
export const avancee = (s) => s.reussies / s.total;

/** Enregistre la réponse. Une question ratée revient quatre étapes plus loin, ou à la fin. */
export function repondre(s, contenu, reponse, hasard) {
  const q = courante(s);
  if (q.type === 'mot' || q.type === 'idee') {
    s.reussies++;
    return { juste: true, explication: '' };
  }
  const juste = ex.estJuste(q, reponse);
  const explication = ex.expliquer(contenu, q, reponse);
  if (s.test) { // test de départ : rien ne revient, le tram avance à chaque réponse
    s.reussies++;
    if (!juste) { s.erreurs++; s.rates.add(q.mot); }
  } else if (juste) s.reussies++;
  else {
    s.erreurs++;
    ex.motsRates(q, reponse).forEach((m) => s.rates.add(m));
    const place = Math.min(s.i + 4, s.etapes.length);
    if (q.type === 'paires') {
      // Seules les paires manquées reviennent.
      const ratees = q.paires.filter((c) => reponse.includes(c[0]));
      const reste = ratees.length > 1 ? ratees : [ratees[0], q.paires.find((c) => c !== ratees[0])];
      s.etapes.splice(place, 0, {
        ...q, retour: true, paires: reste,
        gauche: ex.melanger(reste.map((c) => c[0]), hasard), droite: ex.melanger(reste.map((c) => c[1]), hasard),
      });
    } else s.etapes.splice(place, 0, ex.remelanger(q, hasard));
  }
  return { juste, explication };
}

export const avancer = (s) => { s.i++; };

/** Le son de la question ne se charge pas : on la remplace par de la lecture, ou on la passe. */
export function passerEnLecture(s, contenu, hasard) {
  const q = courante(s);
  const { ligne } = unite(contenu, q.mot);
  const vus = [...contenu.unites.values()].filter((u) => estMot(u) && u.ligne === ligne).map((u) => u.id);
  const autre = selonSons(contenu, q, { has: () => false }, vus, hasard);
  if (autre) s.etapes[s.i] = { ...autre, retour: q.retour };
  else { s.reussies++; s.i++; }
}

/** Leçon interrompue : ce qu'on garde, puis ce qu'on retrouve (null si le contenu a changé). */
export const suspendre = (s, arret, numero) => ({ ...s, rates: [...s.rates], arret, numero });

export function reprendre(contenu, garde) {
  try {
    const { arret, numero, ...s } = garde;
    const connus = (x) => (Array.isArray(x) ? x.flat() : [x]).every((id) => typeof id !== 'string' || !id.includes('-') || contenu.unites.has(id));
    const valide = contenu.arrets.get(arret).lecons[numero] && Array.isArray(s.etapes) && Number.isInteger(s.i) && s.i >= 0 && s.i < s.etapes.length
      && s.reussies >= 0 && s.reussies < s.total && s.etapes.every((q) => ['mot', 'idee', ...ex.TYPES].includes(q.type)
        && [q.mot, q.bonne, q.hsk, q.hk, q.choix ?? [], q.tuiles ?? [], q.gauche ?? [], q.droite ?? [], q.solutions?.flat() ?? []].every(connus)
        && (q.n == null || phrase(contenu, q.mot, q.n)));
    return valide ? { ...s, rates: new Set(s.rates) } : null;
  } catch { return null; }
}
