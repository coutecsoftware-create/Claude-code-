// Corrida de jipe: uma pista com portas e rampas perto de cada pouso real.
import * as T from 'three';
import * as P from './pecas.js';
import { acaso, R } from './esfera.js';
import { matFacho } from './visual.js';
const V3 = T.Vector3, N = 8, { L, W, H } = P.RAMPA;
export const rampas = [];
// Altura do chão contando as rampas (r é o raio do solo naquele ponto)
export function sobeRampa(p, r) { for (const q of rampas) { const x = p.x - q.p.x, y = p.y - q.p.y, z = p.z - q.p.z; if (x * x + y * y + z * z > 2500) continue; const a = x * q.f.x + y * q.f.y + z * q.f.z; if (a < 0 || a > L) continue; const b = x * q.l.x + y * q.l.y + z * q.l.z; if (b > W || b < -W) continue; const h = q.r + H * a / L; if (h > r) r = h; } return r; }
export const MEDALHA = ['', 'Bronze', 'Prata', 'Ouro'], seg = t => t.toFixed(1).replace('.', ',') + ' s';
export class Corrida {
  constructor(J) { this.J = J; this.s = null; this.portas = []; this.estado = ''; this.t = 0; this.prox = 1; const m = matFacho.clone(); m.uniforms = { ...matFacho.uniforms, forca: { value: .55 } }; this.cortina = new T.Mesh(new T.PlaneGeometry(8.2, 5).translate(0, 2.1, 0), m); this.cortina.layers.set(3); this.cortina.renderOrder = 5; this.cortina.visible = false; J.cena.add(this.cortina); }
  limpa() { for (const q of [...this.portas, ...rampas]) this.J.cena.remove(q.g); this.portas = []; rampas.length = 0; this.s = null; this.estado = ''; this.cortina.visible = false; }
  // Procura um lugar plano em volta do pouso e monta a volta
  prepara(s) {
    const J = this.J, k = J.SITIOS.indexOf(s) + 3, u = J.cima(s.p), e = J.leste(u, new V3()), n = J.norte(u, new V3()), em = (c, a, d) => J.noChao(c.clone().addScaledVector(e, Math.sin(a) * d).addScaledVector(n, Math.cos(a) * d)), incl = p => 1 - J.chao.normal(p, new V3(), 4).dot(J.cima(p)); this.limpa(); this.s = s;
    let C = null, b = 1e9; for (let i = 0; i < 12; i++) { const c = em(s.p, i / 12 * 6.283, 215); let q = 0; for (let j = 0; j < 8; j++) q += incl(em(c, j / 8 * 6.283, 120)); if (q < b) { b = q; C = c; } }
    const pt = []; for (let i = 0; i < N; i++) { let m = null, v = 9; for (let j = 0; j < 6; j++) { const p = em(C, i / N * 6.283 + (acaso(i, j, k, 1) - .5) * .3, 100 + acaso(i, j, k, 2) * 60), q = incl(p); if (q < v) { v = q; m = p; } } pt.push(m); }
    this.comp = 0; pt.forEach((p, i) => { const f = pt[(i + 1) % N].clone().sub(pt[(i + N - 1) % N]), c = J.cima(p); J.tan(f, c); const g = P.arco(i ? 0 : 1); J.poe(g, p, c, f); J.cena.add(g); this.portas.push({ p, f, l: new V3().crossVectors(c, f), u: c, g }); this.comp += p.distanceTo(pt[(i + 1) % N]); });
    for (const i of [1, 3, 6]) { const a = pt[i], z = pt[(i + 1) % N], p = J.noChao(a.clone().lerp(z, .28)), c = J.cima(p), f = J.tan(z.clone().sub(p), c), g = P.rampa(); J.poe(g, p, c, f); J.cena.add(g); rampas.push({ p, f, l: new V3().crossVectors(c, f), r: p.length() - .04, g }); }
    this.meta = [this.comp / 8.6, this.comp / 11.2, this.comp / 13.2];
  }
  get correndo() { return this.estado === 'conta' || this.estado === 'corre'; }
  larga() { const J = this.J, q = this.portas[0], j = J.eu.dentro._j; J.noChao(q.p.clone().addScaledVector(q.f, -9), j.p); j.f.copy(q.f); j.v = j.vv = j.giro = 0; j.h = undefined; j.ar = false; j.n.copy(J.chao.normal(j.p)); J.eu.f.copy(q.f); J.eu.hs = J.eu.hc = undefined; J.eu.inc = .14; this.estado = 'conta'; this.t = 0; this.prox = 1; this.n = 4; J.eu.modo = 'largada'; J.eu.luz = 1; this.poeCortina(); }
  para(txt) { this.estado = ''; this.J.eu.modo = null; this.cortina.visible = false; document.getElementById('conta3').textContent = ''; if (txt) this.J.fala(txt); }
  poeCortina() { const q = this.portas[this.prox % N]; this.J.poe(this.cortina, q.p, q.u, q.f); this.cortina.visible = true; }
  acao() { const J = this.J; if (!this.s) return null; if (this.correndo) return ['Desistir', () => this.para('perdeu')]; if (J.eu.dentro && J.eu.p.distanceTo(this.portas[0].p) < 16) return ['Correr', () => this.larga()]; return null; }
  alvo() { if (!this.s) return null; const q = this.portas[this.prox % N]; return this.correndo ? { p: q.p, nome: this.prox === N ? 'Chegada' : 'Porta ' + this.prox, h: 5.4, pri: true } : { p: this.portas[0].p, nome: 'Corrida', h: 5.4 }; }
  texto() { return this.estado === 'corre' ? `${seg(this.t)}, ouro em ${seg(this.meta[2])}` : this.estado === 'conta' ? `Ouro em ${seg(this.meta[2])}` : ''; }
  atualiza(dt) {
    const J = this.J, eu = J.eu; if (!this.correndo) return; if (!eu.dentro) { this.para('perdeu'); return; } this.t += dt;
    if (this.estado === 'conta') { const n = 3 - Math.floor(this.t / .8); if (n !== this.n) { this.n = n; J.som.conta(n < 1); document.getElementById('conta3').textContent = n > 0 ? n : 'Já!'; } if (n < 1) { this.estado = 'corre'; this.t = 0; eu.modo = null; setTimeout(() => document.getElementById('conta3').textContent = '', 700); } return; }
    const q = this.portas[this.prox % N], d = new V3().copy(eu.p).sub(q.p), z = d.dot(q.f), x = d.dot(q.l), antes = this.z; this.z = z; if ((antes < 0 && z >= 0 && Math.abs(x) < 6.5) || Math.hypot(x, z) < 3) { this.z = undefined; if (this.prox === N) return this.chega(); this.prox++; J.som.porta(); this.poeCortina(); }
    if (d.length() > 420 || this.t > 400) this.para('perdeu');
  }
  chega() { const J = this.J, S = J.S, t = this.t, m = t <= this.meta[2] ? 3 : t <= this.meta[1] ? 2 : t <= this.meta[0] ? 1 : 0, v = S.corridas[this.s.nome], novo = !v || t < v.t; if (novo) S.corridas[this.s.nome] = { t: +t.toFixed(1), m: Math.max(m, v?.m || 0) }; this.para(m === 3 ? 'ouro' : 'fim'); J.som.volta(); J.boneco.faz('feliz', 'aberta', 3); J.ficha('Corrida da ' + this.s.nome, m ? MEDALHA[m] : 'Sem medalha', `Seu tempo: ${seg(t)}. ${novo && v ? 'Novo recorde!' : v && !novo ? `Seu recorde é ${seg(v.t)}.` : ''}`, `Ouro ${seg(this.meta[2])}, prata ${seg(this.meta[1])}, bronze ${seg(this.meta[0])}`); if (m) J.venceu?.(this.s); J.salva(); }
}
