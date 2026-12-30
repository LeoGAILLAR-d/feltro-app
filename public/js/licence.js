import { BOUTIQUE } from './boutique.js';

export const ESSAI = 1;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const API = `${document.querySelector('meta[name=version]')?.dataset.mode === 'web' ? '' : BOUTIQUE.site}/api/licence/`;
const JOUR = 86400000;

const octets = (texte) => {
  const sortie = [];
  let reste = 0, bits = 0;
  for (const c of texte) {
    const v = ALPHABET.indexOf(c);
    if (v < 0) return null;
    reste = (reste << 5) | v;
    bits += 5;
    if (bits >= 8) { bits -= 8; sortie.push((reste >> bits) & 255); reste &= (1 << bits) - 1; }
  }
  return new Uint8Array(sortie);
};

async function lireSignee(cle) {
  const o = octets(cle.replace(/^FELTRO/i, '').replace(/[\s-]/g, '').toUpperCase());
  if (!o || o.length !== 73 || !BOUTIQUE.clePublique) return null;
  const publique = await crypto.subtle.importKey('jwk', BOUTIQUE.clePublique, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publique, o.slice(9), o.slice(0, 9)))) return null;
  const jour = (o[7] << 8) | o[8];
  return { genre: 'signee', cle, fin: jour ? jour * JOUR : 0 };
}

async function appeler(action, corps) {
  const rep = await fetch(API + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal: AbortSignal.timeout?.(20000) });
  return { code: rep.status, data: await rep.json().catch(() => ({})) };
}

export async function activer(saisie, activation) {
  const cle = saisie.trim();
  if (!cle) throw new Error('Colle ta clé dans le champ.');
  const signee = await lireSignee(cle);
  if (signee) {
    if (signee.fin && signee.fin < Date.now()) throw new Error("Cette clé d'essai est terminée.");
    return signee;
  }
  if (!BOUTIQUE.site || cle.length > 120) throw new Error("Cette clé n'est pas valable. Vérifie que tu l'as copiée en entier.");
  let rep;
  try { rep = await appeler('activer', { cle, activation }); } catch { throw new Error('Pas de connexion. Internet sert une seule fois, pour activer la licence.'); }
  if (rep.data.valide) return { genre: 'achat', cle, activation: rep.data.activation, fin: rep.data.fin || 0, vue: Date.now() };
  if (rep.data.raison === 'annulee' || rep.data.raison === 'appareils') throw new Error("Cette licence est annulée ou déjà utilisée sur le nombre maximal d'appareils.");
  if (rep.data.raison === 'inconnue') throw new Error("Cette clé n'est pas valable. Vérifie que tu l'as copiée en entier.");
  throw new Error('Le service de licence ne répond pas. Réessaie dans quelques minutes.');
}

export async function reverifier(licence) {
  if (!licence) return null;
  if (licence.genre === 'signee') {
    const s = await lireSignee(licence.cle);
    return s && (!s.fin || s.fin > Date.now()) ? licence : null;
  }
  if (licence.fin && licence.fin <= Date.now()) return null;
  const delai = licence.parCompte ? 1 : licence.cle.startsWith('FELTRO-OFFERT_') ? 7 : 30;
  if (Date.now() - licence.vue < delai * JOUR || !navigator.onLine) return licence;
  try {
    const { data } = await appeler('verifier', { cle: licence.cle, activation: licence.activation });
    if (data.valide) return { ...licence, fin: data.fin || 0, vue: Date.now() };
    return data.valide === false ? null : licence;
  } catch { return licence; }
}

export async function empreinte(tampon) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', tampon));
  return [...h.slice(0, 12)].map((o) => o.toString(16).padStart(2, '0')).join('');
}
