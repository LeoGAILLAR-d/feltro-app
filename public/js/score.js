export const PALIERS = [0, 10, 25, 50];
export const SEUILS = [50, 75, 90];
export const REUSSITE = SEUILS.at(-1);

export class Score {
  constructor() { this.remettre(1); }
  remettre(facteur) { Object.assign(this, { facteur, points: 0, serie: 0, meilleure: 0 }); }
  get multi() { return PALIERS.filter((p) => this.serie >= p).length; }
  get avancee() {
    const bas = PALIERS[this.multi - 1], haut = PALIERS[this.multi];
    return haut ? (this.serie - bas) / (haut - bas) : 1;
  }
  bonne(etat) {
    if (etat === 'juste') this.serie++;
    this.meilleure = Math.max(this.meilleure, this.serie);
    this.points += Math.round((etat === 'juste' ? 100 : 50) * this.multi * this.facteur);
  }
  rejouer(jugement) {
    this.remettre(1);
    for (const { justes, manquees, fausses } of jugement) {
      for (let k = 0; k < fausses + manquees.length; k++) this.rater();
      for (const _ of justes) this.bonne('juste');
    }
  }
  rater() { const avant = this.multi; this.serie = PALIERS[Math.max(0, avant - 2)]; return this.multi < avant; }
}

export function etoilesDe(b) {
  if (b.mode === 'ecoute' || !b.trouvees) return 0;
  return SEUILS.filter((s) => b.note >= s).length;
}

export const sansFaute = (b) => b.mode !== 'ecoute' && !!b.trouvees && !b.manquees && !b.fausses && b.notesPct === 100 && (b.rythmePct ?? 100) === 100;

export const cleRecord = (r) => `${r.mode}.${r.mains}.${r.m0}.${r.m1}`;

export function enregistrer(records, b, points) {
  const cle = cleRecord(b);
  const r = (records[cle] ??= { points: 0, etoiles: {} });
  const ancien = r.points;
  const vitesse = b.mode === 'tempo' ? Math.round(b.vitesse * 100) : 0;
  const etoiles = etoilesDe(b), avant = r.notes?.[vitesse] ?? null, essai = r.essais?.[vitesse] ?? null;
  (r.notes ??= {})[vitesse] = Math.max(avant ?? 0, b.note);
  (r.essais ??= {})[vitesse] = b.note;
  r.points = Math.max(ancien, points);
  r.etoiles[vitesse] = Math.max(r.etoiles[vitesse] || 0, etoiles);
  const parfait = sansFaute(b);
  if (parfait) (r.parfaits ??= {})[vitesse] = 1;
  return { etoiles, parfait, ancien, record: points > ancien, avant, essai, mieux: avant !== null && b.note > avant };
}

// Compare un essai au précédent et au record, à la même vitesse : [cas, écart en points]. Rien au premier essai.
export function evolution({ avant, essai }, n) {
  if (avant === null) return null;
  if (n > avant) return ['record', n - avant];
  if (essai === null) return n === avant ? ['pareil', 0] : null;
  return [n > essai ? 'mieux' : n < essai ? 'moins' : 'pareil', Math.abs(n - essai)];
}

export function reunir(records, cles) {
  const l = cles.map((c) => records[c]).filter(Boolean);
  if (!l.length || cles.length < 2) return;
  const plus = (champ) => { const o = {}; for (const r of l) for (const [v, n] of Object.entries(r[champ] ?? {})) o[v] = Math.max(o[v] ?? 0, n); return o; }, essais = l.find((r) => r.essais)?.essais;
  const parfaits = plus('parfaits'), tout = { points: Math.max(...l.map((r) => r.points)), etoiles: plus('etoiles'), notes: plus('notes'), ...(essais && { essais }), ...(Object.keys(parfaits).length && { parfaits }) };
  for (const c of cles) records[c] = structuredClone(tout);
}

export function etoilesEtape(records, e) {
  const r = records[cleRecord(e)];
  if (!r) return 0;
  const seuil = e.mode === 'tempo' ? Math.round(e.vitesse * 100) : 0;
  return Math.max(0, ...Object.entries(r.etoiles).filter(([v]) => Number(v) >= seuil).map(([, n]) => n));
}

export function noteEtape(records, e) {
  const seuil = e.mode === 'tempo' ? Math.round(e.vitesse * 100) : 0, l = Object.entries(records[cleRecord(e)]?.notes ?? {}).filter(([v]) => Number(v) >= seuil).map(([, n]) => n);
  return l.length ? Math.max(...l) : null;
}

export const tentee = (records, e) => Object.keys(records[cleRecord(e)]?.etoiles ?? {}).some((v) => Number(v) >= (e.mode === 'tempo' ? Math.round(e.vitesse * 100) : 0));

export function parfaite(records, e) {
  const seuil = e.mode === 'tempo' ? Math.round(e.vitesse * 100) : 0;
  return Object.keys(records[cleRecord(e)]?.parfaits ?? {}).some((v) => Number(v) >= seuil);
}
