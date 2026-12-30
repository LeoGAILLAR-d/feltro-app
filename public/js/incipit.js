// Premières notes d'une partition, gravées sur une seule portée. Sert au catalogue (outils/couvertures.mjs) et aux partitions ajoutées.
const nue = (x) => x.replace(/<(verse|label|labelAbbr)\b[^>]*>[\s\S]*?<\/\1>|<artic\b[^>]*\/>/g, '').replace(/ staff="\d+"/g, '');
const mesure = (x) => {
  const portees = x.match(/<staff\b[^>]*>[\s\S]*?<\/staff>/g) ?? [], corps = nue(portees.join(''));
  const liaisons = (x.match(/<tie\b[^>]*\/>/g) ?? []).filter((l) => ['startid', 'endid'].every((b) => corps.includes(`xml:id="${new RegExp(`${b}="#([^"]+)"`).exec(l)?.[1]}"`)));
  return `${/<measure\b[^>]*>/.exec(x)[0]}${corps}${liaisons.join('')}</measure>`;
};

export function graverIncipit(tk, mei, portee) {
  const autre = (balise) => (x, n) => (n === String(portee) ? x : '');
  let s = mei.replace(/<staff\b[^>]* n="(\d+)"[^>]*\/>/g, '').replace(/<staff\b[^>]* n="(\d+)"[^>]*>[\s\S]*?<\/staff>/g, autre())
    .replace(/<staffDef\b[^>]* n="(\d+)"[^>]*\/>/g, autre()).replace(/<staffDef\b[^>]* n="(\d+)"[^>/]*(?:\/[^>]+)*>[\s\S]*?<\/staffDef>/g, autre())
    .replace(/<grpSym\b[^>]*\/>/g, '').replace(/<measure\b[^>]*>[\s\S]*?<\/measure>/g, mesure);
  for (let avant; avant !== s;) { avant = s; s = s.replace(/<staffGrp\b[^>]*>\s*(?:<label\b[^>]*>[\s\S]*?<\/label>\s*)?<\/staffGrp>/g, ''); }
  s = s.replace(/<(label|labelAbbr)\b[^>]*>[\s\S]*?<\/\1>/g, '');
  const mesures = [...s.matchAll(/<measure\b[^>]*>[\s\S]*?<\/measure>/g)], debut = mesures.findIndex((m) => m[0].includes('<note '));
  if (debut < 0) return null;
  const deux = mesures.slice(debut, debut + 3), fin = debut + (deux.join('').split('<note ').length - 1 > 27 ? 1 : 2), derniere = mesures[Math.min(fin, mesures.length - 1)];
  const coupe = derniere.index + derniere[0].length;
  s = s.slice(0, coupe) + s.slice(coupe).replace(/<measure\b[^>]*>[\s\S]*?<\/measure>|<scoreDef\b[^>]*\/>|<scoreDef\b[^>]*>[\s\S]*?<\/scoreDef>/g, '');
  tk.setOptions({ inputFrom: 'mei', pageWidth: 6000, pageHeight: 6000, scale: 40, adjustPageHeight: true, adjustPageWidth: true, breaks: 'none', header: 'none', footer: 'none', svgViewBox: true, svgRemoveXlink: true, mnumInterval: 0, pageMarginTop: 0, pageMarginBottom: 0, pageMarginLeft: 0, pageMarginRight: 0, transpose: '' });
  if (!tk.loadData(s)) return null;
  tk.select({ measureRange: `${debut + 1}-${Math.min(fin, mesures.length - 1) + 1}` });
  tk.redoLayout();
  const svg = tk.renderToSVG(1);
  const [, , l, h] = (svg.match(/viewBox="([^"]*)"/g)?.[1] ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [], glyphes = {};
  if (!l) return null;
  for (const [, id, trace] of svg.matchAll(/<path id="(\w{4})-[^"]*"[^>]*? d="([^"]*)"/g)) glyphes[id] = trace;
  const page = svg.slice(svg.indexOf('<g class="page-margin"'), svg.lastIndexOf('</svg>', svg.lastIndexOf('</svg>') - 1))
    .replace(/ (id|data-[\w-]+)="[^"]*"/g, '').replace(/href="#(\w{4})[^"]*"/g, 'href="#g-$1"').replace(/<title[\s\S]*?<\/title>|<text\b[\s\S]*?<\/text>/g, '').replace(/>\s+</g, '><');
  const x = Math.min(...[...page.matchAll(/M(\d+) \d+ L\d+ \d+/g)].map((m) => Number(m[1])));
  return { x, l: l - x, h: h + 200, page, glyphes };
}
