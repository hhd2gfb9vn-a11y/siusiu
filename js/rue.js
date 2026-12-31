// La rue de Hong Kong de l'accueil, sur grand écran : le décor, les deux voies, les arrêts et les trams.
// Dessin au trait d'encre et en aplats, dans la famille du chalet d'Argos. Les couleurs viennent du CSS.

import { h } from './dom.js';

/** Mots des enseignes : seulement des mots de l'app, contrôlés par les tests. */
export const ENSEIGNES = ['hk-naaicaa', 'hk-caa', 'hk-seoi', 'hk-zousan', 'hk-neihou'];

// ---- Petits outils : le sol est à y = 0, on monte vers les y négatifs.
const r = (x, y, l, ht, c, coin = 0) => `<rect x="${x}" y="${y}" width="${l}" height="${ht}" class="${c}"${coin ? ` rx="${coin}"` : ''}/>`;
const p = (d, c = 'trait') => `<path d="${d}" class="${c}"/>`;
const g = (x, y, s, c = '') => `<g transform="translate(${x} ${y})"${c ? ` class="${c}"` : ''}>${s}</g>`;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

function fenetre(x, y, i) {
  const volet = i % 5 === 2;
  return r(x, y, 20, 24, volet ? 'd-creme' : 'd-ciel') + p(`M${x + 10} ${y}v24`) + (volet ? p(`M${x} ${y + 6}h20M${x} ${y + 12}h20M${x} ${y + 18}h20`, 'fin') : p(`M${x} ${y + 9}h20`));
}
const climatiseur = (x, y) => r(x, y, 16, 11, 'd-plaque', 1) + p(`M${x + 4} ${y + 3}v5M${x + 8} ${y + 3}v5M${x + 12} ${y + 3}v5`, 'fin');
/** Du linge sur sa perche de bambou. */
const linge = (x, y, l) => p(`M${x} ${y}h${l}`) + serie(Math.floor(l / 22), (i) => (i % 2
  ? `<path class="${['d-mer', 'd-laiton'][(i >> 1) % 2]}" d="M${x + 6 + i * 22} ${y}h14v18h-14z"/>`
  : `<path class="${['d-plaque', 'd-brique', 'd-menthe'][(i >> 1) % 3]}" d="M${x + 4 + i * 22} ${y}h16l4 5-4 3v12h-16v-12l-4-3z"/>`));
const store = (x, y, l, c) => `<path class="d-plaque" d="M${x} ${y}h${l}l6 16h-${l + 12}z"/>` + serie(Math.ceil(l / 28), (i) => `<path class="${c}" d="M${x + i * 28} ${y}h14l${i * 28 + 14 > l / 2 ? 3 : -1} 16h-${14}z"/>`);

/** Un immeuble : une boutique en bas, des étages au-dessus. */
function immeuble(l, etages, couleur, { boutique = 'd-laiton', balcon = false, perche = -1, citerne = false, decale = 0 } = {}) {
  const haut = 52 + etages * 40, n = Math.floor((l - 12) / 34), marge = (l - n * 34 + 14) / 2;
  let s = r(0, -haut, l, haut, couleur) + r(-4, -haut - 8, l + 8, 9, 'd-sable');
  if (citerne) s = r(l - 44, -haut - 34, 30, 26, 'd-loin', 3) + p(`M${l - 44} ${-haut - 24}h30`) + s;
  for (let e = 0; e < etages; e++) {
    const y = -52 - (e + 1) * 40 + 8;
    s += serie(n, (i) => fenetre(marge + i * 34, y, i + e * 3 + decale));
    if (balcon) s += r(4, y + 19, l - 8, 11, 'd-plaque') + serie(Math.floor((l - 12) / 9), (i) => p(`M${10 + i * 9} ${y + 19}v11`, 'fin'));
    else if ((e + decale) % 2) s += climatiseur(marge + ((e + decale) % n) * 34 + 2, y + 27);
    if (e === perche) s += linge(8, y + 8, l - 16);
  }
  const milieu = Math.round(l * 0.6);
  return s + r(8, -36, milieu - 14, 30, 'd-ciel') + p(`M${8 + (milieu - 14) / 2} -36v30`) + r(milieu, -38, l - milieu - 10, 38, 'd-bois') + p(`M${milieu + 5} -20v5`) + store(6, -52, l - 12, boutique);
}
/** Une tour d'appartements, au loin : sans trait d'encre. */
const tour = (x, l, ht) => g(x, 0, r(0, -ht, l, ht, 'a-loin') + serie(Math.floor(ht / 16), (e) => serie(Math.floor((l - 6) / 11), (i) => r(6 + i * 11, -ht + 8 + e * 16, 5, 8, 'a-fond'))));

/** Une enseigne suspendue, écrite de haut en bas. */
function enseigne(x, y, mot, c) {
  const signes = [...mot], ht = signes.length * 27 + 12;
  return p(`M${x - 8} ${y + 8}h8M${x - 8} ${y + ht - 8}h8`) + r(x, y, 34, ht, c, 3)
    + signes.map((z, i) => `<text x="${x + 17}" y="${y + 27 + i * 27}" lang="yue-Hant-HK">${z}</text>`).join('');
}
const lampadaire = (x) => p(`M${x} 0v-96q0-14 16-14h10`, 'epais') + `<path class="d-laiton" d="M${x + 18} -114h22l-4 10h-14z"/>`;
const banian = (x) => g(x, 0, `<path class="d-bois" d="M-9 0q5-26-3-52h26q-8 26 0 52z"/>` + p('M-2 -8v-36M6 -6v-40', 'fin')
  + `<path class="d-sapin" d="M-46 -58q-22-8-14-28 2-20 24-18 6-24 32-20 22-8 32 12 24-2 26 20 14 18-6 30-10 14-30 6-14 12-30 2-16 8-34-4z"/>` + p('M-34 -76q8-10 18-4M2 -98q10-8 18 2M22 -72q10-6 16 2', 'fin'));
const tabouret = (x) => p(`M${x + 3} -14l-3 14M${x + 13} -14l3 14`) + r(x, -17, 16, 5, 'd-brique', 2);
/** Le ferry du port. */
const ferry = (x, y) => g(x, y, `<path class="d-sapin" d="M0 0h118l-9 15H9z"/>` + r(8, -13, 102, 13, 'd-plaque') + serie(8, (i) => r(14 + i * 12, -10, 7, 6, 'd-ciel')) + r(20, -24, 78, 11, 'd-plaque') + r(52, -40, 14, 16, 'd-laiton'));
const jonque = (x, y) => g(x, y, `<path class="d-bois" d="M0 0h54l-8 10H8z"/><path class="d-brique" d="M26 -4v-40q-22 14-22 36zM30 -4v-34q20 12 20 30z"/>` + p('M28 0v-48'));

const LARGEUR = 1520; // un morceau de rue ; il se répète quand la fenêtre est plus large

function morceau(mots) {
  const loin = `<path class="a-mont" d="M0 -92q90-20 170-66 74-54 130-74 34-12 70 6 70 34 128 78 70 44 160 50 120 6 210-26 90-32 150-12 90 36 190 28 110-8 190-40 60-20 122 -38V0H0z"/>`
    + [[600, 30, 168], [636, 40, 126], [682, 26, 196], [714, 34, 148], [754, 28, 178], [1180, 30, 170], [1216, 36, 138], [1258, 28, 186]].map((t) => tour(...t)).join('')
    + r(0, -64, LARGEUR, 64, 'a-mer') + p('M480 -40h26M540 -22h34M690 -34h22M742 -16h30M1210 -30h28', 'vague');
  const [t2, t1, eau, matin, salut] = mots;
  const pres = ferry(560, -34) + jonque(716, -22) + jonque(1236, -26)
    + g(0, 0, immeuble(118, 3, 'd-creme', { perche: 1, citerne: true, boutique: 'd-brique' })) + g(122, 0, immeuble(156, 3, 'd-brique', { balcon: true, decale: 1, boutique: 'd-sapin' }))
    + g(282, 0, immeuble(110, 4, 'd-menthe', { decale: 2, perche: 2, boutique: 'd-laiton' })) + g(396, 0, immeuble(92, 2, 'd-sable', { decale: 3, citerne: true, boutique: 'd-mer' }))
    + r(488, -22, 316, 22, 'd-trottoir') + serie(17, (i) => p(`M${496 + i * 19} -22v-16`)) + p('M488 -38h316', 'epais') + banian(540) + lampadaire(770)
    + g(806, 0, immeuble(132, 4, 'd-sable', { decale: 1, perche: 1, boutique: 'd-sapin' })) + g(942, 0, immeuble(104, 2, 'd-mer', { balcon: true, boutique: 'd-brique' }))
    + g(1050, 0, immeuble(126, 4, 'd-creme', { decale: 4, citerne: true, perche: 2, boutique: 'd-laiton' }))
    + r(1176, -22, 120, 22, 'd-trottoir') + serie(6, (i) => p(`M${1186 + i * 19} -22v-16`)) + p('M1176 -38h120', 'epais') + lampadaire(1250)
    + g(1298, 0, immeuble(112, 3, 'd-brique', { decale: 2, perche: 2, boutique: 'd-mer' })) + g(1414, 0, immeuble(104, 4, 'd-menthe', { balcon: true, decale: 3, boutique: 'd-laiton' }))
    + tabouret(300) + tabouret(324) + tabouret(1080)
    + enseigne(126, -166, t2, 'd-laiton') + enseigne(388, -150, t1, 'd-plaque') + enseigne(930, -186, matin, 'd-laiton') + enseigne(1040, -156, eau, 'd-plaque') + enseigne(1402, -170, salut, 'd-laiton');
  return { loin, pres };
}

/** Le tram à deux étages, vu de côté. */
const TRAM_COTE = `<svg viewBox="0 0 104 84" aria-hidden="true"><path class="trait" d="M44 6l10-5 10 5"/><path class="caisse" d="M6 12q0-6 6-6h80q6 0 6 6v58H6z"/><path class="toit" d="M6 12q0-6 6-6h80q6 0 6 6v2H6z"/>`
  + serie(5, (i) => r(12 + i * 16.4, 19, 12.4, 14, 'vitre', 1.5)) + serie(4, (i) => r(28.4 + i * 16.4, 44, 12.4, 14, 'vitre', 1.5)) + `<path class="vitre" d="M12 43h11v27H12z"/><path class="bande" d="M6 36h92v4H6z"/>`
  + `<path class="chassis" d="M4 70h96v5H4z"/><circle class="roue" cx="32" cy="76" r="6"/><circle class="roue" cx="72" cy="76" r="6"/></svg>`;

const dernieres = {}; // où était chaque tram la dernière fois, pour le voir avancer

/**
 * La scène entière. `etages` : colonnes de gauche à droite ; `arret(id, classe)` crée le bouton d'un arrêt ;
 * `avancee[ligne]` : { rang, part } du dernier arrêt entamé, ou null.
 */
export function creerRue({ contenu, etages, arret, avancee }) {
  const n = etages.length;
  const x = (i) => `calc(var(--depart) + ${i} * (100% - var(--depart) - 12px) / ${n})`;
  const { loin, pres } = morceau(ENSEIGNES.map((id) => contenu.unites.get(id).trad));
  const calque = (nom, dessin) => h('div', { class: `calque ${nom}`, 'aria-hidden': 'true', html: serie(Math.max(3, Math.ceil(n / 2)), () => `<svg viewBox="0 -262 ${LARGEUR} 262">${dessin}</svg>`) });
  const trams = contenu.plan.lignes.map((l) => {
    const a = avancee[l.id];
    const place = a ? `max(12px, ${x(a.rang)} - ${a.part < 1 ? 'var(--quai) - 34px' : 'var(--quai)'})` : '12px';
    const t = h('span', { class: `tram ${l.id}`, style: `left:${dernieres[l.id] ?? place}`, html: TRAM_COTE });
    dernieres[l.id] = place;
    requestAnimationFrame(() => requestAnimationFrame(() => { t.style.left = place; }));
    return t;
  });
  const scene = h('div', { class: 'scene', style: `--n:${n}` }, calque('loin', loin), calque('pres', pres), h('div', { class: 'chaussee' }),
    contenu.plan.lignes.map((l, k) => h('div', { class: `voie ${l.id}`, style: `width:calc(${x(etages.findLastIndex((e) => e.arrets?.[k]))} + 12px)` }, // elle s'arrête au terminus
       h('span', { class: 'nom-voie' }, l.langue[0].toUpperCase() + l.langue.slice(1)))), trams,
    etages.map((e, i) => {
      const place = (b) => { b.style.left = x(i); return b; };
      return e.arrets ? e.arrets.map((id, k) => id && place(arret(id, contenu.plan.lignes[k].id))) : place(arret(e.correspondance, 'correspondance'));
    }).flat());
  const rue = h('div', { class: 'rue' }, scene);
  // Rue plus longue que la fenêtre : deux flèches, montrées seulement s'il reste quelque chose de ce côté.
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const fleche = (classe, signe, nom, sens) => h('button', { class: `glisser ${classe}`, 'aria-label': nom, hidden: true,
    onclick: () => rue.scrollBy({ left: sens * rue.clientWidth * 0.7, behavior: calme.matches ? 'auto' : 'smooth' }) }, signe);
  const [avant, apres] = [fleche('avant', '←', 'Voir les arrêts précédents', -1), fleche('apres', '→', 'Voir les arrêts suivants', 1)];
  const majFleches = () => {
    avant.hidden = rue.scrollLeft < 8;
    apres.hidden = rue.scrollLeft + rue.clientWidth > rue.scrollWidth - 8;
  };
  rue.addEventListener('scroll', majFleches, { passive: true });
  new ResizeObserver(majFleches).observe(rue);
  // On arrive devant le prochain arrêt.
  requestAnimationFrame(() => { const b = scene.querySelector('.prochain'); if (b) rue.scrollLeft = b.offsetLeft - rue.clientWidth / 2; majFleches(); });
  return h('div', { class: 'cadre-rue' }, rue, avant, apres);
}
