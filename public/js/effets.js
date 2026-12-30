const COULEURS = {
  juste: ['#37b871', '#7fe0ab', '#ffd35c'],
  avance: ['#d9a514', '#f3d37a'],
  retard: ['#d9a514', '#f3d37a'],
  faux: ['#e0303d', '#ff8b94'],
  or: ['#ffd35c', '#e6b422', '#fff2c4'],
  fete: ['#ffd35c', '#ffcf5a', '#f6f1ea', '#f6f1ea', '#c4304a'],
};
const MAX = 700;
const hasard = (a, b) => a + Math.random() * (b - a);
const auHasard = (l) => l[Math.floor(Math.random() * l.length)];

export class Effets {
  constructor(canvas, clavier) {
    this.canvas = canvas;
    this.clavier = clavier;
    this.grains = [];
    this.halos = [];
    this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    this.avant = 0;
  }
  semer(x, y, n, couleurs, { angle = -Math.PI / 2, ouverture = Math.PI, force = [120, 380], taille = [2, 4.5], vie = [0.4, 0.85], poids = 800 } = {}) {
    if (this.calme.matches) return;
    for (let i = 0; i < n && this.grains.length < MAX; i++) {
      const a = angle + hasard(-ouverture / 2, ouverture / 2), v = hasard(...force), duree = hasard(...vie);
      this.grains.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: hasard(...taille), r: hasard(0, 6), vr: hasard(-9, 9), duree, reste: duree, poids, c: auHasard(couleurs) });
    }
  }
  note(p, etat, multi) {
    if (this.calme.matches) return;
    const t = this.clavier.touches.get(p);
    if (!t) return;
    const cadre = this.clavier.el.getBoundingClientRect();
    const x = cadre.left + (t.x + t.w / 2) * cadre.width;
    const l = t.w * cadre.width;
    this.halos.push({ x, y: cadre.top, l, h: 50 + multi * 22, c: multi >= 4 && etat === 'juste' ? '255,211,92' : etat === 'juste' ? '55,184,113' : etat === 'faux' ? '224,48,61' : '217,165,20', reste: 0.32 });
    if (etat !== 'faux') this.semer(x, cadre.top, etat === 'juste' ? 5 + multi * 4 : 4, multi >= 4 && etat === 'juste' ? COULEURS.or : COULEURS[etat], { ouverture: 1.1, force: [140, 260 + multi * 60] });
  }
  palier() {
    const cadre = this.clavier.el.getBoundingClientRect();
    for (let i = 0; i <= 26; i++) this.semer(cadre.left + (i / 26) * cadre.width, cadre.top, 1, COULEURS.or, { ouverture: 0.7, force: [160, 420] });
  }
  eclat(x, y) { this.semer(x, y, 26, COULEURS.or, { ouverture: Math.PI * 2, force: [90, 340], poids: 500 }); }
  fete() {
    for (let i = 0; i < 130; i++) this.semer(hasard(0, innerWidth), hasard(-160, 0), 1, COULEURS.fete, { angle: Math.PI / 2, ouverture: 0.8, force: [120, 320], taille: [4, 8], vie: [1.6, 2.8], poids: 160 });
  }
  dessiner(maintenant) {
    const dt = Math.min(0.05, (maintenant - this.avant) / 1000);
    this.avant = maintenant;
    const actif = this.grains.length || this.halos.length;
    const { canvas } = this;
    if (!actif && !this.sale) {
      if (this.repos && maintenant - this.repos > 20000) this.repos = canvas.width = canvas.height = 0;
      return;
    }
    this.repos = actif ? 0 : maintenant;
    const dpr = Math.min(2, devicePixelRatio), l = innerWidth, h = innerHeight;
    if (canvas.width !== Math.round(l * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(l * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.sale) c.clearRect(this.gauche, this.haut, this.droite - this.gauche, this.bas - this.haut);
    this.sale = actif;
    let gauche = l, haut = h, droite = 0, bas = 0, n = 0;
    for (const o of this.halos) if ((o.reste -= dt) > 0) this.halos[n++] = o;
    this.halos.length = n;
    for (const o of this.halos) {
      if (!o.g) {
        o.g = c.createLinearGradient(0, o.y, 0, o.y - o.h);
        o.g.addColorStop(0, `rgba(${o.c},0.75)`);
        o.g.addColorStop(1, `rgba(${o.c},0)`);
      }
      c.globalAlpha = o.reste / 0.32;
      c.fillStyle = o.g;
      c.fillRect(o.x - o.l / 2, o.y - o.h, o.l, o.h);
      gauche = Math.min(gauche, o.x - o.l / 2);
      droite = Math.max(droite, o.x + o.l / 2);
      haut = Math.min(haut, o.y - o.h);
      bas = Math.max(bas, o.y);
    }
    n = 0;
    for (const g of this.grains) if ((g.reste -= dt) > 0) this.grains[n++] = g;
    this.grains.length = n;
    for (const g of this.grains) {
      g.vy += g.poids * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.r += g.vr * dt;
      c.globalAlpha = Math.min(1, (g.reste / g.duree) * 1.8);
      c.fillStyle = g.c;
      c.save();
      c.translate(g.x, g.y);
      c.rotate(g.r);
      c.fillRect(-g.t / 2, -g.t / 2, g.t, g.t);
      c.restore();
      gauche = Math.min(gauche, g.x - g.t);
      droite = Math.max(droite, g.x + g.t);
      haut = Math.min(haut, g.y - g.t);
      bas = Math.max(bas, g.y + g.t);
    }
    c.globalAlpha = 1;
    this.gauche = Math.floor(gauche) - 2;
    this.haut = Math.floor(haut) - 2;
    this.droite = Math.ceil(droite) + 2;
    this.bas = Math.ceil(bas) + 2;
  }
}
