// Simulação de queda e colisão com o Rapier (Apache 2.0). O resultado vira quadros gravados, que podem ser editados e exportados.
import * as T from 'three';
export async function simular(corpos, { fim, fps, chao = true }, R) {
  await R.init(); const w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 120; const L = [];
  try {
    if (chao) w.createCollider(R.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0).setFriction(.8));
    for (const c of corpos) {
      const solto = c.tipo === 'solto', b = w.createRigidBody((solto ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed()).setTranslation(...c.p).setRotation({ x: c.q[0], y: c.q[1], z: c.q[2], w: c.q[3] }).setCcdEnabled(solto));
      for (const f of c.formas) { const pts = Float32Array.from(f.pts); let d = solto ? c.forma === 'esfera' ? bola(R, pts) : c.forma === 'caixa' ? caixa(R, pts) : R.ColliderDesc.convexHull(pts) : R.ColliderDesc.trimesh(pts, Uint32Array.from(f.tri)); d ??= caixa(R, pts); w.createCollider(d.setRestitution(c.quique).setFriction(c.atrito).setDensity(1), b); } if (solto) L.push({ id: c.id, b, k: [] });
    }
    const sub = Math.max(1, Math.round(120 / fps)); for (let q = 0; q <= fim; q++) { if (q % 2 === 0 || q === fim) for (const x of L) { const t = x.b.translation(), r = x.b.rotation(); x.k.push({ q, p: [t.x, t.y, t.z], r: [r.x, r.y, r.z, r.w] }); } for (let s = 0; s < sub; s++) w.step(); }
    return L.map(x => ({ id: x.id, quadros: resume(x.k) }));
  } finally { w.free(); }
}
const lim = p => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { a[i % 3] = Math.min(a[i % 3], p[i]); b[i % 3] = Math.max(b[i % 3], p[i]); } return { c: a.map((x, i) => (x + b[i]) / 2), m: a.map((x, i) => Math.max(.005, (b[i] - x) / 2)) }; };
const caixa = (R, p) => { const { c, m } = lim(p); return R.ColliderDesc.cuboid(...m).setTranslation(...c); }, bola = (R, p) => { const { c, m } = lim(p); return R.ColliderDesc.ball(Math.max(...m)).setTranslation(...c); };
// Tira os quadros em que o objeto está parado e converte a rotação em ângulos sem saltos de 360°.
function resume(K) {
  const e = new T.Euler(), q = new T.Quaternion(); let ant = null; const r = K.map(k => { q.set(...k.r); e.setFromQuaternion(q); let a = [e.x, e.y, e.z]; if (ant) { const ajusta = v => v.map((x, i) => x + Math.round((ant[i] - x) / (2 * Math.PI)) * 2 * Math.PI), d = v => v.reduce((s, x, i) => s + Math.abs(x - ant[i]), 0), A = ajusta(a), B = ajusta([a[0] + Math.PI, Math.PI - a[1], a[2] + Math.PI]); a = d(A) <= d(B) ? A : B; } ant = a; return { q: k.q, p: k.p, r: a.map(x => x * 180 / Math.PI) }; });
  const igual = (a, b) => a.p.every((x, i) => Math.abs(x - b.p[i]) < 1e-4) && a.r.every((x, i) => Math.abs(x - b.r[i]) < .02); return r.filter((k, i) => i === 0 || i === r.length - 1 || !igual(k, r[i - 1]) || !igual(k, r[i + 1]));
}
