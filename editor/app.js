import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from './malha.js';
import { exemplo, novoDoc, novoObj, novaLuz, material } from './projeto.js';
import * as A from './arquivos.js';

const $ = i => document.getElementById(i), AM = 0xffd23f, ESC = 0x10221f;
// Cria elementos sem passar texto por HTML: nomes digitados nunca viram código.
const h = (tag, p = {}, ...f) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(p)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); e.append(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const IC = { mover: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', girar: 'M20 12a8 8 0 1 1-3-6.2M20 3v5h-5', escala: 'M4 20h7v-7H4zM14 4h6v6M20 4l-8 8', ima: 'M6 4v8a6 6 0 0 0 12 0V4M6 8h4M14 8h4M10 4v8a2 2 0 0 0 4 0V4M6 4h4M14 4h4', olho: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4', cega: 'M3 3l18 18M6 7.500C3.500 9.300 2 12 2 12s4 6 10 6c1.500 0 2.900-.4 4-1M10 6.200A10 10 0 0 1 12 6c6 0 10 6 10 6s-.8 1.300-2.300 2.700', x: 'M6 6l12 12M18 6 6 18', sobe: 'M6 14l6-6 6 6', vista: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', raio: 'M5 5h10v10H5zM9 9h10v10H9z' };
const ic = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IC[n]); s.append(p); return s; };
let tAviso; const avisa = t => { $('aviso').textContent = t; $('aviso').classList.add('v'); clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').classList.remove('v'), 2600); };

/* ---------- Estado ---------- */
let doc = null, ativo = null, modo = 'objeto', tipo = 'f', sel = new Set(), varios = false, ferr = 'translate', ima = false, raioX = false, normalLocal = false, vizinhanca = 0, aba = 'cena', matSel = 0, quadro = 0, tocando = false, ajuste = null, limpo = false;
let pinc = { tipo: 'inflar', raio: .5, forca: .5, sim: true };
const passado = [], futuro = [];
const obj = (id = ativo) => doc.objs.find(o => o.id === id) || null, malhaAtiva = () => { const o = obj(); return o?.tipo === 'malha' ? o : null; };
// Malhas nunca são alteradas no lugar, então a cópia de segurança só duplica o que envolve as malhas.
const clona = d => ({ ...structuredClone({ ...d, objs: d.objs.map(o => ({ ...o, malha: undefined })) }), objs: d.objs.map(o => ({ ...structuredClone({ ...o, malha: undefined }), malha: o.malha })) });
const foto = () => ({ doc: clona(doc), ativo, modo, tipo, sel: new Set(sel) });
function guarda() { passado.push(foto()); if (passado.length > 80) passado.shift(); futuro.length = 0; ajuste = null; }
function volta(de, para) { if (!de.length) return; para.push(foto()); const e = de.pop(), nome = doc.nome; doc = e.doc; doc.nome = nome; ativo = e.ativo; tipo = e.tipo; sel = e.sel; modo = e.modo === 'animar' || modo === 'animar' ? modo : e.modo; ajuste = null; tudo(); }
let salvaT; function mudou() { clearTimeout(salvaT); salvaT = setTimeout(salvar, 700); }
async function salvar() { if (!doc) return; doc.cam = { p: cam.position.toArray(), t: orb.target.toArray() }; try { await A.guardaProjeto(doc); } catch { if (!salvar.avisou) { salvar.avisou = true; avisa('Este navegador não deixa guardar o projeto. Use Menu → Salvar arquivo.'); } } }

/* ---------- Cena ---------- */
const tela = $('tela'); let ren;
try { ren = new T.WebGLRenderer({ canvas: tela, antialias: true }); } catch { $('carregando').textContent = 'Este aparelho não conseguiu abrir gráficos 3D (WebGL). Tente outro navegador.'; throw new Error('sem WebGL'); }
ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .05, 500), raiz = new T.Group(), extra = new T.Group(); cena.add(raiz, extra); raiz.matrixAutoUpdate = true;
{ const g = new T.PMREMGenerator(ren); cena.environment = g.fromScene(new RoomEnvironment(), .04).texture; g.dispose(); }
const sol = new T.DirectionalLight(0xffffff, 2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .1, far: 60 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; cena.add(sol, sol.target);
const chao = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ opacity: .28 })); chao.rotation.x = -Math.PI / 2; chao.position.y = -.002; chao.receiveShadow = true; cena.add(chao);
const grade = new T.Group(); { const a = new T.GridHelper(40, 40, 0x2c5a53, 0x2c5a53), b = new T.GridHelper(40, 8, 0x2c5a53, 0x2c5a53); a.material.opacity = .16; b.material.opacity = .34; a.material.transparent = b.material.transparent = true; a.material.depthWrite = b.material.depthWrite = false; grade.add(a, b); for (const [d, c] of [[[20, 0, 0], 0xc8372d], [[0, 0, 20], 0x2867c7]]) { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...d).negate(), new T.Vector3(...d)]), new T.LineBasicMaterial({ color: c })); l.position.y = .002; grade.add(l); } } cena.add(grade);
const tc = new TransformControls(cam, tela), alca = tc.getHelper(), alvo = new T.Object3D(); cena.add(alca, alvo); tc.setSize(matchMedia('(pointer:coarse)').matches ? 1.05 : .8);
const orb = new OrbitControls(cam, tela); orb.enableDamping = true; orb.dampingFactor = .14; orb.maxDistance = 120; orb.minDistance = .3;
let sujo = true; const pinta = () => { sujo = true; }; orb.addEventListener('change', () => { pinta(); mudou(); }); tc.addEventListener('change', pinta);

const contorno = new T.ShaderMaterial({ side: T.BackSide, uniforms: { cor: { value: new T.Color(AM) }, w: { value: .0035 } }, vertexShader: 'uniform float w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(normalMatrix*normal)*(-p.z)*w;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 cor;void main(){gl_FragColor=vec4(cor,1.);\n#include <colorspace_fragment>\n}' });
const nos = new Map(); // id → { g: grupo, mesh, casca, chave da última geometria }
const RAD = Math.PI / 180;
function geometria(d) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(d.nor, 3)); for (const [i, x] of d.grupos.entries()) g.addGroup(x.ini, x.n, i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
function avalia(o) { try { return M.avaliar(o.malha, o.mods); } catch (e) { console.error(e); avisa('Um modificador não funcionou nesta malha'); return o.malha; } }
function sincMats(n, o) {
  n.mats ??= []; o.mats.forEach((c, i) => { const m = n.mats[i] ??= new T.MeshStandardMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.color.set(c.cor); m.roughness = c.rug; m.metalness = c.met; m.emissive.set(c.cor); m.emissiveIntensity = c.emi; const tr = c.op < 1; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = c.op; m.depthWrite = !tr; });
  n.mesh.material = n.d.grupos.length ? n.d.grupos.map(g => n.mats[Math.min(g.m, o.mats.length - 1)]) : n.mats[0];
}
function sincObj(o) {
  let n = nos.get(o.id); if (!n) { n = { g: new T.Group() }; n.g.userData.id = o.id; nos.set(o.id, n); raiz.add(n.g); }
  if (o.tipo === 'malha') {
    const cru = modo === 'esculpir' && o.id === ativo, ch = JSON.stringify([cru ? 0 : o.mods, cru ? 60 : o.suave]);
    if (n.malha !== o.malha || n.ch !== ch) {
      n.malha = o.malha; n.ch = ch; const m = cru ? o.malha : avalia(o); n.aval = m; n.d = M.paraTela(m, cru ? 60 : o.suave);
      if (!n.mesh) { n.mesh = new T.Mesh(); n.mesh.castShadow = n.mesh.receiveShadow = true; n.casca = new T.Mesh(undefined, contorno); n.g.add(n.mesh, n.casca); n.mesh.userData.id = o.id; }
      n.mesh.geometry?.dispose(); n.mesh.geometry = geometria(n.d); n.cascaDe = null;
    }
    sincMats(n, o);
    const ver = modo === 'objeto' && o.id === ativo && !limpo && o.vis; n.casca.visible = ver;
    if (ver && n.cascaDe !== n.aval) { n.cascaDe = n.aval; const g = new T.BufferGeometry(), N = M.normaisDeVertice(n.aval), ix = []; for (const x of n.aval.f) for (const t of M.triangular(n.aval, x)) ix.push(x.v[t[0]], x.v[t[1]], x.v[t[2]]); g.setAttribute('position', new T.Float32BufferAttribute(n.aval.v.flat(), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N.flat(), 3)); g.setIndex(ix); n.casca.geometry.dispose(); n.casca.geometry = g; }
  } else {
    const c = o.luz; if (n.tl !== c.tipo) { n.tl = c.tipo; n.luz?.removeFromParent(); n.luz = c.tipo === 'foco' ? new T.SpotLight(0xffffff, 1, 0, .6, .5) : new T.PointLight(); n.luz.castShadow = c.tipo === 'foco'; if (n.luz.target) { n.luz.target.position.set(0, -1, 0); n.g.add(n.luz.target); } n.g.add(n.luz); if (!n.bola) { n.bola = new T.Mesh(new T.OctahedronGeometry(.13), new T.MeshBasicMaterial()); n.bola.userData.id = o.id; n.g.add(n.bola); } }
    n.luz.color.set(c.cor); n.luz.intensity = c.int; n.bola.material.color.set(o.id === ativo ? AM : c.cor); n.bola.visible = !limpo;
  }
  poe(o);
}
function poe(o) { const n = nos.get(o.id); n.g.position.fromArray(o.p); n.g.rotation.set(...o.r.map(a => a * RAD)); n.g.scale.fromArray(o.s); n.g.visible = o.vis; }
function le(o) { const g = nos.get(o.id).g; o.p = g.position.toArray(); o.r = [g.rotation.x, g.rotation.y, g.rotation.z].map(a => +(a / RAD).toFixed(4)); o.s = g.scale.toArray(); }
function sinc() {
  for (const [id, n] of nos) if (!obj(id)) { n.g.removeFromParent(); n.mesh?.geometry.dispose(); n.casca?.geometry.dispose(); n.mats?.forEach(m => m.dispose()); nos.delete(id); }
  doc.objs.forEach(sincObj); for (const o of doc.objs) { const p = nos.get(o.pai)?.g || raiz, g = nos.get(o.id).g; if (g.parent !== p) p.add(g); }
  const w = doc.mundo; cena.background = new T.Color(w.fundo); cena.environmentIntensity = w.amb; sol.intensity = w.sol; const a = w.ang * RAD, e = w.alt * RAD; sol.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(25); ren.toneMappingExposure = w.exp; chao.visible = w.chao; grade.visible = w.grade && !limpo;
  raiz.updateMatrixWorld(true); sobreposicao(); pinta(); mudou();
}

/* ---------- Desenho da edição ---------- */
const lin = (c, w) => { const l = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: c, linewidth: w })); l.frustumCulled = false; l.matrixAutoUpdate = false; return l; };
const Ltodas = lin(ESC, 1.6), Lsel = lin(AM, 4.5), pt = (c, s) => { const p = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: c, size: s, sizeAttenuation: false })); p.frustumCulled = false; p.matrixAutoUpdate = false; return p; }, Ptodos = pt(ESC, 7), Psel = pt(AM, 12);
const Fsel = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: AM, transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); Fsel.matrixAutoUpdate = false; Fsel.frustumCulled = false;
const gaiola = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ side: T.DoubleSide })); gaiola.matrixAutoUpdate = false; // invisível: só recebe o toque
Lsel.renderOrder = 3; Ptodos.renderOrder = 4; Psel.renderOrder = 5; Fsel.renderOrder = 2; extra.add(Ltodas, Lsel, Ptodos, Psel, Fsel);
const anel = new T.Mesh(new T.RingGeometry(.97, 1, 48), new T.MeshBasicMaterial({ color: ESC, depthTest: false, side: T.DoubleSide })); anel.visible = false; anel.renderOrder = 9; cena.add(anel);
const posPts = (p, L) => { p.geometry.dispose(); p.geometry = new T.BufferGeometry(); p.geometry.setAttribute('position', new T.Float32BufferAttribute(L.flat(), 3)); };
const posLin = (l, L) => { l.visible = L.length > 0; if (L.length) { l.geometry.dispose(); l.geometry = new LineSegmentsGeometry().setPositions(L); } };
function sobreposicao() {
  const o = malhaAtiva(), ed = modo === 'editar' && o && !limpo; extra.visible = !!ed; $('info').textContent = '';
  if (o && !limpo) { const n = nos.get(o.id), a = n?.aval; $('info').textContent = modo === 'editar' ? `${M.vertices(o.malha, tipo, sel).size} de ${o.malha.v.length} pontos · ${o.malha.f.length} faces` : a ? `${o.nome} · ${a.f.length.toLocaleString('pt-BR')} faces` : ''; }
  $('info').hidden = !$('info').textContent;
  if (ed) {
    const m = o.malha, mat = nos.get(o.id).g.matrixWorld, v = m.v, todas = [], es = []; for (const k of M.arestas(m).keys()) { const [a, b] = M.pontas(k); (tipo === 'e' && sel.has(k) ? es : todas).push(...v[a], ...v[b]); }
    posLin(Ltodas, todas); posLin(Lsel, es); Ptodos.visible = Psel.visible = tipo === 'v'; if (tipo === 'v') { posPts(Ptodos, v.filter((_, i) => !sel.has(i))); posPts(Psel, v.filter((_, i) => sel.has(i))); }
    const tris = []; if (tipo === 'f') for (const i of sel) { const x = m.f[i]; if (x) for (const t of M.triangular(m, x)) for (const j of t) tris.push(...v[x.v[j]]); } Fsel.geometry.dispose(); Fsel.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(tris, 3)); Fsel.visible = tris.length > 0;
    for (const l of [Ltodas, Lsel, Ptodos, Psel, Fsel]) { l.matrix.copy(mat); l.matrixWorld.copy(mat); l.material.depthTest = !raioX; }
    if (gaiola.userData.m !== m) { gaiola.userData.m = m; const d = M.paraTela(m); gaiola.geometry.dispose(); gaiola.geometry = geometria(d); gaiola.userData.face = d.face; } gaiola.matrixWorld.copy(mat);
  }
  alcas();
}
function alcas() {
  if (tc.dragging) return; const o = obj(); tc.setMode(ferr); tc.setTranslationSnap(ima ? .25 : null); tc.setRotationSnap(ima ? 15 * RAD : null); tc.setScaleSnap(ima ? .1 : null);
  if (limpo || !o || !o.vis || modo === 'esculpir' || tocando) return void tc.detach();
  if (modo !== 'editar') { tc.setSpace(normalLocal || ferr === 'scale' ? 'local' : 'world'); return void tc.attach(nos.get(o.id).g); }
  const V = [...M.vertices(o.malha, tipo, sel)]; if (!V.length) return void tc.detach();
  const mw = nos.get(o.id).g.matrixWorld; alvo.position.fromArray(M.media(V.map(i => o.malha.v[i]))).applyMatrix4(mw); alvo.scale.set(1, 1, 1); alvo.quaternion.identity();
  if (normalLocal) { const n = tipo === 'f' && sel.size ? M.uni([...sel].map(i => M.normal(o.malha, o.malha.f[i])).reduce(M.soma)) : M.uni(V.map(i => M.normaisDeVertice(o.malha)[i]).reduce(M.soma)); if (M.comp(n)) alvo.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...n).transformDirection(mw)); }
  alvo.updateMatrixWorld(); tc.setSpace(normalLocal ? 'local' : 'world'); tc.attach(alvo);
}
let arr = null;
tc.addEventListener('mouseDown', () => { const o = obj(); if (!o) return; guarda(); mostraAjuste(); arr = { mudou: false }; if (modo === 'editar') { const V = M.vertices(o.malha, tipo, sel), m0 = o.malha, peso = new Map([...V].map(i => [i, 1])); if (vizinhanca > 0) { const S = [...V].map(i => m0.v[i]); m0.v.forEach((p, i) => { if (V.has(i)) return; let d = Infinity; for (const q of S) d = Math.min(d, M.comp(M.sub(p, q))); if (d < vizinhanca) { const t = 1 - d / vizinhanca; peso.set(i, t * t * (3 - 2 * t)); } }); } arr = { mudou: false, m0, peso, inv: alvo.matrixWorld.clone().invert() }; } });
tc.addEventListener('objectChange', () => { const o = obj(); if (!arr || !o) return; arr.mudou = true;
  if (modo === 'editar') { alvo.updateMatrixWorld(); const mw = nos.get(o.id).g.matrixWorld, D = mw.clone().invert().multiply(alvo.matrixWorld).multiply(arr.inv).multiply(mw), v = arr.m0.v.slice(), q = new T.Vector3(); for (const [i, w] of arr.peso) { q.fromArray(arr.m0.v[i]).applyMatrix4(D); v[i] = M.mix(arr.m0.v[i], q.toArray(), w); } o.malha = { v, f: arr.m0.f }; sincObj(o); sobreposicao(); } else { le(o); sobreposicao(); } pinta(); });
tc.addEventListener('mouseUp', () => { const o = obj(); if (arr && !arr.mudou) passado.pop(); else if (o && modo === 'animar') chaveAqui(o); arr = null; setTimeout(() => { alcas(); painel(); topo(); if (modo === 'animar') tempo(); mudou(); }); });
tc.addEventListener('dragging-changed', e => { orb.enabled = !e.value; });

/* ---------- Toque ---------- */
const rc = new T.Raycaster(), ndc = (e, v = new T.Vector2()) => { const r = tela.getBoundingClientRect(); return v.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
const dedos = new Map(); let ini = null, trac = null;
tela.addEventListener('pointerdown', e => {
  dedos.set(e.pointerId, 1); if (dedos.size > 1) { ini = null; if (trac) fimTraco(true); orb.enabled = true; return; } ini = { x: e.clientX, y: e.clientY };
  if (modo === 'esculpir' && e.button === 0 && malhaAtiva()) { const b = acerta(e); if (b) { orb.enabled = false; tela.setPointerCapture(e.pointerId); comecaTraco(b); } }
}, true);
tela.addEventListener('pointermove', e => { if (modo === 'esculpir') { if (trac) traco(e); else if (e.pointerType === 'mouse') mostraAnel(acerta(e)); } if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 8) ini.arrastou = true; });
const solta = e => { dedos.delete(e.pointerId); if (trac) fimTraco(false); else if (ini && !ini.arrastou && e.type === 'pointerup' && e.button === 0 && !arr) toque(e); if (!dedos.size) { ini = null; orb.enabled = true; } };
tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
function toque(e) {
  if (tocando) return parar(); rc.setFromCamera(ndc(e), cam);
  if (modo === 'editar') return tocaMalha(e); if (modo === 'esculpir') return;
  const L = []; for (const [id, n] of nos) if (obj(id)?.vis) L.push(n.mesh || n.bola); const a = rc.intersectObjects(L.filter(x => x.visible), false).find(x => { for (let p = x.object; p; p = p.parent) if (!p.visible) return false; return true; });
  escolhe(a ? a.object.userData.id : null);
}
function escolhe(id) { ativo = id; sel = new Set(); matSel = 0; ajuste = null; tudo(); }
function tocaMalha(e) {
  const o = malhaAtiva(); if (!o) return; const m = o.malha, mw = nos.get(o.id).g.matrixWorld; let achou = null;
  if (tipo === 'f') { const a = rc.intersectObject(gaiola, false)[0]; if (a) achou = gaiola.userData.face[a.faceIndex]; }
  else {
    const r = tela.getBoundingClientRect(), px = m.v.map(p => { const q = new T.Vector3(...p).applyMatrix4(mw), w = q.clone().project(cam); return { x: (w.x + 1) / 2 * r.width + r.left, y: (1 - w.y) / 2 * r.height + r.top, w: q, z: w.z }; }), c = [], lim = e.pointerType === 'mouse' ? 14 : 30;
    if (tipo === 'v') px.forEach((p, i) => { const d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < lim && p.z < 1) c.push([d, i, p.w]); });
    else for (const k of M.arestas(m).keys()) { const [a, b] = M.pontas(k).map(i => px[i]), dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((e.clientX - a.x) * dx + (e.clientY - a.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(a.x + dx * t - e.clientX, a.y + dy * t - e.clientY); if (d < lim && a.z < 1 && b.z < 1) c.push([d, k, a.w.clone().lerp(b.w, Math.max(.1, Math.min(.9, t)))]); }
    c.sort((a, b) => a[0] - b[0]); const r2 = new T.Raycaster();
    achou = (raioX ? c[0] : c.slice(0, 12).find(([, , w]) => { const d = w.distanceTo(cam.position); r2.set(cam.position, w.clone().sub(cam.position).normalize()); r2.far = d * .995 - .002; return !r2.intersectObject(gaiola, false).length; }))?.[1] ?? null;
  }
  const mais = varios || e.shiftKey; ajuste = null;
  if (achou === null) { if (!mais) sel = new Set(); } else if (mais) { sel = new Set(sel); sel.has(achou) ? sel.delete(achou) : sel.add(achou); } else sel = new Set(sel.size === 1 && sel.has(achou) ? [] : [achou]);
  if (e.altKey && tipo === 'e' && achou !== null) sel = M.laco(m, achou); sobreposicao(); barra(); mostraAjuste(); pinta();
}

/* ---------- Escultura ---------- */
function acerta(e) { const o = malhaAtiva(); if (!o) return null; rc.setFromCamera(ndc(e), cam); return rc.intersectObject(nos.get(o.id).mesh, false)[0] || null; }
function mostraAnel(b) { anel.visible = !!b && !limpo; if (b) { anel.position.copy(b.point); anel.quaternion.copy(cam.quaternion); anel.scale.setScalar(pinc.raio); } pinta(); }
function comecaTraco(b) { const o = malhaAtiva(); guarda(); o.malha = { v: o.malha.v.slice(), f: o.malha.f }; const n = nos.get(o.id); n.malha = o.malha; trac = { o, n, viz: M.vizinhos(o.malha), p: b.point.clone(), inv: n.g.matrixWorld.clone().invert(), plano: new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()), b.point) }; if (pinc.tipo !== 'puxar') aplica(b); mostraAnel(b); }
function aplica(b, mover) {
  const { o, n, inv, viz } = trac, esc = n.g.getWorldScale(new T.Vector3()), k = 3 / (esc.x + esc.y + esc.z), p = b.point.clone().applyMatrix4(inv).toArray(), nn = b.face ? b.face.normal.clone() : new T.Vector3(0, 1, 0); if (b.face && b.face.normal.clone().transformDirection(n.g.matrixWorld).dot(rc.ray.direction) > 0) nn.negate();
  const f = pinc.tipo === 'cavar' ? -pinc.forca : pinc.forca, t = pinc.tipo === 'cavar' ? 'inflar' : pinc.tipo, op = { tipo: t, raio: pinc.raio * k, forca: f, viz }; const mv = mover?.toArray();
  M.pincel(o.malha, { ...op, p, n: nn.toArray(), mover: mv }); if (pinc.sim && Math.abs(p[0]) > .001) { const e = a => [-a[0], a[1], a[2]]; M.pincel(o.malha, { ...op, p: e(p), n: e(nn.toArray()), mover: mv && e(mv) }); }
  const N = M.normaisDeVertice(o.malha), g = n.mesh.geometry, P = g.attributes.position.array, Q = g.attributes.normal.array, vt = n.d.vert; for (let i = 0; i < vt.length; i++) { const a = o.malha.v[vt[i]], c = N[vt[i]]; P.set(a, i * 3); Q.set(c, i * 3); } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); pinta();
}
function traco(e) {
  rc.setFromCamera(ndc(e), cam);
  if (pinc.tipo === 'puxar') { const q = rc.ray.intersectPlane(trac.plano, new T.Vector3()); if (!q) return; const a = trac.p.clone().applyMatrix4(trac.inv), b = q.clone().applyMatrix4(trac.inv); aplica({ point: trac.p }, b.sub(a)); trac.p.copy(q); mostraAnel({ point: q }); return; }
  const b = acerta(e); if (!b) return; mostraAnel(b); if (b.point.distanceTo(trac.p) < pinc.raio * .12) return; trac.p.copy(b.point); aplica(b);
}
function fimTraco(cancela) { const t = trac; trac = null; orb.enabled = true; anel.visible = false; if (cancela) { const e = passado.pop(); doc = e.doc; } else { t.o.malha = { v: t.o.malha.v, f: t.o.malha.f }; } sinc(); topo(); }

/* ---------- Operações ---------- */
const emFaces = (m, t, s) => t === 'f' ? s : M.converter(m, t, s, 'f'), emArestas = (m, t, s) => t === 'e' ? s : t === 'v' ? M.converter(m, t, s, 'e') : new Set([...s].flatMap(i => m.f[i].v.map((a, j, L) => M.chave(a, L[(j + 1) % L.length]))));
const ops = {
  extrudar: { nome: 'Extrudar', falta: 'Escolha uma face para extrudar', campos: { d: ['Distância', .5, -4, 4, .01], sep: ['Cada face separada', false] }, roda: (m, t, s, p) => t === 'e' ? M.extrudarArestas(m, s, p) || (() => { const f = emFaces(m, t, s); return f.size ? M.extrudarFaces(m, f, p) : null; })() : M.extrudarFaces(m, emFaces(m, t, s), p) },
  inserir: { nome: 'Borda interna', falta: 'Escolha uma face', campos: { t: ['Largura', .2, 0, 2, .01] }, roda: (m, t, s, p) => M.inserir(m, emFaces(m, t, s), p) },
  chanfrar: { nome: 'Chanfro', falta: 'Escolha arestas entre duas faces', campos: { l: ['Largura', .15, .01, 1, .01] }, roda: (m, t, s, p) => M.chanfrar(m, emArestas(m, t, s), p) },
  cortar: { nome: 'Corte em anel', falta: 'Escolha uma aresta entre faces de quatro lados', campos: { n: ['Cortes', 1, 1, 12, 1], pos: ['Posição', 0, -1, 1, .01] }, roda: (m, t, s, p) => M.cortar(m, emArestas(m, t, s), p) },
  subdividir: { nome: 'Subdividir', falta: 'Escolha faces', roda: (m, t, s) => M.subdividir(m, emFaces(m, t, s)) },
  preencher: { nome: 'Preencher', falta: 'Escolha três pontos ou mais, ou a borda de um buraco', roda: (m, t, s) => M.preencher(m, t, s) },
  juntar: { nome: 'Juntar pontos', falta: 'Escolha dois pontos ou mais', roda: (m, t, s) => M.juntar(m, t, s) },
  apagar: { nome: 'Apagar', falta: 'Escolha o que apagar', roda: (m, t, s) => M.apagar(m, t, s) },
  inverter: { nome: 'Virar faces', falta: 'Escolha faces', roda: (m, t, s) => { const f = emFaces(m, t, s); return f.size ? M.inverter(m, f) : null; } },
  fora: { nome: 'Normais para fora', roda: (m, t, s) => ({ malha: M.normaisParaFora(m), tipo: t, sel: s }) },
};
function roda(id, p) {
  const o = malhaAtiva(); if (!o) return; const op = ops[id], pr = p || Object.fromEntries(Object.entries(op.campos || {}).map(([k, c]) => [k, c[1]])), pre = p ? ajuste.pre : { malha: o.malha, tipo, sel };
  let r = null; try { r = op.roda(pre.malha, pre.tipo, pre.sel, pr); } catch (e) { console.error(e); } if (!r) return void avisa(p ? 'Esta medida não funciona aqui' : !pre.sel.size && op.falta ? op.falta : `${op.nome}: não dá para fazer aqui. ${op.falta || ''}`);
  if (!p) guarda(); o.malha = r.malha; tipo = r.tipo; sel = r.sel; ajuste = op.campos ? { id, pre, p: pr } : null; sinc(); if (!p) { barra(); mostraAjuste(); topo(); }
}
function mostraAjuste() {
  const c = $('ajuste'); c.hidden = !ajuste || modo !== 'editar'; if (c.hidden) return; const op = ops[ajuste.id];
  c.replaceChildren(h('header', {}, op.nome, h('button', { onclick: () => { ajuste = null; mostraAjuste(); } }, 'Pronto')), ...Object.entries(op.campos).map(([k, d]) => typeof d[1] === 'boolean' ? marca(d[0], ajuste.p[k], v => { ajuste.p[k] = v; roda(ajuste.id, ajuste.p); }) : faixa(d[0], ajuste.p[k], d[2], d[3], d[4], v => { ajuste.p[k] = v; roda(ajuste.id, ajuste.p); }, true)));
}

/* ---------- Peças da interface ---------- */
let emGesto = false; const antes = () => { if (!emGesto) { emGesto = true; guarda(); topo(); } }; // um arraste de controle vira um só passo no desfazer
function faixa(rot, val, min, max, passo, cb, semPasso) {
  const casas = passo >= 1 ? 0 : 2, r = h('input', { type: 'range', min, max, step: passo, value: val, 'aria-label': rot }), n = h('input', { type: 'number', step: passo, value: +(+val).toFixed(casas), 'aria-label': rot + ' (número)' }), muda = (v, de) => { if (!Number.isFinite(v)) return; if (!semPasso) antes(); if (de === r) n.value = +v.toFixed(casas); else r.value = v; cb(v); };
  r.addEventListener('input', () => muda(+r.value, r)); r.addEventListener('change', () => { emGesto = false; }); n.addEventListener('change', () => { let v = parseFloat(n.value); if (passo >= 1) v = Math.max(min, Math.round(v)); muda(v, n); emGesto = false; }); return h('div', { className: 'c' }, h('label', {}, rot), r, n);
}
const marca = (rot, val, cb) => h('label', { className: 'l' }, h('span', {}, rot), h('input', { type: 'checkbox', checked: val, onchange: e => cb(e.target.checked) }));
const cor = (rot, val, cb) => { const i = h('input', { type: 'color', value: val, 'aria-label': rot, oninput: () => { antes(); cb(i.value); }, onchange: () => { emGesto = false; } }); return h('label', { className: 'l' }, h('span', {}, rot), i); };
const bt = (t, f, p = {}) => h('button', { onclick: f, ...p }, t), faz = f => () => { guarda(); f(); tudo(); };
const ibt = (i, rot, f, on) => { const b = h('button', { title: rot, 'aria-label': rot, onclick: f }, ic(i)); if (on !== undefined) b.setAttribute('aria-pressed', on); return b; }, tog = (t, on, f) => { const b = bt(t, f); b.setAttribute('aria-pressed', !!on); return b; };

function topo() {
  $('nomeProj').textContent = doc.nome; $('desfazer').disabled = !passado.length; $('refazer').disabled = !futuro.length;
  $('modos').replaceChildren(...[['objeto', 'Objeto'], ['editar', 'Editar'], ['esculpir', 'Esculpir'], ['animar', 'Animar']].map(([k, t]) => tog(t, modo === k, () => mudaModo(k))));
  $('lado').replaceChildren(...[...(modo === 'esculpir' ? [] : [ibt('mover', 'Mover (G)', () => { ferr = 'translate'; topo(); alcas(); pinta(); }, ferr === 'translate'), ibt('girar', 'Girar (R)', () => { ferr = 'rotate'; topo(); alcas(); pinta(); }, ferr === 'rotate'), ibt('escala', 'Escala (S)', () => { ferr = 'scale'; topo(); alcas(); pinta(); }, ferr === 'scale'), h('hr'), ibt('ima', 'Ímã: andar em passos', () => { ima = !ima; topo(); alcas(); }, ima)]), modo === 'editar' && ibt('raio', 'Ver através', () => { raioX = !raioX; topo(); sobreposicao(); pinta(); }, raioX), ibt('vista', 'Vistas', vistas)].filter(Boolean));
}
function mudaModo(k) {
  if (tocando) parar(); if ((k === 'editar' || k === 'esculpir') && !malhaAtiva()) { const u = doc.objs.find(o => o.tipo === 'malha' && o.vis); if (!u) return avisa('Adicione uma forma primeiro'); ativo = u.id; }
  if (k === modo) return; modo = k; sel = new Set(); ajuste = null; if (k === 'esculpir') { const o = malhaAtiva(), b = nos.get(o.id).d.pos; pinc.raio = Math.max(.1, Math.min(2, nos.get(o.id).mesh.geometry.boundingSphere.radius * .35)); if (o.malha.f.length < 400) avisa('Poucas faces para esculpir. Toque em “Mais detalhe”.'); } tudo();
}
function barra() {
  const b = $('barra'), o = malhaAtiva(), x = b.scrollLeft, L = []; const I = () => h('i');
  if (modo === 'objeto') L.push(bt('+ Adicionar', adicionar, { className: 'p' }), bt('Duplicar', duplicar, { disabled: !obj() }), bt('Apagar', apagarObj, { disabled: !obj() }), I(), bt('Pôr no chão', faz(noChao), { disabled: !o }), bt('Sombra ' + (o?.suave ? 'facetada' : 'suave'), faz(() => { o.suave = o.suave ? 0 : 40; }), { disabled: !o }), bt('Aplicar modificadores', faz(aplicar), { disabled: !o?.mods.length }), I(), bt('Renderizar', renderizar));
  if (modo === 'editar') { const s = h('div', { className: 'seg' }, [['v', 'Pontos'], ['e', 'Arestas'], ['f', 'Faces']].map(([k, t]) => tog(t, tipo === k, () => { sel = M.converter(o.malha, tipo, sel, k); tipo = k; ajuste = null; tudo(); })));
    L.push(s, tog('Vários', varios, () => { varios = !varios; barra(); }), bt(sel.size ? 'Nenhum' : 'Tudo', tudoSel), I(), ...['extrudar', 'inserir', 'chanfrar', 'cortar', 'subdividir', 'preencher', 'juntar'].map(k => bt(ops[k].nome, () => roda(k), k === 'extrudar' ? { className: 'p' } : {})), bt('Apagar', () => roda('apagar')), I(), bt('Laço', () => { const E = emArestas(o.malha, tipo, sel); if (!E.size) return avisa('Escolha uma aresta'); sel = new Set([...E].flatMap(k => [...M.laco(o.malha, k)])); tipo = 'e'; ajuste = null; tudo(); }), bt('Expandir', () => { sel = M.expandir(o.malha, tipo, sel); ajuste = null; tudo(); }), tog('Seguir a face', normalLocal, () => { normalLocal = !normalLocal; barra(); alcas(); pinta(); }), tog(vizinhanca ? `Puxar vizinhos: ${vizinhanca}` : 'Puxar vizinhos', vizinhanca, () => { vizinhanca = { 0: .5, .5: 1, 1: 2, 2: 0 }[vizinhanca]; barra(); }), I(), bt('Virar faces', () => roda('inverter')), bt('Normais para fora', () => roda('fora'))); }
  if (modo === 'esculpir') L.push(h('div', { className: 'seg' }, [['inflar', 'Inflar'], ['cavar', 'Cavar'], ['puxar', 'Puxar'], ['alisar', 'Alisar'], ['achatar', 'Achatar']].map(([k, t]) => tog(t, pinc.tipo === k, () => { pinc.tipo = k; barra(); }))), tog('Simetria', pinc.sim, () => { pinc.sim = !pinc.sim; barra(); }), h('div', { style: 'width:190px' }, faixa('Tamanho', pinc.raio, .05, 3, .01, v => { pinc.raio = v; }, true)), h('div', { style: 'width:190px' }, faixa('Força', pinc.forca, .05, 1, .01, v => { pinc.forca = v; }, true)), bt('Mais detalhe', () => { if (o.malha.f.length > 12000) return avisa('Já está no limite de detalhe para um celular'); guarda(); o.malha = M.suavizar(o.malha, 1); tudo(); }));
  if (modo === 'animar') { const k = obj(); L.push(bt('Gravar quadro', () => { if (!k) return avisa('Escolha um objeto'); guarda(); chaveAqui(k); tudo(); }, { className: 'p' }), bt('Apagar quadro', () => { if (!k?.keys.some(a => a.q === quadro)) return avisa('Não há quadro gravado aqui'); guarda(); k.keys = k.keys.filter(a => a.q !== quadro); tudo(); }), I(), bt('Dar uma volta', faz(() => preset(k, 'volta')), { disabled: !k }), bt('Flutuar', faz(() => preset(k, 'flutua')), { disabled: !k }), bt('Pulsar', faz(() => preset(k, 'pulsa')), { disabled: !k }), bt('Limpar animação', faz(() => { k.keys = []; }), { disabled: !k?.keys.length })); }
  b.replaceChildren(...L); b.scrollLeft = x;
}
function tudoSel() { const m = malhaAtiva().malha; sel = sel.size ? new Set() : tipo === 'f' ? new Set(m.f.keys()) : tipo === 'v' ? new Set(m.v.keys()) : new Set(M.arestas(m).keys()); ajuste = null; tudo(); }

const ABAS = { cena: 'Cena', objeto: 'Objeto', mods: 'Modificar', cor: 'Material', mundo: 'Mundo' };
function painel() {
  $('abas').replaceChildren(...Object.entries(ABAS).map(([k, t]) => tog(t, aba === k, () => { aba = k; painel(); $('conteudo').scrollTop = 0; }))); const o = obj(), L = [], vazio = t => h('p', {}, t);
  if (aba === 'cena') { const nivel = (pai, n) => doc.objs.filter(x => (x.pai || null) === pai).forEach(x => { const b = tog(x.nome, x.id === ativo, () => { if (modo === 'editar' || modo === 'esculpir') modo = 'objeto'; escolhe(x.id); }); b.style.marginLeft = n * 18 + 'px'; L.push(h('div', { className: 'obj' }, b, ibt(x.vis ? 'olho' : 'cega', x.vis ? 'Esconder ' + x.nome : 'Mostrar ' + x.nome, faz(() => { x.vis = !x.vis; })))); nivel(x.id, n + 1); }); nivel(null, 0); if (!L.length) L.push(vazio('A cena está vazia.')); L.push(bt('+ Adicionar', adicionar, { className: 'p' })); }
  if (aba === 'objeto') { if (!o) L.push(vazio('Toque em um objeto para ver as medidas dele.')); else {
    L.push(h('label', {}, 'Nome', h('input', { type: 'text', id: 'nomeObj', value: o.nome, maxLength: 40, onchange: e => { guarda(); o.nome = e.target.value.trim() || 'Objeto'; tudo(); } })));
    for (const [t, k, p] of [['Posição', 'p', .1], ['Rotação (graus)', 'r', 5], ['Escala', 's', .1]]) L.push(h('h3', {}, t), h('div', { className: 'v3' }, 'XYZ'.split('').map((e, i) => h('label', {}, e, h('input', { type: 'number', step: p, value: +o[k][i].toFixed(3), onchange: ev => { const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return; guarda(); o[k][i] = v; if (modo === 'animar') chaveAqui(o); tudo(); } })))));
    const desc = id => doc.objs.filter(x => x.pai === id).flatMap(x => [x.id, ...desc(x.id)]), ruim = [o.id, ...desc(o.id)]; const s = h('select', { id: 'pai', onchange: e => { guarda(); prende(o, e.target.value || null); tudo(); } }, h('option', { value: '' }, 'Nada'), doc.objs.filter(x => !ruim.includes(x.id)).map(x => h('option', { value: x.id, selected: x.id === o.pai }, x.nome))); L.push(h('label', {}, 'Preso a', s));
    if (o.tipo === 'malha') L.push(h('h3', {}, 'Sombreado'), faixa('Arredondar até (graus)', o.suave, 0, 180, 1, v => { o.suave = v; sincObj(o); pinta(); mudou(); }));
    else L.push(h('h3', {}, 'Luz'), cor('Cor', o.luz.cor, v => { o.luz.cor = v; sinc(); }), faixa('Força', o.luz.int, 0, 200, 1, v => { o.luz.int = v; sinc(); })); } }
  if (aba === 'mods') { if (o?.tipo !== 'malha') L.push(vazio('Escolha uma forma para modificar.')); else {
    o.mods.forEach((x, i) => { const d = M.modificadores[x.t]; L.push(h('div', { className: 'mod' }, h('div', { className: 'l' }, h('b', {}, d.nome), i > 0 && ibt('sobe', 'Subir', faz(() => { o.mods.splice(i - 1, 0, ...o.mods.splice(i, 1)); })), ibt(x.on === false ? 'cega' : 'olho', 'Ligar ou desligar', faz(() => { x.on = x.on === false; })), ibt('x', 'Remover', faz(() => { o.mods.splice(i, 1); }))),
      Object.entries(d.campos).map(([k, c]) => Array.isArray(c[2]) ? h('div', { className: 'l' }, h('span', {}, c[0]), h('div', { className: 'seg' }, c[2].map((t, j) => tog(t, (x[k] ?? c[1]) === j, faz(() => { x[k] = j; }))))) : faixa(c[0], x[k] ?? c[1], c[2], c[3], c[4], v => { x[k] = v; sinc(); })))); });
    L.push(h('h3', {}, 'Adicionar'), vazio('Rodam de cima para baixo, sem alterar a malha original.'), h('div', { className: 'gr' }, Object.entries(M.modificadores).map(([k, d]) => bt(d.nome, faz(() => { o.mods.push({ t: k }); if (k === 'suavizar' && !o.suave) o.suave = 40; }))))); if (o.mods.length) L.push(h('h3', {}, 'Fixar'), bt('Aplicar à malha', faz(aplicar))); } }
  if (aba === 'cor') { if (o?.tipo !== 'malha') L.push(vazio('Escolha uma forma para mudar o material.')); else { matSel = Math.min(matSel, o.mats.length - 1); const c = o.mats[matSel], at = () => { sincObj(o); amostra(); pinta(); mudou(); }, amostra = () => { const b = $('conteudo').querySelectorAll('.am button')[matSel]; if (b) b.style.background = c.cor; };
    L.push(h('div', { className: 'am' }, o.mats.map((x, i) => { const b = tog('', i === matSel, () => { matSel = i; painel(); }); b.style.background = x.cor; b.setAttribute('aria-label', 'Material ' + (i + 1)); return b; }), bt('+', faz(() => { o.mats.push(material('#4f7fd1')); matSel = o.mats.length - 1; }), { 'aria-label': 'Novo material' })));
    L.push(bt(modo === 'editar' ? 'Pintar faces escolhidas' : 'Pintar o objeto todo', () => { const F = modo === 'editar' ? emFaces(o.malha, tipo, sel) : new Set(o.malha.f.keys()); if (!F.size) return avisa('Escolha faces para pintar'); guarda(); o.malha = { v: o.malha.v, f: o.malha.f.map((f, i) => F.has(i) ? { v: f.v, m: matSel } : f) }; tudo(); }, { className: 'p' }));
    L.push(cor('Cor', c.cor, v => { c.cor = v; at(); }), faixa('Aspereza', c.rug, 0, 1, .01, v => { c.rug = v; at(); }), faixa('Metal', c.met, 0, 1, .01, v => { c.met = v; at(); }), faixa('Brilho próprio', c.emi, 0, 5, .05, v => { c.emi = v; at(); }), faixa('Opacidade', c.op, .05, 1, .01, v => { c.op = v; at(); })); if (modo !== 'editar' && o.mats.length > 1) L.push(vazio('Para pintar só uma parte, entre em Editar e escolha as faces.')); } }
  if (aba === 'mundo') { const w = doc.mundo, f = (t, k, a, b, p) => faixa(t, w[k], a, b, p, v => { w[k] = v; sinc(); }); L.push(h('div', { className: 'gr' }, [['Estúdio', { fundo: '#cdd5ce', amb: .55, sol: 2.2, alt: 50, exp: 1 }], ['Pôr do sol', { fundo: '#e9a27c', amb: .4, sol: 3.4, alt: 14, exp: 1 }], ['Noite', { fundo: '#101a2c', amb: .12, sol: .5, alt: 60, exp: 1.1 }], ['Branco', { fundo: '#ffffff', amb: .8, sol: 1.6, alt: 60, exp: 1 }]].map(([t, v]) => bt(t, faz(() => Object.assign(w, v))))), cor('Fundo', w.fundo, v => { w.fundo = v; sinc(); }), f('Luz ambiente', 'amb', 0, 2, .01), f('Sol', 'sol', 0, 8, .05), f('Direção do sol', 'ang', 0, 360, 1), f('Altura do sol', 'alt', 5, 90, 1), f('Exposição', 'exp', .2, 3, .01), marca('Sombra no chão', w.chao, v => { guarda(); w.chao = v; sinc(); topo(); }), marca('Grade', w.grade, v => { guarda(); w.grade = v; sinc(); topo(); })); }
  $('conteudo').replaceChildren(...L.flat().filter(Boolean));
}
function tudo() { sinc(); topo(); barra(); painel(); mostraAjuste(); tempo(); }

/* ---------- Ações de objeto ---------- */
const nomeLivre = n => { const b = n.replace(/ \d+$/, ''); let i = 1, r = b; while (doc.objs.some(o => o.nome === r)) r = `${b} ${++i}`; return r; };
function insere(o) { guarda(); o.nome = nomeLivre(o.nome); doc.objs.push(o); ativo = o.id; if (modo !== 'animar') modo = 'objeto'; sel = new Set(); tudo(); }
function adicionar() {
  const F = [['Cubo', 'cubo', 1], ['Esfera', 'esfera', 1, 40], ['Icosfera', 'icosfera', 1], ['Cilindro', 'cilindro', 1, 40], ['Cone', 'cone', 1, 40], ['Rosca', 'rosca', .35, 40], ['Plano', 'plano', 0], ['Terreno', 'terreno', 0, 40]];
  dialogo('Adicionar', h('div', { className: 'gr' }, F.map(([n, k, y, s = 0]) => bt(n, () => { fecha(); const o = novoObj(n, k === 'terreno' ? M.formas.plano({ t: 8, n: 32 }) : M.formas[k]()); o.p[1] = y; o.suave = s; if (k === 'terreno') { o.mods = [{ t: 'enrugar', a: .6, tam: 2 }]; o.mats[0].cor = '#8a9a6b'; } insere(o); }))), h('h3', {}, 'Luz'), h('div', { className: 'gr' }, bt('Lâmpada', () => { fecha(); insere(novaLuz('Lâmpada', 'ponto')); }), bt('Foco', () => { fecha(); insere(novaLuz('Foco', 'foco')); })), h('h3', {}, 'De um arquivo'), bt('Importar GLB ou STL', () => { fecha(); $('arquivo').click(); }));
}
function duplicar() { const o = obj(); if (!o) return; guarda(); const copia = (x, pai) => { const n = { ...structuredClone({ ...x, malha: undefined }), malha: x.malha, id: crypto.randomUUID(), pai, nome: nomeLivre(x.nome) }; doc.objs.push(n); doc.objs.filter(y => y.pai === x.id && y !== n).slice().forEach(y => copia(y, n.id)); return n; }; const n = copia(o, o.pai); n.p = [o.p[0] + .6, o.p[1], o.p[2] + .6]; ativo = n.id; tudo(); }
function apagarObj() { const o = obj(); if (!o) return; guarda(); doc.objs.filter(x => x.pai === o.id).forEach(x => prende(x, o.pai)); doc.objs = doc.objs.filter(x => x !== o); ativo = null; if (modo !== 'animar') modo = 'objeto'; tudo(); }
function prende(o, pai) { const g = nos.get(o.id).g; (nos.get(pai)?.g || raiz).attach(g); o.pai = pai; le(o); }
function noChao() { const o = malhaAtiva(), g = nos.get(o.id).g, b = new T.Box3().setFromObject(nos.get(o.id).mesh, true), w = g.getWorldPosition(new T.Vector3()); w.y -= b.min.y; g.parent.worldToLocal(w); o.p = w.toArray(); }
function aplicar() { const o = malhaAtiva(); o.malha = avalia(o); o.mods = []; avisa('Modificadores aplicados'); }

/* ---------- Animação ---------- */
const chaveAqui = o => { const k = { q: quadro, p: o.p.slice(), r: o.r.slice(), s: o.s.slice() }; o.keys = o.keys.filter(a => a.q !== quadro).concat(k).sort((a, b) => a.q - b.q); };
export function interpola(o, q) { const K = o.keys; if (!K.length) return null; if (q <= K[0].q) return K[0]; const u = K[K.length - 1]; if (q >= u.q) return u; const i = K.findIndex(k => k.q > q), a = K[i - 1], b = K[i]; let t = (q - a.q) / (b.q - a.q); if (!o.linear) t = t * t * (3 - 2 * t); return { p: M.mix(a.p, b.p, t), r: M.mix(a.r, b.r, t), s: M.mix(a.s, b.s, t) }; }
function vaiPara(q) { quadro = q; for (const o of doc.objs) { const k = interpola(o, q); if (k) { o.p = k.p.slice(); o.r = k.r.slice(); o.s = k.s.slice(); poe(o); } } raiz.updateMatrixWorld(true); pinta(); const c = $('cursor'); if (c) { c.style.left = q / doc.fim * 100 + '%'; $('nq').textContent = `Quadro ${Math.round(q)} de ${doc.fim}`; } }
function preset(o, t) { const f = doc.fim, k = (q, d) => ({ q, p: M.soma(o.p, d.p || [0, 0, 0]), r: M.soma(o.r, d.r || [0, 0, 0]), s: o.s.map(a => a * (d.s || 1)) }), m = Math.round(f / 2); o.linear = t === 'volta'; o.keys = t === 'volta' ? [k(0, {}), k(f, { r: [0, 360, 0] })] : t === 'flutua' ? [k(0, {}), k(m, { p: [0, .4, 0] }), k(f, {})] : [k(0, {}), k(m, { s: 1.25 }), k(f, {})]; quadro = 0; tocar(); }
let t0 = 0; function tocar() { if (!doc.objs.some(o => o.keys.length)) return avisa('Grave um quadro primeiro'); tocando = true; t0 = performance.now() - (quadro >= doc.fim ? 0 : quadro) / doc.fps * 1000; tc.detach(); tempo(); pinta(); }
function parar() { tocando = false; vaiPara(Math.round(quadro) % (doc.fim + 1)); tudo(); }
function tempo() {
  const c = $('tempo'); c.hidden = modo !== 'animar'; if (c.hidden) return; const o = obj(), tr = h('div', { id: 'trilha', role: 'slider', tabIndex: 0, 'aria-label': 'Quadro', 'aria-valuemin': 0, 'aria-valuemax': doc.fim, 'aria-valuenow': Math.round(quadro) }), n = Math.min(8, doc.fim); for (let i = 1; i < n; i++) { const q = Math.round(doc.fim * i / n), s = h('small', {}, String(q)); s.style.left = q / doc.fim * 100 + '%'; tr.append(s); } for (const k of o?.keys || []) { const u = h('u'); u.style.left = k.q / doc.fim * 100 + '%'; tr.append(u); } const s = h('s', { id: 'cursor' }); s.style.left = quadro / doc.fim * 100 + '%'; tr.append(s);
  const ir = e => { const r = tr.getBoundingClientRect(); vaiPara(Math.max(0, Math.min(doc.fim, Math.round((e.clientX - r.left) / r.width * doc.fim)))); alcas(); }; tr.addEventListener('pointerdown', e => { if (tocando) tocando = false; tr.setPointerCapture(e.pointerId); ir(e); }); tr.addEventListener('pointermove', e => { if (tr.hasPointerCapture(e.pointerId)) ir(e); }); tr.addEventListener('pointerup', () => tudo()); tr.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vaiPara(Math.max(0, Math.min(doc.fim, Math.round(quadro) + d))); alcas(); } });
  c.replaceChildren(h('div', { className: 'l' }, bt(tocando ? 'Parar' : 'Tocar', () => tocando ? parar() : tocar(), { className: 'p' }), h('b', { id: 'nq' }, `Quadro ${Math.round(quadro)} de ${doc.fim}`), h('label', { style: 'display:flex;align-items:center;gap:6px;margin-left:auto' }, 'Duração', h('input', { type: 'number', id: 'fim', min: 10, max: 1000, value: doc.fim, style: 'width:80px', onchange: e => { const v = Math.max(10, Math.min(1000, Math.round(+e.target.value) || 120)); guarda(); doc.fim = v; quadro = Math.min(quadro, v); tudo(); } }))), tr, o ? '' : h('span', {}, 'Escolha um objeto, mova e grave o quadro.'));
}

/* ---------- Menus, imagem e arquivos ---------- */
const dlg = $('dialogo'), fecha = () => dlg.close(); function dialogo(t, ...f) { dlg.replaceChildren(h('h2', {}, t), ...f.flat(), h('div', { style: 'margin-top:16px;text-align:right' }, bt('Fechar', fecha))); if (!dlg.open) dlg.showModal(); } dlg.addEventListener('click', e => { if (e.target === dlg) fecha(); });
function camera(d) { const b = new T.Box3(), o = obj(); if (o && nos.get(o.id).mesh) b.setFromObject(nos.get(o.id).mesh); else for (const [id, n] of nos) if (n.mesh && obj(id).vis) b.expandByObject(n.mesh); if (b.isEmpty()) b.set(new T.Vector3(-1, 0, -1), new T.Vector3(1, 2, 1)); const s = b.getBoundingSphere(new T.Sphere()), dir = d ? new T.Vector3(...d).normalize() : cam.position.clone().sub(orb.target).normalize(), dist = Math.max(.6, s.radius) / Math.sin(cam.fov * RAD / 2) / Math.min(1, cam.aspect) * 1.12; orb.target.copy(s.center); cam.position.copy(s.center).addScaledVector(dir, dist); orb.update(); pinta(); }
function vistas() { dialogo('Vistas', h('p', {}, 'Um dedo gira, dois dedos movem e aproximam. No mouse: esquerdo gira, direito move, roda aproxima.'), h('div', { className: 'gr' }, [['Enquadrar', null], ['Frente', [0, 0, 1]], ['Trás', [0, 0, -1]], ['Direita', [1, 0, 0]], ['Esquerda', [-1, 0, 0]], ['Cima', [0, 1, .001]], ['Diagonal', [1, .7, 1.4]]].map(([t, d]) => bt(t, () => { fecha(); camera(d); })))); }
function semAjudas(f) { limpo = true; sinc(); try { return f(); } finally { limpo = false; sinc(); redim(); } }
async function renderizar() { const r = tela.clientWidth / tela.clientHeight, w = r > 1 ? 1920 : Math.round(1920 * r), a = r > 1 ? Math.round(1920 / r) : 1920; const blob = await semAjudas(() => { ren.setPixelRatio(1); ren.setSize(w, a, false); ren.render(cena, cam); return new Promise(ok => tela.toBlob(ok, 'image/png')); }); const url = URL.createObjectURL(blob); dialogo('Imagem pronta', h('img', { src: url, alt: 'Imagem renderizada da cena' }), h('p', {}, `${w} × ${a} pixels`), bt('Salvar PNG', () => A.salva(`${arq()}.png`, blob, avisa), { className: 'p' })); dlg.addEventListener('close', () => URL.revokeObjectURL(url), { once: true }); }
const arq = () => (doc.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'projeto').toLowerCase();
function video() { if (!window.MediaRecorder || !tela.captureStream) return avisa('Este navegador não grava vídeo'); if (!doc.objs.some(o => o.keys.length)) return avisa('Crie uma animação primeiro'); const t = ['video/mp4', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x)); if (!t) return avisa('Este navegador não grava vídeo'); fecha(); const g = new MediaRecorder(tela.captureStream(30), { mimeType: t, videoBitsPerSecond: 8e6 }), P = []; g.ondataavailable = e => P.push(e.data); g.onstop = () => { limpo = false; parar(); const b = new Blob(P, { type: t }); dialogo('Vídeo pronto', h('p', {}, `${(doc.fim / doc.fps).toFixed(1)} segundos`), bt('Salvar vídeo', () => A.salva(`${arq()}.${t.slice(6)}`, b, avisa), { className: 'p' })); }; limpo = true; quadro = 0; sinc(); tocar(); gravando = g; g.start(); avisa('Gravando a animação…'); } let gravando = null;
function menu() {
  const i = h('input', { type: 'text', id: 'nomeP', value: doc.nome, maxLength: 60, onchange: e => { doc.nome = e.target.value.trim() || 'Sem nome'; topo(); mudou(); } });
  dialogo('Projeto', h('label', {}, 'Nome', i), h('h3', {}, 'Projetos'), h('div', { className: 'gr' }, bt('Novo', async () => { fecha(); await salvar(); abre(novoDoc()); }), bt('Abrir', projetos), bt('Foguete de exemplo', async () => { fecha(); await salvar(); abre(exemplo()); })), h('h3', {}, 'Exportar'), h('div', { className: 'gr' }, bt('GLB (jogos)', () => exporta('glb')), bt('STL (impressão)', () => exporta('stl')), bt('Imagem', () => { fecha(); renderizar(); }), bt('Vídeo', video), bt('Salvar arquivo', () => A.salva(arq() + '.json', JSON.stringify({ esquadro: 1, doc }), avisa)), bt('Abrir arquivo', () => { fecha(); $('arquivo').click(); })), h('p', {}, 'O projeto fica guardado sozinho neste navegador. O GLB sai dentro de um .zip.'), bt('Ajuda e atalhos', ajuda));
}
function ajuda() { const k = (a, b) => h('li', {}, h('kbd', {}, a), ' ' + b); dialogo('Ajuda', h('p', {}, 'Toque em um objeto, entre em Editar, escolha uma face e use Extrudar. Depois ajuste a medida no quadro que aparece embaixo.'), h('h3', {}, 'No teclado'), h('ul', {}, k('Tab', 'entra e sai da edição'), k('G R S', 'mover, girar, escala'), k('1 2 3', 'pontos, arestas, faces'), k('A', 'seleciona tudo ou nada'), k('E I B', 'extrudar, borda interna, chanfro'), k('C', 'corte em anel'), k('F M', 'preencher, juntar pontos'), k('X ou Delete', 'apagar'), k('Shift', 'escolhe vários'), k('Alt + clique', 'laço de arestas'), k('Shift + D', 'duplicar'), k('Espaço', 'tocar a animação'), k('Ctrl + Z', 'desfazer; com Shift, refazer'))); }
async function projetos() { const L = await A.listaProjetos().catch(() => []); dialogo('Projetos neste navegador', L.length ? L.map(p => h('div', { className: 'obj' }, bt(`${p.nome} · ${new Date(p.quando).toLocaleDateString('pt-BR')}`, async () => { fecha(); await salvar(); abre((await A.pegaProjeto(p.id)).doc); }), p.id !== doc.id && ibt('x', 'Apagar ' + p.nome, e => { const l = e.currentTarget.parentNode; l.replaceChildren(h('span', { style: 'flex:1;align-self:center' }, `Apagar “${p.nome}” de vez?`), bt('Apagar', async () => { await A.apagaProjeto(p.id); projetos(); }), bt('Não', projetos)); }))) : h('p', {}, 'Nenhum projeto guardado ainda.')); }
async function exporta(t) { fecha(); if (!doc.objs.some(o => o.tipo === 'malha' && o.vis)) return avisa('Não há nada para exportar'); avisa('Preparando o arquivo…'); if (tocando) parar(); if (modo === 'esculpir') mudaModo('objeto'); try { const r = await A.exporta(t, doc, nos, interpola); await A.salva(r.precisaZip ? `${arq()}-glb.zip` : `${arq()}.${t}`, r.precisaZip ? A.zip(`${arq()}.glb`, r.dados) : r.dados, avisa); } catch (e) { console.error(e); avisa('Não foi possível exportar esta cena'); } }
$('arquivo').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { avisa('Abrindo…'); if (/\.json$/i.test(f.name)) { const d = A.confereProjeto(JSON.parse(await f.text())); d.id = crypto.randomUUID(); await salvar(); abre(d); } else { const L = await A.importa(f); if (!L.length) throw 0; guarda(); L.forEach(o => { o.nome = nomeLivre(o.nome); doc.objs.push(o); }); ativo = L[0].id; modo = 'objeto'; tudo(); camera(); avisa('Importado'); } } catch (x) { console.error(x); avisa('Não consegui ler este arquivo'); } });
$('menu').onclick = menu; $('desfazer').onclick = () => volta(passado, futuro); $('refazer').onclick = () => volta(futuro, passado); $('abrePainel').onclick = () => { const v = $('painel').classList.toggle('v'); $('abrePainel').setAttribute('aria-expanded', v); if (v) painel(); };
addEventListener('keydown', e => {
  if (!doc || dlg.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key.toLowerCase(), ed = modo === 'editar'; let f = null;
  if (e.ctrlKey || e.metaKey) { if (k === 'z') f = () => e.shiftKey ? volta(futuro, passado) : volta(passado, futuro); else if (k === 'y') f = () => volta(futuro, passado); }
  else if (k === 'tab' && (e.target === document.body || e.target === tela)) f = () => mudaModo(ed ? 'objeto' : 'editar'); else if ('grs'.includes(k)) f = () => { ferr = { g: 'translate', r: 'rotate', s: 'scale' }[k]; topo(); alcas(); pinta(); }; else if (k === 'd' && e.shiftKey && !ed) f = duplicar; else if (k === 'x' || k === 'delete') f = () => ed ? roda('apagar') : apagarObj(); else if (k === ' ' && e.target.tagName !== 'BUTTON' && modo === 'animar') f = () => tocando ? parar() : tocar();
  else if (ed && '123'.includes(k)) f = () => { const n = 'vef'[k - 1]; sel = M.converter(malhaAtiva().malha, tipo, sel, n); tipo = n; ajuste = null; tudo(); }; else if (ed && k === 'a') f = tudoSel; else if (ed && { e: 1, i: 1, b: 1, c: 1, f: 1, m: 1 }[k]) f = () => roda({ e: 'extrudar', i: 'inserir', b: 'chanfrar', c: 'cortar', f: 'preencher', m: 'juntar' }[k]);
  if (f) { e.preventDefault(); f(); }
});

/* ---------- Partida ---------- */
function redim() { const w = tela.clientWidth, a = tela.clientHeight; if (!w || !a) return; ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(w, a, false); cam.aspect = w / a; cam.updateProjectionMatrix(); pinta(); }
function abre(d) { doc = d; ativo = null; modo = 'objeto'; sel = new Set(); quadro = 0; passado.length = futuro.length = 0; ajuste = null; tocando = false; redim(); sinc(); if (d.cam) { cam.position.fromArray(d.cam.p); orb.target.fromArray(d.cam.t); orb.update(); } else camera([1, .45, 1.7]); tudo(); $('carregando').hidden = true; }
let rodou = false;
async function comeca(e) { if (rodou) return; rodou = true; let d = null; try { if (e?.doc) d = A.confereProjeto(e); else { const L = await A.listaProjetos(); if (L.length) d = A.confereProjeto(await A.pegaProjeto(L[0].id)); } } catch (x) { console.warn(x); } abre(d || exemplo()); if (e?.modo && e.ativo && obj(e.ativo)) { ativo = e.ativo; modo = e.modo; tudo(); } new ResizeObserver(redim).observe($('palco')); ren.setAnimationLoop(passo); }
function passo(t) { if (tocando) { const q = (performance.now() - t0) / 1000 * doc.fps; if (q >= doc.fim) { if (gravando) { vaiPara(doc.fim); ren.render(cena, cam); const g = gravando; gravando = null; tocando = false; return void setTimeout(() => g.stop(), 120); } t0 = performance.now(); } vaiPara(q % doc.fim); } orb.update(); if (sujo) { sujo = false; ren.render(cena, cam); } }
addEventListener('pagehide', salvar); document.addEventListener('visibilitychange', () => { if (document.hidden && doc) salvar(); });
const hot = window.claude?.hot; hot?.snapshot?.(() => doc && doc.objs.reduce((s, o) => s + (o.malha?.f.length || 0), 0) < 15000 ? { doc, ativo, modo } : {}); hot?.ready ? hot.ready(comeca) : comeca(hot?.data);
