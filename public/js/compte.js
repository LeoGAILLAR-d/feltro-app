import { BOUTIQUE } from './boutique.js';
import { completion } from './jugement.js';
import { reunir } from './score.js';

const API = `${document.querySelector('meta[name=version]')?.dataset.mode === 'web' ? '' : BOUTIQUE.site}/api/compte/`;
const ERREURS = {
  email: "Cette adresse e-mail n'est pas valable.", code: 'Le code comporte 6 chiffres.', faux: "Code incorrect.", expire: 'Code expiré. Demandes-en un nouveau.',
  deja: 'Ce compte a déjà la licence.', plein: 'Trop de demandes de code pour le moment. Réessaie demain.', appareils: "Nombre maximal d'appareils atteint pour cette licence.", annulee: 'Cette licence est annulée.', trop: 'Trop d’essais. Réessaie dans une heure.',
  preuve: 'Connexion non aboutie. Réessaie, ou demande un code par e-mail.', sansadresse: "Ce compte ne donne pas d'adresse e-mail. Demande un code par e-mail.",
  service: 'Le service ne répond pas. Réessaie dans quelques minutes.',
};

async function appeler(action, corps) {
  let rep;
  try { rep = await fetch(API + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal: AbortSignal.timeout?.(20000) }); } catch { throw new Error('Pas de connexion à Internet.'); }
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) throw Object.assign(new Error(ERREURS[data.erreur] ?? ERREURS.service), { code: data.erreur });
  return data;
}

export const demanderCode = (email, langue) => appeler('code', { email: email.trim(), langue });
const licenceDe = (r) => r.licence && { genre: 'achat', parCompte: true, cle: r.licence.cle, activation: r.licence.activation, fin: r.licence.fin || 0, vue: Date.now() };
export const adresseAchat = async (compte, langue) => (await appeler('acheter', { jeton: compte.jeton, langue })).url;
export const licenceDuCompte = async (compte, appareil) => licenceDe(await appeler('licence', { jeton: compte.jeton, activation: appareil }));
const ouvert = (r, email) => ({ nouveau: r.nouveau, souci: r.souci && (ERREURS[r.souci] ?? ERREURS.service), compte: { email, jeton: r.jeton, synchro: 0 }, licence: licenceDe(r) });
export const entrer = async (email, code, appareil, preuve) => ouvert(await appeler('entrer', { email: email.trim(), code, activation: appareil, ...preuve }), email.trim());

const PORTES = { google: 'https://accounts.google.com/o/oauth2/v2/auth', microsoft: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize' };
const hexa = (o) => [...new Uint8Array(o)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hasard = () => hexa(crypto.getRandomValues(new Uint8Array(32)));
export async function partirChez(par, payer) {
  const cle = hasard(), etat = hasard();
  // localStorage : une appli installée peut revenir dans une autre fenêtre.
  localStorage.setItem('feltro-connexion', JSON.stringify({ cle, etat, payer, quand: Date.now() }));
  const nonce = hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cle)));
  location.assign(`${PORTES[par]}?${new URLSearchParams({ client_id: BOUTIQUE.connexions[par], redirect_uri: `${BOUTIQUE.site}/app/`, response_type: 'id_token', response_mode: 'fragment', scope: 'openid email', nonce, state: etat, prompt: 'select_account' })}`);
}
// Retour de Google ou Microsoft : null si l'adresse n'en est pas un, sans preuve si la personne a annulé.
export function retourExterne(ancre) {
  const p = new URLSearchParams(ancre.slice(1));
  if (!p.has('state') || !(p.has('id_token') || p.has('error'))) return null;
  let d = null;
  try { d = JSON.parse(localStorage.getItem('feltro-connexion')); localStorage.removeItem('feltro-connexion'); } catch {}
  const bon = d?.etat === p.get('state') && Date.now() - d.quand < 20 * 60000;
  if (bon && p.get('error') === 'access_denied') return { payer: d.payer };
  if (!bon || !p.has('id_token')) return { souci: ERREURS.preuve };
  return { payer: d.payer, preuve: { preuve: p.get('id_token'), cle: d.cle } };
}
export async function entrerAvec(preuve, appareil) {
  const r = await appeler('externe', { ...preuve, activation: appareil });
  return r.confirmer ? r : ouvert(r, r.email);
}
export const supprimerCompte = (compte) => appeler('supprimer', { jeton: compte.jeton });

const rang = (f) => [completion(f), f?.etoiles?.gagnees || 0, Object.keys(f?.records || {}).length];
const devant = (a, b) => { const x = rang(a), y = rang(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
// La fiche la plus avancée, avec le meilleur des deux : records, mesures dorées et récital.
function unir(a, b) {
  const [f, g] = devant(b, a) ? [{ ...b }, a] : [{ ...a }, b], records = {};
  for (const k of new Set([...Object.keys(f.records ?? {}), ...Object.keys(g.records ?? {})])) {
    const deux = { x: f.records?.[k], y: g.records?.[k] };
    reunir(deux, ['x', 'y']);
    records[k] = deux.x ?? deux.y;
  }
  if (Object.keys(records).length) f.records = records;
  if (f.dore && f.dore.length === g.dore?.length) f.dore = f.dore.map((v, i) => Math.max(v, g.dore[i]));
  if (f.recital && g.recital) f.recital = { note: Math.max(f.recital.note, g.recital.note), reussi: f.recital.reussi || g.recital.reussi, date: [f.recital.date, g.recital.date].filter(Boolean).sort()[0], essais: Math.max(f.recital.essais || 0, g.recital.essais || 0) };
  else if (g.recital) f.recital = g.recital;
  return f;
}
export function fusionner(local = {}, distant = {}) {
  const morceaux = { ...(local.morceaux || {}) };
  for (const [k, f] of Object.entries(distant.morceaux || {})) morceaux[k] = morceaux[k] ? unir(morceaux[k], f) : f;
  const journal = { ...(local.journal || {}) };
  for (const [j, d] of Object.entries(distant.journal || {})) {
    const a = journal[j];
    if (!a) { journal[j] = d; continue; }
    const m = { ...(a.m || {}) };
    for (const [k, s] of Object.entries(d.m || {})) m[k] = Math.max(m[k] || 0, s);
    journal[j] = { ...a, s: Math.max(a.s || 0, d.s || 0, Object.values(m).reduce((x, y) => x + y, 0)), m };
    if (d.f && !a.f) journal[j].f = d.f;
    // ok et n viennent d'un seul côté : la synchro est répétée, les additionner compterait double.
    if ((d.n || 0) > (a.n || 0)) Object.assign(journal[j], { ok: d.ok || 0, n: d.n });
  }
  return { morceaux, journal };
}

// Un autre compte sur le même appareil : les progrès du précédent sont mis de côté, et ajoutés aussi au nouveau si le joueur le demande.
export const dUnAutre = ({ proprietaire, morceaux }, email) => !!proprietaire && proprietaire !== email.toLowerCase() && Object.values(morceaux ?? {}).some((f) => rang(f).some(Boolean) || f.recital);
export function changerProprietaire(progression, email, ajouter = false) {
  const moi = email.toLowerCase(), avant = progression.proprietaire;
  progression.proprietaire = moi;
  if (!avant || avant === moi) return false;
  const { morceaux, journal } = progression, { [moi]: siens = {}, ...autres } = progression.autres ?? {};
  progression.autres = { ...autres, [avant]: { morceaux, journal } };
  progression.morceaux = { ...siens.morceaux };
  progression.journal = { ...siens.journal };
  // Les partitions ajoutées restent sur l'appareil : elles gardent leur titre et leur couverture.
  for (const [k, { titre, dessin }] of Object.entries(morceaux)) if (!k.startsWith('morceaux/')) progression.morceaux[k] ??= { titre, dessin };
  if (ajouter) Object.assign(progression, fusionner(progression, structuredClone({ morceaux, journal })));
  delete progression.dernier;
  return true;
}
// Sans compte, la licence saisie à la main revient.
export function fermerSession(progression) {
  progression.proprietaire = progression.compte.email.toLowerCase();
  delete progression.compte;
  if (progression.licence?.parCompte) progression.licence = progression.licence.avant ?? null;
}

export async function synchroniser(progression) {
  const c = progression.compte;
  if (!c?.jeton) return false;
  try {
    for (let essai = 1; ; essai++) {
      const distant = await appeler('progres', { jeton: c.jeton });
      // Compte fermé ou changé pendant l'attente : ne rien mélanger.
      if (progression.compte !== c) return false;
      if (distant.jeton) c.jeton = distant.jeton;
      const fusion = fusionner(progression, distant.progres || {});
      Object.assign(progression, fusion);
      // Heure de la fusion, pas de la réponse : un résultat obtenu pendant l'envoi reste à envoyer.
      const fusionne = Date.now();
      try { await appeler('progres', { jeton: c.jeton, progres: fusion, base: distant.maj }); } catch (e) {
        if (e.code === 'conflit' && essai < 4) continue;
        throw e;
      }
      c.synchro = fusionne;
      return true;
    }
  } catch (e) {
    if (e.code === 'session' && progression.compte === c) fermerSession(progression);
    return false;
  }
}
