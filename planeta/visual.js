// Luz, solo, céu e materiais. Tudo é calculado no espaço da câmera, porque números do tamanho da Lua não cabem na precisão da placa de vídeo.
import * as T from 'three';
export const U = { sol: { value: new T.Vector3(1, 0, 0) }, solV: { value: new T.Vector3() }, cimaV: { value: new T.Vector3() }, msv: { value: new T.Matrix4() }, mapaS: { value: null }, temS: { value: 0 }, mapaL: { value: null }, mslL: { value: new T.Matrix4() }, temL: { value: 0 }, luzE: { value: 1 }, expo: { value: 1 }, tempo: { value: 0 }, foto: { value: null }, solo: { value: null }, terra: { value: null }, farolP: { value: new T.Vector3() }, farolD: { value: new T.Vector3(0, 0, -1) }, farol: { value: 0 }, alcance: { value: 30 }, cid: { value: new T.Vector4() }, sala: { value: 0 }, terraD: { value: new T.Vector3(1, 0, 0) }, baixo: { value: 0 } }; // luzE: 0 quando um morro tapa o Sol em volta de quem joga; baixo: 1 quando o Sol está rente ao horizonte; cid: centro da cidade no espaço da câmera, com w = força da luz quando ela está perto (0 longe); sala: luz de dentro das casas
const LUZ = `
uniform vec3 solV,cimaV,farolP,farolD;uniform mat4 msv;uniform mat4 mslL;uniform highp sampler2DShadow mapaS,mapaL;uniform float luzE,temL,temS,expo,farol,alcance,sala,baixo;uniform vec4 cid;
vec3 acesG=vec3(0.);// luz que transborda e vira brilho na lente
// Segundo mapa, largo: prédios, torres e pedras a até 150 m também fazem sombra comprida
float sombraL(vec3 v,vec3 n){if(temL<.5)return 1.;vec4 q=mslL*vec4(v+n*.42,1.);vec3 s=q.xyz*.5+.5;vec2 b=abs(q.xy);float f=smoothstep(.86,1.,max(b.x,b.y));if(f>=1.||s.z>1.)return 1.;s.z-=.0005;vec3 a=vec3(.0005,.0012,0.),c=vec3(.0012,-.0005,0.);return mix((texture(mapaL,s+a)+texture(mapaL,s-a)+texture(mapaL,s+c)+texture(mapaL,s-c))*.25,1.,f);}
float morro(vec3 v){return mix(luzE,1.,smoothstep(24.,32.,length(v)));}
float sombraP(vec3 v,vec3 n,float e){if(temS<.5)return 1.;vec4 q=msv*vec4(v+n*.02,1.);vec3 s=q.xyz*.5+.5;vec2 b=abs(q.xy);float f=smoothstep(.8,1.,max(b.x,b.y));if(f>=1.||s.z>1.)return sombraL(v,n);float r=0.,z=s.z-e;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*.0015;r+=texture(mapaS,vec3(s.xy+o,z));}return f>0.?mix(r*.25,sombraL(v,n),f):r*.25;}
float sombraPerto(vec3 v,vec3 n){return sombraP(v,n,.0005);}
// Luz da cidade: fraca nas ruas, de dia claro dentro do domo e das salas
vec3 luzCid(vec3 v){float q=distance(v,cid.xyz);return (vec3(.95,.90,.84)*(.27*smoothstep(330.,130.,q)+sala*smoothstep(26.,12.,length(v)))+vec3(1.,.96,.90)*.60*smoothstep(48.,43.,q))*cid.w;}
// O solo da Lua devolve a luz para o lado de onde ela veio: por isso a Lua cheia parece um disco chato e o chão brilha em volta da sua sombra.
vec3 lcG=vec3(0.);vec3 luzSolo(vec3 k,vec3 n,vec3 v,float s){vec3 e=-normalize(v);float a=max(dot(n,solV),0.),b=max(dot(n,e),.0),g=dot(solV,e),ls=a/(a+b+.08)*1.35,o=1.+.55*exp((g-1.)*9.);vec3 c=k*(mix(a*1.15,ls,.5)*o*s*3.1+vec3(.020,.023,.029)*(1.+baixo*1.5)*(1.+.5*dot(n,cimaV)));
if(cid.w>0.){float h=dot(n,cimaV),z=dot(n,normalize(cross(cimaV,vec3(.3,.2,1.))));lcG=luzCid(v);c+=k*lcG*(.58+.42*h)*(1.-.30*z*sign(z)+.10*z);}
if(farol>0.){vec3 d=v-farolP;float l=length(d);d/=l;c+=k*farol*smoothstep(.80,.95,dot(d,farolD))*max(dot(n,-d),0.)*vec3(1.,.95,.86)*26./(4.+l*l*.35)*mix(.12,1.,smoothstep(3.,9.,l))/* quem carrega a lanterna não fica branco com ela */;}return c;}
vec4 fim(vec3 c,float a){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));return vec4(c+min(acesG,vec3(1.))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,a);}
`;
// O quadro intermediário guarda a cor pela metade (ver lentes.js); materiais prontos do three passam por aqui
export const naLente = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor=sRGBTransferOETF(gl_FragColor);gl_FragColor.rgb*=.5;'); }; return m; };
const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...(o.u || {}) }, vertexShader: vs, fragmentShader: 'precision highp float;' + fs.replace('void main(){', 'void pinta(){') + 'void main(){pinta();gl_FragColor.rgb*=.5;}', ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'u')) });

// Solo: foto real + cor real dos minerais + sete escalas da mesma textura, cada uma girada de um jeito e com tamanhos que não se encaixam, para não repetir.
export const CAM = Array.from({ length: 7 }, (_, k) => { const a = k * 1.13 + .2; return { t: 3.2 * 3.7 ** k, c: Math.cos(a), s: Math.sin(a) }; }); const F3 = v => v.toFixed(6);
export const matChao = mat(`
uniform vec3 centro,eu,ev;uniform vec2 troca;uniform vec4 lon0,sR,vR;uniform vec2 sC,vC2;attribute vec4 nor,nop;attribute vec2 ext;varying vec3 vV,vN,vD,vU,vW;varying vec2 vL,vG,vS1,vS2;varying vec2 vS;
void main(){float k=smoothstep(troca.x,troca.y,length((modelViewMatrix*vec4(position,1.)).xyz));vec3 g=centro+position,p=position+normalize(g)*ext.x*k;vec4 m=modelViewMatrix*vec4(p,1.);vV=m.xyz;vec4 q=mix(nor,nop,k);mat3 w=mat3(viewMatrix);vN=w*q.xyz;vU=w*eu;vW=w*ev;vS=vec2(q.w,ext.y);vD=g/1737400.;vL=vec2(dot(position,eu),dot(position,ev));
vec3 d=normalize(g);float dl=atan(dot(d.xz,lon0.zw),dot(d.xz,lon0.xy)),la=atan(d.y,length(d.xz));vG=vec2(sC.x+dl*.15915494,la*.31830989+.5);vS1=vec2((sR.x+dl)*sR.z,(la-sR.y)*sR.w)+.5;vS2=vec2((vR.x+dl)*vR.z,(la-vR.y)*vR.w)+.5;gl_Position=projectionMatrix*m;}`, LUZ + `
uniform sampler2D foto,solo,tom,fotoS,fotoV,furos;uniform float alto;uniform vec4 pulso;uniform vec2 off[7];uniform float junto,temFS,temFV,leve;varying vec3 vV,vN,vD,vU,vW;varying vec2 vL,vG,vS1,vS2;varying vec2 vS;
const vec4 G[7]=vec4[7](${CAM.map(c => `vec4(${F3(c.c)},${F3(c.s)},${F3(1 / c.t)},0.)`).join()});
vec3 camada(int k){vec4 g=G[k];vec2 p=vec2(vL.x*g.x+vL.y*g.y,vL.y*g.x-vL.x*g.y)*g.z+off[k];vec3 s=texture(solo,p).rgb;vec2 d=(s.rg-.5)*4.;return vec3(d.x*g.x-d.y*g.y,d.x*g.y+d.y*g.x,s.b);}
// Crateras médias, de 200 m a 10 km: só entram quando se olha do alto, onde o relevo ainda não chegou
vec4 furo(vec3 p,vec3 w,float e){p*=e;vec3 a=texture(furos,p.yz).rgb-.5,b=texture(furos,p.zx+.37).rgb-.5,c=texture(furos,p.xy+.71).rgb-.5;return vec4(w.y*vec3(b.y,0.,b.x)+w.x*vec3(0.,a.x,a.y)+w.z*vec3(c.x,c.y,0.),dot(w,vec3(a.z,b.z,c.z)));}
float borda(vec2 u){vec2 b=min(u,1.-u);return smoothstep(0.,.08,min(b.x,b.y));}
void main(){vec3 n=normalize(vN);float l=length(vV),f;vec3 co;vec2 b=vG;
if(junto<.5){vec3 d=normalize(vD);vec2 a=vec2(atan(-d.z,d.x)*.15915494+.5,atan(d.y,length(d.xz))*.31830989+.5);float a2=fract(a.x+.5)-.5;b=vec2(fwidth(a.x)<=fwidth(a2)+1e-6?a.x:a2,a.y);}
f=texture(foto,b).r;co=mix(vec3(1.),texture(tom,b).rgb*2.,.42);if(temFS>.5){float q=borda(vS1);if(q>0.)f=mix(f,textureLod(fotoS,vS1,clamp(log2(max(l,1.)*.00002),0.,6.)).r,q);}if(temFV>.5){float q=borda(vS2);if(q>0.)f=mix(f,textureLod(fotoV,vS2,clamp(log2(max(l,1.)*.0006),0.,8.)).r,q);}
float e=clamp(log2(max(l*.75,3.2)*.3125)*.52979,0.,6.),k=floor(e),w=smoothstep(.32,.68,e-k);int i=int(k);vec3 s=camada(i);if(leve<.5||l>25.){if(w>.01&&i<6)s=mix(s,camada(i+1),w);if(l<24.&&leve<.5){vec3 g=camada(3);float h=1.-smoothstep(12.,24.,l);s.xy+=g.xy*.5*h;s.z+=(g.z-.5)*.8*h;}}float longe=1.-smoothstep(3e4,1.6e5,l);
float gz=smoothstep(.02,.34,dot(n,-vV/l));vec3 tu=normalize(vU-n*dot(n,vU)),tv=normalize(vW-n*dot(n,vW));float liso1=cid.w>0.?mix(.34,1.,smoothstep(205.,300.,distance(vV,cid.xyz))):1.;/* na cidade o solo é compactado */vec3 m=normalize(n-(tu*s.x+tv*s.y)*mix(.34,1.02,gz)*longe*liso1*(1.-baixo*.3));
float fz=0.;if(alto>0.){vec3 d=normalize(vD),w=pow(abs(d),vec3(5.));w/=w.x+w.y+w.z;vec4 q=furo(d.yzx,w.yzx,8.3).zxyw+furo(d,w,27.)+furo(d.zxy,w.zxy,103.).yzxw*vec4(vec3(.8),.7);q*=mix(.35,1.,smoothstep(.42,.72,f))*alto;fz=q.w;vec3 g=mat3(viewMatrix)*q.xyz;m=normalize(m-(g-n*dot(n,g))*1.35);}float g=pow(f,2.1)*.43;g=g/(.88+g*1.5);g*=1.+vS.y*.5+fz*.5;float t=(s.z-.5)*longe*mix(.55,1.,gz);g*=1.+t*1.05;vec3 c=g*co*mix(vec3(1.09,1.,.88),vec3(1.04,1.,.93),smoothstep(.05,.24,g))*(1.+t*vec3(.10,.0,-.16));
float z=smoothstep(.0,1.,vS.x);if(l<60.||temL>.5&&l<330.)z*=sombraP(vV,n,.00008);c=luzSolo(c,m,vV,z*smoothstep(-.06,.05,dot(n,solV)));if(l<16.&&leve<.5){/* grãos de vidro do solo: faíscam quando o ângulo acerta */vec2 q=vL*70.,i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5453);vec3 hh=normalize(solV-vV/l),gn=normalize(n+(r-.5)*1.7);float b=step(.86,r.x)*smoothstep(.988,.998,dot(gn,hh))*smoothstep(.42,.1,length(fract(q)-.5))*z*(1.-smoothstep(2.5,9.,l));c+=b*vec3(.8);acesG+=b*.12;}if(pulso.w>0.){float q=distance(vV,pulso.xyz)-pulso.w;c+=vec3(.25,.75,1.)*(smoothstep(-9.,0.,q)*step(q,0.)*.35+smoothstep(.7,0.,abs(q))*1.3)*smoothstep(330.,150.,pulso.w);}gl_FragColor=fim(c,1.);}`, { u: { pulso: { value: new T.Vector4() }, centro: { value: new T.Vector3() }, eu: { value: new T.Vector3() }, ev: { value: new T.Vector3() }, troca: { value: new T.Vector2(1, 2) }, off: { value: CAM.map(() => new T.Vector2()) }, lon0: { value: new T.Vector4() }, sC: { value: new T.Vector2() }, sR: { value: new T.Vector4() }, vR: { value: new T.Vector4() }, junto: { value: 0 }, temFS: { value: 0 }, temFV: { value: 0 }, leve: { value: 0 }, alto: { value: 0 }, furos: { value: null }, tom: { value: null }, fotoS: { value: null }, fotoV: { value: null } } });
// Ladrilho de crateras feito aqui: declive em xy e claridade em z
export function furos(N = 512) { const h = new Float32Array(N * N), b = new Float32Array(N * N); let k = 77; const r = () => (k = Math.imul(k ^ k >>> 15, 2246822519) + 0x9e3779b9 | 0, (k >>> 8 & 0xffffff) / 16777216); for (let i = 0; i < 1500; i++) { const R = Math.min(24, 1.9 / Math.sqrt(1 - r() * .994)), x = r() * N, y = r() * N, nova = r() > .93, a = (nova ? .9 : .12 + .5 * r() ** 2) * R, q = Math.ceil(R * 2.2), fundo = R > 12 ? .6 : .92; for (let j = -q; j <= q; j++) for (let i2 = -q; i2 <= q; i2++) { const d = Math.hypot(i2, j) / R; if (d > 2.2) continue; const o = (Math.floor(y + j) + N) % N * N + (Math.floor(x + i2) + N) % N; h[o] += a * (d < 1 ? -.36 * Math.min(fundo, 1 - d * d * d) + .1 * d ** 4 : .1 * Math.exp(-(d - 1) * 3.4)); if (nova) b[o] += .5 * Math.exp(-d * 1.6) * (R > 4 ? 1 : .4); } } const D = new Uint8Array(N * N * 4), s = v => Math.max(0, Math.min(255, 128 + v)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x]; D[o * 4] = s(dx * 85); D[o * 4 + 1] = s(dy * 85); D[o * 4 + 2] = s(b[o] * 120 - 8); D[o * 4 + 3] = 255; } const t = new T.DataTexture(D, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// Cada pedaço do chão diz onde está, com contas em precisão dupla feitas aqui
export const LUGAR = { S: null, V: null }; // recortes: { lon, lat, gx, gy } em graus (centro e largura)
// A textura fica no plano do lugar visitado (leste e norte dali). Presa à face do cubo ela esticava longe do meio da face
export const PLANO = { e: [0, 0, -1], n: [0, 1, 0] }; export const poePlano = (la, lo) => { const g = Math.PI / 180, s = Math.sin(lo * g), c = Math.cos(lo * g), a = Math.sin(la * g); PLANO.e = [-s, 0, -c]; PLANO.n = [-a * c, Math.cos(la * g), a * s]; };
export function preparaPedaco(C, larg, K) {
  const u = matChao.uniforms, { e: E, n: N } = PLANO, a = C[0] * E[0] + C[1] * E[1] + C[2] * E[2], b = C[0] * N[0] + C[1] * N[1] + C[2] * N[2], pi = Math.PI / 180; CAM.forEach((c, k) => { const x = (a * c.c + b * c.s) / c.t, y = (b * c.c - a * c.s) / c.t; u.off.value[k].set(x - Math.floor(x), y - Math.floor(y)); });
  const lo = Math.atan2(-C[2], C[0]), h = Math.hypot(C[0], C[2]) || 1; u.lon0.value.set(C[0] / h, C[2] / h, -Math.sin(lo), -Math.cos(lo)); u.sC.value.x = lo / 2 / Math.PI + .5; u.junto.value = larg < 9e4 && h > 3e5 ? 1 : 0;
  for (const [q, r, t] of [[LUGAR.S, u.sR, u.temFS], [LUGAR.V, u.vR, u.temFV]]) { t.value = q && larg < 9e4 ? 1 : 0; if (q) { let d = lo - q.lon * pi; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > .1) t.value = 0; r.value.set(d, q.lat * pi, 1 / (q.gx * pi), 1 / (q.gy * pi)); } }
  u.eu.value.set(...E); u.ev.value.set(...N); u.centro.value.set(...C); u.troca.value.set(1.55 * K * larg, 1.95 * K * larg); matChao.uniformsNeedUpdate = true;
}

const VP = `varying vec3 vV,vN;varying vec4 vC;attribute vec4 cor;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
#endif
vC=cor;
#ifdef USE_INSTANCING_COLOR
vC.rgb*=instanceColor;
#endif
vN=normalMatrix*n;vec4 m=modelViewMatrix*p;vV=m.xyz;gl_Position=projectionMatrix*m;}`;
// Peças: cor.a até .5 é metal (perto de .4, folha dourada amassada); acima disso, luz própria.
// O brilho segue o modelo GGX e o metal reflete o chão claro embaixo e o céu preto em cima. A mesma textura do solo faz o desgaste
const VPT = VP.replace('varying vec4 vC;', 'varying vec4 vC;varying vec3 vO,vM;').replace('vC=cor;', `vC=cor;vO=position;vM=normal;
#ifdef USE_INSTANCING
vO*=length(instanceMatrix[0].xyz);
#endif
`), GASTO = `uniform sampler2D solo;varying vec3 vO,vM;vec3 gasto(float g,float l){vec3 q=abs(vM);vec2 u=q.x>q.y&&q.x>q.z?vO.zy:q.y>q.z?vO.xz:vO.xy;return textureLod(solo,u*g,log2(max(1.,l*g*1.6))).rgb-.5;}`;
export const matPeca = mat(VPT, LUZ + GASTO + `varying vec3 vV,vN;varying vec4 vC;void main(){vec3 n=normalize(vN),e=-normalize(vV);if(!gl_FrontFacing&&abs(vC.a-.02)>.004)n=-n;/* folhas (.02) guardam a normal da copa */float l=length(vV);vec3 k=vC.rgb;float lu=dot(k,vec3(.3,.55,.15));
if(vC.a>.5){k=mix(vec3(lu),k,.8);float lz=cid.w>0.?.04+.96*smoothstep(0.,.4,cid.w):1.;acesG=k/max(max(k.r,max(k.g,k.b)),.05)*(vC.a-.5)*1.5*lz;gl_FragColor=fim(k*(vC.a-.5)*6.*(cid.w>0.?.04+.96*smoothstep(0.,.4,cid.w):1.),1.);return;}
k=mix(vec3(lu),k,.7);float qc=cid.w>0.?distance(vV,cid.xyz):99.;if(abs(vC.a-.02)<.004){/* folhas: conta curta, porque são muitas umas sobre as outras */float a=max(dot(n,solV),0.);a*=smoothstep(.02,.13,a);gl_FragColor=fim(luzSolo(k,n,vV,0.)+k*(a*(a>0.?sombraPerto(vV,n)*step(0.,dot(cimaV,solV)+.05):0.)*2.9+(.5-.5*dot(n,cimaV))*.24*min(max(dot(cimaV,solV)+.06,0.),.8)),1.);return;}float m=min(vC.a*2.,1.),folha=step(.385,vC.a)*step(vC.a,.415),r=mix(.66,.36,m),pe=1.-smoothstep(18.,60.,l);

#ifndef LEVE
if(pe>0.){vec3 t=gasto(mix(.42,.9,folha),l)*pe;vec3 X=normalize(cross(n,cimaV+vec3(.31,.17,.05))),Y=cross(n,X);n=normalize(n+(X*t.r+Y*t.g)*mix(.22,1.9,folha));k*=1.+t.b*mix(.5,.3,folha);r=clamp(r+t.b*.45,.2,.95);}
#endif
r=mix(r,.24,folha);float ar=smoothstep(43.,50.,qc)*(1.-sala),po=ar*smoothstep(.35,1.,dot(n,cimaV))*.35*(1.-folha);k=mix(k,vec3(.17,.16,.15),po);m*=1.-po;r=mix(r,.9,po);
float a=max(dot(n,solV),0.),nv=max(dot(n,e),.04),dia=max(dot(cimaV,solV)+.06,0.);a*=smoothstep(.02,.13,a);float s=a>0.?sombraPerto(vV,n)*morro(vV)*step(0.,dot(cimaV,solV)+.05):0.,br=max(smoothstep(.02,.12,m),1.-smoothstep(26.,44.,l)),r2=r*r,nh=max(dot(n,normalize(solV+e)),0.),d=nh*nh*(r2*r2-1.)+1.;
vec3 f0=mix(vec3(.04),k,m),kd=k*(1.-m*.88),F=f0+(max(vec3(1.-r),f0)-f0)*mix(.28,1.,m)*pow(1.-nv,5.),c=luzSolo(kd+f0*.25,n,vV,0.)+kd*(a*s*2.9+(.5-.5*dot(n,cimaV))*.30*min(dia,.8));

#ifndef LEVE
if(br>0.){vec3 lc=c;vec3 es=f0*min(r2*r2/(3.14*d*d),mix(14.,2.6,folha))*a*s*2.2/(4.*mix(nv,1.,r2)*mix(a,1.,r2)+.05);c+=es;acesG=clamp((es-1.2)*.22,0.,.7);float up=dot(reflect(-e,n),cimaV);vec3 am=mix(vec3(.30,.29,.27)*min(dia*1.3,.9)*ar,vec3(.012,.014,.02),smoothstep(-.12-r*.3,.10+r*.5,up));if(cid.w>0.)am+=lcG*mix(.30,.62,smoothstep(-.4,.7,up));c+=F*am*(1.25-r*.7);c=mix(lc,c,br);}
#else
c+=f0*(.10+.5*max(dot(n,cimaV),0.));/* metal sem reflexo, para celular fraco */
#endif
gl_FragColor=fim(c,1.);}`, { side: T.DoubleSide });
// Versão leve das peças, sem reflexo nem desgaste
export const pecaLeve = v => { if (!!matPeca.defines?.LEVE === !!v) return; matPeca.defines = v ? { LEVE: 1 } : {}; matPeca.needsUpdate = true; };
// sol: quanto o Sol chega em cada pedra, lido da sombra do chão embaixo dela
export const matPedra = mat('attribute float sol;varying float vS;' + VPT.replace('vC=cor;', 'vC=cor;vS=sol;'), LUZ + GASTO + `varying float vS;varying vec3 vV,vN;varying vec4 vC;void main(){vec3 n=normalize(vN),k=vC.rgb;float l=length(vV),pe=1.-smoothstep(16.,50.,l);if(pe>0.){vec3 t=gasto(.31,l)*pe,g=gasto(1.3,l)*pe*smoothstep(9.,4.,l);t+=g*.6;vec3 X=normalize(cross(n,cimaV+vec3(.31,.17,.05))),Y=cross(n,X);n=normalize(n+(X*t.r+Y*t.g)*1.5);k*=1.+t.b*1.1;}k=mix(k,vec3(.165,.158,.148),smoothstep(.55,1.,dot(n,cimaV))*.4);gl_FragColor=fim(luzSolo(k,n,vV,vS*(l<200.?sombraPerto(vV,n):1.)),1.);}`);
export const matDecalque = mat(`varying vec2 vU;varying float vL;void main(){vU=uv;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);vL=length(m.xyz);gl_Position=projectionMatrix*m;}`, `varying vec2 vU;varying float vL;uniform float modo;void main(){vec2 p=vU*2.-1.;float a;if(modo<.5){float w=.62-.16*smoothstep(-.1,.5,p.y)*smoothstep(1.,.3,p.y)+.1*p.y;float d=max(abs(p.x)/w,abs(p.y)*1.02);a=smoothstep(1.,.86,d)*(.45+.4*step(.42,fract(p.y*4.6)));}else a=smoothstep(1.,.7,abs(p.x))*(.25+.4*step(.5,fract(p.y*3.+abs(p.x))));gl_FragColor=vec4(0.,0.,0.,a*.62*(1.-smoothstep(25.,60.,vL)));}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, u: { modo: { value: 0 } } });
export const matPo = mat(`attribute float vida;varying float vA;uniform float tam;void main(){vA=vida;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(tam*(1.4-vida*.6)/max(.3,-m.z),1.,90.);gl_Position=projectionMatrix*m;}`, LUZ + `varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.||vA<=0.)discard;gl_FragColor=fim(vec3(.34,.33,.31)*(.12+max(dot(cimaV,solV),0.)*2.2+farol*.15),(1.-d)*vA*.5);}`, { transparent: true, depthWrite: false, u: { tam: { value: 60 } } });
export const matFogo = mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform float tempo,forca;varying vec3 vP;void main(){float a=(1.+vP.y)*forca;a*=.8+.2*sin(tempo*70.+vP.y*20.);gl_FragColor=vec4(1.35*mix(vec3(.35,.62,1.),vec3(1.,.95,.85),a)*a,a);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, u: { forca: { value: 0 } } });
export const matLinha = mat(`varying float vY;varying vec3 vV;void main(){vY=uv.x;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, `uniform vec3 cor;uniform float tempo,expo;varying float vY;varying vec3 vV;void main(){float a=.75+.25*sin(vY*30.-tempo*6.);gl_FragColor=vec4(cor*a*1.35,1.);}`, { u: { cor: { value: new T.Color('#5fd6ff') } } });
export const matFacho = mat(`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 vU;uniform vec3 cor;uniform float forca;void main(){float x=abs(vU.x*2.-1.);gl_FragColor=vec4(cor,forca*pow(1.-vU.y,1.4)*(1.-x*x));}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, u: { cor: { value: new T.Color('#7fdcff') }, forca: { value: .5 } } });

// Boneco: cor chapada em dois tons e contorno grosso, como nos vídeos do Século Errado
export const TRACO = '#3A2B33';
export const matBoneco = mat(`attribute vec4 cor;varying vec3 vV,vN;varying vec4 vC;varying vec2 vU;
#ifdef USE_INSTANCING
attribute float cara;
#endif
uniform float poeira;void main(){vC=cor;vU=uv;vec4 p=vec4(position,1.);vec3 n=normal;if(poeira>0.)vC.rgb=mix(vC.rgb,vec3(.20,.185,.17),poeira*(.35+.5*fract(sin(dot(position.xz,vec2(91.7,47.3)))*91.5)));
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);p=instanceMatrix*p;n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
#endif
#ifdef USE_INSTANCING
vU=vec2((uv.x+cara)*.25,uv.y);
#endif
#ifdef USE_INSTANCING_COLOR
if(cor.a>.3&&cor.a<.4)vC.rgb=instanceColor*cor.rgb;
#endif
vN=normalMatrix*n;vec4 m=modelViewMatrix*p;vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `uniform sampler2D rosto;uniform float temRosto,solido,tempo,real;uniform vec3 traje;varying vec3 vV,vN;varying vec4 vC;varying vec2 vU;void main(){vec3 n=normalize(vN),k=vC.a>.3&&vC.a<.4&&real<.5&&traje.r>=0.?traje:vC.rgb;if(temRosto>.5){vec4 r=texture(rosto,vU);k=mix(k,pow(r.rgb,vec3(2.2)),r.a);}float s=sombraPerto(vV,n)*morro(vV)*step(-.02,dot(cimaV,solV)),a=dot(n,solV)*.5+.5,t=smoothstep(.46,.54,a)*.75+smoothstep(.78,.86,a)*.12;float dia=max(dot(cimaV,solV)+.15,0.);vec3 c=k*(.13+.25*min(dia*3.,1.)+.95*t*s);if(cid.w>0.){vec3 q=luzCid(vV);float w=smoothstep(.40,.48,dot(n,normalize(cimaV+vec3(.25,.1,.55)))*.5+.5);c+=k*min(q*1.45,vec3(.95))*(.5+.5*w)*(1.-.5*t*s);}c+=k*pow(1.-max(dot(n,-normalize(vV)),0.),3.)*.22*min(dia*3.,1.);if(vC.a>.6)c=k*1.35;if(real>.5){vec3 e=-normalize(vV);float q=max(dot(n,solV),0.);k=mix(vec3(dot(k,vec3(.3,.55,.15))),k,.78);vec3 h=normalize(solV+e);c=vC.a>.6?k*3.:luzSolo(k,n,vV,0.)+k*(q*s*2.9+(.5-.5*dot(n,cimaV))*.2*min(dia,.8))+vec3(.35)*pow(max(dot(n,h),0.),34.)*s*q+vec3(.10)*pow(1.-max(dot(n,e),0.),4.)*min(dia*2.,1.);c=pow(fim(c,1.).rgb,vec3(2.2));}if(solido<1.){float q=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453),l=step(.5,fract(gl_FragCoord.y*.09-tempo*1.7));if(q>.42+solido*.6)discard;c=mix(vec3(.16,.62,1.)*(.35+dot(k,vec3(.4))+l*.25+pow(1.-abs(n.z),2.)),c,solido*solido);}vec3 l=vec3(0.);if(farol>0.)l=k*.22;c=pow(min(c+l,vec3(1.)),vec3(.4545));gl_FragColor=vec4(c,1.);}`, { u: { rosto: { value: null }, temRosto: { value: 0 }, solido: { value: 1 }, poeira: { value: 0 }, real: { value: 0 }, traje: { value: new T.Vector3(-1, 0, 0) } } });
// O mesmo material sem desenho: para objetos, bichos e coisas do mundo
export const matReal = matBoneco.clone(); matReal.uniforms = { ...matBoneco.uniforms, real: { value: 1 } };
export const matTraco = mat(`uniform float esp;attribute vec4 cor;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);p=instanceMatrix*p;n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
#endif
vec4 m=modelViewMatrix*p;n=normalize(normalMatrix*n);m.xyz+=n*esp*max(1.,-m.z*.16);gl_Position=projectionMatrix*m;}`, `uniform vec3 cor2;uniform float solido;void main(){if(solido<1.&&fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453)>.1+solido*.9)discard;gl_FragColor=vec4(mix(vec3(.3,.8,1.),cor2,solido),1.);}`, { side: T.BackSide, u: { esp: { value: .02 }, solido: { value: 1 }, cor2: { value: new T.Color(TRACO).convertLinearToSRGB() } } });
export const matVisor = mat(`varying vec3 vV,vN;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);p=instanceMatrix*p;n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
#endif
vN=normalMatrix*n;vec4 m=modelViewMatrix*p;vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `uniform vec3 cor2;uniform float some;varying vec3 vV,vN;void main(){vec3 n=normalize(vN),e=-normalize(vV);float f=max(dot(n,e),0.),b=smoothstep(.40,.34,f);vec3 h=normalize(solV+e);float s=smoothstep(.985,.992,dot(n,h));float r=smoothstep(.05,.0,abs(f-.62))*smoothstep(.25,.6,dot(n,normalize(vec3(-.6,.62,.5))))*.75;float a=max(max(b,.045),max(s,r));vec3 c=mix(mix(vec3(.62,.82,.95),vec3(1.),max(s,r)),cor2,b*(1.-s));gl_FragColor=vec4(c,a*some);}`, { transparent: true, depthWrite: false, u: { some: { value: 1 }, cor2: { value: new T.Color(TRACO).convertLinearToSRGB() } } });
// Sombra macia embaixo dos pés: prende o boneco no chão onde o Sol não chega
export const matPe = mat(`varying vec2 vU;void main(){vU=uv*2.-1.;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 m=modelViewMatrix*p;m.xyz*=1.-.02/max(.5,length(m.xyz));gl_Position=projectionMatrix*m;}`, `uniform float forca;varying vec2 vU;void main(){float d=length(vU);if(d>1.)discard;gl_FragColor=vec4(0.,0.,0.,pow(1.-d,1.5)*forca);}`, { transparent: true, depthWrite: false, u: { forca: { value: .62 } } });
// Cidade: letreiros acesos, vidro e o halo dos postes
export const matPlaca = mat(`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform sampler2D letras;varying vec2 vU;void main(){vec3 k=texture(letras,vU).rgb;gl_FragColor=vec4(k*(1.+.35*smoothstep(.45,.9,dot(k,vec3(.33)))),1.);}`, { u: { letras: { value: null } } });
export const matVidro = mat(`varying vec3 vV,vN;void main(){vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `varying vec3 vV,vN;void main(){vec3 n=normalize(vN),e=-normalize(vV);if(dot(n,e)<0.)n=-n;float f=pow(1.-dot(n,e),3.),s=pow(max(dot(n,normalize(solV+e)),0.),260.);/* o vidro reflete o chão claro embaixo e o céu preto em cima */float up=dot(reflect(-e,n),cimaV);vec3 am=mix(vec3(.60,.58,.55)*clamp(dot(cimaV,solV)*3.+.12,.05,1.),vec3(.03,.045,.08),smoothstep(-.10,.06,up));if(cid.w>0.)am+=vec3(.30,.36,.42)*cid.w*.6;gl_FragColor=vec4(mix(am,vec3(1.7,1.65,1.55),s),clamp(.045+f*.5+s*.8,0.,.88));}`, { transparent: true, depthWrite: false, side: T.DoubleSide });
export const matHalo = mat(`attribute float forca;varying float vF;uniform float tam;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;vF=forca*smoothstep(1.5,9.,d)*smoothstep(1500.,500.,d);gl_PointSize=clamp(tam*(1.+forca)/max(1.,d),2.,120.);m.xyz*=1.-.5/max(1.,d);gl_Position=projectionMatrix*m;}`, `varying float vF;void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;gl_FragColor=vec4(vec3(1.,.87,.68)*(pow(1.-d,2.8)*.46*vF),1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, u: { tam: { value: 600 } } });
// Mancha de solo colorido, com borda irregular
export const matMancha = mat(`varying vec2 vU;varying vec3 vV,vN;void main(){vU=uv*2.-1.;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `uniform sampler2D solo;varying vec2 vU;varying vec3 vV,vN;void main(){vec3 s=texture(solo,vU*1.3).rgb,q=texture(solo,vU*.35+.3).rgb;float a=smoothstep(.95,.35,length(vU)+(q.b-.5)*.9+(s.b-.5)*.4);vec3 n=normalize(vN+mat3(viewMatrix)*vec3(s.rg-.5,0.)*.8);gl_FragColor=fim(luzSolo(mix(vec3(.23,.062,.010),vec3(.30,.105,.022),s.b),n,vV,sombraPerto(vV,n)),a*.93);}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
export const matSombra = new T.ShaderMaterial({ vertexShader: `void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.5, polygonOffsetUnits: 2 }); // empurra a sombra em piso rente ao Sol, que ficava listrado

export const matCeu = mat(`varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,1.,1.);}`, `
uniform mat4 invP;uniform mat3 rot;uniform vec3 sol,terraD;uniform sampler2D terra;uniform float expo,tempo,brilho;varying vec2 vP;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float estrela(vec3 d,float g,float q){vec3 a=abs(d);vec2 p=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z;float s=a.x>a.y&&a.x>a.z?sign(d.x):a.y>a.z?2.*sign(d.y):3.*sign(d.z);p*=g;vec2 i=floor(p),f=fract(p)-.5;vec3 c=vec3(i,s*7.+g);float r=h(c);if(r>q)return 0.;vec2 o=vec2(h(c+3.),h(c+5.))*.7-.35;float w=min(length(fwidth(p)),.3)*.8;return smoothstep(w,0.,length(f-o))*pow(h(c+9.),3.);}
void main(){vec4 q=invP*vec4(vP,1.,1.);vec3 d=normalize(rot*(q.xyz/q.w)),c=vec3(0.);
c+=estrela(d,46.,.10)*vec3(1.,.95,.88)*1.3+estrela(d,120.,.10)*vec3(.8,.88,1.)*.55+estrela(d,17.,.06)*vec3(1.,.9,.8)*2.2;float m=dot(d,normalize(vec3(.35,.62,-.7)));float v=exp(-m*m*16.)*(.35+.9*no(d*5.)*no(d*11.+3.));c+=vec3(.55,.6,.8)*v*v*.10;c*=brilho;
float s=dot(d,sol),z=acos(clamp(s,-1.,1.));c+=vec3(1.,.97,.92)*(smoothstep(.0062,.0050,z)*30.+.9*exp(-z*38.)+.16*exp(-z*7.));
// Terra: fica sempre no mesmo ponto do céu, porque a Lua mostra sempre a mesma face
float R=.030;vec3 E=terraD,X=normalize(cross(vec3(0.,1.,0.),E)),Y=cross(E,X);float t=dot(d,E);if(t>cos(R*1.3)){vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);float r2=dot(p,p);vec3 L=vec3(dot(sol,X),dot(sol,Y),-dot(sol,E));if(r2<1.){vec3 n=vec3(p,sqrt(1.-r2));float lo=atan(n.x,n.z)+tempo*.004-.9,la=asin(n.y);vec3 k=pow(texture2D(terra,vec2(fract(lo*.15915+.5),la*.31831+.5)).rgb,vec3(2.2));vec3 g=vec3(cos(la)*sin(lo),n.y,cos(la)*cos(lo));float nu=smoothstep(.46,.72,no(g*3.+no(g*6.)*1.4)*.62+no(g*13.)*.3);k=mix(k*1.3+vec3(.0,.004,.02),vec3(.85),nu*.9);float a=max(dot(n,L),0.);c=k*(a*2.2+.004)+vec3(.25,.5,1.)*pow(1.-n.z,2.5)*a*1.4;}else c+=vec3(.25,.5,1.)*exp(-(sqrt(r2)-1.)*16.)*max(dot(normalize(vec3(p,.25)),L),0.)*.8;}
c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545))+vec3(1.,.96,.9)*smoothstep(.0066,.0052,z),1.);}`, { depthWrite: false, u: { invP: { value: new T.Matrix4() }, rot: { value: new T.Matrix3() }, brilho: { value: 1 } } });

export async function imagem(url, max, cinza, rep) { const i = new Image(); i.src = url; await i.decode(); let f = i; if (i.width > max) { f = document.createElement('canvas'); f.width = max; f.height = i.height * max / i.width; f.getContext('2d').drawImage(i, 0, 0, max, f.height); } const t = new T.Texture(f); if (cinza) { t.format = T.RedFormat; t.internalFormat = 'R8'; } t.wrapS = T.RepeatWrapping; if (rep) t.wrapT = T.RepeatWrapping; if (rep) t.anisotropy = rep; t.flipY = !rep; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
