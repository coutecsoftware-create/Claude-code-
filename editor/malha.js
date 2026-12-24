// Núcleo de malha do editor. Sem three.js e sem tela: só dados e contas.
// Uma malha é { v: [[x,y,z], …], f: [{ v: [índices em ordem anti-horária], m: material }, …] }.
// Nenhuma função altera a malha recebida: todas devolvem uma nova. É isso que torna o desfazer barato.

export const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vezes = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const comp = a => Math.hypot(a[0], a[1], a[2]);
export const uni = a => { const l = comp(a); return l > 1e-12 ? vezes(a, 1 / l) : [0, 0, 0]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const media = ps => vezes(ps.reduce(soma, [0, 0, 0]), 1 / (ps.length || 1));
export const chave = (a, b) => a < b ? a + '_' + b : b + '_' + a;
export const pontas = k => k.split('_').map(Number);

const nova = (m, extra = []) => ({ v: m.v.concat(extra), f: m.f });
export const copia = m => ({ v: m.v.map(p => p.slice()), f: m.f.map(f => ({ v: f.v.slice(), m: f.m })) });

// Normal de Newell (comprimento = 2 × área), boa para faces com qualquer número de lados.
export function normalBruta(m, f) {
  let x = 0, y = 0, z = 0; const n = f.v.length;
  for (let i = 0; i < n; i++) {
    const a = m.v[f.v[i]], b = m.v[f.v[(i + 1) % n]];
    x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}
export const normal = (m, f) => uni(normalBruta(m, f));
export const centro = (m, f) => media(f.v.map(i => m.v[i]));

// Vizinhança: aresta → faces que a usam.
export function arestas(m) {
  const mapa = new Map();
  m.f.forEach((f, fi) => f.v.forEach((a, i) => {
    const b = f.v[(i + 1) % f.v.length], k = chave(a, b);
    const e = mapa.get(k); if (e) e.push(fi); else mapa.set(k, [fi]);
  }));
  return mapa;
}
export function facesDoVertice(m) {
  const r = m.v.map(() => []);
  m.f.forEach((f, i) => f.v.forEach(v => r[v].push(i)));
  return r;
}
export function normaisDeVertice(m) {
  const r = m.v.map(() => [0, 0, 0]);
  for (const f of m.f) { const n = normalBruta(m, f); for (const v of f.v) { r[v][0] += n[0]; r[v][1] += n[1]; r[v][2] += n[2]; } }
  return r.map(uni);
}

// Tira vértices repetidos em sequência, faces degeneradas e vértices soltos. Devolve também o mapa antigo → novo.
export function limpa(m, manter = null) {
  const f = [], origem = [];
  m.f.forEach((x, i) => {
    const v = x.v.filter((a, j) => a !== x.v[(j + 1) % x.v.length]);
    if (new Set(v).size >= 3) { f.push({ v, m: x.m || 0 }); origem.push(i); }
  });
  const usado = new Set(manter || []); for (const x of f) for (const v of x.v) usado.add(v);
  const mapa = new Map(), v = [];
  m.v.forEach((p, i) => { if (usado.has(i)) { mapa.set(i, v.length); v.push(p); } });
  for (const x of f) x.v = x.v.map(i => mapa.get(i));
  return { malha: { v, f }, mapa, origem };
}
export function solda(m, eps = 1e-4) {
  const grade = new Map(), dest = [], q = p => p.map(c => Math.floor(c / eps));
  m.v.forEach((p, i) => {
    const [x, y, z] = q(p);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++)
      for (const j of grade.get(`${x + a},${y + b},${z + c}`) || []) if (comp(sub(m.v[j], p)) <= eps) { dest[i] = j; return; }
    dest[i] = i; const k = `${x},${y},${z}`; if (grade.has(k)) grade.get(k).push(i); else grade.set(k, [i]);
  });
  return limpa({ v: m.v, f: m.f.map(f => ({ v: f.v.map(i => dest[i]), m: f.m })) }).malha;
}

/* ---------- Formas ---------- */
const F = (v, m = 0) => ({ v, m });
export const formas = {
  cubo({ t = 2 } = {}) {
    const h = t / 2, v = []; for (const y of [-h, h]) for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]]) v.push([x, y, z]);
    return { v, f: [F([0, 1, 2, 3]), F([7, 6, 5, 4]), F([0, 4, 5, 1]), F([1, 5, 6, 2]), F([2, 6, 7, 3]), F([3, 7, 4, 0])] };
  },
  plano({ t = 2, n = 1 } = {}) {
    const v = [], f = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) v.push([(j / n - .5) * t, 0, (i / n - .5) * t]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; f.push(F([a, a + n + 1, a + n + 2, a + 1])); }
    return { v, f };
  },
  // Sólido de revolução: perfil de [raio, altura] de baixo para cima. Raio 0 vira ponta.
  torno({ perfil, n = 16 }) {
    const v = [], f = [], an = [];
    for (const [r, y] of perfil) {
      if (r < 1e-6) { an.push([v.length]); v.push([0, y, 0]); continue; }
      const a = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; a.push(v.length); v.push([Math.sin(t) * r, y, Math.cos(t) * r]); } an.push(a);
    }
    for (let k = 0; k + 1 < an.length; k++) for (let i = 0; i < n; i++) {
      const A = an[k], B = an[k + 1], j = (i + 1) % n;
      if (A.length === 1 && B.length === 1) continue;
      f.push(F(A.length === 1 ? [A[0], B[j], B[i]] : B.length === 1 ? [A[i], A[j], B[0]] : [A[i], A[j], B[j], B[i]]));
    }
    if (an[0].length > 1) f.push(F(an[0].slice().reverse())); const u = an[an.length - 1]; if (u.length > 1) f.push(F(u.slice()));
    return { v, f };
  },
  cilindro({ r = 1, h = 2, n = 16 } = {}) { return formas.torno({ perfil: [[r, -h / 2], [r, h / 2]], n }); },
  cone({ r = 1, h = 2, n = 16 } = {}) { return formas.torno({ perfil: [[r, -h / 2], [0, h / 2]], n }); },
  esfera({ r = 1, n = 16 } = {}) {
    const k = Math.max(3, Math.round(n / 2)), p = []; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI; p.push([i % k ? Math.sin(a) * r : 0, -Math.cos(a) * r]); }
    return formas.torno({ perfil: p, n });
  },
  icosfera({ r = 1, n = 2 } = {}) {
    const g = (1 + Math.sqrt(5)) / 2; let v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(uni);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < n; s++) {
      const c = new Map(), meio = (a, b) => { const k = chave(a, b); if (!c.has(k)) { c.set(k, v.length); v.push(uni(soma(v[a], v[b]))); } return c.get(k); };
      f = f.flatMap(([a, b, d]) => { const x = meio(a, b), y = meio(b, d), z = meio(d, a); return [[a, x, z], [b, y, x], [d, z, y], [x, y, z]]; });
    }
    return { v: v.map(p => vezes(p, r)), f: f.map(x => F(x)) };
  },
  rosca({ r = 1, r2 = .35, n = 24, k = 12 } = {}) {
    const v = [], f = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i / n * 2 * Math.PI, b = j / k * 2 * Math.PI, d = r + Math.cos(b) * r2; v.push([Math.sin(a) * d, Math.sin(b) * r2, Math.cos(a) * d]); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (i + 1) % n, b = (j + 1) % k; f.push(F([i * k + j, a * k + j, a * k + b, i * k + b])); }
    return { v, f };
  },
};

/* ---------- Operações de edição ---------- */
// Todas devolvem { malha, tipo, sel } — sel é um Set de índices (v, f) ou de chaves de aresta (e) — ou null se não se aplica.

function componentes(m, faces) {
  const sel = new Set(faces), E = arestas(m), visto = new Set(), r = [];
  for (const ini of sel) {
    if (visto.has(ini)) continue; const c = [], fila = [ini]; visto.add(ini);
    while (fila.length) { const fi = fila.pop(), f = m.f[fi]; c.push(fi); f.v.forEach((a, i) => { for (const g of E.get(chave(a, f.v[(i + 1) % f.v.length]))) if (sel.has(g) && !visto.has(g)) { visto.add(g); fila.push(g); } }); }
    r.push(c);
  }
  return r;
}

export function extrudarFaces(m, sel, { d = .5, sep = false } = {}) {
  if (!sel.size) return null;
  const v = m.v.slice(), f = m.f.slice(), E = arestas(m);
  for (const grupo of sep ? [...sel].map(x => [x]) : componentes(m, sel)) {
    const G = new Set(grupo), nv = new Map(), somaN = new Map(), bordas = [];
    for (const fi of grupo) {
      const x = m.f[fi], n = normal(m, x);
      x.v.forEach((a, i) => {
        const b = x.v[(i + 1) % x.v.length]; if (!somaN.has(a)) somaN.set(a, []); somaN.get(a).push(n);
        const viz = E.get(chave(a, b)); if (viz.filter(g => G.has(g)).length === 1) bordas.push([a, b, viz.length === 1, x.m]);
      });
    }
    for (const [a, ns] of somaN) {
      // Desloca mantendo a espessura: compensa o ângulo entre as faces vizinhas.
      const n = uni(ns.reduce(soma)), c = Math.max(.35, ns.reduce((s, k) => s + dot(k, n), 0) / ns.length);
      nv.set(a, v.length); v.push(soma(m.v[a], vezes(n, d / c)));
    }
    const solta = bordas.length && bordas.every(b => b[2]);
    for (const fi of grupo) { const x = m.f[fi]; if (solta) f.push({ v: x.v.slice().reverse(), m: x.m }); f[fi] = { v: x.v.map(a => nv.get(a)), m: x.m }; }
    for (const [a, b, , mt] of bordas) f.push({ v: [a, b, nv.get(b), nv.get(a)], m: mt });
  }
  const r = limpa({ v, f }); return { malha: r.malha, tipo: 'f', sel: new Set(r.origem.map((o, i) => sel.has(o) ? i : -1).filter(i => i >= 0)) };
}

// Puxa abas a partir de arestas de borda.
export function extrudarArestas(m, sel, { d = .5 } = {}) {
  const E = arestas(m), v = m.v.slice(), f = m.f.slice(), dir = new Map(), bs = [];
  for (const k of sel) {
    const viz = E.get(k); if (!viz || viz.length !== 1) continue;
    const x = m.f[viz[0]]; let [a, b] = pontas(k); if (x.v[(x.v.indexOf(a) + 1) % x.v.length] !== b) [a, b] = [b, a];
    const fora = uni(cruz(sub(m.v[b], m.v[a]), normal(m, x))); for (const i of [a, b]) dir.set(i, soma(dir.get(i) || [0, 0, 0], fora)); bs.push([a, b, x.m]);
  }
  if (!bs.length) return null;
  const nv = new Map(); for (const [i, n] of dir) { nv.set(i, v.length); v.push(soma(m.v[i], vezes(uni(n), d))); }
  for (const [a, b, mt] of bs) f.push({ v: [b, a, nv.get(a), nv.get(b)], m: mt });
  return { malha: { v, f }, tipo: 'e', sel: new Set(bs.map(([a, b]) => chave(nv.get(a), nv.get(b)))) };
}

// Canto deslocado para dentro da face: d1 é o recuo da aresta que chega, d2 o da que sai.
function canto(p, ant, prox, n, d1, d2) {
  if (!d1 && !d2) return p;
  const e1 = uni(sub(ant, p)), e2 = uni(sub(prox, p)), s = dot(cruz(e2, e1), n);
  if (Math.abs(s) < 1e-3) return soma(p, vezes(cruz(n, e2), Math.max(d1, d2)));
  return soma(p, soma(vezes(e1, d2 / s), vezes(e2, d1 / s)));
}

export function inserir(m, sel, { t = .2 } = {}) {
  if (!sel.size) return null;
  const v = m.v.slice(), f = m.f.slice();
  for (const fi of sel) {
    const x = m.f[fi], n = normal(m, x), P = x.v.map(i => m.v[i]), k = P.length, c = media(P);
    // Limita pelo raio aproximado da face para ela não virar do avesso.
    const raio = Math.min(...P.map((p, i) => { const q = P[(i + 1) % k]; return comp(cruz(sub(q, p), sub(c, p))) / (comp(sub(q, p)) || 1); }));
    const d = Math.min(t, raio * .98), ids = P.map((p, i) => v.push(canto(p, P[(i + k - 1) % k], P[(i + 1) % k], n, d, d)) - 1);
    x.v.forEach((a, i) => { const j = (i + 1) % k; f.push({ v: [a, x.v[j], ids[j], ids[i]], m: x.m }); }); f[fi] = { v: ids, m: x.m };
  }
  return { malha: { v, f }, tipo: 'f', sel: new Set(sel) };
}

// Chanfro: recua os cantos das arestas escolhidas, cria uma face por aresta e fecha cada vértice.
export function chanfrar(m, sel, { l = .15 } = {}) {
  const E = arestas(m), S = new Set([...sel].filter(k => E.get(k)?.length === 2)); if (!S.size) return null;
  let menor = Infinity; const toca = new Set([...S].flatMap(pontas));
  for (const k of E.keys()) { const [a, b] = pontas(k); if (toca.has(a) || toca.has(b)) menor = Math.min(menor, comp(sub(m.v[a], m.v[b]))); }
  const w = Math.min(l, menor * .45), v = m.v.slice(), f = [], de = new Map();
  const ponto = (a, p) => { if (comp(sub(p, m.v[a])) < 1e-7) return a; const L = de.get(a) || de.set(a, []).get(a); for (const i of L) if (comp(sub(v[i], p)) < 1e-5) return i; v.push(p); L.push(v.length - 1); return v.length - 1; };
  const c = m.f.map(x => { const n = normal(m, x), k = x.v.length; return x.v.map((a, i) => { const p = x.v[(i + k - 1) % k], q = x.v[(i + 1) % k]; return ponto(a, canto(m.v[a], m.v[p], m.v[q], n, S.has(chave(p, a)) ? w : 0, S.has(chave(a, q)) ? w : 0)); }); });
  const cantoDe = (fi, a) => c[fi][m.f[fi].v.indexOf(a)], outra = (k, fi) => E.get(k).find(g => g !== fi);
  // Face sem chanfro espremida entre duas que recuaram: a quina antiga some e sobra só o corte.
  const some = (fi, a) => { const x = m.f[fi].v, i = x.indexOf(a), k = x.length; return c[fi][i] === a && [x[(i + k - 1) % k], x[(i + 1) % k]].every(b => { const g = outra(chave(a, b), fi); return !S.has(chave(a, b)) && g !== undefined && cantoDe(g, a) !== a; }); };
  m.f.forEach((x, fi) => {
    const r = [], k = x.v.length;
    x.v.forEach((a, i) => {
      const b = x.v[(i + 1) % k], ke = chave(a, b), g = outra(ke, fi); if (!some(fi, a)) r.push(c[fi][i]);
      if (g === undefined || S.has(ke)) return;
      // Aresta sem chanfro: se o canto da vizinha escorregou por ela, este lado recebe o mesmo ponto.
      const pa = c[fi][i], pb = c[fi][(i + 1) % k], A = v[pa], ab = sub(v[pb], A), L = dot(ab, ab);
      [cantoDe(g, a), cantoDe(g, b)].filter(q => q !== pa && q !== pb).map(q => [dot(sub(v[q], A), ab) / L, q]).filter(([t]) => t > 1e-6 && t < 1 - 1e-6).sort((p, q) => p[0] - q[0]).forEach(([, q]) => r.push(q));
    });
    f.push({ v: r, m: x.m });
  });
  const marcadas = [];
  for (const k of S) { let [a, b] = pontas(k); const [g, h] = E.get(k), x = m.f[g]; if (x.v[(x.v.indexOf(a) + 1) % x.v.length] !== b) [a, b] = [b, a]; marcadas.push(f.length); f.push({ v: [cantoDe(g, b), cantoDe(g, a), cantoDe(h, a), cantoDe(h, b)], m: x.m }); }
  const FV = facesDoVertice(m);
  for (const a of toca) {
    // Percorre as faces em volta do vértice, sempre pela aresta que chega nele.
    const chega = fi => { const x = m.f[fi].v, i = x.indexOf(a); return chave(x[(i + x.length - 1) % x.length], a); }, sai = fi => { const x = m.f[fi].v; return chave(a, x[(x.indexOf(a) + 1) % x.length]); };
    let ini = FV[a][0]; for (let i = 0, g = ini; i < FV[a].length; i++) { g = outra(sai(g), g); if (g === undefined || g === ini) break; ini = g; if (i === FV[a].length - 1) ini = FV[a][0]; }
    const pts = []; let g = ini; for (let i = 0; i < FV[a].length && g !== undefined; i++) { if (!some(g, a)) pts.push(cantoDe(g, a)); g = outra(chega(g), g); if (g === ini) break; }
    const u = pts.filter((p, i) => p !== pts[(i + 1) % pts.length]);
    if (new Set(u).size >= 3) { marcadas.push(f.length); f.push({ v: u, m: m.f[ini].m }); }
  }
  const M = new Set(marcadas), r = limpa({ v, f });
  if (aberta(r.malha) > aberta(m)) return null; // Quina reentrante que esta conta não resolve: melhor recusar do que furar a malha.
  return { malha: r.malha, tipo: 'f', sel: new Set(r.origem.map((o, i) => M.has(o) ? i : -1).filter(i => i >= 0)) };
}

// Corte em anel: atravessa os quadriláteros a partir de uma aresta.
export function cortar(m, sel, { n = 1, pos = 0 } = {}) {
  const k0 = [...sel][0]; if (!k0) return null; const E = arestas(m); if (!E.has(k0)) return null;
  n = Math.round(n); const v = m.v.slice(), pts = new Map(), feitas = new Map(), novasF = [], anel = [];
  const divide = (a, b) => { const k = chave(a, b); if (!pts.has(k)) { const ids = []; for (let i = 1; i <= n; i++) { let t = i / (n + 1); t += pos * .5 * (n === 1 ? 1 : 1 / (n + 1)) * .98; ids.push(v.push(mix(m.v[a], m.v[b], t)) - 1); } pts.set(k, { a, ids }); } const e = pts.get(k); return e.a === a ? e.ids : e.ids.slice().reverse(); };
  const [a0, b0] = pontas(k0); divide(a0, b0);
  for (const inicio of E.get(k0)) {
    let [a, b] = [a0, b0], fi = inicio;
    while (fi !== undefined && m.f[fi].v.length === 4) {
      if (feitas.has(fi)) break;
      const q = m.f[fi].v, i = q.indexOf(a), frente = q[(i + 1) % 4] === b, d = frente ? q[(i + 3) % 4] : q[(i + 1) % 4], c = q.find(x => x !== a && x !== b && x !== d);
      const A = [a, ...divide(a, b), b], D = [d, ...divide(d, c), c], qs = [];
      for (let j = 0; j <= n; j++) qs.push({ v: frente ? [A[j], A[j + 1], D[j + 1], D[j]] : [A[j + 1], A[j], D[j], D[j + 1]], m: m.f[fi].m });
      for (let j = 1; j <= n; j++) anel.push(chave(A[j], D[j]));
      feitas.set(fi, true); novasF.push(...qs); fi = E.get(chave(c, d)).find(g => g !== fi); [a, b] = [d, c];
    }
  }
  if (!feitas.size) return null;
  const f = []; m.f.forEach((x, i) => { if (feitas.has(i)) return; f.push({ v: x.v.flatMap((a, j) => { const b = x.v[(j + 1) % x.v.length]; return pts.has(chave(a, b)) ? [a, ...divide(a, b)] : [a]; }), m: x.m }); });
  // Um quadrilátero cruzado duas vezes pelo mesmo anel deixaria pontos soltos: recusa.
  for (const fi of feitas.keys()) { const q = m.f[fi].v; if (q.filter((a, j) => pts.has(chave(a, q[(j + 1) % 4]))).length > 2) return null; }
  return { malha: { v, f: f.concat(novasF) }, tipo: 'e', sel: new Set(anel) };
}

export function subdividir(m, sel) {
  if (!sel.size) return null; const v = m.v.slice(), meio = new Map(), f = [], ns = new Set();
  const M = (a, b) => { const k = chave(a, b); if (!meio.has(k)) meio.set(k, v.push(mix(m.v[a], m.v[b], .5)) - 1); return meio.get(k); };
  for (const fi of sel) { const x = m.f[fi], k = x.v.length, c = v.push(centro(m, x)) - 1; x.v.forEach((a, i) => { ns.add(f.length); f.push({ v: [a, M(a, x.v[(i + 1) % k]), c, M(x.v[(i + k - 1) % k], a)], m: x.m }); }); }
  m.f.forEach((x, i) => { if (!sel.has(i)) f.push({ v: x.v.flatMap((a, j) => { const k = chave(a, x.v[(j + 1) % x.v.length]); return meio.has(k) ? [a, meio.get(k)] : [a]; }), m: x.m }); });
  return { malha: { v, f }, tipo: 'f', sel: ns };
}

export function apagar(m, tipo, sel) {
  if (!sel.size) return null;
  const some = tipo === 'f' ? (x, i) => sel.has(i) : tipo === 'v' ? x => x.v.some(a => sel.has(a)) : x => x.v.some((a, i) => sel.has(chave(a, x.v[(i + 1) % x.v.length])));
  return { malha: limpa({ v: m.v, f: m.f.filter((x, i) => !some(x, i)) }).malha, tipo, sel: new Set() };
}

export function vertices(m, tipo, sel) {
  if (tipo === 'v') return new Set(sel); const r = new Set();
  if (tipo === 'e') for (const k of sel) pontas(k).forEach(a => r.add(a)); else for (const i of sel) m.f[i]?.v.forEach(a => r.add(a));
  return r;
}
export function converter(m, de, sel, para) {
  if (de === para) return new Set(sel); const V = vertices(m, de, sel); if (para === 'v') return V;
  if (para === 'f') { const r = new Set(); m.f.forEach((x, i) => { if (x.v.every(a => V.has(a))) r.add(i); }); return r; }
  return new Set([...arestas(m).keys()].filter(k => pontas(k).every(a => V.has(a))));
}
export function expandir(m, tipo, sel) {
  const V = vertices(m, tipo, sel), N = new Set(V); for (const x of m.f) if (x.v.some(a => V.has(a))) x.v.forEach(a => N.add(a));
  return tipo === 'f' ? new Set(m.f.map((x, i) => x.v.some(a => V.has(a)) ? i : -1).filter(i => i >= 0)) : converter(m, 'v', N, tipo);
}
// Laço de arestas: segue em frente pelos vértices com quatro arestas; em borda, segue a borda.
export function laco(m, k0) {
  const E = arestas(m), r = new Set([k0]), por = new Map(); for (const k of E.keys()) for (const a of pontas(k)) { if (!por.has(a)) por.set(a, []); por.get(a).push(k); }
  const borda = E.get(k0)?.length === 1;
  for (let atual of pontas(k0)) { let k = k0; for (;;) {
    const L = por.get(atual), fs = E.get(k); let p;
    if (borda) p = L.find(x => x !== k && E.get(x).length === 1); else if (L.length === 4) p = L.find(x => x !== k && !E.get(x).some(g => fs.includes(g)));
    if (!p || r.has(p)) break; r.add(p); const [a, b] = pontas(p); atual = a === atual ? b : a; k = p; } }
  return r;
}

export function juntar(m, tipo, sel) {
  const V = vertices(m, tipo, sel); if (V.size < 2) return null; const alvo = Math.min(...V), v = m.v.slice(); v[alvo] = media([...V].map(i => m.v[i]));
  const r = limpa({ v, f: m.f.map(x => ({ v: x.v.map(a => V.has(a) ? alvo : a), m: x.m })) });
  return { malha: r.malha, tipo: 'v', sel: new Set(r.mapa.has(alvo) ? [r.mapa.get(alvo)] : []) };
}

export function preencher(m, tipo, sel) {
  const V = [...vertices(m, tipo, sel)]; if (V.length < 3) return null;
  const E = arestas(m), viz = new Map(V.map(a => [a, []])); for (const [k, fs] of E) { const [a, b] = pontas(k); if (fs.length === 1 && viz.has(a) && viz.has(b)) { viz.get(a).push(b); viz.get(b).push(a); } }
  let ordem = null;
  if (V.every(a => viz.get(a).length === 2)) { ordem = [V[0]]; let ant = -1, at = V[0]; for (;;) { const p = viz.get(at).find(x => x !== ant && x !== ordem[0]) ?? null; if (p === null || ordem.includes(p)) break; ordem.push(p); ant = at; at = p; } if (ordem.length !== V.length) ordem = null; }
  if (!ordem) {
    const P = V.map(i => m.v[i]), c = media(P); let n = [0, 0, 0]; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let x = cruz(sub(P[i], c), sub(P[j], c)); if (dot(x, n) < 0) x = vezes(x, -1); n = soma(n, x); }
    n = uni(n); if (!comp(n)) return null; const e1 = uni(sub(P[0], vezes(n, dot(sub(P[0], c), n))).map((x, i) => x - c[i])), e2 = cruz(n, e1);
    ordem = V.slice().sort((a, b) => { const g = i => { const d = sub(m.v[i], c); return Math.atan2(dot(d, e2), dot(d, e1)); }; return g(a) - g(b); });
  }
  if (m.f.some(x => x.v.length === ordem.length && x.v.every(a => ordem.includes(a)))) return null;
  // Fica orientada ao contrário da vizinha que compartilha uma aresta.
  let mt = 0; for (let i = 0; i < ordem.length; i++) { const a = ordem[i], b = ordem[(i + 1) % ordem.length], fs = E.get(chave(a, b)); if (!fs) continue; const x = m.f[fs[0]]; mt = x.m; if (x.v[(x.v.indexOf(a) + 1) % x.v.length] === b) ordem.reverse(); break; }
  return { malha: { v: m.v, f: m.f.concat({ v: ordem, m: mt }) }, tipo: 'f', sel: new Set([m.f.length]) };
}

export const inverter = (m, sel) => ({ malha: { v: m.v, f: m.f.map((x, i) => !sel || sel.has(i) ? { v: x.v.slice().reverse(), m: x.m } : x) }, tipo: 'f', sel: new Set(sel || []) });

// Deixa todas as faces coerentes e viradas para fora.
export function normaisParaFora(m) {
  const E = arestas(m), f = m.f.map(x => ({ v: x.v.slice(), m: x.m })), visto = new Set();
  const segue = (x, a, b) => x.v[(x.v.indexOf(a) + 1) % x.v.length] === b;
  for (let i = 0; i < f.length; i++) {
    if (visto.has(i)) continue; const g = [i], fila = [i]; visto.add(i);
    while (fila.length) { const x = f[fila.pop()]; x.v.forEach((a, j) => { const b = x.v[(j + 1) % x.v.length], fs = E.get(chave(a, b)); if (fs.length === 2) for (const h of fs) if (!visto.has(h)) { if (segue(f[h], a, b)) f[h].v.reverse(); visto.add(h); g.push(h); fila.push(h); } }); }
    if (volume({ v: m.v, f: g.map(h => f[h]) }) < 0) g.forEach(h => f[h].v.reverse());
  }
  return { v: m.v, f };
}
export function volume(m) { let s = 0; for (const x of m.f) for (let i = 1; i + 1 < x.v.length; i++) s += dot(m.v[x.v[0]], cruz(m.v[x.v[i]], m.v[x.v[i + 1]])); return s / 6; }
export const aberta = m => [...arestas(m).values()].filter(f => f.length !== 2).length;

/* ---------- Modificadores ---------- */
// Catmull-Clark, a partir da regra publicada em 1978.
export function suavizar(m, niveis = 1) {
  for (let s = 0; s < niveis; s++) {
    const E = arestas(m), nV = m.v.length, v = new Array(nV), cs = m.f.map(x => centro(m, x)), ponto = new Map(), ac = m.v.map(() => ({ f: [0, 0, 0], nf: 0, e: [0, 0, 0], ne: 0, b: [0, 0, 0], nb: 0 }));
    m.f.forEach((x, i) => x.v.forEach(a => { ac[a].f = soma(ac[a].f, cs[i]); ac[a].nf++; }));
    for (const [k, fs] of E) { const [a, b] = pontas(k), M = mix(m.v[a], m.v[b], .5); for (const i of [a, b]) { ac[i].e = soma(ac[i].e, M); ac[i].ne++; if (fs.length !== 2) { ac[i].b = soma(ac[i].b, M); ac[i].nb++; } } ponto.set(k, fs.length === 2 ? mix(M, mix(cs[fs[0]], cs[fs[1]], .5), .5) : M); }
    m.v.forEach((p, i) => { const a = ac[i], n = a.nf; if (!n) v[i] = p; else if (a.nb) v[i] = a.nb === 2 && n > 1 ? soma(vezes(p, .5), vezes(a.b, .25)) : a.nb === 2 ? soma(vezes(p, .5), vezes(a.b, .25)) : p; else v[i] = vezes(soma(soma(vezes(a.f, 1 / n), vezes(a.e, 2 / a.ne)), vezes(p, n - 3)), 1 / n); });
    const id = new Map(); for (const [k, p] of ponto) id.set(k, v.push(p) - 1); const f = [];
    m.f.forEach((x, i) => { const c = v.push(cs[i]) - 1, k = x.v.length; x.v.forEach((a, j) => f.push({ v: [a, id.get(chave(a, x.v[(j + 1) % k])), c, id.get(chave(x.v[(j + k - 1) % k], a))], m: x.m })); });
    m = { v, f };
  }
  return m;
}
// Corta a malha no plano do centro e fica com um dos lados.
export function metade(m, eixo = 0, lado = 1) {
  const v = m.v.map(p => { if (Math.abs(p[eixo]) > 1e-3) return p; const q = p.slice(); q[eixo] = 0; return q; }), n = new Map(), f = [];
  for (const x of m.f) { const r = []; x.v.forEach((a, i) => { const b = x.v[(i + 1) % x.v.length], A = v[a][eixo] * lado, B = v[b][eixo] * lado; if (A >= 0) r.push(a); if (A * B < 0) { const k = chave(a, b); if (!n.has(k)) { const q = mix(v[a], v[b], A / (A - B)); q[eixo] = 0; n.set(k, v.push(q) - 1); } r.push(n.get(k)); } }); if (r.length > 2 && r.some(a => v[a][eixo] !== 0)) f.push({ v: r, m: x.m }); }
  return limpa({ v, f }).malha;
}
export function espelhar(m, { eixo = 0, lado = 0 } = {}) {
  m = metade(m, eixo, lado ? -1 : 1); const v = m.v.slice(), id = m.v.map((p, i) => { if (p[eixo] === 0) return i; const q = p.slice(); q[eixo] = -q[eixo]; return v.push(q) - 1; });
  return { v, f: m.f.concat(m.f.map(x => ({ v: x.v.map(a => id[a]).reverse(), m: x.m }))) };
}
export function repetir(m, { n = 3, x = 1.2, y = 0, z = 0, giro = 0 } = {}) {
  let mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9]; for (const p of m.v) for (let i = 0; i < 3; i++) { mi[i] = Math.min(mi[i], p[i]); ma[i] = Math.max(ma[i], p[i]); }
  const t = sub(ma, mi).map(a => a || 1), v = [], f = [];
  for (let k = 0; k < n; k++) { const b = v.length, a = giro * k * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); for (const p of m.v) { const q = [p[0] + x * t[0] * k, p[1] + y * t[1] * k, p[2] + z * t[2] * k]; v.push([q[0] * c + q[2] * s, q[1], q[2] * c - q[0] * s]); } for (const g of m.f) f.push({ v: g.v.map(i => i + b), m: g.m }); }
  return { v, f };
}
export function espessura(m, { e = .1 } = {}) {
  const N = normaisDeVertice(m), n = m.v.length, v = m.v.concat(m.v.map((p, i) => soma(p, vezes(N[i], -e)))), f = m.f.concat(m.f.map(x => ({ v: x.v.map(a => a + n).reverse(), m: x.m })));
  for (const [k, fs] of arestas(m)) if (fs.length === 1) { let [a, b] = pontas(k); const x = m.f[fs[0]]; if (x.v[(x.v.indexOf(a) + 1) % x.v.length] !== b) [a, b] = [b, a]; f.push({ v: [b, a, a + n, b + n], m: x.m }); }
  return { v, f };
}
export function arestasVivas(m, graus = 30) { const c = Math.cos(graus * Math.PI / 180), N = m.f.map(x => normal(m, x)); return new Set([...arestas(m)].filter(([, f]) => f.length === 2 && dot(N[f[0]], N[f[1]]) < c).map(e => e[0])); }
const faixaY = m => { let a = Infinity, b = -Infinity; for (const p of m.v) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } return [a, b - a || 1]; };
export function torcer(m, { g = 90 } = {}) { const [y0, h] = faixaY(m); return { v: m.v.map(p => { const a = (p[1] - y0) / h * g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; }), f: m.f }; }
export function afinar(m, { k = .5 } = {}) { const [y0, h] = faixaY(m); return { v: m.v.map(p => { const e = 1 - k * (p[1] - y0) / h; return [p[0] * e, p[1], p[2] * e]; }), f: m.f }; }
// Ruído de valor com três oitavas, para rochas e terrenos.
const acaso = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295 * 2 - 1; };
export function ruido(p, s) { const i = p.map(Math.floor), q = p.map((c, k) => { const t = c - i[k]; return t * t * (3 - 2 * t); }); let r = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, c >> 1 & 1, c >> 2]; r += acaso(i[0] + o[0], i[1] + o[1], i[2] + o[2], s) * o.reduce((w, b, k) => w * (b ? q[k] : 1 - q[k]), 1); } return r; }
export function enrugar(m, { a = .2, tam = 1, s = 1 } = {}) { const N = normaisDeVertice(m); return { v: m.v.map((p, i) => { let r = 0, w = 1; for (let o = 0; o < 3; o++) { r += ruido(vezes(p, 2 ** o / tam), s + o) * w; w /= 2; } return soma(p, vezes(N[i], r * a)); }), f: m.f }; }

export const modificadores = {
  suavizar: { nome: 'Suavizar', campos: { n: ['Níveis', 1, 1, 3, 1] }, roda: (m, p) => { let n = p.n; while (n > 1 && m.f.length * 4 ** n > 60000) n--; return suavizar(m, n); } },
  espelhar: { nome: 'Espelho', campos: { eixo: ['Eixo', 0, ['X', 'Y', 'Z']], lado: ['Copiar o lado', 0, ['+', '−']] }, roda: (m, p) => espelhar(m, p) },
  repetir: { nome: 'Repetir', campos: { n: ['Cópias', 3, 1, 40, 1], x: ['Distância X', 1.2, -5, 5, .05], y: ['Distância Y', 0, -5, 5, .05], z: ['Distância Z', 0, -5, 5, .05], giro: ['Giro por cópia', 0, -180, 180, 1] }, roda: repetir },
  chanfro: { nome: 'Chanfro', campos: { l: ['Largura', .08, 0, 1, .01], g: ['Só acima de (graus)', 30, 1, 90, 1] }, roda: (m, p) => p.l > 0 ? chanfrar(m, arestasVivas(m, p.g), p)?.malha || m : m },
  espessura: { nome: 'Espessura', campos: { e: ['Espessura', .1, -1, 1, .01] }, roda: espessura },
  torcer: { nome: 'Torcer', campos: { g: ['Graus', 90, -720, 720, 5] }, roda: torcer },
  afinar: { nome: 'Afinar', campos: { k: ['Quanto', .5, -2, 1, .01] }, roda: afinar },
  enrugar: { nome: 'Relevo', campos: { a: ['Altura', .2, -2, 2, .01], tam: ['Tamanho', 1, .1, 5, .05], s: ['Variação', 1, 1, 50, 1] }, roda: enrugar },
};
export function avaliar(m, mods) { for (const x of mods || []) if (x.on !== false && m.f.length) { const p = {}; for (const [k, c] of Object.entries(modificadores[x.t].campos)) p[k] = x[k] ?? c[1]; m = modificadores[x.t].roda(m, p); if (m.f.length > 150000) break; } return m; }

/* ---------- Escultura ---------- */
export function pincel(m, { tipo, p, n, raio, forca, mover, viz }) {
  const v = m.v; const novos = [];
  for (let i = 0; i < v.length; i++) {
    const d = comp(sub(v[i], p)); if (d >= raio) continue; const t = 1 - (d / raio) ** 2, w = t * t * forca;
    if (tipo === 'puxar') novos.push([i, soma(v[i], vezes(mover, t * t))]); else if (tipo === 'inflar') novos.push([i, soma(v[i], vezes(n, w * raio * .12))]);
    else if (tipo === 'alisar') { const L = viz[i]; if (L.length) novos.push([i, mix(v[i], media(L.map(j => v[j])), Math.min(1, w))]); }
    else if (tipo === 'achatar') novos.push([i, sub(v[i], vezes(n, dot(sub(v[i], p), n) * Math.min(1, w)))]);
  }
  for (const [i, q] of novos) v[i] = q; return novos.length;
}
export function vizinhos(m) { const r = m.v.map(() => []); for (const k of arestas(m).keys()) { const [a, b] = pontas(k); r[a].push(b); r[b].push(a); } return r; }

/* ---------- Para a tela ---------- */
export function triangular(m, x) {
  const n = x.v.length; if (n === 3) return [[0, 1, 2]];
  const N = normal(m, x), P = x.v.map(i => m.v[i]), ang = (a, b, c) => dot(cruz(sub(P[b], P[a]), sub(P[c], P[b])), N);
  if (n === 4) return ang(0, 1, 2) > 0 && ang(2, 3, 0) > 0 ? [[0, 1, 2], [0, 2, 3]] : [[1, 2, 3], [1, 3, 0]];
  const L = P.map((_, i) => i), r = [];
  while (L.length > 3) {
    let achou = -1;
    for (let i = 0; i < L.length; i++) {
      const a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length]; if (ang(a, b, c) <= 1e-12) continue;
      const dentro = q => [[a, b], [b, c], [c, a]].every(([s, t]) => dot(cruz(sub(P[t], P[s]), sub(P[q], P[s])), N) >= -1e-12);
      if (!L.some(q => q !== a && q !== b && q !== c && dentro(q))) { achou = i; r.push([a, b, c]); break; }
    }
    if (achou < 0) { achou = 0; r.push([L[L.length - 1], L[0], L[1]]); } L.splice(achou, 1);
  }
  r.push(L); return r;
}
// Vetores prontos para a placa de vídeo, agrupados por material. suave = ângulo máximo (graus) para arredondar o sombreado.
export function paraTela(m, suave = 0) {
  const N = m.f.map(x => normal(m, x)), brutas = suave ? m.f.map(x => normalBruta(m, x)) : null, FV = suave ? facesDoVertice(m) : null, lim = Math.cos(suave * Math.PI / 180);
  const mats = [...new Set(m.f.map(x => x.m || 0))].sort((a, b) => a - b), pos = [], nor = [], face = [], vert = [], grupos = [];
  for (const mt of mats) {
    const ini = pos.length / 3;
    m.f.forEach((x, fi) => {
      if ((x.m || 0) !== mt) return;
      const ns = suave ? x.v.map(a => { const s = [0, 0, 0]; for (const g of FV[a]) if (dot(N[g], N[fi]) >= lim) { s[0] += brutas[g][0]; s[1] += brutas[g][1]; s[2] += brutas[g][2]; } return uni(s); }) : null;
      for (const t of triangular(m, x)) { for (const i of t) { const p = m.v[x.v[i]], n = ns ? ns[i] : N[fi]; pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); vert.push(x.v[i]); } face.push(fi); }
    });
    grupos.push({ ini, n: pos.length / 3 - ini, m: mt });
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), face, vert, grupos };
}

/* ---------- Segunda leva: ligar, dissolver, arredondar, achatar, texturas ---------- */
// Segue arestas orientadas [a, b] e devolve os laços fechados, ou null se alguma ponta sobrar.
function lacos(pares) {
  const prox = new Map(); for (const [a, b] of pares) { if (prox.has(a)) return null; prox.set(a, b); }
  const r = []; while (prox.size) { const ini = prox.keys().next().value, L = []; let a = ini; do { const b = prox.get(a); if (b === undefined) return null; prox.delete(a); L.push(a); a = b; } while (a !== ini); r.push(L); } return r;
}
// Liga duas aberturas (ou duas faces) com uma faixa de faces.
export function ligar(m, tipo, sel) {
  let L, f = m.f;
  if (tipo === 'f') { if (sel.size !== 2) return null; L = [...sel].map(i => m.f[i].v.slice()); if (L[0].some(a => L[1].includes(a))) return null; f = m.f.filter((_, i) => !sel.has(i)); }
  else { const E = arestas(m), S = tipo === 'e' ? sel : converter(m, 'v', sel, 'e'), P = []; for (const k of S) { const fs = E.get(k); if (fs?.length !== 1) continue; const x = m.f[fs[0]].v; let [a, b] = pontas(k); if (x[(x.indexOf(a) + 1) % x.length] === b) [a, b] = [b, a]; P.push([a, b]); } L = P.length ? lacos(P) : null; if (L?.length !== 2) return null; }
  let [A, B] = L; if (A.length < B.length) [A, B] = [B, A]; B = B.slice().reverse(); const n = A.length, k = B.length, d = (i, j) => comp(sub(m.v[A[i % n]], m.v[B[j % k]]));
  let melhor = 0, md = Infinity; for (let s = 0; s < k; s++) { let t = 0; for (let i = 0; i < n; i++) t += d(i, s + Math.floor(i * k / n)); if (t < md) { md = t; melhor = s; } }
  B = B.map((_, j) => B[(j + melhor) % k]); const novas = [], mt = m.f[0]?.m || 0; let j = 0;
  for (let i = 0; i < n; i++) { const alvo = Math.floor((i + 1) * k / n), a = A[i], b = A[(i + 1) % n]; novas.push({ v: alvo > j ? [a, b, B[(j + 1) % k], B[j % k]] : [a, b, B[j % k]], m: mt }); j = alvo; }
  const r = { v: m.v, f: f.concat(novas) }; return { malha: r, tipo: 'f', sel: new Set(novas.map((_, i) => f.length + i)) };
}
export function dissolver(m, sel) {
  if (sel.size < 2) return null; const some = new Set(), novas = [];
  for (const g of componentes(m, sel)) { if (g.length < 2) continue; const D = new Map(); for (const i of g) m.f[i].v.forEach((a, j, L) => { const b = L[(j + 1) % L.length]; D.has(b + '>' + a) ? D.delete(b + '>' + a) : D.set(a + '>' + b, [a, b]); }); const L = lacos([...D.values()]); if (L?.length !== 1) return null; g.forEach(i => some.add(i)); novas.push({ v: L[0], m: m.f[g[0]].m }); }
  if (!novas.length) return null; const f = m.f.filter((_, i) => !some.has(i)), r = limpa({ v: m.v, f: f.concat(novas) }); return { malha: r.malha, tipo: 'f', sel: new Set(novas.map((_, i) => f.length + i)) };
}
// Chanfro arredondado: corta de novo as quinas do corte anterior, cada vez mais fino.
export function arredondar(m, sel, { l = .15, n = 1 } = {}) {
  let r = chanfrar(m, sel, { l }); if (!r) return null;
  for (let k = 1, w = l * .37; k < n; k++, w *= .5) { const E = arestas(r.malha), S = new Set(); for (const [c, f] of E) if (f.length === 2 && (r.sel.has(f[0]) || r.sel.has(f[1])) && dot(normal(r.malha, r.malha.f[f[0]]), normal(r.malha, r.malha.f[f[1]])) < .985) S.add(c); const antes = r, q = S.size ? chanfrar(r.malha, S, { l: w }) : null; if (!q) return antes; const c = new Set(q.sel); q.malha.f.forEach((x, i) => { if (i < antes.malha.f.length && antes.sel.has(i)) c.add(i); }); r = { ...q, sel: c }; }
  return r;
}
export function achatar(m, tipo, sel, { eixo = 1 } = {}) { const V = vertices(m, tipo, sel); if (V.size < 2) return null; const c = media([...V].map(i => m.v[i]))[eixo]; return { malha: { v: m.v.map((p, i) => { if (!V.has(i)) return p; const q = p.slice(); q[eixo] = c; return q; }), f: m.f }, tipo, sel }; }
export function ligados(m, tipo, sel) { let V = vertices(m, tipo, sel), n = -1; const viz = vizinhos(m), fila = [...V]; while (fila.length) for (const b of viz[fila.pop()]) if (!V.has(b)) { V.add(b); fila.push(b); } return tipo === 'v' ? V : converter(m, 'v', V, tipo); }
export function curvar(m, { g = 90 } = {}) { const [y0, H] = faixaY(m), a = g * Math.PI / 180; if (Math.abs(a) < 1e-3) return m; const R = H / a; return { v: m.v.map(p => { const t = (p[1] - y0) / H * a, r = R - p[0]; return [R - r * Math.cos(t), y0 + r * Math.sin(t), p[2]]; }), f: m.f }; }
export function esferizar(m, { k = .5 } = {}) { const c = media(m.v), R = m.v.reduce((s, p) => s + comp(sub(p, c)), 0) / m.v.length; return { v: m.v.map(p => mix(p, soma(c, vezes(uni(sub(p, c)), R)), k)), f: m.f }; }
export function ondular(m, { a = .15, c = 1, fase = 0 } = {}) { return { v: m.v.map(p => [p[0], p[1] + Math.sin((Math.hypot(p[0], p[2]) / c + fase) * Math.PI * 2) * a, p[2]]), f: m.f }; }
export function armacao(m, { l = .1, e = .08 } = {}) { const n = m.f.length, r = inserir(m, new Set(m.f.keys()), { t: l }).malha; return espessura(limpa({ v: r.v, f: r.f.slice(n) }).malha, { e }); }
Object.assign(modificadores, {
  corte: { nome: 'Corte com objeto', alvo: true, campos: { op: ['Conta', 0, ['Cortar', 'Unir', 'Só o comum']] }, roda: m => m }, // a conta usa outro objeto: é feita em app.js
  chanfro: { nome: 'Chanfro', campos: { l: ['Largura', .08, 0, 1, .01], n: ['Suavidade', 1, 1, 3, 1], g: ['Só acima de (graus)', 30, 1, 90, 1] }, roda: (m, p) => p.l > 0 ? arredondar(m, arestasVivas(m, p.g), p)?.malha || m : m },
  curvar: { nome: 'Curvar', campos: { g: ['Graus', 90, -360, 360, 5] }, roda: curvar },
  esferizar: { nome: 'Esferizar', campos: { k: ['Quanto', .5, -1, 2, .01] }, roda: esferizar },
  ondular: { nome: 'Ondas', campos: { a: ['Altura', .15, 0, 2, .01], c: ['Comprimento', 1, .1, 10, .05], fase: ['Fase', 0, 0, 1, .01] }, roda: ondular },
  armacao: { nome: 'Armação', campos: { l: ['Largura', .1, .01, 1, .01], e: ['Espessura', .08, .01, 1, .01] }, roda: armacao },
});
Object.assign(formas, {
  tubo({ r = 1, ri = .7, h = 2, n = 24 } = {}) { const v = [], f = [], P = [[r, -h / 2], [r, h / 2], [ri, h / 2], [ri, -h / 2]]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; for (const [q, y] of P) v.push([Math.sin(a) * q, y, Math.cos(a) * q]); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (i + 1) % n, l = (k + 1) % 4; f.push(F([i * 4 + k, j * 4 + k, j * 4 + l, i * 4 + l])); } return { v, f }; },
  capsula({ r = .6, h = 1, n = 20 } = {}) { const p = [], k = 6; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI / 2; p.push([i ? Math.sin(a) * r : 0, -h / 2 - Math.cos(a) * r]); } for (let i = k; i >= 0; i--) { const a = i / k * Math.PI / 2; p.push([i ? Math.sin(a) * r : 0, h / 2 + Math.cos(a) * r]); } return formas.torno({ perfil: p, n }); },
  engrenagem({ r = 1, dentes = 12, h = .4, furo = .3 } = {}) { const p = []; for (let i = 0; i < dentes; i++) for (const [t, q] of [[0, .82], [.18, .82], [.3, 1], [.62, 1], [.74, .82]].slice(1)) { const a = (i + t) / dentes * Math.PI * 2; p.push([Math.sin(a) * r * q, Math.cos(a) * r * q, a]); } const n = p.length, v = [], f = []; for (const [x, z, a] of p) v.push([x, -h / 2, z], [x, h / 2, z], [Math.sin(a) * furo, h / 2, Math.cos(a) * furo], [Math.sin(a) * furo, -h / 2, Math.cos(a) * furo]); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (i + 1) % n, l = (k + 1) % 4; f.push(F([i * 4 + k, j * 4 + k, j * 4 + l, i * 4 + l])); } return { v, f }; },
  escada({ n = 8, l = 1.4, a = .2, p = .3 } = {}) { const perfil = [[0, 0]]; for (let i = 0; i < n; i++) perfil.push([i * p, (i + 1) * a], [(i + 1) * p, (i + 1) * a]); perfil.push([n * p, 0]); const c = perfil.filter((q, i) => i === 0 || q[0] !== perfil[i - 1][0] || q[1] !== perfil[i - 1][1]), k = c.length, v = [-l / 2, l / 2].flatMap(x => c.map(([z, y]) => [x, y, n * p / 2 - z])), f = [F(c.map((_, i) => k - 1 - i)), F(c.map((_, i) => k + i)), ...c.map((_, i) => F([i, (i + 1) % k, (i + 1) % k + k, i + k]))]; return normaisParaFora({ v, f }); },
});
// Coordenadas de textura por projeção, um par por canto de triângulo.
export function projetar(pos, ini, n, { proj = 'caixa', esc = 1 } = {}) {
  const uv = new Float32Array(n * 2), k = 1 / esc;
  for (let t = 0; t < n; t += 3) {
    const P = [0, 1, 2].map(i => { const o = (ini + t + i) * 3; return [pos[o], pos[o + 1], pos[o + 2]]; }), N = cruz(sub(P[1], P[0]), sub(P[2], P[0])), A = N.map(Math.abs); let q;
    if (proj === 'plano') q = P.map(p => [p[0], p[1]]); else if (proj === 'caixa') q = P.map(p => A[1] >= A[0] && A[1] >= A[2] ? [p[0], -p[2] * Math.sign(N[1] || 1)] : A[0] >= A[2] ? [-p[2] * Math.sign(N[0]), p[1]] : [p[0] * Math.sign(N[2]), p[1]]);
    else { q = P.map(p => { const r = Math.hypot(p[0], p[2]); return [Math.atan2(p[0], p[2]) / Math.PI, proj === 'esfera' ? Math.atan2(p[1], r) / Math.PI * 2 : p[1], r]; }); const b = q.find(x => x[2] > 1e-6) || q[0]; q.forEach(x => { if (x[2] < 1e-6) x[0] = b[0]; while (x[0] - b[0] > 1) x[0] -= 2; while (x[0] - b[0] < -1) x[0] += 2; }); }
    q.forEach((x, i) => { uv[(t + i) * 2] = x[0] * k + .5; uv[(t + i) * 2 + 1] = x[1] * k + .5; });
  }
  return uv;
}
