// Formato do projeto e a cena de exemplo.
import * as M from './malha.js';
export const material = (cor = '#d9d5cb', p = {}) => ({ cor, rug: .5, met: 0, emi: 0, op: 1, ...p });
const base = nome => ({ id: crypto.randomUUID(), nome, pai: null, p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], vis: true, keys: [], linear: false });
export const novoObj = (nome, malha, x = {}) => ({ ...base(nome), tipo: 'malha', malha, mods: [], suave: 0, mats: [material()], ...x });
export const novaLuz = (nome, tipo) => ({ ...base(nome), tipo: 'luz', p: [1.5, 3, 1.5], luz: { tipo, cor: '#ffe2b0', int: 40 } });
export const mundo = () => ({ fundo: '#cdd5ce', amb: .55, sol: 2.2, ang: 35, alt: 50, exp: 1, chao: true, grade: true });
export const novoDoc = () => ({ id: crypto.randomUUID(), nome: 'Sem nome', objs: [novoObj('Cubo', M.formas.cubo(), { p: [0, 1, 0] })], mundo: mundo(), fim: 120, fps: 30 });

export function exemplo() {
  const d = novoDoc(); d.nome = 'Foguete'; d.objs = [];
  const poe = (nome, malha, x) => { const o = novoObj(nome, malha, x); d.objs.push(o); return o; }, pinta = (m, f) => ({ v: m.v, f: m.f.map(x => ({ v: x.v, m: f(M.centro(m, x)) })) });
  const casco = M.formas.torno({ n: 20, perfil: [[.34, 0], [.5, .12], [.68, .7], [.72, 1.25], [.68, 1.8], [.655, 1.92], [.5, 2.45], [.27, 2.85], [0, 3.05]] });
  const corpo = poe('Foguete', pinta(casco, c => c[1] > 1.95 ? 1 : c[1] > 1.82 ? 2 : c[1] < .1 ? 2 : 0), { p: [0, .95, 0], suave: 50, mods: [{ t: 'suavizar', n: 1 }], mats: [material('#f4efe4', { rug: .32 }), material('#d8392b', { rug: .3 }), material('#26312f', { rug: .4, met: .6 })] });
  corpo.keys = [{ q: 0, p: [0, .95, 0], r: [0, 0, 0], s: [1, 1, 1] }, { q: 60, p: [0, 1.4, 0], r: [3, 25, 0], s: [1, 1, 1] }, { q: 120, p: [0, .95, 0], r: [0, 0, 0], s: [1, 1, 1] }];
  const lados = [[.58, .75], [.62, .2], [1.12, -.42], [1.2, -.35], [1.08, .28]], n = lados.length, aleta = { v: [-.055, .055].flatMap(z => lados.map(([x, y]) => [x, y, z])), f: [{ v: [0, 1, 2, 3, 4].map(i => i).reverse(), m: 0 }, { v: [5, 6, 7, 8, 9], m: 0 }, ...lados.map((_, i) => ({ v: [i, (i + 1) % n, (i + 1) % n + n, i + n], m: 0 }))] };
  poe('Aletas', M.normaisParaFora(aleta), { pai: corpo.id, r: [0, 60, 0], mods: [{ t: 'chanfro', l: .03, g: 30 }, { t: 'repetir', n: 3, x: 0, y: 0, z: 0, giro: 120 }], mats: [material('#d8392b', { rug: .3 })] });
  poe('Aro da janela', M.formas.rosca({ r: .27, r2: .055, n: 28, k: 10 }), { pai: corpo.id, p: [0, 1.35, .69], r: [92, 0, 0], suave: 60, mats: [material('#26312f', { rug: .3, met: .7 })] });
  poe('Vidro', M.formas.esfera({ r: .25, n: 20 }), { pai: corpo.id, p: [0, 1.35, .66], s: [1, 1, .35], suave: 60, mats: [material('#57b7d6', { rug: .08, emi: .25 })] });
  poe('Bocal', M.formas.torno({ n: 20, perfil: [[.36, -.26], [.24, .02]] }), { pai: corpo.id, suave: 40, mats: [material('#26312f', { rug: .35, met: .8 })] });
  const fogo = poe('Fogo', M.formas.torno({ n: 14, perfil: [[0, -1], [.16, -.6], [.27, -.28], [.2, -.1], [0, 0]] }), { pai: corpo.id, p: [0, -.12, 0], suave: 60, mats: [material('#ff7a0a', { emi: .7 })] });
  fogo.keys = Array.from({ length: 13 }, (_, i) => ({ q: i * 10, p: [0, -.12, 0], r: [0, 0, 0], s: i % 2 ? [1.12, .82, 1.12] : [.92, 1.08, .92] }));
  const pedra = (nome, p, s, v, cor) => poe(nome, M.formas.icosfera({ r: 1, n: 2 }), { p, s: [s, s * .75, s], mods: [{ t: 'enrugar', a: .45, tam: .9, s: v }], mats: [material(cor, { rug: .95 })] });
  pedra('Pedra', [-1.75, .28, .5], .52, 3, '#8d8a80'); pedra('Pedra 2', [1.7, .18, .95], .32, 8, '#a19c8f'); pedra('Pedra 3', [1.45, .33, -1.2], .6, 14, '#7d7b73');
  d.cam = { p: [3.5, 3.05, 7.1], t: [0, 2, 0] }; return d;
}
