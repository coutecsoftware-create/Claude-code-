// A nossa Lua. A forma grande e a cor vêm dos mapas reais; crateras pequenas, rochas, minérios e tubos de lava são gerados aqui.
import { N, C, H, R, RB, NCOL, dir, deDir, col, daCol, B, acaso, abreDados } from './base.js';
import { POUSOS, direcao, latlon } from './lugares.js';

export async function mapas() { const m = await import('./lua-mapa.js'); return { rel: await abreDados(m.RELEVO, 1024), bri: await abreDados(m.BRILHO, 1280) }; }
const le = (M, L, A, x, y) => { x = ((x - .5) % L + L) % L; y = Math.max(0, Math.min(A - 1.001, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = (i + 1) % L, a = j * L, b = a + L; return (M[a + i] * (1 - u) + M[a + k] * u) * (1 - v) + (M[b + i] * (1 - u) + M[b + k] * u) * v; };
// Média em volta de cada ponto, mais larga perto dos polos, onde o mapa estica.
function borra(M, L, A, r) { const T = new Float32Array(L * A), O = new Float32Array(L * A), s = new Float64Array(3 * L + 1); for (let y = 0; y < A; y++) { const w = Math.min(L >> 1, Math.round(r / Math.max(.02, Math.sin((y + .5) / A * Math.PI)))); for (let x = 0; x < 3 * L; x++) s[x + 1] = s[x] + M[y * L + x % L]; for (let x = 0; x < L; x++) T[y * L + x] = (s[x + L + w + 1] - s[x + L - w]) / (2 * w + 1); } for (let x = 0; x < L; x++) for (let y = 0; y < A; y++) { let t = 0; for (let k = -r; k <= r; k++) t += T[Math.max(0, Math.min(A - 1, y + k)) * L + x]; O[y * L + x] = t / (2 * r + 1); } return O; }

export function geraLua(g, D, { ruido, fbm }, diz) {
  const n1 = ruido(g.s ^ 11), n2 = ruido(g.s ^ 22), n3 = ruido(g.s ^ 33), alt = new Float32Array(NCOL), tom = new Float32Array(NCOL), mar = new Float32Array(NCOL), v = [0, 0, 0], q = [0, 0, 0], lisoR = borra(D.rel, 1024, 512, 7), macio = borra(D.rel, 1024, 512, 1), lisoB = borra(D.bri, 1280, 640, 5);
  for (let f = 0, c = 0; f < 6; f++) { diz(.1 + f / 12); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, c++) {
    dir(f, i + .5, j + .5, v); const [la, lo] = latlon(v), X = lo / 360 + .5, Y = .5 - la / 180, r = le(D.rel, 1024, 512, X * 1024, Y * 512) * .15 + le(macio, 1024, 512, X * 1024, Y * 512) * .85, l = le(lisoR, 1024, 512, X * 1024, Y * 512), polo = Math.max(0, Math.min(1, (Math.abs(la) - 57) / 7));
    // O mapa de cor não cobre os polos: lá o tom sai do relevo.
    const t = (le(D.bri, 1280, 640, X * 1280, Y * 640) * 6 - 48) / 168, tl = (le(lisoB, 1280, 640, X * 1280, Y * 640) * 6 - 48) / 168, tp = .56 + (r - l) * .006 + fbm(n1, v[0] * 9, v[1] * 9, v[2] * 9, 3) * .22;
    alt[c] = 20 + r * .13 + (r - l) * .08 + fbm(n2, v[0] * 15, v[1] * 15, v[2] * 15, 2) * 1.3; tom[c] = t + (tp - t) * polo; mar[c] = tl + (.8 - tl) * polo; } }
  const ordem = Float32Array.from({ length: 8000 }, (_, i) => mar[Math.floor((i + .5) * NCOL / 8000)]).sort(), corte = ordem[Math.floor(8000 * .2)]; // os mares cobrem perto de um quinto da Lua
  // Crateras pequenas demais para o mapa: muitas miúdas, poucas grandes; raras nos mares, que são mais novos.
  const viz = (f, i, j, raio, faz) => { dir(f, i + .5, j + .5, v); const V = v.slice(), w = Math.ceil(raio * 1.32); for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { const c = col(f, i + x, j + y), [e, a, b] = daCol(c); dir(e, a + .5, b + .5, q); const s = Math.hypot(q[0] - V[0], q[1] - V[1], q[2] - V[2]) * R; if (s <= raio) faz(c, s, x, y); } };
  const visto = new Int32Array(NCOL).fill(-1), LC = Array.from({ length: 3000 }, (_, k) => [Math.min(9, 2 * Math.pow(1 - acaso(k, 21) * .97, -1 / 1.9)), k]).sort((a, b) => b[0] - a[0]);
  for (const [r, k] of LC) { const c0 = Math.floor(acaso(k, 22) * NCOL); if (mar[c0] < corte && acaso(k, 23) > .3) continue; const [f, i, j] = daCol(c0), fundo = r * .4, beira = Math.min(1.3, r * .16), nova = acaso(k, 24) < .05 && r > 2.2, chao = alt[c0];
    viz(f, i, j, r * (nova ? 3.4 : 1.8), (c, s, x, y) => { if (visto[c] === k) return; visto[c] = k; const u = s / r; if (u < 1) { alt[c] += (chao - alt[c]) * .4 * (1 - u) + (fundo + beira) * (u * u - 1) + beira; tom[c] += nova ? .22 : -.04 * (1 - u); } else { alt[c] += beira * Math.max(0, 1 - (u - 1) / .8) ** 2; if (nova) { const raio = acaso(Math.floor((Math.atan2(y, x) + 4) * 4), k) < .4 ? 1 : .35; tom[c] += .24 * raio * Math.max(0, 1 - (u - 1) / 2.4); } } }); }
  diz(.85);
  const far = POUSOS.map(p => { const o = deDir(...direcao(p[1], p[2])); const e = x => Math.max(5, Math.min(N - 6, Math.floor(x))); return (o.f * N + e(o.y)) * N + e(o.x); }); // longe da borda da face, para o módulo caber inteiro
  for (const c0 of far) { const [f, i, j] = daCol(c0); let s = 0, n = 0; viz(f, i, j, 9, c => { s += alt[c]; n++; }); const m = s / n; viz(f, i, j, 22, (c, d) => { const k = Math.max(0, Math.min(1, (d - 13) / 9)); alt[c] = m + (alt[c] - m) * k; }); }
  const h = new Uint8Array(NCOL), w = new Uint8Array(NCOL), b = new Uint8Array(NCOL), tm = new Uint8Array(NCOL); for (let c = 0; c < NCOL; c++) { h[c] = Math.max(8, Math.min(68, alt[c] | 0)); tm[c] = Math.max(0, Math.min(255, tom[c] * 255 + (acaso(c, 31) - .5) * 14)); b[c] = mar[c] < corte ? 0 : 1; }
  const fr = new Uint8Array(NCOL); for (let c = 0; c < NCOL; c++) fr[c] = h[c] === (alt[c] | 0) ? (alt[c] % 1) * 255 : 128;
  const a17 = daCol(far[5]), laranja = new Set(); viz(a17[0], a17[1] + 7, a17[2] - 5, 3.2, c => laranja.add(c));
  return { h, w, b, fr, tom: tm, far, n1, n2, n3, laranja };
}

const REG = [B.reg0, B.reg1, B.reg2, B.reg3, B.reg4], solo = (G, c) => G.laranja.has(c) ? B.laranja : REG[Math.max(0, Math.min(4, Math.round(G.tom[c] / 255 * 4 + (acaso(c, 32) - .5) * .5)))];
export function preencheLua(G, V, f, i0, j0) {
  const v = [0, 0, 0], { h, b, n1, n2, n3 } = G;
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const c = (f * N + j0 + j) * N + i0 + i, o = (j * C + i) * H, a = h[c], mar = !b[c], topo = solo(G, c), po = 2 + (acaso(c, 33) * 3 | 0); dir(f, i0 + i + .5, j0 + j + .5, v); const polo = Math.abs(v[1]) > .978; V[o] = B.nucleo;
    for (let k = 1; k <= a; k++) { let x = k > a - po ? topo : mar && k > a - 16 ? B.basalto : B.anorto; const q = RB + k; if (k <= a - po) { const s = acaso(c, k + 100); if (x === B.basalto) { if (s < .03 && n3(v[0] * q * .13, v[1] * q * .13, v[2] * q * .13) > .05) x = B.ilmenita; } else if (s < .008) x = B.ferro; } if (polo && k < a && k > a - 7 && acaso(c, k + 300) < .16) x = B.gelo; V[o + k] = x;
      if (mar && k > 2 && k > a - 15) { const e = q * .05, t = n1(v[0] * e, v[1] * e, v[2] * e); if (t > -.1 && t < .1) { const u = n2(v[0] * e + 5, v[1] * e, v[2] * e); if (u > -.1 && u < .1 && (k < a - 3 || n3(v[0] * 40, v[1] * 40, v[2] * 40) > .3)) V[o + k] = B.ar; } } } // tubos de lava, com alguns tetos caídos
  }
  const poe = (i, j, k, x) => { if (i >= 0 && j >= 0 && i < C && j < C && k > 0 && k < H - 1) V[(j * C + i) * H + k] = x; };
  for (let j = -4; j < C + 4; j++) for (let i = -4; i < C + 4; i++) {
    const c = col(f, i0 + i, j0 + j), a = h[c], p = G.far.indexOf(c); if (p >= 0) { modulo(POUSOS[p][5], (x, y, k, t) => poe(i + x, j + y, a + k, t)); continue; }
    const s = acaso(c, 41); if (s > (b[c] ? .0045 : .0014) || G.far.some(z => Math.abs(z - c) < 6 || Math.abs(Math.abs(z - c) % N) < 6 && Math.abs(z - c) < 6 * N)) continue; const r = .7 + acaso(c, 42) ** 2 * 1.7, x0 = b[c] ? B.anorto : B.basalto; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let k = 0; k <= 2; k++) if (x * x + y * y * 1.3 + k * k * 1.5 < r * r + acaso(c + x * 7 + y * 53, k + 9) * .7 - .3) poe(i + x, j + y, a + k, x0); // rochas soltas
  }
}
// O que ficou nos locais de pouso: a base do módulo, a bandeira desbotada, o jipe; ou a sonda com seu carrinho.
function modulo(tipo, poe) {
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let k = 1; k < 8; k++) poe(x, y, k, B.ar);
  if (tipo === 3) { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) poe(x, y, 1, B.ouro); poe(0, 0, 2, B.metal); poe(0, 0, 3, B.metal); poe(-2, 0, 1, B.painel); poe(-3, 0, 1, B.painel); poe(2, 0, 1, B.painel); poe(3, 0, 1, B.painel); poe(1, 4, 1, B.ouro); poe(0, 4, 1, B.painel); return; }
  for (const x of [-2, 2]) for (const y of [-2, 2]) poe(x, y, 1, B.metal); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.abs(x * y) < 4) { poe(x, y, 2, B.ouro); if (Math.abs(x) < 2 && Math.abs(y) < 2) poe(x, y, 3, x && y ? B.ouro : B.metal); } poe(2, 0, 1, B.metal);
  for (let k = 1; k < 5; k++) poe(4, 3, k, B.metal); poe(4, 2, 4, B.branco); poe(4, 1, 4, B.branco); poe(4, 2, 3, B.branco); poe(4, 1, 3, B.branco); if (tipo === 2) { poe(-4, 2, 1, B.metal); poe(-4, 3, 1, B.ouro); poe(-4, 4, 1, B.metal); poe(-4, 4, 2, B.metal); }
}
