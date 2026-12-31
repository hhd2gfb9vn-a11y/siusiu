// Le micro : il s'ouvre le temps d'un mot, puis se ferme. L'enregistrement reste dans la page, jamais gardé ni envoyé.

const LONGUEUR_MAX = 4000; // ms

export const possible = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

/** Sur l'iPhone, un micro ouvert baisse le son de l'app : on dit au système quand il sert, puis on lui rend la main. */
const usage = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* réglage absent */ } };

export function raison(erreur) {
  if (erreur?.name === 'NotAllowedError' || erreur?.name === 'SecurityError') return "Le micro n'est pas autorisé. Autorise-le pour Siu Siu dans les réglages de ton appareil, puis réessaie.";
  if (erreur?.name === 'NotFoundError') return "Aucun micro trouvé sur cet appareil.";
  return "L'enregistrement n'a pas marché. Réessaie.";
}

/** Ouvre le micro et enregistre. Rend de quoi arrêter, et la promesse du son. */
export async function enregistrer() {
  usage('play-and-record');
  let flux;
  // Sans les filtres pour les appels : ils changent la voix, et font baisser le son du modèle.
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { usage('auto'); throw e; }
  const fermer = () => { flux.getTracks().forEach((t) => t.stop()); usage('auto'); };
  try {
    const appareil = new MediaRecorder(flux);
    const morceaux = [];
    const fini = new Promise((oui, non) => {
      appareil.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
      appareil.onstop = () => { fermer(); oui(new Blob(morceaux, { type: appareil.mimeType })); };
      appareil.onerror = (e) => { fermer(); non(e.error ?? new Error('enregistrement')); };
    });
    const arreter = () => { clearTimeout(limite); if (appareil.state !== 'inactive') appareil.stop(); };
    const limite = setTimeout(arreter, LONGUEUR_MAX);
    appareil.start();
    return { arreter, fini };
  } catch (e) { fermer(); throw e; }
}
