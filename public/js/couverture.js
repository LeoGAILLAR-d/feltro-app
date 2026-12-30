export const FEUTRES = { rouge: '#a81c38', vert: '#17493a', bleu: '#1c3a63', prune: '#5a2146', petrole: '#0f4b57', terre: '#8a3f1f', violet: '#46327a' };
const BASE = 40, PAS = 128, VISEES = 34;

export function empreindre(notes) {
  const utiles = notes.filter((n) => n.main !== 'A').sort((a, b) => a.q - b.q);
  if (!utiles.length) return '';
  const q0 = utiles[0].q;
  const q1 = Math.max(q0 + 4, utiles[Math.min(utiles.length, VISEES) - 1].q + 1);
  const vues = utiles.filter((n) => n.q < q1 - 1e-6);
  const rangs = [...new Set(vues.map((n) => n.p))].sort((a, b) => a - b);
  let s = String.fromCharCode(BASE + rangs.length);
  for (const n of vues) {
    const a = Math.round(((n.q - q0) / (q1 - q0)) * PAS), b = Math.min(PAS, Math.round(((n.fin - q0) / (q1 - q0)) * PAS));
    s += String.fromCharCode(BASE + a, BASE + Math.max(1, b - a), BASE + rangs.indexOf(n.p) + (n.main === 'G' ? 60 : 0));
  }
  return s;
}

let grain;
function texture() {
  if (grain) return grain;
  grain = document.createElement('canvas');
  grain.width = grain.height = 256;
  const c = grain.getContext('2d');
  let g = 11;
  const h = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  for (let i = 0; i < 5200; i++) {
    const x = h() * 256, y = h() * 256, a = h() * Math.PI, l = 2 + h() * 4;
    c.strokeStyle = h() > 0.5 ? `rgba(255,255,255,${0.015 + h() * 0.035})` : `rgba(0,0,0,${0.02 + h() * 0.05})`;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + h() * 2, y + Math.sin(a) * l * 0.5 - h() * 2, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  return grain;
}

export function peindre(canvas, { dessin, couleur, part = 0, cadre = [0.08, 0.38, 0.92, 1.02], large = false }) {
  const l = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio);
  if (!l) return;
  canvas.width = Math.round(l * dpr);
  canvas.height = Math.round(h * dpr);
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  c.fillStyle = couleur;
  c.fillRect(0, 0, l, h);
  c.fillStyle = c.createPattern(texture(), 'repeat');
  c.fillRect(0, 0, l, h);
  if (!dessin) { c.fillStyle = 'rgba(246,241,234,.4)'; for (let i = 0; i < 5; i++) c.fillRect(l * 0.09, h * (0.6 + i * 0.06), l * 0.82, 2); return; }
  const rangs = dessin.charCodeAt(0) - BASE, x0 = l * cadre[0], bas = h * cadre[3], haut = h * (cadre[3] - cadre[1]);
  const pas = Math.min((l * (cadre[2] - cadre[0])) / rangs, l * (large ? 0.07 : 0.14)), marge = (l * (cadre[2] - cadre[0]) - pas * rangs) / 2, e = Math.min(pas * 0.84, l * (large ? 0.05 : 0.1)), visible = Math.min(1, bas / haut);
  for (let i = 1; i < dessin.length; i += 3) {
    const a = (dessin.charCodeAt(i) - BASE) / PAS, long = (dessin.charCodeAt(i + 1) - BASE) / PAS, r = dessin.charCodeAt(i + 2) - BASE, gauche = r >= 60;
    c.fillStyle = a < part * visible - 1e-6 || part >= 1 ? '#ffcf5a' : gauche ? 'rgba(246,241,234,.38)' : 'rgba(246,241,234,.92)';
    const hauteur = Math.max(3, long * haut - Math.max(1.5, haut * 0.01));
    c.beginPath();
    c.roundRect(x0 + marge + (r % 60) * pas + (pas - e) / 2, bas - a * haut - hauteur, e, hauteur, Math.min(e / 2, hauteur / 2, 5));
    c.fill();
  }
}
