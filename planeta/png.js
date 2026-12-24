// Lê PNG cinza de 16 bits sem passar pelo canvas (que pode arredondar os valores).
const pega = async u => { if (u.protocol === 'file:') return new Uint8Array((await import('node:fs')).readFileSync(u)); const r = await fetch(u); if (!r.ok) throw new Error('mapa ' + r.status + ' ' + u.pathname.split('/').pop()); return new Uint8Array(await r.arrayBuffer()); };
export async function abrePng(u) {
  const b = await pega(u), v = new DataView(b.buffer, b.byteOffset), P = []; let w = 0, h = 0; for (let o = 8; o < b.length;) { const n = v.getUint32(o), t = String.fromCharCode(...b.subarray(o + 4, o + 8)); if (t === 'IHDR') { w = v.getUint32(o + 8); h = v.getUint32(o + 12); } if (t === 'IDAT') P.push(b.subarray(o + 8, o + 8 + n)); o += n + 12; }
  const a = new Uint8Array(await new Response(new Blob(P).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), d = new Uint16Array(w * h), l = w * 2; let c = new Uint8Array(l), e = new Uint8Array(l);
  for (let y = 0, q = 0; y < h; y++) { const f = a[q++]; for (let x = 0; x < l; x++, q++) { const A = x > 1 ? c[x - 2] : 0, B = e[x], C = x > 1 ? e[x - 2] : 0; let p = 0; if (f === 1) p = A; else if (f === 2) p = B; else if (f === 3) p = (A + B) >> 1; else if (f === 4) { const s = A + B - C, i = Math.abs(s - A), j = Math.abs(s - B), k = Math.abs(s - C); p = i <= j && i <= k ? A : j <= k ? B : C; } c[x] = a[q] + p; } for (let x = 0, o = y * w; x < w; x++) d[o + x] = c[x * 2] << 8 | c[x * 2 + 1]; [c, e] = [e, c]; }
  return { w, h, d };
}
