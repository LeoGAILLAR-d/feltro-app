import { CONFIG } from './config.mjs';
import administration from './admin.mjs';
import comptes from './compte.mjs';

const ACTIFS = 5, ACTIVATIONS = 10, VERSION = '2024-06-20', JOUR = 86400, PLAFOND = 80, HSTS = 'max-age=31536000';
const CANAUX = ['tiktok', 'youtube', 'instagram', 'professeurs', 'reddit', 'hn'];
const PAYS = 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK GP MQ GF RE YT MF'.split(' ');
const MOTS = {
  fr: {
    produit: 'Feltro, licence', deux: ' :', conditions: 'conditions/', aide: 'aide/', retrait: 'retractation/', cgv: 'conditions de vente', fichier: 'Conditions de vente Feltro.html',
    titre: 'Merci, votre licence est active.', compte: 'Compte', actif: 'Elle est liée au compte avec lequel vous avez payé. Sur un autre appareil, cliquez sur « Se connecter » dans Feltro, avec la même adresse e-mail : la licence s\'active seule, sur 5 appareils, et vos progrès vous suivent.', ouvrir: 'Ouvrir Feltro', colle: 'Pour l\'application Windows ou un autre appareil : Réglages, Licence, Voir, « J\'ai déjà acheté ou reçu une clé ». Collez la clé, puis cliquez sur Continuer. Gardez-la : elle fonctionne sur 5 appareils. Vous pouvez aussi cliquer sur « Se connecter » dans Feltro, avec cette adresse e-mail : la licence s\'active seule.', activer: 'Activer et ouvrir Feltro',
    recap: 'Votre commande', contenu: ['Vos propres partitions, sans limite, et les 33 morceaux de Feltro', 'Sur 5 appareils, sans limite de durée, mises à jour de la version 1 comprises', 'Licence activée tout de suite sur votre compte'], unique: 'Paiement unique, sans abonnement.', accepte: ['En commandant, vous acceptez les ', '. Vous avez 14 jours pour changer d\'avis, même après avoir utilisé la licence.'], payer: (p) => `Commander et payer ${p}`, retour: 'Revenir au site', carte: 'Le paiement se fait chez Stripe. Votre numéro de carte n\'arrive jamais chez nous.', surCompte: 'La licence sera active sur le compte', deja: 'Ce compte a déjà la licence.', dejaDetail: 'Vous n\'avez rien à payer. Ouvrez Feltro et connectez-vous avec cette adresse.',
    message: (u) => `En payant, vous acceptez les conditions de vente : ${u} Vous avez 14 jours pour vous rétracter.`, source: 'Comment avez-vous connu Feltro ?', sources: ['Un professeur ou un ami', 'Google', 'Une vidéo', 'Un forum ou un site', 'Autre'],
    attente: 'Le paiement est en cours.', attenteDetail: 'Merci de recharger cette page dans une minute. Un e-mail vous préviendra dès que la licence sera active.',
    inconnu: 'Cet achat est introuvable.', inconnuDetail: "Vérifiez l'e-mail de confirmation, ou écrivez-nous.", ferme: "La vente n'est pas encore ouverte.", pays: "La vente n'est pas encore ouverte dans votre pays.", libre: 'La version gratuite est déjà disponible.', panne: 'Le service ne répond pas.', panneDetail: 'Merci de réessayer dans quelques minutes.',
    sujet: 'Votre clé Feltro', sujetAchat: 'Votre licence Feltro est active', total: 'Total payé', le: 'le', retract: "Vous avez 14 jours pour changer d'avis, sans justification. Pour renoncer au contrat :", joint: 'Les conditions de vente sont jointes à cet e-mail.', client: 'Client',
    recu: 'Votre rétractation est enregistrée.', recuDetail: (d, e) => `Reçue le ${d}. Un accusé de réception part à l'adresse ${e}. Le remboursement se fait avec le moyen de paiement utilisé, au plus tard sous 14 jours.`, recuSujet: 'Accusé de réception de votre rétractation Feltro', recuTexte: 'Nous avons bien reçu votre demande de rétractation du contrat « Feltro, licence ».', champs: ['Nom', 'E-mail', 'E-mail ou date d\'achat', 'Reçue le'], rembourse: 'Le remboursement se fait avec le moyen de paiement utilisé, au plus tard sous 14 jours. La licence est ensuite désactivée.', incomplet: 'Il manque une information.', incompletDetail: 'Merci de revenir en arrière et d\'indiquer votre nom, votre e-mail et ce qui permet de retrouver l\'achat.', rate: 'Votre demande n\'est pas partie.', rateDetail: 'Écrivez-nous directement, votre demande comptera à la date de votre message :',
  },
  en: {
    produit: 'Feltro, licence', deux: ':', conditions: 'en/terms/', aide: 'en/help/', retrait: 'en/withdrawal/', cgv: 'terms of sale', fichier: 'Feltro terms of sale.html',
    titre: 'Thank you, your licence is active.', compte: 'Account', actif: 'It is linked to the account you paid with. On another device, click “Sign in” in Feltro with the same email address: the licence activates by itself, on 5 devices, and your progress follows you.', ouvrir: 'Open Feltro', colle: 'For the Windows app or another device: Settings, Licence, View, “I already bought it or have a key”. Paste the key, then click Continue. Keep it: it works on 5 devices. You can also click “Sign in” in Feltro with this email address: the licence activates by itself.', activer: 'Activate and open Feltro',
    recap: 'Your order', contenu: ['As many scores of your own as you like, and all 33 Feltro pieces', 'On 5 devices of yours, with no time limit, version 1 updates included', 'Licence activated on your account straight away'], unique: 'One payment, no subscription.', accepte: ['By ordering, you accept the ', '. You have 14 days to change your mind, even if you have already used the licence.'], payer: (p) => `Order and pay ${p}`, retour: 'Back to the site', carte: 'Payment takes place on Stripe. Your card number never reaches us.', surCompte: 'The licence will be active on the account', deja: 'This account already has the licence.', dejaDetail: 'There is nothing to pay. Open Feltro and sign in with this address.',
    message: (u) => `By paying, you accept the terms of sale: ${u} You have 14 days to withdraw.`, source: 'How did you hear about Feltro?', sources: ['A teacher or a friend', 'Google', 'A video', 'A forum or website', 'Other'],
    attente: 'Your payment is being processed.', attenteDetail: 'Reload this page in a minute. An email will tell you as soon as the licence is active.',
    inconnu: "We cannot find this purchase.", inconnuDetail: 'Check your confirmation email, or write to us.', ferme: 'Sales are not open yet.', pays: 'Sales are not open in your country yet.', libre: 'The free version already works.', panne: 'The service is not responding.', panneDetail: 'Try again in a few minutes.',
    sujet: 'Your Feltro key', sujetAchat: 'Your Feltro licence is active', total: 'Total paid', le: 'on', retract: 'You have 14 days to change your mind, no reason needed. To withdraw from the contract:', joint: 'The terms of sale are attached to this email.', client: 'Customer',
    recu: 'Your withdrawal is recorded.', recuDetail: (d, e) => `Received on ${d}. An acknowledgement is on its way to ${e}. You are refunded by the payment method you used, within 14 days.`, recuSujet: 'Acknowledgement of your Feltro withdrawal', recuTexte: 'We have received your withdrawal from the contract “Feltro, licence”.', champs: ['Name', 'Email', 'Purchase email or date', 'Received on'], rembourse: 'You are refunded by the payment method you used, within 14 days. The licence is then disabled.', incomplet: 'Something is missing.', incompletDetail: 'Go back and fill in your name, your email and something that identifies your purchase.', rate: 'Your request was not sent.', rateDetail: 'Write to us directly, and your request will count from the date of your message:',
  },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PARTAGE = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (code, corps, plus = {}) => new Response(JSON.stringify(corps), { status: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...plus } });
const espacer = (html, l) => (l === 'fr' ? html.replace(/>[^<]+/g, (x) => x.replace(/ (?=[?!:;»€%])/g, '\u00a0').replace(/« /g, '«\u00a0')) : html);
const page = (code, l, titre, corps) => new Response(`<!DOCTYPE html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="darkreader-lock"><meta name="robots" content="noindex"><title>${esc(titre)} · Feltro</title><link rel="icon" href="/app/marque/icone.svg" type="image/svg+xml"><link rel="preload" href="/app/polices/bodoni-moda-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/app/polices/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/site.css"></head><body><header class="haut"><div class="in"><a class="logo" href="/${l === 'en' ? 'en/' : ''}" aria-label="Feltro"><img src="/app/marque/signe.svg" alt="">eltro</a></div></header><main><div class="in texte">${espacer(`<h1>${esc(titre)}</h1>${corps}`, l)}</div></main></body></html>`, {
  status: code, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'" },
});
const courrier = () => (CONFIG.contact ? `<p><a href="mailto:${esc(CONFIG.contact)}">${esc(CONFIG.contact)}</a></p>` : '');
const panne = (l) => page(502, l, MOTS[l].panne, `<p>${MOTS[l].panneDetail}</p>${courrier()}`);

const passages = new Map(), compte = { jour: '', n: 0 };
const reseau = (requete) => {
  const ip = requete.headers.get('cf-connecting-ip') || 'locale';
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [debut, fin] = ip.split('::').map((x) => (x ? x.split(':') : []));
  return (fin ? [...debut, ...Array(Math.max(0, 8 - debut.length - fin.length)).fill('0'), ...fin] : debut).slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':');
};
// Un objet dont les champs sont tous de simples valeurs, sauf celui nommé.
const plat = (d, sauf) => !!d && typeof d === 'object' && !Array.isArray(d) && Object.entries(d).every(([k, v]) => k === sauf || v === null || typeof v !== 'object');
function limiter(quoi, qui, max, duree = 3600000) {
  const t = Date.now(), k = `${quoi} ${qui}`;
  for (const [x, v] of passages) if (v.fin <= t) passages.delete(x);
  const v = passages.get(k) ?? { n: 0, fin: t + duree };
  if (v.n >= max) return null;
  if (passages.size >= 10000) passages.delete(passages.keys().next().value);
  passages.set(k, v);
  return { n: ++v.n, rendre: () => { v.n--; }, oublier: () => passages.delete(k) };
}
// « garde » : e-mails laissés aux achats, aux clés perdues et aux rétractations.
async function reserver(env, combien, garde = 0) {
  const jour = new Date().toISOString().slice(0, 10), nom = `mails:${jour}`;
  const lu = Number((await env.CLES?.get(nom).catch(() => 0)) || 0);
  if (compte.jour !== jour) Object.assign(compte, { jour, n: 0 });
  const n = Math.max(lu, compte.n);
  if (n + Math.max(combien, 1) > PLAFOND - garde) return false;
  compte.n = n + combien;
  if (combien) await env.CLES?.put(nom, String(compte.n), { expirationTtl: 2 * JOUR }).catch((e) => console.error('plafond', e.message));
  return true;
}

const montant = () => {
  const { prevente, normal, enPrevente, finLancement } = CONFIG.prix;
  const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  return enPrevente && (!finLancement || jour <= finLancement) ? prevente : normal;
};
const euros = (n, l, devise = 'eur') => new Intl.NumberFormat(l === 'en' ? 'en-GB' : 'fr-FR', { style: 'currency', currency: devise, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

async function stripe(env, chemin, corps, unique) {
  const rep = await fetch(`https://api.stripe.com/v1/${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': VERSION, ...(corps && { 'Content-Type': 'application/x-www-form-urlencoded' }), ...(unique && { 'Idempotency-Key': unique }) },
    body: corps && new URLSearchParams(corps).toString(),
  });
  if (rep.status === 404) return null;
  if (!rep.ok) throw new Error(`Stripe ${rep.status}`);
  return rep.json();
}
const equipe = (env) => !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && env.RESEND_API_KEY && env.SECRET_LICENCES);
const pret = (env) => !!CONFIG.ouvert && equipe(env) && !!env.DATABASE_URL;
const hmac = (secret, usage) => crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);
const hexa = (tampon) => [...new Uint8Array(tampon)].map((o) => o.toString(16).padStart(2, '0')).join('');
const octets = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));

async function versCle(env, paiement) {
  const corps = paiement.slice(3), sceau = await crypto.subtle.sign('HMAC', await hmac(env.SECRET_LICENCES, 'sign'), new TextEncoder().encode(corps));
  return `FELTRO-${corps}-${hexa(sceau).slice(0, 16)}`;
}
async function lirePaiement(env, saisie) {
  const cle = String(saisie ?? '').replace(/\s/g, ''), m = /^FELTRO-([A-Za-z0-9]{16,60})-([0-9a-f]{16})$/.exec(cle);
  if (!m || (await versCle(env, `pi_${m[1]}`)) !== cle) return null;
  const p = await stripe(env, `payment_intents/pi_${m[1]}?expand[]=latest_charge`);
  if (p?.metadata?.produit !== 'feltro' || p.status !== 'succeeded') return null;
  if (typeof p.latest_charge !== 'object' || !p.latest_charge) throw new Error('paiement sans débit lisible');
  return p;
}
const annule = (p) => !!(p.metadata.coupee || p.latest_charge.refunded || (p.latest_charge.disputed && p.metadata.litige !== 'gagne'));
const activations = (p) => Object.entries(p.metadata).filter(([k, v]) => /^d_[0-9a-f]{12}$/.test(k) && v).map(([k, v]) => [Number(v), k.slice(2)]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(([, id]) => id);

const refus = (requete, env, l) => {
  const m = MOTS[l], libre = `<p>${m.libre}</p><p><a class="bouton" href="/app/">${m.ouvrir}</a></p>`;
  if (!pret(env)) return page(503, l, m.ferme, libre);
  const pays = requete.cf?.country || requete.headers.get('CF-IPCountry');
  return pays && !['XX', 'T1'].includes(pays) && !PAYS.includes(pays) ? page(403, l, m.pays, libre) : null;
};
const retourPrix = (l) => `/${l === 'en' ? 'en/#price' : '#prix'}`;

// Pas de paiement sans compte : le billet, donné par l'appli à un client connecté, dit à quel compte va la licence.
const versAppli = () => new Response(null, { status: 303, headers: { Location: '/app/#acheter', 'Cache-Control': 'no-store' } });
const dejaPaye = (l) => page(409, l, MOTS[l].deja, `<p>${MOTS[l].dejaDetail}</p><p><a class="bouton" href="/app/#achat">${MOTS[l].ouvrir}</a></p>`);

async function commande(requete, env, l, billet) {
  const m = MOTS[l], non = refus(requete, env, l);
  if (non) return non;
  const client = await espace.lireBillet(env, billet);
  if (!client) return versAppli();
  return page(200, l, m.recap, `<h2>${m.produit}</h2><p class="montant">${euros(montant(), l)}</p><p>${m.unique} ${l === 'en' ? CONFIG.tvaEn : esc(CONFIG.vendeur.tva)}.</p><ul>${m.contenu.map((x) => `<li>${x}</li>`).join('')}</ul><p>${m.surCompte} <b>${esc(client.email)}</b>.</p><p>${m.accepte[0]}<a href="/${m.conditions}">${m.cgv}</a>${m.accepte[1]}</p><form method="post" action="/api/acheter?l=${l}"><input type="hidden" name="t" value="${esc(billet)}"><button class="bouton">${m.payer(euros(montant(), l))}</button></form><p><a href="${retourPrix(l)}">${m.retour}</a></p><p><small>${m.carte}</small></p>`);
}

async function acheter(requete, env, l) {
  const m = MOTS[l], non = refus(requete, env, l);
  if (non) return non;
  const billet = new URLSearchParams((await requete.text()).slice(0, 2000)).get('t'), client = await espace.lireBillet(env, billet);
  if (!client) return versAppli();
  const { cles, incomplet } = await admin.clesDe(env, client.email);
  if (cles.some((c) => !c.fin)) return dejaPaye(l);
  if (incomplet) return panne(l);
  const cgv = `${CONFIG.site}/${m.conditions}`, choix = {};
  m.sources.forEach((x, i) => { choix[`custom_fields[0][dropdown][options][${i}][label]`] = x; choix[`custom_fields[0][dropdown][options][${i}][value]`] = ['relation', 'google', 'video', 'forum', 'autre'][i]; });
  const commande = {
    mode: 'payment', locale: l, customer_email: client.email, submit_type: 'pay',
    'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': Math.round(montant() * 100), 'line_items[0][price_data][product_data][name]': m.produit,
    'metadata[produit]': 'feltro', 'metadata[langue]': l, 'metadata[courriel]': client.email,
    'payment_intent_data[metadata][produit]': 'feltro', 'payment_intent_data[metadata][courriel]': client.email, 'payment_intent_data[description]': 'Feltro, licence', 'payment_intent_data[statement_descriptor_suffix]': 'FELTRO',
    'invoice_creation[enabled]': 'true', 'invoice_creation[invoice_data][description]': m.produit, 'invoice_creation[invoice_data][footer]': l === 'en' ? CONFIG.tvaEn : CONFIG.vendeur.tva, 'invoice_creation[invoice_data][metadata][produit]': 'feltro',
    'custom_fields[0][key]': 'source', 'custom_fields[0][type]': 'dropdown', 'custom_fields[0][optional]': 'true', 'custom_fields[0][label][type]': 'custom', 'custom_fields[0][label][custom]': m.source, ...choix,
    'custom_text[submit][message]': m.message(cgv),
    // Compte Stripe partagé avec Lavis Studio : l'acheteur doit voir Feltro.
    'branding_settings[display_name]': 'Feltro', 'branding_settings[button_color]': '#a81c38', 'branding_settings[icon][type]': 'url', 'branding_settings[icon][url]': `${CONFIG.site}/app/marque/icone-512.png`,
    success_url: `${CONFIG.site}/api/merci?l=${l}&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${CONFIG.site}${retourPrix(l)}`,
  };
  // Double clic : même page de paiement. Autre onglet : l'ancienne page est fermée, pour ne jamais payer deux fois.
  const s = await stripe(env, 'checkout/sessions', commande, `achat-${await admin.sha(`${billet}|${JSON.stringify(commande)}`)}`);
  const avant = await espace.noterAchat(env, client.h, s.id);
  if (avant && avant !== s.id) {
    try {
      const x = await fermerCaisse(env, avant), enCours = x?.payment_intent?.status === 'processing';
      if (enCours || (x?.payment_status === 'paid' && (await admin.clesDe(env, client.email)).cles.some((c) => !c.fin))) {
        await fermerCaisse(env, s.id);
        await espace.noterAchat(env, client.h, avant);
        return enCours ? page(200, l, m.attente, `<p>${m.attenteDetail}</p>`) : dejaPaye(l);
      }
    } catch (e) { await espace.noterAchat(env, client.h, avant); throw e; }
  }
  return new Response(null, { status: 303, headers: { Location: s.url, 'Cache-Control': 'no-store' } });
}

// Rend l'ancienne page de paiement si elle ne peut plus être fermée : déjà payée, en cours ou expirée.
async function fermerCaisse(env, id) {
  try { await stripe(env, `checkout/sessions/${id}/expire`, {}); return null; } catch { return stripe(env, `checkout/sessions/${id}?expand[]=payment_intent`); }
}

async function merci(url, env, l) {
  const m = MOTS[l], id = url.searchParams.get('session_id') || '';
  const s = /^cs_[A-Za-z0-9_]{10,200}$/.test(id) && env.STRIPE_SECRET_KEY && env.SECRET_LICENCES ? await stripe(env, `checkout/sessions/${id}`) : null;
  if (s?.metadata?.produit !== 'feltro') return page(404, l, m.inconnu, `<p>${m.inconnuDetail}</p>${courrier()}`);
  if (s.payment_status !== 'paid') return page(200, l, m.attente, `<p>${m.attenteDetail}</p>`);
  return page(200, l, m.titre, `<p><a class="bouton" href="/app/#achat">${m.ouvrir}</a></p><p>${m.actif}</p>`);
}

async function signatureValable(corps, entete, secret) {
  const champs = String(entete ?? '').split(',').map((x) => x.split('=')), t = champs.find(([k]) => k === 't')?.[1];
  if (!t || !(Math.abs(Date.now() / 1000 - t) <= 300)) return false;
  const cle = await hmac(secret, 'verify');
  for (const [k, v] of champs) {
    if (k === 'v1' && /^[0-9a-f]{64}$/.test(v) && (await crypto.subtle.verify('HMAC', cle, octets(v), new TextEncoder().encode(`${t}.${corps}`)))) return true;
  }
  return false;
}

async function poster(env, unique, message) {
  const rep = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': unique },
    body: JSON.stringify({ from: CONFIG.expediteur, reply_to: CONFIG.contact || undefined, ...message }),
  });
  if (rep.ok) return;
  const { name } = await rep.json().catch(() => ({}));
  if (rep.status !== 409 || name === 'concurrent_idempotent_requests') throw new Error(`Resend ${rep.status}`);
}
const enHtml = (lignes, forte = -1) => lignes.map((x, i) => `<p style="font:${i === forte ? '600 18px monospace' : '16px sans-serif'}">${esc(x).replace(/ (?=[?!:;»€%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/https?:\/\/[^\s<]*[^\s<.,]/g, (u) => (CONFIG.site && u.startsWith(`${CONFIG.site}/`) ? `<a href="${u}">${u}</a>` : u)).replaceAll('\n', '<br>')}</p>`).join('');
async function conditionsJointes(env, l) {
  const rep = await env.ASSETS.fetch(new Request(`${CONFIG.site}/${MOTS[l].conditions}`));
  if (!rep.ok) throw new Error(`conditions ${rep.status}`);
  const o = new Uint8Array(await rep.arrayBuffer());
  let s = '';
  for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192));
  return [{ filename: MOTS[l].fichier, content: btoa(s) }];
}

const vendeur = (l) => { const { nom, adresse, siret } = CONFIG.vendeur; return siret ? `${nom} EI, ${adresse}. SIRET ${siret}` : `${nom}, ${l === 'en' ? 'sole trader, registration in progress' : "entreprise individuelle en cours d'immatriculation"}, ${adresse}`; };
const acheteur = (s) => s.metadata.courriel || s.customer_details.email;
async function confirmerAchat(env, s) {
  const l = s.metadata.langue === 'en' ? 'en' : 'fr', m = MOTS[l], d = m.deux, cle = await versCle(env, s.payment_intent), v = CONFIG.vendeur;
  const date = new Date(s.created * 1000).toLocaleDateString(l === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris' });
  await stripe(env, `payment_intents/${s.payment_intent}`, { 'metadata[cle]': cle, 'metadata[courriel]': acheteur(s), 'metadata[nom]': String(s.customer_details.name ?? '').slice(0, 200) });
  const lignes = [m.titre, `${m.compte}${d} ${acheteur(s)}`, `${m.ouvrir}${d} ${CONFIG.site}/app/#achat`, m.actif, `${m.produit}. ${m.total}${d} ${euros(s.amount_total / 100, l, s.currency)}, ${m.le} ${date}. ${l === 'en' ? CONFIG.tvaEn : v.tva}.${s.customer_details.name ? ` ${m.client}${d} ${s.customer_details.name}.` : ''}`, `${m.retract} ${CONFIG.site}/${m.retrait}`, m.joint, `${vendeur(l)}. ${v.telephone}. ${CONFIG.contact}`];
  await poster(env, s.payment_intent, { to: acheteur(s), subject: m.sujetAchat, text: lignes.join('\n\n'), html: enHtml(lignes, 1), attachments: await conditionsJointes(env, l) });
}

const suivable = (env) => !!(env.RESEND_API_KEY && CONFIG.expediteur && CONFIG.retours);
const absent = 'non disponible';
const tenter = (tache) => tache().catch((e) => { console.error('suivi', e.message); return null; });
const plusTard = (ctx, tache) => { const p = tenter(tache); if (!ctx?.waitUntil) return p; ctx.waitUntil(p); };
const jourHeure = (t) => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
const ecrire = (env, unique, sujet, lignes) => poster(env, unique, { to: CONFIG.retours, reply_to: CONFIG.contact || undefined, subject: sujet, text: lignes.join('\n'), html: enHtml(lignes) });

async function reussis(env) {
  const tous = [];
  let suite = '';
  for (let i = 0; i < 20; i++) {
    const r = await stripe(env, `payment_intents/search?${new URLSearchParams({ query: "metadata['produit']:'feltro' AND status:'succeeded'", limit: '100', ...(suite && { page: suite }) })}`);
    tous.push(...r.data);
    if (!r.has_more) return tous;
    suite = r.next_page;
  }
  throw new Error('trop de paiements à compter');
}
async function rembourses(env, depuis) {
  const tous = [];
  let apres = '';
  for (let i = 0; i < 10; i++) {
    const r = await stripe(env, `refunds?${new URLSearchParams({ 'created[gte]': String(depuis), limit: '100', 'expand[]': 'data.payment_intent', ...(apres && { starting_after: apres }) })}`);
    tous.push(...r.data);
    if (!r.has_more) return tous.filter((x) => x.payment_intent?.metadata?.produit === 'feltro' && !['failed', 'canceled'].includes(x.status));
    apres = r.data.at(-1).id;
  }
  throw new Error('trop de remboursements à compter');
}

async function suivi(env, e) {
  const o = e.data?.object, date = jourHeure((e.created || o?.created || Date.now() / 1000) * 1000), somme = (n, devise) => (Number.isFinite(n) ? euros(n / 100, 'fr', devise || 'eur') : absent);
  const pays = (x) => x || absent;
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(e.type)) {
    if (o.metadata?.produit !== 'feltro' || o.payment_status !== 'paid') return;
    const liste = await tenter(() => reussis(env)), montantPaye = somme(o.amount_total, o.currency);
    return ecrire(env, `suivi-vente-${o.payment_intent}`, `Feltro, vente : ${montantPaye}`, [`Montant : ${montantPaye}`, `Pays : ${pays(o.customer_details?.address?.country)}`, `Langue : ${o.metadata.langue === 'en' ? 'anglais' : 'français'}`, `Date : ${date}`, `Ventes depuis le début : ${liste ? new Set([...liste.map((p) => p.id), o.payment_intent]).size : absent}`, `Paiement Stripe : ${o.payment_intent}`]);
  }
  if (['payment_intent.payment_failed', 'checkout.session.async_payment_failed'].includes(e.type)) {
    if (o.metadata?.produit !== 'feltro') return;
    const id = e.type === 'payment_intent.payment_failed' ? o.id : o.payment_intent || o.id;
    return ecrire(env, `suivi-echec-${id}`, 'Feltro, paiement échoué', [`Montant : ${somme(o.amount ?? o.amount_total, o.currency)}`, `Motif : ${o.last_payment_error?.decline_code || o.last_payment_error?.code || absent}`, `Pays : ${pays(o.last_payment_error?.payment_method?.billing_details?.address?.country || o.customer_details?.address?.country)}`, `Date : ${date}`, `Référence Stripe : ${id}`]);
  }
  if (!['charge.refunded', 'charge.dispute.created', 'charge.dispute.closed'].includes(e.type) || !/^pi_[A-Za-z0-9]+$/.test(o.payment_intent || '')) return;
  const p = await stripe(env, `payment_intents/${o.payment_intent}`);
  if (p?.metadata?.produit !== 'feltro') return;
  const fin = [`Date : ${date}`, `Paiement Stripe : ${o.payment_intent}`];
  if (e.type === 'charge.refunded') {
    const rendu = somme(o.amount_refunded, o.currency);
    return ecrire(env, `suivi-${e.id}`, `Feltro, remboursement : ${rendu}`, [`Total remboursé sur ce paiement : ${rendu} (${o.refunded ? 'remboursement complet, clé désactivée' : 'remboursement partiel, clé conservée'})`, ...fin]);
  }
  const ferme = e.type === 'charge.dispute.closed';
  return ecrire(env, `suivi-${e.id}`, `Feltro, litige ${ferme ? 'clos' : 'ouvert'} : ${somme(o.amount, o.currency)}`, [`Montant : ${somme(o.amount, o.currency)}`, `État : ${o.status || absent}`, `Motif : ${o.reason || absent}`, ...(ferme && o.status === 'won' ? ['Pour réactiver la clé : ajouter la métadonnée litige = gagne sur ce paiement dans Stripe.'] : []), ...fin]);
}

async function mesurer(env, du, au, filtres, champs, limite = 1) {
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ZONE_ID) return null;
  const filtre = Object.entries({ datetime_geq: new Date(du).toISOString(), datetime_lt: new Date(au).toISOString(), requestSource: 'eyeball', clientRequestHTTPHost: new URL(CONFIG.site).host, ...filtres }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ');
  const rep = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: `{ viewer { zones(filter: { zoneTag: ${JSON.stringify(env.CF_ZONE_ID)} }) { r: httpRequestsAdaptiveGroups(limit: ${limite}, filter: { ${filtre} }) { ${champs} } } } }` }),
  });
  if (!rep.ok) throw new Error(`Cloudflare ${rep.status}`);
  const d = await rep.json();
  if (d.errors?.length) throw new Error(`Cloudflare ${d.errors[0].message}`);
  return d.data?.viewer?.zones?.[0]?.r ?? null;
}
const mesure = async (...a) => (await mesurer(...a))?.[0] ?? null;
async function venus(env, du, au) {
  const r = await mesurer(env, du, au, { clientRequestPath_in: CANAUX.map((c) => `/de/${c}`), edgeResponseStatus: 302 }, 'count dimensions { clientRequestPath }', 50);
  return r && CANAUX.map((c) => `${c} ${r.filter((x) => x.dimensions?.clientRequestPath === `/de/${c}`).reduce((t, x) => t + x.count, 0)}`).join(', ');
}

// Totaux anonymes de Cloudflare sur 7 jours, sa durée de garde. Rien si le jeton n'est pas posé.
async function visites(env) {
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ZONE_ID) return null;
  const au = Date.now(), du = au - 7 * JOUR * 1000;
  const [pages, appli, canaux] = await Promise.all([
    mesurer(env, du, au, { edgeResponseStatus: 200, edgeResponseContentTypeName: 'html' }, 'count sum { visits } dimensions { date }', 10),
    mesure(env, du, au, { clientRequestPath: '/app/sw.js' }, 'count'), venus(env, du, au),
  ]);
  return { jours: (pages ?? []).map((x) => ({ jour: x.dimensions?.date, visites: x.sum?.visits ?? 0, pages: x.count })), appli: appli?.count ?? 0, canaux };
}

async function memeSecret(a, b) {
  const [x, y] = (await Promise.all([a, b].map((t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))))).map((t) => new Uint8Array(t));
  return x.reduce((ecart, o, i) => ecart | (o ^ y[i]), 0) === 0;
}

async function resume(requete, env) {
  if (!env.RESUME_SECRET || !suivable(env)) return json(503, { erreur: 'non configuré' });
  if (!(await memeSecret(requete.headers.get('authorization') || '', `Bearer ${env.RESUME_SECRET}`))) return json(401, { erreur: 'secret' });
  const au = Date.now(), du = au - 7 * JOUR * 1000, depuis = Math.floor(du / 1000);
  const [paiements, retours, visites, appli, canaux] = await Promise.all([
    tenter(() => reussis(env)), tenter(() => rembourses(env, depuis)),
    tenter(() => mesure(env, du, au, { edgeResponseStatus: 200, edgeResponseContentTypeName: 'html' }, 'count sum { visits }')),
    tenter(() => mesure(env, du, au, { clientRequestPath: '/app/sw.js' }, 'count')),
    tenter(() => venus(env, du, au)),
  ]);
  const semaine = paiements?.filter((p) => p.created >= depuis), total = (liste, champ) => euros(liste.reduce((t, x) => t + x[champ], 0) / 100, 'fr');
  const dates = paiements?.flatMap((p) => Object.entries(p.metadata).filter(([k, v]) => /^d_[0-9a-f]{12}$/.test(k) && v).map(([, v]) => Number(v)));
  const n = (x) => x ?? absent;
  const lignes = [`Du ${jourHeure(du)} au ${jourHeure(au)}`, `Version en ligne : ${n(CONFIG.version)}`,
    `Ventes : ${n(semaine?.length)}`, `Chiffre encaissé, avant frais et remboursements : ${semaine ? total(semaine, 'amount_received') : absent}`,
    `Remboursements : ${retours ? `${retours.length}, soit ${total(retours, 'amount')}` : absent}`, `Appareils activés : ${n(dates?.filter((t) => t >= du).length)}`,
    `Depuis le début : ${paiements ? `ventes : ${paiements.length}, appareils activés : ${dates.length}` : absent}`,
    `Visites du site : ${n(visites?.sum?.visits)}`, `Pages vues : ${n(visites?.count)}`, `Ouvertures de l'appli web en ligne (demandes de /app/sw.js, robots compris) : ${n(appli?.count)}`, `Ouvertures de l'appli Windows : ${absent}`, `Venus de : ${n(canaux)}`];
  await ecrire(env, `suivi-resume-${new Date(au).toISOString().slice(0, 10)}`, `Feltro, résumé de la semaine${semaine ? ` : ${semaine.length} vente${semaine.length > 1 ? 's' : ''}` : ''}`, lignes);
  return json(200, { ok: true });
}

async function notification(requete, env, ctx) {
  const corps = await requete.text();
  if (!env.STRIPE_WEBHOOK_SECRET) return json(503, { erreur: 'non configuré' });
  if (!(await signatureValable(corps, requete.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET))) return json(400, { erreur: 'signature' });
  const e = JSON.parse(corps), s = e.data?.object;
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(e.type) && s?.metadata?.produit === 'feltro' && s.payment_status === 'paid') {
    if (!equipe(env) || !CONFIG.expediteur) return json(503, { erreur: 'envoi de la clé non configuré' });
    await confirmerAchat(env, s);
    await admin.indexer(env, acheteur(s), s.payment_intent).catch((x) => console.error('index', x.message));
  }
  if (suivable(env)) await plusTard(ctx, () => suivi(env, e));
  return json(200, { recu: true });
}

async function retractation(requete, env, l) {
  const m = MOTS[l], d = m.deux, taille = Number(requete.headers.get('content-length') || 0);
  const f = taille > 10000 ? new URLSearchParams() : new URLSearchParams(await requete.text());
  const lire = (k, n) => String(f.get(k) ?? '').replace(/[\x00-\x1f<>]+/g, ' ').trim().slice(0, n);
  const neutre = (x) => x.replace(/[:\\]|\/{2,}|[.\u3002\uff0e\uff61](?=[^\s\d])/g, ' ').replace(/ {2,}/g, ' ').trim();
  const nom = neutre(lire('nom', 80)), email = lire('email', 200), brut = lire('achat', 120), achat = brut.toLowerCase() === email.toLowerCase() ? email : neutre(brut);
  if (f.get('site')) return page(200, l, m.recu, '');
  if (!nom || !achat || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return page(400, l, m.incomplet, `<p>${m.incompletDetail}</p>`);
  const rate = (code) => page(code, l, m.rate, `<p>${m.rateDetail}</p>${courrier()}`);
  if (!limiter('retractation', reseau(requete), 3) || !(await reserver(env, 2))) return rate(429);
  const date = new Date().toLocaleString(l === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
  // Aucun lien possible dans ces e-mails ; une adresse d'achat reste entière pour le vendeur, qui doit retrouver la commande.
  const ecrire = (...champs) => [m.recuTexte, champs.map((x, i) => `${m.champs[i]}${d} ${x}`).join('\n'), m.rembourse, `${vendeur(l)}. ${CONFIG.contact}`];
  const lignes = ecrire(nom, email, achat, date), exactes = ecrire(nom, email, /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(brut) ? brut : achat, date);
  try {
    const heure = new Date().toISOString().slice(0, 13), unique = async (x) => `retrait-${hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${x}|${heure}`))).slice(0, 40)}`;
    await poster(env, `${await unique(`${nom}|${email}|${achat}`)}-v`, { to: CONFIG.contact, reply_to: email, subject: `Rétractation Feltro : ${nom}`, text: exactes.join('\n\n'), html: enHtml(exactes) });
    await poster(env, await unique(email.toLowerCase().replace(/\+[^@]*@/, '@')), { to: email, subject: m.recuSujet, text: lignes.join('\n\n'), html: enHtml(lignes) });
  } catch (e) {
    console.error('retractation', e.message);
    return rate(502);
  }
  return page(200, l, m.recu, `<p>${m.recuDetail(date, esc(email))}</p>`);
}

const enCours = new Map(), PAR_HEURE = 5, GENRES = { probleme: 'problème', idee: 'idée', autre: 'autre' };
const court = (v, n) => (typeof v === 'string' ? v : '').replace(/[\x00-\x1f\x7f]+/g, ' ').trim().slice(0, n);
async function retour(requete, env) {
  const repondre = (code, corps) => json(code, corps, PARTAGE), illisible = () => repondre(400, { erreur: 'illisible' });
  if (Number(requete.headers.get('content-length') || 0) > 20480) return illisible();
  const brut = await requete.text();
  if (new TextEncoder().encode(brut).length > 20480) return illisible();
  let d;
  try { d = JSON.parse(brut); } catch { return illisible(); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return illisible();
  if (d.piege) return repondre(200, { ok: true });
  const texte = (typeof d.texte === 'string' ? d.texte : '').replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b-\x1f\x7f]+/g, '').trim();
  if (texte.length < 5 || texte.length > 4000) return repondre(400, { erreur: 'texte' });
  const email = typeof d.email === 'string' ? d.email.trim() : d.email ?? '';
  if (email !== '' && !(typeof email === 'string' && email.length <= 200 && /^[^\s@,;<>"\x00-\x1f]+@[^\s@,;<>"\x00-\x1f]+\.[^\s@,;<>"\x00-\x1f]+$/.test(email))) return repondre(400, { erreur: 'email' });
  if (!env.RESEND_API_KEY || !CONFIG.expediteur || !CONFIG.retours) return repondre(503, { erreur: 'service' });
  const genre = Object.hasOwn(GENRES, d.genre) ? GENRES[d.genre] : GENRES.autre;
  const lignes = [`Genre : ${genre}`, texte, `Version : ${court(d.version, 60) || 'non indiquée'}\nLangue : ${court(d.langue, 10) || 'non indiquée'}\nContexte : ${court(d.contexte, 600) || 'non indiqué'}\nE-mail : ${email || 'non donné'}`];
  const message = { to: CONFIG.retours, reply_to: email || CONFIG.contact || undefined, subject: `Feltro, ${genre} : ${Array.from(texte.replace(/\s+/g, ' ')).slice(0, 60).join('')}`, text: lignes.join('\n\n'), html: enHtml(lignes) };
  const empreinte = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${JSON.stringify(message)}|${new Date().toISOString().slice(0, 13)}`));
  const unique = `retour-${hexa(empreinte).slice(0, 40)}`;
  let envoi = enCours.get(unique);
  if (!envoi) {
    const passage = limiter('retour', reseau(requete), PAR_HEURE);
    if (!passage) return repondre(429, { erreur: 'trop' });
    envoi = (async () => {
      if (!(await reserver(env, 1))) return false;
      await poster(env, unique, message);
      await admin.compterRetour(env, Object.hasOwn(GENRES, d.genre) ? d.genre : 'autre').catch((e) => console.error('compte retours', e.message));
      return true;
    })().catch((e) => { passage.rendre(); throw e; }).finally(() => enCours.delete(unique));
    enCours.set(unique, envoi);
  }
  return (await envoi) ? repondre(200, { ok: true }) : repondre(503, { erreur: 'plein', contact: CONFIG.contact });
}

async function achetee(env, cle) {
  const p = await lirePaiement(env, cle);
  if (!p) return null;
  const chemin = `payment_intents/${p.id}`;
  return {
    annulee: annule(p), liste: activations(p), fin: 0,
    ajouter: async (id) => activations(await stripe(env, chemin, { [`metadata[d_${id}]`]: Date.now() })),
    retirer: (id) => stripe(env, chemin, { [`metadata[d_${id}]`]: '' }),
  };
}

// Type d'appareil et navigateur seulement : ni version, ni modèle, ni adresse IP.
const SYSTEMES = [[/iPad/, 'iPad'], [/iPhone/, 'iPhone'], [/Android/, 'Android'], [/CrOS/, 'Chromebook'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux/, 'Linux']];
const NAVIGATEURS = [[/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
function decrire(requete) {
  const ua = requete.headers.get('user-agent') || '', nommer = (l) => l.find(([r]) => r.test(ua))?.[1], origine = requete.headers.get('origin') || '';
  return [nommer(SYSTEMES), nommer(NAVIGATEURS), origine.startsWith('http://localhost:') && origine !== new URL(requete.url).origin && 'appli Feltro'].filter(Boolean).join(', ');
}

async function licence(action, requete, env) {
  if (!env.SECRET_LICENCES) return json(503, { erreur: 'non configuré' }, PARTAGE);
  const demande = JSON.parse((await requete.text()).slice(0, 2000));
  if (!plat(demande)) return json(400, { erreur: 'demande illisible' }, PARTAGE);
  const [code, corps] = await brancher(env, demande.cle, demande.activation, action, decrire(requete));
  return json(code, corps, PARTAGE);
}
// « parCompte » : adresse d'achat prouvée par un code. Les plus vieux appareils laissent la place, au lieu de bloquer un client.
async function brancher(env, cle, activation, action, quoi, parCompte = false) {
  const saisie = String(cle ?? '').replace(/\s/g, ''), offerte = !!admin.ident(saisie);
  if (offerte ? !env.CLES : !env.STRIPE_SECRET_KEY) return [503, { erreur: 'non configuré' }];
  const fiche = await (offerte ? admin.offerte(env, saisie) : achetee(env, saisie));
  if (!fiche) return [404, { valide: false, raison: 'inconnue' }];
  if (fiche.annulee) return [403, { valide: false, raison: 'annulee' }];
  const { liste, fin } = fiche;
  const actif = liste.slice(-ACTIFS).includes(activation);
  if (action === 'verifier') return [200, { valide: actif, fin }];
  if (actif) return [200, { valide: true, activation, fin }];
  // Sans nouvelle connexion, un appareil ne prend jamais la place d'un autre.
  if (action === 'reprendre' && liste.length >= ACTIFS) return [403, { valide: false, raison: 'appareils' }];
  if (liste.length >= ACTIVATIONS) {
    if (!parCompte) return [403, { valide: false, raison: 'appareils' }];
    for (const vieux of liste.slice(0, liste.length - ACTIVATIONS + 1)) { await fiche.retirer(vieux); await admin.remplacer(env, saisie, vieux); }
  }
  const id = hexa(crypto.getRandomValues(new Uint8Array(6)));
  const apres = await fiche.ajouter(id);
  if (apres.length > ACTIVATIONS) {
    await fiche.retirer(id);
    return [403, { valide: false, raison: 'appareils' }];
  }
  await admin.noter(env, saisie, id, quoi);
  return [200, { valide: true, activation: id, fin }];
}

const admin = administration({ CONFIG, MOTS, esc, page, courrier, stripe, lirePaiement, versCle, annule, activations, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, plat, visites, listerComptes: (env) => espace.lister(env) });
const espace = comptes({ CONFIG, json, PARTAGE, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, brancher, decrire, admin, plat });

const aiguiller = async (requete, env, ctx) => {
    const url = new URL(requete.url), l = url.searchParams.get('l') === 'en' ? 'en' : 'fr', route = `${requete.method} ${url.pathname}`, partage = url.pathname.startsWith('/api/licence/') || url.pathname.startsWith('/api/compte/') || url.pathname === '/api/retour';
    if (url.hostname.endsWith('.pages.dev') && CONFIG.site && new URL(CONFIG.site).hostname !== url.hostname && /^\/(admin|cle|en\/key|api)(\/|$)/.test(url.pathname)) return json(404, { erreur: 'introuvable' });
    if (/^\/admin(\/|$)/.test(url.pathname)) return admin.admin(requete, env, url);
    if (/^\/de\/[a-z0-9-]{1,24}$/.test(url.pathname) && ['GET', 'HEAD'].includes(requete.method)) return new Response(null, { status: 302, headers: { Location: l === 'en' ? '/en/' : '/', 'Cache-Control': 'no-store' } });
    const cle = /^\/(en\/)?(cle|key)\/?$/.exec(url.pathname);
    if (cle && cle[2] === (cle[1] ? 'key' : 'cle') && ['GET', 'POST'].includes(requete.method)) {
      if (!url.pathname.endsWith('/')) return new Response(null, { status: 308, headers: { Location: `${url.pathname}/` } });
      const langue = cle[1] ? 'en' : 'fr';
      return admin.retrouver(requete, env, ctx, langue).catch((e) => { console.error('retrouver', e.message); return panne(langue); });
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(requete);
    try {
      if (requete.method === 'OPTIONS' && partage) return new Response(null, { status: 204, headers: PARTAGE });
      if (route === 'GET /api/acheter') return await commande(requete, env, l, url.searchParams.get('t'));
      if (route === 'POST /api/acheter') return await acheter(requete, env, l);
      if (route === 'GET /api/merci') return await merci(url, env, l);
      if (route === 'POST /api/stripe') return await notification(requete, env, ctx);
      if (route === 'POST /api/resume') return await resume(requete, env);
      if (route === 'POST /api/retractation') return await retractation(requete, env, l);
      if (route === 'POST /api/retour') return await retour(requete, env);
      if (route === 'POST /api/licence/activer') return await licence('activer', requete, env);
      if (route === 'POST /api/licence/verifier') return await licence('verifier', requete, env);
      if (route.startsWith('POST /api/compte/')) return await espace.api(url.pathname.slice(12), requete, env);
      return json(404, { erreur: 'introuvable' });
    } catch (e) {
      console.error(route, e.message);
      if (e instanceof SyntaxError) return json(400, { erreur: 'demande illisible' }, partage ? PARTAGE : {});
      return partage || ['/api/stripe', '/api/resume'].includes(url.pathname) ? json(502, { erreur: 'service' }, partage ? PARTAGE : {}) : panne(l);
    }
};

export default {
  async fetch(requete, env, ctx) {
    const rep = await aiguiller(requete, env, ctx), sortie = new Response(rep.body, rep);
    sortie.headers.set('Strict-Transport-Security', HSTS);
    sortie.headers.set('X-Content-Type-Options', 'nosniff');
    return sortie;
  },
};
