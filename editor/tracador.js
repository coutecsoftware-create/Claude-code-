// Render realista: segue raios de luz pela cena, numa placa com WebGL2. Escrito para este editor.
import * as T from 'three';
const LARG = 1024, tex = (d, larg = LARG) => { const h = Math.max(1, Math.ceil(d.length / 4 / larg)), a = new Float32Array(larg * h * 4); a.set(d); const t = new T.DataTexture(a, larg, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };

// Árvore de caixas: divide os triângulos pelo menor custo estimado, em 12 faixas.
export function arvore(P) {
  const n = P.length / 9, idx = new Uint32Array(n), c = new Float32Array(n * 3), mi = new Float32Array(n * 3), ma = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) { const a = P[i * 9 + k], b = P[i * 9 + 3 + k], d = P[i * 9 + 6 + k]; mi[i * 3 + k] = Math.min(a, b, d); ma[i * 3 + k] = Math.max(a, b, d); c[i * 3 + k] = (mi[i * 3 + k] + ma[i * 3 + k]) / 2; } }
  const N = [], area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; }, vazia = () => [1e30, 1e30, 1e30, -1e30, -1e30, -1e30], une = (b, i) => { for (let k = 0; k < 3; k++) { if (mi[i * 3 + k] < b[k]) b[k] = mi[i * 3 + k]; if (ma[i * 3 + k] > b[k + 3]) b[k + 3] = ma[i * 3 + k]; } }, junta = (a, b) => { for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], b[k]); a[k + 3] = Math.max(a[k + 3], b[k + 3]); } };
  const faz = (ini, fim, prof) => {
    const id = N.length; N.push(null); const b = vazia(), cb = vazia(); for (let i = ini; i < fim; i++) { const t = idx[i]; une(b, t); for (let k = 0; k < 3; k++) { cb[k] = Math.min(cb[k], c[t * 3 + k]); cb[k + 3] = Math.max(cb[k + 3], c[t * 3 + k]); } }
    let corte = -1; if (fim - ini > 3 && prof < 30) {
      let melhor = Infinity, eixo = 0, faixa = 0; for (let k = 0; k < 3; k++) { const e = cb[k + 3] - cb[k]; if (e < 1e-9) continue; const B = Array.from({ length: 12 }, () => ({ b: vazia(), n: 0 })); for (let i = ini; i < fim; i++) { const q = B[Math.min(11, (c[idx[i] * 3 + k] - cb[k]) / e * 12 | 0)]; une(q.b, idx[i]); q.n++; } const dir = []; let a = vazia(), s = 0; for (let j = 11; j > 0; j--) { junta(a, B[j].b); s += B[j].n; dir[j] = area(a) * s; } a = vazia(); s = 0; for (let j = 0; j < 11; j++) { junta(a, B[j].b); s += B[j].n; const v = area(a) * s + dir[j + 1]; if (s && s < fim - ini && v < melhor) { melhor = v; eixo = k; faixa = j; } } }
      if (melhor < Infinity) { const e = cb[eixo + 3] - cb[eixo]; let i = ini, j = fim - 1; while (i <= j) { if (Math.min(11, (c[idx[i] * 3 + eixo] - cb[eixo]) / e * 12 | 0) <= faixa) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j--] = t; } } if (i > ini && i < fim) corte = i; }
    }
    if (corte < 0) { N[id] = [b[0], b[1], b[2], ini, b[3], b[4], b[5], fim - ini]; return id; } faz(ini, corte, prof + 1); const d = faz(corte, fim, prof + 1); N[id] = [b[0], b[1], b[2], d, b[3], b[4], b[5], 0]; return id;
  };
  if (n) faz(0, n, 0); else N.push([0, 0, 0, 0, 0, 0, 0, 0]); return { nos: N.flat(), idx };
}

const FRAG = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
uniform sampler2D nos,tris,mats,ant;uniform sampler2DArray imgs;uniform mat4 camM,camPI;uniform vec2 res;uniform float quadro;uniform vec3 fundo,solD;uniform float solI,amb;uniform bool chao;uniform int nLuz,nTri;uniform vec4 lp[8],lc[8],ld[8];uniform float foco,lente;
out vec4 saida;uint sem;
float R(){sem=sem*747796405u+2891336453u;uint w=((sem>>((sem>>28u)+4u))^sem)*277803737u;return float((w>>22u)^w)/4294967296.;}
vec4 L(sampler2D t,int i){return texelFetch(t,ivec2(i%${LARG},i/${LARG}),0);}
struct Ac{float t;int i;vec2 b;};
bool caixa(vec3 a,vec3 b,vec3 o,vec3 iv,float m){vec3 p=(a-o)*iv,q=(b-o)*iv,l=min(p,q),h=max(p,q);float n=max(max(l.x,l.y),max(l.z,0.));return n<=min(min(h.x,h.y),min(h.z,m));}
Ac raio(vec3 o,vec3 d,float mx,bool qualquer){Ac r;r.t=mx;r.i=-1;if(nTri==0)return r;vec3 iv=1./(d+vec3(equal(d,vec3(0)))*1e-9);int pil[32];int s=0,n=0;
for(int g=0;g<4096;g++){vec4 a=L(nos,n*2),b=L(nos,n*2+1);bool desce=false;
if(caixa(a.xyz,b.xyz,o,iv,r.t)){int c=int(b.w);if(c==0){if(s<31)pil[s++]=int(a.w);n++;desce=true;}else{int f=int(a.w);for(int k=f;k<f+c;k++){vec3 v=L(tris,k*8).xyz,e=L(tris,k*8+1).xyz,h=L(tris,k*8+2).xyz,p=cross(d,h);float dt=dot(e,p);if(abs(dt)<1e-12)continue;float q=1./dt;vec3 w=o-v;float x=dot(w,p)*q;if(x<0.||x>1.)continue;vec3 z=cross(w,e);float y=dot(d,z)*q;if(y<0.||x+y>1.)continue;float t=dot(h,z)*q;if(t>1e-5&&t<r.t){r.t=t;r.i=k;r.b=vec2(x,y);if(qualquer)return r;}}}}
if(!desce){if(s==0)break;n=pil[--s];}}return r;}
// Sombra atravessa materiais transparentes e de vidro, perdendo força.
float livre(vec3 o,vec3 d,float mx){float f=1.;for(int k=0;k<6;k++){Ac h=raio(o,d,mx,false);if(h.i<0)return f;int m=int(L(tris,h.i*8).w);vec4 p=L(mats,m*3+1),q=L(mats,m*3+2);float v=max(1.-p.w,q.x*.85);if(v<.02)return 0.;f*=v;o+=d*(h.t+1e-4);mx-=h.t+1e-4;}return 0.;}
vec3 ceu(vec3 d){float a=.45+.55*smoothstep(-.35,.8,d.y);vec3 c=mix(vec3(1),fundo/max(max(fundo.r,max(fundo.g,fundo.b)),.05),.45)*a;vec2 p=d.xz/max(d.y,.001);if(d.y>.15&&abs(p.x+.9)<.55&&abs(p.y-.2)<.9)c+=vec3(3.2);if(d.y>-.1&&d.y<.75&&d.x>.72&&abs(d.z-.15)<.28)c+=vec3(2.);return c*amb*1.5;}
void base(vec3 n,out vec3 a,out vec3 b){float s=n.z>=0.?1.:-1.,p=-1./(s+n.z),q=n.x*n.y*p;a=vec3(1.+s*n.x*n.x*p,s*q,-s*n.x);b=vec3(q,s+n.y*n.y*p,-n.y);}
vec3 cosseno(vec3 n){float a=6.2831853*R(),z=R(),r=sqrt(z);vec3 t,b;base(n,t,b);return normalize(t*cos(a)*r+b*sin(a)*r+n*sqrt(max(0.,1.-z)));}
vec3 fren(vec3 f,float c){return f+(1.-f)*pow(clamp(1.-c,0.,1.),5.);}
vec3 luzes(vec3 p,vec3 n,vec3 v,vec3 cor,vec3 f0,float al,bool soDif){vec3 s=vec3(0);for(int k=-1;k<nLuz;k++){vec3 d;float mx=1e4;vec3 e;if(k<0){if(solI<=0.)continue;vec3 a,b;base(solD,a,b);float g=6.2831853*R(),r=sqrt(R())*.035;d=normalize(solD+a*cos(g)*r+b*sin(g)*r);e=vec3(solI);}else{vec3 q=vec3(R(),R(),R())*2.-1.;d=lp[k].xyz+q*.09-p;mx=length(d);d/=mx;e=lc[k].rgb/max(mx*mx,.02);if(ld[k].w>0.)e*=smoothstep(ld[k].w,mix(ld[k].w,1.,.5),dot(-d,ld[k].xyz));}
float nl=dot(n,d);if(nl<=0.||max(e.r,max(e.g,e.b))<1e-5)continue;vec3 bs=cor/3.14159265;if(!soDif){vec3 h=normalize(d+v);float nh=max(dot(n,h),0.),nv=max(dot(n,v),1e-3),a2=al*al,D=nh*nh*(a2-1.)+1.;D=a2/(3.14159265*D*D);float G=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));vec3 F=fren(f0,max(dot(h,v),0.));bs=bs*(1.-F)+F*min(D*G,40.);}float li=livre(p+n*1e-4,d,mx-.1);s+=bs*e*nl*li;}return s;}
void main(){ivec2 px=ivec2(gl_FragCoord.xy);sem=uint(px.x)*1973u+uint(px.y)*9277u+uint(quadro)*26699u|1u;R();R();
vec2 j=(gl_FragCoord.xy+vec2(R(),R())-.5)/res*2.-1.;vec4 q=camPI*vec4(j,1,1);vec3 o=camM[3].xyz,d=normalize(mat3(camM)*normalize(q.xyz/q.w));
if(lente>0.){vec3 al=o+d*foco/max(.05,dot(d,-camM[2].xyz));float a=6.2831853*R(),r=sqrt(R())*lente;o+=camM[0].xyz*cos(a)*r+camM[1].xyz*sin(a)*r;d=normalize(al-o);}
vec3 C=vec3(0),T=vec3(1);float S=0.;bool pr=true,esp=true;
for(int b=0;b<8;b++){Ac h=raio(o,d,1e4,false);float tc=chao&&d.y<-1e-4&&o.y>-.001?(-.002-o.y)/d.y:1e5;
if(tc>0.&&tc<h.t){vec3 p=o+d*tc;vec3 n=vec3(0,1,0);
if(pr){float so=max(solD.y,0.)*solI,w=so+3.14159265*amb*.9;float vis=so>0.?livre(p+n*1e-4,normalize(solD+(vec3(R(),R(),R())-.5)*.05),1e4):0.;vec3 dd=cosseno(n);bool ab=livre(p+n*1e-4,dd,1e4)>.5;S+=(so*vis+3.14159265*amb*.9*(ab?1.:0.))/max(w,1e-4);float s0=solI;vec3 ex=vec3(0);for(int k=0;k<nLuz;k++){vec3 e=lp[k].xyz-p;float m=length(e);e/=m;float g=max(e.y,0.)/max(m*m,.02);if(ld[k].w>0.)g*=smoothstep(ld[k].w,mix(ld[k].w,1.,.5),dot(-e,ld[k].xyz));if(g>1e-5)ex+=lc[k].rgb*g*livre(p+n*1e-4,e,m-.1);}C+=ex*fundo/3.14159265;if(ab)break;T*=fundo*.6;o=p+n*1e-4;d=dd;pr=false;esp=false;continue;}
C+=T*luzes(p,n,-d,fundo,vec3(0),1.,true);T*=fundo;o=p+n*1e-4;d=cosseno(n);esp=false;continue;}
if(h.i<0){if(pr)S+=1.;else{vec3 c=ceu(d);if(!esp)c=min(c,vec3(3));C+=T*c;}break;}
int k=h.i*8;vec4 t0=L(tris,k),n0=L(tris,k+3),n1=L(tris,k+4),n2=L(tris,k+5);vec3 e1=L(tris,k+1).xyz,e2=L(tris,k+2).xyz,ng=normalize(cross(e1,e2)),n=normalize(n0.xyz*(1.-h.b.x-h.b.y)+n1.xyz*h.b.x+n2.xyz*h.b.y);vec4 uv0=L(tris,k+6);vec2 uv2=L(tris,k+7).xy,uv=uv0.xy*(1.-h.b.x-h.b.y)+uv0.zw*h.b.x+uv2*h.b.y;
bool den=dot(ng,d)>0.;if(den){ng=-ng;n=-n;}if(dot(n,d)>-.001)n=normalize(n-d*(dot(n,d)+.02));if(dot(n,ng)<0.)n=ng;
int m=int(t0.w);vec4 a=L(mats,m*3),p2=L(mats,m*3+1),p3=L(mats,m*3+2);vec3 cor=a.rgb;if(p3.y>=0.)cor*=pow(textureLod(imgs,vec3(uv,p3.y),0.).rgb,vec3(2.2));vec3 p=o+d*h.t;
if(R()>p2.w){o=p-ng*1e-4;continue;}
C+=T*cor*p2.z;float ru=max(a.w,.03),al=ru*ru;
if(R()<p3.x){float et=den?1.45:1./1.45;vec3 hn=n;if(al>.002){float u=R(),g=6.2831853*R(),ct=sqrt((1.-u)/(1.+(al*al-1.)*u)),st=sqrt(max(0.,1.-ct*ct));vec3 x,y;base(n,x,y);hn=normalize(x*cos(g)*st+y*sin(g)*st+n*ct);}float c=clamp(dot(-d,hn),0.,1.),f=.0337+.9663*pow(1.-c,5.);vec3 rr=refract(d,hn,et);if(dot(rr,rr)<.1||R()<f){d=reflect(d,hn);o=p+ng*1e-4;}else{d=rr;o=p-ng*1e-4;T*=den?vec3(1):cor;}esp=true;pr=false;if(b==0)pr=false;continue;}
vec3 f0=mix(vec3(.04),cor,p2.y),df=cor*(1.-p2.y);C+=min(T*luzes(p,n,-d,df,f0,max(al,.004),false),vec3(20));
vec3 F=fren(f0,max(dot(n,-d),0.));float pe=clamp(max(F.r,max(F.g,F.b)),.08,.95);if(p2.y>.95)pe=1.;
if(R()<pe){float u=R(),g=6.2831853*R(),ct=sqrt((1.-u)/(1.+(al*al-1.)*u)),st=sqrt(max(0.,1.-ct*ct));vec3 x,y;base(n,x,y);vec3 hh=normalize(x*cos(g)*st+y*sin(g)*st+n*ct);vec3 v=-d;d=reflect(d,hh);float nl=dot(n,d);if(nl<=0.||dot(ng,d)<=0.)break;float nv=max(dot(n,v),1e-3),k2=al*al,vh=max(dot(v,hh),1e-3),G=2.*nl*nv/(nl*sqrt(nv*nv*(1.-k2)+k2)+nv*sqrt(nl*nl*(1.-k2)+k2));T*=fren(f0,vh)*G*vh/(nv*max(ct,1e-3))/pe;esp=al<.2;}
else{d=cosseno(n);if(dot(ng,d)<=0.)break;T*=df*(1.-F)/(1.-pe);esp=false;}
o=p+ng*1e-4;pr=false;if(b>2){float s=min(max(T.r,max(T.g,T.b)),.96);if(R()>s)break;T/=s;}}
C=min(C,vec3(12));if(any(isnan(C))||any(isinf(C)))C=vec3(0);vec4 v=texelFetch(ant,px,0);saida=mix(v,vec4(C,S),1./(quadro+1.));}`;
const VERT = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';

export class Tracador {
  constructor(ren) {
    this.ren = ren; const gl = ren.getContext(); this.ok = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); this.tipo = gl.getExtension('EXT_color_buffer_float') ? T.FloatType : T.HalfFloatType;
    const v = () => ({ value: null }); this.u = { nos: v(), tris: v(), mats: v(), ant: v(), imgs: v(), camM: { value: new T.Matrix4() }, camPI: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, quadro: { value: 0 }, fundo: { value: new T.Color() }, solD: { value: new T.Vector3() }, solI: { value: 0 }, amb: { value: 1 }, chao: { value: true }, nLuz: { value: 0 }, nTri: { value: 0 }, lp: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, lc: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, ld: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, foco: { value: 5 }, lente: { value: 0 } };
    this.mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    this.fim = new T.ShaderMaterial({ uniforms: { t: { value: null }, fundo: { value: new T.Color() } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D t;uniform vec3 fundo;void main(){vec4 a=texelFetch(t,ivec2(gl_FragCoord.xy),0);gl_FragColor=vec4(a.rgb,1.);\n#include <tonemapping_fragment>\ngl_FragColor.rgb+=fundo*a.a;\n#include <colorspace_fragment>\n}', depthTest: false, depthWrite: false });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.cena = new T.Scene(); this.cena.add(this.quad); this.cam = new T.Camera(); this.n = 0; this.faixa = 0; this.faixas = 4;
  }
  // malhas: [{ pos, nor, uv, grupos: [{ ini, n, m }], matriz, mats: [material], imagem: m => canvas|null }]
  cenaDe({ malhas, luzes, mundo, sol }) {
    let n = 0; for (const x of malhas) n += x.pos.length / 9; const P = new Float32Array(n * 9), info = new Array(n), ms = [], imgs = [], q = new T.Vector3(), nm = new T.Matrix3(); let k = 0;
    for (const x of malhas) { nm.getNormalMatrix(x.matriz); const inv = x.matriz.determinant() < 0; for (const g of x.grupos) { const c = x.mats[Math.min(g.m, x.mats.length - 1)], im = x.imagem(c); let li = -1; if (im) { li = imgs.indexOf(im); if (li < 0 && imgs.length < 12) li = imgs.push(im) - 1; } const id = ms.length, cor = new T.Color(c.cor); ms.push([cor.r, cor.g, cor.b, c.rug, 0, c.met, c.emi, c.op, c.vid || 0, li, 0, 0]);
      for (let t = g.ini; t < g.ini + g.n; t += 3) { const ord = inv ? [0, 2, 1] : [0, 1, 2], N = [], U = []; ord.forEach((c, j) => { const o = (t + c) * 3; q.fromArray(x.pos, o).applyMatrix4(x.matriz).toArray(P, k * 9 + j * 3); N.push(q.fromArray(x.nor, o).applyMatrix3(nm).normalize().toArray()); U.push(x.uv ? [x.uv[(t + c) * 2], x.uv[(t + c) * 2 + 1]] : [0, 0]); }); info[k++] = { N, U, id }; } } }
    const { nos, idx } = arvore(P), D = new Float32Array(Math.max(1, n) * 32); idx.forEach((i, j) => { const o = j * 32, a = i * 9, { N, U, id } = info[i]; D.set([P[a], P[a + 1], P[a + 2], id, P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2], 0, P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2], 0, ...N[0], 0, ...N[1], 0, ...N[2], 0, ...U[0], ...U[1], ...U[2], 0, 0], o); });
    for (const t of ['nos', 'tris', 'mats', 'imgs']) this.u[t].value?.dispose(); this.u.nos.value = tex(nos); this.u.tris.value = tex(D); this.u.mats.value = tex(ms.length ? ms.flat() : [0, 0, 0, 0]); this.u.nTri.value = n;
    const L = 512, a = new Uint8Array(Math.max(1, imgs.length) * L * L * 4).fill(255); if (imgs.length) { const c = document.createElement('canvas'); c.width = c.height = L; const x = c.getContext('2d', { willReadFrequently: true }); imgs.forEach((im, i) => { x.setTransform(1, 0, 0, -1, 0, L); x.clearRect(0, 0, L, L); x.drawImage(im, 0, 0, L, L); a.set(x.getImageData(0, 0, L, L).data, i * L * L * 4); }); } const t = new T.DataArrayTexture(a, L, L, Math.max(1, imgs.length)); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; this.u.imgs.value = t;
    this.u.fundo.value.set(mundo.fundo); this.fim.uniforms.fundo.value.set(mundo.fundo); this.u.solD.value.copy(sol).normalize(); this.u.solI.value = mundo.sol; this.u.amb.value = mundo.amb; this.u.chao.value = mundo.chao; this.u.nLuz.value = Math.min(8, luzes.length); luzes.slice(0, 8).forEach((l, i) => { this.u.lp.value[i].set(...l.p, 0); this.u.lc.value[i].set(l.cor.r * l.int, l.cor.g * l.int, l.cor.b * l.int, 0); this.u.ld.value[i].set(...l.d, l.cos); }); this.zera();
  }
  camera(cam, foco = 5, lente = 0) { cam.updateMatrixWorld(); this.u.camM.value.copy(cam.matrixWorld); this.u.camPI.value.copy(cam.projectionMatrixInverse); this.u.foco.value = foco; this.u.lente.value = lente; this.zera(); }
  tamanho(w, h) { if (this.a?.width === w && this.a.height === h) return; this.a?.dispose(); this.b?.dispose(); const o = { type: this.tipo, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }; this.a = new T.WebGLRenderTarget(w, h, o); this.b = new T.WebGLRenderTarget(w, h, o); this.u.res.value.set(w, h); this.zera(); }
  zera() { this.n = 0; this.faixa = 0; }
  // Uma parte de uma passada: a tela é dividida em faixas para o aparelho não travar.
  passo() {
    const { ren } = this, h = this.a.height, y0 = Math.floor(h * this.faixa / this.faixas), y1 = Math.floor(h * (this.faixa + 1) / this.faixas); this.u.ant.value = this.a.texture; this.u.quadro.value = this.n; this.quad.material = this.mat; this.b.scissorTest = true; this.b.scissor.set(0, y0, this.a.width, y1 - y0);
    ren.setRenderTarget(this.b); const ac = ren.autoClear; ren.autoClear = false; ren.render(this.cena, this.cam); ren.autoClear = ac; ren.setRenderTarget(null); if (++this.faixa >= this.faixas) { this.faixa = 0; this.n++;[this.a, this.b] = [this.b, this.a]; return true; } return false;
  }
  mostra() { this.fim.uniforms.t.value = this.a.texture; this.quad.material = this.fim; this.ren.render(this.cena, this.cam); }
  solta() { this.a?.dispose(); this.b?.dispose(); this.a = this.b = null; }
}
