// A altura do chão em qualquer ponto da Lua, em metros.
// Acima de uns 20 km a forma vem do mapa de altitudes real (altímetro da sonda LRO); abaixo disso, crateras e ondulações são geradas aqui.
import { R, acaso, liso, abreDados } from './esfera.js';
import { POUSOS, direcao } from './lugares.js';
import { RELEVO, BRILHO } from './lua-mapa.js';
const L = 1024, A = 512, G = Math.PI / 180;
let DEM, MAR, RUG; // altitude, quanto é mar (0–1), aspereza

function borra(M, w, h, r) { const T = new Float32Array(w * h), O = new Float32Array(w * h); for (let y = 0; y < h; y++) { const k = Math.min(w >> 2, Math.round(r / Math.max(.03, Math.sin((y + .5) / h * Math.PI)))); let s = 0; for (let x = -k; x <= k; x++) s += M[y * w + (x + w) % w]; for (let x = 0; x < w; x++) { T[y * w + x] = s / (2 * k + 1); s += M[y * w + (x + k + 1) % w] - M[y * w + (x - k + w) % w]; } } for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let t = 0; for (let k = -r; k <= r; k++) t += T[Math.max(0, Math.min(h - 1, y + k)) * w + x]; O[y * w + x] = t / (2 * r + 1); } return O; }
export async function prepara() {
  const [r, b] = await Promise.all([abreDados(RELEVO, L), abreDados(BRILHO, 1280)]); DEM = new Float32Array(L * A); for (let i = 0; i < DEM.length; i++) DEM[i] = r[i] * 89.12 - 10361.5; // reta ajustada em altitudes conhecidas
  // Perto dos polos o mapa estica: lá a média é feita ao longo do paralelo.
  for (let y = 0; y < A; y++) { const s = Math.sin((y + .5) / A * Math.PI), k = Math.min(L >> 2, Math.floor(.5 / s)); if (k < 1) continue; const l = DEM.slice(y * L, y * L + L); for (let x = 0; x < L; x++) { let t = 0; for (let e = -k; e <= k; e++) t += l[(x + e + L) % L]; DEM[y * L + x] = t / (2 * k + 1); } }
  const B = new Float32Array(L * A); for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) B[y * L + x] = b[Math.floor((y + .5) * 1.25) * 1280 + Math.floor((x + .5) * 1.25)] * 6; const m = borra(B, L, A, 3);
  MAR = new Float32Array(L * A); RUG = new Float32Array(L * A); for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) { const i = y * L + x, polo = liso(58, 66, Math.abs(90 - (y + .5) / A * 180)); MAR[i] = (1 - liso(98, 122, m[i])) * (1 - polo); const dx = (DEM[y * L + (x + 2) % L] - DEM[y * L + (x - 2 + L) % L]) / Math.max(.12, Math.sin((y + .5) / A * Math.PI)), dy = DEM[Math.min(A - 1, y + 2) * L + x] - DEM[Math.max(0, y - 2) * L + x]; RUG[i] = Math.min(2.2, .34 + Math.hypot(dx, dy) / 1900) * (1 - MAR[i] * .72); }
  RUG = borra(RUG, L, A, 1);
  for (const p of SITIOS) { p.h = 0; p.h = alturas(p.d, 1, .65)[0]; } prontos = true;
}
const bi = (M, x, y) => { x = (x - .5 + L) % L; y = Math.max(0, Math.min(A - 1.001, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = (i + 1) % L, a = j * L, b = a + L; return (M[a + i] * (1 - u) + M[a + k] * u) * (1 - v) + (M[b + i] * (1 - u) + M[b + k] * u) * v; };
function suave(M, x, y) { x = x - .5 + L; y = y - .5; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a0 = (1 - u) ** 3 / 6, a1 = (3 * u ** 3 - 6 * u * u + 4) / 6, a3 = u ** 3 / 6, a2 = 1 - a0 - a1 - a3, b0 = (1 - v) ** 3 / 6, b1 = (3 * v ** 3 - 6 * v * v + 4) / 6, b3 = v ** 3 / 6, b2 = 1 - b0 - b1 - b3; let s = 0; for (let k = 0; k < 4; k++) { const l = Math.max(0, Math.min(A - 1, j - 1 + k)) * L; s += (k === 0 ? b0 : k === 1 ? b1 : k === 2 ? b2 : b3) * (M[l + (i - 1) % L] * a0 + M[l + i % L] * a1 + M[l + (i + 1) % L] * a2 + M[l + (i + 2) % L] * a3); } return s; }
export const mapaEm = d => { const X = (Math.atan2(-d[2], d[0]) / Math.PI / 2 + .5) * L, Y = (.5 - Math.asin(Math.max(-1, Math.min(1, d[1]))) / Math.PI) * A; return { h: suave(DEM, X, Y), mar: bi(MAR, X, Y), rug: bi(RUG, X, Y) }; };

// Ruído de gradiente em três dimensões, em coordenadas de metros (precisão dupla)
const PG = new Uint8Array(512); { let s = 9; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 8) / 16777216), t = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } for (let i = 0; i < 512; i++) PG[i] = t[i & 255]; }
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
export function ruido(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k; const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10), a = PG[i & 255] + (j & 255), b = PG[(i + 1) & 255] + (j & 255), K = k & 255, a0 = PG[a & 511] + K, a1 = PG[(a + 1) & 511] + K, b0 = PG[b & 511] + K, b1 = PG[(b + 1) & 511] + K, m = (p, q, t) => p + (q - p) * t;
  return m(m(m(gr(PG[a0 & 511], x, y, z), gr(PG[b0 & 511], x - 1, y, z), u), m(gr(PG[a1 & 511], x, y - 1, z), gr(PG[b1 & 511], x - 1, y - 1, z), u), v), m(m(gr(PG[(a0 + 1) & 511], x, y, z - 1), gr(PG[(b0 + 1) & 511], x - 1, y, z - 1), u), m(gr(PG[(a1 + 1) & 511], x, y - 1, z - 1), gr(PG[(b1 + 1) & 511], x - 1, y - 1, z - 1), u), v), w); }

const S0 = 48000, OIT = 15, LAMB = 14000; let prontos = false;
export const SITIOS = POUSOS.map(p => ({ nome: p[0], lat: p[1], lon: p[2], ano: p[3], hist: p[4], tipo: p[5], d: direcao(p[1], p[2]), h: 0 }));
// Alturas de n pontos vizinhos. D = direções (3 por ponto), cel = distância entre os pontos: crateras menores que isso ficam de fora. tom recebe o clareado das crateras novas.
export function alturas(D, n, cel, O = new Float64Array(n), tom) {
  let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += D[i * 3]; cy += D[i * 3 + 1]; cz += D[i * 3 + 2]; } const l = R / Math.hypot(cx, cy, cz); cx *= l; cy *= l; cz *= l; let raio = 0;
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), MA = new Float32Array(n), RG = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2]; X[i] = x * R; Y[i] = y * R; Z[i] = z * R; raio = Math.max(raio, (X[i] - cx) ** 2 + (Y[i] - cy) ** 2 + (Z[i] - cz) ** 2); const u = (Math.atan2(-z, x) / Math.PI / 2 + .5) * L, v = (.5 - Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI) * A; O[i] = suave(DEM, u, v); MA[i] = bi(MAR, u, v); RG[i] = bi(RUG, u, v); if (tom) tom[i] = 0; } raio = Math.sqrt(raio);
  // ondulações: morros grandes nas terras altas, quase nada nos mares
  for (let q = 0, la = LAMB; q < 13; q++, la *= .5) { const w = liso(1.6, 3.2, la / cel); if (w <= 0) break; const am = 600 * Math.pow(la / LAMB, 1.14) * w, pe = liso(400, 60, la), o = q * 17.3; for (let i = 0; i < n; i++) { const r = ruido(X[i] / la + o, Y[i] / la + o, Z[i] / la - o), g = RG[i] + (.8 - RG[i]) * pe; O[i] += am * g * (la > 900 ? (.62 - Math.abs(r) * 1.9) * .55 * Math.min(1, g) + r * .5 : r); } }
  for (let q = 0, s = S0; q < OIT; q++, s *= .5) {
    if (s * .25 < cel) break; const m = .87 * s, e = raio + s * .5, i0 = Math.floor((cx - e) / s), i1 = Math.floor((cx + e) / s), j0 = Math.floor((cy - e) / s), j1 = Math.floor((cy + e) / s), k0 = Math.floor((cz - e) / s), k1 = Math.floor((cz + e) / s), dens = q === 0 ? .22 : q === 1 ? .5 : q < 5 ? .85 : 1;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const c = Math.hypot((i + .5) * s, (j + .5) * s, (k + .5) * s); if (c > R + m || c < R - m) continue; let x = (i + acaso(i, j, k, q)) * s, y = (j + acaso(i, j, k, q + 50)) * s, z = (k + acaso(i, j, k, q + 100)) * s; const t = R / Math.hypot(x, y, z); x *= t; y *= t; z *= t; if (Math.floor(x / s) !== i || Math.floor(y / s) !== j || Math.floor(z / s) !== k) continue; // a cratera pertence a um cubo só
      const u = acaso(i, j, k, q + 150), r = s * Math.min(.25, .075 / Math.pow(1 - u * .94, .5)), w = liso(.9, 2, r / cel); if (w <= 0 || (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > (raio + r * 2) ** 2) continue;
      const ma = bi(MAR, (Math.atan2(-z, x) / Math.PI / 2 + .5) * L, (.5 - Math.asin(y / R) / Math.PI) * A), sorte = acaso(i, j, k, q + 200); if (sorte > dens * (1 - ma * liso(60, 500, r) * .8)) continue;
      const v = acaso(i, j, k, q + 250), nova = v > .93, gasta = nova ? 1 : .1 + .55 * v * v, D2 = r * 2, f = (D2 > 15000 ? 1040 * Math.pow(D2 / 1000, .301) : D2 * .2) * gasta * w, b = D2 * .038 * gasta * (D2 > 15000 ? .5 : 1) * w, mole = 1 - gasta, r2 = r * r * 4, pico = D2 > 14000 ? f * .35 : 0, fase = u * 60;
      for (let a = 0; a < n; a++) { const dx = X[a] - x, dy = Y[a] - y, dz = Z[a] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue; let h = Math.sqrt(d2) / r; const g = r > 1.5 && h > .25 ? ruido(dx / r * 1.7 + fase, dy / r * 1.7, dz / r * 1.7) : 0; h *= 1 + g * .1;
        if (h < 1) { const p = h * h, q2 = D2 > 9000 ? Math.max(0, (p - .3) / .7) : p; const b0 = -f + (f + b) * Math.pow(q2, 1.15), b1 = -f + (f + b * .6) * (h * h * (3 - 2 * h)); O[a] += b0 + (b1 - b0) * mole + (pico ? pico * Math.exp(-p * 40) : 0); if (tom && nova) tom[a] = Math.max(tom[a], .5 + .3 * h); }
        else if (h < 2) { const p = 1 / (h * h * h); O[a] += b * (1 - .4 * mole) * (p - .125) / .875; if (tom && nova) tom[a] = Math.max(tom[a], (.8 + g) * (2 - h)); } }
    }
  }
  // Nos locais de pouso reais o chão é aplainado em volta do módulo.
  if (cel < 40) for (const p of SITIOS) { if (!prontos && !p.h) continue; const x = p.d[0] * R, y = p.d[1] * R, z = p.d[2] * R; if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > (raio + 60) ** 2) continue; for (let a = 0; a < n; a++) { const d = Math.sqrt((X[a] - x) ** 2 + (Y[a] - y) ** 2 + (Z[a] - z) ** 2), k = 1 - liso(9, 50, d); if (k) O[a] += (p.h - O[a]) * k * .92; } }
  return O;
}
