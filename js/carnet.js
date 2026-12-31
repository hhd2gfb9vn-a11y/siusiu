// Le carnet : les plats et les lieux déjà appris, à collectionner. Un dessin et le vrai nom de chacun.
// Dessins au trait d'encre, comme la rue ; les couleurs viennent du CSS. Tous les mots sont ceux de l'app, contrôlés par les tests.

const r = (x, y, l, ht, c, coin = 0) => `<rect x="${x}" y="${y}" width="${l}" height="${ht}" class="${c}"${coin ? ` rx="${coin}"` : ''}/>`;
const p = (d, c = 'trait') => `<path d="${d}" class="${c}"/>`;
const o = (x, y, a, b, c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" class="${c}"/>`;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const vapeur = (...xs) => xs.map((x) => p(`M${x} 20q-4-4 0-8t0-8`, 'fin')).join('');
const assiette = (y = 56) => o(48, y, 38, 9, 'd-plaque') + o(48, y - 1, 27, 5.5, 'fin');
const tasse = (dedans) => o(46, 62, 30, 5, 'd-plaque') + p('M66 34q16-2 14 10t-17 9', 'epais') + p('M24 30h44q0 28-14 31h-16q-14-3-14-31z', 'd-plaque') + o(46, 30, 22, 5.5, dedans) + vapeur(38, 52);
const panier = p('M14 42h68v18q0 6-34 6t-34-6z', 'd-bois') + o(48, 42, 34, 10, 'd-creme') + p('M14 51q0 7 34 7t34-7', 'fin') + o(48, 42, 28, 7, 'fin');
const bol = (c = 'd-mer') => p('M14 38h68q-2 22-20 27H34Q16 60 14 38z', c) + p('M34 65h28v4H34z', 'd-plaque');
const brioche = (x, y, s, c = 'd-plaque') => p(`M${x - 13 * s} ${y}q-1-${17 * s} ${13 * s}-${18 * s}q${14 * s} ${s} ${13 * s} ${18 * s}q-${13 * s} ${7 * s}-${26 * s} 0z`, c) + p(`M${x - 5 * s} ${y - 13 * s}q${5 * s} ${3 * s} ${5 * s}-${5 * s}q0 ${8 * s} ${5 * s} ${5 * s}`, 'fin');
const roue = (x, y = 62) => o(x, y, 6, 6, 'd-encre') + o(x, y, 2, 2, 'd-plaque');
const batiment = (l, ht, c) => r(48 - l / 2, 66 - ht, l, ht, c);
const fenetres = (x, y, n, rangs, pas = 13, c = 'd-ciel') => serie(n * rangs, (i) => r(x + (i % n) * pas, y + Math.floor(i / n) * 12, 7, 7.5, c));
const sol = p('M4 66h88');
const porte = (x = 42, ht = 15) => r(x, 66 - ht, 12, ht, 'd-bois');
const store = (x, y, l) => p(`M${x} ${y}h${l}l5 10H${x - 5}z`, 'd-plaque') + serie(Math.floor(l / 12), (i) => p(`M${x + 2 + i * 12} ${y}h6v10h-6z`, 'd-brique'));

const DESSINS = {
  the: o(48, 63, 22, 4, 'd-plaque') + p('M32 28h32l-4 34H36z', 'd-plaque') + p('M33 36h30l-3 26H36z', 'd-laiton') + vapeur(42, 54),
  theAuLait: tasse('d-sable'),
  cafe: tasse('d-bois'),
  theCitron: p('M56 34l12-28', 'epais') + p('M30 16h36l-4 48H34z', 'd-plaque') + p('M31 26h34l-3 38H34z', 'd-laiton') + r(36, 30, 10, 9, 'd-ciel', 2) + r(50, 33, 9, 9, 'd-ciel', 2) + o(46, 50, 9, 9, 'd-plaque') + o(46, 50, 6.5, 6.5, 'd-laiton') + p('M46 43.5v13M39.5 50h13M41.5 45.5l9 9M50.5 45.5l-9 9', 'fin'),
  raviolis: panier + [30, 48, 66].map((x) => p(`M${x - 10} 41q-1-14 10-14t10 14q-10 5-20 0z`, 'd-plaque') + p(`M${x - 6} 30q3 4 2 9M${x} 27v11M${x + 6} 30q-3 4-2 9`, 'fin') + o(x, 39, 4.5, 1.8, 'd-brique')).join('') + vapeur(38, 58),
  siumai: panier + [30, 48, 66].map((x) => p(`M${x - 8} 42l-2-14q10-5 20 0l-2 14q-8 4-16 0z`, 'd-laiton') + p(`M${x - 4} 29v13M${x + 4} 29v13`, 'fin') + o(x, 28, 9, 3.5, 'd-brique') + o(x, 27, 2.5, 1.5, 'd-plaque')).join('') + vapeur(38, 58),
  briochePorc: panier + brioche(34, 42, 0.95) + brioche(62, 42, 0.95) + o(34, 28, 4, 3, 'd-brique') + o(62, 28, 4, 3, 'd-brique') + vapeur(48),
  rouleaux: assiette() + [0, 1, 2].map((i) => p(`M${22 + i * 4} ${50 - i * 8}q0-7 7-7h34q7 0 7 7t-7 6h-34q-7 0-7-6z`, 'd-plaque') + p(`M${32 + i * 4} ${47 - i * 8}h24`, 'fin') + o(66 + i * 4, 50 - i * 8, 3, 3, 'd-brique')).join('') + p('M34 55q14 5 30 0', 'epais'),
  ananas: assiette() + p('M22 50q0-26 26-26t26 26q-26 8-52 0z', 'd-sable') + p('M24 42q3-18 24-18t24 18q-6 4-12 1t-12 1-12-1-12-1z', 'd-laiton') + p('M34 27l22 16M44 24l22 16M62 27L40 43M52 24L30 40', 'fin'),
  toast: assiette() + p('M26 22q-4-8 6-8h32q10 0 6 8l-2 28H28z', 'd-bois') + p('M31 24q-3-6 4-6h26q7 0 4 6l-1 22H32z', 'd-sable') + r(41, 27, 14, 10, 'd-laiton', 2),
  riz: bol() + p('M16 38q2-20 32-20t32 20z', 'd-plaque') + p('M32 30l3 2M44 24l3 1M56 28l3-1M66 32l2 2M38 33l3-1M52 34l3 1', 'fin') + p('M20 46h56', 'fin'),
  nouilles: p('M58 34L80 4M64 35L88 9', 'epais') + bol('d-brique') + o(48, 38, 34, 8, 'd-sable') + p('M22 38q6-6 12 0t12 0 12 0 12 0M28 42q6-5 12 0t12 0 12 0', 'fin') + o(38, 36, 6, 3.5, 'd-menthe') + vapeur(34),
  poulet: assiette(58) + p('M24 44q0-20 26-20 18 0 22 14l10-4q5 0 4 4t-6 4l-8 3q-4 11-24 11-24 0-24-12z', 'd-bois') + p('M36 42q8-9 18-2M34 34q6-5 12-5', 'fin') + p('M22 52q6-6 10 0M66 54q4-6 8-1', 'fin'),
  lait: p('M34 24l6-12h20l6 12z', 'd-ciel') + r(34, 24, 32, 42, 'd-plaque') + r(34, 38, 32, 14, 'd-mer') + r(40, 7, 20, 6, 'd-plaque', 1) + p('M44 58h12', 'fin'),
  pain: p('M16 40q-6-18 14-18h36q20 0 14 18l-2 22H18z', 'd-bois') + p('M34 24q-4 6 2 10M48 23q-4 6 2 11M62 24q-4 6 2 10', 'fin') + p('M20 62q28 5 56 0', 'fin'),
  pomme: p('M48 24q-26-10-26 16 0 18 14 24 6 2 12-1 6 3 12 1 14-6 14-24 0-26-26-16z', 'd-brique') + p('M48 24q0-10 5-15', 'epais') + p('M52 16q8-9 18-5-6 9-18 5z', 'd-sapin') + p('M31 34q-3 7 0 14', 'fin'),
  painVapeur: panier + brioche(34, 42, 1) + brioche(62, 42, 1) + vapeur(48),
  raviolisPlat: assiette(58) + [[30, 52], [64, 52], [47, 42]].map(([x, y]) => p(`M${x - 17} ${y}q17-26 34 0-17 8-34 0z`, 'd-plaque') + p(`M${x - 11} ${y - 7}l3 4M${x - 4} ${y - 12}l1 5M${x + 4} ${y - 12}l-1 5M${x + 11} ${y - 7}l-3 4`, 'fin')).join(''),
  oeuf: p('M48 10q18 14 18 32 0 20-18 20t-18-20q0-18 18-32z', 'd-creme') + p('M38 34q1-8 6-13', 'fin') + p('M22 64q26 6 52 0', 'fin'),

  cafeResto: batiment(76, 44, 'd-creme') + r(10, 14, 76, 12, 'd-sapin') + r(18, 17, 60, 6, 'd-plaque', 1) + store(16, 28, 64) + r(16, 44, 24, 14, 'd-ciel') + r(58, 44, 22, 14, 'd-ciel') + p('M22 58v-6h6v6M66 58v-6h6v6', 'fin') + porte(43, 26) + sol,
  metro: p('M22 60V22q0-12 12-12h28q12 0 12 12v38z', 'd-plaque') + r(28, 20, 40, 20, 'd-ciel', 4) + p('M48 20v20') + r(22, 44, 52, 6, 'd-brique') + o(31, 55, 3, 3, 'd-laiton') + o(65, 55, 3, 3, 'd-laiton') + p('M28 60l-6 8M68 60l6 8M16 68h64'),
  bus: r(8, 10, 80, 50, 'd-laiton', 5) + r(8, 33, 80, 5, 'd-brique') + serie(5, (i) => r(13 + i * 15, 16, 11, 12, 'd-ciel', 1.5)) + serie(3, (i) => r(28 + i * 15, 42, 11, 10, 'd-ciel', 1.5)) + r(13, 42, 10, 18, 'd-plaque') + r(73, 41, 15, 12, 'd-ciel') + roue(32) + roue(70) + sol,
  tram: p('M42 8l6-5 6 5') + r(20, 8, 56, 52, 'd-sapin', 5) + serie(4, (i) => r(25 + i * 12, 14, 9, 13, 'd-ciel', 1.5)) + r(20, 31, 56, 4, 'd-creme') + serie(3, (i) => r(37 + i * 12, 39, 9, 12, 'd-ciel', 1.5)) + r(24, 39, 9, 21, 'd-plaque') + roue(38, 61) + roue(60, 61) + p('M4 68h88'),
  minibus: p('M10 58V28q0-8 8-8h54q10 0 12 14l3 24z', 'd-creme') + p('M12 24q2-6 8-6h50q8 0 11 8H11z', 'd-brique') + serie(3, (i) => r(17 + i * 16, 30, 12, 11, 'd-ciel', 1.5)) + p('M67 30h11l4 13H67z', 'd-ciel') + p('M11 48h74', 'fin') + roue(28) + roue(68) + sol,
  taxi: p('M8 58V44q2-5 12-6l12-15h30l14 15q12 1 13 8v12z', 'd-brique') + p('M32 23h30l4 5H28z', 'd-plaque') + p('M34 27L25 38h21V27zM51 27v11h19L60 27z', 'd-ciel') + r(42, 16, 12, 7, 'd-laiton', 1.5) + p('M48 40v16M10 48h6M84 48h5', 'fin') + roue(26) + roue(70) + sol,
  taxiChine: p('M8 58V44q2-5 12-6l12-15h30l14 15q12 1 13 8v12z', 'd-laiton') + p('M34 27L25 38h21V27zM51 27v11h19L60 27z', 'd-ciel') + p('M8 47h81v6H8z', 'd-mer') + r(42, 16, 12, 7, 'd-plaque', 1.5) + roue(26) + roue(70) + sol,
  universite: batiment(80, 32, 'd-creme') + p('M28 34L48 16l20 18z', 'd-brique') + serie(4, (i) => r(31 + i * 9.3, 36, 5, 30, 'd-plaque')) + p('M48 16V5') + p('M48 5h13l-3 4 3 4H48z', 'd-laiton') + fenetres(12, 40, 1, 2) + fenetres(77, 40, 1, 2) + sol,
  bibliotheque: r(12, 8, 72, 58, 'd-bois') + r(17, 13, 62, 21, 'd-loin') + r(17, 40, 62, 21, 'd-loin') + [['d-brique', 7, 19], ['d-mer', 6, 16], ['d-laiton', 8, 18], ['d-sapin', 6, 20], ['d-creme', 7, 15], ['d-mer', 8, 19], ['d-brique', 6, 17]].map(([c, l, ht], i) => r(19 + i * 8.5, 34 - ht, l, ht, c) + r(19 + i * 8.5, 61 - ((ht * 3) % 7) - 13, l, ((ht * 3) % 7) + 13, ['d-sapin', 'd-creme', 'd-mer', 'd-brique', 'd-laiton', 'd-menthe', 'd-mer'][i])).join(''),
  residence: batiment(58, 56, 'd-menthe') + fenetres(25, 16, 4, 3) + p('M58 41h14', 'epais') + p('M61 41v9h6v-9', 'd-brique') + porte(42, 14) + p('M4 66h88'),
  hopital: batiment(74, 40, 'd-plaque') + r(34, 12, 28, 54, 'd-ciel') + p('M45 17h6v6h6v6h-6v6h-6v-6h-6v-6h6z', 'd-brique') + fenetres(15, 33, 1, 2) + fenetres(24, 33, 1, 2, 9) + fenetres(65, 33, 2, 2, 9) + porte(42, 18) + sol,
  ecole: batiment(76, 34, 'd-brique') + p('M34 32V18l14-9 14 9v14z', 'd-brique') + o(48, 23, 6, 6, 'd-plaque') + p('M48 19v4l3 2', 'fin') + fenetres(15, 38, 2, 2, 11) + fenetres(64, 38, 2, 2, 11) + porte(42, 20) + sol,
  magasin: batiment(70, 44, 'd-sable') + store(14, 24, 68) + r(18, 40, 26, 18, 'd-ciel') + porte(56, 26) + p('M24 58v-8h7v8M34 58v-5h6v5', 'fin') + r(30, 12, 36, 8, 'd-plaque', 2) + sol,
  supermarche: p('M10 14h12l10 34h42l8-26H25', 'epais') + p('M25 22h57l-8 26H32z', 'd-plaque') + p('M38 22l3 26M52 22v26M66 22l-3 26M28 34h50', 'fin') + p('M36 22q-2-14 8-14t8 14z', 'd-sapin') + r(56, 8, 13, 14, 'd-laiton') + p('M32 48l-3 8h44') + roue(36, 62) + roue(68, 62),
  librairie: batiment(74, 42, 'd-sapin') + r(20, 14, 56, 9, 'd-creme', 1.5) + r(17, 30, 32, 26, 'd-ciel') + p('M20 53q6-4 12 0 6-4 13 0v-14q-7-4-13 0-6-4-12 0z', 'd-plaque') + p('M32 39v14', 'fin') + porte(60, 32) + sol,
  restaurant: batiment(74, 40, 'd-creme') + p('M6 28q8-1 12-10h60q4 9 12 10z', 'd-sapin') + r(20, 36, 18, 18, 'd-ciel') + r(58, 36, 18, 18, 'd-ciel') + p('M29 36v18M20 45h18M67 36v18M58 45h18', 'fin') + porte(42, 28) + p('M14 28v5M82 28v5') + o(14, 38, 5, 6, 'd-brique') + o(82, 38, 5, 6, 'd-brique') + sol,
  cinema: r(12, 12, 72, 40, 'd-encre', 2) + r(17, 16, 62, 32, 'd-ciel') + p('M42 24l16 8-16 8z', 'd-plaque') + serie(5, (i) => p(`M${10 + i * 16} 68v-8q0-5 6-5t6 5v8z`, 'd-brique')),
  train: p('M4 58V28q0-6 6-6h44q24 0 36 24 4 12-8 12z', 'd-plaque') + p('M4 44h84l2 6H4z', 'd-mer') + serie(4, (i) => r(10 + i * 12, 28, 8, 9, 'd-ciel', 1.5)) + p('M62 27q10 2 17 12H62z', 'd-ciel') + p('M2 64h92M12 58v6M30 58v6M50 58v6M70 58v6'),
  avion: p('M8 40l-4-22h8l12 14 44-3q20 1 22 9-2 8-22 8H22q-10 0-14-6z', 'd-plaque') + p('M44 40l-16 24h9l25-24z', 'd-mer') + p('M42 30L32 10h8l18 19z', 'd-mer') + p('M34 36h2M42 36h2M50 36h2M58 36h2M66 35.5h2', 'epais') + p('M76 32q6 0 9 4h-9z', 'd-ciel') + p('M4 58h14M70 62h18', 'fin'),
};

/** Dans l'ordre des arrêts. Chaque page a ses plats, puis ses lieux et ses trajets. */
export const PAGES = {
  hk: {
    'Plats et boissons': [['hk-caa', 'the'], ['hk-naaicaa', 'theAuLait'], ['hk-haagaau', 'raviolis'], ['hk-siumaai', 'siumai'], ['hk-caasiubaau', 'briochePorc'], ['hk-coengfan', 'rouleaux'],
      ['hk-gaafe', 'cafe'], ['hk-lingmungcaa', 'theCitron'], ['hk-bolobaau', 'ananas'], ['hk-dosi', 'toast'], ['hk-faan', 'riz'], ['hk-min', 'nouilles'], ['hk-gai', 'poulet']],
    'Lieux et trajets': [['hk-caacaanteng', 'cafeResto'], ['hk-deitit', 'metro'], ['hk-baasi', 'bus'], ['hk-dince', 'tram'], ['hk-siubaa', 'minibus'], ['hk-diksi', 'taxi'],
      ['hk-sukse', 'residence'], ['hk-daaihok', 'universite'], ['hk-tousyugun', 'bibliotheque'], ['hk-jijyun', 'hopital']],
  },
  hsk: {
    'Plats et boissons': [['hsk-cha', 'the'], ['hsk-niunai', 'lait'], ['hsk-mifan', 'riz'], ['hsk-mianbao', 'pain'], ['hsk-pingguo', 'pomme'], ['hsk-baozi', 'painVapeur'], ['hsk-jiaozi', 'raviolisPlat'], ['hsk-miantiaor', 'nouilles'], ['hsk-jidan', 'oeuf']],
    'Lieux et trajets': [['hsk-xuexiao', 'ecole'], ['hsk-daxue', 'universite'], ['hsk-yiyuan', 'hopital'], ['hsk-huoche', 'train'], ['hsk-feiji', 'avion'], ['hsk-chuzuche', 'taxiChine'], ['hsk-shangdian', 'magasin'],
      ['hsk-chaoshi', 'supermarche'], ['hsk-shudian', 'librairie'], ['hsk-fandian', 'restaurant'], ['hsk-dianyingyuan', 'cinema']],
  },
};

const TOUTES = Object.values(PAGES).flatMap((page) => Object.values(page).flat());
export const dansLeCarnet = (id) => TOUTES.some(([m]) => m === id);
export const dessin = (nom) => `<svg class="dessin" viewBox="0 0 96 72" aria-hidden="true">${DESSINS[nom]}</svg>`;
export const dessins = Object.keys(DESSINS);
