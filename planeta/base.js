// O que a página e o gerador dividem: a forma do planeta, os blocos e as regras que nascem da palavra.
export const N = 320, C = 16, NC = N / C, H = 80, MAR = 28, R = N * 2 / Math.PI, RB = R - MAR - 1; // o bloco k vai de RB+k a RB+k+1
export const NCOL = 6 * N * N, NCH = 6 * NC * NC;

/* O planeta é um cubo inflado: seis faces de N×N colunas. a × b = n em cada face. */
export const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
export function dir(f, x, y, o = [0, 0, 0]) { const [n, a, b] = FACES[f], A = Math.tan((x / N * 2 - 1) * Math.PI / 4), B = Math.tan((y / N * 2 - 1) * Math.PI / 4), l = 1 / Math.sqrt(1 + A * A + B * B); for (let k = 0; k < 3; k++) o[k] = (n[k] + a[k] * A + b[k] * B) * l; return o; }
const cruz = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], graus = t => (Math.atan(t) * 4 / Math.PI + 1) / 2 * N;
export function deDir(x, y, z, o = { f: 0, x: 0, y: 0 }) { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), v = [x, y, z]; o.f = X >= Y && X >= Z ? (x > 0 ? 0 : 1) : Y >= Z ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5; const [n, a, b] = FACES[o.f], d = cruz(v, n); o.x = graus(cruz(v, a) / d); o.y = graus(cruz(v, b) / d); return o; }
// Vizinhança entre faces: descoberta pela geometria, uma conta para cada uma das 24 bordas.
const lim = x => Math.max(0, Math.min(N - 1, Math.floor(x)));
const BORDA = Array.from({ length: 24 }, (_, e) => { const f = e >> 2, s = e & 3, p = t => { const v = dir(f, ...(s === 0 ? [-.01, t] : s === 1 ? [N + .01, t] : s === 2 ? [t, -.01] : [t, N + .01])), q = deDir(...v); return [q.f, lim(q.x), lim(q.y)]; }, A = p(.5), B = p(N - .5), ai = Math.sign(B[1] - A[1]), aj = Math.sign(B[2] - A[2]); return [A[0], A[1], A[2], ai, aj, ai ? 0 : A[1] ? -1 : 1, aj ? 0 : A[2] ? -1 : 1]; });
export function col(f, i, j) {
  if (i >= 0 && i < N && j >= 0 && j < N) return (f * N + j) * N + i; let e, t, d; if (i < 0 || i >= N) { t = lim(j); e = i < 0 ? 0 : 1; d = i < 0 ? -1 - i : i - N; } else { t = i; e = j < 0 ? 2 : 3; d = j < 0 ? -1 - j : j - N; }
  const b = BORDA[f * 4 + e]; return (b[0] * N + b[2] + b[4] * t + b[6] * d) * N + b[1] + b[3] * t + b[5] * d;
}
export const daCol = c => { const i = c % N, r = (c - i) / N, j = r % N; return [(r - j) / N, i, j]; };
export const pedaco = c => { const [f, i, j] = daCol(c); return (f * NC + (j >> 4)) * NC + (i >> 4); }, dentro = (c, k) => { const [, i, j] = daCol(c); return ((j & 15) * C + (i & 15)) * H + k; };

/* Blocos: [nome, dureza em segundos, lado, topo, fundo] — os números são azulejos de visual.js */
export const B = { ar: 0, pedra: 1, terra: 2, grama: 3, areia: 4, neve: 5, tronco: 6, folha: 7, agua: 8, tabua: 9, vidro: 10, luz: 11, ferro: 12, cristal: 13, gelo: 14, cacto: 15, capim: 16, flor: 17, tijolo: 18, nucleo: 19, seca: 20, pinho: 21, talo: 22, chapeu: 23, barro: 24, carvao: 25, reg0: 26, reg1: 27, reg2: 28, reg3: 29, reg4: 30, basalto: 31, anorto: 32, ilmenita: 33, laranja: 34, ouro: 35, metal: 36, branco: 37, painel: 38 };
export const INFO = [['Ar'], ['Pedra', .9, 0, 0, 0], ['Terra', .35, 1, 1, 1], ['Grama', .4, 3, 2, 1], ['Areia', .3, 4, 4, 4], ['Neve', .3, 6, 5, 1], ['Tronco', .7, 7, 8, 8], ['Folhas', .15, 9, 9, 9], ['Água', 0, 10, 10, 10], ['Tábuas', .6, 11, 11, 11], ['Vidro', .2, 12, 12, 12], ['Lampião', .2, 13, 13, 13], ['Ferro', 1.1, 14, 14, 14], ['Cristal', 1.1, 15, 15, 15], ['Gelo', .4, 16, 16, 16], ['Cacto', .3, 17, 18, 18], ['Capim', .05, 19, 19, 19], ['Flor', .05, 20, 20, 20], ['Tijolos', .9, 21, 21, 21], ['Núcleo', 0, 22, 22, 22], ['Relva seca', .4, 24, 23, 1], ['Pinho', .15, 25, 25, 25], ['Talo', .5, 26, 26, 26], ['Chapéu', .3, 27, 27, 27], ['Barro', .5, 28, 28, 28], ['Carvão', .9, 29, 29, 29], ['Pó do mar lunar', .3, 30, 30, 30], ['Pó escuro', .3, 31, 31, 31], ['Pó lunar', .3, 32, 32, 32], ['Pó claro', .3, 33, 33, 33], ['Pó de raio', .3, 34, 34, 34], ['Basalto', .9, 35, 35, 35], ['Anortosito', .8, 36, 36, 36], ['Ilmenita', 1.1, 37, 37, 37], ['Solo laranja', .3, 38, 38, 38], ['Manta dourada', .3, 39, 39, 39], ['Metal', .8, 40, 40, 40], ['Tecido branco', .2, 41, 41, 41], ['Painel solar', .4, 42, 42, 42]];
const S = l => { const t = new Uint8Array(64); for (const b of l) t[b] = 1; return t; };
export const VAZADO = S([0, 8, 10, 14, 16, 17]); // deixa ver o que está atrás
export const PASSA = S([0, 8, 16, 17]); // o corpo atravessa
// Estilo suave: 1 terreno contínuo, 2 copas, 3 troncos, 4 coisas feitas (continuam em bloco).
export const GRUPO = new Uint8Array(64); for (const b of [1, 2, 3, 4, 5, 12, 13, 14, 19, 20, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34]) GRUPO[b] = 1; for (const b of [7, 21, 23]) GRUPO[b] = 2; for (const b of [6, 15, 22]) GRUPO[b] = 3; for (const b of [9, 10, 11, 18, 35, 36, 37, 38]) GRUPO[b] = 4;
// Quanto uma célula está dentro (+) ou fora (−) do terreno. h e fr dão a altura natural da coluna: o chão fica em h + fr + 0,5.
export const campo = (cheio, k, h, fr) => fr >= 0 && cheio === (k <= h) ? Math.max(-1, Math.min(1, h + fr - k)) : cheio ? .5 : -.5;
export const LUZ = new Uint8Array(64); LUZ[B.luz] = 10; LUZ[B.cristal] = 7; LUZ[B.nucleo] = 9;
export const BIOMAS = ['Oceano', 'Praia', 'Campo', 'Floresta', 'Selva', 'Savana', 'Deserto', 'Pinheiral', 'Geleira', 'Montanha'];

/* A palavra vira um número, e o número vira as regras do planeta. */
export const limpaPalavra = s => s.normalize('NFC').trim().replace(/\s+/g, ' ').slice(0, 24);
export function semente(s) { s = limpaPalavra(s).toLowerCase(); let h = 1779033703 ^ s.length; for (const c of s) { h = Math.imul(h ^ c.codePointAt(0), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; }
export const sorte = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const acaso = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15 | 0, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const PALETAS = [
  { grama: '#6cab45', folha: '#3f7f33', agua: '#2a6fb8', ceu: [.22, .52, 1], areia: '#e3d08f', pedra: '#878a8c', terra: '#80573a' },
  { grama: '#45b38c', folha: '#1d7f78', agua: '#3150c8', ceu: [.2, .72, .86], areia: '#efe0b8', pedra: '#77808c', terra: '#5d4a4c' },
  { grama: '#d9b142', folha: '#d2712a', agua: '#1f8f9e', ceu: [.42, .62, .95], areia: '#f1d9a6', pedra: '#94877a', terra: '#7b4a2c' },
  { grama: '#c4563f', folha: '#8f2a44', agua: '#2f7f86', ceu: [1, .62, .46], areia: '#e8b98a', pedra: '#6f6468', terra: '#5b2f2c' },
  { grama: '#8f77d0', folha: '#cf5f9d', agua: '#2459b0', ceu: [.62, .5, 1], areia: '#e6d6ea', pedra: '#7d7a92', terra: '#4f3f63' },
  { grama: '#9cc93f', folha: '#e07fa6', agua: '#28a0c4', ceu: [.3, .66, 1], areia: '#fbe9c0', pedra: '#9a948c', terra: '#8a5f45' },
];
export const ehLua = p => limpaPalavra(p).toLowerCase() === 'lua';
// Dados guardados como texto: deflate, e cada linha é a diferença para o pixel da esquerda.
export async function abreDados(t, larg) { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)), a = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); for (let i = 1; i < a.length; i++) if (i % larg) a[i] += a[i - 1]; return a; }
export function regras(palavra) {
  if (ehLua(palavra)) return { s: 384400, lua: true, grav: .165, grama: '#b9b6ad', folha: '#8a8780', agua: '#30343c', ceu: [.5, .5, .5], areia: '#a8a59c', pedra: '#77756f', terra: '#6b6964', mar: 0, calor: 0, nuvem: 9, eixo: .027, arvore: 0, bicho: null };
  const s = semente(palavra), r = sorte(s), x = (a, b) => a + (b - a) * r(), p = PALETAS[Math.floor(r() * PALETAS.length)];
  return { s, grav: 1, ...p, mar: x(.34, .68), calor: x(-.16, .16), chuva: x(-.12, .14), relevo: x(.75, 1.25), arvore: Math.floor(r() * 3), nuvem: x(.17, .3), eixo: x(.1, .45), bicho: { pernas: [2, 4, 4, 6][Math.floor(r() * 4)], cor: ['#f2eadb', '#c8763c', '#5b6f8f', '#e0b23f', '#8a4f7d', '#4f8f6a'][Math.floor(r() * 6)], cor2: ['#3b3230', '#fff6e2', '#d8573f', '#2f5566'][Math.floor(r() * 4)], alt: x(.35, .95), comp: x(.6, 1.15), pesc: x(0, .8), chifre: Math.floor(r() * 3) } };
}
