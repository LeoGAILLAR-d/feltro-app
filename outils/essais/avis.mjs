import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'feltro-avis-')), PORT = 5479, U = `http://127.0.0.1:${PORT}`;
const env = { ...process.env, FELTRO_AVIS: path.join(T, 'avis.json'), FELTRO_DIST: path.join(T, 'dist') };
const outil = (...a) => execFileSync(process.execPath, ['outils/avis.mjs', ...a], { cwd: R, env, encoding: 'utf8' });
// Une connexion par requête : le serveur ferme celles qui dorment pendant une reconstruction de plus de 5 s.
const headers = { connection: 'close' }, lire = async (u) => (await fetch(U + u, { headers })).text(), poster = (champs) => fetch(`${U}/api/avis`, { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams(champs) });
const bon = { langue: 'fr', note: '4', texte: '<script>alert(1)</script> "essai"', nom: '<b>Essai</b>', profil: 'professeur', offert: 'non', accord: 'oui' };
const serveur = spawn(process.execPath, ['outils/avis.mjs', 'essayer', String(PORT)], { cwd: R, env, stdio: ['ignore', 'pipe', 'inherit'] });
try {
  await new Promise((ok, ko) => { serveur.stdout.once('data', ok); serveur.once('exit', () => ko(new Error('le serveur ne démarre pas'))); });
  const vide = async (quand) => { for (const [u, id, phrase, page] of [['/', 'avis', "Il n'y a pas encore d'avis.", 'avis/'], ['/en/', 'reviews', 'There are no reviews yet.', '../en/reviews/']]) { const s = (await lire(u)).match(new RegExp(`<section class="avis" id="${id}">.*?</section>`, 's'))?.[0] ?? ''; assert(s.includes(phrase) && s.includes(`href="${page}"`) && !/<li|etoiles|moyenne/.test(s), `${quand} : rubrique vide, sans avis ni note (${u})`); } };
  await vide('zéro avis');
  assert(!/name="accord"[^>]*checked/.test(await lire('/avis/')), 'accord non coché');
  for (const [k, v] of [['accord', ''], ['note', '6'], ['note', '0'], ['texte', ' '], ['texte', 'x'.repeat(1001)], ['nom', ''], ['profil', 'expert'], ['offert', '']]) assert.equal((await poster({ ...bon, [k]: v })).status, 400, `${k} refusé`);
  assert(!fs.existsSync(env.FELTRO_AVIS), 'rien de rangé après un refus');
  assert.equal((await fetch(`${U}/api/avis`, { method: 'POST', headers: { ...headers, 'Sec-Fetch-Site': 'cross-site' }, body: new URLSearchParams(bon) })).status, 403);
  const r = await poster(bon); assert.equal(r.status, 303); assert.equal(r.headers.get('location'), '/avis/#recu');
  await poster({ ...bon, note: '1', texte: 'Avis négatif', profil: '', offert: 'oui' }); await poster({ ...bon, texte: 'Avis à refuser' });
  outil('refuser', '3');
  await vide('en attente ou refusé');
  outil('valider', '1', '--offert');
  let h = await lire('/');
  assert(h.includes('&lt;script&gt;alert(1)&lt;/script&gt;') && h.includes('&lt;b&gt;Essai&lt;/b&gt;') && !h.includes('<script>alert') && !h.includes('<b>Essai'), 'HTML affiché comme du texte');
  assert(h.includes('4 sur 5</b> 1 avis') && h.includes('Professeur de piano</span>') && h.includes('Accès offert') && !h.includes('Avis négatif'));
  outil('valider', '1', '--non-offert'); assert(!(await lire('/')).includes('Accès offert'), 'mention corrigée');
  outil('valider', '1', '--proche', '--offert'); h = await lire('/'); assert(h.includes('<span>Proche</span>') && h.includes('Accès offert'), 'lien personnel et avantage affichés ensemble');
  outil('valider', '1', '--non-proche', '--non-offert'); assert(!(await lire('/')).includes('<span>Proche</span>'), 'mention proche retirée');
  outil('valider', '2', '--proche'); h = await lire('/');
  assert(h.includes('2,5 sur 5</b> 2 avis') && h.includes('Avis négatif') && h.includes('Accès offert') && !h.includes('Avis à refuser'), 'moyenne sur les seuls avis validés, négatif compris');
  assert((await lire('/en/')).includes('2.5 out of 5</b> 2 reviews'));
  assert.throws(() => execFileSync(process.execPath, ['outils/avis.mjs', 'valider', '99'], { cwd: R, env, stdio: 'ignore' }));
  delete env.FELTRO_AVIS; delete env.FELTRO_AVIS_PUBLIES; env.FELTRO_DIST = path.join(T, 'public'); execFileSync(process.execPath, ['construire.js'], { cwd: R, env, stdio: 'ignore' });
  h = fs.readFileSync(path.join(T, 'public', 'site', 'index.html'), 'utf8');
  assert(!h.includes('id="avis"') && !h.includes('Donner mon avis') && !fs.existsSync(path.join(T, 'public', 'site', 'avis')), 'site public : ni avis ni formulaire');
  const S = path.join(T, 'public', 'site'), page = (u) => fs.readFileSync(path.join(S, u, 'index.html'), 'utf8'), publier = (f) => execFileSync(process.execPath, ['construire.js'], { cwd: R, env: { ...env, FELTRO_AVIS_PUBLIES: f }, stdio: 'ignore' });
  assert(!page('confidentialite').includes('confiant un avis'), 'confidentialité sans avis publié');
  publier(path.join(T, 'avis.json'));
  for (const [u, id, mention, bouton, vie, phrase] of [['', 'avis', '<span>Proche</span>', 'Donner mon avis', 'confidentialite', 'En nous confiant un avis'], ['en', 'reviews', '<span>Friend or family</span>', 'Leave a review', 'en/privacy', 'When you give us a review']]) {
    h = page(u); assert(h.includes(`id="${id}"`) && h.includes('Avis négatif') && h.includes(mention) && !h.includes('Avis à refuser') && !h.includes(bouton) && !h.includes('/api/avis'), `avis validés sans réception (${u || 'fr'})`);
    assert(page(vie).includes(phrase), `confidentialité (${u || 'fr'})`);
  }
  assert(!fs.existsSync(path.join(S, 'avis')) && !fs.existsSync(path.join(S, 'en', 'reviews')), 'pas de formulaire sans réception');
  assert.throws(() => publier(path.join(T, 'absent.json')), 'fichier absent signalé');
  console.log('avis : tout passe');
} finally { serveur.kill(); fs.rmSync(T, { recursive: true, force: true }); }
