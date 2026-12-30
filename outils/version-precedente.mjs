// Garde le code de la version en ligne à côté du nouveau : une page déjà ouverte charge encore ses modules après l'envoi.
// Un site en panne doit rester réparable : ici, rien ne bloque l'envoi.
import fs from 'node:fs';
import path from 'node:path';

const [S, site] = process.argv.slice(2), APP = path.join(S, 'app'), lire = (f) => fetch(`${site}/app/${f}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
const laisser = (e) => { console.log(`Version en ligne non gardée : ${e?.message ?? e}`); process.exit(0); };
process.on('uncaughtException', laisser);
const page = await lire('').catch(() => null);
if (!page?.ok) laisser('aucune');
const dossier = (await page.text()).match(/src="(js(?:-[0-9a-f]{7})?)\/app\.js"/)?.[1], sw = await (await lire('sw.js')).text();
const liste = JSON.parse(sw.match(/const LISTE = (\[.*\]);/)?.[1] ?? '[]').filter((f) => dossier && f.startsWith(`${dossier}/`) && /^[\w./-]+$/.test(f) && !f.includes('..'));
if (!liste.length) laisser('illisible');
if (fs.existsSync(path.join(APP, dossier))) { console.log(`${dossier} : même version que celle en ligne.`); process.exit(0); }
const corps = await Promise.all(liste.map(async (f) => {
  const r = await lire(f);
  if (!r.ok || !/javascript/.test(r.headers.get('content-type'))) throw new Error(`${f} : ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}));
fs.mkdirSync(path.join(APP, dossier), { recursive: true });
liste.forEach((f, i) => fs.writeFileSync(path.join(APP, f), corps[i]));
console.log(`${dossier} : ${liste.length} fichiers de la version en ligne gardés.`);
