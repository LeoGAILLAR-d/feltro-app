export class Temps {
  constructor(tempos) {
    const tries = [...tempos].filter((t) => t.bpm > 0).sort((a, b) => a.q - b.q);
    if (!tries.length || tries[0].q > 0) tries.unshift({ q: 0, bpm: tries[0]?.bpm || 100 });
    let s = 0;
    this.segments = tries.map((t, i) => {
      if (i) s += ((t.q - tries[i - 1].q) * 60) / tries[i - 1].bpm;
      return { q: t.q, s, bpm: t.bpm };
    });
  }
  segment(cle, v) {
    let bas = 0, haut = this.segments.length - 1;
    while (bas < haut) {
      const m = (bas + haut + 1) >> 1;
      if (this.segments[m][cle] <= v) bas = m; else haut = m - 1;
    }
    return this.segments[bas];
  }
  bpm(q) { return this.segment('q', q).bpm; }
  sec(q) { const g = this.segment('q', q); return g.s + ((q - g.q) * 60) / g.bpm; }
  q(sec) { const g = this.segment('s', sec); return g.q + ((sec - g.s) * g.bpm) / 60; }
}
