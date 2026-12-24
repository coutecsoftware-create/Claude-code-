// União, corte e interseção exatos. A conta é do Manifold (Apache 2.0); aqui os triângulos voltam a ser faces inteiras.
import * as M from './malha.js';
let W = null, carga = null;
export const pronto = () => !!W;
export function carregar(fabrica, bin) { return carga ??= (async () => { const w = await (await fabrica()).default({ wasmBinary: await bin() }); w.setup(); W = w; })().catch(e => { carga = null; throw e; }); }

function solido(m) {
  const tri = [], face = []; m.f.forEach((x, i) => { for (const t of M.triangular(m, x)) { tri.push(...t.map(k => x.v[k])); face.push(i); } }); const id = W.Manifold.reserveIDs(1);
  return { id, s: new W.Manifold(new W.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.v.flat()), triVerts: Uint32Array.from(tri), runIndex: Uint32Array.from([0, tri.length]), runOriginalID: Uint32Array.from([id]), faceID: Uint32Array.from(face) })) };
}
// a, b: malhas no mesmo espaço. matB: deslocamento dos materiais de b. Lança erro se alguma estiver aberta.
export function booleano(a, b, op, matB = 0) {
  const lixo = []; try {
    const A = solido(a), B = solido(b); lixo.push(A.s, B.s); const r = op === 'unir' ? A.s.add(B.s) : op === 'cruzar' ? A.s.intersect(B.s) : A.s.subtract(B.s); lixo.push(r); const g = r.getMesh(), np = g.numProp;
    // Vértices que o Manifold separa por origem voltam a ser um só.
    const de = Array.from({ length: g.vertProperties.length / np }, (_, i) => i); g.mergeFromVert?.forEach((x, i) => { de[x] = g.mergeToVert[i]; }); const raiz = i => { while (de[i] !== i) i = de[i]; return i; };
    const v = de.map((_, i) => [g.vertProperties[i * np], g.vertProperties[i * np + 1], g.vertProperties[i * np + 2]]), grupos = new Map();
    for (let k = 0; k < g.runOriginalID.length; k++) { const eB = g.runOriginalID[k] === B.id; for (let t = g.runIndex[k]; t < g.runIndex[k + 1]; t += 3) { const c = (eB ? 'b' : 'a') + g.faceID[t / 3]; if (!grupos.has(c)) grupos.set(c, { m: eB ? (b.f[g.faceID[t / 3]]?.m || 0) + matB : a.f[g.faceID[t / 3]]?.m || 0, t: [] }); grupos.get(c).t.push([0, 1, 2].map(j => raiz(g.triVerts[t + j]))); } }
    const f = []; for (const { m, t } of grupos.values()) f.push(...juntar(t, v).map(x => ({ v: x, m }))); return M.limpa({ v, f }).malha;
  } finally { lixo.forEach(x => x.delete()); }
}
// Triângulos da mesma face original viram um polígono só, quando ele não tem furo.
function juntar(tris, v) {
  const E = new Map(); tris.forEach((t, i) => t.forEach((a, j) => { const k = M.chave(a, t[(j + 1) % 3]); E.has(k) ? E.get(k).push(i) : E.set(k, [i]); })); const visto = new Set(), r = [];
  for (let i = 0; i < tris.length; i++) {
    if (visto.has(i)) continue; const g = [i], fila = [i]; visto.add(i); while (fila.length) { const t = tris[fila.pop()]; t.forEach((a, j) => { for (const x of E.get(M.chave(a, t[(j + 1) % 3]))) if (!visto.has(x)) { visto.add(x); g.push(x); fila.push(x); } }); }
    const D = new Map(); let ok = true; for (const x of g) tris[x].forEach((a, j, t) => { const b = t[(j + 1) % 3]; D.has(b + '>' + a) ? D.delete(b + '>' + a) : D.set(a + '>' + b, [a, b]); }); const prox = new Map(); for (const [a, b] of D.values()) { if (prox.has(a)) ok = false; prox.set(a, b); }
    const L = []; if (ok) { const ini = prox.keys().next().value; let a = ini; do { L.push(a); a = prox.get(a); } while (a !== ini && a !== undefined && L.length <= prox.size); ok = a === ini && L.length === prox.size && plano(L, v); } if (ok) r.push(L); else r.push(...pares(g.map(x => tris[x]), v));
  }
  return r;
}
const plano = (L, v) => { const m = { v, f: [] }, n = M.normal(m, { v: L }), c = v[L[0]]; return L.every(i => Math.abs(M.dot(M.sub(v[i], c), n)) < 1e-3); };
// Face com furo: junta os triângulos dois a dois em quadriláteros convexos.
function pares(T, v) {
  const E = new Map(); T.forEach((t, i) => t.forEach((a, j) => { const k = M.chave(a, t[(j + 1) % 3]); E.has(k) ? E.get(k).push(i) : E.set(k, [i]); })); const usado = new Set(), r = [], c = [];
  for (const [k, f] of E) if (f.length === 2) { const [a, b] = M.pontas(k); c.push([M.comp(M.sub(v[a], v[b])), k, f]); } c.sort((x, y) => y[0] - x[0]);
  for (const [, k, [i, j]] of c) { if (usado.has(i) || usado.has(j)) continue; const [a, b] = M.pontas(k), t = T[i], p = t.indexOf(t.find(x => x !== a && x !== b)), o = T[j].find(x => x !== a && x !== b), q = [t[p], t[(p + 1) % 3], o, t[(p + 2) % 3]], n = M.normal({ v }, { v: q }); if (q.every((x, s) => M.dot(M.cruz(M.sub(v[q[(s + 1) % 4]], v[x]), M.sub(v[q[(s + 2) % 4]], v[q[(s + 1) % 4]])), n) > 1e-9) && plano(q, v)) { usado.add(i); usado.add(j); r.push(q); } }
  T.forEach((t, i) => { if (!usado.has(i)) r.push(t); }); return r;
}
