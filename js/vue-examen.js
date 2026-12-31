// L'examen blanc à l'écran : la présentation, les questions sans correction, puis le résultat et chaque erreur expliquée.

import { h, HAUT_PARLEUR, quand } from './dom.js';
import { phrase } from './contenu.js';
import { dessin, PAGES } from './carnet.js';
import * as E from './examen.js';
import * as sons from './sons.js';

const DESSINS = new Map(Object.values(PAGES.hsk).flat());
const CONSIGNES = {
  ecoute: { image: 'Écoute, puis choisis l\'image', reponse: 'Que répondre à ce que tu entends ?', sens: 'Que veut dire ce que tu entends ?', question: 'Écoute, puis réponds' },
  lecture: { image: 'Lis, puis choisis l\'image', reponse: 'Que répondre ?', trou: 'Complète la phrase', question: 'Lis, puis réponds' },
};
const NOMS = { ecoute: 'Écoute', lecture: 'Lecture' };
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const chrono = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function afficherAccueilExamen({ etat, entete, sus, total, sonsPresents, commencer }) {
  const passes = [...etat.examens].reverse().slice(0, 5);
  return h('div', { class: 'ecran detail page-examen' }, entete,
    h('p', { class: 'chapeau' }, `Un petit HSK 1 : 10 questions d'écoute, puis 10 de lecture. Il porte sur les ${total} mots du niveau, tu en connais ${sus}.`),
    h('section', {}, h('h2', {}, 'Comment ça marche'), h('ul', { class: 'regles' }, [
      `Chaque son peut être écouté ${E.ECOUTES} fois.`, `La lecture dure ${E.DUREE_LECTURE / 60} minutes au plus.`,
      'Comme au vrai examen, tout est en caractères simplifiés, avec le pinyin.', 'La correction vient à la fin, pour toutes les questions à la fois.'].map((t) => h('li', {}, t)))),
    h('section', {}, h('h2', {}, 'Le vrai examen'), h('p', { class: 'note' }, "Depuis juillet 2026, il a 40 questions : 20 d'écoute en 12 minutes environ, 20 de lecture en 20 minutes. Celui-ci en fait la moitié, avec les mêmes parties. Certaines sont simplifiées : pas de dialogue, et des consignes en français.")),
    passes.length > 0 && h('section', {}, h('h2', {}, 'Tes examens blancs'), h('ul', { class: 'passes' }, passes.map((x) => h('li', {},
      h('strong', {}, `${x.ecoute[0] + x.lecture[0]} sur ${x.ecoute[1] + x.lecture[1]}`), h('span', {}, `écoute ${x.ecoute.join(' sur ')}, lecture ${x.lecture.join(' sur ')}`), h('small', {}, quand(x.jour, '0000-00-00')))))),
    h('footer', { class: 'action' }, sonsPresents ? h('button', { class: 'principal', onclick: commencer }, "Commencer l'examen") : h('p', {}, "Le fichier de sons manque : l'écoute ne marcherait pas.")));
}

/** Le contenu d'un choix, selon la question. */
const choixDe = (contenu, aff) => ({
  image: (id) => h('span', { class: 'image', role: 'img', 'aria-label': aff.u(id).fr, html: dessin(DESSINS.get(id)) }),
  reponse: (id) => entiere(contenu, aff, id),
  sens: (id) => E.lirePhrase(contenu, id).fr,
  question: (id) => aff.mot(id),
  trou: (id) => aff.mot(id),
});
function entiere(contenu, aff, id, options) {
  const { mot, n } = E.lirePhrase(contenu, id);
  return aff.phraseEntiere(mot, n, options);
}

export function afficherExamen({ racine, contenu, aff, questions, quitter, terminer, surGeste }) {
  const reponses = [];
  const debut = questions.findIndex((q) => q.epreuve === 'lecture');
  const dessiner = choixDe(contenu, aff);
  let i = 0, choisi = null, ecoutes = 0, pause = false, horloge, limite, pretA = 0, fini = false;

  const rang = h('p', { class: 'compte' });
  const temps = h('span', { class: 'temps', role: 'timer' });
  const enonce = h('div', { class: 'enonce' }), zone = h('div', { class: 'reponses' });
  const principal = h('button', { class: 'principal', onclick: () => avancer() });
  const dialogue = h('dialog', {}, h('h2', {}, "Quitter l'examen ?"), h('p', {}, 'Il ne sera pas noté.'),
    h('div', { class: 'deux' }, h('button', { class: 'contour', onclick: () => { partir(); quitter(); } }, 'Quitter'), h('button', { class: 'principal', onclick: () => dialogue.close() }, 'Continuer')));
  const aide = h('p', { class: 'aide', 'aria-hidden': 'true' });
  const ecran = h('div', { class: 'ecran lecon', 'data-type': 'examen' },
    h('header', { class: 'barre' }, h('button', { class: 'fermer', 'aria-label': "Quitter l'examen", onclick: () => dialogue.showModal() }, '✕'), rang, temps),
    h('div', { class: 'question' }, enonce, zone), h('footer', { class: 'action' }, principal), aide, dialogue);
  racine.replaceChildren(ecran);

  function partir() {
    fini = true;
    clearInterval(horloge);
    sons.arreter();
    document.onkeydown = null;
  }
  function finir() { if (fini) return; partir(); terminer(reponses); }

  function majTemps() {
    const reste = Math.max(0, Math.ceil((limite - Date.now()) / 1000));
    temps.textContent = chrono(reste);
    temps.classList.toggle('bientot', reste <= 60);
    if (!reste) finir();
  }

  const bouton = h('button', { class: 'ecoute grande', onclick: () => ecouter(), html: HAUT_PARLEUR });
  const reste = h('p', { class: 'sous', role: 'status' });
  async function ecouter() {
    if (ecoutes >= E.ECOUTES) return;
    ecoutes++;
    const n = E.ECOUTES - ecoutes, q = questions[i];
    bouton.disabled = !n;
    bouton.setAttribute('aria-label', n ? 'Réécouter' : 'Plus d\'écoute');
    reste.textContent = n ? `Encore ${pluriel(n, 'écoute')}` : 'Dernière écoute';
    if (await sons.dire(q.phrase) || fini || questions[i] !== q) return;
    reponses[i] = 'annulee';
    i++;
    montrer("Un son ne s'est pas chargé : cette question ne compte pas.");
  }

  function entracte() {
    pause = true;
    rang.textContent = 'Lecture';
    ecran.dataset.forme = 'pause';
    enonce.replaceChildren(h('h1', { class: 'consigne', tabindex: -1 }, "L'écoute est finie"), h('p', { class: 'sens' }, `Maintenant, la lecture : ${questions.length - debut} questions en ${E.DUREE_LECTURE / 60} minutes.`));
    zone.replaceChildren();
    aide.textContent = 'Entrée : commencer';
    principal.textContent = 'Commencer la lecture';
    principal.disabled = false;
    enonce.querySelector('.consigne').focus({ preventScroll: true });
  }

  function montrer(annonce = '') {
    sons.arreter();
    if (i === questions.length) { finir(); return; }
    if (i >= debut && !limite) { entracte(); if (annonce) enonce.prepend(h('p', { class: 'avis' }, annonce)); return; }
    const q = questions[i], ecoute = q.epreuve === 'ecoute', premiere = ecoute ? 0 : debut;
    choisi = null;
    ecoutes = 0;
    ecran.dataset.forme = q.forme;
    rang.textContent = `${NOMS[q.epreuve]}, ${i - premiere + 1} sur ${ecoute ? debut : questions.length - debut}`;
    const { fr } = E.lirePhrase(contenu, q.phrase);
    enonce.replaceChildren(...[annonce && h('p', { class: 'avis', role: 'status' }, annonce),
      h('h1', { class: 'consigne', tabindex: -1 }, CONSIGNES[q.epreuve][q.forme]),
      q.forme === 'trou' && h('p', { class: 'sens' }, fr),
      ecoute ? h('div', { class: 'ecoutes' }, bouton) : entiere(contenu, aff, q.phrase, { trou: q.trou }),
      ecoute && reste, q.question && h('p', { class: 'sens' }, q.question)].filter(Boolean));
    const boutons = q.choix.map((id, k) => h('button', { class: 'choix', 'aria-pressed': 'false', 'data-valeur': id, 'data-touche': k + 1, onclick: (e) => {
      choisi = id;
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      principal.disabled = false;
    } }, h('kbd', {}, k + 1), dessiner[q.forme](id)));
    zone.replaceChildren(h('div', { class: `liste ${{ image: 'trois-images', question: 'trois-images deux-colonnes', trou: 'deux-colonnes' }[q.forme] ?? ''}` }, boutons));
    aide.textContent = `1 à ${q.choix.length} : choisir · Entrée : suite${ecoute ? ' · Espace : réécouter' : ''}`;
    principal.textContent = i === questions.length - 1 ? "Terminer l'examen" : 'Question suivante';
    principal.disabled = true;
    for (const z of [enonce, zone, ecran.querySelector('.question')]) z.scrollTop = 0;
    enonce.querySelector('.consigne').focus({ preventScroll: true });
    pretA = performance.now() + 250; // un double clic ne passe pas une question
    if (ecoute) ecouter();
  }

  function avancer() {
    if (performance.now() < pretA) return;
    surGeste();
    if (pause) {
      pause = false;
      limite = Date.now() + E.DUREE_LECTURE * 1000;
      horloge = setInterval(majTemps, 500);
      majTemps();
      montrer();
      return;
    }
    if (choisi == null) return;
    reponses[i++] = choisi;
    montrer();
  }

  document.onkeydown = (e) => {
    if (e.key === 'Escape' && !dialogue.open) { e.preventDefault(); dialogue.showModal(); return; }
    if (dialogue.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) zone.querySelector(`[data-touche="${e.key}"]`)?.click();
    else if (e.key === 'Enter' && !document.activeElement.closest('.fermer, .ecoute')) { e.preventDefault(); if (!principal.disabled) principal.click(); }
    else if (e.key === ' ' && !document.activeElement.closest('.fermer, .choix')) { e.preventDefault(); enonce.querySelector('.ecoute')?.click(); }
  };
  document.title = 'Examen blanc · Siu Siu';
  montrer();
}

/** Le résultat : une note par épreuve, puis chaque erreur avec la phrase, ce qui a été choisi et ce qu'il fallait. */
export function afficherBilan({ contenu, aff, bilan, revus, ticket, ecouter, plan, refaire }) {
  const [a, b] = [bilan.ecoute, bilan.lecture];
  const dit = (q, id) => (id == null ? 'rien' : q.forme === 'image' ? `l'image « ${aff.u(id).fr} »` : q.forme === 'sens' ? `« ${E.lirePhrase(contenu, id).fr} »` : q.forme === 'reponse' ? entiere(contenu, aff, id) : aff.mot(id, { classe: 'en-ligne' }));
  const erreur = ({ q, reponse }) => {
    const p = E.lirePhrase(contenu, q.phrase);
    return h('li', {}, h('div', { class: 'exemple' }, ecouter(q.phrase, 'Écouter la phrase'), h('div', {}, entiere(contenu, aff, q.phrase), h('p', {}, p.fr), q.question && h('p', { class: 'note' }, q.question))),
      h('p', { class: 'choisi' }, h('span', { class: 'a-revoir' }, 'Tu as choisi'), dit(q, reponse)), h('p', { class: 'choisi' }, h('span', { class: 'fallait' }, 'Il fallait'), dit(q, q.bonne)),
      q.forme === 'reponse' && h('p', { class: 'note' }, E.lirePhrase(contenu, q.bonne).fr),
      q.forme === 'trou' && phrase(contenu, p.mot, p.n).regle && h('p', { class: 'note' }, aff.riche(phrase(contenu, p.mot, p.n).regle)));
  };
  return h('div', { class: 'ecran detail arrivee bilan-examen' },
    h('header', { class: 'girouette' }, h('p', { class: 'defile' }, h('span', { class: 'etiquette' }, 'Examen blanc'), h('span', { class: 'destination' }, `${a[0] + b[0]} sur ${a[1] + b[1]}`))),
    ticket,
    h('h1', { class: 'chapeau', tabindex: -1 }, `Écoute : ${a.join(' sur ')}. Lecture : ${b.join(' sur ')}.`),
    h('p', { class: 'note' }, `Ce n'est pas une note officielle : elle montre surtout quelle épreuve travailler.${revus ? ` ${pluriel(revus, 'mot')} ${revus > 1 ? 'reviennent' : 'revient'} demain en révision.` : ''}`),
    bilan.erreurs.length > 0 && h('section', {}, h('h2', {}, bilan.erreurs.length > 1 ? `Tes ${bilan.erreurs.length} erreurs` : 'Ton erreur'), h('ul', { class: 'erreurs' }, bilan.erreurs.map(erreur))),
    h('footer', { class: 'action deux' }, h('button', { class: 'contour', onclick: refaire }, 'Refaire'), h('button', { class: 'principal', onclick: plan }, 'Voir le plan')));
}
