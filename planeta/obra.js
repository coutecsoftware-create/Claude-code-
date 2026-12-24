// Oficina: monta os pedaços do chão fora da tela, para o jogo não travar.
import { R, NIV, Q, MALHA, FACES, direcaoDe, faceDe, lado, chave, ponto } from './esfera.js';
import { prepara, alturas } from './terreno.js';
const B = Q + 3, V = Q + 1, guarda = new Map(), cava = new Map(), tocados = new Set(); // cava: o que o jogador escavou ou aterrou
let sol = [1, 0, 0], tempo = 0;

function grade(f, L, i, j) { // alturas de um pedaço, com uma fileira a mais em volta
  const k = chave(f, L, i, j); let g = guarda.get(k); if (g) { g.t = ++tempo; return g; }
  const D = new Float64Array(B * B * 3), n = 2 ** L, d = [0, 0, 0], tom = new Float32Array(B * B); for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { direcaoDe(f, (i + (x - 1) / Q) / n, (j + (y - 1) / Q) / n, d); D.set(d, (y * B + x) * 3); }
  g = { f, L, i, j, D, nat: alturas(D, B * B, lado(L) / Q, undefined, tom), tom, t: ++tempo }; g.h = g.nat; aplica(g); guarda.set(k, g);
  if (guarda.size > 1400) { const v = [...guarda].filter(([, x]) => x.L > 3).sort((a, b) => a[1].t - b[1].t); for (let q = 0; q < 400; q++) guarda.delete(v[q][0]); }
  return g;
}
function aplica(g) { if (g.L < 11 || !tocados.size) return; const e = 2 ** (NIV - g.L); let n = null; for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const v = cava.get(ponto(g.f, (g.i * Q + x - 1) * e, (g.j * Q + y - 1) * e)); if (v) { n ||= g.nat.slice(); n[y * B + x] += v; } } g.h = n || g.nat; g.N = null; }
function normais(g) { if (g.N) return g.N; const N = new Float32Array(V * V * 3), { D, h } = g, p = (x, y, o) => { const i = y * B + x, r = R + h[i]; o[0] = D[i * 3] * r; o[1] = D[i * 3 + 1] * r; o[2] = D[i * 3 + 2] * r; }, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], e = [0, 0, 0];
  for (let y = 0; y < V; y++) for (let x = 0; x < V; x++) { p(x + 2, y + 1, a); p(x, y + 1, b); p(x + 1, y + 2, c); p(x + 1, y, e); const ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = c[0] - e[0], by = c[1] - e[1], bz = c[2] - e[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz), o = (y * V + x) * 3; N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l; } return g.N = N; }
// Sombra: um raio anda na direção do Sol, lendo alturas cada vez mais grossas.
const F = { f: 0, a: 0, b: 0 }, perto = [];
function chao(x, y, z, L) { faceDe(x, y, z, F); for (; L >= 0; L--) { const n = 2 ** L, u = Math.min(.9999999, F.a) * n, v = Math.min(.9999999, F.b) * n, i = Math.floor(u), j = Math.floor(v); let g = perto[L]; if (!g || g.f !== F.f || g.i !== i || g.j !== j) { g = guarda.get(chave(F.f, L, i, j)); if (!g) continue; perto[L] = g; } const s = (u - i) * Q + 1, t = (v - j) * Q + 1, a = s | 0, b = t | 0, p = s - a, q = t - b, o = b * B + a, h = g.h; return (h[o] * (1 - p) + h[o + 1] * p) * (1 - q) + (h[o + B] * (1 - p) + h[o + B + 1] * p) * q; } return -9e9; }
function sombras(g) { const S = new Uint8Array(V * V), cel = lado(g.L) / Q; for (let y = 0; y < V; y++) for (let x = 0; x < V; x++) { const o = (y + 1) * B + x + 1, r = R + g.h[o] + cel * .04, dx = g.D[o * 3], dy = g.D[o * 3 + 1], dz = g.D[o * 3 + 2], e = dx * sol[0] + dy * sol[1] + dz * sol[2]; if (e < -.12) continue; let s = 1; const px = dx * r, py = dy * r, pz = dz * r;
  for (let t = cel * 1.1, k = 0; k < 34; k++, t *= 1.36) { const qx = px + sol[0] * t, qy = py + sol[1] * t, qz = pz + sol[2] * t, l = Math.hypot(qx, qy, qz), al = l - R; if (al > 11200) break; const L = Math.max(0, Math.min(g.L, Math.floor(Math.log2(lado(0) / Q / (t * .16))))), d = al - chao(qx, qy, qz, L); s = Math.min(s, .5 + d / (t * .012 + cel * .32)); if (s <= 0) break; } S[y * V + x] = Math.max(0, s) * 255; } return S; }
function sombraDe(g) { return g.S ||= sombras(g); }

function malha(f, L, i, j) {
  let pai = null; for (let l = Math.min(3, L); l <= L; l++) { const k = 2 ** (L - l), g = grade(f, l, Math.floor(i / k), Math.floor(j / k)); if (l === L - 1) pai = g; } // garante os antepassados, usados nas sombras
  const g = grade(f, L, i, j), N = normais(g), S = sombraDe(g), T = V * V, tot = T + 4 * V, c = direcaoDe(f, (i + .5) / 2 ** L, (j + .5) / 2 ** L), rm = R + g.h[(Q / 2 + 1) * B + Q / 2 + 1], C = [c[0] * rm, c[1] * rm, c[2] * rm];
  const pos = new Float32Array(tot * 3), nor = new Int8Array(tot * 4), nop = new Int8Array(tot * 4), ext = new Float32Array(tot * 2); let raio = 0, NP, SP; if (pai) { NP = normais(pai); SP = sombraDe(pai); } const ox = (i & 1) * Q / 2, oy = (j & 1) * Q / 2;
  const poe = (o, x, y, desce) => { const q = (y + 1) * B + x + 1, v = y * V + x, r = R + g.h[q] - desce, X = g.D[q * 3] * r - C[0], Y = g.D[q * 3 + 1] * r - C[1], Z = g.D[q * 3 + 2] * r - C[2]; pos[o * 3] = X; pos[o * 3 + 1] = Y; pos[o * 3 + 2] = Z; raio = Math.max(raio, X * X + Y * Y + Z * Z); for (let e = 0; e < 3; e++) nor[o * 4 + e] = N[v * 3 + e] * 127; nor[o * 4 + 3] = S[v] >> 1; ext[o * 2 + 1] = g.tom[q];
    if (!pai) { nop.set(nor.subarray(o * 4, o * 4 + 4), o * 4); return; } const a = ox + (x >> 1), b = oy + (y >> 1), a2 = a + (x & 1), b2 = b + (y & 1), v1 = b * V + a, v2 = b2 * V + a2; ext[o * 2] = (pai.h[(b + 1) * B + a + 1] + pai.h[(b2 + 1) * B + a2 + 1]) / 2 - g.h[q]; for (let e = 0; e < 3; e++) nop[o * 4 + e] = (NP[v1 * 3 + e] + NP[v2 * 3 + e]) * 63.5; nop[o * 4 + 3] = (SP[v1] + SP[v2]) >> 2; };
  for (let y = 0; y < V; y++) for (let x = 0; x < V; x++) poe(y * V + x, x, y, 0); const saia = lado(L) / Q * 1.6 + 1; for (let k = 0; k < V; k++) { poe(T + k, k, 0, saia); poe(T + V + k, Q, k, saia); poe(T + 2 * V + k, k, Q, saia); poe(T + 3 * V + k, 0, k, saia); }
  return { pos, nor, nop, ext, C, raio: Math.sqrt(raio) };
}
self.onmessage = async ({ data: m }) => {
  if (m.t === 'prepara') { sol = m.sol; for (const [k, v] of m.cava) cava.set(k, v); if (cava.size) tocados.add(1); await prepara(); for (let f = 0; f < 6; f++) for (let L = 0; L < 4; L++) for (let i = 0; i < 2 ** L; i++) for (let j = 0; j < 2 ** L; j++) grade(f, L, i, j); postMessage({ t: 'pronto' }); }
  if (m.t === 'sol') { sol = m.sol; for (const g of guarda.values()) g.S = null; perto.length = 0; }
  if (m.t === 'cava') { tocados.add(1); for (const [k, v] of m.l) cava.set(k, v); perto.length = 0; for (const g of guarda.values()) if (g.L >= 11 && g.f === m.f) { const e = Q * 2 ** (NIV - g.L); if (g.i * e <= m.i1 + e && (g.i + 1) * e >= m.i0 - e && g.j * e <= m.j1 + e && (g.j + 1) * e >= m.j0 - e) { aplica(g); g.S = null; } } }
  if (m.t === 'malha') { const r = malha(m.f, m.L, m.i, m.j); postMessage({ t: 'malha', k: chave(m.f, m.L, m.i, m.j), v: m.v, ...r }, [r.pos.buffer, r.nor.buffer, r.nop.buffer, r.ext.buffer]); }
};
