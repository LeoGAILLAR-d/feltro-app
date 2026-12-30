const DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, FR = { C: 'do', D: 'ré', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
const val = (s, b) => s.match(new RegExp(`<${b}(?:\\s[^>]*)?>([^<]*)</${b}>`))?.[1];
export const nommer = (n, l, octave = false) => { const a = n.alt > 0 ? '♯' : n.alt < 0 ? '♭' : ''; return l === 'fr' ? `${FR[n.pas]}${a}${octave ? n.oct - 1 : ''}` : `${n.pas}${a}${octave ? n.oct : ''}`; };
export function mesurer(xml) {
  const notes = [], m0 = {}; let div = 1, debut = 0, mesures = 0;
  for (const part of xml.split(/<part /).slice(1)) {
    debut = 0; let k = 0;
    for (const mes of part.split(/<measure /).slice(1)) {
      let t = debut, max = debut, avant = debut; k++;
      for (const [bloc, genre] of mes.matchAll(/<(note|backup|forward|attributes|direction)\b[\s\S]*?<\/\1>/g)) {
        if (genre === 'attributes') { div = Number(val(bloc, 'divisions') ?? div); m0.temps ??= val(bloc, 'beats'); m0.unite ??= val(bloc, 'beat-type'); m0.quintes ??= val(bloc, 'fifths'); continue; }
        if (genre === 'direction') continue;
        const d = Number(val(bloc, 'duration') ?? 0) / div;
        if (genre === 'backup') { t -= d; continue; }
        if (genre === 'forward') { t += d; max = Math.max(max, t); continue; }
        const accord = /<chord\s*\/>/.test(bloc), q = accord ? avant : t, pas = val(bloc, 'step');
        if (pas && !/<tie type="stop"/.test(bloc)) { const alt = Number(val(bloc, 'alter') ?? 0), oct = Number(val(bloc, 'octave')); notes.push({ q, d, k, pas, alt, oct, p: 12 * (oct + 1) + DEMI[pas] + alt, main: (val(bloc, 'staff') ?? '1') === '1' ? 'D' : 'G', doigt: val(bloc, 'fingering') }); }
        if (!accord) { avant = t; t += d; max = Math.max(max, t); }
      }
      debut = max;
    }
    mesures = Math.max(mesures, k);
  }
  const de = (m) => notes.filter((n) => n.main === m), bornes = (l) => { const s = [...l].sort((a, b) => a.p - b.p); return { bas: s[0], haut: s.at(-1), ecart: s.at(-1).p - s[0].p }; };
  const accords = (l) => { const g = new Map(); for (const n of l) g.set(n.q, [...(g.get(n.q) ?? []), n.p]); return [...g.values()]; };
  const sauts = (l) => { const s = accords(l).map((x) => Math.min(...x)); return Math.max(0, ...s.slice(1).map((x, i) => Math.abs(x - s[i]))); };
  const resume = (m) => { const l = de(m), a = accords(l); return { ...bornes(l), notes: l.length, ensemble: Math.max(...a.map((x) => x.length)), etendue: Math.max(...a.map((x) => Math.max(...x) - Math.min(...x))), saut: sauts(l), courte: Math.min(...l.map((n) => n.d).filter((d) => d > 0)) }; };
  return { mesures, temps: `${m0.temps}/${m0.unite}`, quintes: Number(m0.quintes ?? 0), bpm: Number(xml.match(/<sound[^>]*tempo="([\d.]+)"/)?.[1] ?? 0), notes: notes.length, D: resume('D'), G: resume('G'), tout: bornes(notes), doigtes: notes.some((n) => n.doigt), debut: (m, n = 4) => { const l = de(m).filter((x) => x.k <= n), r = []; for (let k = 1; k <= n; k++) { const g = new Map(); for (const x of l.filter((x) => x.k === k)) g.set(x.q, [...(g.get(x.q) ?? []), x].sort((a, b) => a.p - b.p)); r.push([...g.entries()].sort((a, b) => a[0] - b[0]).map(([, x]) => x)); } return r; } };
}
