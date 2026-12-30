const lu = () => { try { return localStorage.langue; } catch { return null; } };
export const langue = lu() || (navigator.language.startsWith('fr') ? 'fr' : 'en');
const EN = langue === 'en' ? (await import('./anglais.js')).EN : {};
export const manquants = new Set();
globalThis.traductionsManquantes = manquants;
const fine = (s) => s.replace(/ (?=[?!:;»%])/g, '\u00a0').replace(/« /g, '«\u00a0');
export function t(texte, valeurs) {
  let s = langue === 'fr' ? fine(texte) : texte;
  if (langue === 'en') { s = EN[texte]; if (s === undefined) { manquants.add(texte); s = texte; } }
  return valeurs ? s.replace(/\{(\w+)\}/g, (_, c) => valeurs[c]) : s;
}
export const nombre = (n) => Math.round(n).toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB');

export function traduirePage() {
  document.documentElement.lang = langue;
  const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  if (langue === 'fr') {
    for (let n; (n = marche.nextNode());) if (/ [?!:;»%]|« /.test(n.data) && !n.parentElement.closest('script, [data-brut]')) n.data = fine(n.data);
    return;
  }
  document.querySelector('link[rel=manifest]')?.setAttribute('href', 'manifest-en.webmanifest');
  for (let n; (n = marche.nextNode());) {
    const net = n.data.trim().replace(/\s+/g, ' ');
    if ((net in EN || /\p{L}{2}/u.test(net)) && !n.parentElement.closest('script, [data-brut]')) n.data = n.data.replace(n.data.trim(), t(net));
  }
  for (const el of document.querySelectorAll('[title], [aria-label], [alt], [placeholder]')) for (const a of ['title', 'aria-label', 'alt', 'placeholder']) {
    const v = el.getAttribute(a);
    if (v && v !== 'Feltro') el.setAttribute(a, t(v));
  }
}
