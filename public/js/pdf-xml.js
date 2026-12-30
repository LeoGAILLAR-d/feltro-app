const CHIFFRES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const SMUFL = { e0a0: 'noteheads.sM1', e0a2: 'noteheads.s0', e0a3: 'noteheads.s1', e0a4: 'noteheads.s2', e050: 'clefs.G', e062: 'clefs.F', e05c: 'clefs.C', e07a: 'clefs.G', e07b: 'clefs.C', e07c: 'clefs.F', e260: 'accidentals.flat', e261: 'accidentals.natural', e262: 'accidentals.sharp', e263: 'accidentals.doublesharp', e264: 'accidentals.flatflat', e4e3: 'rests.0', e4e4: 'rests.1', e4e5: 'rests.2', e4e6: 'rests.3', e4e7: 'rests.4', e4e8: 'rests.5', e240: 'flags.u3', e241: 'flags.d3', e242: 'flags.u4', e243: 'flags.d4', e244: 'flags.u5', e245: 'flags.d5', e1e7: 'dots.dot', e08a: 'timesig.C44', e08b: 'timesig.C22', ...Object.fromEntries(CHIFFRES.map((n, i) => [`e08${i}`, n])) };
// LilyPond d'avant 2.12 numérote ses altérations en quarts de ton.
const ANCIENS = { 'accidentals.0': 'accidentals.natural', 'accidentals.2': 'accidentals.sharp', 'accidentals.M2': 'accidentals.flat', 'accidentals.4': 'accidentals.doublesharp', 'accidentals.M4': 'accidentals.flatflat' };
const ALT = { sharp: 1, flat: -1, natural: 0, doublesharp: 2, flatflat: -2 }, LETTRES = 'CDEFGAB', DIESES = 'FCGDAEB', DIV = 48;

async function gonfler(o) {
  const f = new Blob([o]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(f).arrayBuffer());
}
function lireCff(b) {
  const u16 = (i) => (b[i] << 8) | b[i + 1];
  const index = (i) => {
    const n = u16(i), l = [];
    if (!n) return { l, fin: i + 2 };
    const t = b[i + 2], pos = (k) => { let v = 0; for (let j = 0; j < t; j++) v = v * 256 + b[i + 3 + k * t + j]; return v; }, base = i + 2 + (n + 1) * t;
    for (let k = 0; k < n; k++) l.push([base + pos(k), base + pos(k + 1)]);
    return { l, fin: base + pos(n) };
  };
  const txt = ([a, z]) => String.fromCharCode(...b.subarray(a, z)), noms = index(b[2]), hauts = index(noms.fin), chaines = index(hauts.fin), d = {};
  let [i, z] = hauts.l[0], pile = [];
  while (i < z) {
    const c = b[i++];
    if (c >= 32 && c <= 246) pile.push(c - 139);
    else if (c >= 247 && c <= 250) pile.push((c - 247) * 256 + b[i++] + 108);
    else if (c >= 251 && c <= 254) pile.push(-(c - 251) * 256 - b[i++] - 108);
    else if (c === 28) { pile.push((u16(i) << 16) >> 16); i += 2; }
    else if (c === 29) { pile.push((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]); i += 4; }
    else if (c === 30) { while ((b[i] & 15) !== 15 && b[i] >> 4 !== 15) i++; i++; pile.push(0); }
    else { d[c === 12 ? 1200 + b[i++] : c] = pile; pile = []; }
  }
  const nb = index(d[17][0]).l.length, sid = [0], cs = d[15]?.[0] || 0, nom = (s) => (s > 390 ? txt(chaines.l[s - 391]) : s >= 17 && s <= 26 ? CHIFFRES[s - 17] : `sid${s}`);
  if (cs < 3) for (let k = 1; k < nb; k++) sid.push(k);
  else {
    let j = cs + 1;
    while (sid.length < nb) {
      if (b[cs] === 0) { sid.push(u16(j)); j += 2; continue; }
      const p = u16(j), n = b[cs] === 1 ? b[j + 2] : u16(j + 2);
      for (let k = 0; k <= n; k++) sid.push(p + k);
      j += b[cs] === 1 ? 3 : 4;
    }
  }
  const codes = {}, en = d[16]?.[0] || 0;
  if (en < 2) sid.forEach((s) => { if (s && s < 96) codes[s + 31] = nom(s); });
  else {
    let j = en + 2, g = 1;
    for (let k = 0; k < b[en + 1]; k++) {
      if ((b[en] & 127) === 0) codes[b[j++]] = nom(sid[g++]);
      else { for (let q = 0; q <= b[j + 1]; q++) codes[b[j] + q] = nom(sid[g++]); j += 2; }
    }
    if (b[en] & 128) for (let k = 0, n = b[j++]; k < n; k++, j += 3) codes[b[j]] = nom(u16(j + 1));
  }
  return [txt(noms.l[0]), codes];
}
async function lirePolices(o) {
  const s = new TextDecoder('latin1').decode(o), r = {};
  for (const m of s.matchAll(/obj\s*(<<[^]{0,500}?>>)\s*stream\r?\n/g)) {
    if (!/Type1C/.test(m[1])) continue;
    const a = m.index + m[0].length, lg = m[1].match(/\/Length (\d+)( 0 R)?/), n = lg?.[2] ? Number(s.match(new RegExp(`(?:^|[\\r\\n])${lg[1]} 0 obj\\s*(\\d+)`))?.[1]) : Number(lg?.[1]);
    try {
      const brut = o.subarray(a, a + n), [nom, codes] = lireCff(/FlateDecode/.test(m[1]) ? await gonfler(brut) : brut);
      r[nom] = codes;
    } catch {}
  }
  return r;
}
const fois = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const point = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

async function releverPage(page, pdf, polices) {
  const O = pdf.OPS, op = await page.getOperatorList();
  await Promise.all([...new Set(op.fnArray.flatMap((f, i) => (f === O.setFont ? [op.argsArray[i][0]] : [])))].map((id) => new Promise((ok) => { setTimeout(ok, 3000); try { page.commonObjs.get(id, ok); } catch { ok(); } })));
  const pile = [], g = { signes: [], textes: [], formes: [], image: 0 }, aire = (page.view[2] - page.view[0]) * (page.view[3] - page.view[1]);
  let e = { m: [1, 0, 0, 1, 0, 0], ep: 1, f: null, t: 1, ec: 0, em: 0, hz: 1, il: 0 }, tm = null, tl = null;
  op.fnArray.forEach((fn, i) => {
    const a = op.argsArray[i];
    if (fn === O.save) pile.push({ ...e });
    else if (fn === O.restore) e = pile.pop() || e;
    else if (fn === O.transform) e.m = fois(e.m, a);
    else if (fn === O.paintImageXObject || fn === O.paintImageMaskXObject || fn === O.paintInlineImageXObject) g.image += Math.abs(e.m[0] * e.m[3] - e.m[1] * e.m[2]) / aire;
    else if (fn === O.setLineWidth) e.ep = a[0];
    else if (fn === O.setFont) { e.t = a[1]; try { e.f = page.commonObjs.get(a[0]); } catch { e.f = null; } }
    else if (fn === O.setLeading) e.il = -a[0];
    else if (fn === O.setCharSpacing) e.ec = a[0];
    else if (fn === O.setWordSpacing) e.em = a[0];
    else if (fn === O.setHScale) e.hz = a[0] / 100;
    else if (fn === O.beginText) tm = tl = [1, 0, 0, 1, 0, 0];
    else if (fn === O.setTextMatrix) tm = tl = [...(a.length === 6 ? a : a[0])];
    else if (fn === O.moveText) tm = tl = fois(tl, [1, 0, 0, 1, a[0], a[1]]);
    else if (fn === O.nextLine) tm = tl = fois(tl, [1, 0, 0, 1, 0, e.il]);
    else if (fn === O.showText) {
      const codes = polices[e.f?.name] || polices[e.f?.name?.replace(/^[A-Z]{6}\+/, '')];
      for (const h of a[0]) {
        if (typeof h === 'number') { tm = fois(tm, [1, 0, 0, 1, (-h * e.t * e.hz) / 1000, 0]); continue; }
        const mm = fois(e.m, tm), [x, y] = point(mm, 0, 0), t = Math.abs(e.t) * Math.hypot(mm[2], mm[3]), l = ((h.width || 0) * e.t) / 1000;
        const ecrit = codes?.[h.originalCharCode] || e.f?.differences?.[h.originalCharCode] || '', nom = ANCIENS[ecrit] ?? ecrit, smufl = SMUFL[h.unicode?.codePointAt(0).toString(16)];
        const sg = smufl || (/^(noteheads|clefs|accidentals|rests|flags|dots|timesig)\./.test(nom) || (/Emmentaler|feta/i.test(e.f?.name) && CHIFFRES.includes(nom)) ? nom : '');
        if (sg) g.signes.push({ nom: sg, x, y, t, l: l * Math.hypot(mm[0], mm[1]) }); else if (h.unicode) g.textes.push({ c: h.unicode, x, y, t, l: l * Math.hypot(mm[0], mm[1]), signe: /Emmentaler|feta|MScore|Bravura|Leland|Petaluma|Gonville|Gootville|Leipzig|Maestro|Opus|Finale/i.test(e.f?.name || '') });
        tm = fois(tm, [1, 0, 0, 1, (l + e.ec + (h.isSpace ? e.em : 0)) * e.hz, 0]);
      }
    } else if (fn === O.constructPath) {
      const d = a[1]?.[0]; if (!d || a[0] === O.endPath) return;
      let l = [], courbe = false; const finir = () => { if (l.length > 1) g.formes.push({ l, courbe, ep: a[0] === O.fill || a[0] === O.eoFill ? 0 : e.ep * Math.hypot(e.m[0], e.m[1]) }); l = []; courbe = false; };
      for (let k = 0; k < d.length;) {
        const c = d[k++];
        if (c === 0) { finir(); l.push(point(e.m, d[k], d[k + 1])); k += 2; } else if (c === 1) { l.push(point(e.m, d[k], d[k + 1])); k += 2; }
        else if (c === 2) { const a0 = l.at(-1), [p, q, z] = [0, 2, 4].map((j) => point(e.m, d[k + j], d[k + j + 1])); courbe = true; if (a0) l.push([(a0[0] + 3 * p[0] + 3 * q[0] + z[0]) / 8, (a0[1] + 3 * p[1] + 3 * q[1] + z[1]) / 8]); l.push(z); k += 6; }
        else if (c === 3) { const a0 = l.at(-1), [p, z] = [0, 2].map((j) => point(e.m, d[k + j], d[k + j + 1])); courbe = true; if (a0) l.push([(a0[0] + 2 * p[0] + z[0]) / 4, (a0[1] + 2 * p[1] + z[1]) / 4]); l.push(z); k += 4; }
      }
      finir();
    }
  });
  return g;
}
function trier(formes) {
  const h = [], v = [], pol = [], arcs = [];
  for (const f of formes) {
    const xs = f.l.map((p) => p[0]), ys = f.l.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lx = x1 - x0, ly = y1 - y0;
    if (f.courbe && lx > 3 && ly > 0.6) { arcs.push({ x0, x1, y0, y1, ya: f.l[0][1] }); continue; }
    if ((lx < 1.6 && ly > 3 * Math.max(lx, 0.8)) || (!f.courbe && lx < 4 && ly > 5 * lx)) v.push({ x: (x0 + x1) / 2, y0, y1 });
    else if (ly < 1.1 && lx > 4 * Math.max(ly, 0.3)) h.push({ y: (y0 + y1) / 2, x0, x1, e: ly + f.ep });
    if (f.l.length >= 4 && lx > 3) {
      let s = 0; f.l.forEach((p, i) => { const q = f.l[(i + 1) % f.l.length]; s += p[0] * q[1] - q[0] * p[1]; });
      const mil = (x) => { const c = f.l.map((p, i) => [p, f.l[(i + 1) % f.l.length]]).filter(([p, q]) => Math.abs(p[0] - q[0]) > 0.5 && Math.min(p[0], q[0]) - 0.6 <= x && Math.max(p[0], q[0]) + 0.6 >= x).map(([p, q]) => p[1] + ((x - p[0]) * (q[1] - p[1])) / (q[0] - p[0])); return c.length ? (Math.min(...c) + Math.max(...c)) / 2 : null; };
      pol.push({ x0, x1, y0, y1, gros: Math.abs(s / 2) / lx + f.ep, mil });
    }
  }
  return { h, v, pol, arcs };
}
function lignes(textes) {
  const r = [];
  for (const q of textes.filter((c) => c.c.trim()).sort((a, b) => a.x - b.x)) {
    const d = r.find((k) => Math.abs(k.y - q.y) < 0.15 * k.t && Math.abs(k.t - q.t) < 0.25 * k.t && q.x - k.x1 < 1.5 * k.t && q.x - k.x1 > -0.6 * k.t);
    if (d) { d.s += (q.x - d.x1 > 0.12 * d.t ? ' ' : '') + q.c; d.x1 = q.x + q.l; } else r.push({ s: q.c, x0: q.x, x1: q.x + q.l, y: q.y, t: q.t });
  }
  return r;
}
function recoller(h) {
  const r = [];
  for (const t of [...h].sort((a, b) => b.y - a.y || a.x0 - b.x0)) {
    const d = r.findLast((q) => Math.abs(q.y - t.y) < 0.15 && t.x0 < q.x1 + 1.5 && t.x1 > q.x0 - 1.5);
    if (d) { d.x0 = Math.min(d.x0, t.x0); d.x1 = Math.max(d.x1, t.x1); } else r.push({ ...t });
  }
  return r;
}
const refuser = (raison, n = 0) => Object.assign(new RangeError(raison), { raison, n });
function portees(h) {
  const l = recoller(h).filter((t) => t.x1 - t.x0 > 90).sort((a, b) => b.y - a.y).filter((t, i, tous) => !i || tous[i - 1].y - t.y > 0.4 || Math.abs(tous[i - 1].x0 - t.x0) > 5), r = [];
  const suite = (a, b, e) => a && b && Math.abs(a.y - b.y - e) < 0.12 * e && Math.abs(a.x0 - b.x0) < 3;
  for (let i = 0; i + 4 < l.length; i++) {
    const q = l.slice(i, i + 5), e = (q[0].y - q[4].y) / 4;
    if (suite(l[i - 1], q[0], e) || suite(q[4], l[i + 5], e)) continue;
    if (e > 2 && e < 14 && q.every((t, k) => Math.abs(q[0].y - k * e - t.y) < 0.12 * e && Math.abs(t.x0 - q[0].x0) < 3)) { r.push({ haut: q[0].y, bas: q[4].y, e, x0: q[0].x0, x1: q[0].x1 }); i += 4; }
  }
  return r;
}
function colonnes(v) {
  const t = [...v].sort((a, b) => a.x - b.x), r = [];
  let i = 0, j = 0, vu = '';
  for (const a of t) {
    while (a.x - t[i].x >= 0.5) i++;
    while (j < t.length && t[j].x - a.x < 0.5) j++;
    if (vu !== (vu = `${i}/${j}`)) r.push(t.slice(i, j).sort((b, c) => c.y1 - b.y1));
  }
  return r;
}
function systemes(ps, v) {
  const r = [], cols = ps.length > 1 ? colonnes(v) : [];
  for (const p of ps) {
    const d = r.at(-1), q = d?.at(-1), relie = q && cols.some((l) => {
      let bas = q.haut + 0.3 * q.e;
      for (const b of l) { if (!(b.y1 >= bas - 0.4 * q.e)) break; bas = Math.min(bas, b.y0); }
      return bas < p.bas + 0.4 * p.e;
    });
    if (relie) d.push(p); else r.push([p]);
  }
  return r;
}

function signeOctave(s) {
  const c = s.match(/[\ue510-\ue519\ue51c-\ue51e]/)?.[0];
  if (c) { const k = c.charCodeAt(0) - 0xe510; return { n: k < 4 || k === 12 ? 1 : k < 7 || k === 13 ? 2 : 3, nu: k === 0 || k === 4 || k === 7, bas: /[\ue512\ue513\ue516\ue519\ue51c-\ue51e]/.test(c) }; }
  const m = s.match(/^\(?\s*(8|15|22)\s*(va|vb|ma|mb|ba)?(?:\s*(bassa|alta))?\s*\)?[\s–-]*$/);
  return m && { n: { 8: 1, 15: 2, 22: 3 }[m[1]], nu: !m[2] && !m[3], bas: /b/.test(m[2] || '') || m[3] === 'bassa' };
}
function traits(formes, e) {
  const h = [], v = [], poser = (x0, x1, y0, y1) => { if (y1 - y0 < 0.35 * e) h.push({ x0, x1, y: (y0 + y1) / 2 }); else if (x1 - x0 < 0.35 * e) v.push({ x: (x0 + x1) / 2, y0, y1 }); else return true; };
  for (const f of formes) {
    const xs = f.l.map((p) => p[0]), ys = f.l.map((p) => p[1]);
    if (poser(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)) && !f.courbe) f.l.forEach(([x, y], i) => { if (i) { const [a, b] = f.l[i - 1]; if (Math.abs(y - b) < 0.1 * e || Math.abs(x - a) < 0.1 * e) poser(Math.min(a, x), Math.max(a, x), Math.min(b, y), Math.max(b, y)); } });
  }
  return { h: h.sort((a, b) => a.x0 - b.x0), v };
}
const crochet = (t, e, x, y, apres = 0.5) => t.v.find((q) => q.x > x - 0.5 * e && q.x < x + apres * e && q.y1 - q.y0 < 3 * e && Math.min(Math.abs(q.y0 - y), Math.abs(q.y1 - y)) < 0.35 * e);
function suivre(t, e, departs) {
  return departs.map((d) => {
    let fin = d.x1, n = 1;
    for (const q of t.h) if (Math.abs(q.y - d.y) < 0.25 * e && q.x0 < fin + 2.5 * e && q.x1 > fin) { fin = q.x1; n++; }
    const c = crochet(t, e, fin, d.y, 2.5);
    return { x0: d.x0, y: d.y, fin, n, sens: c ? Math.sign((c.y0 + c.y1) / 2 - d.y) : 0 };
  }).sort((a, b) => !!b.sens - !!a.sens || b.fin - a.fin)[0];
}
function octaves(sys, toutes, g, formes, tetes, suite) {
  const e = sys[0].e, droite = sys[0].x1 - 3 * e, doutes = [], attente = suite.octaves || [], vus = new Set();
  const chiffres = g.signes.filter((s) => ['one', 'two', 'five', 'eight'].includes(s.nom)).map((s) => ({ ...s, c: String(CHIFFRES.indexOf(s.nom)) }));
  const lus = (g.lues ??= [...lignes(g.textes), ...lignes(chiffres)].map((q) => ({ q, o: signeOctave(q.s) })).filter(({ o }) => o));
  suite.octaves = [];
  if (!lus.length && !attente.length) return doutes;
  const t = traits(formes, e), dehors = (y) => toutes.every((p) => y > p.haut + 0.3 * e || y < p.bas - 0.3 * e);
  const porter = (p, sens, n, a, z) => {
    for (const q of tetes) { const x = q.x + q.l / 2; if (q.p !== p || x < a - e || x > z + 0.2 * e) continue; q.dec = sens * n; if (Math.abs(x - z) < 0.3 * e) doutes.push([q.x, z]); }
  };
  const finir = (p, sens, n, a, l) => {
    if (l.sens === sens) return false;
    if (!l.sens && l.fin < droite) return false;
    porter(p, sens, n, a, l.fin);
    if (!l.sens) suite.octaves.push({ p, sens, n, nb: sys.length });
    return true;
  };
  for (const { q, o } of lus) {
    if (!dehors(q.y)) continue;
    const l = t.h.some((h) => h.x0 >= q.x1 - 0.5 * e && h.x0 < q.x1 + 3 * e) ? suivre(t, e, t.h.filter((h) => h.x0 >= q.x1 - 0.5 * e && h.x0 < q.x1 + 3 * e && h.y > q.y - 0.8 * e && h.y < q.y + 2.5 * e && dehors(h.y))) : null;
    if (o.nu && (!l || (!l.sens && l.n < 3 && l.fin < droite) || crochet(t, e, l.x0, l.y) || t.h.some((h) => h.x1 > q.x0 - 1.5 * e && h.x1 < q.x0 + 0.2 * e && Math.abs(h.y - l.y) < 0.25 * e))) continue;
    const dessous = toutes.filter((p) => p.haut < q.y).sort((a, b) => b.haut - a.haut)[0], dessus = toutes.filter((p) => p.bas > q.y).sort((a, b) => a.bas - b.bas)[0];
    const portee = o.bas ? dessus : l?.sens < 0 ? dessous : l?.sens > 0 ? dessus : !dessus || (dessous && q.y - dessous.haut < dessus.bas - q.y) ? dessous : dessus;
    const p = sys.indexOf(portee);
    if (p < 0 || Math.max(q.y - portee.haut, portee.bas - q.y) > 9 * e) continue;
    const sens = portee === dessous ? 1 : -1;
    vus.add(`${p}/${sens}`);
    if (!l || !finir(p, sens, o.n, q.x0, l)) doutes.push([q.x0, l ? l.fin : q.x1]);
  }
  for (const { p, sens, n, nb } of attente) {
    if (vus.has(`${p}/${sens}`)) continue;
    const s = sys[p], l = nb === sys.length ? suivre(t, e, t.h.filter((h) => h.x0 > s.x0 - e && h.x0 < s.x0 + 15 * e && dehors(h.y) && (sens > 0 ? h.y > s.haut && h.y < s.haut + 8 * e : h.y < s.bas && h.y > s.bas - 8 * e) && !crochet(t, e, h.x0, h.y))) : null;
    if (!l || (!l.sens && l.n < 3 && l.fin < droite) || !finir(p, sens, n, s.x0, l)) doutes.push([s.x0 + 5 * e, s.x0 + 6 * e]);
  }
  return doutes;
}

function lireSysteme(sys, g, f, suite, toutesPortees = sys) {
  const e = Math.max(...sys.map((p) => p.e)), haut = sys[0].haut + 9 * e, bas = sys.at(-1).bas - 9 * e;
  const ecart = (p, y) => (y > p.haut ? y - p.haut : y < p.bas ? p.bas - y : 0), proche = (y) => toutesPortees.reduce((m, p) => (ecart(p, y) < ecart(m, y) ? p : m), sys[0]), dans = (y) => y < haut && y > bas && sys.includes(proche(y)), rang = (y) => sys.reduce((m, p, i) => (ecart(p, y) < ecart(sys[m], y) ? i : m), 0);
  // Une portée de chant ou de soliste est souvent gravée plus petit : tout se mesure à l'échelle de sa portée.
  const tailles = g.signes.filter((s) => /^noteheads/.test(s.nom)).map((s) => s.t / proche(s.y).e).sort((a, b) => a - b), grand = tailles[tailles.length >> 1] ?? 0;
  // Trop loin de sa portée, une note tient à ses lignes supplémentaires : elles disent à quelle portée elle est. Celle du tempo (♪ = 63) n'en est pas une.
  const tenue = (s, i) => { const p = sys[i], bas = s.y < p.bas, n = Math.floor(ecart(p, s.y) / p.e + 0.25), x = s.x + s.l / 2; return n > 0 && Array.from({ length: n }, (_, k) => (bas ? p.bas - (k + 1) * p.e : p.haut + (k + 1) * p.e)).every((y) => f.h.some((h) => Math.abs(h.y - y) < 0.15 * p.e && h.x0 < x && h.x1 > x && h.x1 - h.x0 < 4 * p.e)); };
  const portee = (s) => { const i = rang(s.y), j = i + (s.y > sys[i].haut ? -1 : 1); return /^noteheads/.test(s.nom) && ecart(sys[i], s.y) && sys[j] && !tenue(s, i) && tenue(s, j) ? j : i; };
  const poses = g.signes.filter((s) => dans(s.y) && !(/^noteheads/.test(s.nom) && s.y > sys[0].haut && g.textes.some((t) => t.c === '=' && Math.abs(t.y - s.y) < 1.5 * e && t.x > s.x && t.x - s.x < 5 * e))).map((s) => ({ ...s, p: portee(s) }));
  const signes = poses.filter((s) => s.t > 0.82 * grand * sys[s.p].e), pos = (s) => Math.round((s.y - sys[s.p].bas) / (sys[s.p].e / 2));
  const tetes = signes.filter((s) => /^noteheads/.test(s.nom)), v = f.v.filter((t) => t.y1 < haut + 6 * e && t.y0 > bas - 6 * e);
  const couvre = (x, p) => { let y = p.haut + 0.3 * e; for (const t of v.filter((b) => Math.abs(b.x - x) < 0.4).sort((b, c) => c.y1 - b.y1)) if (t.y1 >= y - 0.4 * e) y = Math.min(y, t.y0); return y <= p.bas + 0.3 * e; };
  // Des queues alignées sur toutes les portées ne font pas une barre de mesure.
  const queues = (x) => sys.every((_, i) => tetes.some((n) => n.p === i && (Math.abs(n.x - x) < 0.3 * e || Math.abs(n.x + n.l - x) < 0.3 * e)));
  const barres = [...new Set(v.filter((t) => sys.every((p) => couvre(t.x, p)) && (sys.length > 1 || Math.abs(t.y1 - t.y0 - 4 * e) < 0.5 * e) && !queues(t.x)).map((t) => t.x))].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1.4 * e);
  const cles = sys.map((_, i) => signes.filter((s) => s.p === i && /^clefs/.test(s.nom)).sort((a, b) => a.x - b.x));
  const cleA = (i, x) => { const c = cles[i].filter((q) => q.x < x).at(-1) || cles[i][0]; return c ? (c.nom[6] === 'C' && pos(c) === 6 ? 'C4' : c.nom[6]) : i ? 'F' : 'G'; };
  const lettre = (s) => { const d = pos(s) + { G: 30, F: 18, C: 24, C4: 22 }[cleA(s.p, s.x + 0.1)]; return { d, L: LETTRES[d % 7], o: Math.floor(d / 7) }; };
  const alts = signes.filter((s) => /^accidentals/.test(s.nom)).sort((a, b) => a.x - b.x), armure = new Set(); let ton = 0;
  sys.forEach((_, i) => {
    const c = cles[i][0]; if (!c) return; let x = c.x + 4.4 * e, n = 0, sens = 0;
    for (const s of alts.filter((q) => q.p === i && q.x > c.x)) {
      const a = ALT[s.nom.slice(12)], L = lettre(s).L; if (s.x > x || !a || (sens && a !== sens) || L !== (a > 0 ? DIESES[n] : DIESES[6 - n]) || tetes.some((t) => t.p === i && pos(t) === pos(s) && t.x > s.x && t.x - s.x < 1.9 * e)) break;
      sens = a; n++; armure.add(s); x = s.x + 1.6 * e;
    }
    ton = n * sens || ton;
  });
  const chiffres = signes.filter((s) => (CHIFFRES.includes(s.nom) || /^timesig/.test(s.nom)) && ecart(sys[s.p], s.y) < 0.2 * e && s.p === 0);
  const metres = []; for (const s of chiffres) { if (/C44/.test(s.nom)) metres.push({ x: s.x, n: 4, d: 4 }); else if (/C22/.test(s.nom)) metres.push({ x: s.x, n: 2, d: 2 }); else if (s.y > (sys[0].haut + sys[0].bas) / 2 - 0.1 * e) { const pile = chiffres.filter((q) => Math.abs(q.x - s.x) < 1.2 * e && q.y < s.y - e); if (pile.length) metres.push({ x: s.x, n: CHIFFRES.indexOf(s.nom), d: Number(pile.sort((a, b) => a.x - b.x).map((q) => CHIFFRES.indexOf(q.nom)).join('')) }); } }
  const poutres = f.pol.filter((p) => p.gros > 0.3 * e && p.gros < 0.8 * e && p.x1 - p.x0 > 0.7 * e && dans(p.y0)).filter((p, i, l) => !l.slice(0, i).some((q) => Math.abs(q.x0 - p.x0) < 0.3 * e && Math.abs(q.x1 - p.x1) < 0.3 * e && Math.abs(q.y0 - p.y0) < 0.3 * e));
  const accords = new Map(); let evs = [];
  for (const n of tetes) {
    const val = n.nom.includes('M1') ? 8 : { 0: 4, 1: 2, 2: 1 }[n.nom.at(-1)] ?? 1; let q = null;
    if (val < 4) q = v.filter((t) => t.y1 - t.y0 > 1.2 * e && !barres.some((b) => Math.abs(b - t.x) < 0.2 * e) && (Math.abs(t.x - n.x) < 0.3 * e || Math.abs(t.x - n.x - n.l) < 0.3 * e) && t.y0 < n.y + 0.6 * e && t.y1 > n.y - 0.6 * e).sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0))[0];
    const cle = q ? `${q.x.toFixed(1)}/${q.y0.toFixed(0)}` : `r${n.p}/${Math.round(n.x / (1.4 * e))}`; let a = accords.get(cle);
    if (!a) { a = { q, val, notes: [], x: n.x, p: n.p, points: 0 }; accords.set(cle, a); evs.push(a); }
    a.notes.push(n);
  }
  // Sous une même queue, une note en lignes supplémentaires suit la portée de l'accord, même plus près de la voisine.
  for (const a of evs) {
    const loin = (n) => ecart(sys[n.p], n.y), m = a.notes.reduce((b, n) => (loin(n) < loin(b) ? n : b));
    for (const n of a.notes) if (n.p !== m.p && loin(n) > 0.2 * e) n.p = m.p;
    if (a.notes.every((n) => n.p === m.p)) a.p = m.p;
  }
  for (const a of evs) {
    const ys = a.notes.map((n) => n.y);
    if (!a.q) { a.x = Math.min(...a.notes.map((n) => n.x)); continue; }
    a.monte = a.q.y1 - Math.max(...ys) > Math.min(...ys) - a.q.y0; a.x = a.monte ? a.q.x - a.notes[0].l : a.q.x;
    if (a.val !== 1) continue;
    const bout = a.monte ? a.q.y1 : a.q.y0, dr = signes.filter((s) => /^flags/.test(s.nom) && (s.nom[6] === 'u') === a.monte && Math.abs(s.x - a.q.x) < 0.5 * e && Math.abs(s.y - bout) < 1.5 * e)[0];
    const niv = dr ? Number(dr.nom[7]) - 2 : (a.pt = poutres.filter((p) => { if (p.x0 - 0.35 * e > a.q.x || p.x1 + 0.35 * e < a.q.x) return false; const y = p.mil(a.q.x); return y !== null && y > a.q.y0 - 0.5 * e && y < a.q.y1 + 0.5 * e; })).length;
    a.val = 1 / 2 ** niv;
  }
  for (const s of signes.filter((q) => /^rests/.test(q.nom))) { const n = s.nom.match(/^rests\.(M1|\d)/)?.[1]; evs.push({ silence: true, x: s.x, y: s.y, p: s.p, l: s.l, val: n === 'M1' ? 8 : 4 / 2 ** Number(n), notes: [], points: 0, plein: n === '0' }); }
  const pts = signes.filter((q) => q.nom === 'dots.dot'), reprise = (s) => barres.some((x) => Math.abs(x - s.x) < 2.2 * e) && pts.some((q) => q !== s && q.p === s.p && Math.abs(q.x - s.x) < 0.2 * e && Math.abs(Math.abs(q.y - s.y) - e) < 0.2 * e && Math.abs((q.y + s.y) / 2 - (sys[s.p].haut + sys[s.p].bas) / 2) < 0.3 * e);
  const fermee = (x) => pts.some((q) => reprise(q) && Math.abs(q.x - x) < 2.2 * e), doutes = octaves(sys, toutesPortees, g, f.formes, tetes, suite);
  for (const s of pts.filter((q) => !reprise(q))) {
    const c = evs.filter((a) => a.p === s.p || a.notes.some((n) => n.p === s.p)).flatMap((a) => (a.silence ? [{ a, x: a.x + a.l, y: a.y, tol: 1.2 }] : a.notes.map((n) => ({ a, x: n.x + n.l, y: n.y, tol: 0.7 })))).filter((c) => s.x > c.x - 0.2 * e && s.x - c.x < 2.4 * e && Math.abs(s.y - c.y) < c.tol * e).sort((c, d) => s.x - c.x - (s.x - d.x))[0];
    if (c) { c.a.pts ??= new Set(); c.a.pts.add(Math.round(s.x / (0.4 * e))); }
  }
  for (const a of evs) a.d = a.val * (2 - 1 / 2 ** Math.min(2, a.pts?.size || 0));
  for (const tx of g.textes.filter((q) => q.c === '3' && dans(q.y))) {
    const grp = poutres.map((p) => ({ p, l: evs.filter((a) => a.pt?.includes(p)) })).filter(({ p, l }) => (l.length === 3 || l.length === 6) && Math.abs((p.x0 + p.x1) / 2 - tx.x) < 1.6 * e && Math.min(Math.abs(p.y0 - tx.y), Math.abs(p.y1 - tx.y)) < 3 * e).sort((a, b) => b.p.x1 - b.p.x0 - (a.p.x1 - a.p.x0))[0];
    if (grp) for (const a of grp.l) if (!a.tri) { a.tri = true; a.d *= 2 / 3; }
  }
  const mesures = [], bords = [-Infinity, ...barres, Infinity];
  for (let k = 0; k + 1 < bords.length; k++) {
    const l = evs.filter((a) => a.x > bords[k] - 0.2 * e && a.x < bords[k + 1] - 0.2 * e).sort((a, b) => a.x - b.x); if (!l.length) continue;
    const mt = metres.filter((m) => m.x < l[0].x).at(-1); if (mt?.d) suite.metre = mt; const lg = (4 * suite.metre.n) / suite.metre.d;
    const placer = (duree) => {
    let mieux = null;
    for (const tol of [0.95, 0.7, 0.5, 0.35, 0.2]) for (const voix of [1.35, tol]) {
      const cols = [], pose = new Map(), fins = [], debuts = [0]; let t = 0;
      for (const a of l) if (a.plein && !l.some((b) => b !== a && b.p === a.p)) pose.set(a, { on: 0, d: lg }); else { const c = cols.at(-1); if (c && a.x - c.x < (c.l.some((b) => b.p === a.p && !b.silence && !a.silence && b.monte !== a.monte) ? Math.max(voix, tol) : tol) * e) c.l.push(a); else cols.push({ x: a.x, l: [a] }); }
      cols.forEach((c, i) => { if (i) { const n = fins.filter((q) => q > t + 1e-4); t = n.length ? Math.min(...n) : t; debuts.push(t); } for (const a of c.l) { pose.set(a, { on: t, d: duree(a) }); fins.push(t + duree(a)); } });
      const prix = 4 * Math.abs(Math.max(lg, ...fins) - lg) + 4 * Math.abs(lg - Math.max(0, ...fins, ...[...pose].filter(([a]) => a.plein).map(([, q]) => q.d))) + fins.filter((q) => q < lg - 1e-3 && !debuts.some((o) => Math.abs(o - q) < 1e-3)).length + (new Set(debuts).size < debuts.length ? 2 : 0);
      if (!mieux || prix < mieux.prix - 1e-6) mieux = { prix, pose };
    }
    return mieux;
    };
    let mieux = placer((a) => a.d);
    if (mieux.prix > 0.5) {
      const trios = new Set(l.filter((a) => a.pt?.length && !a.tri && a.pt.some((p) => [3, 6, 9].includes(l.filter((b) => b.pt?.includes(p)).length)))), essai = trios.size ? placer((a) => (trios.has(a) ? (a.d * 2) / 3 : a.d)) : null;
      if (essai && essai.prix < 1e-3) { mieux = essai; for (const a of trios) a.tri = true; }
    }
    for (const [a, q] of mieux.pose) Object.assign(a, q);
    const total = Math.max(...l.map((a) => a.on + a.d)), etat = {};
    for (const n of l.flatMap((a) => a.notes.map((q) => ({ q, a }))).sort((x, y) => x.a.on - y.a.on || x.q.x - y.q.x)) {
      const { d, L, o } = lettre(n.q), al = alts.filter((s) => !armure.has(s) && Math.abs(s.y - n.q.y) < 0.25 * sys[n.q.p].e && s.x < n.q.x && s.x > bords[k] && !n.a.notes.some((h) => h.x < s.x - 2 * e) && n.q.x - s.x < 4.2 * e && !tetes.some((h) => h !== n.q && Math.abs(h.y - s.y) < 0.25 * sys[n.q.p].e && h.x > s.x && h.x < n.q.x - 0.5 * e)).at(-1), cl = `${n.q.p}/${d}`;
      if (al) etat[cl] = ALT[al.nom.slice(12)];
      Object.assign(n.q, { L, o: o + (n.q.dec || 0), alt: etat[cl] ?? (ton > 0 && DIESES.slice(0, ton).includes(L) ? 1 : ton < 0 && DIESES.slice(7 + ton).includes(L) ? -1 : 0) });
    }
    mesures.push({ l, total, lg, ton, metre: { ...suite.metre }, juste: Math.abs(total - lg) < 1e-3 || (total < lg && (!suite.debut || fermee(bords[k + 1]) || fermee(bords[k]))), octave: doutes.some(([a, b]) => b > bords[k] && a < bords[k + 1]), cles: sys.map((_, i) => cleA(i, l[0].x + 0.1)) });
    suite.debut = true;
  }
  const toutes = evs.filter((a) => a.on !== undefined).flatMap((a) => a.notes.map((n) => ({ n, a })));
  const lier = (n, m) => { n.lie = true; m.liee = true; m.alt = n.alt; m.L = n.L; m.o = n.o; }, premiers = toutes.filter(({ a }) => a.on === 0 && mesures[0]?.l.includes(a)), arcs = f.arcs.filter((q) => dans((q.y0 + q.y1) / 2) && q.y1 - q.y0 < 2.2 * e).sort((a, b) => a.x0 - b.x0 || b.ya - a.ya);
  for (const { n, y } of suite.liens || []) { const v = premiers.find(({ n: m }) => m.p === n.p && Math.abs((m.y - sys[m.p].bas) / e - y) < 0.2); if (v && arcs.some((c) => c.x1 > v.n.x - 2.5 * e && c.x1 < v.n.x + 1.5 * e && Math.abs(c.ya - v.n.y) < 1.6 * e)) lier(n, v.n); }
  suite.liens = [];
  const vus = new Set();
  for (const c of arcs) {
    if (vus.has(c)) continue;
    const lot = arcs.filter((q) => Math.abs(q.x0 - c.x0) < 0.8 * e && Math.abs(q.x1 - c.x1) < 0.8 * e && proche(q.ya) === proche(c.ya)); lot.forEach((q) => vus.add(q));
    const pres = toutes.filter(({ n, a }) => sys[n.p] === proche(n.y) && Math.abs(n.x + n.l / 2 + 0.45 * e * (a.pts?.size || 0) - c.x0) < 1.7 * e && lot.some((q) => Math.abs(n.y - q.ya) < 1.4 * e) && !n.lie);
    const paires = pres.map(({ n, a }) => ({ n, a, m: toutes.filter(({ n: m }) => m.p === n.p && m.x > n.x + e && Math.abs(m.y - n.y) < 0.2 * e).sort((p, q) => p.n.x - q.n.x)[0]?.n })).filter(({ m }) => m && Math.abs(m.x + m.l / 2 - c.x1) < 1.7 * e).sort((p, q) => q.n.y - p.n.y);
    if (paires.length === lot.length) paires.forEach(({ n, m }) => lier(n, m));
    else for (const q of lot) { const v = paires.filter(({ n }) => !n.lie).sort((x, y) => Math.abs(x.n.y - q.ya) - Math.abs(y.n.y - q.ya))[0]; if (v) lier(v.n, v.m); }
    if (!paires.length && c.x1 > sys[0].x1 - 1.5 * e) for (const { n, a } of pres) if (Math.abs(a.on + a.d - (mesures.at(-1)?.total ?? -1)) < 1e-3 && mesures.at(-1).l.includes(a)) suite.liens.push({ n, y: (n.y - sys[n.p].bas) / e });
  }
  return mesures;
}

const net = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), CLE = { G: ['G', 2], F: ['F', 4], C: ['C', 3], C4: ['C', 4] };
function ecrire(mesures, { titre, auteur, tempo }, nb) {
  let avant = {};
  const corps = mesures.map((m, k) => {
    let x = ''; const cle = JSON.stringify([m.ton, m.metre.n, m.metre.d]);
    if (!k || cle !== avant.cle) x += `<attributes>${k ? '' : `<divisions>${DIV}</divisions>`}<key><fifths>${m.ton}</fifths></key><time><beats>${m.metre.n}</beats><beat-type>${m.metre.d}</beat-type></time>${k ? '' : `<staves>${nb}</staves>${m.cles.map((c, i) => `<clef number="${i + 1}"><sign>${CLE[c][0]}</sign><line>${CLE[c][1]}</line></clef>`).join('')}`}</attributes>`;
    if (!k && tempo) x += `<direction placement="above"><direction-type><metronome><beat-unit>${tempo.type}</beat-unit>${tempo.pointee ? '<beat-unit-dot/>' : ''}<per-minute>${tempo.n}</per-minute></metronome></direction-type><staff>1</staff><sound tempo="${tempo.bpm}"/></direction>`;
    avant.cle = cle; let ici = 0; const voix = [];
    for (const a of [...m.l].sort((p, q) => p.p - q.p || p.on - q.on || (q.monte ? 1 : 0) - (p.monte ? 1 : 0))) { let v = voix.find((q) => q.p === a.p && q.fin <= a.on + 1e-4); if (!v) voix.push((v = { p: a.p, l: [], fin: 0 })); v.l.push(a); v.fin = a.on + a.d; }
    voix.forEach((v, i) => {
      if (ici) x += `<backup><duration>${ici}</duration></backup>`; ici = 0;
      for (const a of v.l) {
        const on = Math.round(a.on * DIV), d = Math.max(1, Math.round(a.d * DIV)), type = { 8: 'breve', 4: 'whole', 2: 'half', 1: 'quarter', 0.5: 'eighth', 0.25: '16th', 0.125: '32nd', 0.0625: '64th' }[a.val];
        if (on > ici) x += `<forward><duration>${on - ici}</duration></forward>`;
        const queue = `<voice>${i + 1}</voice>${a.plein && a.d === m.lg ? '' : `<type>${type}</type>`}${'<dot/>'.repeat(Math.min(2, a.pts?.size || 0))}`, tri = a.tri ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : '';
        if (a.silence) x += `<note><rest/><duration>${d}</duration>${queue}${tri}<staff>${a.p + 1}</staff></note>`;
        a.notes.forEach((n, j) => { x += `<note>${j ? '<chord/>' : ''}<pitch><step>${n.L}</step>${n.alt ? `<alter>${n.alt}</alter>` : ''}<octave>${n.o}</octave></pitch><duration>${d}</duration>${n.liee ? '<tie type="stop"/>' : ''}${n.lie ? '<tie type="start"/>' : ''}${queue}${tri}${a.q ? `<stem>${a.monte ? 'up' : 'down'}</stem>` : ''}<staff>${n.p + 1}</staff>${n.liee || n.lie ? `<notations>${n.liee ? '<tied type="stop"/>' : ''}${n.lie ? '<tied type="start"/>' : ''}</notations>` : ''}</note>`; });
        ici = on + d;
      }
    });
    const court = !k && m.total < m.lg - 1e-3;
    return `<measure number="${k + (mesures[0].total < mesures[0].lg - 1e-3 ? 0 : 1)}"${court ? ' implicit="yes"' : ''}>${x}</measure>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>${net(titre)}</work-title></work>${auteur ? `<identification><creator type="composer">${net(auteur)}</creator></identification>` : ''}<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${corps.join('')}</part></score-partwise>`;
}
function entete(g, haut, large) {
  const l = lignes(g.textes.filter((q) => !q.signe)).filter((q) => q.y > haut && /\p{L}{2}/u.test(q.s)), titre = [...l].sort((a, b) => b.t - a.t || b.y - a.y)[0];
  const auteur = l.filter((q) => q !== titre && q.x1 > 0.88 * large && q.x0 > 0.45 * large).sort((a, b) => b.y - a.y)[0];
  return { titre: titre?.t >= 13 && titre.s.length < 90 ? titre.s.trim() : '', auteur: auteur && auteur.s.length < 70 ? auteur.s.trim() : '' };
}
function allureDe(g, haut, metre) {
  const tete = lignes(g.textes.filter((q) => !q.signe)).filter((q) => q.y > haut - 5).map((q) => ({ q, n: Number(q.s.match(/=\s*(?:c(?:a|irca)?\.?\s*)?(\d{2,3})/)?.[1]) })).find(({ n }) => n >= 20 && n <= 400);
  if (!tete) return null;
  const pres = (s) => Math.abs(s.y - tete.q.y) < tete.q.t && s.x < tete.q.x1 && s.x > tete.q.x0 - 3 * tete.q.t, codes = g.textes.filter((s) => s.signe && pres(s)).map((s) => s.c.codePointAt(0).toString(16)), noms = g.signes.filter(pres).map((s) => s.nom);
  const base = codes.some((c) => ['eca3', 'e1d3'].includes(c)) || noms.includes('noteheads.s1') ? 2 : codes.some((c) => ['eca7', 'e1d7'].includes(c)) || noms.some((n) => /^flags.*3$/.test(n)) ? 0.5 : 1;
  const pointee = codes.some((c) => ['ecb7', 'e1e7'].includes(c)) || noms.includes('dots.dot');
  return { type: { 2: 'half', 1: 'quarter', 0.5: 'eighth' }[base], pointee, n: tete.n, bpm: Math.round(tete.n * base * (pointee ? 1.5 : 1)) };
}
const souffler = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
export async function lirePdf(tampon, pdf, nom = '') {
  const o = new Uint8Array(tampon), polices = await lirePolices(o), tache = pdf.getDocument({ data: new Uint8Array(tampon.slice(0)), fontExtraProperties: true, disableFontFace: true, verbosity: 0, isEvalSupported: false });
  try {
    const doc = await tache.promise, lots = [], suite = { metre: { n: 4, d: 4 } };
    let infos = {}, tempo = null, vu = false, image = 0, lettres = 0, pages = 0, lues = 0, signes = 0, t0 = performance.now();
    const respirer = async () => { if (performance.now() - t0 < 30) return; await souffler(); t0 = performance.now(); };
    for (let k = 1; k <= Math.min(doc.numPages, 80); k++) {
      const page = await doc.getPage(k), g = await releverPage(page, pdf, polices);
      await respirer();
      const f = { ...trier(g.formes), formes: g.formes }, tous = portees(f.h);
      image += Math.min(1, g.image); lettres += g.textes.length; lues += tous.length; signes += g.signes.length; pages++;
      if (tous.length && !vu) { vu = true; infos = entete(g, tous[0].haut, page.view[2]); tempo = allureDe(g, tous[0].haut); }
      for (const s of systemes(tous, f.v)) { await respirer(); lots.push({ n: s.length, l: lireSysteme(s, g, f, suite, tous) }); }
      page.cleanup();
    }
    const nb = Math.max(0, ...lots.map((q) => q.n)), mesures = lots.flatMap((q) => q.l);
    if (nb > 4) throw refuser('orchestre', nb);
    if (mesures.reduce((s, m) => s + m.l.reduce((n, a) => n + a.notes.length, 0), 0) < 4) throw refuser(vu && (signes || lues / pages >= 3) ? 'illisible' : image / pages > 0.4 && lettres / pages < 400 ? 'scan' : 'hors');
    for (const { n, l } of lots) if (n > 1 && n < nb) for (const m of l) {
      m.cles = [...Array(nb - n).fill('G'), ...m.cles];
      for (const a of m.l) { a.p += nb - n; for (const x of a.notes) x.p += nb - n; }
    }
    const titre = infos.titre || nom.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim();
    return { xml: ecrire(mesures, { titre, auteur: infos.auteur, tempo }, nb), titre, portees: nb, coupe: doc.numPages > 80, mesures: mesures.length, douteuses: mesures.flatMap((m, i) => ((m.juste || (i === mesures.length - 1 && m.total < m.lg)) && !m.octave ? [] : [i + 1])) };
  } finally { tache.destroy(); }
}
