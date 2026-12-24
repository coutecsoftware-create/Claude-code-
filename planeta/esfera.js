// A Lua em tamanho real: 1 unidade = 1 metro. A esfera é um cubo inflado, dividido em quadrados cada vez menores.
export const R = 1737400, NIV = 17, Q = 32, MALHA = Q * 2 ** NIV; // nível 17: vértices a cada 65 cm
export const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] }];
const PI4 = Math.PI / 4;
// a, b vão de 0 a 1 dentro da face
export function direcaoDe(f, a, b, o = [0, 0, 0]) { const F = FACES[f], x = Math.tan((a * 2 - 1) * PI4), y = Math.tan((b * 2 - 1) * PI4), l = 1 / Math.sqrt(1 + x * x + y * y); o[0] = (F.n[0] + F.u[0] * x + F.v[0] * y) * l; o[1] = (F.n[1] + F.u[1] * x + F.v[1] * y) * l; o[2] = (F.n[2] + F.u[2] * x + F.v[2] * y) * l; return o; }
export function faceDe(x, y, z, o = { f: 0, a: 0, b: 0 }) { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), f = X >= Y && X >= Z ? (x > 0 ? 0 : 1) : Y >= Z ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5, F = FACES[f], n = Math.max(X, Y, Z); o.f = f; o.a = Math.atan((x * F.u[0] + y * F.u[1] + z * F.u[2]) / n) / PI4 / 2 + .5; o.b = Math.atan((x * F.v[0] + y * F.v[1] + z * F.v[2]) / n) / PI4 / 2 + .5; return o; }
export const LADO = R * Math.PI / 2, lado = L => LADO / 2 ** L, chave = (f, L, i, j) => ((f * 32 + L) * 131072 + i) * 131072 + j; // cabe em 53 bits
export const ponto = (f, i, j) => (f * (MALHA + 1) + i) * (MALHA + 1) + j; // um vértice da malha mais fina
export const mistura = (a, b, c, d) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647 - 94) ^ Math.imul(d, 1274126177); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return (h ^ h >>> 16) >>> 0; };
export const acaso = (a, b, c, d) => mistura(a, b, c, d) / 4294967296;
export const liso = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export async function abreDados(t, larg) { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)), a = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); for (let i = 1; i < a.length; i++) if (i % larg) a[i] += a[i - 1]; return a; }
