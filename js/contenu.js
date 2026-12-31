// Rassemble les fichiers de contenu/ et répond aux questions simples dessus. Sans écran ni réseau.

const PONCTUATION = '！？。，、';
export const estPonctuation = (x) => PONCTUATION.includes(x);

export function assembler(plan, arrets, tons = { syllabes: [] }) {
  const unites = new Map();
  for (const n of plan.noms) unites.set(n.id, { ...n, nom: true });
  for (const s of tons.syllabes) unites.set(s.id, { ligne: tons.ligne, ...s, syllabe: true });
  const parId = new Map();
  for (const a of arrets) {
    parId.set(a.id, a);
    for (const m of a.mots) unites.set(m.id, { ligne: a.ligne, ...m, arret: a.id });
  }
  return { plan, arrets: parId, unites };
}

export const unite = (contenu, id) => {
  const u = contenu.unites.get(id);
  if (!u) throw new Error(`Mot inconnu : ${id}`);
  return u;
};

/** Un mot à apprendre, pas un prénom ni une syllabe d'entraînement. */
export const estMot = (u) => !u.nom && !u.syllabe;

export const phrase = (contenu, idMot, n = 0) => unite(contenu, idMot).phrases[n];
export const sonPhrase = (idMot, n = 0) => `${idMot}-p${n + 1}`;
/** Tous les sons dont le contenu a besoin. */
export const sonsAttendus = (contenu) => [...contenu.unites.values()].filter((u) => !u.nom).flatMap((u) => [u.id, ...(u.phrases ?? []).map((_, n) => sonPhrase(u.id, n))]);
export const motsDe = (suite) => suite.filter((x) => !estPonctuation(x));

/** Mots connus à la fin d'une leçon, les plus récents d'abord, dans une seule langue. */
export function motsVus(contenu, arretId, lecon, ligne) {
  const vus = [];
  const numero = contenu.plan.lignes.find((l) => l.id === ligne);
  for (const id of numero.arrets) {
    const a = contenu.arrets.get(id);
    a.lecons.forEach((mots, i) => {
      if (id !== arretId || i <= lecon) vus.push(...mots);
    });
    if (id === arretId) break;
  }
  return vus.reverse();
}

/** Prononciation : syllabes du jyutping séparées, celles du pinyin collées, sauf après la syllabe numéro `espace`,
    comme nǐ hǎo ou dǎ diànhuà. Une apostrophe sépare nǚ et ér, comme dans la liste. */
export const prononciation = (u) => u.pron.map((s, i) => (!i ? s : u.ligne === 'hk' || i === u.espace ? ` ${s}` : /^[aeoāáǎàēéěèōóǒò]/.test(s) ? `'${s}` : s)).join('');

/** Même son, comme 他 et 她 : l'oreille ne peut pas choisir entre eux. */
export const memeSon = (contenu, a, b) => {
  const [x, y] = [unite(contenu, a), unite(contenu, b)];
  return x.ligne === y.ligne && x.pron.join(' ').toLowerCase() === y.pron.join(' ').toLowerCase();
};

const simple = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s'’0-9]/g, '').replace(/œ/g, 'oe');

/** Recherche dans une des deux écritures, la prononciation (avec ou sans tons) ou le français. */
export function correspond(u, texte) {
  const t = texte.trim();
  if (!t) return true;
  if (u.trad.includes(t) || u.simp.includes(t)) return true;
  const s = simple(t);
  return s !== '' && (simple(u.pron.join('')).includes(s) || simple(u.fr).includes(s));
}

const MARQUES = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };

/** Ton d'une syllabe : 1 à 4 en pinyin (0 si légère), 1 à 6 en jyutping. */
export function ton(syllabe, ligne) {
  if (ligne === 'hk') return Number(syllabe.slice(-1));
  for (const c of syllabe.normalize('NFD')) if (MARQUES[c]) return MARQUES[c];
  return 0;
}

export function sansTon(syllabe, ligne) {
  if (ligne === 'hk') return syllabe.slice(0, -1);
  return syllabe.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC');
}
