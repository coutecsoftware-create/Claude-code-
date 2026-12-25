// Quais pedaços do chão aparecem agora: finos perto do jogador, grossos longe.
import * as T from 'three';
import { R, NIV, Q, MALHA, FACES, direcaoDe, faceDe, lado, chave, ponto } from './esfera.js';
import { alturas } from './terreno.js';
import { matChao, preparaPedaco } from './visual.js';
const V = Q + 1, I = []; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const a = y * V + x; I.push(a, a + 1, a + V + 1, a, a + V + 1, a + V); }
{ const s = V * V, tira = (b, f, inv) => { for (let k = 0; k < Q; k++) { const a = f(k), c = f(k + 1), d = b + k, e = b + k + 1; inv ? I.push(a, d, e, a, e, c) : I.push(a, e, d, a, c, e); } }; tira(s, k => k, true); tira(s + V, k => k * V + Q, true); tira(s + 2 * V, k => Q * V + k, false); tira(s + 3 * V, k => k * V, false); }
const indice = new T.BufferAttribute(new Uint16Array(I), 1), v3 = new T.Vector3();
export class Chao {
  constructor(cena, obra) { this.cena = cena; this.obra = obra; this.nos = new Map(); this.voando = 0; this.K = 1.7; this.rodada = 0; this.versao = 0; this.memo = new Map(); this.mostra = []; this.falta = 0; this.raiz = Array.from({ length: 6 }, (_, f) => this.no(f, 0, 0, 0)); }
  no(f, L, i, j) { const k = chave(f, L, i, j); let n = this.nos.get(k); if (!n) { const d = direcaoDe(f, (i + .5) / 2 ** L, (j + .5) / 2 ** L); n = { k, f, L, i, j, w: lado(L), d, c: new T.Vector3(...d).multiplyScalar(R), m: null, pede: false, v: -1, t: 0, filhos: null }; this.nos.set(k, n); } return n; }
  recebe(m) { this.voando--; const n = this.nos.get(m.k); if (!n) return; n.pede = false; const g = new T.BufferGeometry(); g.setIndex(indice); g.setAttribute('position', new T.BufferAttribute(m.pos, 3)); g.setAttribute('nor', new T.BufferAttribute(m.nor, 4, true)); g.setAttribute('nop', new T.BufferAttribute(m.nop, 4, true)); g.setAttribute('ext', new T.BufferAttribute(m.ext, 2)); g.boundingSphere = new T.Sphere(new T.Vector3(), m.raio);
    if (n.m) { n.m.geometry.dispose(); if (n.m.parent) this.cena.remove(n.m); } const a = new T.Mesh(g, matChao); a.position.set(...m.C); a.matrixAutoUpdate = false; a.updateMatrix(); a.updateMatrixWorld(true); a.matrixWorldAutoUpdate = a.frustumCulled = false; n.c.copy(a.position); n.raio = m.raio; n.v = m.v; n.m = a;
    a.onBeforeRender = () => preparaPedaco(m.C, n.w, this.K); }
  pede(n, d) { if (!n.pede) this.fila.push([n.m && n.sujo > n.v ? -1 : d / n.w + n.L * .001, n]); }
  // cam: posição da câmera em metros a partir do centro da Lua
  atualiza(cam, chaoCam) {
    this.rodada++; this.fila = []; this.mostra = []; const r = cam.length(), rm = R + Math.min(chaoCam, 0) - 600, hor = Math.sqrt(Math.max(0, r * r - rm * rm)) + Math.sqrt((R + 9000) ** 2 - rm * rm);
    const visita = n => { n.t = this.rodada; const d = Math.max(0, cam.distanceTo(n.c) - n.w * .72); if (d > hor) return true; if (!n.m) { this.pede(n, d); return false; } if (n.v < Math.max(this.versao, n.sujo || 0)) this.pede(n, d);
      if (n.L < (this.max || NIV) && d < this.K * n.w) { n.filhos ||= [0, 1, 2, 3].map(q => this.no(n.f, n.L + 1, n.i * 2 + (q & 1), n.j * 2 + (q >> 1))); let ok = true; for (const x of n.filhos) { x.t = this.rodada; if (!x.m && Math.max(0, cam.distanceTo(x.c) - x.w * .72) < hor) { ok = false; this.pede(x, d); } } if (ok) { for (const x of n.filhos) visita(x); return true; } }
      this.mostra.push(n); return true; };
    for (const n of this.raiz) visita(n); const C = this.cena.children; C.length = 0; for (const n of this.mostra) { n.m.parent = this.cena; C.push(n.m); } /* só o que aparece fica na cena */ this.falta = this.fila.length; this.fila.sort((a, b) => a[0] - b[0]);
    while (this.voando < 4 && this.fila.length) { const n = this.fila.shift()[1]; n.pede = true; this.voando++; this.obra.postMessage({ t: 'malha', f: n.f, L: n.L, i: n.i, j: n.j, v: Math.max(this.versao, n.sujo || 0) }); }
    if (this.rodada % 120 === 0) for (const n of this.nos.values()) if (n.L > 1 && n.t < this.rodada - 500 && !n.pede) { if (n.m) n.m.geometry.dispose(); this.nos.delete(n.k); const p = this.nos.get(chave(n.f, n.L - 1, n.i >> 1, n.j >> 1)); if (p) p.filhos = null; }
  }
  // Separa os pedaços que a câmera vê em dois grupos, de perto e de longe. O resto nem é percorrido
  corta(cam, meio, folga) { const p = cam.position, e = cam.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], t = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect) * folga, c = 1 / Math.hypot(1, t), s = t * c, perto = [], longe = []; for (const n of this.mostra) { const x = n.c.x - p.x, y = n.c.y - p.y, z = n.c.z - p.z, a = x * fx + y * fy + z * fz, q = x * x + y * y + z * z, r = n.raio; if (Math.sqrt(Math.max(0, q - a * a)) * c - a * s > r) continue; /* a divisão é pela profundidade, como na placa: pela distância sobravam buracos nos cantos da tela */ if (a - r < meio) perto.push(n.m); if (a + r > meio * .9) longe.push(n.m); } return [perto, longe]; }
  /* chegou relevo mais fino: os pedaços pequenos saem e são refeitos */
  limpaFinos() { for (const n of [...this.nos.values()]) if (n.L > 4) { if (n.m) n.m.geometry.dispose(); this.nos.delete(n.k); } for (const n of this.nos.values()) if (n.L === 4) { n.filhos = null; n.sujo = this.conta + .5; } this.memo.clear(); }
  refazTudo() { this.versao = ++this.conta; } conta = 0;
  vertice(f, i, j) { const k = ponto(f, i, j); let h = this.memo.get(k); if (h === undefined) { h = alturas(direcaoDe(f, i / MALHA, j / MALHA), 1, lado(NIV) / Q)[0]; if (this.memo.size > 60000) this.memo.clear(); this.memo.set(k, h); } return h; }
  // Altura exata da malha mais fina, a mesma que aparece na tela
  altura(x, y, z) { const p = faceDe(x, y, z), a = p.a * MALHA, b = p.b * MALHA, i = Math.min(MALHA - 1, Math.floor(a)), j = Math.min(MALHA - 1, Math.floor(b)), u = a - i, v = b - j, h = this.vertice(p.f, i, j), d = this.vertice(p.f, i + 1, j + 1); if (u > v) { const e = this.vertice(p.f, i + 1, j); return h + (e - h) * u + (d - e) * v; } const e = this.vertice(p.f, i, j + 1); return h + (e - h) * v + (d - e) * u; }
  // Quanto do Sol chega neste ponto do chão, de 0 a 1, lido do pedaço mais fino já pronto
  sol(x, y, z) { const p = faceDe(x, y, z); let n = this.raiz[p.f], m = null; while (n) { if (n.m) m = n; if (!n.filhos) break; const k = 2 ** (n.L + 1); n = n.filhos[(Math.floor(p.a * k) & 1) + 2 * (Math.floor(p.b * k) & 1)]; } if (!m) return 1; const k = 2 ** m.L, V = Q + 1, a = Math.min(Q - .001, Math.max(0, (p.a * k - m.i) * Q)), b = Math.min(Q - .001, Math.max(0, (p.b * k - m.j) * Q)), i = a | 0, j = b | 0, u = a - i, v = b - j, N = m.m.geometry.attributes.nor.array, s = (x, y) => N[(y * V + x) * 4 + 3] / 32640; return (s(i, j) * (1 - u) + s(i + 1, j) * u) * (1 - v) + (s(i, j + 1) * (1 - u) + s(i + 1, j + 1) * u) * v; }
  normal(p, o = new T.Vector3(), e = .7) { const u = v3.copy(p).normalize(), a = new T.Vector3(u.y, u.z, u.x).cross(u).normalize(), b = new T.Vector3().crossVectors(u, a), h = (s, t) => { const x = p.x + a.x * s + b.x * t, y = p.y + a.y * s + b.y * t, z = p.z + a.z * s + b.z * t; return this.altura(x, y, z); }, dx = (h(e, 0) - h(-e, 0)) / 2 / e, dy = (h(0, e) - h(0, -e)) / 2 / e; return o.copy(u).addScaledVector(a, -dx).addScaledVector(b, -dy).normalize(); }
}
