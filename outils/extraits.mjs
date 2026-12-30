import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import creer from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tk = new VerovioToolkit(await creer());
for (const { fichier } of JSON.parse(fs.readFileSync(path.join(R, 'public/morceaux/index.json'), 'utf8'))) {
  tk.setOptions({ pageWidth: 2400, scale: 40, adjustPageHeight: true, breaks: 'auto', header: 'none', footer: 'none', svgViewBox: true, pageMarginTop: 30, pageMarginBottom: 30, pageMarginLeft: 20, pageMarginRight: 20, xmlIdSeed: 1, minLastJustification: 0 });
  tk.loadData(fs.readFileSync(path.join(R, 'public/morceaux', fichier), 'utf8')); tk.select({ measureRange: 'start-4' }); tk.redoLayout();
  const svg = tk.renderToSVG(1).replace(/<desc>[\s\S]*?<\/desc>/, ''); fs.writeFileSync(path.join(R, 'site/images/extraits', fichier.replace('.musicxml', '.svg')), svg);
  console.log(fichier, tk.getPageCount(), svg.match(/viewBox="[^"]*"/)?.[0], Math.round(svg.length / 1024), 'Ko');
}
