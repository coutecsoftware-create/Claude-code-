// Guardar projetos no navegador, baixar, importar e exportar.
import * as T from 'three';
import * as M from './malha.js';
import { novoObj, material, mundo } from './projeto.js';

const banco = () => new Promise((ok, no) => { const r = indexedDB.open('esquadro', 1); r.onupgradeneeded = () => r.result.createObjectStore('projetos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const pede = async (modo, f) => { const b = await banco(); try { return await new Promise((ok, no) => { const t = b.transaction('projetos', modo), r = f(t.objectStore('projetos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { b.close(); } };
export const guardaProjeto = d => pede('readwrite', s => s.put({ id: d.id, nome: d.nome, quando: Date.now(), doc: d }));
export const listaProjetos = async () => (await pede('readonly', s => s.getAll())).map(({ id, nome, quando }) => ({ id, nome, quando })).sort((a, b) => b.quando - a.quando);
export const pegaProjeto = id => pede('readonly', s => s.get(id));
export const apagaProjeto = id => pede('readwrite', s => s.delete(id));

// Um arquivo de fora pode vir incompleto ou estragado: só passa o que tem a forma certa.
export function confereProjeto(x) {
  const d = x?.doc; if (!d || !Array.isArray(d.objs)) throw new Error('não é um projeto'); const num = (a, p) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? a.slice() : p, n = (a, p) => Number.isFinite(a) ? a : p, cor = (c, p) => /^#[0-9a-f]{6}$/i.test(c) ? c : p;
  const objs = d.objs.map(o => {
    const r = novoObj(String(o.nome ?? 'Objeto').slice(0, 40), null, { id: String(o.id), pai: o.pai ? String(o.pai) : null, p: num(o.p, [0, 0, 0]), r: num(o.r, [0, 0, 0]), s: num(o.s, [1, 1, 1]), vis: o.vis !== false, linear: !!o.linear, keys: (o.keys || []).filter(k => Number.isFinite(k.q)).map(k => ({ q: k.q, p: num(k.p, [0, 0, 0]), r: num(k.r, [0, 0, 0]), s: num(k.s, [1, 1, 1]) })) });
    if (o.tipo === 'luz') { delete r.malha; delete r.mods; delete r.mats; return { ...r, tipo: 'luz', luz: { tipo: o.luz?.tipo === 'foco' ? 'foco' : 'ponto', cor: cor(o.luz?.cor, '#ffffff'), int: n(o.luz?.int, 40) } }; }
    const v = o.malha.v.map(p => num(p, [0, 0, 0])); r.malha = { v, f: o.malha.f.filter(f => f.v.length > 2 && f.v.every(i => Number.isInteger(i) && i >= 0 && i < v.length)).map(f => ({ v: f.v.slice(), m: f.m | 0 })) };
    r.suave = n(o.suave, 0); r.mats = (o.mats?.length ? o.mats : [{}]).map(c => material(cor(c.cor, '#d9d5cb'), { rug: n(c.rug, .5), met: n(c.met, 0), emi: n(c.emi, 0), op: n(c.op, 1) }));
    r.mods = (o.mods || []).filter(m => Object.hasOwn(M.modificadores, m.t)).map(m => { const s = { t: m.t, on: m.on !== false }; for (const k of Object.keys(M.modificadores[m.t].campos)) if (Number.isFinite(m[k])) s[k] = m[k]; return s; }); return r;
  });
  const ids = new Set(objs.map(o => o.id)); for (const o of objs) { const visto = new Set([o.id]); for (let p = o.pai; p; p = objs.find(q => q.id === p)?.pai) { if (!ids.has(p) || visto.has(p)) { o.pai = null; break; } visto.add(p); } }
  const w = mundo(); for (const k in w) if (typeof d.mundo?.[k] === typeof w[k]) w[k] = d.mundo[k]; w.fundo = cor(w.fundo, '#cdd5ce');
  return { id: String(d.id || crypto.randomUUID()), nome: String(d.nome || 'Sem nome').slice(0, 60), objs, mundo: w, fim: Math.max(10, Math.min(1000, n(d.fim, 120))), fps: 30, cam: num(d.cam?.p) && num(d.cam?.t) ? { p: num(d.cam.p), t: num(d.cam.t) } : undefined };
}

export async function salva(nome, dados, avisa) {
  let d = null; try { d = await window.claude?.use?.('downloads'); } catch { /* sem a capacidade: tenta o caminho comum */ }
  if (d) { try { await d.save({ filename: nome, data: dados }); avisa('Arquivo salvo'); } catch (e) { avisa(e.code === 'declined' ? 'Nada foi salvo' : e.code === 'host_unavailable' ? 'O app não salva arquivos. Abra esta página no navegador.' : e.code === 'rate_limited' ? 'Espere um pouco e tente de novo' : 'Não foi possível salvar aqui'); } return; }
  if (window.claude?.use) return avisa('Salvar arquivos não está disponível aqui'); const a = document.createElement('a'); a.href = URL.createObjectURL(dados instanceof Blob ? dados : new Blob([dados])); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); avisa('Arquivo salvo');
}

// Zip sem compressão, com um arquivo dentro.
export function zip(nome, buf) {
  const b = new Uint8Array(buf), n = new TextEncoder().encode(nome); let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } c = ~c >>> 0;
  const comum = [20, 0, 0, 0, 0x5021 >> 0, c, b.length, b.length], cab = (sig, extra) => { const t = sig === 0x02014b50 ? 46 : 30, v = new DataView(new ArrayBuffer(t)); let o = 0; v.setUint32(o, sig, true); o = 4; if (t === 46) { v.setUint16(o, 20, true); o += 2; } for (const [i, x] of comum.entries()) { if (i < 5) { v.setUint16(o, x, true); o += 2; } else { v.setUint32(o, x, true); o += 4; } } v.setUint16(o, n.length, true); if (t === 46) v.setUint32(42, extra, true); return new Uint8Array(v.buffer); };
  const L = cab(0x04034b50), C = cab(0x02014b50, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, 1, true); f.setUint16(10, 1, true); f.setUint32(12, C.length + n.length, true); f.setUint32(16, L.length + n.length + b.length, true); return new Blob([L, n, b, C, n, f.buffer], { type: 'application/zip' });
}

export async function exporta(t, doc, nos, interpola) {
  const cena = new T.Scene(), copia = new Map();
  for (const o of doc.objs) {
    const g = new T.Group(), n = nos.get(o.id); g.name = o.nome; g.position.fromArray(o.p); g.rotation.set(...o.r.map(a => a * Math.PI / 180)); g.scale.fromArray(o.s); copia.set(o.id, g); if (o.tipo !== 'malha' || !visivel(o, doc)) continue;
    n.d.grupos.forEach(k => { const c = o.mats[Math.min(k.m, o.mats.length - 1)], q = new T.BufferGeometry(); for (const [nome, a] of [['position', n.d.pos], ['normal', n.d.nor]]) q.setAttribute(nome, new T.BufferAttribute(a.slice(k.ini * 3, (k.ini + k.n) * 3), 3)); const m = new T.Mesh(q, new T.MeshStandardMaterial({ color: c.cor, roughness: c.rug, metalness: c.met, emissive: c.emi ? c.cor : 0, emissiveIntensity: c.emi || 1, opacity: c.op, transparent: c.op < 1, side: T.DoubleSide })); m.name = o.nome; g.add(m); });
  }
  for (const o of doc.objs) (copia.get(o.pai) || cena).add(copia.get(o.id)); cena.updateMatrixWorld(true);
  if (t === 'stl') { const { STLExporter } = await import('three/addons/exporters/STLExporter.js'); const s = new T.Scene(); s.rotation.x = Math.PI / 2; s.add(...cena.children.slice()); s.updateMatrixWorld(true); return { dados: new STLExporter().parse(s, { binary: true }) }; }
  const faixas = []; for (const o of doc.objs) if (o.keys.length > 1) { const g = copia.get(o.id), tp = [], P = [], R = [], S = [], e = new T.Euler(), q = new T.Quaternion(); for (let f = 0; f <= doc.fim; f += 2) { const k = interpola(o, f); tp.push(f / doc.fps); P.push(...k.p); S.push(...k.s); q.setFromEuler(e.set(...k.r.map(a => a * Math.PI / 180))); R.push(q.x, q.y, q.z, q.w); } faixas.push(new T.VectorKeyframeTrack(g.uuid + '.position', tp, P), new T.QuaternionKeyframeTrack(g.uuid + '.quaternion', tp, R), new T.VectorKeyframeTrack(g.uuid + '.scale', tp, S)); }
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'); return { precisaZip: true, dados: await new GLTFExporter().parseAsync(cena, { binary: true, animations: faixas.length ? [new T.AnimationClip(doc.nome, -1, faixas)] : [] }) };
}
const visivel = (o, doc) => { for (let p = o; p; p = doc.objs.find(x => x.id === p.pai)) if (!p.vis) return false; return true; };

export async function importa(f) {
  const buf = await f.arrayBuffer(), nome = f.name.replace(/\.\w+$/, '').slice(0, 40) || 'Importado', L = [];
  const malha = g => { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, v = [], fs = []; for (let i = 0; i < p.count; i++) v.push([p.getX(i), p.getY(i), p.getZ(i)]); for (let i = 0; i + 2 < n; i += 3) fs.push({ v: [0, 1, 2].map(k => ix ? ix.getX(i + k) : i + k), m: 0 }); return M.solda({ v, f: fs }); };
  if (/\.stl$/i.test(f.name)) { const { STLLoader } = await import('three/addons/loaders/STLLoader.js'); const g = new STLLoader().parse(buf); g.rotateX(-Math.PI / 2); L.push(novoObj(nome, malha(g))); }
  else { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const g = await new GLTFLoader().parseAsync(buf, ''); g.scene.updateMatrixWorld(true); g.scene.traverse(x => { if (!x.isMesh) return; const q = x.geometry.clone().applyMatrix4(x.matrixWorld), m = Array.isArray(x.material) ? x.material[0] : x.material; L.push(novoObj((x.name || nome).slice(0, 40), malha(q), { mats: [material('#' + (m.color?.getHexString() || 'd9d5cb'), { rug: m.roughness ?? .5, met: m.metalness ?? 0, op: m.opacity ?? 1 })] })); }); }
  const tam = Math.max(...L.flatMap(o => o.malha.v.flat().map(Math.abs)), 1e-9), k = tam > 50 || tam < .02 ? 2 / tam : 1; for (const o of L) { o.suave = 30; o.s = [k, k, k]; } return L.filter(o => o.malha.f.length);
}
