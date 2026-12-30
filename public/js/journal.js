export const cleJour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const avant = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);

export function noter(journal, nom, secondes, jour = cleJour()) {
  const j = (journal[jour] ??= { s: 0, m: {} });
  j.s += secondes;
  j.m[nom] = (j.m[nom] || 0) + secondes;
  return j.s;
}
export const derniers = (journal, n, fin = new Date()) => Array.from({ length: n }, (_, i) => {
  const date = avant(fin, n - 1 - i);
  return { date, s: journal[cleJour(date)]?.s || 0 };
});
const compte = (d) => !!d && (d.f === 1 || d.s >= 60);
export function serie(journal, fin = new Date()) {
  const joue = (i) => compte(journal[cleJour(avant(fin, i))]);
  let n = 0, i = joue(0) ? 0 : 1;
  while (joue(i)) { n++; i++; }
  return n;
}
export function parMorceau(journal) {
  const t = {};
  for (const { m } of Object.values(journal)) for (const [nom, s] of Object.entries(m)) t[nom] = (t[nom] || 0) + s;
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
}
export function record(journal) {
  let max = 0, n = 0, prec;
  for (const cle of Object.keys(journal).filter((k) => compte(journal[k])).sort()) {
    const [a, m, j] = cle.split('-');
    n = cleJour(avant(new Date(a, m - 1, j), 1)) === prec ? n + 1 : 1;
    max = Math.max(max, n);
    prec = cle;
  }
  return max;
}
export const joursJoues = (journal) => Object.values(journal).filter(compte).length;
export function semaine(journal, fin = new Date()) {
  const lundi = (fin.getDay() + 6) % 7, auj = cleJour(fin);
  return Array.from({ length: 7 }, (_, i) => {
    const date = avant(fin, lundi - i), cle = cleJour(date);
    return { date, joue: compte(journal[cle]), futur: cle > auj, aujourdhui: cle === auj };
  });
}
export function noterJustesse(journal, justes, total, jour = cleJour()) {
  if (!(total > 0)) return;
  const j = (journal[jour] ??= { s: 0, m: {} });
  j.ok = (j.ok || 0) + justes;
  j.n = (j.n || 0) + total;
}
export function justesse(journal, jours = 30, fin = new Date()) {
  let ok = 0, n = 0;
  for (let i = 0; i < jours; i++) { const d = journal[cleJour(avant(fin, i))]; ok += d?.ok || 0; n += d?.n || 0; }
  return n ? Math.floor((100 * ok) / n) : null;
}
