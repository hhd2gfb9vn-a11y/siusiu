// « Parler » : écouter un mot, le dire, puis comparer sa courbe à celle du modèle. L'app montre, elle ne note pas.

import { h, HAUT_PARLEUR, LANGUES } from './dom.js';
import { ton } from './contenu.js';
import { TONS } from './exercices.js';
import { choixLangue } from './vue-mots.js';
import * as sons from './sons.js';
import * as micro from './micro.js';
import * as V from './voix.js';

const ASSEZ = 3; // mots enregistrés avant de connaître la hauteur habituelle d'une voix

export function afficherAccueilParler({ ligne, changer, entete, nombre, sonsPresents, commencer }) {
  const empeche = !micro.possible() ? "Cet appareil ne permet pas d'enregistrer ici." : !sonsPresents ? 'Le fichier de sons manque.' : !nombre ? `Fais d'abord une leçon de ${LANGUES[ligne]}.` : null;
  return h('div', { class: 'ecran detail page-parler' }, entete, choixLangue(ligne, changer),
    h('p', { class: 'chapeau' }, 'Écoute un mot, dis-le, puis compare ta voix à celle du modèle.'),
    h('section', {}, h('h2', {}, 'Ce que tu verras'), dessinerCourbes(EXEMPLE.modele, EXEMPLE.moi, ligne), legende(ligne),
      h('p', { class: 'note' }, "La courbe montre si ta voix monte, descend ou reste plate : c'est le ton. Elle ne dit rien des consonnes ni des voyelles, alors réécoute-toi aussi. L'app ne donne pas de note.")),
    h('section', {}, h('h2', {}, 'Ta voix reste ici'), h('p', { class: 'note' }, "Le micro s'ouvre seulement quand tu touches « M'enregistrer ». L'enregistrement disparaît au mot suivant : il n'est ni gardé, ni envoyé.")),
    h('footer', { class: 'action' }, empeche ? h('p', {}, empeche) : h('button', { class: 'principal', onclick: commencer }, `${nombre} mot${nombre > 1 ? 's' : ''} à dire`)));
}

const legende = (ligne, moi = true) => h('p', { class: `legende ${ligne}` }, h('span', { class: 'modele' }, 'le modèle'), moi && h('span', { class: 'moi' }, 'toi'));

const L = 320, H = 150, MAX = 9; // demi-tons au-dessus et au-dessous du milieu
const EXEMPLE = { modele: Array.from({ length: 21 }, (_, i) => [i / 20, -3 + 7 * (i / 20) ** 2]), moi: Array.from({ length: 21 }, (_, i) => [i / 20, -2 + 4.5 * (i / 20) ** 1.5 + Math.sin(i) * 0.25]) };

/** Deux courbes étirées à la même longueur. Un silence coupe le trait. */
function dessinerCourbes(modele, moi, ligne) {
  const tracer = (courbe, classe) => {
    let trait = '', leve = true;
    for (const [t, v] of courbe ?? []) {
      if (v == null) { leve = true; continue; }
      trait += `${leve ? 'M' : 'L'}${(12 + t * (L - 24)).toFixed(1)} ${(H / 2 - (Math.max(-MAX, Math.min(MAX, v)) * (H / 2 - 10)) / MAX).toFixed(1)}`;
      leve = false;
    }
    return trait && `<path class="${classe}" d="${trait}"/>`;
  };
  return h('div', { class: `courbes ${ligne}`, role: 'img', 'aria-label': moi ? 'La courbe du modèle et la tienne' : 'La courbe du modèle', html: `<svg viewBox="0 0 ${L} ${H}"><path class="portee" d="M8 12h304M8 75h304M8 138h304"/>${tracer(modele, 'modele')}${tracer(moi, 'moi')}</svg>` });
}

const mediane = (courbe) => V.repere(courbe.map(([, v]) => v));

export function afficherParler({ racine, mots, ligne, aff, surGeste, quitter, terminer }) {
  const mesModeles = new Map();
  const ecarts = new Map(); // par mot : de combien la voix de la personne est au-dessus de celle du modèle
  let i = 0;
  let etat = 'pret'; // pret, ouverture, ecoute, calcul, fait
  let prise = null; // l'enregistrement en cours
  let mien = null; // { url, courbe }
  let modele = null; // { courbe, duree }
  let minuterie, parti = false, tour = 0;

  const compte = h('p', { class: 'compte' });
  const enonce = h('div', { class: 'enonce' }), reponses = h('div', { class: 'reponses' });
  const pied = h('footer', { class: 'action' });
  const message = h('p', { class: 'note message', role: 'status' });
  const ecran = h('div', { class: 'ecran lecon', 'data-type': 'parler' },
    h('header', { class: 'barre' }, h('button', { class: 'fermer', 'aria-label': 'Arrêter', onclick: () => { partir(); quitter(); } }, '✕'), compte, h('span', { class: `langue ${ligne}` }, LANGUES[ligne])),
    h('div', { class: 'question' }, enonce, reponses), pied, h('p', { class: 'aide', 'aria-hidden': 'true' }, 'Entrée : enregistrer, puis continuer · Espace : écouter le modèle'));
  racine.replaceChildren(ecran);

  function oublier() {
    clearTimeout(minuterie);
    sons.arreter();
    if (mien) URL.revokeObjectURL(mien.url);
    mien = null;
  }
  function partir() {
    parti = true;
    tour++;
    prise?.arreter();
    oublier();
    document.onkeydown = null;
    document.removeEventListener('visibilitychange', cache);
  }
  const cache = () => { if (document.hidden) prise?.arreter(); };
  document.addEventListener('visibilitychange', cache);

  async function chargerModele(id) {
    if (!mesModeles.has(id)) {
      const [points, frequence] = await sons.points(id);
      mesModeles.set(id, { courbe: V.courbeDe(V.hauteurs(points, frequence), V.REPERES[ligne]), duree: (points.length / frequence) * 1000 });
    }
    return mesModeles.get(id);
  }

  async function enregistrer() {
    if (etat !== 'pret' && etat !== 'fait') return;
    const id = mots[i], ici = ++tour;
    const perime = () => parti || ici !== tour;
    surGeste();
    oublier();
    message.textContent = '';
    changer('ouverture');
    try {
      prise = await micro.enregistrer();
      if (perime()) { prise.arreter(); return; }
      changer('ecoute');
      const son = await prise.fini;
      prise = null;
      if (perime()) return;
      changer('calcul');
      const [points, frequence] = son.size ? await sons.decoder(await son.arrayBuffer()) : [[], 8000];
      if (perime()) return;
      const h1 = V.hauteurs(points, frequence);
      if (!V.courbeDe(h1, 1)) { message.textContent = "Je n'ai pas entendu ta voix. Rapproche-toi du micro et réessaie."; changer('pret'); return; }
      mien = { url: URL.createObjectURL(son), courbe: placer(id, h1) };
      changer('fait');
      comparer();
    } catch (e) {
      prise = null;
      if (perime()) return;
      message.textContent = micro.raison(e);
      changer('pret');
    }
  }

  /** Chacun a sa hauteur de voix. Au début, on pose la courbe sur celle du modèle, pour comparer la forme.
      Après quelques mots, l'écart habituel est connu : un mot dit trop haut ou trop bas se voit. */
  function placer(id, h1) {
    ecarts.set(id, V.demiTons(V.repere(h1), V.REPERES[ligne]) - (modele?.courbe ? mediane(modele.courbe) : 0));
    const ecart = ecarts.size < ASSEZ ? ecarts.get(id) : V.repere([...ecarts.values()]);
    return V.courbeDe(h1, V.REPERES[ligne]).map(([t, v]) => [t, v == null ? null : v - ecart]);
  }

  /** Le modèle, puis la personne. */
  function comparer() {
    clearTimeout(minuterie);
    sons.dire(mots[i]);
    minuterie = setTimeout(() => { if (mien) sons.rejouer(mien.url); }, (modele?.duree ?? 900) + 300);
  }
  const seul = (f) => () => { clearTimeout(minuterie); f(); };

  function suivant() {
    tour++;
    oublier();
    surGeste();
    if (++i === mots.length) { partir(); terminer([...ecarts.keys()]); return; }
    montrer();
  }

  function changer(nouveau) {
    etat = nouveau;
    ecran.dataset.etat = etat;
    const fait = etat === 'fait', occupe = etat === 'ouverture' || etat === 'calcul';
    reponses.replaceChildren(...[
      modele?.courbe || mien ? dessinerCourbes(modele?.courbe, mien?.courbe, ligne) : modele && h('p', { class: 'note message' }, 'Pas de courbe pour ce mot : compare à l\'oreille.'),
      (modele?.courbe || mien) && legende(ligne, !!mien),
      fait && h('div', { class: 'deux' }, h('button', { class: 'contour', onclick: comparer }, 'Les deux'), h('button', { class: 'contour', onclick: seul(() => sons.rejouer(mien.url)) }, 'Ma voix')),
      fait && h('p', { class: 'note' }, ecarts.size < ASSEZ ? 'Compare la forme. La hauteur sera plus sûre après trois mots.' : 'Compare la forme et la hauteur.'),
      message].filter(Boolean));
    const principal = h('button', { class: `principal ${etat === 'ecoute' ? 'en-cours' : ''}`, disabled: occupe, onclick: fait ? suivant : etat === 'ecoute' ? () => prise?.arreter() : enregistrer },
      fait ? (i === mots.length - 1 ? 'Terminer' : 'Mot suivant') : etat === 'ecoute' ? 'Parle, puis touche ici' : etat === 'ouverture' ? 'Le micro s\'ouvre…' : etat === 'calcul' ? 'Un instant…' : "M'enregistrer");
    pied.replaceChildren(h('div', { class: 'deux' }, !occupe && etat !== 'ecoute' && h('button', { class: 'contour', onclick: fait ? enregistrer : suivant }, fait ? 'Recommencer' : 'Passer'), principal));
    if (etat !== 'pret' || document.activeElement === document.body) principal.focus({ preventScroll: true });
  }

  function montrer() {
    const id = mots[i], u = aff.u(id);
    modele = null;
    message.textContent = '';
    compte.textContent = `${i + 1} sur ${mots.length}`;
    const tons = u.pron.map((s) => [s, ton(s, ligne)]).filter(([, t]) => t);
    enonce.replaceChildren(h('h1', { class: 'consigne', tabindex: -1 }, 'Écoute, puis répète'),
      h('div', { class: 'vedette' }, aff.mot(id)), h('p', { class: 'sens' }, u.fr),
      h('div', { class: 'ecoutes' }, h('button', { class: 'ecoute grande', 'aria-label': 'Écouter le modèle', onclick: seul(() => sons.dire(id)), html: HAUT_PARLEUR }), h('button', { class: 'lent', onclick: seul(() => sons.dire(id, 0.65)) }, 'Lentement')),
      h('ul', { class: 'tons-du-mot' }, tons.map(([s, t]) => h('li', {}, h('strong', {}, s), ` ton ${t}, ${TONS[ligne][t]}`))));
    changer('pret');
    enonce.querySelector('.consigne').focus({ preventScroll: true });
    sons.dire(id);
    chargerModele(id).then((m) => { if (parti || mots[i] !== id) return; modele = m; if (etat === 'pret' || etat === 'fait') changer(etat); }, () => {});
  }

  document.onkeydown = (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); partir(); quitter(); }
    else if (e.key === 'Enter' && !document.activeElement.closest('.fermer, .ecoute, .lent, .contour')) { e.preventDefault(); pied.querySelector('.principal:not(:disabled)')?.click(); }
    else if (e.key === ' ' && !document.activeElement.closest('button:not(.principal)')) { e.preventDefault(); if (etat !== 'ecoute') enonce.querySelector('.ecoute').click(); }
  };
  montrer();
}
