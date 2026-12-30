const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const { pipeline } = require('node:stream');

const PORT = 5188;
const RACINES = {
  '/vendor/verovio/': 'node_modules/verovio/dist',
  '/vendor/midi/': 'node_modules/@tonejs/midi/build',
  '/vendor/piano/': 'node_modules/@audio-samples/piano-mp3-velocity8/audio',
  '/partitions/': 'partitions',
  '/': 'public',
};
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
const FORMATS = /\.(mid|midi|musicxml|xml|mxl)$/i;
const PROGRESSION = path.join(__dirname, 'progression.json');
const HOTES = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];

const lisible = (f) => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return d && typeof d === 'object' ? d : null; } catch { return null; } };
const lireProgression = () => {
  const d = lisible(PROGRESSION);
  if (d || !fs.existsSync(PROGRESSION)) return d ?? {};
  fs.copyFileSync(PROGRESSION, `${PROGRESSION}.abime`);
  return lisible(`${PROGRESSION}.avant`) ?? {};
};

const lireCorps = async (req) => {
  const morceaux = [];
  let taille = 0;
  for await (const m of req) {
    taille += m.length;
    if (taille > 20e6) throw Object.assign(new Error('fichier trop gros'), { code: 413 });
    morceaux.push(m);
  }
  return Buffer.concat(morceaux);
};

fs.mkdirSync(path.join(__dirname, 'partitions'), { recursive: true });
const RESERVES = /^(con|prn|aux|nul|com\d|lpt\d)\s*(\.|$)/i;
const pages = new Set();
let extinction;
const veiller = () => {
  clearTimeout(extinction);
  if (process.argv.includes('--ouvrir') && !pages.size) extinction = setTimeout(() => process.exit(0), 60000);
};

const ouvrirNavigateur = () => {
  const navigateur = [
    `${process.env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
    ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((n) => `/usr/bin/${n}`),
    '/snap/bin/chromium',
  ].find((f) => fs.existsSync(f));
  if (!navigateur) return console.log('Chrome ou Edge introuvable : ouvre http://localhost:' + PORT);
  spawn(navigateur, [`--app=http://localhost:${PORT}`, '--start-maximized'], { detached: true, stdio: 'ignore' }).unref();
};

const json = (res, code, data) => {
  res.writeHead(code, { 'Content-Type': TYPES['.json'] });
  res.end(JSON.stringify(data));
};

const serveur = http.createServer(async (req, res) => {
  try {
    if (!HOTES.includes(req.headers.host)) return json(res, 403, { erreur: 'hôte refusé' });
    const origine = req.headers.origin;
    if (req.method !== 'GET' && origine && !HOTES.includes(origine.replace('http://', ''))) {
      return json(res, 403, { erreur: 'origine refusée' });
    }
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/api/') && req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { erreur: 'origine refusée' });

    if (url === '/api/partitions' && req.method === 'GET') {
      return json(res, 200, fs.readdirSync(path.join(__dirname, 'partitions')).filter((f) => FORMATS.test(f)));
    }
    if (url.startsWith('/api/partitions/') && req.method === 'PUT') {
      const { name, ext } = path.parse(path.basename(url));
      if (!FORMATS.test(ext)) return json(res, 415, { erreur: 'Format non pris en charge : il faut un fichier MusicXML ou MIDI.' });
      if (RESERVES.test(name) || /[<>:"/\\|?*\x00-\x1f]/.test(name) || name.length > 170 || Buffer.byteLength(name) > 230) return json(res, 415, { erreur: 'Ce nom de fichier est trop long ou interdit. Renomme-le, puis réessaie.' });
      const corps = await lireCorps(req);
      let nom = name + ext;
      const chemin = () => path.join(__dirname, 'partitions', nom);
      for (let i = 2; fs.existsSync(chemin()) && !fs.readFileSync(chemin()).equals(corps); i++) nom = `${name} (${i})${ext}`;
      nom = fs.readdirSync(path.join(__dirname, 'partitions')).find((f) => f.toLowerCase() === nom.toLowerCase()) ?? nom;
      fs.writeFileSync(chemin(), corps);
      return json(res, 200, { nom });
    }
    if (url.startsWith('/api/partitions/') && req.method === 'DELETE') {
      const nom = path.basename(url);
      if (FORMATS.test(nom)) fs.rmSync(path.join(__dirname, 'partitions', nom), { force: true });
      return json(res, 200, { ok: true });
    }
    if (url === '/api/progression' && req.method === 'GET') {
      return json(res, 200, lireProgression());
    }
    if (url === '/api/progression' && req.method === 'PUT') {
      const data = JSON.parse((await lireCorps(req)).toString('utf8'));
      if (!data || typeof data !== 'object' || Array.isArray(data)) return json(res, 400, { erreur: 'demande illisible' });
      fs.writeFileSync(`${PROGRESSION}.neuf`, JSON.stringify(data));
      if (lisible(PROGRESSION)) fs.copyFileSync(PROGRESSION, `${PROGRESSION}.avant`);
      fs.renameSync(`${PROGRESSION}.neuf`, PROGRESSION);
      return json(res, 200, { ok: true });
    }

    if (url === '/api/clavier') {
      if (process.platform !== 'win32') return json(res, 200, { bloque: null });
      return execFile('powershell', ['-NoProfile', '-Command', "[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-CimInstance Win32_PnPEntity -Filter \"PNPClass='MEDIA' AND ConfigManagerErrorCode<>0 AND Present=TRUE\" | Select-Object -First 1 -ExpandProperty Name"], { timeout: 8000, windowsHide: true }, (e, sortie) => json(res, 200, { bloque: (sortie || '').trim() || null }));
    }

    if (url === '/api/vie') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
      res.write(':\n\n');
      pages.add(res);
      veiller();
      req.on('close', () => { pages.delete(res); veiller(); });
      return;
    }

    const prefixe = Object.keys(RACINES).find((p) => url.startsWith(p));
    const racine = path.join(__dirname, RACINES[prefixe]);
    const fichier = path.join(racine, url.slice(prefixe.length) || 'index.html');
    if (!fichier.startsWith(racine + path.sep) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) {
      return json(res, 404, { erreur: 'introuvable' });
    }
    const { size, mtimeNs, ctimeNs, ino } = fs.statSync(fichier, { bigint: true });
    const version = `"${size}-${mtimeNs}-${ctimeNs}-${ino}"`;
    const entetes = { 'Content-Type': TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: version };
    if (req.headers['if-none-match'] === version) return res.writeHead(304, entetes).end();
    res.writeHead(200, entetes);
    pipeline(fs.createReadStream(fichier), res, () => {});
  } catch (e) {
    if (res.headersSent) return;
    if (e instanceof SyntaxError || e instanceof URIError) return json(res, 400, { erreur: 'demande illisible' });
    if (e.code === 413) return json(res, 413, { erreur: 'Ce fichier est trop gros ou abîmé.' });
    console.error(e);
    json(res, 500, { erreur: 'Erreur du serveur' });
  }
});

serveur.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  if (process.argv.includes('--ouvrir')) ouvrirNavigateur(); else console.log(`Le port ${PORT} est déjà utilisé.`);
});
serveur.listen(PORT, '127.0.0.1', () => {
  console.log(`http://localhost:${PORT}`);
  if (process.argv.includes('--ouvrir')) ouvrirNavigateur();
  veiller();
});
