import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const { EN } = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(P, 'js', 'anglais.js'), 'utf8'))}`);
const vus = new Map();
const noter = (texte, ou) => { const s = texte.trim().replace(/\s+/g, ' '); if (/\p{L}{2}/u.test(s)) vus.set(s, ou); };
const LIT = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
for (const f of fs.readdirSync(path.join(P, 'js')).filter((f) => f !== 'anglais.js')) {
  const s = fs.readFileSync(path.join(P, 'js', f), 'utf8');
  const appels = [...s.matchAll(/\b(?:t|annoncer|new Error|this\.etat|this\.etape)\(/g)].map((m) => {
    let i = m.index + m[0].length, n = 1; const a = i;
    for (let q = null; i < s.length && n; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; } else if (c === "'" || c === '"' || c === '`') q = c; else if (c === '(') n++; else if (c === ')') n--; }
    return [null, s.slice(a, i - 1)];
  });
  for (const m of s.matchAll(/\bbouton = ([^;]*);/g)) appels.push(m);
  for (const appel of appels) for (const m of appel[1].matchAll(new RegExp(LIT, 'g'))) {
    const v = (m[1] ?? m[2]).replace(/\\'/g, "'");
    const devant = appel[1].slice(0, m.index).trimEnd();
    if (!/(?:===|!==|\[|\w\()$/.test(devant)) noter(v, f);
  }
}
for (const m of fs.readFileSync(path.join(P, 'js', 'jugement.js'), 'utf8').split('export const MOTS')[1].split('};')[0].matchAll(new RegExp(LIT, 'g'))) noter((m[1] ?? m[2]).replace(/\\'/g, "'"), 'jugement.js');
const html = fs.readFileSync(path.join(P, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<title>.*?<\/title>/g, '').replace(/<(\w+)[^>]*data-brut[^>]*>[\s\S]*?<\/\1>/g, '');
for (const m of html.matchAll(/>([^<]+)</g)) noter(m[1], 'index.html');
for (const m of html.matchAll(/\b(?:title|aria-label|placeholder)="([^"]+)"/g)) noter(m[1], 'index.html');
const INTERNES = ['Progression illisible', 'Progression non enregistrée', 'en-GB', 'fr-FR', 'erreur', 'reussi', 'absent', 'branche', 'probleme', 'DG', 'attente', 'ecoute', 'tempo', 'live', 'activation'];
const manquants = [...vus].filter(([s]) => !(s in EN) && s !== 'Feltro' && !INTERNES.includes(s));
for (const [s, f] of manquants) console.log(`${f} : ${s}`);
console.log(manquants.length ? `${manquants.length} texte(s) sans traduction` : `${vus.size} textes vérifiés, tous traduits`);
process.exitCode = manquants.length ? 1 : 0;
