import { estNoire } from './clavier.js';
import { t } from './langue.js';

const COULEURS = { D: ['#6aa6ff', '#2a62c4'], G: ['#ffb052', '#bd6409'], A: ['#7a7075', '#51494d'], juste: ['#62d79a', '#1f8f53'], avance: ['#f3d37a', '#b98c12'], retard: ['#f3d37a', '#b98c12'], manquee: ['#ff8b94', '#b3202c'] };
const HAUTEUR_COURTE = 24, SECONDES = 4.3, SECONDES_MIN = 2.2;
const allures = new WeakMap();
function allure(piece) {
  let a = allures.get(piece);
  if (a) return a;
  const notes = piece.notes.filter((n) => n.main !== 'A'), longs = notes.map((n) => n.fin - n.q).filter((d) => d > 0.05).sort((x, y) => x - y);
  const q0 = piece.notes[0]?.q ?? 0, q1 = piece.notes.at(-1)?.q ?? 0, s = q1 > q0 ? piece.temps.sec(q1) - piece.temps.sec(q0) : 0;
  a = { parSeconde: s > 0 ? (q1 - q0) / s : 2, courte: longs[Math.floor(longs.length * 0.2)] ?? 1 };
  allures.set(piece, a);
  return a;
}
export function visibles(piece, h) {
  const { parSeconde, courte } = allure(piece), large = Math.max(4, Math.min(8, h / 48));
  return Math.min(large, Math.max(1.5, SECONDES_MIN * parSeconde, Math.min(SECONDES * parSeconde, (h * courte) / HAUTEUR_COURTE)));
}
const durees = new WeakMap();
function premiere(notes, q) {
  let duree = durees.get(notes);
  if (duree === undefined) durees.set(notes, (duree = notes.reduce((d, n) => Math.max(d, n.fin - n.q), 0)));
  let a = 0, b = notes.length;
  while (a < b) { const i = (a + b) >> 1; if (notes[i].q < q - duree - 1) a = i + 1; else b = i; }
  return a;
}
class Etats extends Map {
  version = 0;
  set(k, v) { this.version++; return super.set(k, v); }
  delete(k) { this.version++; return super.delete(k); }
  clear() { this.version++; super.clear(); }
}

export class Cascade {
  constructor(canvas, clavier) {
    this.canvas = canvas; this.clavier = clavier; this.etats = new Etats(); this.vu = []; this.doigts = false; this.fond = '#171314';
    const oublier = () => { this.vu = []; };
    canvas.addEventListener('contextrestored', oublier);
    document.fonts.addEventListener('loadingdone', oublier);
  }
  dessiner(piece, q, mains, fin = Infinity, depart = -Infinity) {
    const { canvas } = this;
    const l = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio;
    if (!l || !this.clavier.el.clientWidth) return;
    const cadre = canvas.getBoundingClientRect(), touches = this.clavier.el.getBoundingClientRect();
    let bas0, large0;
    for (const [p, t] of this.clavier.touches) if (t.x >= 0) { bas0 = p; large0 = t.w; break; }
    const vu = [piece, q, mains, fin, depart, l, h, dpr, touches.left - cadre.left, touches.width, bas0, large0, this.etats.version, this.clavier.noms, this.clavier.bemols, this.doigts, this.fond];
    this.repos = vu.every((v, i) => v === this.vu[i]) ? this.repos + 1 : 0;
    if (this.repos > 10) return;
    this.vu = vu;
    if (canvas.width !== Math.round(l * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(l * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = this.fond;
    c.fillRect(0, 0, l + 1, h + 1);
    const TEMPS = visibles(piece, h), px = h / TEMPS;
    const x = (f) => touches.left - cadre.left + f * touches.width, y = (v) => h - (v - q) * px;
    for (const [p, t] of this.clavier.touches) {
      if (t.x < 0) continue;
      if (t.noire) { c.fillStyle = '#00000047'; c.fillRect(x(t.x), 0, t.w * touches.width, h); }
      if (p % 12 === 0 || p % 12 === 5) { c.fillStyle = p % 12 ? '#ffffff0d' : '#ffffff24'; c.fillRect(Math.round(x(t.x)), 0, 1, h); }
    }
    c.font = '600 14px "Instrument Sans", "Segoe UI", sans-serif';
    c.textAlign = 'left';
    for (const m of piece.mesures) {
      if (m.q0 < Math.max(q, depart) - 0.01 || m.q0 > q + TEMPS) continue;
      c.fillStyle = '#ffffff24';
      c.fillRect(0, Math.round(y(m.q0)), l, 1);
      c.fillStyle = '#ffffffa6';
      if (m.k + piece.decalage > 0) c.fillText(m.k + piece.decalage, 10, y(m.q0) - 6);
    }
    c.textAlign = 'center';
    const debut = premiere(piece.notes, q);
    for (const passe of [false, true]) for (let i = debut; i < piece.notes.length; i++) {
      const n = piece.notes[i];
      if (n.q > q + TEMPS) break;
      if (n.q < depart - 1e-6 || n.fin < q || estNoire(n.p) !== passe) continue;
      const t = this.clavier.touches.get(n.p);
      if (!t || t.x < 0) continue;
      const bas = y(n.q), haut = y(n.fin), gauche = x(t.x) + 2, large = t.w * touches.width - 4, haute = Math.max(7, bas - haut - 3), etat = this.etats.get(n), mienne = mains.includes(n.main), touche = n.q <= q + 0.02 && n.fin > q;
      const [clair, fonce] = COULEURS[(mienne && etat) || n.main], rond = Math.min(10, large / 3, haute / 2);
      c.beginPath();
      c.roundRect(gauche, haut + 2, large, haute, rond);
      if (!mienne) {
        c.fillStyle = c.strokeStyle = clair;
        c.globalAlpha = 0.07;
        c.fill();
        c.globalAlpha = 0.38;
        c.lineWidth = 1.5;
        c.stroke();
        c.globalAlpha = 1;
        continue;
      }
      if (etat === 'manquee') {
        c.fillStyle = '#3a1318';
        c.strokeStyle = clair;
        c.lineWidth = 2.5;
        c.fill();
        c.stroke();
        c.beginPath();
        const mx = gauche + large / 2, d = Math.min(6, large / 4, haute / 4), my = haut + 2 + Math.min(haute / 2, d + 7);
        c.moveTo(mx - d, my - d); c.lineTo(mx + d, my + d); c.moveTo(mx + d, my - d); c.lineTo(mx - d, my + d);
        c.stroke();
        continue;
      }
      c.shadowColor = clair;
      c.shadowBlur = touche ? 20 : 0;
      c.fillStyle = fonce;
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = clair;
      c.beginPath();
      c.roundRect(gauche, haut + 2, large, Math.max(3, haute - 5), rond);
      c.fill();
      const nomme = this.clavier.noms && large >= 20 && haute >= 24, deux = nomme && haute >= 37;
      // Le chiffre tient toujours dans la tuile ; trop petite pour les deux, elle garde le chiffre.
      const corps = this.doigts && n.doigt ? Math.min(11, haute - 5, large / 0.65) : 0, chiffre = corps >= 7;
      if (chiffre && bas < h + 4) {
        c.fillStyle = '#171314';
        c.font = `700 ${corps}px "Instrument Sans", "Segoe UI", sans-serif`;
        c.fillText(n.doigt, gauche + large / 2, deux ? bas - 27 : bas - 6 - Math.min(4, (haute - 5 - corps * 0.72) / 2));
      }
      if (nomme && (deux || !chiffre) && bas < h + 4) {
        c.fillStyle = '#171314';
        c.font = `700 ${large >= 30 ? 15 : 13}px "Instrument Sans", "Segoe UI", sans-serif`;
        const nom = this.clavier.nommer(n.p), place = large - 2, mot = c.measureText(nom).width;
        if (mot > place) c.font = `700 ${Math.max(9, Math.floor(((large >= 30 ? 15 : 13) * place) / mot))}px "Instrument Sans", "Segoe UI", sans-serif`;
        c.fillText(nom, gauche + large / 2, bas - 13);
      }
    }
    c.globalAlpha = 1;
    // Fin du passage choisi : ce qui suit ne sera pas joué, on l'éteint sous une ligne.
    const yFin = Math.round(y(fin));
    if (yFin > 0) {
      c.fillStyle = `${this.fond}d9`;
      c.fillRect(0, 0, l, Math.min(h, yFin));
      if (yFin < h) {
        c.fillStyle = '#f3d37a';
        c.fillRect(0, yFin - 1, l, 3);
        c.textAlign = 'left';
        c.font = '700 13px "Instrument Sans", "Segoe UI", sans-serif';
        c.fillText(t('Fin du passage'), 10, yFin - 8);
      }
    }
    const voile = Math.min(90, h * 0.25);
    if (this.finVoile !== voile + this.fond) {
      this.finVoile = voile + this.fond;
      this.voile = c.createLinearGradient(0, 0, 0, voile);
      this.voile.addColorStop(0, this.fond);
      this.voile.addColorStop(1, `${this.fond}00`);
    }
    c.fillStyle = this.voile;
    c.fillRect(0, 0, l, 90);
  }
}
