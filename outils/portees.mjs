// Contrôle : chaque portée du catalogue montre bien les premières notes de la main droite du fichier, et la durée suit le tempo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'morceaux'), lireJson = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const { portees } = lireJson('portees.json'), un = (x, b) => new RegExp(`<${b}>([^<]*)</${b}>`).exec(x)?.[1];
const fautes = [];
for (const { fichier, duree } of lireJson('index.json')) {
  const xml = fs.readFileSync(path.join(R, fichier), 'utf8'), { page } = portees[fichier] ?? { page: '' };
  let q = 0, div = 1;
  const mesures = [...xml.matchAll(/<measure\b[^>]*>([\s\S]*?)<\/measure>/g)].map(([, corps]) => {
    let t = 0, fin = 0;
    div = Number(un(corps, 'divisions') ?? div);
    const pas = [];
    for (const [, type, x] of corps.matchAll(/<(note|backup|forward)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      const d = Number(un(x, 'duration') ?? 0) / div;
      if (type === 'backup') t -= d; else if (!/<chord\s*\/>/.test(x)) t += d;
      fin = Math.max(fin, t);
      if (type === 'note' && un(x, 'staff') !== '2' && !/<rest/.test(x)) pas.push(Number(un(x, 'octave')) * 7 + 'CDEFGAB'.indexOf(un(x, 'step')));
    }
    q += fin;
    return pas;
  });
  const secondes = (q * 60) / Number(/<sound[^>]*tempo="([\d.]+)"/.exec(xml)[1]);
  if (Math.abs(secondes - duree) > 1) fautes.push(`${fichier} : durée ${duree} s au lieu de ${secondes.toFixed(1)} s`);
  const nb = page.split('class="measure').length - 1, debut = mesures.findIndex((m) => m.length), attendu = mesures.slice(debut, debut + nb).flat().sort((a, b) => a - b);
  // 90 unités de gravure par degré, vers le haut
  const y = [...page.matchAll(/class="notehead[^"]*"[^>]*>\s*<use[^>]*translate\(-?[\d.]+,? (-?[\d.]+)\)/g)].map((m) => -Number(m[1]) / 90).sort((a, b) => a - b);
  if (!nb || y.length !== attendu.length || y.some((v, i) => Math.abs(v - y[0] - (attendu[i] - attendu[0])) > 0.05)) fautes.push(`${fichier} : ${y.length} notes gravées, ${attendu.length} dans le fichier`);
}
console.log(fautes.length ? fautes.join('\n') : `${Object.keys(portees).length} portées et durées conformes aux fichiers`);
process.exitCode = fautes.length ? 1 : 0;
