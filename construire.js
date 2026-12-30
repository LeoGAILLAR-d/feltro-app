const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const D = path.resolve(__dirname, process.env.FELTRO_DIST || 'dist');
const APP = path.join(D, 'site', 'app');
const vendeur = JSON.parse(fs.readFileSync(path.resolve(__dirname, process.env.FELTRO_VENDEUR || 'vendeur.json'), 'utf8'));
// Identifiants publics des connexions Google et Microsoft. Vide : bouton absent et service refusé.
const connexions = Object.fromEntries(Object.entries(JSON.parse(process.env.FELTRO_CONNEXIONS || fs.readFileSync(path.join(__dirname, 'boutique', 'connexions.json'), 'utf8'))).filter(([, id]) => id));
const { version: numero } = require('./package.json');
const { prix } = vendeur, site = vendeur.site = vendeur.site.replace(/\/+$/, '');
if (prix.finLancement && (!/^\d{4}-\d\d-\d\d$/.test(prix.finLancement) || Number.isNaN(Date.parse(prix.finLancement)))) throw new Error(`prix.finLancement doit s'écrire comme 2027-03-31, pas « ${prix.finLancement} ».`);
// Comptes cachés tant que la base et l'envoi des codes par e-mail ne marchent pas en ligne ; FELTRO_COMPTES=1 les montre.
const comptes = process.env.FELTRO_COMPTES === '1';
const lancement = prix.enPrevente && (!prix.finLancement || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }) <= prix.finLancement);
const montant = lancement ? prix.prevente : prix.normal;
const EN_LIGNE = { contact: vendeur.contact, site, 'hebergeur.telephone': vendeur.hebergeur.telephone };
const EN_VENTE = { 'vendeur.nom': vendeur.vendeur.nom, 'vendeur.adresse': vendeur.vendeur.adresse, 'vendeur.telephone': vendeur.vendeur.telephone, 'vendeur.tva': vendeur.vendeur.tva, 'stripe.actif': vendeur.stripe.actif, 'stripe.expediteur': vendeur.stripe.expediteur, ...(prix.enPrevente && { 'prix.finLancement': prix.finLancement }) };
const vides = (o) => Object.keys(o).filter((k) => !o[k]);
const ouvert = ![...vides(EN_LIGNE), ...vides(EN_VENTE)].length;
if (ouvert && !comptes) throw new Error('Vente ouverte sans FELTRO_COMPTES=1 : la licence va sur un compte, personne ne pourrait acheter.');
const retirable = !!(site && vendeur.contact && vendeur.vendeur.nom && vendeur.vendeur.adresse);
const CSP = `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self' data:; connect-src 'self'${site ? ` ${site}` : ''}; media-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`;

const copier = (de, vers) => fs.cpSync(path.join(__dirname, de), path.join(APP, vers), { recursive: true });
const tous = (dossier) => fs.readdirSync(dossier, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => path.relative(dossier, path.join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();

fs.rmSync(D, { recursive: true, force: true });
copier('public', '.');
for (const f of ['verovio.mjs', 'verovio-module.mjs']) copier(`node_modules/verovio/dist/${f}`, `vendor/verovio/${f}`);
copier('node_modules/@tonejs/midi/build/Midi.js', 'vendor/midi/Midi.js');
copier('node_modules/@audio-samples/piano-mp3-velocity8/audio', 'vendor/piano');
fs.writeFileSync(path.join(APP, 'js', 'boutique.js'), `export const BOUTIQUE = ${JSON.stringify({
  prix: montant, lien: ouvert ? `${site}/api/acheter` : '', retrait: retirable ? site : '', contact: vendeur.contact, site, clePublique: vendeur.clePublique ?? null,
  // Phase d'essai : tout débloqué, tant que la vente est fermée.
  libre: !ouvert && !!vendeur.premiumOffert,
  comptes, connexions,
})};\n`);

let fichiers = tous(APP);
const empreinte = createHash('sha256');
for (const f of fichiers) empreinte.update(f).update(fs.readFileSync(path.join(APP, f)));
const version = `${numero} (${empreinte.digest('hex').slice(0, 7)})`;
// Un dossier par version : jamais un fichier neuf avec un ancien, quel que soit le cache traversé.
const JS = `js-${version.slice(-8, -1)}`;
fs.renameSync(path.join(APP, 'js'), path.join(APP, JS));
fichiers = fichiers.map((f) => f.replace(/^js\//, `${JS}/`));
const page = path.join(APP, 'index.html');
const source = fs.readFileSync(page, 'utf8').replace('src="js/app.js"', `src="${JS}/app.js"`).replace('href="style.css"', `href="style.css?v=${JS.slice(3)}"`);
const pour = (mode) => source.replace('<title>', `<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="referrer" content="no-referrer">\n<meta name="version" content="${version}" data-mode="${mode}">\n${mode === 'web' ? '<link rel="manifest" href="manifest.webmanifest">\n<meta name="robots" content="noindex">\n' : ''}<title>`);

function zip(entrees) {
  const corps = [], annuaire = [];
  let place = 0;
  for (const [nom, contenu] of entrees) {
    const n = Buffer.from(nom), z = zlib.deflateRawSync(contenu, { level: 9 }), t = Buffer.alloc(26);
    t.writeUInt16LE(20, 0); t.writeUInt16LE(0x800, 2); t.writeUInt16LE(8, 4); t.writeUInt16LE(0, 6); t.writeUInt16LE(0x5c21, 8);
    t.writeUInt32LE(zlib.crc32(contenu), 10); t.writeUInt32LE(z.length, 14); t.writeUInt32LE(contenu.length, 18); t.writeUInt16LE(n.length, 22);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); t.copy(c, 6, 0, 24); c.writeUInt32LE(place, 42);
    annuaire.push(c, n);
    const bloc = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), t, n, z]);
    corps.push(bloc);
    place += bloc.length;
  }
  const a = Buffer.concat(annuaire), fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(entrees.length, 8); fin.writeUInt16LE(entrees.length, 10); fin.writeUInt32LE(a.length, 12); fin.writeUInt32LE(place, 16);
  return Buffer.concat([...corps, a, fin]);
}

function windows() {
  const csc = `${process.env.WINDIR}\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe`;
  if (process.env.FELTRO_SANS_EXE) return;
  if (process.platform !== 'win32' || !fs.existsSync(csc)) return console.log('Appli Windows ignorée : à fabriquer sous Windows.');
  const atelier = path.join(D, 'atelier'), sortie = path.join(D, 'site', 'telecharger', 'Feltro.exe');
  fs.mkdirSync(atelier, { recursive: true });
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(path.join(atelier, 'site.zip'), zip(fichiers.filter((f) => f !== 'manifest.webmanifest').map((f) => [f, f === 'index.html' ? Buffer.from(pour('windows')) : fs.readFileSync(path.join(APP, f))])));
  fs.writeFileSync(path.join(atelier, 'Version.cs'), `using System.Reflection;\n[assembly: AssemblyTitle("Feltro")]\n[assembly: AssemblyProduct("Feltro")]\n[assembly: AssemblyVersion("${numero}.0")]\n[assembly: AssemblyFileVersion("${numero}.0")]\n[assembly: AssemblyInformationalVersion("${numero}")]\n`);
  execFileSync(csc, ['/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001', `/out:${sortie}`, `/win32icon:${path.join(__dirname, 'feltro.ico')}`, `/win32manifest:${path.join(__dirname, 'windows', 'Feltro.manifest')}`, `/resource:${path.join(atelier, 'site.zip')},site.zip`,
    ...['System.IO.Compression', 'System.Web.Extensions', 'System.Windows.Forms', 'System.Drawing', 'Microsoft.CSharp', 'System.Management'].map((r) => `/r:${r}.dll`), path.join(__dirname, 'windows', 'Feltro.cs'), path.join(atelier, 'Version.cs')], { stdio: 'inherit' });
  fs.rmSync(atelier, { recursive: true });
  return fs.statSync(sortie).size;
}
const exe = windows();

fs.writeFileSync(page, pour('web'));
const liste = ['./', ...fichiers.filter((f) => f !== 'index.html').map((f) => f.split('/').map(encodeURIComponent).join('/'))];
fs.writeFileSync(path.join(APP, 'sw.js'), `const CACHE = 'feltro-${version.replace(/[ ()]/g, '')}';
const LISTE = ${JSON.stringify(liste)};
self.addEventListener('install', (e) => e.waitUntil((async () => {
  // En plein envoi, l'appli garderait une page d'une autre version : on abandonne, le navigateur réessaiera.
  if (!(await (await fetch('./', { cache: 'no-cache' })).text()).includes('${JS}/app.js')) throw new Error('version mélangée');
  await (await caches.open(CACHE)).addAll(LISTE.map((u) => new Request(u, { cache: 'no-cache' })));
  if (await perimee()) self.skipWaiting();
})()));
// Une appli gardée d'avant l'ouverture de la vente refuserait l'achat : elle cède sa place sans attendre l'accord du joueur.
async function perimee() {
  if (!${ouvert}) return false;
  for (const c of await caches.keys()) if (c.startsWith('feltro-') && c !== CACHE && /"lien":""/.test(await (await (await caches.open(c)).match('js/boutique.js'))?.text())) return true;
  return false;
}
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const relancer = await perimee();
  for (const c of await caches.keys()) if (c.startsWith('feltro-') && c !== CACHE) await caches.delete(c);
  await self.clients.claim();
  // « ?maj » force un vrai chargement : avec un « # », la même adresse ne ferait que défiler.
  if (relancer) for (const f of await self.clients.matchAll({ type: 'window' })) { const u = new URL(f.url); if (u.hash) u.search = 'maj'; f.navigate(u.href).catch(() => {}); }
})()));
self.addEventListener('message', (e) => { if (e.data === 'prendre') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const demande = e.request.mode === 'navigate' && !u.pathname.endsWith('.txt') ? new URL('./', self.registration.scope).href : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(demande, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`);

(async () => {
  const gabarit = path.join(__dirname, 'site', 'pages.mjs');
  if (fs.existsSync(gabarit)) {
    const { fabriquer } = await import(`file://${gabarit.replaceAll('\\', '/')}`);
    // FELTRO_AVIS : avis et formulaire (essai). FELTRO_AVIS_PUBLIES : avis validés seuls, sans formulaire, tant qu'aucun serveur ne les reçoit.
    const reception = !!process.env.FELTRO_AVIS, source = process.env.FELTRO_AVIS || process.env.FELTRO_AVIS_PUBLIES;
    if (source && !reception && !fs.existsSync(path.resolve(__dirname, source))) throw new Error('FELTRO_AVIS_PUBLIES : fichier introuvable');
    const avis = source ? (await import(`file://${path.join(__dirname, 'boutique', 'avis.mjs').replaceAll('\\', '/')}`)).rangement(path.resolve(__dirname, source)).lister() : null;
    fabriquer({ vendeur, ouvert, retirable, lancement, montant, version: numero, exe, sortie: path.join(D, 'site'), avis, reception, comptes, connexions });
    fs.copyFileSync(path.join(__dirname, 'feltro.ico'), path.join(D, 'site', 'favicon.ico'));
  }
  const config = { connexions, ouvert, prix, site, contact: vendeur.contact, retours: vendeur.retours, version, expediteur: vendeur.stripe.expediteur, vendeur: vendeur.vendeur, tvaEn: 'VAT not applicable, article 293 B of the French tax code' };
  fs.writeFileSync(path.join(D, 'site', '_worker.js'), fs.readFileSync(path.join(__dirname, 'boutique', 'serveur.mjs'), 'utf8').replace("import { CONFIG } from './config.mjs';", () => `const CONFIG = ${JSON.stringify(config)};`).replace("import administration from './admin.mjs';", () => fs.readFileSync(path.join(__dirname, 'boutique', 'admin.mjs'), 'utf8').replace('export default ', '')).replace("import comptes from './compte.mjs';", () => fs.readFileSync(path.join(__dirname, 'boutique', 'compte.mjs'), 'utf8').replace('export default ', '')));
  fs.writeFileSync(path.join(D, 'site', '_routes.json'), JSON.stringify({ version: 1, include: ['/api/*', '/admin', '/admin/*', '/cle', '/cle/*', '/en/key', '/en/key/*', '/de/*'], exclude: [] }));
  if (vendeur.retours) {
    const adresse = Buffer.from(vendeur.retours.toLowerCase()).toString('latin1');
    const fuites = tous(path.join(D, 'site')).filter((f) => f !== '_worker.js' && fs.readFileSync(path.join(D, 'site', f)).toString('latin1').toLowerCase().includes(adresse));
    if (fuites.length) {
      fs.rmSync(path.join(D, 'site'), { recursive: true, force: true });
      throw new Error(`L'adresse « retours » de vendeur.json ne doit pas être publique, elle se trouve dans : ${fuites.join(', ')}`);
    }
  }
  const poids = tous(path.join(D, 'site')).reduce((s, f) => s + fs.statSync(path.join(D, 'site', f)).size, 0);
  console.log(`dist/site prêt : version ${version}, ${(poids / 1e6).toFixed(1)} Mo${exe ? `, Feltro.exe ${(exe / 1e6).toFixed(1)} Mo` : ''}`);
  if (vides(EN_LIGNE).length) console.log(`À remplir dans vendeur.json avant de mettre en ligne : ${vides(EN_LIGNE).join(', ')}`);
  console.log(ouvert ? `VENTE OUVERTE à ${montant} €` : `Vente fermée. À remplir avant de vendre : ${vides(EN_VENTE).join(', ') || 'rien, mais la mise en ligne est incomplète'}`);
})();
