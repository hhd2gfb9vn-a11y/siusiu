// L'écran d'une leçon : une question à la fois, puis la réponse expliquée.

import { h, courbe, TRAM, HAUT_PARLEUR, LANGUES } from './dom.js';
import { sansTon, sonPhrase, phrase } from './contenu.js';
import { TONS } from './exercices.js';
import * as sons from './sons.js';
import * as L from './lecon.js';

const CONSIGNES = {
  ecouter: 'Quel mot entends-tu ?',
  entendre: 'Que veut dire ce que tu entends ?',
  paires: 'Relie les paires',
  ton: 'Quel ton entends-tu ?',
  completer: 'Complète la phrase',
  reconstruire: 'Écoute, puis reconstruis la phrase',
};
export function afficherLecon({ racine, contenu, aff, etat, session, hasard, titre, avis, quitter, terminer, avantEtape, surReponse, surGeste }) {
  const pronVisible = (id) => (etat.mots[id]?.n ?? 0) < 2;
  const boutonSon = (id, texte = 'Écouter', classe = '') => sons.disponibles().has(id)
    && h('button', { class: `ecoute ${classe}`, 'aria-label': texte, onclick: () => sons.dire(id), html: HAUT_PARLEUR });
  const ecouteDouble = (q) => h('div', { class: 'ecoutes' },
    h('button', { class: 'ecoute grande', 'aria-label': 'Réécouter', onclick: () => direQuestion(q), html: HAUT_PARLEUR }),
    h('button', { class: 'lent', onclick: () => direQuestion(q, 0.65) }, 'Lentement'));

  const tram = h('span', { class: 'tram', html: TRAM });
  const rail = h('div', { class: 'rail', role: 'progressbar', 'aria-label': 'Avancée de la leçon', 'aria-valuemin': 0, 'aria-valuemax': 100 }, tram);
  const etiquette = h('span', { class: 'langue' });
  // Deux zones : l'une sous l'autre sur l'iPhone, côte à côte sur grand écran.
  const enonce = h('div', { class: 'enonce' });
  const reponses = h('div', { class: 'reponses' });
  const corps = h('div', { class: 'question' }, enonce, reponses);
  const A_DROITE = '.liste, .paires, .zone, .reserve, .message, .apres';
  const aide = h('p', { class: 'aide', 'aria-hidden': 'true' });
  const retour = h('div', { class: 'reponse', role: 'status' });
  const principal = h('button', { class: 'principal' }, 'Vérifier');
  const passer = h('button', { class: 'contour passer', onclick: () => { if (repondu || performance.now() < pretA) return; reponse = null; valider(); } }, 'Je ne sais pas');
  const dialogue = h('dialog', {}, h('h2', {}, 'Quitter ?'), h('p', {}, avis),
    h('div', { class: 'deux' }, h('button', { class: 'contour', onclick: () => { partir(); quitter(); } }, 'Quitter'),
      h('button', { class: 'principal', onclick: () => dialogue.close() }, 'Continuer')));
  const ecran = h('div', { class: 'ecran lecon' },
    h('header', { class: 'barre' },
      h('button', { class: 'fermer', 'aria-label': 'Quitter la leçon', onclick: () => dialogue.showModal() }, '✕'), rail, etiquette),
    corps, h('footer', { class: 'action' }, retour, session.test && passer, principal), aide, dialogue);
  racine.replaceChildren(ecran);

  let reponse = null;
  let repondu = false;
  let minuterie; // le son d'après réponse
  let pretA = 0; // un double clic ne doit pas sauter l'explication ni un mot nouveau
  const patienter = () => { pretA = performance.now() + 250; };
  function partir() {
    clearTimeout(minuterie);
    sons.arreter();
  }
  /** Joue le son d'une question. S'il ne se charge pas, elle devient une question à lire. */
  async function direQuestion(q, vitesse) {
    if (await sons.dire(q.son, vitesse) || repondu || L.finie(session) || L.courante(session) !== q) return;
    L.passerEnLecture(session, contenu, hasard);
    montrer("Le son ne s'est pas chargé : on continue sans lui.");
  }

  function choisir(valeur) {
    reponse = valeur;
    principal.disabled = valeur == null || (Array.isArray(valeur) && !valeur.length);
  }

  function liste(valeurs, contenuDe, classe = '') {
    const touche = (v, i) => (typeof v === 'number' ? v : i + 1); // pour un ton, son propre numéro
    const boutons = valeurs.map((v, i) => h('button', {
      class: `choix ${classe}`, 'aria-pressed': 'false', 'data-valeur': v, 'data-touche': touche(v, i),
      onclick: (e) => {
        if (repondu) return;
        boutons.forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget));
        choisir(v);
      },
    }, h('kbd', {}, touche(v, i)), contenuDe(v)));
    return h('div', { class: `liste ${classe}` }, boutons);
  }

  const motSeul = (id) => h('div', { class: 'vedette' }, aff.mot(id, { pron: pronVisible(id) }), boutonSon(id));

  /** Les touches utiles, écrites en bas à gauche sur grand écran. */
  const aideDe = (q) => {
    if (q.type === 'mot') return 'Entrée : continuer · Espace : écouter';
    if (q.type === 'paires') return 'Clique sur un mot, puis sur celui qui va avec.';
    const choisir = q.tuiles ? `1 à ${q.tuiles.length} : poser un mot` : q.type === 'ton' ? 'Le numéro du ton : choisir' : `1 à ${q.choix?.length} : choisir`;
    return `${choisir}${session.test ? ' · 0 : je ne sais pas' : ''} · Entrée : valider${q.son ? ' · Espace : réécouter' : ''}`;
  };
  const autreApres = (id) => { const a = aff.autre(id); a?.classList.add('apres'); return a; };

  const dessins = {
    mot(q) {
      const u = aff.u(q.mot);
      const p = u.phrases[0];
      etiqueter(u.ligne);
      return [
        h('h1', { class: 'consigne', tabindex: -1 }, 'Nouveau mot'),
        h('div', { class: `mur ${u.ligne}` }, h('span', { class: 'pron' }, aff.mot(q.mot).firstChild.textContent), aff.car(u, 'car'), boutonSon(q.mot)),
        h('p', { class: 'sens apres' }, u.fr), autreApres(q.mot),
        u.note && h('p', { class: 'note apres' }, aff.riche(u.note)),
        h('div', { class: 'exemple apres' }, boutonSon(sonPhrase(q.mot), 'Écouter la phrase'),
          h('div', {}, aff.phraseEntiere(q.mot), h('p', {}, p.fr), p.aRelire && h('p', { class: 'relire' }, 'Phrase à faire relire'))),
      ];
    },
    idee(q) {
      etiqueter('corr');
      const cote = (id) => h('div', { class: `mur ${aff.u(id).ligne}` }, h('span', { class: 'nom-langue' }, LANGUES[aff.u(id).ligne]),
        h('span', { class: 'pron' }, aff.mot(id).firstChild.textContent), aff.car(aff.u(id), 'car'), boutonSon(id, `Écouter en ${LANGUES[aff.u(id).ligne]}`));
      return [h('h1', { class: 'consigne', tabindex: -1 }, `« ${q.fr} »`), h('div', { class: 'cote-a-cote' }, cote(q.hsk), cote(q.hk)),
        h('p', { class: 'note apres' }, aff.riche(q.note))];
    },
    ecouter(q) {
      if (q.forme === 'langue') {
        etiqueter('corr');
        return [consigne('Dans quelle langue ?'), ecouteDouble(q),
          liste(q.choix, (l) => h('span', { class: `nom-langue ${l}` }, LANGUES[l][0].toUpperCase() + LANGUES[l].slice(1)))];
      }
      if (q.forme === 'sens') return [consigne(CONSIGNES.entendre), ecouteDouble(q), liste(q.choix, (id) => aff.u(id).fr)];
      return [consigne(CONSIGNES.ecouter), ecouteDouble(q), liste(q.choix, (id) => aff.mot(id, { pron: pronVisible(id) }), 'deux-colonnes')];
    },
    lire(q) {
      if (q.forme === 'sens') return [consigne('Que veut dire ce mot ?'), motSeul(q.mot), liste(q.choix, (id) => aff.u(id).fr)];
      const mots = liste(q.choix, (id) => aff.mot(id, { pron: pronVisible(id) }), 'deux-colonnes');
      if (q.forme === 'mot') return [consigne('Comment dit-on ?'), h('p', { class: 'sens' }, aff.u(q.mot).fr), mots];
      const vers = LANGUES[aff.u(q.bonne).ligne];
      return [consigne(`Quel est le mot en ${vers} ?`), motSeul(q.mot), h('p', { class: 'sous' }, `${LANGUES[aff.u(q.mot).ligne]} : ${aff.u(q.mot).fr}`), mots];
    },
    ton(q) {
      const u = aff.u(q.mot);
      const syllabes = u.pron.map((s, i) => h('span', { class: i === q.syllabe ? 'visee' : '' }, sansTon(s, u.ligne)));
      const precision = u.pron.length > 1 ? 'La syllabe soulignée' : '';
      return [consigne(CONSIGNES.ton), h('div', { class: `vedette ${u.ligne}` }, h('span', { class: 'mot' }, h('span', { class: 'pron syllabes' }, syllabes), aff.car(u))),
        precision && h('p', { class: 'sous' }, precision), ecouteDouble(q),
        liste(q.choix, (t) => h('span', { class: 'un-ton', html: courbe(u.ligne, t) }, h('span', {}, `Ton ${t}`), h('small', {}, TONS[u.ligne][t])), 'deux-colonnes')];
    },
    completer(q) {
      return [consigne(CONSIGNES.completer), h('p', { class: 'sens' }, phrase(contenu, q.mot, q.n).fr),
        aff.phraseEntiere(q.mot, q.n, { trou: q.trou, pron: pronVisible }), liste(q.choix, (id) => aff.mot(id, { pron: pronVisible(id) }), 'deux-colonnes')];
    },
    ordre: (q) => tuiles(q, [consigne(`Dis-le en ${LANGUES[aff.u(q.mot).ligne]}`), h('p', { class: 'sens' }, phrase(contenu, q.mot, q.n).fr)]),
    reconstruire: (q) => tuiles(q, [consigne(CONSIGNES.reconstruire), ecouteDouble(q)]),
    paires(q) {
      const ratees = new Set();
      let choisi = null;
      let restantes = q.paires.length;
      const message = h('p', { class: 'note message', role: 'status' });
      const juste = new Map(q.paires);
      const colonne = (ids, cote) => h('div', {}, ids.map((id) => h('button', {
        class: 'choix', 'aria-pressed': 'false', 'data-id': id, 'data-cote': cote, onclick: (e) => toucher(e.currentTarget, id, cote),
      }, cote === 'droite' && q.cote === 'sens' ? aff.u(id).fr : aff.mot(id, { pron: pronVisible(id) }))));
      function toucher(bouton, id, cote) {
        if (cote === 'gauche' || q.cote === 'mot') sons.dire(id);
        if (!choisi || choisi.cote === cote) {
          choisi?.bouton.setAttribute('aria-pressed', 'false');
          choisi = { bouton, id, cote };
          bouton.setAttribute('aria-pressed', 'true');
          return;
        }
        const [g, d] = cote === 'droite' ? [choisi.id, id] : [id, choisi.id];
        choisi.bouton.setAttribute('aria-pressed', 'false');
        if (juste.get(g) === d) {
          for (const b of [choisi.bouton, bouton]) { b.disabled = true; b.classList.add('trouve'); }
          message.textContent = '';
          if (--restantes === 0) { reponse = [...ratees]; valider(); }
        } else {
          ratees.add(g);
          message.replaceChildren(...aff.riche(q.cote === 'sens' ? `[[${g}]] ne veut pas dire « ${aff.u(d).fr} ».` : `[[${g}]] et [[${d}]] n'ont pas le même sens.`));
        }
        choisi = null;
      }
      return [consigne(CONSIGNES.paires), h('div', { class: 'paires' }, colonne(q.gauche, 'gauche'), colonne(q.droite, 'droite')), message];
    },
  };

  function tuiles(q, entete) {
    const pose = [];
    const zone = h('div', { class: 'zone', 'aria-label': 'Ta phrase' });
    const reserve = h('div', { class: 'reserve' });
    const boutons = q.tuiles.map((id, i) => h('button', { class: 'tuile', 'data-id': id, onclick: () => bouger(i) }, aff.mot(id, { pron: pronVisible(id) })));
    function bouger(i) {
      if (repondu) return;
      if (pose.includes(i)) pose.splice(pose.indexOf(i), 1);
      else {
        pose.push(i);
        if (q.type === 'ordre') sons.dire(q.tuiles[i]);
      }
      const actif = document.activeElement;
      zone.replaceChildren(...pose.map((k) => boutons[k]));
      reserve.replaceChildren(...boutons.filter((_, k) => !pose.includes(k)));
      if (boutons.includes(actif)) actif.focus();
      choisir(pose.map((k) => q.tuiles[k]));
    }
    reserve.append(...boutons);
    return [...entete, zone, reserve];
  }

  const consigne = (texte) => h('h1', { class: 'consigne', tabindex: -1 }, texte);
  function etiqueter(ligne) {
    etiquette.className = `langue ${ligne}`;
    etiquette.textContent = ligne === 'corr' ? 'les deux' : LANGUES[ligne];
  }
  function placerTram() {
    const a = L.avancee(session);
    tram.style.left = `calc(${a} * (100% - 26px))`;
    rail.style.setProperty('--fait', a);
    rail.setAttribute('aria-valuenow', Math.round(a * 100));
  }

  function montrer(annonce = '') {
    partir();
    if (L.finie(session)) { document.onkeydown = null; terminer(); return; }
    avantEtape?.();
    const q = L.courante(session);
    repondu = false;
    reponse = null;
    const lecture = q.type === 'mot' || q.type === 'idee';
    if (!lecture) etiqueter(aff.u(q.bonne && contenu.unites.has(q.bonne) ? q.bonne : q.mot ?? q.gauche[0]).ligne);
    if (q.type === 'paires' && q.cote === 'mot') etiqueter('corr');
    const elements = dessins[q.type](q).flat().filter(Boolean);
    enonce.replaceChildren(...elements.filter((e) => !e.matches(A_DROITE)));
    reponses.replaceChildren(...elements.filter((e) => e.matches(A_DROITE)));
    ecran.dataset.type = q.type;
    aide.textContent = aideDe(q);
    if (q.retour) enonce.prepend(h('p', { class: 'revient' }, 'On la revoit'));
    if (annonce) enonce.prepend(h('p', { class: 'avis', role: 'status' }, annonce));
    for (const z of [corps, enonce, reponses]) z.scrollTop = 0;
    retour.replaceChildren();
    retour.className = 'reponse';
    principal.textContent = lecture ? 'Continuer' : 'Vérifier';
    principal.disabled = !lecture;
    principal.hidden = q.type === 'paires';
    passer.hidden = false;
    corps.querySelector('.consigne').focus({ preventScroll: true });
    placerTram();
    const auto = q.type === 'mot' || (q.type === 'lire' && q.forme === 'sens') ? q.mot : null;
    if (q.son) direQuestion(q); else if (auto) sons.dire(auto);
    patienter();
  }

  function valider() {
    const q = L.courante(session);
    repondu = true;
    passer.hidden = true;
    const { juste, explication } = L.repondre(session, contenu, reponse, hasard);
    surGeste?.();
    surReponse?.(q, reponse, juste);
    patienter();
    placerTram();
    if (juste) sons.cloche();
    corps.querySelectorAll('.choix[data-valeur]').forEach((b) => {
      b.disabled = true;
      const v = q.type === 'ton' ? Number(b.dataset.valeur) : b.dataset.valeur;
      if (v === q.bonne) b.classList.add('bon');
      else if (v === reponse) b.classList.add('faux');
    });
    retour.className = `reponse ${juste ? 'juste' : 'pas-encore'}`;
    retour.replaceChildren(h('strong', {}, juste ? 'Juste' : 'Pas encore'), explication && h('p', {}, aff.riche(explication)));
    principal.textContent = 'Continuer';
    principal.hidden = false;
    principal.disabled = false;
    principal.focus({ preventScroll: true });
    corps.querySelector('.bon')?.scrollIntoView({ block: 'nearest' }); // l'explication ne doit pas la cacher
    // Après la cloche, on réentend la bonne réponse.
    const son = q.type === 'completer' || q.solutions ? sonPhrase(q.mot, q.n) : q.type === 'lire' ? q.bonne : q.type === 'paires' ? null : q.son;
    if (son) minuterie = setTimeout(() => sons.dire(son), juste ? 450 : 0);
  }

  principal.addEventListener('click', () => {
    sons.reveiller();
    if (performance.now() < pretA) return;
    const q = L.courante(session);
    if (repondu || q.type === 'mot' || q.type === 'idee') {
      surGeste?.();
      if (!repondu) L.repondre(session, contenu, null, hasard);
      L.avancer(session);
      montrer();
    } else valider();
  });

  document.onkeydown = (e) => {
    if (e.key === 'Escape' && !dialogue.open) { e.preventDefault(); dialogue.showModal(); return; }
    if (dialogue.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '0' && session.test) passer.click();
    else if (/^[1-9]$/.test(e.key)) (corps.querySelector(`.choix[data-touche="${e.key}"]`) ?? corps.querySelectorAll('.reserve .tuile')[e.key - 1])?.click();
    else if (e.key === 'Enter' && !principal.hidden && !principal.disabled && !document.activeElement.closest('.fermer, .ecoute, .lent')) { e.preventDefault(); principal.click(); }
    else if (e.key === ' ' && !document.activeElement.closest('button:not(.principal)')) { e.preventDefault(); corps.querySelector('.ecoute')?.click(); }
  };
  document.title = `${titre} · Siu Siu`;
  montrer();
}
