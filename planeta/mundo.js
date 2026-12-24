// Gerador: roda fora da página, para o jogo não travar. Cria o mapa do planeta inteiro e depois as malhas dos pedaços perto de quem joga.
import { N, C, NC, H, MAR, R, RB, NCOL, NCH, dir, col, daCol, pedaco, dentro, B, INFO, VAZADO, LUZ, GRUPO, campo, regras, sorte, acaso, ehLua } from './base.js';
import { mapas, geraLua, preencheLua } from './lua.js';
let G = null;

function ruido(s) {
  const r = sorte(s), p = new Uint8Array(512), t = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } for (let i = 0; i < 512; i++) p[i] = t[i & 255];
  const g = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  return (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); x -= a; y -= b; z -= c; const X = a & 255, Y = b & 255, Z = c & 255, u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10), A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, D = p[X + 1] + Y, DA = p[D] + Z, DB = p[D + 1] + Z, m = (q, e, t) => q + (e - q) * t;
    return m(m(m(g(p[AA], x, y, z), g(p[DA], x - 1, y, z), u), m(g(p[AB], x, y - 1, z), g(p[DB], x - 1, y - 1, z), u), v), m(m(g(p[AA + 1], x, y, z - 1), g(p[DA + 1], x - 1, y, z - 1), u), m(g(p[AB + 1], x, y - 1, z - 1), g(p[DB + 1], x - 1, y - 1, z - 1), u), v), w); };
}
const fbm = (n, x, y, z, o) => { let r = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { r += n(x * f, y * f, z * f) * a; a *= .5; f *= 2.03; } return r; }, degrau = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function gera(palavra, diz = () => {}) {
  const g = regras(palavra), n1 = ruido(g.s ^ 11), n2 = ruido(g.s ^ 22), n3 = ruido(g.s ^ 33), alt = new Float32Array(NCOL), umi = new Float32Array(NCOL), tmp = new Float32Array(NCOL), v = [0, 0, 0];
  for (let f = 0, c = 0; f < 6; f++) { diz(f / 9); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, c++) { dir(f, i + .5, j + .5, v); const [x, y, z] = v, d = n2(x * 2.2, y * 2.2, z * 2.2) * .22; alt[c] = fbm(n1, x * 1.35 + d, y * 1.35 + d, z * 1.35 - d, 5); umi[c] = fbm(n3, x * 1.9 + 7, y * 1.9, z * 1.9, 3) + .5 + g.chuva; tmp[c] = 1.02 - Math.pow(Math.abs(y), 1.7) * 1.15 + fbm(n3, x * 3 - 9, y * 3, z * 3, 2) * .35 + g.calor; } }
  // O nível do mar é escolhido para cobrir a fração do planeta que a palavra pediu.
  const am = Float32Array.from({ length: 6000 }, (_, i) => alt[Math.floor((i + .5) * NCOL / 6000)]).sort(), mar = am[Math.floor(g.mar * 6000)];
  for (let f = 0, c = 0; f < 6; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, c++) { const e = alt[c] - mar; if (e < 0) { alt[c] = MAR + Math.max(-20, e * 62) - .6; continue; } dir(f, i + .5, j + .5, v); const [x, y, z] = v, m = degrau(-.02, .3, n2(x * 2.1 + 4, y * 2.1, z * 2.1)), k = 1 - Math.abs(fbm(n2, x * 4.2, y * 4.2 + 9, z * 4.2, 4)) * 2.1; alt[c] = Math.min(66, MAR + 1.1 + e * 24 + Math.max(0, k) ** 2 * m * 34 * g.relevo * Math.min(1, e * 7) + (fbm(n1, x * 14, y * 14, z * 14, 3) + .1) * 5 * Math.min(1, e * 9)); }
  diz(.72);
  // Água: enche as bacias a partir do mar, sempre pela parte mais baixa. Quem encheu quem diz para onde o rio corre.
  const BAL = 64, cab = new Int32Array(80 * BAL).fill(-1), prox = new Int32Array(NCOL), pai = new Int32Array(NCOL).fill(-1), cheio = new Float32Array(NCOL), visto = new Uint8Array(NCOL), ordem = new Int32Array(NCOL), viz = new Int32Array(4); let no = 0;
  const vizinhas = c => { const [f, i, j] = daCol(c); viz[0] = i + 1 < N ? c + 1 : col(f, i + 1, j); viz[1] = i ? c - 1 : col(f, i - 1, j); viz[2] = j + 1 < N ? c + N : col(f, i, j + 1); viz[3] = j ? c - N : col(f, i, j - 1); }, poe = c => { const q = Math.min(cab.length - 1, Math.max(0, cheio[c] * BAL | 0)); prox[c] = cab[q]; cab[q] = c; };
  for (let c = 0; c < NCOL; c++) if (alt[c] < MAR + 1) { visto[c] = 1; cheio[c] = MAR + .9; if (c % N && c % N < N - 1) { if (alt[c + 1] < MAR + 1 && alt[c - 1] < MAR + 1 && alt[Math.min(NCOL - 1, c + N)] < MAR + 1 && alt[Math.max(0, c - N)] < MAR + 1) continue; } poe(c); }
  for (let q = 0; q < cab.length; q++) while (cab[q] >= 0) { const c = cab[q]; cab[q] = prox[c]; ordem[no++] = c; vizinhas(c); for (const d of viz) if (!visto[d]) { visto[d] = 1; pai[d] = c; cheio[d] = Math.max(alt[d] + acaso(d, 5) * .25, cheio[c]); poe(d); } }
  const chuva = new Float32Array(NCOL), nivel = new Uint8Array(NCOL), LIM = 520; for (let t = no - 1; t >= 0; t--) { const c = ordem[t], p = pai[c]; if (p < 0) continue; chuva[c] += Math.max(.05, umi[c]); chuva[p] += chuva[c]; }
  // Leito dos rios, mais largo conforme junta água. Depois os vales: a encosta não pode ser íngreme demais perto do rio.
  const teto = new Float32Array(NCOL).fill(1e9), fila = []; diz(.8);
  for (let t = 0; t < no; t++) { const c = ordem[t]; if (alt[c] < MAR + 1) continue; if (cheio[c] - alt[c] > 1.4 && umi[c] > .34) { nivel[c] = cheio[c] | 0; continue; } if (chuva[c] < LIM) continue; const larg = Math.min(3, Math.log2(chuva[c] / LIM) * .75 | 0), L = Math.max(MAR, (cheio[c] | 0) - 1), [f, i, j] = daCol(c); for (let a = -larg; a <= larg; a++) for (let b = -larg; b <= larg; b++) { if (a * a + b * b > larg * larg + .5) continue; const d = col(f, i + a, j + b); if (alt[d] < MAR + 1) continue; if (!nivel[d] || nivel[d] > L) { nivel[d] = L; } alt[d] = Math.min(alt[d], L - 1 - (larg > 1 && a * a + b * b < larg ? 1 : 0)); teto[d] = L + 1; fila.push(d); } }
  for (let t = 0; t < fila.length && fila.length < 4e6; t++) { const c = fila[t], m = teto[c] + .62 + acaso(c, 3) * .5; vizinhas(c); for (const d of viz) if (alt[d] > m && teto[d] > m && !nivel[d]) { teto[d] = m; alt[d] = m; fila.push(d); } }
  const h = new Uint8Array(NCOL), w = new Uint8Array(NCOL), b = new Uint8Array(NCOL); for (let c = 0; c < NCOL; c++) { h[c] = Math.max(4, alt[c] | 0); w[c] = nivel[c] && nivel[c] > h[c] ? nivel[c] : h[c] < MAR ? MAR : 0; }
  for (let c = 0; c < NCOL; c++) if (w[c] > MAR) { vizinhas(c); for (const d of viz) if (!w[d] && h[d] < w[c]) h[d] = w[c]; }
  for (let c = 0; c < NCOL; c++) { const t = tmp[c] - Math.max(0, h[c] - MAR - 8) * .018, u = umi[c]; b[c] = w[c] === MAR && h[c] < MAR ? 0 : h[c] <= MAR + 1 && t > .22 ? 1 : t < .2 ? 8 : h[c] > MAR + 25 ? 9 : t < .42 ? 7 : t > .78 ? (u < .4 ? 6 : u < .56 ? 5 : 4) : u < .36 && t > .66 ? 6 : u < .52 ? 2 : 3; }
  const fr = new Uint8Array(NCOL); for (let c = 0; c < NCOL; c++) fr[c] = h[c] === (alt[c] | 0) ? (alt[c] % 1) * 255 : 128; for (let c = 0; c < NCOL; c++) if (w[c]) { vizinhas(c); for (const d of viz) if (!w[d] && h[d] === w[c]) fr[d] = Math.max(fr[d], 155); } // margem sempre acima da água
  // Sete faróis, em terra firme e bem longe um do outro.
  const r = sorte(g.s ^ 77), far = [], P = []; for (let q = 0; q < 7; q++) { let m = -1, md = -9; for (let t = 0; t < 240; t++) { const c = Math.floor(r() * NCOL), [f, i, j] = daCol(c); if (w[c] || h[c] > 58 || i < 4 || j < 4 || i > N - 5 || j > N - 5 || Math.abs(h[c] - h[c + 2]) > 1 || Math.abs(h[c] - h[c - 2 * N]) > 1) continue; const d = dir(f, i + .5, j + .5), k = P.length ? Math.min(...P.map(e => 1 - (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]))) : 1 - Math.abs(d[1]); if (k > md) { md = k; m = c; } } if (m >= 0) { far.push(m); P.push(dir(...(([f, i, j]) => [f, i + .5, j + .5])(daCol(m)))); } }
  G = { g, h, w, b, fr, far, farSet: new Set(far), n1, n2, n3, ch: new Map(), ed: new Map() }; return G;
}

let mapasLua = null; export async function prepara(palavra, diz = () => {}) { if (!ehLua(palavra)) return gera(palavra, diz); const g = regras(palavra); mapasLua ??= await mapas(); const r = geraLua(g, mapasLua, { ruido, fbm }, diz); G = { g, ...r, farSet: new Set(r.far), ch: new Map(), ed: new Map() }; return G; }

/* ---------- Blocos de um pedaço ---------- */
const alt5 = (f, i, j) => { const a = Math.floor(i / 5), e = Math.floor(j / 5), s = f * 4099 + a * 131 + e * 7919 + G.g.s; return i - a * 5 === Math.floor(acaso(s, 1) * 5) && j - e * 5 === Math.floor(acaso(s, 2) * 5) ? acaso(s, 3) : 9; };
const DENS = [0, .04, .1, .72, .95, .16, .14, .7, .05, .06];
export function arvore(c) { if (G.g.lua || G.w[c] || G.h[c] < MAR + 1 || G.farSet.has(c)) return 0; const b = G.b[c]; if (!DENS[b]) return 0; const [f, i, j] = daCol(c); if (alt5(f, i, j) > DENS[b]) return 0; if (b === 9 && G.h[c] > 60) return 0; return b === 6 ? 4 : b === 7 || b === 8 || b === 9 ? 2 : b === 4 ? 3 : b === 1 || b === 5 ? 5 : G.g.arvore === 1 ? 6 : 1; }
const casca = c => { if (G.g.lua) return B.reg2; const b = G.b[c], h = G.h[c]; if (G.w[c]) return b === 0 ? B.areia : h % 3 ? B.areia : B.barro; return b === 1 || b === 6 ? B.areia : b === 5 ? B.seca : b === 8 ? B.neve : b === 9 ? (h > 57 - acaso(c, 8) * 5 ? B.neve : B.pedra) : b === 7 && acaso(c, 9) < .25 ? B.neve : B.grama; };
export function blocos(id) {
  let V = G.ch.get(id); if (V) { G.ch.delete(id); G.ch.set(id, V); return V; } V = new Uint8Array(C * C * H); if (G.g.lua) { const i = id % NC, r = (id - i) / NC, j = r % NC; preencheLua(G, V, (r - j) / NC, i * C, j * C); return guardaV(id, V); } const ci = id % NC, r = (id - ci) / NC, cj = r % NC, f = (r - cj) / NC, i0 = ci * C, j0 = cj * C, v = [0, 0, 0], { h, w, b, n1, n2, n3 } = G;
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const c = (f * N + j0 + j) * N + i0 + i, o = (j * C + i) * H, a = h[c], topo = casca(c), fundo = b[c] === 1 || b[c] === 6 || G.w[c] ? B.areia : b[c] === 9 ? B.pedra : B.terra; dir(f, i0 + i + .5, j0 + j + .5, v); V[o] = B.nucleo;
    for (let k = 1; k <= a; k++) { let x = k === a ? topo : k > a - 3 ? fundo : B.pedra; const q = RB + k; if (x === B.pedra && k < a - 3) { const s = acaso(c, k + 100); if (s < .016) { const m = n3(v[0] * q * .13, v[1] * q * .13, v[2] * q * .13); x = m > .28 ? B.carvao : m < -.28 ? B.ferro : k < 16 && s < .006 ? B.cristal : x; } } V[o + k] = x;
      if (k > 1 && (k < a - 4 || !w[c])) { const e = q * .055, t = n1(v[0] * e, v[1] * e, v[2] * e); if (t > -.075 && t < .075) { const u = n2(v[0] * e + 5, v[1] * e, v[2] * e); if (u > -.085 && u < .085) V[o + k] = B.ar; } } }
    if (w[c]) for (let k = a + 1; k <= w[c]; k++) V[o + k] = k === w[c] && b[c] === 8 || b[c] === 0 && k === w[c] && Math.abs(v[1]) > .93 - G.g.calor * -.4 ? B.gelo : B.agua; else if (V[o + a] === B.grama || V[o + a] === B.seca) { const s = acaso(c, 7); if (s < .13) V[o + a + 1] = B.capim; else if (s < .155) V[o + a + 1] = B.flor; }
  }
  const poe = (i, j, k, x, forca) => { if (i < 0 || j < 0 || i >= C || j >= C || k < 1 || k > H - 2) return; const o = (j * C + i) * H + k; if (forca || !V[o] || V[o] === B.capim || V[o] === B.flor) V[o] = x; };
  for (let j = -4; j < C + 4; j++) for (let i = -4; i < C + 4; i++) {
    const c = col(f, i0 + i, j0 + j), a = h[c]; if (G.farSet.has(c)) { for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let k = -3; k <= 10; k++) { const e = Math.max(Math.abs(x), Math.abs(y)); poe(i + x, j + y, a + k, k < 1 ? B.tijolo : k === 1 ? (e < 2 ? B.tijolo : B.ar) : k < 8 ? (e === 0 ? B.tijolo : B.ar) : k === 8 ? (e < 2 ? B.tijolo : B.ar) : k === 9 && !e ? B.cristal : B.ar, 1); } continue; }
    const t = arvore(c); if (!t) continue; const s = acaso(c, 4), A = t === 3 ? 7 + s * 6 | 0 : t === 2 ? 6 + s * 4 | 0 : t === 4 ? 2 + s * 3 | 0 : t === 6 ? 4 + s * 5 | 0 : 4 + s * 3 | 0; poe(i, j, a, t === 4 ? B.areia : B.terra, 1);
    if (t === 4) { for (let k = 1; k <= A; k++) poe(i, j, a + k, B.cacto, 1); continue; }
    if (t === 2) for (let k = 2; k <= A + 1; k++) { const q = k > A ? 0 : Math.min(2, (A + 1 - k) % 3 + (k < A - 2 ? 1 : 0)); for (let x = -q; x <= q; x++) for (let y = -q; y <= q; y++) if (Math.abs(x) + Math.abs(y) <= q + (q > 1 ? 1 : 0)) poe(i + x, j + y, a + k, B.pinho); }
    else if (t === 6) { const q = 2 + (s * 7 | 0) % 2; for (let x = -q; x <= q; x++) for (let y = -q; y <= q; y++) { const e = x * x + y * y; if (e <= q * q + 1) { if (e < (q - .4) * (q - .4)) poe(i + x, j + y, a + A + 1, B.chapeu); else poe(i + x, j + y, a + A, B.chapeu); } } }
    else { const q = t === 3 ? 3 : t === 5 ? 3 : 2, z = t === 5 ? 1 : q; for (let x = -q; x <= q; x++) for (let y = -q; y <= q; y++) for (let k = -z; k <= z; k++) if ((x * x + y * y) / (q * q + .6) + k * k / (z * z + .4) <= 1 + acaso(c + x * 7 + y * 53, k + 9) * .25 - .1) poe(i + x, j + y, a + A + k, G.g.arvore === 2 && t === 1 && s > .6 ? B.chapeu : B.folha); }
    for (let k = 1; k <= A; k++) poe(i, j, a + k, t === 6 ? B.talo : B.tronco, 1);
  }
  return guardaV(id, V);
}
function guardaV(id, V) { const e = G.ed.get(id); if (e) for (const k in e) V[k] = e[k]; G.ch.set(id, V); if (G.ch.size > 700) G.ch.delete(G.ch.keys().next().value); return V; }

/* ---------- Malha: luz que se espalha, cantos escurecidos e só as faces que aparecem ---------- */
const P = 10, S = C + 2 * P, DI = H, DJ = H * S, PASSO = [DI, -DI, DJ, -DJ, 1, -1];
const CANTO = [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]]];
const L1 = [], L2 = []; for (let d = 0; d < 6; d++) for (let q = 0; q < 4; q++) { const e = [0, 1, 2].filter(a => a !== d >> 1), p = [DI, DJ, 1]; L1.push((CANTO[d][q][e[0]] ? 1 : -1) * p[e[0]]); L2.push((CANTO[d][q][e[1]] ? 1 : -1) * p[e[1]]); }
const reg = new Uint8Array(S * S * H), ceu = new Uint8Array(S * S * H), fogo = new Uint8Array(S * S * H), chao = new Uint8Array(S * S);
function espalha(L, niveis) { for (let q = 10; q > 1; q--) { const A = niveis[q]; for (let t = 0; t < A.length; t++) { const o = A[t]; if (L[o] !== q) continue; const c = o / H | 0, i = c % S, j = (c - i) / S, k = o - c * H; for (let d = 0; d < 6; d++) { if (d === 0 ? i === S - 1 : d === 1 ? !i : d === 2 ? j === S - 1 : d === 3 ? !j : d === 4 ? k === H - 1 : !k) continue; const x = o + PASSO[d], b = reg[x]; if (!VAZADO[b] && b !== B.folha && b !== B.pinho) continue; const n = q - (b === B.ar || b === B.vidro ? 1 : 2); if (n > L[x]) { L[x] = n; niveis[n].push(x); } } } } }
export function malha(id) {
  const ci = id % NC, r = (id - ci) / NC, cj = r % NC, f = (r - cj) / NC, i0 = ci * C, j0 = cj * C, cs = [], fs = Array.from({ length: 11 }, () => []), cn = Array.from({ length: 11 }, () => []); let ul = -1, uv = null, kmax = 0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const c = col(f, i0 + i - P, j0 + j - P), p = pedaco(c); if (p !== ul) { ul = p; uv = blocos(p); } const o = dentro(c, 0), z = (j * S + i) * H; for (let k = 0; k < H; k++) reg[z + k] = uv[o + k]; }
  ceu.fill(0); fogo.fill(0);
  for (let c = 0; c < S * S; c++) { let k = H - 1; const z = c * H; for (; k > 0 && reg[z + k] === 0; k--) ceu[z + k] = 10; chao[c] = k + 1; if (k > kmax) kmax = k; for (let q = 1; q <= k; q++) { const b = LUZ[reg[z + q]]; if (b) { fogo[z + q] = b; fs[b].push(z + q); } } fogo[z] = LUZ[B.nucleo]; if (chao[c] < 9) fs[fogo[z]].push(z); }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const c = j * S + i, m = Math.min(H - 1, Math.max(chao[c], i ? chao[c - 1] : 0, i < S - 1 ? chao[c + 1] : 0, j ? chao[c - S] : 0, j < S - 1 ? chao[c + S] : 0)); for (let k = chao[c]; k <= m; k++) cn[10].push(c * H + k); }
  espalha(ceu, cn); espalha(fogo, fs); if (G.suave) return { ...malhaSuave(f, i0, j0), vox: blocos(id).slice(), top: kmax };
  const E = new Float32Array(17 * 17 * 3), v = [0, 0, 0]; for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) { dir(f, i0 + i, j0 + j, v); E.set(v, (j * 17 + i) * 3); }
  const op = { p: [], d: [] }, ag = { p: [], d: [] }, vert = (t, i, j, k, fi, fj, a, l, x, y) => { const e = (j * 17 + i) * 3; if (!fi && !fj) t.p.push(E[e] * k, E[e + 1] * k, E[e + 2] * k); else { dir(f, i0 + i + fi, j0 + j + fj, v); t.p.push(v[0] * k, v[1] * k, v[2] * k); } t.d.push(a, l, x, y); };
  const tr = new Float32Array(4), lc = new Uint8Array(4), lf = new Uint8Array(4);
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const z = ((j + P) * S + i + P) * H, m = Math.min(H - 2, chao[(j + P) * S + i + P]); for (let k = 1; k <= m; k++) {
    const o = z + k, b = reg[o]; if (!b) continue; const I = INFO[b];
    if (b === B.capim || b === B.flor) { for (const q of [[.15, .15, .85, .85], [.85, .15, .15, .85]]) for (const s of [0, 1]) { const [x0, y0, x1, y1] = s ? [q[2], q[3], q[0], q[1]] : q, y = ceu[o] + fogo[o] * 16; vert(op, i, j, RB + k, x0, y0, 0, I[2], 28, y); vert(op, i, j, RB + k, x1, y1, 1, I[2], 28, y); vert(op, i, j, RB + k + .9, x1, y1, 7, I[2], 28, y); vert(op, i, j, RB + k + .9, x0, y0, 6, I[2], 28, y); } continue; }
    const agua = b === B.agua; for (let d = 0; d < 6; d++) {
      const x = o + PASSO[d], u = reg[x]; if (agua ? u === B.agua || !VAZADO[u] || u === B.gelo && d === 4 : !VAZADO[u] || u === b) continue; const t = agua ? ag : op, az = d === 4 ? I[3] : d === 5 ? I[4] : I[2];
      for (let q = 0; q < 4; q++) { const a = x + L1[d * 4 + q], e = x + L2[d * 4 + q], g = a + e - x, A = VAZADO[reg[a]], D = VAZADO[reg[e]], F = A || D ? VAZADO[reg[g]] : 0; tr[q] = A + D + F; const n = 1 + A + D + F; lc[q] = (ceu[x] + A * ceu[a] + D * ceu[e] + F * ceu[g]) / n + .5; lf[q] = Math.max(LUZ[b], (fogo[x] + A * fogo[a] + D * fogo[e] + F * fogo[g]) / n + .5); }
      const s = tr[0] + tr[2] < tr[1] + tr[3] ? 1 : 0, raso = agua && reg[o + 1] !== B.agua ? .13 : 0; for (let y = 0; y < 4; y++) { const q = (y + s) & 3, K = CANTO[d][q]; vert(t, i + K[0], j + K[1], RB + k + K[2] - (K[2] ? raso : 0), 0, 0, q === 1 ? 1 : q === 2 ? 3 : q === 3 ? 2 : 0, az, d + tr[q] * 8 + (agua ? 64 : 0), lc[q] + lf[q] * 16); }
    }
  } }
  const fim = t => ({ p: new Float32Array(t.p), d: new Uint8Array(t.d) }); return { op: fim(op), ag: fim(ag), vox: blocos(id).slice(), top: kmax };
}

/* ---------- Estilo suave: cada canto da malha vai para o meio da superfície que passa por ele ---------- */
const hs = new Uint8Array(S * S), fs1 = new Float32Array(S * S), cache = new Int32Array(4 * 17 * 17 * (H + 1)), val = new Float32Array(8), PZ = i => i & 1 ? .5 : -.5;
function malhaSuave(f, i0, j0) {
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const z = j * S + i, c = col(f, i0 + i - P, j0 + j - P), h = G.h[c], o = z * H; hs[z] = h; fs1[z] = GRUPO[reg[o + h]] !== 1 || GRUPO[reg[o + h + 1]] === 1 ? -1 : GRUPO[reg[o + h + 1]] === 4 ? .5 : Math.max(.02, Math.min(.98, G.fr[c] / 255)); }
  cache.fill(-1); const Cn = [], su = { p: [], n: [], c: [], d: [] }, op = { p: [], d: [] }, ag = { p: [], d: [] }, v = [0, 0, 0], a0 = [0, 0, 0], a1 = [0, 0, 0], M = G.media;
  const canto = (g, i, j, k) => {
    const id = ((g * 17 + j) * 17 + i) * (H + 1) + k; if (cache[id] >= 0) return Cn[cache[id]]; let sx = 0, sy = 0, sz = 0, n = 0, nx = 0, ny = 0, nz = 0, ch = 0, lz = 0, lf = 0, ln = 0, r = 0, ge = 0, b = 0, pw = 0, rg = 0, em = 0;
    for (let q = 0; q < 8; q++) { const z = (j + P - 1 + (q >> 1 & 1)) * S + i + P - 1 + (q & 1), kk = k - 1 + (q >> 2), o = z * H + kk, x = reg[o], gr = GRUPO[x], cheio = gr === g || g === 3 && gr === 1; val[q] = g === 1 ? campo(cheio, kk, hs[z], fs1[z]) : cheio ? .5 : -.5; nx -= val[q] * PZ(q); ny -= val[q] * PZ(q >> 1); nz -= val[q] * PZ(q >> 2); if (gr) ch++; if (VAZADO[x] || gr === 2) { lz += ceu[o]; lf += fogo[o]; ln++; }
      if (gr === g) { const cima = GRUPO[reg[o + 1]] !== g, p = cima ? 1 : .3, t = INFO[x][cima ? 3 : 4] * 3; r += M[t] * p; ge += M[t + 1] * p; b += M[t + 2] * p; pw += p; if (x >= B.reg0 && x <= B.reg4) rg += p; if (LUZ[x]) em = 1; lf = Math.max(lf, LUZ[x] * ln); } }
    for (let q = 0; q < 8; q++) for (let e = 1; e < 8; e <<= 1) { if (q & e || val[q] > 0 === val[q | e] > 0) continue; const t = val[q] / (val[q] - val[q | e]); sx += e === 1 ? t - .5 : PZ(q); sy += e === 2 ? t - .5 : PZ(q >> 1); sz += e === 4 ? t - .5 : PZ(q >> 2); n++; }
    n ||= 1; const X = i0 + i + sx / n, Y = j0 + j + sy / n; dir(f, X, Y, v); dir(f, X + .5, Y, a0); dir(f, X, Y + .5, a1); const R1 = RB + k + sz / n, N3 = [0, 0, 0]; for (let q = 0; q < 3; q++) N3[q] = (a0[q] - v[q]) * 2 * R * nx + (a1[q] - v[q]) * 2 * R * ny + v[q] * nz; const l = Math.hypot(...N3) || 1; ln ||= 1; pw ||= 1;
    const t = { p: [v[0] * R1, v[1] * R1, v[2] * R1], n: [N3[0] / l * 127, N3[1] / l * 127, N3[2] / l * 127, 0], c: [r / pw, ge / pw, b / pw, rg / pw * 255], d: [lz / ln * 25, Math.min(250, lf / ln * 25), 255 - Math.max(0, ch - 4) * 26, em ? 5 : g] }; cache[id] = Cn.length; Cn.push(t); return t;
  };
  // Superfície da água perto da altura k numa coluna, e a média em volta de um canto: o rio desce inclinado, sem degrau.
  const nivel = (z, k) => { for (const q of [k, k - 1, k + 1, k - 2, k + 2]) if (reg[z * H + q] === B.agua && reg[z * H + q + 1] !== B.agua) return q; return -1; }, cantoAgua = (i, j, k) => { let s = 0, n = 0; for (let q = 0; q < 4; q++) { const x = nivel((j + P - 1 + (q >> 1)) * S + i + P - 1 + (q & 1), k); if (x >= 0) { s += x; n++; } } return RB + (n ? s / n : k) + .87; };
  const vert = (t, i, j, k, a, l, x, y) => { dir(f, i0 + i, j0 + j, v); t.p.push(v[0] * k, v[1] * k, v[2] * k); t.d.push(a, l, x, y); }, UV = [0, 1, 3, 2], dist = (a, b) => (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2, quatro = [0, 0, 0, 0];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const zc = (j + P) * S + i + P, z = zc * H, m = Math.min(H - 2, chao[zc]); for (let k = 1; k <= m; k++) {
    const o = z + k, b = reg[o]; if (!b) continue; const I = INFO[b], g = GRUPO[b];
    if (b === B.capim || b === B.flor) { const s = acaso(z + i0 * 7, k + j0), y = ceu[o] + fogo[o] * 16, r0 = RB + k + (hs[zc] === k - 1 && fs1[zc] >= 0 ? fs1[zc] - .5 : 0) - .12, al = r0 + .7 + s * .45; for (const q of [[.12, .12, .88, .88], [.88, .12, .12, .88]]) for (const e of [0, 1]) { const [x0, y0, x1, y1] = e ? [q[2], q[3], q[0], q[1]] : q; vert(op, i + x0, j + y0, r0, 0, I[2], 28, y); vert(op, i + x1, j + y1, r0, 1, I[2], 28, y); vert(op, i + x1, j + y1, al, 7, I[2], 28, y); vert(op, i + x0, j + y0, al, 6, I[2], 28, y); } continue; }
    if (g && g < 4) { for (let d = 0; d < 6; d++) { const u = GRUPO[reg[o + PASSO[d]]]; if (u === g || g === 3 && u === 1) continue; for (let q = 0; q < 4; q++) { const K = CANTO[d][q]; quatro[q] = canto(g, i + K[0], j + K[1], k + K[2]); } const s = dist(quatro[0], quatro[2]) > dist(quatro[1], quatro[3]) ? 1 : 0; for (let y = 0; y < 4; y++) { const t = quatro[(y + s) & 3]; su.p.push(...t.p); su.n.push(...t.n); su.c.push(...t.c); su.d.push(...t.d); } }
      // A água avança um pouco por baixo da margem, para a beira seguir a encosta.
      if (g === 1 && hs[zc] <= k + 2 && nivel(zc, k) < 0 && GRUPO[reg[o + 1]] !== 4) { let l = -1; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const w = o + y * DJ + x * DI; if (reg[w] === B.agua && reg[w + 1] !== B.agua) l = Math.max(l, ceu[w + 1] + fogo[w + 1] * 16); } if (l >= 0) for (let q = 0; q < 4; q++) { const K = CANTO[4][q]; vert(ag, i + K[0], j + K[1], cantoAgua(i + K[0], j + K[1], k), UV[q], 10, 4 + 24 + 64, l); } } continue; }
    const agua = b === B.agua; for (let d = 0; d < 6; d++) {
      const x = o + PASSO[d], u = reg[x]; if (agua ? u === B.agua || !VAZADO[u] || u === B.gelo || d < 4 && !u && nivel(x / H | 0, k) >= 0 : u === b || GRUPO[u] === 4 && !VAZADO[u]) continue; const t = agua ? ag : op, az = d === 4 ? I[3] : d === 5 ? I[4] : I[2], base = !agua && d < 4 && GRUPO[reg[o - 1]] === 1 ? .5 : 0, raso = agua && reg[o + 1] !== B.agua ? .13 : 0;
      for (let q = 0; q < 4; q++) { const a = x + L1[d * 4 + q], e = x + L2[d * 4 + q], y = a + e - x, A = VAZADO[reg[a]], D = VAZADO[reg[e]], F = A || D ? VAZADO[reg[y]] : 0, n = 1 + A + D + F, K = CANTO[d][q], c = Math.max(ceu[x], u && !VAZADO[u] ? ceu[o + 1] : 0); vert(t, i + K[0], j + K[1], agua && raso && K[2] ? cantoAgua(i + K[0], j + K[1], k) : RB + k + K[2] - (K[2] ? raso : base), UV[q], az, d + (A + D + F) * 8 + (agua ? 64 : 0), ((c + A * ceu[a] + D * ceu[e] + F * ceu[y]) / n + .5 | 0) + Math.max(LUZ[b], (fogo[x] + A * fogo[a] + D * fogo[e] + F * fogo[y]) / n + .5 | 0) * 16); }
    }
  } }
  const fim = t => ({ p: new Float32Array(t.p), d: new Uint8Array(t.d) }); return { op: fim(op), ag: fim(ag), su: { ...fim(su), n: new Int8Array(su.n), c: new Uint8Array(su.c) } };
}

/* ---------- O planeta visto de longe: blocos de 4×4 colunas ---------- */
const Q = 4, NQ = N / Q;
export function longe() {
  if (G.suave) return longeSuave();
  const { h, w, b } = G, A = new Uint8Array(6 * NQ * NQ), K = new Uint8Array(6 * NQ * NQ), fd = new Uint8Array(6 * NQ * NQ), cel = c => { const [f, i, j] = daCol(c); return (f * NQ + (j >> 2)) * NQ + (i >> 2); };
  for (let f = 0; f < 6; f++) for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) { const c0 = (f * N + j * Q) * N + i * Q; let s = 0, a = 0, lv = 0, ar = 0; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const c = c0 + y * N + x; s += h[c]; if (w[c]) { a++; lv = Math.max(lv, w[c]); } const t = arvore(c); if (t && t !== 4) ar = t; } const c = c0 + 2 * N + 1, o = (f * NQ + j) * NQ + i; fd[o] = 255; if (a > 6) { A[o] = lv; K[o] = b[c] === 8 ? B.gelo : B.agua; fd[o] = 255 - Math.min(13, Math.max(0, lv - s / 16)) * 11; } else { A[o] = s / 16 + (ar ? 3.5 : 0); K[o] = ar ? (ar === 2 ? B.pinho : ar === 6 ? B.chapeu : B.folha) : casca(c); } }
  const M = [], T = NQ / 4; for (let f = 0; f < 6; f++) for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) { const p = [], d = [], m = [], q = [0, 0, 0], mete = (P4, a, b2) => { for (const [x, y, r] of P4) { dir(f, x * Q, y * Q, q); p.push(q[0] * r, q[1] * r, q[2] * r); d.push(...a); m.push(...b2); } };
    for (let j = ry * T; j < ry * T + T; j++) for (let i = rx * T; i < rx * T + T; i++) { const o = (f * NQ + j) * NQ + i, a = A[o], r = RB + a + .5, k = K[o], ms = [f * NC + (i >> 2), j >> 2], v = (k === B.agua ? .94 + acaso(o, 6) * .06 : .8 + acaso(o, 6) * .2) * fd[o] | 0; mete([[i, j, r], [i + 1, j, r], [i + 1, j + 1, r], [i, j + 1, r]], [k, INFO[k][3], v, 0], ms);
      for (let e = 0; e < 4; e++) { const n = A[cel(col(f, i * Q + 1 + [Q, -Q, 0, 0][e], j * Q + 1 + [0, 0, Q, -Q][e]))]; if (n >= a) continue; const z = RB + n - .5, y = CANTO[e]; mete(y.map(t => [i + t[0], j + t[1], t[2] ? r : z]), [k, k === B.agua ? 10 : INFO[k][2], v * .86 | 0, 1], ms); } }
    M.push({ p: new Float32Array(p), d: new Uint8Array(d), m: new Uint8Array(m) }); }
  // Nuvens quadradas, na mesma grade.
  const np = [], nd = [], q = [0, 0, 0], nv = new Uint8Array(6 * NQ * NQ); for (let f = 0; f < 6; f++) for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) { dir(f, i * Q + 2, j * Q + 2, q); nv[(f * NQ + j) * NQ + i] = fbm(G.n3, q[0] * 4.5, q[1] * 7 + 3, q[2] * 4.5, 4) > G.g.nuvem ? 1 : 0; }
  for (let f = 0; f < 6; f++) for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) { if (!nv[(f * NQ + j) * NQ + i]) continue; for (let e = 0; e < 6; e++) { if (e < 4 && nv[cel(col(f, i * Q + 1 + [Q, -Q, 0, 0][e], j * Q + 1 + [0, 0, Q, -Q][e]))]) continue; for (const t of CANTO[e]) { dir(f, (i + t[0]) * Q, (j + t[1]) * Q, q); const r = R + 47 + t[2] * 2.6; np.push(q[0] * r, q[1] * r, q[2] * r); nd.push(e === 4 ? 255 : e === 5 ? 170 : 215, 0, 0, 0); } } }
  return { M, nuvem: { p: new Float32Array(np), d: new Uint8Array(nd) } };
}

function longeSuave() {
  const { h, w, b, fr } = G, T1 = 6 * NQ * NQ, A = new Float32Array(T1), K = new Uint8Array(T1), fd = new Uint8Array(T1), nv = new Uint8Array(T1), q = [0, 0, 0], a0 = [0, 0, 0], a1 = [0, 0, 0], cel = (f, i, j) => { const [g, x, y] = daCol(col(f, i * Q + 1, j * Q + 1)); return (g * NQ + (y >> 2)) * NQ + (x >> 2); };
  for (let f = 0; f < 6; f++) for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) { const c0 = (f * N + j * Q) * N + i * Q, o = (f * NQ + j) * NQ + i; let s = 0, a = 0, lv = 0, ar = 0, na = 0; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const c = c0 + y * N + x; s += h[c] + fr[c] / 255 + .5; if (w[c]) { a++; lv = Math.max(lv, w[c]); } const t = arvore(c); if (t && t !== 4) { ar = t; na++; } } const c = c0 + 2 * N + 1; fd[o] = 235; if (a > 6) { A[o] = lv + .87; K[o] = b[c] === 8 ? B.gelo : B.agua; fd[o] = 235 - Math.min(13, Math.max(0, lv - s / 16)) * 10; } else { A[o] = s / 16 + (ar ? 2.6 : 0); K[o] = ar ? (ar === 2 ? B.pinho : ar === 6 ? B.chapeu : B.folha) : casca(c); } dir(f, i * Q + 2, j * Q + 2, q); nv[o] = fbm(G.n3, q[0] * 4.5, q[1] * 7 + 3, q[2] * 4.5, 4) > G.g.nuvem ? 1 : 0; }
  const M = [], T = NQ / 4, L = NQ + 1, np = [], nd = []; for (let f = 0; f < 6; f++) {
    const V = Array.from({ length: L * L }, (_, o) => { const i = o % L, j = (o - i) / L, c = [cel(f, i - 1, j - 1), cel(f, i, j - 1), cel(f, i - 1, j), cel(f, i, j)], hh = c.map(x => A[x]), ag = c.filter(x => K[x] === B.agua), r = ag.length ? Math.min(...ag.map(x => A[x])) : (hh[0] + hh[1] + hh[2] + hh[3]) / 4, gx = (hh[1] + hh[3] - hh[0] - hh[2]) / 8, gy = (hh[2] + hh[3] - hh[0] - hh[1]) / 8; dir(f, i * Q, j * Q, q); dir(f, i * Q + .5, j * Q, a0); dir(f, i * Q, j * Q + .5, a1); const n = [0, 1, 2].map(k => q[k] - ((a0[k] - q[k]) * gx + (a1[k] - q[k]) * gy) * 2 * R), l = Math.hypot(...n), k = K[c[3]]; return { p: q.map(x => x * (RB + r)), n: n.map(x => x / l * 127), d: [k, INFO[k][3], fd[c[3]], 0] }; });
    for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) { const p = [], d = [], m = [], n = []; for (let j = ry * T; j < ry * T + T; j++) for (let i = rx * T; i < rx * T + T; i++) for (const o of [j * L + i, j * L + i + 1, j * L + L + i + 1, j * L + L + i]) { const t = V[o]; p.push(...t.p); n.push(...t.n, 0); d.push(...t.d); m.push(f * NC + (i >> 2), j >> 2); } M.push({ p: new Float32Array(p), d: new Uint8Array(d), m: new Uint8Array(m), n: new Int8Array(n) }); }
    // Nuvens fofas: grossas no meio, finas na beira.
    const Nv = new Map(), nuv = (i, j) => { const id = j * L + i; let t = Nv.get(id); if (t) return t; const x = [nv[cel(f, i - 1, j - 1)], nv[cel(f, i, j - 1)], nv[cel(f, i - 1, j)], nv[cel(f, i, j)]], s = x[0] + x[1] + x[2] + x[3]; let e = 0; for (let y = -2; y < 2; y++) for (let z = -2; z < 2; z++) e += nv[cel(f, i + z, j + y)]; const u = s === 4 ? 0 : (x[1] + x[3] - x[0] - x[2]) * .22, y = s === 4 ? 0 : (x[2] + x[3] - x[0] - x[1]) * .22; t = { x: (i + u) * Q, y: (j + y) * Q, t: s === 4 ? .5 + e / 16 * 4 : 0, e: s === 4 ? e / 16 : 0 }; Nv.set(id, t); return t; };
    for (let j = 0; j < NQ; j++) for (let i = 0; i < NQ; i++) if (nv[(f * NQ + j) * NQ + i]) for (const cima of [1, 0]) for (const [x, y] of cima ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 1], [1, 1], [1, 0], [0, 0]]) { const t = nuv(i + x, j + y), r = R + 47 + (cima ? t.t : -t.t * .22); dir(f, t.x, t.y, q); np.push(q[0] * r, q[1] * r, q[2] * r); nd.push(cima ? 250 : 200, t.e * 255, 0, 0); }
  }
  return { M, nuvem: { p: new Float32Array(np), d: new Uint8Array(nd) } };
}

/* ---------- Conversa com a página ---------- */
if (typeof self !== 'undefined' && typeof document === 'undefined' && self.postMessage) { let fila = Promise.resolve(); self.onmessage = ({ data: m }) => { fila = fila.then(() => trata(m)).catch(e => setTimeout(() => { throw e; })); }; }
async function trata(m) {
  if (m.t === 'novo') { await prepara(m.palavra, x => postMessage({ t: 'passo', x, n: m.n })); G.suave = m.suave; G.media = m.media; for (const id in m.ed) G.ed.set(+id, m.ed[id]); const L = longe(), { h, w, b, far } = G, cop = [h.slice(), w.slice(), b.slice()]; postMessage({ t: 'mapa', n: m.n, h: cop[0], w: cop[1], b: cop[2], tom: G.tom, fr: G.fr, far, ...L }, [...cop.map(x => x.buffer), ...L.M.flatMap(x => [x.p.buffer, x.d.buffer, x.m.buffer]), L.nuvem.p.buffer, L.nuvem.d.buffer]); }
  if (m.t === 'malha') { const r = malha(m.id); postMessage({ t: 'malha', n: m.n, id: m.id, ...r }, [r.op.p.buffer, r.op.d.buffer, r.ag.p.buffer, r.ag.d.buffer, r.vox.buffer, ...(r.su ? [r.su.p.buffer, r.su.n.buffer, r.su.c.buffer, r.su.d.buffer] : [])]); }
  if (m.t === 'bloco') { const id = pedaco(m.c), o = dentro(m.c, m.k); blocos(id)[o] = m.b; if (!G.ed.has(id)) G.ed.set(id, {}); G.ed.get(id)[o] = m.b; }
}
