import { Suivi, Allure, Jugement } from './suivi.js';

const FENETRE = 0.25;
const JUSTE = 0.09;
const AVANCE = 0.15;
const GARDE = 1000;
const REBOND = 350;
const DOUBLE = 0.25;
const POIDS_FAUSSE = 0.5;
const POIDS_DECALEE = 0.7;

const mediane = (l) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[t.length >> 1] : 0; };

export class Moteur extends EventTarget {
  constructor(son) {
    super();
    this.son = son;
    this.actif = false;
    this.latence = 0;
    this.r = { mode: 'attente', mains: 'DG', m0: 0, m1: 0, vitesse: 0.7, metronome: true, accompagnement: true, micro: false, battue: false };
  }
  emettre(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  charger(piece) { this.arreter(); this.piece = piece; }

  preparer() {
    const { mode, mains, m0, m1 } = this.r;
    const accompagnement = this.r.accompagnement && !this.r.micro;
    const dans = this.piece.notes.filter((n) => n.mesure >= m0 && n.mesure <= m1);
    const mienne = (n) => mains.includes(n.main);
    this.attendues = mode === 'ecoute' ? [] : dans.filter(mienne).map((note) => ({ note, etat: null }));
    this.autres = mode === 'live' ? [] : dans.filter((n) => (mode === 'ecoute' ? mienne(n) || (mains === 'DG' && accompagnement) : accompagnement && !mienne(n)));
    this.etapes = [];
    for (const a of this.attendues) {
      let e = this.etapes.at(-1);
      if (!e || e.q !== a.note.q) this.etapes.push((e = { q: a.note.q, mesure: a.note.mesure, pitches: new Map(), notes: [] }));
      if (!e.pitches.has(a.note.p)) e.pitches.set(a.note.p, []);
      e.pitches.get(a.note.p).push(a);
      e.notes.push(a.note);
    }
    this.hauteurs = [...new Set(this.attendues.map((a) => a.note.p))];
    this.q0 = this.piece.mesures[m0].q0;
    this.q1 = this.piece.mesures[m1].q1;
    this.fausses = [];
    this.touchees = new Map();
    this.frappes = new Map();
    this.ecarts = this.mesurerEcarts();
    this.hesitations = [];
    this.file = [];
    this.tete = 0;
    this.prochaine = 0;
  }

  // Touche qui rebondit, ou bruit de mécanique pris pour une frappe au micro : trop près de la précédente pour être la note répétée suivante.
  mesurerEcarts() {
    const { temps } = this.piece, ecarts = new Map(), avant = new Map();
    for (const { q, pitches } of this.etapes) for (const p of pitches.keys()) {
      if (avant.has(p)) ecarts.set(p, Math.min(ecarts.get(p) ?? DOUBLE, 0.4 * (temps.sec(q) - temps.sec(avant.get(p)))));
      avant.set(p, q);
    }
    return ecarts;
  }
  double(p, tPerf) {
    if (tPerf - (this.frappes.get(p) ?? -Infinity) < 1000 * (this.ecarts.get(p) ?? 0)) return true;
    this.frappes.set(p, tPerf);
    return false;
  }

  async demarrer(joue = null) {
    this.arreter();
    const jeton = (this.jeton = Symbol());
    if (this.r.mode !== 'live') await this.son.pret();
    if (jeton !== this.jeton) return;
    this.preparer();
    if (this.r.mode !== 'ecoute' && !this.etapes.length) return this.emettre('impossible', 'Aucune note pour cette main dans ces mesures.');
    this.actif = true;
    this.emettre('depart', {});
    this.battreMesure();
    if (this.r.mode === 'live') return this.demarrerLive();
    if (this.r.mode === 'attente') this.demarrerAttente(joue); else this.demarrerTemps();
    this.elans = this.r.mode === 'attente' ? 0 : 5;
    this.horloge = setInterval(() => this.battre(), 15);
  }
  arreter() {
    this.jeton = this.pause = null;
    clearInterval(this.horloge);
    clearInterval(this.pouls);
    this.pouls = null;
    if (this.actif) this.son.silence();
    this.actif = false;
  }
  duree(n) { return Math.max(0.08, (this.piece.temps.sec(n.fin) - this.piece.temps.sec(n.q)) / this.r.vitesse); }
  ajouter(note, t) { this.file.push({ t, note, fort: false }); }
  envoyer({ t, note, fort }, maintenant) {
    const quand = Math.max(t, maintenant);
    if (note) this.son.jouer(note.p, note.main === 'A' ? 0.45 : 0.62, quand, this.duree(note)); else this.son.clic(quand, fort);
  }
  // Écran encore en train de se mettre en place : la première note serait en retard sur les tuiles, on reprend le départ.
  repartir(t) {
    if (!this.elans || !(this.file[0]?.t < t)) return;
    this.elans--;
    this.file = [];
    this.tete = 0;
    this.demarrerTemps();
  }
  battre() {
    const t = this.son.maintenant;
    this.repartir(t);
    if (t > this.debut || this.file[0]?.t < t + AVANCE) this.elans = 0;
    const { file } = this;
    if (file.length) {
      while (this.tete < file.length && file[this.tete].t < t + AVANCE) this.envoyer(file[this.tete++], t);
      if (this.tete === file.length) { file.length = 0; this.tete = 0; }
    }
    if (this.r.mode === 'attente') { this.verifierAccord(); this.patienter(); this.arriver(); } else this.suivreTemps();
  }

  get heure() { return this.son.entendu(performance.now()) - this.latence; }
  demarrerAttente(joue) {
    this.i = -1;
    this.anticipees = new Set();
    this.instants = [];
    this.repere = this.elan = this.arrivee = null;
    this.allure = new Allure();
    if (joue === null) this.programmer(this.q0, this.etapes[0].q, this.son.maintenant + 0.1, true);
    this.avancer();
  }
  programmer(de, a, depart, debut) {
    const { temps } = this.piece, duree = (q) => (temps.sec(q) - temps.sec(de)) / this.r.vitesse;
    const { autres } = this, entre = [];
    this.elan = { q: de, t: depart, ecart: 0, du: performance.now() };
    let bas = 0, haut = autres.length;
    while (bas < haut) {
      const m = (bas + haut) >> 1;
      if (autres[m].q < de - 1e-6) bas = m + 1; else haut = m;
    }
    while (bas < autres.length && autres[bas].q < a - 1e-6) entre.push(autres[bas++]);
    if (this.tete) { this.file.splice(0, this.tete); this.tete = 0; }
    for (const n of entre) this.ajouter(n, depart + duree(n.q));
    this.file.sort((x, y) => x.t - y.t);
    this.repere = entre.some((n) => debut || n.q > de + 1e-6) ? { t: depart, q: de, du: depart + duree(a), marge: Math.max(0.12, Math.min(0.3, 0.3 * duree(a))) } : null;
  }
  get prete() { return !this.repere || this.heure >= this.repere.du - this.repere.marge; }
  avancer() {
    this.i++;
    this.lachees = new Map();
    this.faites = new Set();
    this.enAvance = new Set();
    this.ouverte = this.prete;
    const e = this.etapes[this.i];
    if (!e) return this.repere ? this.emettre('etape', { notes: [], q: this.q1, patience: true }) : this.terminer(this.bilanAttente());
    for (const p of this.anticipees) if (e.pitches.has(p)) this.enAvance.add(p);
    this.anticipees = new Set();
    this.signalerEtape();
    this.arriver();
    if (this.ouverte) this.reprendre();
  }
  reprendre() {
    const e = this.etapes[this.i], tenues = [...this.enAvance];
    this.enAvance.clear();
    if (!tenues.length) return;
    for (const p of tenues) { this.faites.add(p); this.noter(e, p); }
    this.verifierFin();
  }
  patienter() {
    if (this.ouverte && this.etapes[this.i]) return;
    if (!this.etapes[this.i]) { if (this.heure >= this.repere.du) this.terminer(this.bilanAttente()); return; }
    if (!this.prete) return;
    this.ouverte = true;
    this.signalerEtape();
    this.reprendre();
  }
  toucher(p, notes) { this.touchees.set(p, { fin: Math.max(...notes.map((n) => n.fin)), quand: performance.now(), reste: 2 }); }
  rebond(p) { return performance.now() - (this.touchees.get(p)?.quand ?? -Infinity) < REBOND; }
  rejouee(p) {
    const n = this.touchees.get(p);
    if (!n?.reste || !(this.position() < n.fin - 0.02 || this.rebond(p))) return false;
    n.reste--;
    return true;
  }
  noter(e, p) { this.toucher(p, e.pitches.get(p).map((a) => a.note)); for (const a of e.pitches.get(p)) if (!a.etat) { a.etat = 'juste'; this.emettre('verdict', { note: a.note, etat: 'juste' }); } }
  signalerEtape() {
    const e = this.etapes[this.i], notes = e.notes.filter((n) => !this.faites.has(n.p));
    this.emettre('etape', { notes, q: e.q, patience: !this.ouverte });
    if (this.arrivee === this.i) this.emettre('courante', notes);
  }
  arriver() {
    const e = this.etapes[this.i];
    if (!this.actif || !e || this.arrivee === this.i || this.position() < e.q - 0.02) return;
    this.arrivee = this.i;
    this.emettre('courante', e.notes.filter((n) => !this.faites.has(n.p)));
  }
  verifierAccord() {
    const t = performance.now();
    let change = false;
    for (const [p, quand] of this.lachees) if (t - quand > GARDE) { this.lachees.delete(p); this.faites.delete(p); change = true; }
    if (change) this.signalerEtape();
  }
  verifierFin() {
    const e = this.etapes[this.i];
    if (this.faites.size < e.pitches.size) return this.signalerEtape();
    const maintenant = performance.now(), vue = this.position(), du = this.repere?.du;
    this.instants.push(maintenant);
    this.allure.avancer(this.piece.temps.sec(e.q), maintenant);
    this.programmer(e.q, this.etapes[this.i + 1]?.q ?? this.q1, du !== undefined && this.heure - du < 0.15 ? du : this.son.maintenant);
    this.elan.ecart = vue - e.q;
    this.avancer();
  }
  bilanAttente() {
    const { temps } = this.piece;
    const rapports = [];
    for (let i = 1; i < this.etapes.length; i++) {
      const prevu = (temps.sec(this.etapes[i].q) - temps.sec(this.etapes[i - 1].q)) * 1000;
      const reel = this.instants[i] - this.instants[i - 1];
      rapports.push({ mesure: this.etapes[i].mesure, prevu, reel, r: reel / prevu });
    }
    const allure = mediane(rapports.map((x) => x.r));
    this.hesitations = rapports.filter((x) => x.r > 2 * allure && x.reel - x.prevu * allure > 500).map((x) => x.mesure);
    return this.bilan({ allure });
  }

  demarrerLive() {
    this.suivi = new Suivi(this.etapes);
    this.allure = new Allure();
    this.i = 0;
    this.touche = null;
    this.lancee = false;
    this.vues = new Set();
    this.jugement = new Jugement(this.etapes);
    this.fini = false;
    this.emettre('etape', { notes: this.etapes[0].notes, q: this.etapes[0].q });
  }
  jouerLive(p, tPerf) {
    const { i, juste, saut } = this.suivi.note(p, tPerf);
    this.jugement.noter(p);
    if (i !== this.i || this.touche === null) {
      const vue = this.touche === null || saut ? null : this.positionLive();
      if (saut) this.allure.raz();
      this.vues = new Set();
      this.i = i;
      this.touche = tPerf;
      this.ecart = vue === null || Math.abs(vue - this.etapes[i].q) > 1.5 ? 0 : vue - this.etapes[i].q;
      this.allure.avancer(this.piece.temps.sec(this.etapes[i].q), tPerf);
      this.emettre('etape', { notes: this.etapes[i].notes, q: this.etapes[i].q });
    }
    if (juste) this.lancee = true;
    this.vues.add(p);
    if (i === this.etapes.length - 1 && i > 7 && !this.fini && [...this.etapes[i].pitches.keys()].every((x) => this.vues.has(x))) { this.fini = true; this.emettre('terminus', {}); }
    if (i < this.etapes.length / 2) this.fini = false;
    this.emettre('jugement', this.jugementLive(true));
    return juste || null;
  }
  // shortcut: tout est relu à chaque note, à limiter aux dernières si une prise dépasse une dizaine de milliers de notes.
  jugementLive(enCours) {
    return [...this.jugement.lire(enCours)].map(([j, { vues, fausses }]) => {
      const e = this.etapes[j], { tolerees } = this.piece.mesures[e.mesure], l = [...e.pitches];
      return { mesure: e.mesure, justes: l.filter(([p]) => vues.has(p)).flatMap(([, x]) => x), manquees: l.filter(([p]) => !vues.has(p)).flatMap(([, x]) => x), fausses: this.r.micro ? 0 : fausses.filter((p) => !tolerees.has(p)).length };
    });
  }
  jugerLive() {
    for (const { mesure, justes, manquees, fausses } of this.jugementLive()) {
      for (const x of justes) x.etat = 'juste';
      for (const x of manquees) x.etat = 'manquee';
      for (let k = 0; k < fausses; k++) this.fausses.push(mesure);
    }
  }
  positionLive() {
    const { temps } = this.piece;
    const q = this.etapes[this.i].q, suivant = this.etapes[this.i + 1]?.q ?? this.q1;
    if (!this.lancee) return q;
    const dt = Math.max(0, performance.now() - this.touche), reste = (this.ecart || 0) * Math.exp(-dt / 90);
    // Une seule note ne donne pas encore l'allure : on part au tempo écrit, et on attend à la note suivante.
    return Math.max(this.q0, reste + Math.min(temps.q(temps.sec(q) + (dt / 1000) * (this.allure.v ?? 1)), suivant));
  }

  demarrerTemps(k = this.r.m0) {
    const { temps, mesures } = this.piece;
    const { vitesse, mode, m0 } = this.r;
    if (k === m0) this.lente = vitesse;
    const m = mesures[k];
    const pleine = (m.chiffrage.n * 4) / m.chiffrage.d;
    const pas = this.pas(m);
    const levee = k === 0 && m.q1 - m.q0 < pleine - 1e-6 ? pleine - (m.q1 - m.q0) : 0;
    const decompte = mode === 'tempo' ? pleine + levee : 0;
    const parQ = 60 / temps.bpm(m.q0) / vitesse;
    this.premiere = k;
    this.qDebut = k === m0 ? -1 : m.q0 - 1e-6;
    this.battues = Math.ceil(decompte / pas - 1e-6);
    this.debut = this.son.maintenant + 0.25 + decompte * parQ;
    this.t0 = this.debut - (temps.sec(m.q0) - temps.sec(this.q0)) / vitesse;
    for (let q = 0; q < decompte - 1e-6; q += pas) this.cliquer(this.debut - (decompte - q) * parQ, Math.abs(q % pleine) < 1e-6);
    this.garnir(this.qDebut);
    const rang = (l, q) => { const i = l.findIndex((x) => q(x) > this.qDebut); return i < 0 ? l.length : i; };
    this.prochaine = rang(this.attendues, (a) => a.note.q);
    this.iEtape = this.iVue = rang(this.etapes, (e) => e.q) - 1;
  }
  // Le tempo s'arrête net ; la reprise se fait au début de la mesure en cours, après un décompte.
  suspendre() {
    if (!this.actif || this.pause) return;
    const maintenant = performance.now(), k = this.r.mode === 'tempo' ? this.piece.mesures.findIndex((m, i) => i >= this.r.m0 && (this.position() < m.q1 || i === this.r.m1)) : null;
    this.pause = { maintenant, k, t: this.son.entendu(maintenant), file: this.file, debut: k === null ? 0 : maintenant + 1000 * (this.quand(this.piece.mesures[k].q0) - this.son.entendu(maintenant)) };
    clearInterval(this.horloge);
    clearInterval(this.pouls);
    this.file = [];
    this.tete = 0;
    this.son.silence();
  }
  // Rend, au tempo, l'ancien début de la mesure reprise et le décalage, en millisecondes.
  reprendreJeu() {
    this.elans = 0;
    const { maintenant, k, debut, t, file } = this.pause, dt = performance.now() - maintenant;
    this.pause = null;
    this.horloge = this.r.mode === 'live' ? null : setInterval(() => this.battre(), 15);
    this.battreMesure();
    // Sans tempo à tenir, tout reprend où le son s'est tu : l'horloge et les notes à venir glissent de la durée de la pause.
    if (this.r.mode === 'ecoute' || this.r.mode === 'attente') {
      const saut = this.son.entendu(performance.now()) + 0.25 - t;
      this.file = file.filter((x) => x.t > t).map((x) => ({ ...x, t: x.t + saut }));
      if (this.r.mode === 'ecoute') { this.t0 += saut; this.debut += saut; this.tFin += saut; }
      if (this.elan) this.elan.t += saut;
      if (this.repere) { this.repere.t += saut; this.repere.du += saut; }
    }
    if (k === null) { this.instants = this.instants?.map((t) => t + dt); return null; }
    const { q0 } = this.piece.mesures[k];
    for (const a of this.attendues) if (a.note.q >= q0 - 1e-6) { a.etat = null; delete a.ecart; }
    this.fausses = this.fausses.filter((m) => m < k);
    this.touchees.clear();
    this.demarrerTemps(k);
    const ici = performance.now();
    return { q0, debut, decalage: ici + 1000 * (this.debut - this.son.entendu(ici)) - debut };
  }
  get libre() { return this.r.mode === 'live' || this.r.mode === 'attente'; }
  battreMesure() {
    clearInterval(this.pouls);
    this.pouls = null;
    if (!this.actif || !this.libre || !this.r.battue || this.r.micro) return;
    this.battue = { t: this.son.maintenant + 0.12, n: 0, cale: this.r.mode === 'live' ? this.touche !== null && this.touche !== undefined : !!this.ouverte };
    this.pouls = setInterval(() => this.pulser(), 25);
    this.pulser();
  }
  pulser() {
    if (!this.actif) return clearInterval(this.pouls);
    const b = this.battue, t = this.son.maintenant;
    if (b.t < t - 0.5) b.t = t;
    while (b.t < t + AVANCE) {
      const m = this.piece.mesures[this.etapes[Math.min(this.i ?? 0, this.etapes.length - 1)].mesure], pas = this.pas(m), temps = Math.max(1, Math.round((m.chiffrage.n * 4) / m.chiffrage.d / pas));
      this.son.clic(Math.max(b.t, t), b.n % temps === 0);
      b.n = (b.n + 1) % temps;
      b.periode = (pas * 60) / this.piece.temps.bpm(m.q0) / this.r.vitesse;
      b.t += b.periode;
    }
  }
  regler(metronome) {
    if (this.libre) { this.r.battue = metronome; return this.battreMesure(); }
    this.r.metronome = metronome;
    if (!this.actif) return;
    const t = this.son.maintenant + AVANCE, { temps } = this.piece;
    this.file = this.file.slice(this.tete).filter((x) => !x.note && x.t < this.debut - 1e-6);
    this.tete = 0;
    this.garnir(t < this.debut ? this.qDebut : temps.q(temps.sec(this.q0) + (t - this.t0) * this.r.vitesse));
  }
  cliquer(t, fort) { this.file.push({ t, note: null, fort }); }
  garnir(depuis) {
    const { mesures } = this.piece, { m0, m1 } = this.r;
    if (this.r.metronome) for (let k = m0; k <= m1; k++) {
      const x = mesures[k], p = this.pas(x), long = (x.chiffrage.n * 4) / x.chiffrage.d, manque = k === 0 && x.q1 - x.q0 < long ? long - (x.q1 - x.q0) : 0;
      for (let q = Math.ceil(manque / p - 1e-6) * p; x.q0 + q - manque < x.q1 - 1e-6; q += p) if (!this.r.micro && x.q0 + q - manque > depuis) this.cliquer(this.quand(x.q0 + q - manque), q === 0);
    }
    for (const n of this.autres) if (n.q > depuis) this.ajouter(n, this.quand(n.q));
    this.file.sort((a, b) => a.t - b.t);
    for (const a of this.attendues) if (!a.etat) a.t = this.quand(a.note.q);
    this.tFin = this.quand(this.q1);
  }
  changerVitesse(v) {
    if (this.r.mode === 'attente' || !this.actif) { this.r.vitesse = v; return true; }
    const { temps } = this.piece, t = this.son.entendu(performance.now()), s = (t - this.t0) * this.r.vitesse;
    if (this.r.mode === 'live' || t <= this.debut) return false;
    const envoye = temps.q(temps.sec(this.q0) + (this.son.maintenant + AVANCE - this.t0) * this.r.vitesse);
    this.r.vitesse = v;
    this.lente = Math.min(this.lente, v);
    this.t0 = t - s / v;
    this.file = [];
    this.tete = 0;
    this.garnir(envoye);
    return true;
  }
  tropTot(tPerf) { return this.actif && (!!this.pause || (this.r.mode === 'tempo' && this.son.entendu(tPerf) - this.latence < this.debut - FENETRE)); }
  get decompte() {
    if (!this.actif || this.pause || this.r.mode !== 'tempo') return 0;
    const s = this.debut - this.son.entendu(performance.now());
    return s > 0 ? Math.min(this.battues, Math.ceil(s / this.parTemps - 0.02)) : 0;
  }
  get parTemps() { const m = this.piece.mesures[this.premiere]; return (this.pas(m) * 60) / this.piece.temps.bpm(m.q0) / this.r.vitesse; }
  pas(m) { const { n, d } = m.chiffrage; return d >= 8 && n % 3 === 0 && n > 3 ? 12 / d : 4 / d; }
  quand(q) { const { temps } = this.piece; return this.t0 + (temps.sec(q) - temps.sec(this.q0)) / this.r.vitesse; }
  position() {
    if (!this.actif) return null;
    if (this.r.mode === 'live') return this.positionLive();
    this.repartir(this.son.maintenant);
    const { temps } = this.piece;
    if (this.r.mode === 'attente') {
      const cible = this.etapes[this.i]?.q ?? this.q1, t = performance.now(), { elan } = this;
      if (!elan) return cible;
      const v = this.repere ? this.r.vitesse : Math.max(this.r.vitesse, this.allure.v || 0), dt = t - elan.du;
      return Math.min(cible, temps.q(temps.sec(elan.q) + Math.max(0, (this.pause?.t ?? this.son.entendu(t)) - elan.t) * v) + (dt < 600 ? elan.ecart * Math.exp(-dt / 90) : 0));
    }
    const s = ((this.pause?.t ?? this.son.entendu(performance.now())) - this.t0) * this.r.vitesse;
    return s < 0 ? this.q0 + (s * temps.bpm(this.q0)) / 60 : Math.min(this.q1, temps.q(temps.sec(this.q0) + s));
  }
  suivreTemps() {
    const t = this.son.entendu(performance.now()) - this.latence;
    while (this.prochaine < this.attendues.length && this.attendues[this.prochaine].t + FENETRE < t) {
      const a = this.attendues[this.prochaine++];
      if (!a.etat) { a.etat = 'manquee'; this.emettre('verdict', { note: a.note, etat: 'manquee' }); }
    }
    const rang = (k, marge) => { while (k + 1 < this.etapes.length && this.quand(this.etapes[k + 1].q) - marge < t) k++; return k; };
    const i = rang(this.iEtape, 0.3), vue = Math.max(0, rang(this.iVue, 0));
    if (i !== this.iEtape) { this.iEtape = i; this.emettre('etape', { notes: this.etapes[i].notes, q: this.etapes[i].q }); }
    if (vue !== this.iVue && this.etapes[vue]) { this.iVue = vue; this.emettre('courante', [...this.etapes[vue].pitches.values()].flat().filter((x) => !x.etat).map((x) => x.note)); }
    if (t > this.tFin + (this.r.mode === 'tempo' ? FENETRE : 0)) this.terminer(this.bilanTempo());
  }
  bilanTempo() {
    const ecarts = this.attendues.filter((a) => a.ecart !== undefined).map((a) => a.ecart);
    return this.bilan({ decalage: mediane(ecarts), enRythme: this.attendues.filter((a) => a.etat === 'juste').length });
  }

  get voulues() {
    if (!this.actif) return [];
    if (this.r.mode === 'attente') return [...(this.etapes[this.i]?.pitches.keys() ?? [])].filter((p) => !this.faites.has(p));
    if (this.r.mode !== 'tempo') return [];
    const t = this.son.entendu(performance.now()) - this.latence;
    return this.ouvertes(t, FENETRE + 0.1).map((a) => a.note.p);
  }
  get presentes() {
    if (this.r.mode === 'attente') return [...this.faites];
    if (this.r.mode !== 'tempo') return [];
    const t = this.son.entendu(performance.now()) - this.latence;
    return this.attendues.filter((a) => a.etat && Math.abs(a.t - t) < FENETRE + 0.1).map((a) => a.note.p);
  }
  ouvertes(t, marge) {
    const l = [];
    for (let k = this.prochaine; k < this.attendues.length; k++) {
      const a = this.attendues[k];
      if (a.etat) continue;
      if (a.t - t >= marge) break;
      if (Math.abs(a.t - t) < marge) l.push(a);
    }
    return l;
  }
  proches(classe) {
    const de = (l) => l.filter((p) => p % 12 === classe);
    if ((!this.actif && !(this.r.mode === 'tempo' && this.attendues)) || this.r.mode === 'ecoute') return [];
    if (this.r.mode === 'attente') {
      for (const l of [this.voulues, this.faites, this.faites.size ? this.etapes[this.i + 1]?.pitches.keys() ?? [] : []].map((x) => de([...x]))) if (l.length) return l;
      return [];
    }
    if (this.r.mode === 'tempo') {
      const t = this.son.entendu(performance.now()) - this.latence;
      const tri = (x) => x.filter((a) => a.note.p % 12 === classe).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t));
      let l = this.actif ? tri(this.ouvertes(t, FENETRE)) : [];
      if (!l.length) l = tri(this.attendues);
      return l.length ? [...new Set(l.filter((a) => a.note.q === l[0].note.q).map((a) => a.note.p))] : [];
    }
    const j0 = this.touche === null ? 0 : this.i;
    for (let j = j0; j < Math.min(this.etapes.length, j0 + 4); j++) {
      const l = de([...this.etapes[j].pitches.keys()]).filter((p) => j !== this.i || !this.vues.has(p));
      if (l.length) return l;
    }
    return [];
  }
  jouer(p, tPerf) {
    if (!this.actif || this.pause || this.r.mode === 'ecoute' || this.double(p, tPerf)) return null;
    if (this.pouls && !this.battue.cale) { this.battue.cale = true; this.battue.n = 1; this.battue.t = this.son.maintenant + (this.battue.periode ?? 0.5); }
    if (this.r.mode === 'live') return this.jouerLive(p, tPerf);
    return this.r.mode === 'attente' ? this.jouerAttente(p) : this.jouerTempo(p, tPerf);
  }
  relacher(p) {
    if (!this.actif || this.r.mode !== 'attente') return;
    this.enAvance.delete(p);
    if (this.faites.has(p)) this.lachees.set(p, performance.now());
  }
  jouerAttente(p) {
    const e = this.etapes[this.i];
    if (!e) return null;
    if (e.pitches.has(p) && !this.ouverte && !this.prete) {
      this.enAvance.add(p);
      if (!this.rebond(p)) this.emettre('patience', {});
      return null;
    }
    if (e.pitches.has(p)) {
      this.ouverte = true;
      this.lachees.delete(p);
      if (!this.faites.has(p)) { this.faites.add(p); this.noter(e, p); this.verifierFin(); }
      return true;
    }
    if (!this.ouverte && !this.prete && this.etapes.slice(this.i, this.i + 4).some((x) => x.pitches.has(p))) { if (!this.rebond(p)) this.emettre('patience', {}); return null; }
    if (this.etapes[this.i + 1]?.pitches.has(p) && this.faites.size) { this.anticipees.add(p); return true; }
    if (this.rejouee(p)) return true;
    return this.compterFausse(p, e.mesure, [...e.pitches.keys()].filter((q) => !this.faites.has(q)));
  }
  compterFausse(p, mesure, attendues) {
    if (this.piece.mesures[mesure].tolerees.has(p)) return true;
    this.fausses.push(mesure);
    this.emettre('fausse', { p, attendues });
    return false;
  }
  get justesse() { return Math.min(0.15, JUSTE / Math.min(1, this.r.vitesse)); }
  rattraper(p, t) {
    for (let k = this.prochaine - 1; k >= Math.max(0, this.prochaine - 64); k--) {
      const a = this.attendues[k];
      if (a.note.p !== p || a.etat !== 'manquee' || t >= this.quand(a.note.fin)) continue;
      const l = this.attendues.filter((x) => x.note.p === p && x.note.q === a.note.q && x.etat === 'manquee');
      this.toucher(p, l.map((x) => x.note));
      for (const x of l) { x.etat = 'retard'; this.emettre('verdict', { note: x.note, etat: 'retard' }); }
      return true;
    }
    return false;
  }
  jouerTempo(p, tPerf) {
    const t = this.son.entendu(tPerf) - this.latence, { justesse } = this;
    let choix = null, premiere = null;
    for (let k = this.prochaine; k < this.attendues.length; k++) {
      const a = this.attendues[k];
      if (a.t > t + FENETRE) break;
      if (a.etat || a.note.p !== p || a.t < t - FENETRE) continue;
      premiere ??= a;
      if (!choix || Math.abs(a.t - t) < Math.abs(choix.t - t)) choix = a;
    }
    if (choix && Math.abs(choix.t - t) > justesse) choix = premiere;
    if (!choix) {
      if (t < this.debut - FENETRE) return null;
      if (this.rattraper(p, t) || this.rejouee(p)) return true;
      const q = this.position();
      const k = this.piece.mesures.findIndex((m) => q < m.q1);
      return this.compterFausse(p, Math.max(this.r.m0, Math.min(k < 0 ? this.r.m1 : k, this.r.m1)));
    }
    this.toucher(p, [choix.note]);
    for (let k = this.prochaine; k < this.attendues.length && this.attendues[k].note.q <= choix.note.q; k++) {
      const a = this.attendues[k];
      if (a.etat || a.note.p !== p || a.note.q !== choix.note.q) continue;
      a.ecart = t - a.t;
      a.etat = Math.abs(a.ecart) <= justesse ? 'juste' : a.ecart < 0 ? 'avance' : 'retard';
      this.emettre('verdict', { note: a.note, etat: a.etat });
    }
    return true;
  }

  bilan(plus) {
    const { mode, mains, m0, m1 } = this.r, vitesse = mode === 'tempo' ? this.lente : this.r.vitesse;
    const parMesure = {};
    const de = (k) => (parMesure[k] ??= { n: 0, err: 0 });
    for (const a of this.attendues) {
      const m = de(a.note.mesure);
      m.n++;
      if (a.etat === 'manquee' || !a.etat) m.err++;
      else if (a.etat !== 'juste') m.err += 0.3;
    }
    for (const k of this.fausses) de(k).err += POIDS_FAUSSE;
    for (const k of this.hesitations) de(k).err += 0.5;
    const total = this.attendues.length;
    const manquees = this.attendues.filter((a) => a.etat === 'manquee' || !a.etat).length;
    const trouvees = total - manquees, justes = this.attendues.filter((a) => a.etat === 'juste').length, base = total + this.fausses.length * POIDS_FAUSSE;
    return {
      mode, mains, m0, m1, vitesse, total, trouvees, manquees, fausses: this.fausses.length, hesitations: this.hesitations.length, parMesure,
      notesPct: total ? Math.round((100 * trouvees) / base) : 100,
      note: total ? Math.round((100 * (justes + (trouvees - justes) * POIDS_DECALEE)) / base) : 100,
      rythmePct: mode === 'tempo' ? Math.round((100 * plus.enRythme) / Math.max(1, trouvees)) : null,
      ...plus,
    };
  }
  terminer(bilan) {
    clearInterval(this.horloge);
    const t = this.son.maintenant;
    if (this.r.mode === 'attente') for (let k = this.tete; k < this.file.length; k++) if (this.file[k].t < t + AVANCE) this.envoyer(this.file[k], t);
    this.file = [];
    this.tete = 0;
    this.actif = false;
    this.jeton = null;
    this.emettre('fin', bilan);
  }
}
