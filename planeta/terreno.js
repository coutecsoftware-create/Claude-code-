// A altura do chão em qualquer ponto da Lua, em metros.
// O relevo real vem do altímetro da sonda LRO (NASA/USGS), em camadas: a Lua inteira a cada 5,3 km; a região do pouso a cada 1,3 km;
// os sete pousos históricos a cada 118 m; e o vale da Apollo 17 a cada 5 m (DLR). O que é menor que a camada disponível é gerado aqui.
import { R, acaso, liso, abreDados } from './esfera.js';
import { POUSOS, direcao } from './lugares.js';
import { BRILHO } from './lua-mapa.js';
import { abrePng } from './png.js';
const BASE_POLO = -2854, L = 1024, A = 512, LD = 2048, AD = 1024, G = Math.PI / 180, RES = 2 * Math.PI * R / LD;
let DEM, MAR, RUG, CLA, CAM = []; // altitude, quanto é mar (0–1), aspereza

function borra(M, w, h, r) { const T = new Float32Array(w * h), O = new Float32Array(w * h); for (let y = 0; y < h; y++) { const k = Math.min(w >> 2, Math.round(r / Math.max(.03, Math.sin((y + .5) / h * Math.PI)))); let s = 0; for (let x = -k; x <= k; x++) s += M[y * w + (x + w) % w]; for (let x = 0; x < w; x++) { T[y * w + x] = s / (2 * k + 1); s += M[y * w + (x + k + 1) % w] - M[y * w + (x - k + w) % w]; } } for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let t = 0; for (let k = -r; k <= r; k++) t += T[Math.max(0, Math.min(h - 1, y + k)) * w + x]; O[y * w + x] = t / (2 * r + 1); } return O; }
const onde = f => new URL('./mapa/' + f, import.meta.url);
export async function prepara(pronto) {
  const [r, b] = await Promise.all([pronto || abrePng(onde('relevo.png')).then(p => p.d), abreDados(BRILHO, 1280)]); DEM = r; // altura = valor × 2 − 9500
  const D1 = new Float32Array(L * A); for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) { const i = y * 2 * LD + x * 2; D1[y * L + x] = (r[i] + r[i + 1] + r[i + LD] + r[i + LD + 1]) / 2 - 9500; }
  const B = new Float32Array(L * A); for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) B[y * L + x] = b[Math.floor((y + .5) * 1.25) * 1280 + Math.floor((x + .5) * 1.25)] * 6; const m = borra(B, L, A, 3); CLA = m;
  MAR = new Float32Array(L * A); RUG = new Float32Array(L * A); for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) { const i = y * L + x, polo = liso(58, 66, Math.abs(90 - (y + .5) / A * 180)); MAR[i] = (1 - liso(98, 122, m[i])) * (1 - polo); const dx = (D1[y * L + (x + 2) % L] - D1[y * L + (x - 2 + L) % L]) / Math.max(.12, Math.sin((y + .5) / A * Math.PI)), dy = D1[Math.min(A - 1, y + 2) * L + x] - D1[Math.max(0, y - 2) * L + x]; RUG[i] = Math.min(2.2, .34 + Math.hypot(dx, dy) / 1900) * (1 - MAR[i] * .72); }
  RUG = borra(RUG, L, A, 1);
  acertaSitios(); return DEM;
}
// Luápolis: um platô de verdade, a uns 4 km da borda da cratera Shackleton. O miolo é aplainado para a cidade.
export const CIDADE = { nome: 'Luápolis', lat: -89.17, lon: 127.76, d: direcao(-89.17, 127.76), h: 0, r0: 262, r1: 470, cidade: true, ano: 'Século Certo', hist: 'A cidade da Lua, perto da cratera Shackleton.' };
function acertaSitios() { prontos = false; CIDADE.h = 0; CIDADE.h = alturas(CIDADE.d, 1, 40)[0]; for (const p of SITIOS) { p.h = 0; p.h = alturas(p.d, 1, .65)[0]; } prontos = true; }
/* ---------- Camadas de relevo mais fino em volta do pouso ---------- */
const FINOS = { 'Apollo 11': ['a11', 51833, 22611, -2451], 'Apollo 12': ['a12', 39828, 23555, -1789], 'Apollo 14': ['a14', 41351, 23717, -1588], 'Apollo 15': ['a15', 46754, 16094, -2959], 'Apollo 16': ['a16', 49792, 25081, -400], 'Apollo 17': ['a17', 53702, 17615, -3120], "Chang'e 4": ['ce4', 91289, 34418, -6260] };
export const SITIO_ARQ = n => FINOS[n]?.[0];
// Só a oficina baixa e monta; o jogo recebe tudo pronto por mensagem.
export async function buscaRegiao(lat, lon) {
  const N = 8192, M = 512, x0 = Math.round((lon + 180) / 360 * N) - M / 2, y0 = Math.max(0, Math.min(N / 2 - M, Math.round((90 - lat) / 180 * N / 2) - M / 2)), d = new Uint16Array(M * M), T = [];
  for (let j = y0 >> 9; j <= (y0 + M - 1) >> 9; j++) for (let i = x0 >> 9; i <= (x0 + M - 1) >> 9; i++) T.push(abrePng(onde(`r/${(i + 16) & 15}_${j}.png`)).then(p => { for (let y = Math.max(0, j * 512 - y0); y < Math.min(M, j * 512 + 512 - y0); y++) { const a = Math.max(0, i * 512 - x0), b = Math.min(M, i * 512 + 512 - x0), o = (y + y0 - j * 512) * 512 + a + x0 - i * 512; d.set(p.d.subarray(o, o + b - a), y * M + a); } }));
  const g = 360 / N, C = [{ d, W: M, H: M, e: 4, b: -9500, lon: -180 + (x0 + M / 2) * g, lat: 90 - (y0 + M / 2) * g, gx: g, gy: g, res: 2 * Math.PI * R / N, borda: 60 }], s = SITIOS.find(s => dist(s.d, direcao(lat, lon)) < 26000);
  if (s) { const [n, x, y, m] = FINOS[s.nome], g = 360 / 92160; T.push(abrePng(onde(`s/${n}.png`)).then(p => C[1] = { d: p.d, W: 512, H: 512, e: 1, b: m, lon: -180 + (x + 256) * g, lat: 90 - (y + 256) * g, gx: g, gy: g, res: 118.45, borda: 70 })); }
  if (s?.nome === 'Apollo 17') T.push(abrePng(onde('s/a17v.png')).then(p => C[2] = { d: p.d, W: p.w, H: p.h, e: .1, b: -2750.72, lon: 30.71, lat: 20.205, gx: .00017570160046049733, gy: .0001648894310840403, res: 5, borda: 90 }));
  if (dist(CIDADE.d, direcao(lat, lon)) < 26000) { const [e, n] = eixos(CIDADE.d); T.push(abrePng(onde('s/polo.png')).then(p => C[1] = { d: p.d, W: 512, H: 512, e: .2, b: BASE_POLO, lat: CIDADE.lat, lon: CIDADE.lon, plano: { e, n, u: CIDADE.d }, res: 100, borda: 60 })); }
  await Promise.all(T); return C.filter(Boolean);
}
const dist = (a, b) => R * Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
const eixos = u => { const l = Math.hypot(u[0], u[2]), e = [u[2] / l, 0, -u[0] / l]; return [e, [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]]; };
export function poeRegiao(C) { CAM = C.map(c => ({ ...c, c: direcao(c.lat, c.lon), raio: c.plano ? 37000 : Math.hypot(c.W * c.gx * Math.cos(c.lat * G) * 1.06, c.H * c.gy) * G * R / 2 })); acertaSitios(); }
function le(c, x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a0 = (1 - u) ** 3 / 6, a1 = (3 * u ** 3 - 6 * u * u + 4) / 6, a3 = u ** 3 / 6, a2 = 1 - a0 - a1 - a3, b0 = (1 - v) ** 3 / 6, b1 = (3 * v ** 3 - 6 * v * v + 4) / 6, b3 = v ** 3 / 6, b2 = 1 - b0 - b1 - b3, d = c.d, W = c.W; let o = (j - 1) * W + i - 1, s = 0; for (let k = 0; k < 4; k++, o += W) s += (k === 0 ? b0 : k === 1 ? b1 : k === 2 ? b2 : b3) * (d[o] * a0 + d[o + 1] * a1 + d[o + 2] * a2 + d[o + 3] * a3); return s * c.e + c.b; }
const bi = (M, x, y) => { x = (x - .5 + L) % L; y = Math.max(0, Math.min(A - 1.001, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = (i + 1) % L, a = j * L, b = a + L; return (M[a + i] * (1 - u) + M[a + k] * u) * (1 - v) + (M[b + i] * (1 - u) + M[b + k] * u) * v; };
function suave(x, y) { x = x - .5 + LD; y = y - .5; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a0 = (1 - u) ** 3 / 6, a1 = (3 * u ** 3 - 6 * u * u + 4) / 6, a3 = u ** 3 / 6, a2 = 1 - a0 - a1 - a3, b0 = (1 - v) ** 3 / 6, b1 = (3 * v ** 3 - 6 * v * v + 4) / 6, b3 = v ** 3 / 6, b2 = 1 - b0 - b1 - b3; let s = 0; for (let k = 0; k < 4; k++) { const l = Math.max(0, Math.min(AD - 1, j - 1 + k)) * LD; s += (k === 0 ? b0 : k === 1 ? b1 : k === 2 ? b2 : b3) * (DEM[l + (i - 1) % LD] * a0 + DEM[l + i % LD] * a1 + DEM[l + (i + 1) % LD] * a2 + DEM[l + (i + 2) % LD] * a3); } return s * 2 - 9500; }
export const mapaEm = d => { const X = (Math.atan2(-d[2], d[0]) / Math.PI / 2 + .5) * L, Y = (.5 - Math.asin(Math.max(-1, Math.min(1, d[1]))) / Math.PI) * A; return { h: suave(X * 2, Y * 2), mar: bi(MAR, X, Y), rug: bi(RUG, X, Y), clar: bi(CLA, X, Y) / 255 }; };

// Ruído de gradiente em três dimensões, em coordenadas de metros (precisão dupla)
const PG = new Uint8Array(512); { let s = 9; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 8) / 16777216), t = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } for (let i = 0; i < 512; i++) PG[i] = t[i & 255]; }
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
export function ruido(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k; const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10), a = PG[i & 255] + (j & 255), b = PG[(i + 1) & 255] + (j & 255), K = k & 255, a0 = PG[a & 511] + K, a1 = PG[(a + 1) & 511] + K, b0 = PG[b & 511] + K, b1 = PG[(b + 1) & 511] + K, m = (p, q, t) => p + (q - p) * t;
  return m(m(m(gr(PG[a0 & 511], x, y, z), gr(PG[b0 & 511], x - 1, y, z), u), m(gr(PG[a1 & 511], x, y - 1, z), gr(PG[b1 & 511], x - 1, y - 1, z), u), v), m(m(gr(PG[(a0 + 1) & 511], x, y, z - 1), gr(PG[(b0 + 1) & 511], x - 1, y, z - 1), u), m(gr(PG[(a1 + 1) & 511], x, y - 1, z - 1), gr(PG[(b1 + 1) & 511], x - 1, y - 1, z - 1), u), v), w); }

const S0 = 48000, OIT = 16, LAMB = 14000; let prontos = false;
export const SITIOS = POUSOS.map(p => ({ nome: p[0], lat: p[1], lon: p[2], ano: p[3], hist: p[4], tipo: p[5], d: direcao(p[1], p[2]), h: 0 }));
// Alturas de n pontos vizinhos. D = direções (3 por ponto), cel = distância entre os pontos: crateras menores que isso ficam de fora. tom recebe o clareado das crateras novas.
export function alturas(D, n, cel, O = new Float64Array(n), tom) {
  let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += D[i * 3]; cy += D[i * 3 + 1]; cz += D[i * 3 + 2]; } const l = R / Math.hypot(cx, cy, cz); cx *= l; cy *= l; cz *= l; let raio = 0;
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), MA = new Float32Array(n), RG = new Float32Array(n), RS = new Float64Array(n).fill(RES); let pior = RES;
  for (let i = 0; i < n; i++) { const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2]; X[i] = x * R; Y[i] = y * R; Z[i] = z * R; raio = Math.max(raio, (X[i] - cx) ** 2 + (Y[i] - cy) ** 2 + (Z[i] - cz) ** 2); const u = (Math.atan2(-z, x) / Math.PI / 2 + .5) * L, v = (.5 - Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI) * A; O[i] = suave(u * 2, v * 2); MA[i] = bi(MAR, u, v); RG[i] = bi(RUG, u, v); if (tom) tom[i] = 0; } raio = Math.sqrt(raio);
  // troca o mapa grosso pelo mais fino que houver ali; RS guarda o tamanho do que já é real em cada ponto
  for (const c of CAM) { const wc = liso(3.6, 1.6, cel / c.res); if (wc <= 0 || Math.acos(Math.min(1, (cx * c.c[0] + cy * c.c[1] + cz * c.c[2]) / R)) * R > raio + c.raio) continue; pior = 0; for (let i = 0; i < n; i++) { let x, y; if (c.plano) { const { e, n, u } = c.plano, a = D[i * 3], b = D[i * 3 + 1], q = D[i * 3 + 2], k = R / (a * u[0] + b * u[1] + q * u[2]) / c.res; x = (a * e[0] + b * e[1] + q * e[2]) * k + c.W / 2 - .5; y = c.H / 2 - .5 - (a * n[0] + b * n[1] + q * n[2]) * k; } else { let dl = Math.atan2(-D[i * 3 + 2], D[i * 3]) / G - c.lon; if (dl > 180) dl -= 360; else if (dl < -180) dl += 360; x = dl / c.gx + c.W / 2 - .5; y = (c.lat - Math.asin(Math.max(-1, Math.min(1, D[i * 3 + 1]))) / G) / c.gy + c.H / 2 - .5; } const b = Math.min(x, y, c.W - 1 - x, c.H - 1 - y); if (b > 2) { const w = liso(2, c.borda, b) * wc; O[i] += (le(c, x, y) - O[i]) * w; RS[i] *= (c.res / RS[i]) ** w; } if (RS[i] > pior) pior = RS[i]; } }
  // ondulações: morros grandes nas terras altas, quase nada nos mares
  for (let q = 0, la = LAMB; q < 15; q++, la *= .5) { const w = liso(1.6, 3.2, la / cel); if (w <= 0) break; if (la > 2.4 * pior) continue; const am = 600 * Math.pow(la / LAMB, 1.14) * w * (1 + 1.1 * liso(16, 3, la)), pe = liso(400, 60, la), o = q * 17.3; for (let i = 0; i < n; i++) { const at = 1 - liso(1.1, 2.4, la / RS[i]); if (at <= 0) continue; const r = ruido(X[i] / la + o, Y[i] / la + o, Z[i] / la - o), g = RG[i] + (.8 - RG[i]) * pe; O[i] += am * at * g * (la > 900 ? (.62 - Math.abs(r) * 1.9) * .55 * Math.min(1, g) + r * .5 : r); } }
  for (let q = 0, s = S0; q < OIT; q++, s *= .5) {
    if (s * .25 < cel) break; if (s * .0375 > 3.4 * pior) continue; const m = .87 * s, e = raio + s * .5, i0 = Math.floor((cx - e) / s), i1 = Math.floor((cx + e) / s), j0 = Math.floor((cy - e) / s), j1 = Math.floor((cy + e) / s), k0 = Math.floor((cz - e) / s), k1 = Math.floor((cz + e) / s), dens = q === 0 ? .22 : q === 1 ? .5 : q < 5 ? .85 : 1;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const c = Math.hypot((i + .5) * s, (j + .5) * s, (k + .5) * s); if (c > R + m || c < R - m) continue; let x = (i + acaso(i, j, k, q)) * s, y = (j + acaso(i, j, k, q + 50)) * s, z = (k + acaso(i, j, k, q + 100)) * s; const t = R / Math.hypot(x, y, z); x *= t; y *= t; z *= t; if (Math.floor(x / s) !== i || Math.floor(y / s) !== j || Math.floor(z / s) !== k) continue; // a cratera pertence a um cubo só
      const u = acaso(i, j, k, q + 150), r = s * Math.min(.25, .075 / Math.pow(1 - u * .94, .5)), w = liso(.9, 2, r / cel); if (w <= 0 || r * 2 > 3.4 * pior || (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > (raio + r * 2) ** 2) continue;
      const ma = bi(MAR, (Math.atan2(-z, x) / Math.PI / 2 + .5) * L, (.5 - Math.asin(y / R) / Math.PI) * A), sorte = acaso(i, j, k, q + 200); if (sorte > dens * (1 - ma * liso(60, 500, r) * .8)) continue;
      const v = acaso(i, j, k, q + 250), mini = r < 60, nova = v > (mini ? .87 : .93), gasta = nova ? 1 : mini ? .3 + .56 * v * v : .16 + .62 * v * v, D2 = r * 2, f = (D2 > 15000 ? 1040 * Math.pow(D2 / 1000, .301) : D2 * .2) * gasta * w, b = D2 * .038 * gasta * (D2 > 15000 ? .5 : 1) * w, mole = 1 - gasta, r2 = r * r * 4, pico = D2 > 14000 ? f * .35 : 0, fase = u * 60;
      for (let a = 0; a < n; a++) { const dx = X[a] - x, dy = Y[a] - y, dz = Z[a] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue; const at = 1 - liso(1.6, 3.4, D2 / RS[a]); if (at <= 0) continue; let h = Math.sqrt(d2) / r; const g = r > 1.5 && h > .25 ? ruido(dx / r * 1.7 + fase, dy / r * 1.7, dz / r * 1.7) : 0; h *= 1 + g * .1;
        if (h < 1) { const p = h * h, q2 = D2 > 9000 ? Math.max(0, (p - .3) / .7) : p; const b0 = -f + (f + b) * Math.pow(q2, 1.15), b1 = -f + (f + b * .6) * (h * h * (3 - 2 * h)); O[a] += (b0 + (b1 - b0) * mole + (pico ? pico * Math.exp(-p * 40) : 0)) * at; if (tom && nova) tom[a] = Math.max(tom[a], .5 + .3 * h); }
        else if (h < 2) { const p = 1 / (h * h * h); O[a] += at * b * (1 - .4 * mole) * (p - .125) / .875; if (tom && nova) tom[a] = Math.max(tom[a], (.8 + g) * (2 - h)); } }
    }
  }
  if (cel < 160 && (prontos || CIDADE.h)) { const c = CIDADE, x = c.d[0] * R, y = c.d[1] * R, z = c.d[2] * R; if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < (raio + c.r1) ** 2) for (let a = 0; a < n; a++) { const k = 1 - liso(c.r0, c.r1, Math.sqrt((X[a] - x) ** 2 + (Y[a] - y) ** 2 + (Z[a] - z) ** 2)); if (k) O[a] += (c.h - O[a]) * k; } }
  // Nos locais de pouso reais o chão é aplainado em volta do módulo.
  if (cel < 40) for (const p of SITIOS) { if (!prontos && !p.h) continue; const x = p.d[0] * R, y = p.d[1] * R, z = p.d[2] * R; if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > (raio + 60) ** 2) continue; for (let a = 0; a < n; a++) { const d = Math.sqrt((X[a] - x) ** 2 + (Y[a] - y) ** 2 + (Z[a] - z) ** 2), k = 1 - liso(9, 50, d); if (k) O[a] += (p.h - O[a]) * k * .92; } }
  return O;
}
