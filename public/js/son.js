import { jouerTimbre } from './timbres.js';

const GRAVES = { chaud: 4, feutre: 5, piano: 1, ancien: 1, nappe: 4, electrique: 5, wurli: 1, boite: 4 };
const force = (v) => 0.15 + 0.85 * v ** 1.6;
const egaliser = (id, p, v) => (1.15 * force(v) / Math.max(0.05, v) ** 1.25) * 10 ** (((GRAVES[id] ?? 0) * Math.max(0, (60 - p) / 24) ** 2 - (p >= 66 ? 2 : 0)) / 20);

const ADOUCI = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 1024 - 2, a = Math.abs(x); return a < 0.85 ? x : Math.sign(x) * (0.85 + 0.15 * Math.tanh((a - 0.85) / 0.15)); });

const BASES = { C: 0, 'D#': 3, 'F#': 6, A: 9 };

export class Son {
  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.maitre = this.ctx.createGain();
    const limite = this.ctx.createDynamicsCompressor(), moitie = this.ctx.createGain(), plafond = this.ctx.createWaveShaper();
    moitie.gain.value = 0.5;
    plafond.curve = ADOUCI;
    this.maitre.connect(limite).connect(moitie).connect(plafond).connect(this.ctx.destination);
    this.metronome = this.ctx.createGain();
    this.metronome.connect(moitie);
    this.force = 1;
    this.volume(0.8);
    this.echantillons = [];
    this.voix = new Set();
    this.tenues = new Map();
    this.pedaleBas = false;
    this.sortie = null;
    this.timbre = 'reel';
    this.chargement = new Promise((ok) => { this.lancerChargement = ok; }).then(() => this.charger());
  }
  volume(v) { this.niveau = v; this.maitre.gain.value = v * 1.4; this.metronome.gain.value = v * this.force; }
  volumeMetronome(v) { this.force = v; this.volume(this.niveau); }
  async charger(noms = [], essai = 0) {
    if (!essai) for (let o = 0; o <= 8; o++) for (const [n, d] of Object.entries(BASES)) {
      const p = 12 * (o + 1) + d;
      if (p >= 21 && p <= 108) noms.push([n + o, p]);
    }
    const graves = new OfflineAudioContext(2, 1, 32000);
    const manquent = await Promise.all(noms.map(async ([nom, p]) => { try {
      const rep = await fetch(`vendor/piano/${encodeURIComponent(nom)}v8.mp3`, { signal: AbortSignal.timeout?.(60000) });
      if (!rep.ok) return true;
      const tampon = await (p <= 48 && this.ctx.sampleRate > 32000 ? graves : this.ctx).decodeAudioData(await rep.arrayBuffer());
      const c = tampon.getChannelData(0);
      const fin = Math.min(c.length, tampon.sampleRate);
      let crete = 0, i = 0;
      for (let k = 0; k < fin; k++) crete = Math.max(crete, Math.abs(c[k]));
      while (i < fin && Math.abs(c[i]) < crete * 0.03) i++;
      this.echantillons.push({ p, tampon, debut: Math.max(0, i / tampon.sampleRate - 0.002) });
    } catch { return true; } }));
    // Réseau coupé : le timbre de synthèse joue en attendant, et les sons manquants sont redemandés.
    const reste = noms.filter((_, i) => manquent[i]);
    if (reste.length && essai < 6) setTimeout(() => this.charger(reste, essai + 1), 5000 * 2 ** essai);
  }
  async pret() { await Promise.race([this.chargement, new Promise((ok) => setTimeout(ok, 6000))]); if (this.ctx.state !== 'running') await this.ctx.resume(); }
  get maintenant() { return this.ctx.currentTime; }
  // Chrome Android annonce parfois une horloge de sortie fausse de plusieurs secondes, qui rattrape ensuite le son :
  // on ne la suit que si son retard est plausible et stable, sinon on garde le dernier retard sûr.
  entendu(tPerf) {
    const o = this.ctx.getOutputTimestamp?.(), ici = performance.now(), brut = this.ctx.currentTime;
    const sortie = o?.performanceTime ? o.contextTime + (ici - o.performanceTime) / 1000 : brut - (this.ctx.outputLatency || 0), retard = brut - sortie, plausible = retard > -0.05 && retard < 1;
    this.retard ??= plausible && retard < 0.4 ? retard : 0.05;
    if (!plausible || !this.temoin || Math.abs(retard - this.temoin.retard) > 0.06) this.temoin = { ici, retard };
    else if (ici - this.temoin.ici > 2000) this.retard = this.temoin.retard;
    return (Math.abs(retard - this.retard) < 0.1 ? sortie : brut - this.retard) + (tPerf - ici) / 1000;
  }
  versPerf(t) { return performance.now() + (t - this.ctx.currentTime) * 1000; }
  lancer(p, v, t) {
    const e = this.timbre === 'reel' && this.echantillons.reduce((a, b) => (a && Math.abs(a.p - p) <= Math.abs(b.p - p) ? a : b), null), timbre = this.timbre !== 'reel' ? this.timbre : e && Math.abs(e.p - p) < 3 ? '' : 'piano';
    if (timbre) {
      const gain = this.ctx.createGain(), voix = { gain };
      const niveau = this.ctx.createGain();
      niveau.gain.value = egaliser(timbre, p, v);
      gain.connect(niveau).connect(this.maitre);
      voix.src = jouerTimbre(this.ctx, gain, timbre, p, t, 30, v * 127, () => { gain.disconnect(); niveau.disconnect(); this.voix.delete(voix); });
      this.voix.add(voix);
      return voix;
    }
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = e.tampon;
    src.playbackRate.value = 2 ** ((p - e.p) / 12);
    gain.gain.value = force(v);
    src.connect(gain).connect(this.maitre);
    src.start(t, e.debut);
    const voix = { src, gain };
    this.voix.add(voix);
    src.onended = () => this.voix.delete(voix);
    return voix;
  }
  etouffer(voix, t) {
    voix.gain.gain.setTargetAtTime(0, t, 0.07);
    voix.src.stop(t + 0.6);
  }
  jouer(p, v, t, duree) {
    if (this.sortie) {
      const quand = this.versPerf(t);
      this.sortie.send([0x90, p, Math.round(v * 127)], quand);
      this.sortie.send([0x80, p, 0], quand + duree * 1000);
      return;
    }
    const voix = this.lancer(p, v, t);
    if (voix) this.etouffer(voix, t + duree);
  }
  // Bloc de bois frappé au maillet de feutre : corps grave qui retombe, souffle bref, temps fort plus clair avec un reflet de cloche.
  clic(t, fort) {
    const f = fort ? 1046 : 784, sortie = this.ctx.createBiquadFilter();
    sortie.type = 'lowpass';
    sortie.frequency.value = fort ? 5200 : 4200;
    sortie.connect(this.metronome);
    const coup = (freq, chute, niveau, duree) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.setValueAtTime(freq * chute, t);
      o.frequency.exponentialRampToValueAtTime(freq, t + 0.012);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(niveau, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(g).connect(sortie);
      o.start(t);
      o.stop(t + duree + 0.01);
    };
    coup(f, 1.35, fort ? 1.4 : 0.95, 0.075);
    coup(f * 2.76, 1.1, fort ? 0.22 : 0.14, 0.03);
    if (fort) coup(f * 2, 1, 0.18, 0.22);
    if (!this.souffle) {
      this.souffle = this.ctx.createBuffer(1, Math.round(this.ctx.sampleRate * 0.01), this.ctx.sampleRate);
      const c = this.souffle.getChannelData(0);
      for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length) ** 2;
    }
    const b = this.ctx.createBufferSource(), bande = this.ctx.createBiquadFilter(), gb = this.ctx.createGain();
    b.buffer = this.souffle;
    bande.type = 'bandpass';
    bande.frequency.value = fort ? 3400 : 2600;
    bande.Q.value = 1.2;
    gb.gain.value = fort ? 0.5 : 0.38;
    b.connect(bande).connect(gb).connect(sortie);
    b.start(t);
  }
  appuyer(p, v) {
    this.ctx.resume();
    this.couper(p);
    const voix = this.lancer(p, v, this.ctx.currentTime);
    if (voix) this.tenues.set(p, { voix, bas: true });
  }
  couper(p) {
    const n = this.tenues.get(p);
    if (n) this.etouffer(n.voix, this.ctx.currentTime);
    this.tenues.delete(p);
  }
  relacher(p) {
    const n = this.tenues.get(p);
    if (n && this.pedaleBas) n.bas = false; else this.couper(p);
  }
  pedale(bas) {
    this.pedaleBas = bas;
    if (!bas) for (const [p, n] of [...this.tenues]) if (!n.bas) this.couper(p);
  }
  silence() {
    const t = this.ctx.currentTime;
    const tenues = new Set([...this.tenues.values()].map((n) => n.voix));
    for (const v of this.voix) if (!tenues.has(v)) { v.gain.gain.cancelScheduledValues(t); v.gain.gain.setTargetAtTime(0, t, 0.03); v.src.stop(t + 0.2); }
    this.sortie?.send([0xb0, 123, 0]);
  }
}
