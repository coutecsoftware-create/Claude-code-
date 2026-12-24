// Gera o esboço do "Luz Atrasada": node gerar.js
const { chromium } = require('playwright');
const C = { fundo: '#0c0b09', creme: '#e8dfc6', fraco: '#8d8570', alerta: '#ff5a1f' };
let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const T = (x, y, t, o = {}) => `<text x="${x}" y="${y}" fill="${o.cor || C.creme}" font-size="${o.tam || 13}" text-anchor="${o.alin || 'start'}" letter-spacing="${o.esp || 1}" font-family="ui-monospace, monospace">${t}</text>`;
const L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.cor || C.creme}" stroke-width="${o.larg || 1}" stroke-dasharray="${o.traco || ''}"/>`;
const O = (x, y, raio, o = {}) => `<circle cx="${x}" cy="${y}" r="${raio}" fill="${o.fill || 'none'}" stroke="${o.cor || C.creme}" stroke-width="${o.larg || 1}" stroke-dasharray="${o.traco || ''}"/>`;

// vista do telescópio: planeta gravado a traço dentro da ocular
function ocular(cena) {
  const cx = 180, cy = 265, R = 150;
  let s = `<clipPath id="c${cena}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><g clip-path="url(#c${cena})">`;
  for (let i = 0; i < 160; i++) s += O(30 + r() * 300, 115 + r() * 300, r() * 1.1, { fill: C.creme, cor: 'none' });
  const px = 165, py = 290, pr = 105;
  s += O(px, py, pr, { fill: C.fundo, larg: 1.5 });
  s += `<clipPath id="p${cena}"><circle cx="${px}" cy="${py}" r="${pr}"/></clipPath><g clip-path="url(#p${cena})">`;
  for (let k = -pr; k < pr; k += 7) // sombreado de gravura
    s += `<path d="M ${px + 20} ${py + k} Q ${px + 75} ${py + k + 16} ${px + pr + 10} ${py + k + 4}" fill="none" stroke="${C.fraco}" stroke-width="1"/>`;
  s += '</g>';
  const vx = 135, vy = 260; // a cidade
  if (cena === 1) {
    s += O(vx, vy, 24, { larg: 2 }) + O(vx, vy, 15, { cor: C.fraco });
    for (let a = 0; a < 6.28; a += 0.4) s += L(vx + Math.cos(a) * 26, vy + Math.sin(a) * 26, vx + Math.cos(a) * (34 + r() * 14), vy + Math.sin(a) * (34 + r() * 14), { cor: C.fraco });
  } else {
    for (let i = 0; i < 38; i++) { const x = vx - 28 + r() * 56, y = vy - 20 + r() * 40; s += `<rect x="${x}" y="${y}" width="3" height="3" fill="${C.creme}"/>`; }
  }
  if (cena === 2) {
    s += O(vx, vy, 12, { fill: C.alerta, cor: 'none' }) + O(vx, vy, 26, { cor: C.alerta, larg: 2 }) + O(vx, vy, 44, { cor: C.alerta, traco: '3 5' });
  }
  if (cena >= 3) {
    s += `<path d="M ${vx} ${vy} Q 180 200 240 184" fill="none" stroke="${C.alerta}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    s += `<path d="M 248 181 l -13 -1 l 5 10 z" fill="${C.alerta}"/>`;
  }
  s += O(262, 178, 17, { fill: C.fundo, larg: 1.5 }) + O(257, 174, 4, { cor: C.fraco });
  s += '</g>' + O(cx, cy, R, { larg: 2 }) + O(cx, cy, R + 8, { cor: C.fraco, traco: '1 7', larg: 5 });
  return s + L(cx - R - 14, cy, cx - R + 16, cy) + L(cx + R - 16, cy, cx + R + 14, cy);
}

// régua: a distância da nave é o controle do tempo
function regua(dist) {
  const x = d => 34 + d / 60 * 292;
  let s = T(34, 486, 'SUA DISTÂNCIA = O TEMPO QUE VOCÊ VÊ', { tam: 11, cor: C.fraco });
  for (let d = 0; d <= 60; d += 2) s += L(x(d), 520, x(d), d % 10 ? 528 : 536, { cor: C.fraco });
  for (let d = 0; d <= 60; d += 20) s += T(x(d), 553, d, { tam: 11, alin: 'middle', cor: C.fraco });
  s += L(34, 520, 326, 520) + L(x(40), 500, x(40), 536, { cor: C.alerta, traco: '2 3' });
  s += `<path d="M ${x(dist)} 518 l -8 -15 h 16 z" fill="${C.creme}"/>`;
  return s + T(326, 572, 'minutos-luz', { tam: 10, alin: 'end', cor: C.fraco });
}

const cenas = [
  [0, 'AGORA', 'há 40 min algo aconteceu', ['Só restou uma cratera.', 'O que houve aqui?'], '1. Você chega'],
  [40, '40 MIN ATRÁS', 'você alcançou a luz do clarão', ['Um clarão sobre a cidade.', 'Volte um pouco mais...'], '2. Salta para trás'],
  [52, '52 MIN ATRÁS', '12 min antes do clarão', ['Uma nave saiu ANTES.', 'Alguém sabia.'], '3. A pista'],
];
function tela(i) {
  const [dist, titulo, sub, fala] = cenas[i];
  return T(22, 44, 'CHAPA Nº ' + (117 + i), { tam: 11, cor: C.fraco }) + T(22, 78, titulo, { tam: 26, esp: 2 })
    + T(22, 98, sub, { tam: 12, cor: i ? C.alerta : C.fraco }) + ocular(i + 1) + regua(dist)
    + T(22, 608, fala[0], { tam: 15 }) + T(22, 630, fala[1], { tam: 15, cor: C.fraco })
    + `<rect x="22" y="652" width="316" height="48" fill="none" stroke="${C.creme}"/>` + T(180, 682, i === 2 ? 'SEGUIR A NAVE' : 'SALTAR', { alin: 'middle', tam: 15, esp: 4 });
}
function mapa() {
  const x = 180, y = 600;
  let s = T(22, 44, 'CADERNO DO PILOTO', { tam: 11, cor: C.fraco }) + T(22, 78, 'PARA ONDE?', { tam: 26, esp: 2 }) + T(22, 98, 'a lua tampa a rota: mude de ângulo', { tam: 12, cor: C.alerta });
  for (const [raio, n] of [[150, '20'], [300, '40'], [390, '52']]) s += O(x, y, raio, { cor: C.fraco, traco: '2 6' }) + T(x - 8, y - raio - 6, n, { tam: 11, cor: C.fraco });
  s += O(x, y, 30, { larg: 2 }) + T(x, y + 50, 'CIDADE', { alin: 'middle', tam: 11 });
  s += O(x + 45, y - 170, 18, { fill: C.fundo, larg: 2 }) + T(x + 70, y - 166, 'LUA', { tam: 11 });
  s += L(x, y - 30, x + 98, y - 375, { cor: C.alerta, traco: '5 5', larg: 1.5 });
  s += `<path d="M ${x - 75} ${y - 382} l -9 17 h 18 z" fill="${C.creme}"/>` + T(x - 75, y - 346, 'VOCÊ', { alin: 'middle', tam: 11 });
  s += `<path d="M ${x - 60} ${y - 380} Q ${x - 10} ${y - 425} ${x + 45} ${y - 395}" fill="none" stroke="${C.creme}" stroke-dasharray="3 4"/>`;
  return s + T(22, 682, 'Arraste para circular o planeta.', { tam: 13 });
}

(async () => {
  const telas = [tela(0), tela(1), tela(2), mapa()];
  const nomes = [...cenas.map(c => c[4]), '4. Você decide'];
  const svg = telas.map((t, i) => `<figure><figcaption>${nomes[i]}</figcaption><svg width="315" height="630" viewBox="0 0 360 720"><rect width="360" height="720" fill="${C.fundo}"/>${t}</svg></figure>`).join('');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1340, height: 690 }, deviceScaleFactor: 2 });
  await p.setContent(`<body style="margin:0;background:#2a2823;color:${C.creme};font:700 18px ui-monospace,monospace;display:flex;gap:16px;padding:16px">${svg}<style>figure{margin:0;text-align:center}figcaption{padding-bottom:10px}svg{border-radius:18px}</style></body>`);
  await p.screenshot({ path: __dirname + '/esboco.png' });
  await b.close();
})();
