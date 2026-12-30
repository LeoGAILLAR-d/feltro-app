import { langue } from './langue.js';

const FR = langue === 'fr';
const DIESES = ['Do', 'Do\n♯', 'Ré', 'Ré\n♯', 'Mi', 'Fa', 'Fa\n♯', 'Sol', 'Sol\n♯', 'La', 'La\n♯', 'Si'];
const SHARPS = ['C', 'C\n♯', 'D', 'D\n♯', 'E', 'F', 'F\n♯', 'G', 'G\n♯', 'A', 'A\n♯', 'B'];
const FLATS = ['C', 'D\n♭', 'D', 'E\n♭', 'E', 'F', 'G\n♭', 'G', 'A\n♭', 'A', 'B\n♭', 'B'];
const BEMOLS = ['Do', 'Ré\n♭', 'Ré', 'Mi\n♭', 'Mi', 'Fa', 'Sol\n♭', 'Sol', 'La\n♭', 'La', 'Si\n♭', 'Si'];
export const estNoire = (p) => [1, 3, 6, 8, 10].includes(p % 12);

export class Clavier {
  constructor(el, { appuyer, relacher }) {
    this.el = el;
    this.touches = new Map();
    this.noms = true;
    this.bemols = false;
    this.attendues = new Map();
    this.lettres = null;
    for (let p = 21; p <= 108; p++) {
      const noire = estNoire(p);
      const div = document.createElement('div');
      div.className = `touche ${noire ? 'noire' : 'blanche'}`;
      div.dataset.p = p;
      this.touches.set(p, { div, noire });
      el.append(div);
    }
    this.cadrer(21, 108);
    this.etiqueter();
    const tenues = new Map();
    const lacher = (e) => { if (tenues.has(e.pointerId)) relacher(tenues.get(e.pointerId)); tenues.delete(e.pointerId); };
    const prendre = (e) => {
      const p = Number(document.elementFromPoint(e.clientX, e.clientY)?.dataset?.p);
      if (!p || p === tenues.get(e.pointerId)) return;
      lacher(e);
      tenues.set(e.pointerId, p);
      appuyer(p, 0.7);
    };
    el.addEventListener('pointerdown', (e) => { if (e.button === 0) prendre(e); });
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    window.addEventListener('pointermove', (e) => { if (tenues.has(e.pointerId)) prendre(e); });
    window.addEventListener('pointerup', lacher);
    window.addEventListener('pointercancel', lacher);
    window.addEventListener('blur', () => { for (const pointerId of [...tenues.keys()]) lacher({ pointerId }); });
  }
  cadrer(bas, haut) {
    while (estNoire(bas)) bas--;
    while (estNoire(haut)) haut++;
    bas = Math.max(21, bas);
    haut = Math.min(108, haut);
    let total = 0, blanches = 0;
    for (let p = bas; p <= haut; p++) if (!estNoire(p)) total++;
    const large = 1 / total;
    for (const [p, t] of this.touches) {
      t.div.hidden = p < bas || p > haut;
      t.w = t.noire ? large * 0.6 : large;
      t.x = t.div.hidden ? -1 : blanches * large - (t.noire ? t.w / 2 : 0);
      if (!t.div.hidden && !t.noire) blanches++;
      t.div.style.left = `${t.x * 100}%`;
      t.div.style.width = `${t.w * 100}%`;
    }
  }
  get gamme() { return FR ? (this.bemols ? BEMOLS : DIESES) : this.bemols ? FLATS : SHARPS; }
  nommer(p) { return this.gamme[p % 12].replace('\n', ''); }
  etiqueter() {
    const noms = this.gamme;
    for (const [p, t] of this.touches) {
      const repere = p % 12 === 0 && !t.noire;
      const attendue = this.attendues.has(p);
      if (attendue && this.lettres) {
        const nom = document.createElement('span'), lettre = document.createElement('span');
        nom.className = 'nom';
        nom.textContent = noms[p % 12];
        lettre.className = 'lettre';
        lettre.textContent = this.lettres[p % 12];
        t.div.replaceChildren(nom, lettre);
      } else t.div.textContent = attendue && this.noms ? noms[p % 12] : repere ? FR ? `Do${p / 12 - 2}` : `C${p / 12 - 1}` : '';
    }
  }
  attendre(map) {
    for (const p of this.attendues.keys()) this.touches.get(p)?.div.classList.remove('attendue-D', 'attendue-G');
    this.attendues = map;
    for (const [p, main] of map) this.touches.get(p)?.div.classList.add(`attendue-${main}`);
    this.etiqueter();
  }
  enfoncer(p) { this.touches.get(p)?.div.classList.add('tenue'); }
  juger(p, bon) {
    if (!bon) this.signaler(p);
    const c = this.touches.get(p)?.div.classList;
    if (!c) return;
    c.remove('bonne', 'mauvaise');
    c.add(bon ? 'bonne' : 'mauvaise');
  }
  signaler(p) {
    const vues = [...this.touches].filter(([, t]) => !t.div.hidden).map(([q]) => q), cote = p < vues[0] ? 'hors-G' : p > vues.at(-1) ? 'hors-D' : '';
    if (!cote) return;
    this.el.classList.add(cote);
    clearTimeout(this[cote]);
    this[cote] = setTimeout(() => this.el.classList.remove(cote), 900);
  }
  montrer(l) {
    for (const p of l) {
      const c = this.touches.get(p)?.div.classList;
      c?.add('montree');
      setTimeout(() => c?.remove('montree'), 3000);
    }
  }
  relacher(p) { this.touches.get(p)?.div.classList.remove('tenue', 'bonne', 'mauvaise'); }
}
