// A lente da câmera: tudo é pintado num quadro intermediário e passa por aqui antes de ir para a tela.
// Sombra de contato (SSAO), brilho das luzes (bloom), reflexos do Sol na lente, nitidez e tratamento de cor.
// O quadro guarda a cor pela metade, em 10 bits: de 0 a .5 é a cor normal e acima disso é luz que transborda.
import * as T from 'three';
const TRI = new T.BufferGeometry(); TRI.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const V = { value: null }, faz = (fs, u, vs) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: vs || 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;varying vec2 u;' + fs });
const alvo = (o = {}) => { const a = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, format: T.RGBAFormat, type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', ...o }); return a; };
const NB = 5;
export class Lentes {
  constructor(ren) {
    this.ren = ren; this.cena = new T.Scene(); this.cena.matrixWorldAutoUpdate = false; this.cam = new T.Camera(); this.tri = new T.Mesh(TRI); this.tri.frustumCulled = false; this.cena.add(this.tri); this.ao = true; this.brilho = true; this.w = this.h = 0;
    this.quadro = alvo({ depthBuffer: true, samples: 4 }); const d = this.quadro.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); d.minFilter = d.magFilter = T.NearestFilter;
    this.B = Array.from({ length: NB }, () => alvo()); this.S = Array.from({ length: NB - 1 }, () => alvo()); const R8 = { type: T.UnsignedByteType, internalFormat: null }; this.A = alvo(R8); this.A2 = alvo(R8);
    const px = () => ({ value: new T.Vector2() });
    this.mClaro = faz(`uniform sampler2D t;uniform vec2 px;vec3 p(vec2 o){vec3 c=texture(t,u+o*px).rgb*2.;float m=max(c.r,max(c.g,c.b));return max(c-1.,0.)*1.15+c*smoothstep(.80,1.05,m)*.02;}void main(){gl_FragColor=vec4((p(vec2(-1.,-1.))+p(vec2(1.,-1.))+p(vec2(-1.,1.))+p(vec2(1.,1.)))*.25,1.);}`, { t: { value: null }, px: px() });
    this.mDesce = faz(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture(t,u).rgb*4.;c+=texture(t,u+px).rgb+texture(t,u-px).rgb+texture(t,u+vec2(px.x,-px.y)).rgb+texture(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c*.125,1.);}`, { t: { value: null }, px: px() });
    this.mSobe = faz(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=texture(t,u+vec2(-px.x*2.,0.)).rgb+texture(t,u+vec2(px.x*2.,0.)).rgb+texture(t,u+vec2(0.,px.y*2.)).rgb+texture(t,u+vec2(0.,-px.y*2.)).rgb+(texture(t,u+px).rgb+texture(t,u-px).rgb+texture(t,u+vec2(px.x,-px.y)).rgb+texture(t,u+vec2(-px.x,px.y)).rgb)*2.;gl_FragColor=vec4(texture(b,u).rgb+c*k/12.,1.);}`, { t: { value: null }, b: { value: null }, px: px(), k: { value: .8 } });
    // Sombra de contato: quanto do redor de cada ponto está tapado por coisas a menos de 70 cm
    const Z = `uniform highp sampler2D z;uniform vec4 lim;uniform vec4 P;float fundo(vec2 q){float d=textureLod(z,q,0.).r/lim.z;if(d>=1.)return 1e6;return lim.x*lim.y/(lim.y-d*(lim.y-lim.x));}`; this.uZ = { z: { value: d }, lim: { value: new T.Vector4() }, P: { value: new T.Vector4() } };
    this.mAO = faz(Z + `uniform vec2 px;vec3 onde(vec2 q){q=(floor(q/px)+.5)*px;/* no centro do ponto lido, senão o chão plano ganha faixas */float d=fundo(q);return vec3((q*2.-1.+P.zw)*d/P.xy,-d);}
void main(){vec2 u=(floor(gl_FragCoord.xy)*2.+.5)*px;vec3 p=onde(u);float l=-p.z;if(l>70.){gl_FragColor=vec4(1.);return;}vec3 a=onde(u+vec2(px.x,0.))-p,b=p-onde(u-vec2(px.x,0.)),c=onde(u+vec2(0.,px.y))-p,d=p-onde(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float R=.7,r=min(R*P.y*.5/l,.16),g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,o=0.;float as=px.x/px.y;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,w=g+float(i)*2.4;vec2 q=u+vec2(cos(w)*as,sin(w))*r*f;vec3 v=onde(q)-p;float vv=dot(v,v),vn=dot(v,n)-.012-l*.0022,t=max(1.-vv/(R*R),0.);o+=t*t*max(vn,0.)/(sqrt(vv)+.02);}
gl_FragColor=vec4(vec3(clamp(1.-o*.30,0.,1.)),1.);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),smoothstep(35.,70.,l));}`, { ...this.uZ, px: px() });
    this.mLimpa = faz(Z + `uniform sampler2D t;uniform vec2 px;void main(){float c=fundo(u),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(x,y)+.5)*px;float k=max(0.,1.-abs(fundo(q)-c)/(.05+c*.03))+1e-4;s+=texture(t,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`, { ...this.uZ, t: { value: null }, px: px() });
    this.mFim = faz(`uniform sampler2D t,b,b2,ao;uniform vec2 px;uniform float temB,temA,tempo,nit,sat;uniform vec2 sol;varying float solF;
void main(){vec3 c=texture(t,u).rgb*2.,n=texture(t,u+vec2(0.,px.y)).rgb*2.,s=texture(t,u-vec2(0.,px.y)).rgb*2.,e=texture(t,u+vec2(px.x,0.)).rgb*2.,o=texture(t,u-vec2(px.x,0.)).rgb*2.;
/* nitidez que respeita as bordas: forte no miolo, fraca onde já há contraste */vec3 mi=min(c,min(min(n,s),min(e,o))),ma=max(c,max(max(n,s),max(e,o)));float a=sqrt(clamp(min(mi.g,1.-min(ma.g,1.))/max(ma.g,.001),0.,1.))*nit;c=clamp((c-(n+s+e+o)*a)/(1.-4.*a),mi*.9,ma);
float y=dot(c,vec3(.3,.59,.11));if(temA>.5){float q=texture(ao,u).r;q=mix(q,1.,smoothstep(.62,1.,y)*.55);c*=mix(vec3(q),vec3(1.),vec3(.0,.02,.05)*(1.-q));}
if(temB>.5){vec3 g=texture(b,u).rgb;/* a luz da lente soma sem estourar */c=c+g*1.7*(1.-min(c,1.)*.55);
if(solF>0.){vec2 m=u*2.-1.;vec3 f=vec3(0.);f+=texture(b2,.5-m*.30).rgb*vec3(.55,.75,1.)*.5;f+=texture(b2,.5-m*.62).rgb*vec3(1.,.72,.45)*.35;f+=texture(b2,.5+m*.36).rgb*vec3(.6,1.,.8)*.22;vec2 d=(u-sol)*vec2(px.y/px.x,1.);float r=length(d),k=atan(d.y,d.x);f+=vec3(1.,.95,.88)*solF*(pow(abs(cos(k*3.+.4)),90.)*.34*exp(-r*7.)+exp(-abs(d.y)*150.)*exp(-abs(d.x)*3.6)*vec3(.35,.55,.9)*.30);c+=f*smoothstep(1.7,.2,length(m));}}
/* cor de filme: sombras um pouco frias, claros um pouco quentes, contraste no meio */c=min(c,1.);y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.965,.99,1.045),vec3(1.018,1.,.972),smoothstep(.05,.75,y));
vec2 v=(u-.5)*vec2(1.,.92);c*=1.-smoothstep(.10,.62,dot(v,v)*1.35)*.42;float g=fract(sin(dot(gl_FragCoord.xy+fract(tempo)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*(.010+.016*(1.-y)*smoothstep(0.,.12,y));gl_FragColor=vec4(c,1.);}`, { t: { value: this.quadro.texture }, b: { value: this.S[0].texture }, b2: { value: this.S[1].texture }, ao: { value: this.A2.texture }, px: px(), temB: { value: 1 }, temA: { value: 1 }, tempo: { value: 0 }, nit: { value: .1 }, sat: { value: 1.06 }, sol: { value: new T.Vector2() }, solV0: { value: 0 } }, `uniform sampler2D t;uniform vec2 sol;uniform float solV0;varying vec2 u;varying float solF;void main(){u=position.xy*.5+.5;float v=0.;for(int i=0;i<9;i++)v+=step(.7,textureLod(t,sol+(vec2(i%3,i/3)-1.)*.0028,0.).g);solF=solV0*v/9.;gl_Position=vec4(position.xy,0.,1.);}`);
  }
  medida(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.quadro.setSize(w, h); const q = k => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))]; this.B.forEach((a, i) => a.setSize(...q(4 << i))); this.S.forEach((a, i) => a.setSize(...q(4 << i))); this.A.setSize(...q(2)); this.A2.setSize(...q(2)); }
  // o quadro só é fechado uma vez, no último desenho: fechar a cada passada custa caro no celular
  abre() { this.ren.setRenderTarget(this.quadro); this.quadro.samples = 0; this.ren.clear(); }
  ultima() { this.quadro.samples = 4; }
  passa(m, para, tex, fonte) { const u = m.uniforms; if (tex) u.t.value = tex; if (fonte) u.px.value.set(1 / fonte[0], 1 / fonte[1]); this.tri.material = m; this.ren.setRenderTarget(para); this.ren.render(this.cena, this.cam); }
  revela(cam, corte, tempo, sol) {
    const { w, h, B, S } = this, f = this.mFim.uniforms, P = cam.projectionMatrix.elements;
    if (this.ao) { this.uZ.lim.value.set(cam.near, cam.far, corte, 0); this.uZ.P.value.set(P[0], P[5], P[8], P[9]); this.passa(this.mAO, this.A, null, [w, h]); this.passa(this.mLimpa, this.A2, this.A.texture, [this.A.width, this.A.height]); }
    if (this.brilho) { this.passa(this.mClaro, B[0], this.quadro.texture, [w, h]); for (let i = 1; i < NB; i++) this.passa(this.mDesce, B[i], B[i - 1].texture, [B[i - 1].width, B[i - 1].height]); for (let i = NB - 2; i >= 0; i--) { const c = i === NB - 2 ? B[NB - 1] : S[i + 1]; this.mSobe.uniforms.b.value = B[i].texture; this.passa(this.mSobe, S[i], c.texture, [c.width, c.height]); } }
    f.temA.value = +this.ao; f.temB.value = +this.brilho; f.tempo.value = tempo % 10; f.sol.value.set(sol.x, sol.y); f.solV0.value = sol.f; this.passa(this.mFim, null, null, [w, h]);
  }
}
