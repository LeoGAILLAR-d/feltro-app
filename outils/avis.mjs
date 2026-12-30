import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lireAvis, rangement } from '../boutique/avis.mjs';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FICHIER = path.resolve(R, process.env.FELTRO_AVIS || 'avis-locaux.json'), D = path.resolve(R, process.env.FELTRO_DIST || 'dist-essai-avis'), S = path.join(D, 'site');
const avis = rangement(FICHIER), [commande = 'essayer', cible, ...options] = process.argv.slice(2);
const construire = () => execFileSync(process.execPath, ['construire.js'], { cwd: R, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, FELTRO_AVIS: FICHIER, FELTRO_DIST: D, FELTRO_SANS_EXE: '1' } });
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const REFUS = {
  fr: { titre: 'Avis non enregistré.', retour: 'Revenir au formulaire', page: '/avis/', note: 'Choisissez une note de 1 à 5.', texte: 'Écrivez un commentaire de 1 000 caractères au plus.', nom: 'Indiquez un prénom ou un pseudo de 40 caractères au plus.', profil: 'Choisissez un profil de la liste.', offert: 'Indiquez si vous avez reçu un avantage particulier.', accord: "Cochez l'accord de publication." },
  en: { titre: 'Review not saved.', retour: 'Back to the form', page: '/en/reviews/', note: 'Choose a rating from 1 to 5.', texte: 'Write a comment of up to 1,000 characters.', nom: 'Enter a first name or nickname of up to 40 characters.', profil: 'Choose a profile from the list.', offert: 'Say whether you received a special benefit.', accord: 'Tick the box to agree to publication.' },
};

export async function recevoir(q, r) {
  if (!['same-origin', undefined].includes(q.headers['sec-fetch-site'])) { r.writeHead(403); return r.end(); }
  let corps = '';
  for await (const m of q) { corps += m; if (corps.length > 20000) { r.writeHead(413, { Connection: 'close' }); return r.end(); } }
  const champs = new URLSearchParams(corps), a = lireAvis(champs), l = champs.get('langue') === 'en' ? 'en' : 'fr', t = REFUS[l];
  if (a.erreur) { r.writeHead(400, { 'Content-Type': TYPES['.html'] }); return r.end(`<!DOCTYPE html><html lang="${l}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t.titre}</title><link rel="stylesheet" href="/site.css"><div class="in texte"><h1>${t.titre}</h1><p>${t[a.erreur]}</p><p><a class="bouton" href="${t.page}">${t.retour}</a></p></div></html>`); }
  console.log(`Avis ${avis.ajouter(a).id} reçu, en attente.`);
  r.writeHead(303, { Location: `${t.page}#recu` }); r.end();
}

function servir(q, r) {
  const u = decodeURIComponent(new URL(q.url, 'http://localhost').pathname), f = path.join(S, u, u.endsWith('/') ? 'index.html' : '');
  if (!f.startsWith(S + path.sep) || !fs.existsSync(f)) { r.writeHead(404, { 'Content-Type': TYPES['.html'] }); return r.end(fs.readFileSync(path.join(S, '404.html'))); }
  if (fs.statSync(f).isDirectory()) { r.writeHead(308, { Location: `${u}/` }); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(fs.readFileSync(f));
}

if (process.argv[1] !== fileURLToPath(import.meta.url)) {
  // Importé par boutique-essai.mjs, qui sert et reconstruit lui-même.
} else if (commande === 'essayer') {
  const port = Number(cible || 5470);
  construire();
  http.createServer((q, r) => Promise.resolve().then(() => (q.method === 'POST' && q.url === '/api/avis' ? recevoir(q, r) : servir(q, r))).catch((e) => { console.error(e.message); if (!r.headersSent) r.writeHead(500); r.end(); }))
    .listen(port, '127.0.0.1', () => console.log(`Copie d'essai : http://localhost:${port}/\nFormulaire : http://localhost:${port}/avis/\nDans un autre terminal : node outils/avis.mjs liste, puis valider 1 ou refuser 1.`));
} else if (commande === 'liste') {
  // JSON.stringify : un avis ne peut pas envoyer de codes de contrôle au terminal.
  for (const a of avis.lister()) console.log(`${a.id}. [${a.statut}] ${a.note}/5 ${JSON.stringify(a.nom)}${a.profil ? `, ${a.profil}` : ''}${a.offert ? ', accès offert' : ''}${a.proche ? ', proche' : ''}\n   ${JSON.stringify(a.texte)}`);
  if (!avis.lister().length) console.log('Aucun avis.');
} else if (['valider', 'refuser'].includes(commande) && /^\d+$/.test(cible) && options.every((o) => commande === 'valider' && ['--offert', '--non-offert', '--proche', '--non-proche'].includes(o))) {
  const a = avis.changer(Number(cible), { statut: commande === 'valider' ? 'valide' : 'refuse', ...Object.fromEntries(options.map((o) => [o.replace(/^--(non-)?/, ''), !o.startsWith('--non-')])) });
  if (!a) { console.error(`Avis ${cible} introuvable.`); process.exit(1); }
  if (fs.existsSync(D)) construire();
  console.log(`Avis ${a.id} ${commande === 'valider' ? `validé${a.offert ? ', avec la mention « Accès offert »' : ''}${a.proche ? ", avec la mention « Proche »" : ''}` : 'refusé'}. Rechargez l'accueil.`);
} else { console.error('Usage : node outils/avis.mjs [essayer [port] | liste | valider N [--offert | --non-offert] [--proche | --non-proche] | refuser N]'); process.exit(1); }
