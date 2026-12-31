// Mesure la hauteur d'une voix, pour comparer sa courbe à celle du modèle. Sans écran ni micro.
// Méthode « YIN » (de Cheveigné et Kawahara, 2002) : on cherche le retard pour lequel le son se répète.

const PAS = 0.01; // une mesure toutes les 10 ms
const GRAVE = 70, AIGU = 500; // Hz : de la voix la plus grave à la plus aiguë
const SEUIL = 0.4; // plus bas, la mesure est plus sûre, mais elle perd les 4es tons, qui tombent vite
const FENETRE = 0.02; // secondes comparées à chaque mesure ; à 30 ms, la fin des 4es tons se perd
const FREQUENCE = 8000;

/** Moins de points suffisent pour la hauteur : on ramène vers 8 kHz, en faisant la moyenne des points voisins. */
export function reduire(points, frequence) {
  const k = Math.max(1, Math.round(frequence / FREQUENCE));
  const sortie = new Float32Array(Math.floor(points.length / k));
  for (let i = 0; i < sortie.length; i++) {
    let s = 0;
    for (let j = 0; j < k; j++) s += points[i * k + j];
    sortie[i] = s / k;
  }
  return [sortie, frequence / k];
}

function hauteurEn(x, debut, taille, court, long) {
  const ecart = new Float32Array(long + 1);
  let somme = 0, retard = -1;
  for (let r = 1; r <= long; r++) {
    let d = 0;
    for (let i = debut; i < debut + taille; i++) { const e = x[i] - x[i + r]; d += e * e; }
    somme += d;
    ecart[r] = somme ? (d * r) / somme : 1;
  }
  for (let r = court; r < long; r++) if (ecart[r] < SEUIL && ecart[r] <= ecart[r + 1]) { retard = r; break; }
  if (retard < 0) return null;
  // Entre deux points, le vrai creux est au bas de la parabole.
  const [a, b, c] = [ecart[retard - 1], ecart[retard], ecart[retard + 1]], creux = a - 2 * b + c;
  return retard + (creux ? (a - c) / (2 * creux) : 0);
}

const milieu = (liste) => [...liste].sort((a, b) => a - b)[liste.length >> 1];

/** Hauteur en Hz toutes les 10 ms, ou null dans un silence et sur une consonne sourde. */
export function hauteurs(points, frequence) {
  const [x, f] = reduire(points, frequence);
  const long = Math.ceil(f / GRAVE), court = Math.floor(f / AIGU), taille = Math.round(f * FENETRE), pas = Math.round(f * PAS);
  const forces = [], brut = [];
  for (let i = 0; i + taille + long + 1 < x.length; i += pas) {
    let e = 0;
    for (let k = i; k < i + taille; k++) e += x[k] * x[k];
    forces.push(Math.sqrt(e / taille));
  }
  const fort = Math.max(0, ...forces);
  if (fort < 0.004) return forces.map(() => null); // personne n'a parlé
  forces.forEach((force, i) => {
    const r = force > fort * 0.08 ? hauteurEn(x, i * pas, taille, court, long) : null;
    brut.push(r ? f / r : null);
  });
  // Une mesure seule, loin de ses voisines, est une erreur.
  return brut.map((v, i) => {
    if (v == null) return null;
    const autour = brut.slice(Math.max(0, i - 3), i + 4).filter((w) => w != null);
    return autour.length < 4 || Math.abs(Math.log2(v / milieu(autour))) > 0.25 ? null : v;
  });
}

/** Hauteur habituelle des voix du Mac, mesurée sur leurs mots : tests/test_voix.py la contrôle. */
export const REPERES = { hsk: 207, hk: 197 };

/** Hauteur habituelle d'une voix : la médiane de tout ce qu'elle a dit. */
export const repere = (mesures) => { const l = mesures.filter((v) => v != null); return l.length ? milieu(l) : null; };

/** De combien de demi-tons une hauteur dépasse une autre. */
export const demiTons = (hauteur, base) => 12 * Math.log2(hauteur / base);

/** Courbe à dessiner : [temps de 0 à 1, demi-tons au-dessus du repère], coupée aux silences du début et de la fin. Null si la voix est trop courte. */
export function courbeDe(mesures, base) {
  const a = mesures.findIndex((v) => v != null), b = mesures.findLastIndex((v) => v != null);
  if (a < 0 || mesures.filter((v) => v != null).length < 8) return null;
  return mesures.slice(a, b + 1).map((v, i) => [i / (b - a), v == null ? null : demiTons(v, base)]);
}
