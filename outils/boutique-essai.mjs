import { FICHIER, recevoir } from './avis.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHmac, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { baseEssai, URL_BASE } from './essais/base.mjs';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = Number(process.argv[2] || 5420), SITE = `http://localhost:${PORT}`;
const D = path.join(R, `dist-essai-${PORT}`), S = path.join(D, 'site'), fiche = path.join(R, `vendeur-essai-${PORT}.json`);
const v = JSON.parse(fs.readFileSync(path.join(R, 'vendeur.json'), 'utf8')), VRAI = process.argv.includes('--vrai-mail');
const demander = (question) => new Promise((ok) => {
  const e = process.stdin;
  let s = '';
  process.stdout.write(question);
  e.setRawMode?.(true);
  e.setEncoding('utf8');
  e.resume();
  const lire = (x) => {
    for (const c of x) {
      if (c === '\u0003') process.exit(1);
      if (c === '\r' || c === '\n') { e.off('data', lire); e.setRawMode?.(false); e.pause(); process.stdout.write('\n'); return ok(s.trim()); }
      if (c === '\b' || c === '\u007f') s = s.slice(0, -1); else s += c;
    }
  };
  e.on('data', lire);
});
const cleMail = VRAI ? process.env.RESEND_API_KEY || await demander('Clé Resend (elle ne s\'affiche pas et n\'est pas enregistrée) : ') : '';
if (VRAI && !/^re_/.test(cleMail)) { console.error('Il faut une clé Resend, qui commence par re_.'); process.exit(1); }
if (VRAI && !v.retours) { console.error('Remplis « retours » dans vendeur.json : tous les mails d\'essai y arrivent.'); process.exit(1); }
const batir = () => {
fs.writeFileSync(fiche, JSON.stringify({ ...v, site: SITE, contact: 'essai@feltro.test', vendeur: { ...v.vendeur, nom: 'Vendeur Essai', adresse: '1 rue de l’Essai, 34000 Montpellier', siret: '000 000 000 00000', telephone: '00 00 00 00 00' }, mediateur: { nom: 'Médiateur Essai', adresse: '2 rue de l’Essai, 75000 Paris', site: 'https://mediateur.test' }, prix: { ...v.prix, finLancement: v.prix.finLancement || '2027-03-31' }, stripe: { actif: true, expediteur: 'Feltro <cle@feltro.test>' } }));
try { execFileSync(process.execPath, ['construire.js'], { cwd: R, stdio: 'inherit', env: { ...process.env, FELTRO_VENDEUR: fiche, FELTRO_DIST: D, FELTRO_AVIS: FICHIER, FELTRO_COMPTES: '1', FELTRO_SANS_EXE: '1' } }); } finally { fs.rmSync(fiche, { force: true }); }
};
batir();
// Un avis validé par outils/avis.mjs reconstruit l'accueil.
fs.watchFile(FICHIER, { interval: 500 }, batir);

// Clés offertes et leurs appareils : gardés d'une relance à l'autre si FELTRO_CLES donne un fichier.
function kv() {
  const F = process.env.FELTRO_CLES, m = new Map(F && fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : []);
  const garder = (k) => { if (!F || !/^[aek]:/.test(k)) return; fs.writeFileSync(`${F}.tmp`, JSON.stringify([...m].filter(([c]) => /^[aek]:/.test(c))), { mode: 0o600 }); fs.renameSync(`${F}.tmp`, F); };
  const vivant = (k) => { const x = m.get(k); if (x?.fin && x.fin <= Date.now()) m.delete(k); return m.get(k); };
  return {
    get: async (k, type) => { const x = vivant(k); return x ? (type === 'json' ? JSON.parse(x.v) : x.v) : null; },
    put: async (k, v, o = {}) => { m.set(k, { v: String(v), metadata: structuredClone(o.metadata), fin: o.expirationTtl ? Date.now() + o.expirationTtl * 1000 : 0 }); garder(k); },
    delete: async (k) => { m.delete(k); garder(k); },
    list: async ({ prefix = '' } = {}) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix) && vivant(k)).sort().map((name) => ({ name, metadata: m.get(name).metadata })), list_complete: true }),
  };
}

const env = { STRIPE_SECRET_KEY: 'sk_test_essai', STRIPE_WEBHOOK_SECRET: 'whsec_essai', RESEND_API_KEY: cleMail || 're_essai', SECRET_LICENCES: 'secret-essai', DATABASE_URL: URL_BASE, RESUME_SECRET: 'resume-essai', ADMIN_SECRET: process.env.ADMIN_SECRET || `essai-${randomBytes(6).toString('hex')}`, CLES: kv(), ASSETS: { fetch: async (r) => fichier(new URL(r.url).pathname) } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.exe': 'application/octet-stream' };
const regles = [];
for (const l of fs.readFileSync(path.join(S, '_headers'), 'utf8').split('\n')) { if (/^https:/.test(l)) regles.push([/^$/, {}]); else if (/^\//.test(l)) regles.push([new RegExp(`^${l.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`), {}]); else if (l.trim()) { const i = l.indexOf(':'); regles.at(-1)[1][l.slice(0, i).trim()] = l.slice(i + 1).trim(); } }
// En essai, pas d'appli gardée hors ligne : elle montrerait la version d'avant. Celui-ci efface l'ancienne copie, recharge la page et s'en va.
const SANS_CACHE = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const vieux = (await caches.keys()).filter((c) => c.startsWith('feltro-'));
  await Promise.all(vieux.map((c) => caches.delete(c)));
  await self.clients.claim();
  await self.registration.unregister();
  if (vieux.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));`;
const fichier = (u) => {
  if (u === '/app/sw.js') return new Response(SANS_CACHE, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' } });
  const entetes = Object.assign({}, ...regles.filter(([r]) => r.test(u)).map(([, h]) => h)), local = path.join(S, decodeURIComponent(u));
  if (!local.startsWith(S) || /[\\/]_(worker|routes|headers)/i.test(local.slice(S.length))) return new Response('introuvable', { status: 404 });
  if (fs.existsSync(local) && fs.statSync(local).isDirectory() && !u.endsWith('/')) return new Response(null, { status: 308, headers: { Location: `${u}/` } });
  const f = u.endsWith('/') ? path.join(local, 'index.html') : local;
  if (fs.existsSync(f)) return new Response(fs.readFileSync(f), { headers: { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', ...entetes } });
  const quatre = path.join(S, u.startsWith('/en/') ? 'en/404.html' : '404.html');
  return new Response(fs.readFileSync(quatre), { status: 404, headers: { 'Content-Type': TYPES['.html'], ...entetes } });
};

const base = await baseEssai(process.env.FELTRO_BASE);
const sessions = {}, paiements = {}, mails = [], vrai = globalThis.fetch;
const rep = (code, o) => new Response(JSON.stringify(o), { status: code });
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(u);
  if (url.host.endsWith('.neon.tech')) return base.repondre(o);
  if (url.host === 'api.resend.com') { const cle = o.headers['Idempotency-Key']; if (mails.some((m) => m.cle === cle)) return rep(200, { id: 'mail' });
    const mail = JSON.parse(o.body);
    mails.push({ cle, ...mail });
    if (!VRAI) return rep(200, { id: 'mail' });
    const x = await vrai(u, { ...o, headers: { ...o.headers, 'Idempotency-Key': `essai-${Date.now()}-${cle}`.slice(0, 250) }, body: JSON.stringify({ ...mail, from: 'Feltro <onboarding@resend.dev>', to: [v.retours], reply_to: v.retours, subject: `[Essai] ${mail.subject}` }) }), texte = await x.text();
    console.log(x.ok ? `Mail envoyé : ${mail.subject}` : `Mail refusé par Resend (${x.status}) : ${texte.slice(0, 300)}`);
    return new Response(texte, { status: x.status });
  }
  if (url.host !== 'api.stripe.com') return vrai(u, o);
  const [, , genre, a, b] = url.pathname.split('/'), corps = o.body && Object.fromEntries(new URLSearchParams(o.body));
  if (genre === 'checkout') {
    if (o.method !== 'POST' && !b) { const e = url.searchParams.get('customer_details[email]'), pi = url.searchParams.get('payment_intent'); return rep(200, { data: Object.values(sessions).filter((x) => (e ? x.customer_details.email === e : !pi || x.payment_intent === pi)).map((x) => (url.searchParams.get('expand[]') ? { ...x, payment_intent: paiements[x.payment_intent] ?? null } : x)), has_more: false }); }
    if (o.method === 'POST' && b) { if (sessions[b].status !== 'open') return rep(400, {}); sessions[b].status = 'expired'; return rep(200, sessions[b]); }
    if (o.method !== 'POST') return sessions[b] ? rep(200, sessions[b]) : rep(404, {});
    const id = `cs_test_${randomBytes(20).toString('hex')}`;
    sessions[id] = { id, object: 'checkout.session', url: `${SITE}/essai/caisse?s=${id}`, status: 'open', payment_status: 'unpaid', payment_intent: null, metadata: Object.fromEntries(Object.entries(corps).filter(([k]) => k.startsWith('metadata[')).map(([k, x]) => [k.slice(9, -1), x])), amount_total: +corps['line_items[0][price_data][unit_amount]'], currency: 'eur', created: Math.floor(Date.now() / 1000), customer_details: { email: corps.customer_email }, corps };
    return rep(200, sessions[id]);
  }
  if (genre.startsWith('refunds')) return rep(200, { data: Object.values(paiements).filter((x) => x.latest_charge.refunded).map((x) => ({ id: `re_${x.id}`, amount: x.amount_received, status: 'succeeded', payment_intent: x })), has_more: false });
  if (a === 'search') return rep(200, { data: Object.values(paiements).filter((x) => x.metadata.produit === 'feltro'), has_more: false });
  const p = paiements[a];
  if (!p) return rep(404, {});
  if (o.method === 'POST') for (const [k, x] of Object.entries(corps)) { if (x === '') delete p.metadata[k.slice(9, -1)]; else p.metadata[k.slice(9, -1)] = x; }
  return rep(200, p);
};
const { default: W } = await import(pathToFileURL(fs.copyFileSync(path.join(S, '_worker.js'), path.join(D, 'worker.mjs')) ?? path.join(D, 'worker.mjs')));

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const html = (corps) => new Response(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Caisse d'essai</title><style>body{font:17px/1.5 system-ui;max-width:520px;margin:40px auto;padding:0 20px}input,button,select{font:inherit;padding:10px;width:100%;box-sizing:border-box;margin:6px 0 14px}.b{background:#ffe08a;padding:8px 14px}</style><p class="b">Caisse d'essai locale : aucun vrai paiement.</p>${corps}`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const notifier = async (object, type = 'checkout.session.completed') => { const c = JSON.stringify({ id: `evt_${randomBytes(8).toString('hex')}`, type, data: { object } }), t = Math.floor(Date.now() / 1000); await W.fetch(new Request(`${SITE}/api/stripe`, { method: 'POST', body: c, headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(`${t}.${c}`).digest('hex')}` } }), env); };
const essai = async (url, corps) => {
  if (url.pathname === '/essai/courrier') return html(`<h1>Courrier envoyé (${mails.length})</h1>${mails.map((m) => `<h2>${esc(m.subject)}</h2><p>À : ${esc(m.to)}</p>${m.reply_to ? `<p>Répondre à : ${esc(m.reply_to)}</p>` : ''}${m.html}${(m.attachments ?? []).map((x) => `<p>Pièce jointe : ${esc(x.filename)} (${Buffer.from(x.content, 'base64').length} octets)</p>`).join('')}<hr>`).join('')}`);
  if (url.pathname === '/essai/rembourser') { const p = paiements[`pi_${url.searchParams.get('cle')?.split('-')[1]}`]; if (p && !p.latest_charge.refunded) { p.latest_charge.refunded = true; await notifier({ payment_intent: p.id, amount_refunded: p.amount_received, currency: 'eur', refunded: true }, 'charge.refunded'); } return html(`<h1>${p ? 'Remboursé' : 'Clé inconnue'}</h1>`); }
  if (url.pathname === '/essai/resume') { const x = await W.fetch(new Request(`${SITE}/api/resume`, { method: 'POST', headers: { Authorization: `Bearer ${env.RESUME_SECRET}` } }), env); return html(`<h1>Résumé : ${x.status}</h1><p><a href="/essai/courrier">Voir le courrier</a></p>`); }
  const s = sessions[url.searchParams.get('s')];
  if (!s) return html('<h1>Session inconnue</h1>');
  const c = s.corps;
  if (!corps) return html(`<h1>${esc(c['line_items[0][price_data][product_data][name]'])}</h1><p><b>${(s.amount_total / 100).toFixed(2)} €</b></p><form method="post"><label>E-mail<input name="email" type="email" readonly value="${esc(c.customer_email)}"></label><label>Carte<input name="carte" placeholder="4242 4242 4242 4242" required></label><p>${esc(c['custom_text[submit][message]'])}</p><button>Payer</button></form><p><a href="${esc(c.cancel_url)}">Retour</a></p>`);
  if (corps.get('carte').replace(/\s/g, '') !== '4242424242424242') return html('<h1>Carte refusée</h1><p><a href="">Réessayer</a></p>');
  const id = `pi_3Q${randomBytes(11).toString('hex')}`;
  paiements[id] = { id, status: 'succeeded', amount_received: s.amount_total, created: Math.floor(Date.now() / 1000), metadata: Object.fromEntries(Object.entries(c).filter(([k]) => k.startsWith('payment_intent_data[metadata]')).map(([k, x]) => [k.slice(30, -1), x])), latest_charge: { refunded: false, disputed: false, billing_details: { email: corps.get('email'), name: 'Client Essai' } } };
  Object.assign(s, { status: 'complete', payment_status: 'paid', payment_intent: id, customer_details: { email: corps.get('email'), name: 'Client Essai', address: { country: 'FR' } } });
  await notifier(s);
  return new Response(null, { status: 303, headers: { Location: c.success_url.replace('{CHECKOUT_SESSION_ID}', s.id) } });
};

http.createServer(async (q, r) => {
  try {
    if (q.method === 'POST' && q.url === '/api/avis') return await recevoir(q, r);
    const morceaux = []; for await (const m of q) morceaux.push(m);
    const url = new URL(q.url, SITE), corps = Buffer.concat(morceaux);
    const x = url.pathname.startsWith('/essai/') ? await essai(url, q.method === 'POST' ? new URLSearchParams(corps.toString()) : null) : await W.fetch(new Request(url, { method: q.method, headers: Object.fromEntries(Object.entries(q.headers).filter(([k]) => !['host', 'connection', 'content-length'].includes(k))), ...(corps.length && { body: corps }) }), env);
    const octets = Buffer.from(await x.arrayBuffer()), h = Object.fromEntries(x.headers), plage = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (plage && x.status === 200 && octets.length) { const a = plage[1] ? +plage[1] : octets.length - +plage[2], b = plage[1] && plage[2] ? Math.min(+plage[2], octets.length - 1) : octets.length - 1; r.writeHead(206, { ...h, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${octets.length}` }); return r.end(octets.subarray(a, b + 1)); }
    r.writeHead(x.status, h); r.end(octets);
  } catch (e) { console.error(e); r.writeHead(500); r.end('erreur'); }
}).listen(PORT, '127.0.0.1', () => console.log(`Boutique d'essai : ${SITE} (carte 4242 4242 4242 4242, courrier : ${SITE}/essai/courrier, résumé : ${SITE}/essai/resume)\nAdministration : ${SITE}/admin/, mot de passe d'essai : ${env.ADMIN_SECRET}\nRetrouver ma clé : ${SITE}/cle/ et ${SITE}/en/key/`));
