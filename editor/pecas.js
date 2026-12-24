// Peças da interface: botões, campos que se arrastam, menus, janelas e dicas.
import { ICONES } from './icones.js';
export const $ = i => document.getElementById(i);
// Cria elementos sem passar texto por HTML: nomes digitados nunca viram código.
export const h = (tag, p = {}, ...f) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(p)) { if (v === undefined) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...f.flat(3).filter(x => x !== null && x !== undefined && x !== false)); return e; };
const NS = 'http://www.w3.org/2000/svg';
export const ic = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const [t, a] of ICONES[n] || []) { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); s.append(e); } return s; };
export const MAC = /Mac|iPhone|iPad/.test(navigator.platform), toque = matchMedia('(pointer:coarse)'), estreito = matchMedia('(max-width:899px)');
export const tecla = t => t ? (MAC ? t.replace('Ctrl+', '⌘').replace('Shift+', '⇧').replace('Alt+', '⌥') : t) : '';
let tAviso; export const avisa = t => { const a = $('aviso'); a.textContent = t; a.classList.add('v'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('v'), 1800 + t.length * 35); };

export const bt = (t, f, p = {}, i) => h('button', { type: 'button', onclick: f, ...p }, i && ic(i), h('span', {}, t));
export const ibt = (i, dica, f, on, tk) => { const b = h('button', { type: 'button', className: 'i', 'aria-label': dica, 'data-dica': dica, 'data-tecla': tecla(tk), onclick: f }, ic(i)); if (on !== undefined) b.setAttribute('aria-pressed', !!on); return b; };
export const tog = (t, on, f, i) => { const b = bt(t, f, {}, i); b.setAttribute('aria-pressed', !!on); return b; };
export const seg = (...f) => h('div', { className: 'seg' }, f);
export const marca = (rot, val, cb) => h('label', { className: 'marca' }, h('input', { type: 'checkbox', checked: val, onchange: e => cb(e.target.checked) }), h('span', {}, rot));
export const linha = (rot, ...f) => h('div', { className: 'linha' }, h('span', {}, rot), h('div', {}, f));
export const escolha = (rot, val, ops, cb) => h('label', { className: 'linha' }, h('span', {}, rot), h('div', {}, h('select', { 'aria-label': rot, onchange: e => cb(e.target.value) }, ops.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)))));
const fechadas = new Set(); export const secao = (t, ...f) => h('details', { open: !fechadas.has(t), ontoggle: e => e.target.open ? fechadas.delete(t) : fechadas.add(t) }, h('summary', {}, ic('dir'), t), h('div', {}, f));

const conta = s => { s = s.replace(/,/g, '.').trim(); const m = /^(-?[\d.]+)\s*([-+*/])\s*(-?[\d.]+)$/.exec(s); if (!m) return parseFloat(s); const a = +m[1], b = +m[3]; return { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[m[2]]; };
// Campo numérico: arraste para o lado muda, toque ou clique digita. gesto = { antes, depois } para o desfazer.
export function campo(rot, val, { min = -Infinity, max = Infinity, passo = .01, un = '', solto = false }, cb, gesto = {}) {
  const inteiro = passo >= 1, casas = inteiro ? 0 : passo >= .1 ? 2 : 3, barra = Number.isFinite(max - min), fmt = v => (+v.toFixed(casas)).toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false }), cheio = h('i'), n = h('input', { type: 'text', inputMode: 'decimal', 'aria-label': rot, autocomplete: 'off' }), c = h('div', { className: 'campo' + (barra ? ' barra' : '') }, barra && cheio, h('span', {}, rot), n, un && h('small', {}, un));
  const mostra = () => { n.value = fmt(val); if (barra) cheio.style.width = Math.max(0, Math.min(1, (val - min) / (max - min))) * 100 + '%'; }, poe = (v, digitado) => { if (!Number.isFinite(v)) return mostra(); if (!digitado || !solto) v = Math.max(min, Math.min(max, v)); if (inteiro) v = Math.round(v); if (v !== val) { gesto.antes?.(); val = v; cb(v); } mostra(); }; mostra(); c.poe = v => { val = v; mostra(); };
  let g = null; c.addEventListener('pointerdown', e => { if (document.activeElement === n || e.button) return; e.preventDefault(); g = { x: e.clientX, v: val, id: e.pointerId, moveu: false }; });
  c.addEventListener('pointermove', e => { if (!g) return; const d = e.clientX - g.x; if (!g.moveu && Math.abs(d) < 4) return; if (!g.moveu) { g.moveu = true; g.x = e.clientX; c.setPointerCapture(g.id); c.classList.add('puxa'); return; } const k = (barra ? (max - min) / Math.max(150, c.clientWidth) : passo) * (e.shiftKey ? .1 : 1); poe(Math.round((g.v + d * k) / passo) * passo); });
  const fim = e => { if (!g) return; const m = g.moveu; g = null; c.classList.remove('puxa'); if (m) gesto.depois?.(); else if (e.type === 'pointerup') { n.focus(); n.select(); } }; c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim);
  n.addEventListener('change', () => { poe(conta(n.value), true); gesto.depois?.(); }); n.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); poe(val + d * passo * (e.shiftKey ? 10 : 1)); gesto.depois?.(); } else if (e.key === 'Enter') n.blur(); else if (e.key === 'Escape') { mostra(); n.blur(); } e.stopPropagation(); }); return c;
}
export const cor = (rot, val, cb, gesto = {}) => { const i = h('input', { type: 'color', value: val, 'aria-label': rot, oninput: () => { gesto.antes?.(); cb(i.value); }, onchange: () => gesto.depois?.() }); return h('label', { className: 'linha' }, h('span', {}, rot), h('div', {}, i)); };

// Menu suspenso. Itens: { nome, ic, tecla, roda, off, marca }, '-' para separar ou { titulo }.
let aberto = null; export const fechaMenu = () => { if (!aberto) return; aberto.m.remove(); aberto.dono?.setAttribute('aria-expanded', 'false'); aberto = null; }; export const menuAberto = () => aberto?.dono || null;
export function abreMenu(itens, { dono, x, y } = {}) {
  fechaMenu(); const m = h('div', { className: 'menu', role: 'menu' }, itens.filter(Boolean).map(i => i === '-' ? h('hr') : i.titulo ? h('b', {}, i.titulo) : h('button', { type: 'button', role: 'menuitem', disabled: !!i.off, onclick: () => { fechaMenu(); i.roda(); } }, h('i', {}, i.marca ? ic('certo') : i.ic ? ic(i.ic) : ''), h('span', {}, i.nome), h('kbd', {}, tecla(i.tecla)))));
  document.body.append(m); aberto = { m, dono }; dono?.setAttribute('aria-expanded', 'true'); if (dono) { const r = dono.getBoundingClientRect(); x = r.left; y = r.bottom + 2; if (y + Math.min(m.offsetHeight, 220) > innerHeight) y = r.top - m.offsetHeight - 2; }
  m.style.left = Math.max(6, Math.min(x, innerWidth - m.offsetWidth - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, innerHeight - m.offsetHeight - 6)) + 'px'; m.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  m.addEventListener('keydown', e => { const L = [...m.querySelectorAll('button:not(:disabled)')], k = L.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); L[(k + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length]?.focus(); } else if (e.key === 'Escape') { fechaMenu(); dono?.focus(); } else if (e.key === 'Tab') fechaMenu(); e.stopPropagation(); });
}
addEventListener('pointerdown', e => { if (aberto && !aberto.m.contains(e.target) && !aberto.dono?.contains(e.target)) fechaMenu(); }, true); addEventListener('resize', fechaMenu);

export const dlg = $('dialogo'), fecha = () => dlg.close();
export function dialogo(t, ...f) { dlg.className = ''; dlg.replaceChildren(h('header', {}, h('h2', {}, t), ibt('x', 'Fechar', fecha)), h('div', { className: 'corpo' }, f)); if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('pointerdown', e => { if (e.target === dlg) fecha(); });

// Dicas: aparecem depois de um instante com o mouse parado, com o nome e o atalho.
{ const d = h('div', { id: 'dica', role: 'tooltip' }); document.body.append(d); let t; const some = () => { clearTimeout(t); d.classList.remove('v'); }; addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const a = e.target.closest?.('[data-dica]'); some(); if (!a) return; t = setTimeout(() => { if (!a.isConnected || a.getAttribute('aria-expanded') === 'true') return; d.replaceChildren(a.dataset.dica, a.dataset.tecla ? h('kbd', {}, a.dataset.tecla) : ''); const r = a.getBoundingClientRect(), lado = a.closest('#ferramentas'); d.classList.add('v'); d.style.left = Math.max(6, Math.min(lado ? r.right + 8 : r.left, innerWidth - d.offsetWidth - 6)) + 'px'; d.style.top = lado ? r.top + 4 + 'px' : (r.bottom + 34 > innerHeight ? r.top - 32 : r.bottom + 6) + 'px'; }, 450); }); addEventListener('pointerdown', some, true); addEventListener('keydown', some, true); }
