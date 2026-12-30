const BOUTONS = /^MIDIIN\d+ \(|\btransport\b|\bDAW\b|\bHUI\b|\bmackie\b|\bctrl\b|\bcontrol(?:s|ler)? port\b/i;
// Port interne de Linux, toujours présent : ce n'est pas un piano.
const INTERNE = /^Midi Through/i;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export class Entree extends EventTarget {
  tenues = new Map();
  essais = new Map();
  admises = new Set();
  async ouvrir() {
    if (!navigator.requestMIDIAccess) return this.etat('probleme', 'Ce navigateur ne reconnaît pas le piano USB : choisis le micro, ou Chrome sur ordinateur');
    try {
      this.acces = await navigator.requestMIDIAccess();
    } catch {
      this.etat('probleme', "Accès MIDI refusé : autorise-le à gauche de l'adresse");
      const droit = await navigator.permissions?.query({ name: 'midi' }).catch(() => null);
      if (droit) droit.onchange = () => { if (droit.state !== 'denied') { droit.onchange = null; this.ouvrir(); } };
      return;
    }
    this.acces.onstatechange = () => this.brancher();
    await this.brancher();
  }
  etat(type, texte, nom) {
    if (this.dernier?.type === type && this.dernier.texte === texte && this.dernier.nom === nom) return;
    this.dernier = { type, texte, nom };
    this.dispatchEvent(new CustomEvent('etat', { detail: this.dernier }));
  }
  get sorties() { return this.acces ? [...this.acces.outputs.values()].filter((o) => o.state === 'connected') : []; }
  async brancher() {
    const moi = (this.jeton = Symbol()), entrees = [...this.acces.inputs.values()].filter((e) => e.state === 'connected' && !INTERNE.test(e.name)), ouvertes = [];
    clearTimeout(this.relance);
    if (entrees.length < (this.nombre ?? 0)) { this.toutLacher(); this.essais.clear(); this.admises.clear(); }
    this.nombre = entrees.length;
    for (const e of entrees) {
      e.onmidimessage = (m) => this.message(m, e);
      const ouverte = await Promise.race([e.open().then(() => true, () => false), attendre(4000)]);
      if (this.jeton !== moi) return;
      if (ouverte) ouvertes.push(e);
    }
    const claviers = ouvertes.filter((e) => !BOUTONS.test(e.name)), noms = [...new Set((claviers.length ? claviers : ouvertes).map((e) => e.name || 'MIDI'))];
    if (noms.length) this.etat('branche', noms.join(' + '));
    else if (entrees.length) this.etat('probleme', "Piano occupé : ferme l'autre appli qui l'utilise");
    else {
      const bloque = await this.diagnostic?.().catch(() => null);
      if (this.jeton !== moi) return;
      if (bloque) this.etat('probleme', 'Windows bloque {nom} : éteins-le et change de prise USB', bloque);
      else this.etat('absent', 'Piano non branché');
    }
    if (ouvertes.length < entrees.length || !entrees.length) this.relance = setTimeout(() => this.reessayer(), 3000);
  }
  async reessayer() {
    if (!document.hidden) {
      const neuf = await navigator.requestMIDIAccess().catch(() => null);
      if (neuf) { this.acces.onstatechange = null; for (const e of this.acces.inputs.values()) e.onmidimessage = null; this.acces = neuf; neuf.onstatechange = () => this.brancher(); }
    }
    this.brancher();
  }
  toutLacher() {
    for (const p of this.tenues.keys()) this.dispatchEvent(new CustomEvent('relache', { detail: { p, t: performance.now() } }));
    this.tenues.clear();
    this.dispatchEvent(new CustomEvent('pedale', { detail: { bas: false } }));
  }
  admettre(entree, canal, p) {
    const cle = `${entree?.id}/${canal}`;
    if (this.admises.has(cle)) return true;
    const douteux = canal === 9 || BOUTONS.test(entree?.name || '');
    if (douteux) {
      if (this.admises.size) return false;
      if (canal !== 9 && p > 83 && p < 104) return false;
      const vues = this.essais.get(cle) ?? new Set();
      this.essais.set(cle, vues.add(p));
      if (vues.size < 3) return false;
    }
    this.admises.add(cle);
    return true;
  }
  message({ data, timeStamp }, entree) {
    const [statut, a, b] = data, type = statut & 0xf0, canal = statut & 0x0f, source = `${entree?.id}/${canal}`;
    const envoyer = (nom, detail) => this.dispatchEvent(new CustomEvent(nom, { detail: { ...detail, t: timeStamp || performance.now() } }));
    if (type === 0x90 && b > 0) {
      if (!this.admettre(entree, canal, a)) return;
      const qui = this.tenues.get(a) ?? new Set(), deja = qui.size && !qui.has(source);
      this.tenues.set(a, qui.add(source));
      if (!deja) envoyer('appui', { p: a, v: b / 127 });
    } else if (type === 0x80 || type === 0x90) {
      const qui = this.tenues.get(a);
      if (!qui?.delete(source) || qui.size) return;
      this.tenues.delete(a);
      envoyer('relache', { p: a });
    } else if (type === 0xb0 && a === 64) envoyer('pedale', { bas: b >= 64 });
    else if (type === 0xb0 && (a === 120 || a === 123)) this.toutLacher();
  }
}
