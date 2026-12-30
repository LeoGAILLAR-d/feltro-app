import { Oreille } from './oreille.js';

export class Micro extends EventTarget {
  constructor(son, contexte) { super(); this.son = son; this.contexte = contexte; this.niveau = 0; }
  get ouvert() { return !!this.flux; }
  ouvrir() {
    if (this.flux) return Promise.resolve();
    return (this.demande ??= this.demander().finally(() => { this.demande = null; }));
  }
  async demander() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Ce navigateur ne donne pas accès au micro.');
    const jeton = (this.jeton = Symbol());
    let flux;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      throw new Error(e.name === 'NotFoundError' ? 'Aucun micro trouvé.' : "Accès au micro refusé : autorise-le à gauche de l'adresse.");
    }
    if (jeton !== this.jeton) return flux.getTracks().forEach((p) => p.stop());
    this.flux = flux;
    const { ctx } = this.son;
    ctx.resume();
    this.oreille = new Oreille(ctx.sampleRate);
    this.bloc = new Float32Array(this.oreille.taille);
    this.analyse = new AnalyserNode(ctx, { fftSize: this.oreille.taille });
    this.source = ctx.createMediaStreamSource(flux);
    this.source.connect(this.analyse);
    flux.getAudioTracks()[0].onended = () => { this.fermer(); this.dispatchEvent(new Event('coupe')); };
    this.horloge = setInterval(() => this.ecouter(), 14);
  }
  fermer() {
    this.jeton = null;
    this.demande = null;
    clearInterval(this.horloge);
    this.source?.disconnect();
    this.flux?.getTracks().forEach((p) => { p.onended = null; p.stop(); });
    this.flux = this.source = this.analyse = this.oreille = this.bloc = null;
    this.niveau = 0;
  }
  ecouter() {
    this.analyse.getFloatTimeDomainData(this.bloc);
    let s = 0;
    for (let i = this.bloc.length - 2048; i < this.bloc.length; i++) s += this.bloc[i] ** 2;
    this.niveau = Math.max(Math.sqrt(s / 2048), this.niveau * 0.9);
    const c = this.contexte();
    if (!c) return;
    for (const detail of this.oreille.analyser(this.bloc, performance.now(), c.possibles, c.voulues, c.presentes)) this.dispatchEvent(new CustomEvent('note', { detail }));
    if (!this.oreille?.egaree) return;
    const detail = this.oreille.egaree;
    this.oreille.egaree = null;
    this.dispatchEvent(new CustomEvent('octave', { detail }));
  }
}
