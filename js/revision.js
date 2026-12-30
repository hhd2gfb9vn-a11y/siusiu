// Révision espacée : 1, 3, 7, 16 puis 35 jours. Une erreur ramène à 1 jour.
// Les jours sont des textes « 2026-12-30 », à l'heure du téléphone.

export const INTERVALLES = [1, 3, 7, 16, 35];

export function jour(date = new Date()) {
  const deux = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

export function ajouterJours(j, n) {
  const [a, m, d] = j.split('-').map(Number);
  return jour(new Date(a, m - 1, d + n, 12));
}

export const nouvelle = (aujourdhui) => ({ n: 0, du: ajouterJours(aujourdhui, INTERVALLES[0]) });

/** Une bonne réponse n'espace le mot que s'il était à réviser : s'entraîner en avance ne triche pas. */
export function noter(fiche, juste, aujourdhui) {
  if (!juste) return nouvelle(aujourdhui);
  if (fiche.du > aujourdhui) return fiche;
  const n = Math.min(fiche.n + 1, INTERVALLES.length - 1);
  return { n, du: ajouterJours(aujourdhui, INTERVALLES[n]) };
}

/** Mots à réviser, les plus en retard d'abord. */
export function aReviser(fiches, ids, aujourdhui) {
  return ids.filter((id) => fiches[id] && fiches[id].du <= aujourdhui)
    .sort((a, b) => fiches[a].du.localeCompare(fiches[b].du) || fiches[a].n - fiches[b].n);
}
