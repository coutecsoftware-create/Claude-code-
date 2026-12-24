// Luz, solo, céu e materiais. Tudo é calculado no espaço da câmera, porque números do tamanho da Lua não cabem na precisão da placa de vídeo.
import * as T from 'three';
import { acaso } from './esfera.js';
export const U = { sol: { value: new T.Vector3(1, 0, 0) }, solV: { value: new T.Vector3() }, cimaV: { value: new T.Vector3() }, msv: { value: new T.Matrix4() }, mapaS: { value: null }, temS: { value: 0 }, expo: { value: 1 }, tempo: { value: 0 }, foto: { value: null }, solo: { value: null }, terra: { value: null }, farolP: { value: new T.Vector3() }, farolD: { value: new T.Vector3(0, 0, -1) }, farol: { value: 0 }, alcance: { value: 30 } };
const LUZ = `
uniform vec3 solV,cimaV,farolP,farolD;uniform mat4 msv;uniform highp sampler2D mapaS;uniform float temS,expo,farol,alcance;
float sombraPerto(vec3 v,vec3 n){if(temS<.5)return 1.;vec4 q=msv*vec4(v+n*.025,1.);vec3 s=q.xyz*.5+.5;vec2 b=abs(q.xy);float f=smoothstep(.8,1.,max(b.x,b.y));if(f>=1.||s.z>1.)return 1.;float r=0.,z=s.z-.0006;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*.00085;r+=step(z,texture(mapaS,s.xy+o).r);}return mix(r/9.,1.,f);}
// O solo da Lua devolve a luz para o lado de onde ela veio: por isso a Lua cheia parece um disco chato e o chão brilha em volta da sua sombra.
vec3 luzSolo(vec3 k,vec3 n,vec3 v,float s){vec3 e=-normalize(v);float a=max(dot(n,solV),0.),b=max(dot(n,e),.0),g=dot(solV,e),ls=a/(a+b+.08)*1.35,o=1.+.55*exp((g-1.)*9.);vec3 c=k*(mix(a*1.15,ls,.5)*o*s*3.1+vec3(.020,.023,.029)*(1.+.5*dot(n,cimaV)));
if(farol>0.){vec3 d=v-farolP;float l=length(d);d/=l;c+=k*farol*smoothstep(.80,.95,dot(d,farolD))*max(dot(n,-d),0.)*vec3(1.,.95,.86)*26./(4.+l*l*.35);}return c;}
vec4 fim(vec3 c,float a){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));return vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,a);}
`;
const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...(o.u || {}) }, vertexShader: vs, fragmentShader: 'precision highp float;' + fs, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'u')) });

export const matChao = mat(`
uniform vec3 centro,eu,ev;uniform vec4 orig;uniform vec2 troca;attribute vec4 nor,nop;attribute vec2 ext;varying vec3 vV,vN,vD,vU,vW;varying vec4 vT;varying vec2 vS;
void main(){float k=smoothstep(troca.x,troca.y,length((modelViewMatrix*vec4(position,1.)).xyz));vec3 g=centro+position,p=position+normalize(g)*ext.x*k;vec4 m=modelViewMatrix*vec4(p,1.);vV=m.xyz;vec4 q=mix(nor,nop,k);mat3 w=mat3(viewMatrix);vN=w*q.xyz;vU=w*eu;vW=w*ev;vS=vec2(q.w,ext.y);vD=g/1737400.;vec2 l=vec2(dot(position,eu),dot(position,ev));vT=vec4(orig.xy+l,orig.zw+l);gl_Position=projectionMatrix*m;}`, LUZ + `
uniform sampler2D foto,solo;varying vec3 vV,vN,vD,vU,vW;varying vec4 vT;varying vec2 vS;
vec4 camada(float k){float t=2.*pow(4.,k);vec2 p=k<2.5?vT.xy:vT.zw;bool z=mod(k,2.)>.5;if(z)p=vec2(p.y,-p.x);vec4 s=texture(solo,p/t);vec2 d=(s.rg-.5)*4.;if(z)d=vec2(-d.y,d.x);return vec4(d,s.ba);}
void main(){vec3 n=normalize(vN),d=normalize(vD);float l=length(vV);
vec2 a=vec2(atan(-d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);float a2=fract(a.x+.5)-.5;vec2 b=vec2(fwidth(a.x)<=fwidth(a2)+1e-6?a.x:a2,a.y);float f=texture(foto,b).r;
float e=clamp(log2(max(l*.30,2.)*.5)*.5,0.,6.),k=floor(e),r=e-k;vec4 s=mix(camada(k),camada(min(k+1.,6.)),smoothstep(.15,.85,r));if(l<16.)s=mix(s,(s+camada(0.))*vec4(.8,.8,.5,.5),1.-smoothstep(5.,16.,l));float longe=1.-smoothstep(3e4,1.6e5,l);
vec3 tu=normalize(vU-n*dot(n,vU)),tv=normalize(vW-n*dot(n,vW));vec3 m=normalize(n-(tu*s.x+tv*s.y)*.85*longe);
float g=pow(f,2.1)*.46;g*=1.+vS.y*.45;g*=mix(1.,.72+s.w*.56,longe);vec3 c=g*mix(vec3(1.05,1.,.93),vec3(1.,1.,1.),smoothstep(.1,.35,g));
float z=smoothstep(.0,1.,vS.x);if(l<60.)z*=sombraPerto(vV,n);c=luzSolo(c,m,vV,z*smoothstep(-.06,.05,dot(n,solV)));gl_FragColor=fim(c,1.);}`, { u: { centro: { value: new T.Vector3() }, eu: { value: new T.Vector3() }, ev: { value: new T.Vector3() }, orig: { value: new T.Vector4() }, troca: { value: new T.Vector2(1, 2) } } });

const VP = `varying vec3 vV,vN;varying vec4 vC;attribute vec4 cor;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
#endif
vC=cor;
#ifdef USE_INSTANCING_COLOR
vC.rgb*=instanceColor;
#endif
vN=normalMatrix*n;vec4 m=modelViewMatrix*p;vV=m.xyz;gl_Position=projectionMatrix*m;}`;
// Peças: cor.a até .5 é brilho de metal; acima disso, luz própria
export const matPeca = mat(VP, LUZ + `varying vec3 vV,vN;varying vec4 vC;void main(){vec3 n=normalize(vN),e=-normalize(vV);if(!gl_FrontFacing)n=-n;float a=max(dot(n,solV),0.),s=sombraPerto(vV,n)*step(0.,dot(cimaV,solV)+.05),b=min(vC.a*2.,1.),h=pow(max(dot(n,normalize(solV+e)),0.),mix(12.,90.,b));vec3 k=vC.rgb,c=luzSolo(k,n,vV,0.)+k*(a*s*2.9+(.5-.5*dot(n,cimaV))*.16*max(dot(cimaV,solV)+.1,0.)*2.);if(vC.a<=.5)c+=mix(vec3(.25),k*3.,b)*h*s*b*2.2;else c=k*(vC.a-.5)*7.;gl_FragColor=fim(c,1.);}`, { side: T.DoubleSide });
export const matPedra = mat(VP, LUZ + `varying vec3 vV,vN;varying vec4 vC;void main(){vec3 n=normalize(vN);float l=length(vV);gl_FragColor=fim(luzSolo(vC.rgb,n,vV,l<60.?sombraPerto(vV,n):1.),1.);}`);
export const matDecalque = mat(`varying vec2 vU;varying float vL;void main(){vU=uv;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);vL=length(m.xyz);gl_Position=projectionMatrix*m;}`, `varying vec2 vU;varying float vL;uniform float modo;void main(){vec2 p=vU*2.-1.;float a;if(modo<.5){float w=.62-.16*smoothstep(-.1,.5,p.y)*smoothstep(1.,.3,p.y)+.1*p.y;float d=max(abs(p.x)/w,abs(p.y)*1.02);a=smoothstep(1.,.86,d)*(.45+.4*step(.42,fract(p.y*4.6)));}else a=smoothstep(1.,.7,abs(p.x))*(.25+.4*step(.5,fract(p.y*3.+abs(p.x))));gl_FragColor=vec4(0.,0.,0.,a*.62*(1.-smoothstep(25.,60.,vL)));}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, u: { modo: { value: 0 } } });
export const matPo = mat(`attribute float vida;varying float vA;uniform float tam;void main(){vA=vida;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(tam*(1.4-vida*.6)/max(.3,-m.z),1.,90.);gl_Position=projectionMatrix*m;}`, LUZ + `varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.||vA<=0.)discard;gl_FragColor=fim(vec3(.34,.33,.31)*(.12+max(dot(cimaV,solV),0.)*2.2+farol*.15),(1.-d)*vA*.5);}`, { transparent: true, depthWrite: false, u: { tam: { value: 60 } } });
export const matFogo = mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform float tempo,forca;varying vec3 vP;void main(){float a=(1.+vP.y)*forca;a*=.8+.2*sin(tempo*70.+vP.y*20.);gl_FragColor=vec4(mix(vec3(.35,.62,1.),vec3(1.,.95,.85),a)*a,a);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, u: { forca: { value: 0 } } });
export const matLinha = mat(`varying float vY;varying vec3 vV;void main(){vY=uv.x;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, `uniform vec3 cor;uniform float tempo,expo;varying float vY;varying vec3 vV;void main(){float a=.75+.25*sin(vY*30.-tempo*6.);gl_FragColor=vec4(cor*a,1.);}`, { u: { cor: { value: new T.Color('#5fd6ff') } } });
export const matFacho = mat(`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 vU;uniform vec3 cor;uniform float forca;void main(){float x=abs(vU.x*2.-1.);gl_FragColor=vec4(cor,forca*(.08+.7*vU.y*vU.y));}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, u: { cor: { value: new T.Color('#7fdcff') }, forca: { value: .5 } } });

// Boneco: cor chapada em dois tons e contorno grosso, como nos vídeos do Século Errado
export const TRACO = '#3A2B33';
export const matBoneco = mat(`attribute vec4 cor;varying vec3 vV,vN;varying vec4 vC;varying vec2 vU;void main(){vC=cor;vU=uv;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `uniform sampler2D rosto;uniform float temRosto;varying vec3 vV,vN;varying vec4 vC;varying vec2 vU;void main(){vec3 n=normalize(vN),k=vC.rgb;if(temRosto>.5){vec4 r=texture(rosto,vU);k=mix(k,pow(r.rgb,vec3(2.2)),r.a);}float s=sombraPerto(vV,n)*step(-.02,dot(cimaV,solV)),a=dot(n,solV)*.5+.5,t=smoothstep(.46,.54,a)*.75+smoothstep(.78,.86,a)*.12;float dia=max(dot(cimaV,solV)+.15,0.);vec3 c=k*(.13+.25*min(dia*3.,1.)+.95*t*s);if(vC.a>.6)c=k*1.35;vec3 l=vec3(0.);if(farol>0.)l=k*.22;c=pow(min(c+l,vec3(1.)),vec3(.4545));gl_FragColor=vec4(c,1.);}`, { u: { rosto: { value: null }, temRosto: { value: 0 } } });
export const matTraco = mat(`uniform float esp;attribute vec4 cor;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);m.xyz+=n*esp*max(1.,-m.z*.16);gl_Position=projectionMatrix*m;}`, `uniform vec3 cor2;void main(){gl_FragColor=vec4(cor2,1.);}`, { side: T.BackSide, u: { esp: { value: .02 }, cor2: { value: new T.Color(TRACO).convertLinearToSRGB() } } });
export const matVisor = mat(`varying vec3 vV,vN;void main(){vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=m.xyz;gl_Position=projectionMatrix*m;}`, LUZ + `uniform vec3 cor2;varying vec3 vV,vN;void main(){vec3 n=normalize(vN),e=-normalize(vV);float f=max(dot(n,e),0.),b=smoothstep(.40,.34,f);vec3 h=normalize(solV+e);float s=smoothstep(.985,.992,dot(n,h));float r=smoothstep(.05,.0,abs(f-.62))*smoothstep(.25,.6,dot(n,normalize(vec3(-.6,.62,.5))))*.75;float a=max(max(b,.045),max(s,r));vec3 c=mix(mix(vec3(.62,.82,.95),vec3(1.),max(s,r)),cor2,b*(1.-s));gl_FragColor=vec4(c,a);}`, { transparent: true, depthWrite: false, u: { cor2: { value: new T.Color(TRACO).convertLinearToSRGB() } } });
export const matSombra = new T.ShaderMaterial({ vertexShader: `void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide });

export const matCeu = mat(`varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,1.,1.);}`, `
uniform mat4 invP;uniform mat3 rot;uniform vec3 sol;uniform sampler2D terra;uniform float expo,tempo,brilho;varying vec2 vP;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float estrela(vec3 d,float g,float q){vec3 a=abs(d);vec2 p=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z;float s=a.x>a.y&&a.x>a.z?sign(d.x):a.y>a.z?2.*sign(d.y):3.*sign(d.z);p*=g;vec2 i=floor(p),f=fract(p)-.5;vec3 c=vec3(i,s*7.+g);float r=h(c);if(r>q)return 0.;vec2 o=vec2(h(c+3.),h(c+5.))*.7-.35;float w=min(length(fwidth(p)),.3)*.8;return smoothstep(w,0.,length(f-o))*pow(h(c+9.),3.);}
void main(){vec4 q=invP*vec4(vP,1.,1.);vec3 d=normalize(rot*(q.xyz/q.w)),c=vec3(0.);
c+=estrela(d,46.,.10)*vec3(1.,.95,.88)*1.3+estrela(d,120.,.10)*vec3(.8,.88,1.)*.55+estrela(d,17.,.06)*vec3(1.,.9,.8)*2.2;float m=dot(d,normalize(vec3(.35,.62,-.7)));float v=exp(-m*m*16.)*(.35+.9*no(d*5.)*no(d*11.+3.));c+=vec3(.55,.6,.8)*v*v*.10;c*=brilho;
float s=dot(d,sol),z=acos(clamp(s,-1.,1.));c+=vec3(1.,.97,.92)*(smoothstep(.0062,.0050,z)*30.+.9*exp(-z*38.)+.16*exp(-z*7.));
// Terra: fica sempre no mesmo ponto do céu, porque a Lua mostra sempre a mesma face
float R=.030;vec3 E=vec3(1.,0.,0.);float t=dot(d,E);if(t>cos(R*1.3)){vec2 p=vec2(-d.z,d.y)/sin(R);float r2=dot(p,p);vec3 L=vec3(-sol.z,sol.y,-sol.x);if(r2<1.){vec3 n=vec3(p,sqrt(1.-r2));float lo=atan(n.x,n.z)+tempo*.004-.9,la=asin(n.y);vec3 k=pow(texture2D(terra,vec2(fract(lo*.15915+.5),la*.31831+.5)).rgb,vec3(2.2));vec3 g=vec3(cos(la)*sin(lo),n.y,cos(la)*cos(lo));float nu=smoothstep(.46,.72,no(g*3.+no(g*6.)*1.4)*.62+no(g*13.)*.3);k=mix(k*1.3+vec3(.0,.004,.02),vec3(.85),nu*.9);float a=max(dot(n,L),0.);c=k*(a*2.2+.004)+vec3(.25,.5,1.)*pow(1.-n.z,2.5)*a*1.4;}else c+=vec3(.25,.5,1.)*exp(-(sqrt(r2)-1.)*16.)*max(dot(normalize(vec3(p,.25)),L),0.)*.8;}
c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`, { depthTest: false, depthWrite: false, u: { invP: { value: new T.Matrix4() }, rot: { value: new T.Matrix3() }, brilho: { value: 1 } } });

// Solo em ladrilho: crateras de todos os tamanhos, grãos e pedrinhas. rg = inclinação, b = altura, a = tom.
export function ladrilho(S = 512) {
  const Hh = new Float32Array(S * S), tom = new Float32Array(S * S), r = k => acaso(k, 7, 3, 1); let k = 1; const M = S - 1;
  const no = (per, sd) => (x, y) => { const X = x / S * per, Y = y / S * per, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, g = (a, b) => acaso((a + per) % per, (b + per) % per, sd, 5), f = t => t * t * (3 - 2 * t), U = f(u), V = f(v); return (g(i, j) * (1 - U) + g(i + 1, j) * U) * (1 - V) + (g(i, j + 1) * (1 - U) + g(i + 1, j + 1) * U) * V - .5; };
  for (const [p, a] of [[4, .9], [9, .55], [19, .35], [40, .24], [85, .17], [170, .11], [330, .06]]) { const f = no(p, p); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = f(x, y); Hh[y * S + x] += v * a * 3.1; tom[y * S + x] += v * a * .32; } }
  for (let q = 0; q < 900; q++) { const R = Math.min(46, 2.6 / Math.pow(1 - r(k++) * .996, .52)), X = r(k++) * S, Y = r(k++) * S, g = .15 + .85 * r(k++) ** 2, w = Math.ceil(R * 1.9); for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { const d = Math.hypot(x, y) / R; if (d > 1.9) continue; const o = ((Y + y | 0) & M) * S + ((X + x | 0) & M), b = R * .10 * g, f = R * .30 * g; Hh[o] += d < 1 ? -f + (f + b) * d ** 2.2 : b * (1 / d ** 3 - .146) / .854; } }
  for (let q = 0; q < 1500; q++) { const R = .8 + 2.2 * r(k++) ** 5, X = r(k++) * S, Y = r(k++) * S, t = r(k++) * .5 - .1, w = Math.ceil(R); for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { const d = (x * x + y * y) / R / R; if (d < 1) { const o = ((Y + y | 0) & M) * S + ((X + x | 0) & M); Hh[o] += Math.sqrt(1 - d) * R * .7; tom[o] += t; } } }
  const D = new Uint8Array(S * S * 4), c = v => Math.max(0, Math.min(255, v * 255)); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, i = o * 4; D[i] = c(.5 + (Hh[y * S + (x + 1 & M)] - Hh[y * S + (x - 1 & M)]) / 2 / 4); D[i + 1] = c(.5 + (Hh[(y + 1 & M) * S + x] - Hh[(y - 1 & M) * S + x]) / 2 / 4); D[i + 2] = c(.5 + Hh[o] * .04); D[i + 3] = c(.5 + tom[o]); }
  const t = new T.DataTexture(D, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export async function imagem(url, max, cinza) { const i = new Image(); i.src = url; await i.decode(); let f = i; if (i.width > max) { f = document.createElement('canvas'); f.width = max; f.height = max / 2; f.getContext('2d').drawImage(i, 0, 0, max, max / 2); } const t = new T.Texture(f); if (cinza) { t.format = T.RedFormat; t.internalFormat = 'R8'; } t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }
