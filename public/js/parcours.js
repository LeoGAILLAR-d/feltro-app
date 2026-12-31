import { t } from './langue.js';
import { cleRecord, etoilesDe, etoilesEtape, reunir, tentee, REUSSITE } from './score.js';
import { bilan, decouper, habituel, signer } from './reprises.js';

const MAINS = { D: 'Main droite', G: 'Main gauche', DG: 'Deux mains' };

export class Parcours {
  constructor(piece, taille, sauvegarde, records = {}) {
    this.records = records;
    this.piece = piece;
    this.taille = taille = [2, 4, 8].includes(taille) ? taille : 4;
    const n = piece.mesures.length;
    this.sections = this.trancher(n, sauvegarde?.taille === taille ? sauvegarde : null);
    this.sections.forEach((s) => { s.etapes = this.etapesDe(s); });
    if (this.sections.length > 1) this.sections.push({ m0: 0, m1: n - 1, entier: true, etapes: this.etapesDe({ m0: 0, m1: n - 1, entier: true }) });
    if (this.sections.at(-1).entier) this.sections.at(-1).etapes[0].nom = t('Écouter');
    this.relier();
    const ok = sauvegarde?.taille === taille;
    if (ok && !sauvegarde.v) sauvegarde = this.convertir(sauvegarde);
    const [a, b] = (ok && Array.isArray(sauvegarde.groupe) && sauvegarde.groupe) || [];
    if (Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a < b && b < this.simples) this.grouper(a, b);
    this.faites = new Set(ok && Array.isArray(sauvegarde.faites) ? sauvegarde.faites : []);
    this.etendre();
    this.partager(records);
    this.s = ok ? Math.max(0, Math.min(sauvegarde.s | 0, this.sections.length - 1)) : 0;
    this.e = ok ? Math.max(0, Math.min(sauvegarde.e | 0, this.sections[this.s].etapes.length - 1)) : 0;
    this.ouvertes = new Set(ok ? (Array.isArray(sauvegarde.ouvertes) ? sauvegarde.ouvertes : this.heriter()) : []);
    this.reprendre();
    // Chaque passage finissait par un enchaînement avec le précédent : celui qui y était passe à la suite.
    if (ok && (sauvegarde.e | 0) > this.e && this.faites.has(this.cle(this.s, this.e))) this.suivante();
  }
  // Sauvegarde d'avant la règle des 3 étoiles, quand tout était libre : les étapes déjà jouées restent ouvertes, avec celles qui les précèdent.
  heriter() {
    const { records } = this, simples = this.sections.filter((s) => !s.entier && !s.groupe), l = [];
    const noter = (nom, etapes, ici = -1) => {
      const k = Math.max(ici, etapes.findLastIndex((e, j) => this.faites.has(`${nom}.${j}`) || tentee(records, e) || (e.vitesse <= 0.6 && cleRecord(e) in records)));
      for (let j = 0; j <= k; j++) l.push(`${nom}.${j}`);
    };
    this.sections.forEach((s, i) => noter(s.groupe ? `${s.m0}-${s.m1}` : i, s.etapes, i === this.s ? this.e : -1));
    const plages = new Set([...Object.keys(records).map((c) => c.split('.').slice(2).join('-')), ...[...this.faites].filter((c) => c.includes('-')).map((c) => c.split('.')[0])]);
    for (const nom of plages) {
      const [m0, m1] = nom.split('-').map(Number), a = simples.findIndex((s) => s.m0 === m0), b = simples.findIndex((s) => s.m1 === m1);
      if (a >= 0 && b > a) noter(nom, this.etapesDe({ m0, m1 }));
    }
    return l;
  }
  trancher(n, sauvegarde) {
    const base = habituel(n, this.taille), l = sauvegarde?.coupes;
    if (Array.isArray(l) && l[0] === 0 && l.every((m, i) => Number.isInteger(m) && m < n && (!i || m > l[i - 1]))) { this.coupes = l; return l.map((m0, i) => ({ m0, m1: (l[i + 1] ?? n) - 1 })); }
    if (n < 24 || sauvegarde?.faites?.length || sauvegarde?.s || sauvegarde?.e) return base;
    const autre = decouper(this.piece, this.taille);
    if (autre.length > base.length * 1.3 || bilan(this.piece, base).nouvelles - bilan(this.piece, autre).nouvelles < n * 0.2) return base;
    this.coupes = autre.map((s) => s.m0);
    return autre;
  }
  relier() {
    const signes = signer(this.piece), memes = new Map(), plages = new Map(), ranger = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
    this.sections.forEach((s, i) => {
      if (s.entier) return;
      s.etapes.forEach((e, j) => {
        const k = [e.mode, e.mains, ...signes.slice(e.m0, e.m1 + 1).map((x) => x[e.mains])].join('|');
        ranger(memes, `${e.vitesse}|${k}`, [i, j]);
        ranger(plages, k, cleRecord(e));
      });
    });
    this.jumelles = new Map();
    for (const l of memes.values()) if (l.length > 1) for (const [i, j] of l) this.jumelles.set(`${i}.${j}`, l);
    this.plages = [...plages.values()].map((l) => [...new Set(l)]).filter((l) => l.length > 1);
  }
  etendre() { for (const c of [...this.faites]) for (const [i, j] of this.jumelles.get(c) ?? []) this.faites.add(`${i}.${j}`); }
  partager(records, b = null) {
    // La synchro remplace la fiche du morceau : la progression doit suivre la nouvelle.
    this.records = records;
    const k = b && cleRecord(b);
    for (const l of this.plages) if (!k || l.includes(k)) reunir(records, k ? [k, ...l.filter((c) => c !== k)] : l);
  }
  freres(s, mains = null) {
    const l = this.sections[s].etapes, e = l.findIndex((x) => (mains ? x.mode === 'attente' && x.mains === mains : x.mode === 'tempo' && x.vitesse === 1));
    return (this.jumelles.get(`${s}.${e}`) ?? []).map(([i]) => i);
  }
  modele(s) {
    if (this.sections[s].entier || this.sections[s].groupe) return null;
    for (const mains of [null, 'D', 'G']) { const [i] = this.freres(s, mains); if (i < s) return { s: i, mains }; }
    return null;
  }
  get nouvelles() { return this.sections.reduce((n, s, i) => n + (s.entier || s.groupe || this.freres(i)[0] < i ? 0 : s.m1 - s.m0 + 1), 0); }
  etape(mode, mains, vitesse, m0, m1, nom, valeurs) { return { mode, mains, vitesse, m0, m1, nom: t(nom, valeurs), court: t(nom.startsWith('Rappel') ? 'Rappel' : mode === 'ecoute' ? 'Écouter' : mode === 'attente' ? (mains === 'DG' ? 'Deux mains' : MAINS[mains]) : vitesse <= 0.6 ? 'Au ralenti' : vitesse < 1 ? 'Presque au tempo' : 'Au tempo') }; }
  convertir(s) {
    const z = this.sections.findIndex((x) => x.entier), l = this.sections[z]?.etapes ?? [], vers = [l.findLastIndex((e) => e.mode === 'attente'), l.findIndex((e) => e.mode === 'tempo' && e.vitesse === 0.8), l.length - 1];
    return { ...s, e: s.s === z ? vers[s.e] : s.e, faites: (Array.isArray(s.faites) ? s.faites : []).map(String).map((c) => (c.startsWith(`${z}.`) ? `${z}.${vers[c.split('.')[1]]}` : c)) };
  }
  get simples() { return this.sections.filter((s) => !s.entier && !s.groupe).length; }
  grouper(a, b) {
    if (this.sections.at(-1).groupe) this.sections.pop();
    const s = { m0: this.sections[a].m0, m1: this.sections[b].m1, groupe: [a, b] };
    s.etapes = this.etapesDe(s);
    return this.sections.push(s) - 1;
  }
  etapesDe({ m0, m1, entier }) {
    const mainsDe = (d) => ['D', 'G'].filter((main) => this.piece.notes.some((n) => n.main === main && n.mesure >= d && n.mesure <= m1)), mains = mainsDe(m0);
    const toutes = mains.length === 2 ? 'DG' : mains[0];
    if (!toutes) return [this.etape('ecoute', 'DG', 1, m0, m1, 'Écouter le passage')];
    const e = [this.etape('ecoute', 'DG', 1, m0, m1, 'Écouter le passage')];
    for (const m of mains) e.push(this.etape('attente', m, 0.6, m0, m1, `${MAINS[m]}, à ton rythme`));
    if (toutes === 'DG') e.push(this.etape('attente', 'DG', 0.6, m0, m1, 'Deux mains, à ton rythme'));
    // Les passages s'enchaînent une seule fois, quand ils sont tous appris : d'abord en les retrouvant sans métronome.
    if (entier) e[e.length - 1] = this.etape('attente', toutes, 0.6, m0, m1, 'Rappel des passages, à ton rythme');
    for (const v of [0.6, 0.8, 1]) e.push(this.etape('tempo', toutes, v, m0, m1, `${MAINS[toutes]} à {v} %`, { v: v * 100 }));
    return e;
  }
  // Étapes comptées dans la progression du morceau. Un ancien enchaînement ne compte que s'il a rapporté des étoiles : personne ne recule.
  get notees() {
    const simples = this.sections.filter((s) => !s.entier && !s.groupe), mains = (m0) => ['D', 'G'].filter((main) => this.piece.notes.some((n) => n.main === main && n.mesure >= m0 && n.mesure <= simples.find((s) => s.m0 === m0).m1)).join('');
    const anciens = simples.slice(1).map((s, i) => ({ mode: 'tempo', mains: mains(simples[i].m0), vitesse: 0.8, m0: simples[i].m0, m1: s.m1 })).filter((e) => etoilesEtape(this.records, e));
    return [...this.sections.filter((s) => !s.groupe).flatMap((s) => s.etapes).filter((e) => e.mode !== 'ecoute'), ...anciens];
  }
  get courante() { return this.sections[this.s].etapes[this.e]; }
  get ralentie() { return this.courante.mode === 'tempo' && this.vitesse < this.courante.vitesse - 0.001; }
  get nom() { const c = this.courante; return this.ralentie ? t(`${MAINS[c.mains]} à {v} %, puis {w} %`, { v: Math.round(this.vitesse * 100), w: Math.round(c.vitesse * 100) }) : c.nom; }
  reprendre() { this.echecs = 0; this.vitesse = this.courante.vitesse; }
  aller(s, e = 0) { this.s = s; this.e = e; this.reprendre(); }
  cle(s, e) { const { groupe, m0, m1 } = this.sections[s]; return `${groupe ? `${m0}-${m1}` : s}.${e}`; }
  reussie(s, e) { const x = this.sections[s].etapes[e]; return this.faites.has(this.cle(s, e)) || (x.mode !== 'ecoute' && etoilesEtape(this.records, x) === 3); }
  // Il faut 3 étoiles pour ouvrir la suivante. L'écoute n'est pas notée : elle ne retient personne.
  ouverte(s, e) { return !e || this.ouvertes.has(this.cle(s, e)) || this.reussie(s, e) || this.dispensee(s, e) || this.sections[s].etapes[e - 1].mode === 'ecoute' || this.sections[s].etapes.some((_, k) => k >= this.avant(s, e) && k < e && this.reussie(s, k)); }
  // Les vitesses lentes sont proposées : dès que les notes sont sues, toutes les vitesses sont ouvertes.
  avant(s, e) { const l = this.sections[s].etapes; return l[e].mode === 'tempo' ? l.findLastIndex((x) => x.mode !== 'tempo') : e - 1; }
  // Tous les passages sont appris : le morceau entier ne redemande pas chaque main seule.
  dispensee(s, e) { const { entier, etapes } = this.sections[s]; return !!entier && etapes[e].mode === 'attente' && this.sections.every((x, i) => x.entier || x.groupe || this.sectionFaite(i)); }
  aFaire(s) { const { etapes } = this.sections[s], rappel = etapes.findLastIndex((x) => x.mode === 'attente'); return Math.max(0, etapes.findIndex((_, e) => !this.faites.has(this.cle(s, e)) && (e === rappel || !this.dispensee(s, e)))); }
  sectionFaite(s) { return this.sections[s].etapes.every((_, e) => this.faites.has(this.cle(s, e))); }
  suivante() {
    const { etapes, groupe } = this.sections[this.s], apres = groupe ? groupe[1] + 1 : this.s + 1;
    const acquise = (e) => { const c = this.cle(this.s, e); return this.jumelles.has(c) && this.faites.has(c); }, ouverte = (s) => this.sections[s].etapes.findIndex((_, e) => !this.faites.has(this.cle(s, e)));
    const rappel = etapes.findLastIndex((x) => x.mode === 'attente');
    let e = this.e + 1;
    while (e < etapes.length && (acquise(e) || (e < rappel && this.dispensee(this.s, e)))) e++;
    let s = apres;
    while (this.sections[s] && !this.sections[s].groupe && !this.sections[s].entier && ouverte(s) < 0) s++;
    if (this.e + 1 < etapes.length) this.aller(this.s, etapes.every((_, k) => k <= this.e || this.faites.has(this.cle(this.s, k))) ? this.e + 1 : e);
    else if (this.sections[s] && !this.sections[s].groupe) this.aller(s, Math.max(0, ouverte(s)));
    else return false;
    return true;
  }
  valider() {
    const c = this.courante;
    this.sections[this.s].etapes.forEach((x, e) => { if (e < this.e && x.m0 === c.m0 && (x.mode === 'ecoute' || [...x.mains].every((m) => c.mains.includes(m)) && (x.mode === 'attente' || c.mode === 'tempo'))) this.faites.add(this.cle(this.s, e)); });
    this.faites.add(this.cle(this.s, this.e));
    const { groupe, entier } = this.sections[this.s], [a, b] = groupe ?? [0, entier ? this.simples - 1 : -1];
    for (let s = a; s <= b; s++) this.sections[s].etapes.forEach((x, e) => { if (x.m0 >= c.m0 && (x.mode === 'ecoute' || (c.mode !== 'ecoute' && [...x.mains].every((m) => c.mains.includes(m)) && (x.mode === 'attente' || (c.mode === 'tempo' && x.vitesse <= c.vitesse))))) this.faites.add(this.cle(s, e)); });
    this.etendre();
    return this.suivante();
  }
  // Trois essais difficiles : une vitesse plus lente, à prendre ou à laisser.
  get proposee() { return this.courante.mode === 'tempo' && this.echecs >= 3 && this.vitesse > 0.4 ? Math.round((this.vitesse - (this.vitesse > 0.6 ? 0.2 : 0.1)) * 100) / 100 : null; }
  ralentir(v) { this.vitesse = v; this.echecs = 0; }
  juger(b) {
    this.remonte = false;
    const c = this.courante;
    const etoiles = etoilesDe(b), reussi = b.mode === 'ecoute' || etoiles === 3;
    const jouee = b.mode === 'tempo' ? b.vitesse : this.vitesse;
    if (reussi && jouee < c.vitesse - 0.001) {
      this.reprendre();
      this.remonte = true;
      return { type: 'reussi', texte: t('Réussi. On remonte à {v} %.', { v: Math.round(this.vitesse * 100) }) };
    }
    if (b.mode === 'ecoute') return this.valider() ? { type: 'ecoute', texte: t('À toi.') } : { type: 'termine', texte: t('Morceau terminé, bravo.') };
    if (reussi) return this.valider() ? { type: 'reussi', texte: t('Réussi.') } : { type: 'termine', texte: t('Morceau terminé, bravo.') };
    if (etoiles < 2) this.echecs++;
    return { type: 'encore', texte: b.notesPct >= REUSSITE ? t('Les notes y sont. Reste le rythme.') : '' };
  }
  sauver() { return { v: 2, taille: this.taille, s: this.s, e: this.e, groupe: this.sections[this.s].groupe, ...(this.coupes && { coupes: this.coupes }), faites: [...this.faites], ouvertes: [...this.ouvertes] }; }
}
