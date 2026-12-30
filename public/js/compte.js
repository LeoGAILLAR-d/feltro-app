import { BOUTIQUE } from './boutique.js';
import { completion } from './jugement.js';
import { reunir } from './score.js';

const API = `${document.querySelector('meta[name=version]')?.dataset.mode === 'web' ? '' : BOUTIQUE.site}/api/compte/`;
const ERREURS = {
  email: "Cette adresse e-mail n'est pas valable.", code: 'Le code comporte 6 chiffres.', faux: "Code incorrect.", expire: 'Code expiré. Demandes-en un nouveau.',
  deja: 'Ce compte a déjà la licence.', plein: 'Trop de demandes de code pour le moment. Réessaie demain.', appareils: "Nombre maximal d'appareils atteint pour cette licence.", annulee: 'Cette licence est annulée.', trop: 'Trop d’essais. Réessaie dans une heure.',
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
export async function entrer(email, code, appareil) {
  const r = await appeler('entrer', { email: email.trim(), code, activation: appareil });
  return { nouveau: r.nouveau, souci: r.souci && (ERREURS[r.souci] ?? ERREURS.service), compte: { email: email.trim(), jeton: r.jeton, synchro: 0 }, licence: licenceDe(r) };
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

// Un autre compte sur le même appareil : les progrès du précédent sont mis de côté, jamais mélangés.
export function changerProprietaire(progression, email) {
  const moi = email.toLowerCase(), avant = progression.proprietaire;
  progression.proprietaire = moi;
  if (!avant || avant === moi) return false;
  const { morceaux, journal } = progression, { [moi]: siens = {}, ...autres } = progression.autres ?? {};
  progression.autres = { ...autres, [avant]: { morceaux, journal } };
  progression.morceaux = { ...siens.morceaux };
  progression.journal = { ...siens.journal };
  // Les partitions ajoutées restent sur l'appareil : elles gardent leur titre et leur couverture.
  for (const [k, { titre, dessin }] of Object.entries(morceaux)) if (!k.startsWith('morceaux/')) progression.morceaux[k] ??= { titre, dessin };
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
      try { await appeler('progres', { jeton: c.jeton, progres: fusion, base: distant.maj }); } catch (e) {
        if (e.code === 'conflit' && essai < 4) continue;
        throw e;
      }
      c.synchro = Date.now();
      return true;
    }
  } catch (e) {
    if (e.code === 'session' && progression.compte === c) fermerSession(progression);
    return false;
  }
}
