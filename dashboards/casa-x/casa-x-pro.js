// Casa X Pro, part 2: Casa X for a computer with a strong graphics chip (Dec 2026). Its own inline dashboard resource, used only by /casa-x-pro.
// It builds on casa-x.js, which holds the rooms, lights, sensors, cards, replay and light show, and on casa-x-pro-rooms.js (furniture) and casa-x-pro-outside.js (garden and neighbourhood).
Promise.all(['casa-x', 'casa-x-pro-rooms', 'casa-x-pro-outside'].map(n => customElements.whenDefined(n))).then(() => {
const Base = customElements.get('casa-x'); if (customElements.get('casa-x-pro')) return;
const { ROOMS, WINDOWS: W0, SONOS, TILES, P, ROOF, SHED, SKY, skyOf, sunAt } = Base.house, { PLAN, OPEN, LAMPS, ZONE, BLOCK, TOUR, PAINT, FLOOR, CURTAIN, ATTIC, SKYLIGHT, hash, furnish } = customElements.get('casa-x-pro-rooms').parts, { outdoors } = customElements.get('casa-x-pro-outside');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// windows as in the construction drawings (30 Dec). The light version still has the older ones
const WINDOWS = [...W0, ...ATTIC.map(q => [2, ...q.slice(0, 4)]), [2, SKYLIGHT[0], -3.17, SKYLIGHT[2], -3.17]];
const PI = Math.PI, UP = [2.93, 2.6, 2.45, 2.2], FRONT = 6, PATIO = 1, zoneOf = k => ZONE[k] || k; // UP: floor to floor, then each ceiling height. FRONT, PATIO: the WINDOWS that are doors

// ---------- textures: drawn here, so there is nothing to download ----------
const noise = (x, y, n, m = n) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash(((p % n) + n) % n, ((q % m) + m) % m); return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
const fbm = (x, y, n, o = 4, m = n) => { let s = 0, k = .5, w = 0; for (let i = 0; i < o; i++) { s += k * noise(x, y, n, m); w += k; x *= 2; y *= 2; n *= 2; m *= 2; k /= 2; } return s / w; };
const groove = (t, w) => step(0, w, Math.min(t, 1 - t)), course = (u, v, nx, ny, g, off = .5) => { const y = v * ny, j = Math.floor(y), x = u * nx + (j % 2) * off, i = Math.floor(x); return [Math.min(groove(x - i, g * nx), groove(y - j, g * ny)), hash((i + nx) % nx + 3, j + 7)]; };
// S: metres per tile, r: roughness, n: how deep the relief is, m: metal, f(u, v) gives [height, shade]
const KIND = {
  plaster: { S: 1.5, r: .92, n: .05, f: (u, v) => { const h = fbm(u * 110, v * 110, 110, 2); return [h, .96 + h * .04]; } },
  wood: { S: 1.6, r: .36, n: .9, refl: 1, f: (u, v) => { const j = Math.floor(v * 9), x = u + hash(j, 5), i = Math.floor(x), e = Math.min(groove(v * 9 - j, .025), groove(x - i, .0025)), t = hash(j, i % 1 + 2), g = fbm(u * 4 + t * 9, v * 90, 1e4), k = fbm(u * 3 + t * 5, v * 14, 1e4, 3); return [e * .7 + g * .3, (.66 + .3 * t) * (.74 + .3 * g + .2 * k) * (.35 + .65 * e)]; } },
  timber: { S: 1.2, r: .5, n: .5, f: (u, v) => { const g = fbm(u * 3, v * 60, 3, 4, 60), k = fbm(u * 2, v * 8, 2, 3, 8); return [g, .74 + .2 * g + .16 * k]; } },
  brick: { S: 1.76, r: .9, n: 2.2, f: (u, v) => { const [e, t] = course(u, v, 8, 28, .006), g = fbm(u * 48, v * 48, 48, 3); return [e * .75 + g * .25, e < .5 ? .88 + g * .08 : .66 + .13 * t + .2 * g]; } },
  roof: { S: 1.2, r: .62, n: 3.2, f: (u, v) => { const y = v * 4, j = Math.floor(y), x = u * 5, i = Math.floor(x), w = .5 + .5 * Math.sin((x - i) * 2 * PI), g = fbm(u * 30, v * 30, 30, 3); return [w * .6 + (1 - y + j) * .4, (.55 + .35 * w) * (.75 + .3 * hash(i % 5, j)) * (.85 + .25 * g) * (.6 + .4 * step(0, .12, 1 - y + j)), hash(i % 6 + 3, j * 7 + 1) ** 1.3]; } },
  tile: { S: 1.2, r: .16, n: .8, refl: 1, f: (u, v) => { const [e, t] = course(u, v, 4, 4, .004, 0), g = fbm(u * 10, v * 10, 10); return [e, (.62 + .38 * e) * (.9 + .05 * t + .1 * g)]; } },
  stone: { S: 1, r: .22, n: .03, f: (u, v) => { const g = fbm(u * 90, v * 90, 90, 2), k = fbm(u * 6, v * 6, 6); return [g, .55 + .3 * g + .3 * k]; } },
  fabric: { S: .4, r: .95, n: .35, f: (u, v) => { const a = Math.sin(u * 2 * PI * 80), b = Math.sin(v * 2 * PI * 80), g = fbm(u * 90, v * 90, 90, 2); return [.5 + .25 * a * b + .3 * g, .86 + .08 * a * b + .08 * g]; } },
  grass: { S: 3, r: 1.9, n: 1.6, f: (u, v) => { const g = fbm(u * 60, v * 60, 60, 3), k = fbm(u * 6, v * 6, 6, 3); return [g, .5 + .4 * g + .3 * k]; } },
  pave: { S: 1.6, r: .8, n: 1.8, wet: 1, f: (u, v) => { const [e, t] = course(u, v, 8, 16, .005), g = fbm(u * 40, v * 40, 40, 3); return [e * .8 + g * .2, (.45 + .55 * e) * (.66 + .26 * t + .2 * g)]; } },
  asphalt: { S: 2, r: .88, n: 1.2, wet: 1, f: (u, v) => { const g = fbm(u * 120, v * 120, 120, 2), k = fbm(u * 5, v * 5, 5, 3); return [g, .6 + .35 * g + .15 * k]; } },
  board: { S: 1.12, r: .7, n: 1.8, wet: 1, f: (u, v) => { const j = Math.floor(v * 8), e = groove(v * 8 - j, .045), g = fbm(u * 4 + j, v * 80, 1e4); return [e * .8 + g * .2, (.3 + .7 * e) * (.62 + .3 * g + .16 * hash(j, 1))]; } },
  leaf: { S: .8, r: 1.9, n: 3, f: (u, v) => { const g = fbm(u * 22, v * 22, 22, 3); return [g, .3 + .85 * step(.3, .72, g)]; } },
  pane: { S: 1, r: .05, m: .6 }, smooth: { S: 1, r: .32 }, matt: { S: 1, r: .75 }, metal: { S: 1, r: .28, m: 1 }, gloss: { S: 1, r: .06 }, mirror: { S: 1, r: .03, m: 1 }, paint: { S: 1, r: .25, m: .35 },
};

// ---------- shader parts added to three's own physically based material ----------
const VERT = [['#include <common>', `varying vec3 vL,vW;varying float vCut;uniform float time;uniform vec3 blow;
#include <common>`], ['#include <begin_vertex>', `#include <begin_vertex>
#ifdef WIND
{vec3 o0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float s0=sin(time*(1.7+blow.y*2.5)+o0.x*.7+o0.z*.5),k0=WIND;transformed+=(blow*(.6+.5*s0)+vec3(.02*s0,0.,.02*sin(time*1.3+o0.x*2.)))*k0;}
#endif`], ['#include <project_vertex>', `#include <project_vertex>
{vec4 q0=vec4(transformed,1.);
#ifdef USE_INSTANCING
q0=instanceMatrix*q0;
#endif
vCut=q0.y;vW=(modelMatrix*q0).xyz;
#ifdef OUTSIDE
vL=vW;
#else
vL=q0.xyz;
#endif
}`]];
const FRAG = [['#include <common>', `varying vec3 vL,vW;varying float vCut;uniform float time,cut,wet,white,rOn,rY;uniform vec3 amb,cap,hi;uniform vec4 lampP[NL];uniform vec3 lampC[NL];uniform vec4 winP[NW];uniform vec3 winN[NW],winC[NW];uniform sampler2DShadow atlas;uniform sampler2D rT;uniform mat4 rM;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
vec2 drops(vec2 p){vec2 r=vec2(0.);for(int k=0;k<3;k++){float fk=float(k);vec2 q=p*(2.2+fk*.7)+fk*7.3,i=floor(q);float t=fract(time*(.9+.2*fk)+h2(i+fk));vec2 c=q-i-.5-(vec2(h2(i+3.),h2(i+9.))-.5)*.5;float d=length(c);r+=c/max(d,.01)*sin((d-t*.5)*60.)*smoothstep(.08,0.,abs(d-t*.5))*(1.-t);}return r;}
#include <common>`],
  ['#include <clipping_planes_fragment>', `if(vCut>cut)discard;
vec3 gN=inverseTransformDirection(normalize(vNormal),viewMatrix);float pud=0.;`],
  ['#include <color_fragment>', `#include <color_fragment>
#ifdef OUTSIDE
{float up=smoothstep(.35,.8,gN.y);diffuseColor.rgb*=1.-.38*wet*(.35+.65*up);
#ifdef WETTABLE
pud=wet*step(.9,gN.y)*smoothstep(.42,.62,n2(vW.xz*.55)*.7+n2(vW.xz*1.9)*.3);
#endif
float sn=white*smoothstep(.25,.6,up+.5*(n2(vW.xz*3.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.95),sn);pud*=1.-sn;}
#endif`],
  ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#ifdef OUTSIDE
roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*mix(.88,.5,smoothstep(.3,.8,gN.y)),wet),.03,pud);
#endif`],
  ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef WETTABLE
if(pud>.01){vec2 rp=drops(vW.xz)*.25;normal=normalize(mix(normal,(viewMatrix*vec4(normalize(vec3(rp.x,1.,rp.y)),0.)).xyz,pud));}
#endif`],
  ['#include <lights_fragment_begin>', `#include <lights_fragment_begin>
{vec3 wN=inverseTransformDirection(normal,viewMatrix);
for(int i=0;i<NL;i++){vec3 C=lampC[i];if(C.r+C.g+C.b<.003)continue;vec4 Q=lampP[i];vec3 q=Q.xyz-vL;float d2=dot(q,q);vec3 l=q*inversesqrt(d2);float sh=1.,tile=abs(Q.w)-1.,cone=Q.w>0.?.05+1.2*smoothstep(.1,.95,l.y):1.;
if(q.y>.12){q-=gN*.03;vec2 u=vec2(-q.x,q.z)/(q.y*2.7475);if(max(abs(u.x),abs(u.y))<.96){float z=.5+.5*(1.01258-.201258/max(q.y-.025,.1));vec2 b=(u*.5+.5+vec2(mod(tile,8.),floor(tile/8.)))/vec2(8.,6.);float r=.0004;
sh=(texture(atlas,vec3(b+vec2(-.7,-.4)*r,z))+texture(atlas,vec3(b+vec2(.4,-.7)*r,z))+texture(atlas,vec3(b+vec2(.7,.4)*r,z))+texture(atlas,vec3(b+vec2(-.4,.7)*r,z)))*.25;}}
directLight.direction=normalize((viewMatrix*vec4(l,0.)).xyz);directLight.color=C*cone*sh/(d2+.12);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
for(int i=0;i<NW;i++){vec4 Q=winP[i];if(Q.w<.01)continue;vec3 q=Q.xyz-vL;float d2=dot(q,q);vec3 l=q*inversesqrt(d2);irradiance+=winC[i]*Q.w*max(dot(-l,winN[i]),0.)*max(dot(wN,l)*.85+.15,0.)/(d2+Q.w*.5);}
irradiance+=amb*mix(vec3(1.02,.98,.93),vec3(.96,1.,1.03),wN.y*.5+.5)*mix(1.35,1.,smoothstep(-1.,.2,wN.y));}`],
  ['#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef MIRROR
if(rOn>.01&&gN.y>.9&&abs(vW.y-rY)<.1){vec4 c=rM*vec4(vW,1.);vec3 w=inverseTransformDirection(normal,viewMatrix);float k=rOn*smoothstep(.75,.45,material.roughness);if(k>.01){vec3 R=textureLod(rT,c.xy/c.w+w.xz*.06,material.roughness*7.).rgb;reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,R*EnvironmentBRDF(geometryNormal,geometryViewDir,material.specularColor,material.specularF90,material.roughness),k);}}
#endif`],
  ['#include <opaque_fragment>', `outgoingLight+=hi*diffuseColor.rgb;
#include <opaque_fragment>
#ifdef GLASS
{float g=clamp(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))+.07,0.,1.);gl_FragColor=vec4(outgoingLight/g,g);}
#else
if(!gl_FrontFacing&&cut<50.)gl_FragColor=vec4(cap,1.);
#endif`]];
const DOME = `varying vec3 p;uniform vec3 a,b,h,s,m,sunC,fogC,top,low;uniform vec2 move;uniform float cover,fog,night,disc,flash;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float v=0.,k=.5;for(int i=0;i<6;i++){v+=k*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;k*=.5;}return v;}
void main(){vec3 q=normalize(p);float y=max(q.y,0.);vec3 c=mix(b,a,pow(y,.4));c=max(mix(vec3(dot(c,vec3(.33))),c,1.+.24*(1.-cover)*(1.-night)),0.);c+=h*.72*exp(-y*5.5)*(.25+.75*pow(dot(normalize(q.xz+1e-4),normalize(s.xz+1e-4))*.5+.5,3.));
float sd=max(dot(q,s),0.);c+=sunC*(disc*smoothstep(.99985,.99993,sd)*60.+pow(sd,350.)*.8+pow(sd,14.)*.07)*(1.-cover*.6);
if(night>.01){vec3 g=q*240.,i=floor(g);float r=h2(i.xy+i.z*17.3);c+=night*step(.965,r)*smoothstep(.3,.0,length(fract(g)-.5))*(.25+3.*pow(h2(i.yz),3.))*smoothstep(.0,.1,q.y);float md=dot(q,m);c+=night*disc*(smoothstep(.99955,.99968,md)*vec3(1.5,1.55,1.65)*(.75+.35*n2(q.xy*260.))+pow(max(md,0.),500.)*.12);}
if(q.y>.004){vec2 u=q.xz/(q.y+.16)*1.25+move;float w=fb(u*.7)*.5,n=fb(u+w),t=mix(.66,.3,cover),d=smoothstep(t,t+.24-.08*cover,n),l=clamp(.55+(n-fb(u+s.xz*.18+w))*3.2-.35*d*cover,0.,1.);c=mix(c,mix(low,top,l)+sunC*pow(sd,8.)*.12*(1.-d*.8),d*smoothstep(.0,.12,q.y)*.96);}
if(disc<.5){c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.62);if(q.y<0.)c=mix(c,(fogC+b)*vec3(.17,.155,.12)+sunC*max(s.y,0.)*vec3(.16,.14,.1),smoothstep(0.,-.08,q.y));}
else c=mix(c,fogC,max(fog*.97,smoothstep(.05,-.02,q.y)*.6));gl_FragColor=vec4(c+flash*vec3(.5,.55,.7),1.);}`;
const QUAD = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const POST = {
  ao: `varying vec2 u;uniform highp sampler2D tD;uniform mat4 iP;uniform vec2 px;uniform float sc;const float R=.55;
vec3 at(vec2 q){q=(floor(q/px)+.5)*px;vec4 v=iP*vec4(q*2.-1.,texture2D(tD,q).r*2.-1.,1.);return v.xyz/v.w;}
void main(){vec2 k0=(floor(u/px+.01)+.5)*px;if(texture2D(tD,k0).r>.99999){gl_FragColor=vec4(1.);return;}vec3 p=at(k0),x1=at(k0+vec2(px.x,0.))-p,x2=p-at(k0-vec2(px.x,0.)),y1=at(k0+vec2(0.,px.y))-p,y2=p-at(k0-vec2(0.,px.y));
vec3 n=normalize(cross(abs(x1.z)<abs(x2.z)?x1:x2,abs(y1.z)<abs(y2.z)?y1:y2));float ph=6.2832*mod(dot(mod(floor(gl_FragCoord.xy),4.),vec2(4.,1.))*7.,16.)/16.,s=0.,rr=min(R*sc/-p.z,.16);
for(int i=0;i<18;i++){float a=(float(i)+.5)/18.,t=ph+a*31.4;vec3 v=at(k0+vec2(cos(t)*px.x/px.y,sin(t))*rr*a)-p;float q=dot(v,v);s+=max(0.,dot(v,n)-.012+.0016*p.z)/(q+.02)*step(q,R*R*2.);}
gl_FragColor=vec4(pow(clamp(1.-s*R*1.5/18.,0.,1.),1.4));}`,
  blur: `varying vec2 u;uniform sampler2D tA;uniform highp sampler2D tD;uniform vec2 px,nf;float z(vec2 q){return nf.x*nf.y/(nf.y-texture2D(tD,q).r*(nf.y-nf.x));}
void main(){float c=z(u),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(float(i),float(j))+.5)*px;float k=max(.001,1.-abs(z(q)-c)/(.04*c));s+=texture2D(tA,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`,
  down: `varying vec2 u;uniform sampler2D tA;uniform vec2 px;uniform float first;vec3 g(float x,float y){vec3 c=min(texture2D(tA,u+vec2(x,y)*px).rgb,vec3(60.));if(first>.5){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-first)/max(m,.001);}return c;}
void main(){gl_FragColor=vec4(g(0.,0.)*.25+(g(-1.,-1.)+g(1.,1.)+g(1.,-1.)+g(-1.,1.))*.125+(g(2.,0.)+g(-2.,0.)+g(0.,2.)+g(0.,-2.))*.0625,1.);}`,
  up: `varying vec2 u;uniform sampler2D tA;uniform vec2 px;vec3 g(float x,float y){return texture2D(tA,u+vec2(x,y)*px).rgb;}void main(){gl_FragColor=vec4((g(0.,0.)*4.+(g(1.,0.)+g(-1.,0.)+g(0.,1.)+g(0.,-1.))*2.+g(1.,1.)+g(-1.,1.)+g(1.,-1.)+g(-1.,-1.))/16.,1.);}`,
  out: `varying vec2 u;uniform sampler2D tC,tA,tB;uniform highp sampler2D tD;uniform vec2 nf;uniform vec3 fogC;uniform float fogK,fogN,ex,seed,fade,sharp;uniform vec2 px;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){float d=texture2D(tD,u).r,z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));vec3 c=texture2D(tC,u).rgb;if(d<.99999){c*=texture2D(tA,u).r;c=mix(c,fogC,1.-exp(-max(0.,z-fogN)*fogK));}
vec3 e=(texture2D(tC,u+px*vec2(.7,.3)).rgb+texture2D(tC,u+px*vec2(-.7,-.3)).rgb+texture2D(tC,u+px*vec2(-.3,.7)).rgb+texture2D(tC,u+px*vec2(.3,-.7)).rgb)*.25,c0=texture2D(tC,u).rgb;c*=clamp((c0+.02+(c0-e)*sharp*2.)/(c0+.02),.75,1.3);
c+=texture2D(tB,u).rgb*.07;vec2 q=u-.5;c*=ex*(1.-dot(q,q)*.55);c=aces(c*1.25);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c*fade,1.);}`,
};
const GLASS = { plain: 1, id: 'glass', glass: 1, two: 1, set: { color: '#000', transparent: true, depthWrite: false, roughness: .04 } };
const LOOKT = { now: 'Now', rise: 'Sunrise', noon: 'Midday', set: 'Sunset', night: 'Night', summer: 'Summer' }, LOOKW = { now: 'Real weather', sunny: 'Sun', partlycloudy: 'Clouds', pouring: 'Rain', 'lightning-rainy': 'Storm', snowy: 'Snow', fog: 'Fog' };

const QUAL = { // best: for a card like the GeForce 5070 Ti. smooth: for a laptop like the MacBook M1. test: without a graphics chip
  best: { ratio: [1.5, 2], sun: 8192, tile: 512, tex: 512, blades: 160000, leaves: 420, tree: 5, trees: 110, mirror: .7, ao: 1, drops: [9000, 2600, 14000], ms: 4 }, smooth: { ratio: [1.25, 2], sun: 4096, tile: 384, tex: 512, blades: 26000, leaves: 170, tree: 4, trees: 60, mirror: .35, ao: .5, drops: [4000, 1200, 6000], ms: 4 }, test: { ratio: [1, 1], sun: 1024, tile: 128, tex: 128, blades: 1500, leaves: 60, tree: 3, trees: 20, mirror: .35, ao: .5, drops: [900, 400, 1500], ms: 0 } };
class CasaXPro extends Base {
  build() {
    super.build(); this.view = 'house'; this.look = {}; this.keys = new Set(); this.w = 0;
    const st = document.createElement('style'); st.textContent = `.walk .labs .lab,.film .labs .lab{display:none}.walk .labs .snd.here{display:block}.film .top{opacity:0}.top{background:none}.top,.bar{transition:opacity .5s}.still .bar,.still .sig{opacity:0}.still{cursor:none}.hint{font-size:15px;background:#0a1024b0;padding:10px 18px;border-radius:20px;display:none}.walk .hint{display:block}.walk [data-a=open],.walk [data-a=side],.walk [data-a=play],.walk [data-a=show],.walk [data-a=q],.walk [data-a=replay]{display:none}.btns button{min-height:44px;padding:0 17px;font-size:15px}.card .rw .pick{background:#ffc56b;color:#2b1700}`; this.shadowRoot.append(st);
    const b = this.$('.btns'), mk = (a, t) => { const q = document.createElement('button'); q.dataset.a = a; q.textContent = t; return q; }; b.prepend(mk('walk', 'Walk inside'), mk('tour', 'Take the tour')); b.append(mk('look', 'Sun and weather'), mk('full', 'Full screen'), mk('q', ''));
    this.$('.app').addEventListener('pointermove', e => { if (Math.hypot(e.movementX, e.movementY) > 1) this.moved = performance.now(); });
    const h = document.createElement('div'); h.className = 'hint'; h.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag with one finger to look around, hold two fingers to walk. Tap for the lights of the room you are in.' : 'Walk with W A S D or the arrow keys, drag to look around, hold Shift to go faster. Click for the lights of the room you are in.'; this.$('.bar').insertBefore(h, b);
  }
  connectedCallback() {
    super.connectedCallback();
    // Home Assistant has its own one-letter shortcuts, so while walking these keys stop here
    this.onKey = e => {
      if (this.view === 'house' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (k === 'Escape' && e.type === 'keydown') { this.go('house'); return; }
      if (!/^(Key[WASD]|Arrow\w+|Shift\w+)$/.test(k)) return; e.stopImmediatePropagation(); if (!k.startsWith('Shift')) e.preventDefault(); e.type === 'keydown' ? this.keys.add(k) : this.keys.delete(k);
    };
    this.onBlur = () => this.keys.clear(); for (const t of ['keydown', 'keyup']) window.addEventListener(t, this.onKey, true); window.addEventListener('blur', this.onBlur);
  }
  disconnectedCallback() { for (const t of ['keydown', 'keyup']) window.removeEventListener(t, this.onKey, true); window.removeEventListener('blur', this.onBlur); this.keys?.clear(); super.disconnectedCallback(); this.ready = false; this.ex = this.lampCol = this.mon = null; }
  go(v) {
    if (v !== 'house') { if (this.eTo) super.act('open'); if (this.sTo) super.act('side'); this.e = this.s = 0; }
    this.view = v; this.keys.clear(); this.close(); this.fade = 0; this.w = 0; if (v === 'walk') this.me = { x: 2.1, z: 8.6, y: 0, a: .05, p: 0, vx: 0, vz: 0 };
    const a = this.$('.app').classList, b = this.$('[data-a=walk]'), t = this.$('[data-a=tour]'); a.toggle('walk', v === 'walk'); a.toggle('film', v === 'tour'); b.textContent = v === 'walk' ? 'Back outside' : 'Walk inside'; b.classList.toggle('on', v === 'walk'); t.textContent = v === 'tour' ? 'Stop the tour' : 'Take the tour'; t.classList.toggle('on', v === 'tour');
  }
  async act(a, v) {
    if (a === 'walk' || a === 'tour') return this.go(this.view === a ? 'house' : a);
    if (a === 'full') return void (document.fullscreenElement ? document.exitFullscreen() : this.$('.app').requestFullscreen?.());
    if (a === 'q') { const v = this.level3() === 'best' ? 'smooth' : 'best'; try { localStorage.casaXPro = v; } catch {} this.pick = v; return this.again(); }
    if (a === 'lt' || a === 'lw') this.look[a[1]] = v === 'now' ? null : v; if (['look', 'lt', 'lw'].includes(a)) return this.looks();
    if ((a === 'open' || a === 'side') && this.view !== 'house') this.go('house'); return super.act(a, v);
  }
  looks() {
    this.sel = null; const row = (a, o, c) => Object.entries(o).map(([k, n]) => [a, k, n, (c || 'now') === k ? 'pick' : '']);
    this.card('Sun and weather', 'Try another moment or other weather. The lights, power and internet stay real.', [row('lt', LOOKT, this.look.t), row('lw', LOOKW, this.look.w), [['close', '', 'Close']]]);
  }
  level3(gpu = this.gpu || '') { // how much to draw: your own choice, else by the graphics chip
    let v = this.pick; try { v ||= localStorage.casaXPro; } catch {} return QUAL[v] ? v : /RTX|GeForce|Radeon (RX|Pro)|Arc|Apple M\d+ (Max|Ultra)/i.test(gpu) ? 'best' : 'smooth'; }
  again() { cancelAnimationFrame(this.raf); this.ro?.disconnect(); this.go('house'); if (this.eTo) super.act('open'); if (this.sTo) super.act('side'); this.e = this.s = 0; const r = this.three?.renderer; this.three = null; this.ready = false; r?.dispose(); r?.forceContextLoss(); this.$('canvas')?.remove(); this.ex = this.lampCol = this.mon = null; this.$('.msg').style.opacity = 1; this.start(); }
  sunTime(at) { // the real time, or the moment picked to look at
    const k = this.look.t; if (!k) return at; const d = new Date(at); if (k === 'summer') return +new Date(d.getFullYear(), 5, 21, 17);
    const o = +new Date(d.getFullYear(), d.getMonth(), d.getDate()); if (this.lkT?.[0] === k + o) return this.lkT[1];
    let best = o, bv = 9; for (let m = 0; m < 1440; m += 4) { const el = sunAt(o + m * 6e4).el, v = k === 'noon' ? -el : k === 'night' ? el : (k === 'rise') === (m < 750) ? Math.abs(el - .07) : 9; if (v < bv) { bv = v; best = o + m * 6e4; } }
    this.lkT = [k + o, best]; return best;
  }

  // ---------- building ----------
  scene3() {
    const T = this.T3, renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false })
    this.$('.app').prepend(renderer.domElement); this.$('.msg').textContent = 'Building your house…';
    { const g = renderer.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'); this.gpu = i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''; } const ql = this.cfg?.quality || this.level3(), Q = this.Q = QUAL[ql]; this.$('[data-a=q]').textContent = ql === 'best' ? 'Picture: best' : 'Picture: smooth';
    Object.assign(renderer.shadowMap, { enabled: true, type: T.PCFSoftShadowMap, autoUpdate: false }); renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .06, 420), dummy = new T.DataTexture(new Uint8Array(4), 1, 1), V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), u = value => ({ value }); dummy.needsUpdate = true;
    const G = this.G = { time: u(0), blow: u(V3()), wet: u(0), white: u(0), rOn: u(0), rY: u(0), rT: u(dummy), rM: u(new T.Matrix4()), atlas: u(null), cap: u(new T.Color('#33302d')) };
    const world = new T.Group(), floors = [0, 1, 2, 3].map(() => new T.Group()), ground = new T.Group(), roof = new T.Group(); roof.position.z = 1.75; world.add(...floors, ground, roof); scene.add(world);
    const X = this.three = { renderer, scene, cam, world, floors, ground, roof, dummy, rooms: {}, flows: [], sparks: [], panels: [], zones: {}, glows: {}, cuts: floors.map(() => u(99)), swing: [], segs: [[], [], []] }, none = u(99);

    // textures
    const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy()), tex = {}, N = Q.tex;
    for (const [k, q] of Object.entries(KIND)) if (q.f) {
      const h = new Float32Array(N * N), a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), K = q.n * N / 512;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [y, s, z] = q.f((i + .5) / N, (j + .5) / N), n = j * N + i, c = clamp(s) * 255; h[n] = y; a.set(z == null ? [c, c, c, 255] : [c * mix(.5, 1, z), c * mix(.47, .56, z), c * mix(.45, .36, z), 255], n * 4); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) * K, dy = (h[(j + 1) % N * N + i] - h[(j + N - 1) % N * N + i]) * K, l = 127 / Math.hypot(dx, dy, 1); b.set([127.5 - dx * l, 127.5 - dy * l, 127.5 + l, 255], (j * N + i) * 4); }
      const mk = d => { const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (d === a) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }; tex[k] = { map: mk(a), normalMap: mk(b) };
    }

    // zones: every room is lit by its own lamps and windows only, so nothing leaks through walls and floors
    const inside = this.inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
    const wins = WINDOWS.map(([f, a, b, c, d, h], i) => { const mx = (a + c) / 2, my = (b + d) / 2, n = Math.abs(b - d) < .01 ? [0, Math.sign(-my)] : [Math.sign(-mx), 0]; return { k: Object.keys(ROOMS).find(k => { const p = (PLAN[k] || ROOMS[k]).p; return ROOMS[k].f === f && p && inside(p, mx + n[0] * .5, my + n[1] * .5); }), f, n, at: [mx, my], area: Math.hypot(c - a, d - b) * (i === PATIO ? 2.2 : h || 1.3) * (i === FRONT ? .15 : 1), y: i === PATIO ? 1.1 : 1.5 }; });
    const zone = z => X.zones[z] ||= (() => {
      const out = z === 'out', nl = out ? 8 : z === 'open' ? 15 : 5, nw = out ? 12 : z === 'open' ? 7 : 3, L = LAMPS.filter(l => zoneOf(l[0]) === z).slice(0, nl), W = (out ? wins : wins.filter(w => w.k && zoneOf(w.k) === z)).slice(0, nw), arr = (n, f) => u(Array.from({ length: n }, (_, i) => f(i)));
      return { L, W, nl, nw, mats: [], area: Math.max(6, Object.keys(ROOMS).filter(k => zoneOf(k) === z).reduce((n, k) => n + (ROOMS[k].b[2] - ROOMS[k].b[0]) * (ROOMS[k].b[3] - ROOMS[k].b[1]), 0)),
        u: { amb: u(V3()), lampC: arr(nl, () => V3()), winC: arr(nw, () => V3()), lampP: arr(nl, i => { const q = L[i], s = 'ns'.includes(q?.[5] || '-'); return q ? new T.Vector4(-q[2], q[4] - (s ? .03 : 0), -q[3], (LAMPS.indexOf(q) + 1) * (s ? 1 : -1)) : new T.Vector4(0, -99, 0, 1); }),
          winP: arr(nw, i => { const w = W[i]; return w ? new T.Vector4(-w.at[0], w.y + (out ? w.f * UP[0] : 0), -w.at[1], w.area) : new T.Vector4(); }), winN: arr(nw, i => { const w = W[i], s = out ? 1 : -1; return w ? V3(w.n[0] * s, 0, w.n[1] * s) : V3(0, 1, 0); }) } };
    })();
    // material: kind, zone, floor whose cut it follows (-1: never cut), extras. id: name of this variant; prog: variants with the same shader
    const cache = {}, mat = (kind, z, cut = -1, o = {}) => cache[[kind, z, cut, o.id]] ||= (() => {
      const q = KIND[kind], Z = zone(z), out = z === 'out', m = new (o.phys ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({ ...tex[kind], vertexColors: !o.plain, roughness: q.r, metalness: q.m || 0, side: cut >= 0 || o.two ? T.DoubleSide : T.FrontSide, ...o.set });
      m.shadowSide = cut >= 0 ? T.DoubleSide : T.FrontSide; m.hiU = u(V3()); Object.assign(m.defines, { ...(cut === 2 && !out ? { ATTIC: 1 } : {}), NL: Z.nl, NW: Z.nw, ...(out ? { OUTSIDE: 1 } : {}), ...(out && q.wet ? { WETTABLE: 1 } : {}), ...(q.refl || q.wet && out ? { MIRROR: 1 } : {}), ...(o.glass ? { GLASS: 1 } : {}), ...(o.wind ? { WIND: o.wind } : {}) });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, G, Z.u, { cut: cut >= 0 ? X.cuts[cut] : none, hi: m.hiU }); for (const [a, b] of VERT) s.vertexShader = s.vertexShader.replace(a, b); for (const [a, b] of FRAG) s.fragmentShader = s.fragmentShader.replace(a, b); o.more?.(s); };
      m.customProgramCacheKey = () => 'pro' + (o.prog ?? o.id ?? ''); Z.mats.push(m); return m;
    })();

    // builder: small shapes are merged per floor, room and material. where: [floor (4 ground, 5 roof), room or 'out', 1 when the open house cuts it off]
    const bk = {}, col = new T.Color(), M4 = new T.Matrix4(), N3 = new T.Matrix3(), vv = V3(), nn = V3(), eu = new T.Euler(), layer = Object.fromEntries([...new Set([...Object.keys(ROOMS).map(zoneOf), 'out'])].map((z, i) => [z, i + 2]));
    const put = ([f, k, cut], kind, g, x, y, z, hex, ry = 0, rz = 0, rx = 0) => {
      const zn = k === 'out' ? 'out' : zoneOf(k), b = bk[[f, kind, cut ? 1 : 0, k]] ||= { f, zn, kind, cut, k, pos: [], nor: [], col: [], uv: [] }, q = g.index ? g.toNonIndexed() : g, S = KIND[kind].S, pa = q.attributes.position, na = q.attributes.normal; col.set(hex); M4.makeRotationFromEuler(eu.set(rx, ry, rz)).setPosition(x, y, z); N3.getNormalMatrix(M4);
      for (let i = 0; i < pa.count; i += 3) {
        const p = []; let ax = 0, ay = 0, az = 0, sx = 0, sy = 0, sz = 0; for (let j = i; j < i + 3; j++) { vv.fromBufferAttribute(pa, j).applyMatrix4(M4); p.push([vv.x, vv.y, vv.z]); nn.fromBufferAttribute(na, j).applyMatrix3(N3).normalize(); b.nor.push(nn.x, nn.y, nn.z); ax += Math.abs(nn.x); ay += Math.abs(nn.y); az += Math.abs(nn.z); sx += nn.x; sy += nn.y; sz += nn.z; }
        const l = Math.hypot(sx, sz) || 1, s = l / (Math.hypot(sx, sy, sz) || 1), slant = kind === 'roof' || ay < ax + az && Math.min(ax, az) > .05; /* tiles and bricks follow the wall, also when a house stands at an angle */
        for (const [a, c, d] of p) { const [U, W] = slant ? [(a * sz - d * sx) / l, kind === 'roof' ? (a * sx + d * sz) / l * Math.abs(sy) / Math.hypot(sx, sy, sz) - c * s : c] : ay >= ax && ay >= az ? (kind === 'board' ? [a, d] : [d, a]) : ax >= az ? [d, c] : [a, c]; b.uv.push(U / S, W / S); b.pos.push(a, c, d); b.col.push(col.r, col.g, col.b); }
      }
    };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, h, r2 = r, n = 24) => new T.CylinderGeometry(r2, r, h, n), ball = (r, n = 3) => new T.IcosahedronGeometry(r, n), lathe = (p, n = 32) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n);
    const soft = (w, h, d, r = .03) => { // a box with round edges
      r = Math.min(r, w / 2, h / 2, d / 2) * .999; const g = new T.BoxGeometry(1, 1, 1, 5, 5, 5), a = g.attributes.position, n = g.attributes.normal, s = [w, h, d], I = [0, .35, 1], o = V3();
      for (let i = 0; i < a.count; i++) { const v = [a.getX(i), a.getY(i), a.getZ(i)].map((c, j) => { const t = Math.round((c + .5) * 5), e = s[j] / 2; return t < 3 ? I[t] * r - e : e - I[5 - t] * r; }), q = v.map((c, j) => clamp(c, r - s[j] / 2, s[j] / 2 - r)); o.set(v[0] - q[0], v[1] - q[1], v[2] - q[2]); if (o.lengthSq() < 1e-12) o.fromBufferAttribute(n, i); o.normalize(); a.setXYZ(i, q[0] + o.x * r, q[1] + o.y * r, q[2] + o.z * r); n.setXYZ(i, o.x, o.y, o.z); } return g; };
    const flat = (p, h) => new T.ExtrudeGeometry(new T.Shape(p.map(([x, y]) => new T.Vector2(-x, y))), { depth: h, bevelEnabled: false }).rotateX(-PI / 2);
    const drape = (w, h, n = 4, a = .045) => { const g = new T.PlaneGeometry(w, h, n * 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + .5) * n * 2 * PI) * a); g.computeVertexNormals(); const b = g.clone(); b.setIndex([...g.index.array].reverse()); b.computeVertexNormals(); const A = g.toNonIndexed(), B = b.toNonIndexed(), o = new T.BufferGeometry(); for (const k of ['position', 'normal']) o.setAttribute(k, new T.Float32BufferAttribute([...A.attributes[k].array, ...B.attributes[k].array], 3)); return o; };
    const pb = (D, kind, x, y, w, d, h, c, up = 0, r = .012) => put(D, kind, r ? soft(w, h, d, r) : box(w, h, d), -x - w / 2, up + h / 2, -y - d / 2, c);

    // walls from the outlines of the rooms
    const shells = [[[-3.14, -6.3], [3.14, -6.3], [3.14, 2.86], [3.85, 2.86], [3.85, 5.85], [-3.14, 5.85]], [[-3.14, -6.3], [3.14, -6.3], [3.14, 2.8], [-3.14, 2.8]]];
    const holesOn = (f, A, dx, dy, len, lo, hi) => { // openings and windows on a wall line: [from, to, bottom, top, window]
      const o = [], add = (p, q, y0, y1, a, b, i) => { const on = ([x, y]) => [(x - A[0]) * dx + (y - A[1]) * dy, (x - A[0]) * dy - (y - A[1]) * dx], [s, e] = on(p), [t, g] = on(q), m = Math.max(0, Math.min(s, t)), n = Math.min(len, Math.max(s, t)); if (Math.min(e, g) >= a && Math.max(e, g) <= b && n - m > .08) o.push([m, n, y0, y1, i]); };
      for (const [q, a, b, c, d, h] of OPEN) if (q === f) add([a, b], [c, d], 0, h || 99, -.16, .16, -1); WINDOWS.forEach(([q, a, b, c, d, h, y0 = .85, y1 = 2.15], i) => { if (q === f) add([a, b], [c, d], i === PATIO || h ? 0 : y0, i === PATIO ? 2.15 : h || y1, lo, hi, i); }); return o.sort((a, b) => a[0] - b[0]); };
    const boxOn = (D, kind, L, a, b, y0, y1, off, th, c) => { if (b - a < .005 || y1 - y0 < .005) return; const m = (a + b) / 2, o = off + th / 2; put(D, kind, box(b - a, y1 - y0, th), -(L.A[0] + L.dx * m + L.nx * o), (y0 + y1) / 2, -(L.A[1] + L.dy * m + L.ny * o), c, L.ry); };
    const wallRun = (D, kind, f, p, H, thick, c, reach, piece, hole) => { const s = p.reduce((n, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return n + x * b - a * y; }, 0) > 0 ? 1 : -1, turn = (P, Q, R) => ((Q[0] - P[0]) * (R[1] - Q[1]) - (Q[1] - P[1]) * (R[0] - Q[0])) * s > 0;
      p.forEach((A, i) => { const B = p[(i + 1) % p.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dy = (B[1] - A[1]) / len, L = { A, dx, dy, nx: dy * s, ny: -dx * s, len, ry: Math.atan2(dy, -dx) }, t = thick(A, B, L), e = Math.min(t, kind === 'brick' ? .13 : .11), wide = ([x, y]) => OPEN.some(q => q[0] === f && !q[5] && kind !== 'brick' && Math.min(Math.hypot(x - q[1], y - q[2]), Math.hypot(x - q[3], y - q[4])) < .2);
        const run = (a, b, y0, y1) => { boxOn(D, kind, L, a, b, y0, y1, 0, t, c); piece?.(L, Math.max(a, 0), Math.min(b, len), y0, y1); }; let at = turn(p[(i + p.length - 1) % p.length], A, B) && !wide(A) ? -e : 0;
        for (const [a, b, lo, hi, w] of holesOn(f, A, dx, dy, len, s > 0 ? -.16 : -reach, s > 0 ? reach : .16)) { if (a > at) run(at, a, 0, H); run(Math.max(a, at), b, 0, Math.min(lo, H)); run(Math.max(a, at), b, Math.min(hi, H), H); hole?.(L, a, b, lo, Math.min(hi, H), w, t); at = Math.max(at, b); }
        run(at, len + (turn(A, B, p[(i + 2) % p.length]) && !wide(B) ? e : 0), 0, H); }); };
    const white = '#f1efe9', doored = new Set();
    for (const [k, r] of Object.entries(ROOMS)) {
      const f = r.f, [x0, z0, x1, z1] = r.b, pl = PLAN[k] || r, hit = new T.Mesh(box(x1 - x0, 2.5, z1 - z0), new T.MeshBasicMaterial({ visible: false })); hit.position.set((x0 + x1) / 2, 1.25, (z0 + z1) / 2); hit.userData.k = k; floors[f].add(hit); X.rooms[k] = { hit, pulse: 0, at: V3((x0 + x1) / 2, 1.4, (z0 + z1) / 2) }; if (r.out) continue;
      const H = UP[f + 1], D = [f, k, 1], F = [f, k], attic = f === 2, sh = shells[f], wet = ['bath', 'toilet'].includes(k);
      if (!attic) wallRun(D, wet ? 'tile' : 'plaster', f, pl.p, H, (A, B, L) => { if (sh) for (let t = .02; t < .42; t += .02) if (!inside(sh, (A[0] + B[0]) / 2 + L.nx * t, (A[1] + B[1]) / 2 + L.ny * t)) return t; return .085; }, PAINT[k], .42,
        (L, a, b, y0, y1) => { if (y0 > 0 || y1 < .01) return; if (y1 > 1) X.segs[f].push([L.A[0] + L.dx * a, L.A[1] + L.dy * a, L.A[0] + L.dx * b, L.A[1] + L.dy * b]); if (!wet) boxOn(F, 'smooth', L, a, b, 0, .1, -.014, .014, '#f7f5f0'); },
        (L, a, b, lo, hi, wi, t) => { const { A, dx, dy, nx, ny, ry } = L, m = (a + b) / 2;
          if (wi >= 0) { const sx = -(A[0] + dx * m), sz = -(A[1] + dy * m); if (lo > .3) { X.segs[f].push([A[0] + dx * a, A[1] + dy * a, A[0] + dx * b, A[1] + dy * b]); put(F, 'smooth', soft(b - a + .1, .03, .18, .01), sx, lo, sz, white, ry); }
            if (CURTAIN[k]) { const w = clamp((b - a) * .2, .2, .42), h = H - .12; const at = q => [-(A[0] + dx * q) + nx * .14, -(A[1] + dy * q) + ny * .14], r0 = Math.max(.03, a - .35), r1 = Math.min(L.len - .03, b + .35); for (const q of [-1, 1]) { const [X0, Z0] = at(clamp(m + q * ((b - a) / 2 + w * .18), w / 2 + .03, L.len - w / 2 - .03)); put(F, 'fabric', drape(w, h), X0, h / 2 + .04, Z0, CURTAIN[k], ry); } const [X1, Z1] = at((r0 + r1) / 2); put(F, 'metal', cyl(.012, r1 - r0, .012, 8), X1, H - .06, Z1, '#2a2a2a', ry, PI / 2); } return; }
          if (k === 'hall' || k === 'landing') return; const id = OPEN.findIndex(q => q[0] === f && q[5] > 1.5 && Math.hypot((q[1] + q[3]) / 2 - A[0] - dx * m, (q[2] + q[4]) / 2 - A[1] - dy * m) < .25); if (id < 0 || doored.has(id)) return; doored.add(id); const hk = ['hall', 'landing', 'tech'][f]; let gap = .06; while (gap < .24 && !inside(PLAN[hk].p, A[0] + dx * m + nx * gap, A[1] + dy * m + ny * gap)) gap += .01; // to the other side of the wall
          boxOn([f, hk], 'timber', L, a, b, -.06, .006, -.01, gap + .02, '#b98a5c');
          for (const [s, e, y0, y1] of [[a - .05, a, 0, hi + .05], [b, b + .05, 0, hi + .05], [a, b, hi, hi + .05]]) { boxOn(F, 'smooth', L, s, e, y0, y1, -.02, t + .02, white); boxOn([f, hk], 'smooth', L, s, e, y0, y1, t, Math.max(.02, gap - t + .015), white); }
          const w = b - a - .02, lx = -dx * .07 - nx, ly = -dy * .07 - ny, turn = Math.atan2(ly, -lx), hx = A[0] + dx * b, hy = A[1] + dy * b, on = q => [-(hx + lx * q), -(hy + ly * q)]; let q = on(w / 2 + .02); put(F, 'smooth', soft(w, hi - .02, .04, .006), q[0], hi / 2, q[1], white, turn); for (const [y, h] of [[.55, .7], [1.5, .98]]) { put(F, 'smooth', soft(w - .2, h, .05, .004), q[0], y, q[1], '#dedbd3', turn); put(F, 'smooth', soft(w - .24, h - .04, .054, .004), q[0], y, q[1], white, turn); } q = on(w * .92); put(F, 'metal', soft(.12, .022, .11, .01), q[0], 1.02, q[1], '#3a3a3a', turn); }); // the door stands open into the room
      const [fk, fc] = FLOOR[k] || ['wood', '#d2a372']; put(F, fk, flat(pl.slab || pl.p, .13), 0, -.125, 0, fc); if (!attic) put(D, 'plaster', flat(k === 'hall' ? [[-2.68, -6.2], [-.9, -6.2], [-.9, -1.3], [-1.95, -1.3], [-1.95, -4.5], [-3, -4.5], [-3, -5.25], [-2.68, -5.25]] : pl.slab || pl.p, .05), 0, H, 0, '#f6f4ef');
    }
    put([0, 'hall', 1], 'plaster', box(.08, 2.6, 1.1), 2.07, 1.3, 1.85, PAINT.hall); X.segs[0].push([-2.07, -2.4, -2.07, -1.3], [-2, -1.3, -2, -.52]); X.segs[1].push([-2, -2.4, -2, -1.45]);

    // outside of the house
    const brick = '#94796a', dm = (kind, c) => mat(kind, 'out', -1, { plain: 1, id: 'c' + c, prog: 'c', set: { color: c } }), mesh = (g, c, kind = 'smooth', to = floors[0]) => { const q = new T.Mesh(g, dm(kind, c)); q.castShadow = q.receiveShadow = true; to.add(q); return q; };
    shells.forEach((p, f) => wallRun([f, 'out', 1], 'brick', f, p, f ? 2.95 : UP[0], () => .13, brick, .12, null, (L, a, b, lo, hi, wi) => {
      if (wi < 0) return; const D = [f, 'out', 1], { A, dx, dy, nx, ny, ry } = L, cx = m => -(A[0] + dx * m + nx * .03), cz = m => -(A[1] + dy * m + ny * .03), t = .065, W = b - a, H = hi - lo, m = (a + b) / 2, bar = (m, y, w, h) => put(D, 'smooth', soft(w, h, .09, .008), cx(m), y, cz(m), white, ry), at = V3(cx(m), 1, cz(m));
      boxOn(D, 'brick', L, a - .08, b + .08, hi, hi + .2, .13, .012, '#b07760'); if (lo > .3) boxOn(D, 'asphalt', L, a - .05, b + .05, lo - .07, lo, .02, .17, '#b0aeaa'); bar(a + t / 2, (lo + hi) / 2, t, H); bar(b - t / 2, (lo + hi) / 2, t, H); bar(m, hi - t / 2, W, t);
      if (wi === FRONT) { const g = new T.Group(), wd = W - 2 * t; mesh(soft(wd, hi - t - .03, .05, .008).translate(wd / 2, (hi - t) / 2, 0), '#24463c', 'smooth', g); mesh(soft(.03, .5, .05, .01).translate(wd * .88, 1.05, -.05), '#c9cbcd', 'metal', g); g.add(new T.Mesh(new T.PlaneGeometry(.2, 1.1).translate(wd * .3, 1.35, -.028), mat('gloss', 'out', -1, GLASS))); g.position.set(cx(b - t), 0, cz(b - t)); g.rotation.y = ry + PI; floors[f].add(g); X.swing.push({ g, from: ry + PI, to: ry + PI + 1.5, at }); return; } // swings open when you come near
      bar(m, lo + t / 2, W, t); const n = Math.max(1, Math.round(W)), ks = wi === 5 ? [0, .17, .83, 1] : Array.from({ length: n + 1 }, (_, i) => i / n); for (let i = 0; i < ks.length - 1; i++) { const w = W * (ks[i + 1] - ks[i]), c = a + W * (ks[i] + ks[i + 1]) / 2, gl = new T.Mesh(new T.PlaneGeometry(w - .02, H - t), mat('gloss', 'out', f, GLASS)); gl.position.set(cx(c), (lo + hi) / 2, cz(c)); gl.rotation.y = ry; gl.renderOrder = 3; floors[f].add(gl); if (i) bar(a + W * ks[i], (lo + hi) / 2, t, H); if (wi === PATIO && i === 0) X.swing.push({ g: gl, slide: [w * -dx, w * -dy], home: gl.position.clone(), at }); } // the garden door slides
    }));
    const O0 = [0, 'out', 1]; put(O0, 'asphalt', flat([[-3.15, 2.86], [4.5, 2.86], [4.5, 6.38], [-3.15, 6.38]], .16), 0, 2.86, 0, '#8d979e'); put(O0, 'metal', flat([[-3.2, 6.38], [4.55, 6.38], [4.55, 6.44], [-3.2, 6.44]], .26), 0, 2.8, 0, '#e9e7e0'); for (let x = -3.6; x < 3.3; x += .62) put(O0, 'metal', box(.025, .035, 3.45), x, 3.035, -4.62, '#8d979e'); put(O0, 'smooth', box(4.7, .1, .6), .1, 3.07, -3.34, white); put(O0, 'gloss', box(4.56, .02, .46), .1, 3.13, -3.34, '#c3d2dc'); for (let x = -1.4; x < 2; x += .75) put(O0, 'smooth', box(.04, .03, .5), x, 3.14, -3.34, white);
    const rh = 3.3, hd = 4.65, sl = Math.hypot(hd, rh), an = Math.atan2(rh, hd), R5 = [5, 'out'], tri = new T.Shape([[-hd + .12, 0], [hd - .12, 0], [0, rh - .12]].map(q => new T.Vector2(...q))), rc = '#d3c3ba';
    for (const x of [-3.27, 3.14]) put(R5, 'brick', new T.ExtrudeGeometry(tri, { depth: .13, bevelEnabled: false }).rotateY(PI / 2), x, 0, 0, brick);
    for (const s of [-1, 1]) { for (const [x0, x1, d0, d1] of s > 0 ? [[-3.45, -2.05, 0, 4.91], [-2.05, -.05, 0, 1.33], [-2.05, -.05, 3.1, 4.91], [-.05, .78, 0, 4.91], [.78, 2.06, 0, .85], [.78, 2.06, 1.99, 4.91], [2.06, 3.45, 0, 4.91]] : [[-3.45, -2.05, 0, 4.91], [-2.05, 3, 0, 1.6], [-2.05, 3, 3.55, 4.91], [3, 3.45, 0, 4.91]]) put(R5, 'roof', box(x1 - x0, .1, (d1 - d0) / Math.cos(an)), (x0 + x1) / 2, rh - (d0 + d1) / 2 * rh / hd + .03, s * (d0 + d1) / 2, rc, 0, 0, s * an); put(R5, 'metal', cyl(.07, 6.9, .07, 12), 0, -.06, s * (hd + .2), '#a9adb0', 0, PI / 2); put(R5, 'smooth', box(6.72, .2, .03), 0, -.08, s * (hd + .1), white); for (const x of [-3.46, 3.46]) put(R5, 'smooth', box(.03, .22, sl + .35), x, rh / 2 - .08, s * (hd / 2 + .13), white, 0, 0, s * an); }
    put(R5, 'asphalt', cyl(.13, 6.9, .13, 12), 0, rh + .04, 0, rc, 0, PI / 2); for (const x of [-2.98, 2.9]) { put(R5, 'brick', box(.62, 1.15, .7), x, rh + .375, -.1, brick); put(R5, 'metal', box(.74, .1, .95), x, rh - .16, -.1, '#8a9298'); for (const q of [-.17, .17]) put(R5, 'matt', cyl(.1, .3, .08), x, rh + 1.08, -.1 + q, '#9c5a40'); }
    // dormers: a wide one above the garden, a small one above the street
    const dormer = (to, x, w, s, face, top, low, wins, by = 0, oz = 0) => { const zt = hd - top / Math.tan(an), g = new T.ExtrudeGeometry(new T.Shape([[face, low], [face, top], [zt, top]].map(q => new T.Vector2(...q))), { depth: w, bevelEnabled: false }).rotateY(PI / 2).translate(-w / 2, 0, 0); if (s > 0) g.rotateY(PI);
      put(to, 'smooth', g, x, by, oz, white); put(to, 'asphalt', box(w + .3, .1, face - zt + .5), x, by + top + .05, oz + s * (zt + (face - zt) / 2 + .1), '#75777b'); put(to, 'smooth', box(w + .34, .2, .05), x, by + top - .02, oz + s * (face + .33), white); put(to, 'metal', box(w + .1, .02, .34), x, by + low + .02, oz + s * (face + .14), '#8a9298', 0, 0, s * an);
      for (const [c, ww] of wins) { const h = top - low - .34, y = by + (top + low) / 2 - .03, z = oz + s * (face + .012); put(to, 'smooth', soft(ww + .1, h + .1, .05, .012), x + c, y, z, '#fbfaf6'); put(to, 'gloss', box(ww, h, .03), x + c, y, z + s * .02, '#11171d'); put(to, 'smooth', box(.03, h, .05), x + c, y, z + s * .02, white); put(to, 'smooth', box(ww, .03, .05), x + c, y, z + s * .02, white); } };
    // this house: you can look in and out, so its dormers are hollow
    for (const [x, w, s, f, top, by, ty, wins] of [[-1.05, 2, 1, 3.12, 2.42, 1.15, 2.2, [-.63, 0, .63].map(c => [c, .56])], [.475, 5.05, -1, 3.59, 2.22, 1.2, 2.03, [[-2.17, .58], [-1.5, .58], [-.83, .58], [1.32, .42], [1.8, .42], [2.28, .42]]]]) {
      const low = rh - f * rh / hd - .05, zt = (rh - top) * hd / rh, sh = new T.Shape([[-w / 2, low], [w / 2, low], [w / 2, top], [-w / 2, top]].map(q => new T.Vector2(...q))); for (const [c, ww] of wins) { const h = new T.Path(); h.moveTo(c - ww / 2, by); h.lineTo(c + ww / 2, by); h.lineTo(c + ww / 2, ty); h.lineTo(c - ww / 2, ty); sh.holes.push(h); }
      put(R5, 'smooth', new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false }), x, 0, s * f - .03, white); for (const e of [-1, 1]) put(R5, 'smooth', new T.ExtrudeGeometry(new T.Shape([[-s * f, low], [-s * f, top], [-s * zt, top]].map(q => new T.Vector2(...q))), { depth: .06, bevelEnabled: false }).rotateY(PI / 2), x + e * (w / 2 + .01) - .03, 0, 0, white);
      put(R5, 'asphalt', box(w + .3, .1, f - zt + .5), x, top + .05, s * (zt + (f - zt) / 2 + .1), '#75777b'); put(R5, 'smooth', box(w + .34, .2, .05), x, top - .02, s * (f + .33), white); put(R5, 'metal', box(w + .1, .02, .34), x, low + .06, s * (f + .14), '#8a9298', 0, 0, s * an);
      for (const [c, ww] of wins) { const h = ty - by, y = (ty + by) / 2, z = s * (f + .02); for (const [px, py, pw, ph] of [[-ww / 2, 0, .05, h + .05], [ww / 2, 0, .05, h + .05], [0, h / 2, ww, .05], [0, -h / 2, ww, .05], [0, 0, .025, h], [0, h / 6, ww, .025], [0, -h / 6, ww, .025]]) put(R5, 'smooth', soft(pw, ph, .06, .005), x + c + px, y + py, z, '#fbfaf6'); const gl = new T.Mesh(new T.PlaneGeometry(ww, h), mat('gloss', 'out', -1, GLASS)); gl.position.set(x + c, y, z); gl.renderOrder = 3; roof.add(gl); }
    }
    for (let i = 0; i < 6; i++) put(R5, 'smooth', box(1.45, .012, .02), .82, 1.05 + i * .19, -3.635, '#b9b7b0'); for (const [px, pz, pw, pd] of [[-.64, 0, .07, 1.44], [.64, 0, .07, 1.44], [0, -.7, 1.35, .07], [0, .7, 1.35, .07]]) put(R5, 'metal', box(pw, .09, pd), 1.42 + px, rh - (1.42 + pz * Math.cos(an)) * rh / hd + .1, 1.42 + pz * Math.cos(an), '#4c5156', 0, 0, an);
    { const gl = new T.Mesh(new T.PlaneGeometry(1.26, 1.4).rotateX(-PI / 2 + an), mat('gloss', 'out', -1, GLASS)); gl.position.set(1.42, rh - 1.42 * rh / hd + .1, 1.42); gl.renderOrder = 3; roof.add(gl); }
    // the balcony on the driveway side
    { const B = [1, 'out', 1], bl = '#1b1d20'; put([1, 'out'], 'asphalt', soft(.66, .13, 1.83, .01), -3.58, -.05, 4.68, '#b0aeaa'); for (let i = 0; i <= 14; i++) put(B, 'metal', cyl(.008, .95, .008, 8), -3.88, .5, 3.79 + i * .127, bl); for (const z of [3.79, 5.57]) for (let i = 0; i < 5; i++) put(B, 'metal', cyl(.008, .95, .008, 8), -3.36 - i * .12, .5, z, bl); put(B, 'metal', box(.04, .03, 1.82), -3.88, .98, 4.68, bl); for (const z of [3.79, 5.57]) put(B, 'metal', box(.6, .03, .04), -3.6, .98, z, bl); X.segs[1].push([3.14, -5.1, 3.14, -4.25]); }
    // the two houses this one is attached to, on the west side
    { const A = [6, 'out'], W = 12.7, x = 3.42 + W / 2, z = 1.75, h = 5.7; X.row = new T.Group(); world.add(X.row); put(A, 'brick', box(W, h + .1, 9.1), x, h / 2 - .1, z, brick); put(A, 'brick', new T.ExtrudeGeometry(tri, { depth: W, bevelEnabled: false }).rotateY(PI / 2), 3.42, h, z, brick);
      for (const s of [-1, 1]) { put(A, 'roof', box(W + .1, .1, sl + .35), x + .06, h + .06 + rh / 2 - .06, z + s * (hd / 2 + .13), rc, 0, 0, s * an); put(A, 'smooth', box(W, .2, .03), x, h - .02, z + s * (hd + .1), white); put(A, 'metal', cyl(.07, W, .07, 12), x, h, z + s * (hd + .2), '#a9adb0', 0, PI / 2); } put(A, 'asphalt', cyl(.13, W, .13, 12), x, h + rh + .1, z, rc, 0, PI / 2);
      for (const i of [0, 1]) { const c = 3.42 + 3.17 + i * 6.35; put(A, 'brick', box(.62, 1.7, .7), c + 2.9, h + rh + .1, z - .1, brick); for (const [px, py, pw, ph, s] of [[-.6, 1.5, 2.9, 1.4, 1], [2.2, 1.05, .9, 2.1, 1], [-.4, 4.35, 2.5, 1.25, 1], [2, 4.35, .8, 1.25, 1], [-1.6, 4.35, 1.8, 1.25, -1], [1.5, 4.35, 1.8, 1.25, -1]]) { put(A, 'smooth', box(pw + .14, ph + .14, .06), c + px, py, z + s * 4.56, white); put(A, 'pane', box(pw, ph, .03), c + px, py, z + s * 4.585, '#59646c'); if (pw > 1) for (const q of [-1, 1]) put(A, 'fabric', box(pw * .13, ph, .034), c + px + q * pw * .435, py, z + s * 4.585, i ? '#8d8579' : '#6f7780'); if (pw > 1) for (const q of [-.17, .17]) put(A, 'smooth', box(.06, ph, .05), c + px + q * pw * 2, py, z + s * 4.59, white); }
        dormer(A, c - .6, 1.95, 1, 3.35, 2.1, .95, [-.6, 0, .6].map(c => [c, .5]), h + .06, z); dormer(A, c, i ? 5 : 3.6, -1, 3.05, 2.2, 1.14, (i ? [-2, -1.2, 1.2, 2] : [-1.3, -.5, .5, 1.3]).map(c => [c, .62]), h + .06, z); put(A, i ? 'brick' : 'smooth', box(6.1, 2.8, 2.9), c, 1.3, -4.4, i ? brick : '#d9d6cc'); put(A, 'asphalt', box(6.3, .14, 3.1), c, 2.76, -4.45, i ? '#8d979e' : '#5f7a45'); put(A, 'pane', box(4.6, 2, .04), c, 1.1, -5.86, '#59646c'); for (const q of [-2.33, -1.15, 0, 1.15, 2.33]) put(A, 'smooth', box(.07, 2.1, .07), c + q, 1.1, -5.87, white); put(A, 'smooth', box(4.7, .08, .07), c, 2.14, -5.87, white); } BLOCK[0].push([-16.2, -6.4, 12.75, 12.4]); }
    for (const x of [-3.05, 3.05]) for (const f of [0, 1]) put([f, 'out', 1], 'metal', cyl(.04, 2.9, .04, 12), x, 1.45, 6.48, '#a9adb0'); put(O0, 'metal', soft(1.3, .07, .75, .02), 2.1, 2.42, 6.78, '#3b3f42'); put(O0, 'gloss', soft(.05, .13, .03, .01), 1.55, 1.25, 6.44, '#16181b'); put([0, 'out'], 'asphalt', soft(1.1, .1, .5), 2.1, -.02, 6.68, '#b0aeaa'); put([0, 'out'], 'matt', soft(.7, .012, .4, .004), 2.1, .035, 6.7, '#4a453f');

    X.near = new T.Group(); world.add(X.near); furnish({ T, X, put, pb, box, cyl, ball, soft, lathe, flat }); outdoors({ T, X, put, pb, box, cyl, ball, soft, lathe, flat, V3, mat, Q, layer });
    const groups = [...floors, ground, roof, X.row, X.near]; for (const b of Object.values(bk)) { const g = new T.BufferGeometry(); for (const [n, a, s] of [['position', b.pos, 3], ['normal', b.nor, 3], ['color', b.col, 3], ['uv', b.uv, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); const m = new T.Mesh(g, mat(b.kind, b.zn, b.cut ? b.f : -1)); m.castShadow = m.receiveShadow = true; m.layers.enable(layer[b.zn]); groups[b.f].add(m); if (ROOMS[b.k]) (X.rooms[b.k].mesh ||= []).push(m); }

    // lamps: a fixture and a glowing part, which takes the colour of the real light
    LAMPS.forEach(([k, id, x, y, h, t]) => {
      const g = new T.Group(), out = k === 'out', z = zoneOf(k), gm = X.glows[id] ||= new T.MeshBasicMaterial({ color: '#000' }), m = (kind, c) => mat(kind, z, -1, { plain: 1, id: 'c' + c, prog: 'c', set: { color: c } }), dark = m('metal', '#26282b'), add = (q, a, y = 0, px = 0, pz = 0) => { const e = new T.Mesh(q, a); e.position.set(px, y, pz); g.add(e); }; g.position.set(-x, h, -y); (out ? ground : floors[ROOMS[k].f]).add(g);
      if (id === 'street') { add(cyl(.05, 4.4, .035), dark, -2.1, .5); add(soft(.75, .05, .12), dark, .08, .15); add(cyl(.09, .02), gm, .04); }
      else if (t === 's') { add(cyl(.05, .03, .05), m('smooth', '#f2f2f0'), .025); add(cyl(.036, .01), gm, .008); }
      else if (k === 'dining') for (const q of [-.6, 0, .6]) { add(lathe([[.02, .2], [.05, .19], [.17, .02], [.175, 0]]), mat('metal', z, -1, { plain: 1, id: 'shade', two: 1, set: { color: '#b5803d' } }), 0, 0, q); add(cyl(.005, .8), dark, .58, 0, q); add(ball(.05), gm, .05, 0, q); }
      else if (t === 'n') add(soft(.02, .012, 1.12, .004), gm); else if (t === 'w') { add(soft(.1, .24, .1, .02), out ? dark : m('smooth', '#f2f2f0'), 0, out ? -.05 : -.03); add(cyl(.032, .25), gm, 0, out ? -.05 : -.03); }
      else if (t === 'd') { add(cyl(.08, .02), dark, -.36); add(cyl(.008, .36), dark, -.18); add(cyl(.09, .1, .04), dark, .03); add(ball(.035), gm, -.01); }
      else if (t === 'j') { const e = new T.Group(); for (const [q, a, x] of [[soft(.03, .3, .3, .012), m('smooth', '#f4f3ef'), -.055], [soft(.012, .285, .285, .006), gm, -.036]]) { const o = new T.Mesh(q, a); o.position.x = x; e.add(o); } e.rotation.x = -.2; g.add(e); } // square light panel on the wall
      else if (out) { add(cyl(.035, .6), dark, -.35); add(ball(.075), gm); }
      else if (k === 'office') { add(cyl(.012, 1.6), dark, -.82); add(cyl(.15, .02), dark, -1.61); add(cyl(.17, .26, .13), gm); }
      else { add(ball(k === 'closet' ? .06 : .17, 4), gm); if (k !== 'closet') add(cyl(.004, .3), dark, .22); }
    });
    this.energy({ T, V3, box, cyl, soft, mat, mesh, sl, rh, hd, an }); this.skyAir({ T, V3, u, Q });

    // what each lamp shines on, drawn once: one tile per lamp in one big shadow picture
    const tile = Q.tile, at = X.atlas = new T.WebGLRenderTarget(tile * 8, tile * 6, { depthTexture: new T.DepthTexture(tile * 8, tile * 6, T.UnsignedIntType) }), lc = new T.PerspectiveCamera(140, 1, .1, 16); Object.assign(at.depthTexture, { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    floors.forEach((f, i) => f.position.y = i % 3 * UP[0]); roof.position.y = 5.76; scene.updateMatrixWorld(true); scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); renderer.setRenderTarget(at); renderer.clear(); renderer.autoClear = false;
    LAMPS.forEach((l, i) => { const z = zoneOf(l[0]); lc.layers.set(layer[z]); lc.position.set(-l[2], l[4] - ('ns'.includes(l[5]) ? .03 : 0) + (z === 'out' ? 0 : ROOMS[l[0]].f * UP[0]), -l[3]); lc.up.set(0, 0, -1); lc.lookAt(lc.position.x, lc.position.y - 1, lc.position.z); at.viewport.set(i % 8 * tile, (i >> 3) * tile, tile, tile); renderer.setRenderTarget(at); renderer.render(scene, lc); }); scene.overrideMaterial = null; renderer.autoClear = true; renderer.setRenderTarget(null); G.atlas.value = at.depthTexture;

    const sun = X.sunL = new T.DirectionalLight('#fff', 0), sm = Math.min(Q.sun, renderer.capabilities.maxTextureSize); sun.castShadow = true; sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 5, far: 120 }); Object.assign(sun.shadow, { bias: -.0003, normalBias: .025, radius: 1.6 }); scene.add(sun, sun.target);
    // the picture: drawn with real light levels, then soft contact shadows, glow and film colours. mirror: the scene upside down, for wet ground and shiny floors
    const HF = T.HalfFloatType, rt = o => new T.WebGLRenderTarget(4, 4, o), ps = { ao: { tD: 0, iP: new T.Matrix4(), px: 1, sc: 1 }, blur: { tA: 0, tD: 0, px: 1, nf: 1 }, down: { tA: 0, px: 1, first: 0 }, up: { tA: 0, px: 1 }, out: { tC: 0, tA: 0, tB: 0, tD: 0, nf: 1, fogC: new T.Color(), fogK: 0, fogN: 20, ex: 1, seed: 0, fade: 1, px: 1, sharp: 0 } };
    X.mirror = rt({ type: HF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); X.mcam = new T.PerspectiveCamera(); X.main = rt({ type: HF, samples: Q.ms, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); X.ao = [0, 1].map(() => rt({ depthBuffer: false })); X.bl = Array.from({ length: 7 }, () => rt({ type: HF, depthBuffer: false })); X.pass = {};
    for (const k in ps) X.pass[k] = new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader: POST[k], depthTest: false, depthWrite: false, blending: k === 'up' ? T.AdditiveBlending : T.NoBlending, uniforms: Object.fromEntries(Object.entries(ps[k]).map(([n, v]) => [n, u(n === 'px' || n === 'nf' ? new T.Vector2() : n[0] === 't' ? null : v)])) });
    const qm = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), qs = new T.Scene(), qc = new T.Camera(); qm.frustumCulled = false; qs.add(qm); X.draw = (m, to) => { qm.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };

    this.labels(); this.controls(renderer.domElement); this.ratio = clamp(devicePixelRatio || 1, ...Q.ratio); this.lean = false; this.pace = { t: [], at: 0, max: clamp(devicePixelRatio || 1, 1, Q.ratio[1]) };
    const size = this.size = () => { const a = this.$('.app'), w = a.clientWidth, h = a.clientHeight; if (!w) return; const dpr = Math.min(devicePixelRatio || 1, 2); if (this.W !== w || this.Hh !== h || renderer.getPixelRatio() !== dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); } cam.aspect = w / h; cam.updateProjectionMatrix(); this.W = w; this.Hh = h; const W = w * this.ratio | 0, H = h * this.ratio | 0, k = this.lean ? .3 : Q.mirror; X.main.setSize(W, H); for (const q of X.ao) q.setSize(W * Q.ao | 0, H * Q.ao | 0); X.bl.forEach((q, i) => q.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); X.mirror.setSize(Math.max(2, W * k | 0), Math.max(2, H * k | 0)); };
    this.ro = new ResizeObserver(size); this.ro.observe(this.$('.app')); size(); this.yaw = sunAt(Date.now()).el < -.03 ? -.95 : -2.35; this.pitch = .22; this.zoom = 1; this.fade = 0; this.ready = false; this.air = this.shK = this.envK = null;
    this.sunSky(); renderer.setRenderTarget(X.main); const go = () => { this.ready = true; }; (renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve()).then(go, go); renderer.setRenderTarget(null); // compile everything first, so the first turn is smooth
  }

  // ---------- panels, heat pump, battery and the streams ----------
  energy({ T, V3, box, cyl, soft, mat, mesh, sl, rh, hd, an }) {
    const X = this.three, { floors, world, roof } = X, o = new T.Object3D(), basic = p => new T.MeshBasicMaterial(p), bright = (c, k) => new T.Color(c).multiplyScalar(k);
    const pm = mat('gloss', 'out', -1, { plain: 1, id: 'panel', phys: 1, set: { color: '#0b1430', clearcoat: 1, clearcoatRoughness: .03, metalness: .4, roughness: .3 }, more: s => { // each panel glows with its own power
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float w;attribute vec2 cell;varying float vP;varying vec2 vU;void main(){vP=w;vU=cell;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vP;varying vec2 vU;void main() {').replace('#include <map_fragment>', 'vec2 cg=abs(fract(vU*vec2(6.,10.))-.5);float ln=smoothstep(.455,.485,max(cg.x,cg.y)),ed=smoothstep(.485,.49,max(abs(vU.x-.5),abs(vU.y-.5)));diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.16,.2,.28),ln*.7),vec3(.02),ed);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vP*step(.5,gN.y)*(vec3(1.,.55,.12)*(.05+.9*pow(.5+.5*sin(vU.y*5.+vL.x*.9-time*2.2),10.))*(1.-ln*.6)*(1.-ed));'); } });
    const panels = (ids, size, putAt, to) => { const g = box(...size), w = new T.InstancedBufferAttribute(new Float32Array(ids.length), 1), m = new T.InstancedMesh(g, pm, ids.length); g.setAttribute('cell', g.attributes.uv.clone()); g.setAttribute('w', w); ids.forEach((_, n) => { putAt(n); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); X.panels.push({ ids, w }); };
    panels(ROOF, [1.13, .045, 1.72], n => { const q = n > 3 ? 4.78 : .99; o.position.set(-1.77 + n % 4 * 1.16, q * Math.sin(an) + .14 * Math.cos(an), -(hd - q * Math.cos(an)) - .14 * Math.sin(an)); o.rotation.set(-an, 0, 0); }, roof); panels(SHED, [1.13, .045, 1.72], n => { o.position.set(-6.08 + n % 2 * 1.16, 1.87, -15.4 - (n >> 1) * 1.8); o.rotation.set(0, 0, n % 2 ? -.2 : .2); }, floors[3]);
    mesh(soft(.48, 1.38, 1.15, .03).translate(-3.65, .82, 1.6), '#e4e6e8'); mesh(soft(.55, .08, 1.05, .01).translate(-3.65, .06, 1.6), '#5b6069'); mesh(cyl(.46, .02, .46, 48).rotateZ(PI / 2).translate(-3.892, .9, 1.6), '#17191c', 'matt'); for (let i = 1; i < 6; i++) mesh(new T.TorusGeometry(i * .088, .005, 6, 48).rotateY(PI / 2).translate(-3.955, .9, 1.6), '#2c2f33', 'metal');
    const fan = X.fan = new T.Group(); fan.position.set(-3.915, .9, 1.6); floors[0].add(fan); for (let i = 0; i < 3; i++) mesh(soft(.015, .36, .16, .006).translate(0, .22, 0), '#8f979f', 'smooth', fan).rotation.x = i * 2.094; mesh(cyl(.06, .05).rotateZ(PI / 2), '#8f979f', 'smooth', fan);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, '#fff'], [.18, '#ffffff90'], [.5, '#ffffff1a'], [1, '#fff0']].forEach(q => gr.addColorStop(...q)); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128); const map = new T.CanvasTexture(cv), glow = { map, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
    const spr = (s, c, op, to, x = 0, y = 0, z = 0) => { const q = new T.Sprite(new T.SpriteMaterial({ ...glow, color: c, opacity: op })); q.scale.setScalar(s); q.position.set(x, y, z); to.add(q); return q; };
    X.hpGlow = spr(2.4, '#ff7d5c', 0, floors[0], -4, .9, 1.6); const hh = X.hpHit = new T.Mesh(box(1.1, 1.8, 1.8), basic({ visible: false })); hh.position.set(-3.65, .8, 1.6); hh.userData.k = 'hp'; floors[0].add(hh);
    const cell = X.cell = new T.Group(); world.add(cell); mesh(soft(.9, .16, .9, .04), '#2b3038', 'metal', cell); mesh(soft(.9, .12, .9, .04).translate(0, 2.56, 0), '#2b3038', 'metal', cell); for (const a of [-.39, .39]) for (const b of [-.39, .39]) mesh(cyl(.02, 2.45).translate(a, 1.3, b), '#9aa3ab', 'metal', cell); // battery: a glass column with a glowing charge
    X.bat = new T.Mesh(cyl(.27, 1, .27, 40), basic({ color: '#5fe08f' })); const tube = new T.Mesh(cyl(.33, 2.4, .33, 48).translate(0, 1.3, 0), mat('gloss', 'out', -1, GLASS)); tube.renderOrder = 3; cell.add(X.bat, tube); X.batGlow = spr(3.4, '#4be08a', .3, cell, 0, 1.3);
    // the mirror doors of the bedroom closet: a real mirror while you walk upstairs (see picture), plain shiny panels otherwise
    X.look2 = new T.Group(); X.look2.visible = false; X.look2.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 }); X.look2.cam = new T.PerspectiveCamera(); floors[1].add(X.look2); { const m = X.look2.mat = new T.ShaderMaterial({ uniforms: { t: { value: X.look2.rt.texture }, m: { value: new T.Matrix4() } }, vertexShader: 'uniform mat4 m;varying vec4 q;void main(){vec4 w=modelMatrix*vec4(position,1.);q=m*w;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform sampler2D t;varying vec4 q;void main(){gl_FragColor=vec4(texture2DProj(t,q).rgb*vec3(.9,.93,.92),1.);}' }); for (const [x, z] of [[.38, 2.347], [1.1, 2.31]]) { const p = new T.Mesh(new T.PlaneGeometry(.72, 2.27), m); p.position.set(-x, 1.17, z); X.look2.add(p); } }
    X.sound = {}; for (const [k, [, x, y, up, , , h]] of Object.entries(SONOS)) { const g = new T.Group(); g.position.set(-x, up, -y); floors[ROOMS[k].f].add(g); X.sound[k] = { halo: spr(1.2, '#b388ff', .5, g, 0, h / 2), rings: [0, 1, 2].map(() => { const q = new T.Mesh(new T.RingGeometry(.96, 1, 64).rotateX(-PI / 2), basic({ color: bright('#c79bff', 2), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); q.position.y = h; g.add(q); return q; }) }; }
    // streams of light: number and speed follow the real power and traffic. Yellow and orange is power, blue is internet
    const buf = (n, v = 0) => new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(v), 3)), dots = (n, c, k, v) => { const q = new T.Points(buf(n, v), new T.PointsMaterial({ ...glow, size: .5, color: bright(c, k) })); q.frustumCulled = false; q.renderOrder = 5; world.add(q); return q; };
    for (const [key, c] of [['solar', '#ffc23d'], ['shed', '#ffc23d'], ['bat', '#ffd84d'], ['grid', '#ff9a2e'], ['car', '#ffc23d'], ['hp', '#ff7a3c'], ['down', '#35d6ff'], ['up', '#4a7dff']]) { const pts = dots(160, c, 3), ln = new T.Line(buf(61), new T.LineBasicMaterial({ color: bright(c, 1.6), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); ln.frustumCulled = false; ln.renderOrder = 5; world.add(ln); X.flows.push({ key, pts, ln, w: 0, ph: 0, c: new T.QuadraticBezierCurve3(V3(), V3(), V3()) });  }
    X.spk = dots(180, '#fff3d6', 2.5, -999);
  }

  // ---------- sky, rain, snow ----------
  skyAir({ T, V3, u, Q }) {
    const X = this.three, C = () => u(new T.Color()), U = X.su = { a: C(), b: C(), h: C(), s: u(V3(0, 1, 0)), m: u(V3(-.35, .5, .62).normalize()), sunC: C(), fogC: C(), top: C(), low: C(), move: u(new T.Vector2()), cover: u(0), fog: u(0), night: u(0), disc: u(1), flash: u(0) }, sg = new T.SphereGeometry(380, 48, 32);
    const sm = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: DOME }); X.sky = new T.Mesh(sg, sm); X.sky.frustumCulled = false; X.sky.renderOrder = -1; X.scene.add(X.sky); X.skyScene = new T.Scene(); X.skyScene.add(new T.Mesh(sg, sm)); X.pmrem = new T.PMREMGenerator(X.renderer);
    // what shiny things mirror indoors: a plain room with two bright windows and lamps
    const rs = new T.Scene(), b = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); rs.add(m); }; b(10, 5, 10, 0, 1, 0, '#8d857a', .45); b(9.9, .1, 9.9, 0, 3.4, 0, '#d8d2c8', .7); b(9.9, .1, 9.9, 0, -1.4, 0, '#7a5b3d', .4); b(2.4, 1.8, .1, -1.5, 1, 4.9, '#cfe0f2', 5); b(.1, 1.8, 2, 4.9, 1, -1, '#cfe0f2', 4); for (const x of [-2, 0, 2]) b(.5, .05, .5, x, 3.3, 0, '#ffe2b8', 9); b(1, 3, 2, -4, 0, -3, '#3a322b', .4);
    const indoor = X.pmrem.fromScene(rs, .03).texture; for (const [z, Z] of Object.entries(X.zones)) if (z !== 'out') for (const m of Z.mats) m.envMap = indoor;
    // rain, splashes and snow move in the graphics chip and stay out of the house and the garage
    const DROP = 'uniform float time,roofY,show;uniform vec3 blow,at;attribute vec2 e;varying float a;bool inside(vec3 q){return (abs(q.x)<3.5&&q.z>-3.1&&q.z<6.6&&q.y<roofY+3.4-abs(q.z-1.75)*.71)||(q.x>-4.6&&q.x<3.5&&q.z>-6.45&&q.z<=-2.9&&q.y<3.)||(q.x<-3.5&&q.x>-7.5&&q.z<-13.9&&q.z>-21.1&&q.y<1.75);}', A = X.air = { time: this.G.time, blow: this.G.blow, roofY: u(5.8), col: C(), at: u(V3()) };
    const drops = (n, two) => { const a = new Float32Array(n * 3 * two), e = new Float32Array(n * two * 2); for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, q = Math.sqrt(Math.random()) * 24, y = Math.random() * 24, z = Math.random(); for (let j = 0; j < two; j++) { a.set([Math.cos(an) * q, y, Math.sin(an) * q], (i * two + j) * 3); e.set([j, z], (i * two + j) * 2); } } return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(a, 3)).setAttribute('e', new T.BufferAttribute(e, 2)); };
    const wm = (v, f) => new T.ShaderMaterial({ uniforms: { ...A, show: u(0) }, transparent: true, depthWrite: false, vertexShader: DROP + 'void main(){vec3 q=position;q.xz+=at.xz;' + v + '}', fragmentShader: 'uniform vec3 col;uniform float show;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*show' + f + ');}' }), K = X.count = Q.drops, M = 'vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=';
    X.rain = new T.LineSegments(drops(K[0], 2), wm('q.y=mod(q.y-time*(17.+e.y*6.),24.);q.xz-=blow.xz*(q.y-6.)*.55;a=inside(q)?0.:(1.-e.x)*.8+.05;q+=normalize(vec3(-blow.x*.55,1.,-blow.z*.55))*e.x*.55;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);', '')); X.rain.material.fragmentShader = 'uniform vec3 col;uniform float show;varying float a;void main(){gl_FragColor=vec4(col,a*show);}';
    X.splash = new T.Points(drops(K[1], 1), wm('float t=fract(time*1.9+e.y*7.),k=floor(time*1.9+e.y*7.);q.xz+=2.*vec2(sin(k*12.9+e.y*40.),cos(k*7.7+e.y*60.));q.y=.02;a=inside(q)?0.:(1.-t)*.35;' + M + '(30.+130.*t)/-m.z;', '*smoothstep(.5,.42,r)*smoothstep(.26,.4,r)'));
    X.snow = new T.Points(drops(K[2], 1), wm('q.y=mod(q.y-time*(1.1+e.y),24.);q.x+=sin(time*.9+e.y*30.)*.5;q.z+=cos(time*.7+e.y*50.)*.5;q.xz-=blow.xz*(q.y-6.)*1.3;a=inside(q)?0.:.9;' + M + 'min(26.,(40.+50.*e.y)/-m.z);', '*smoothstep(.5,.12,r)'));
    for (const q of [X.rain, X.splash, X.snow]) { q.frustumCulled = q.visible = false; q.renderOrder = 4; X.world.add(q); } X.bolt = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(384), 3)), new T.LineBasicMaterial({ color: new T.Color(9, 10, 14), transparent: true })); X.bolt.frustumCulled = X.bolt.visible = false; X.scene.add(X.bolt);
  }
  sunSky() { const X = this.three, U = X.su; U.disc.value = 0; const t = X.pmrem.fromScene(X.skyScene, .01, 1, 500); U.disc.value = 1; X.envRT?.dispose(); X.envRT = t; for (const m of X.zones.out.mats) m.envMap = t.texture; } // the sky as a light source, renewed only when it changed

  // ---------- controls ----------
  controls(el) {
    const ps = new Map(); let moved = 0, pinch = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 1) moved = 0; else moved = 9; pinch = 0; this.two = ps.size > 1; this.touch = performance.now(); });
    el.addEventListener('pointermove', e => {
      const o = ps.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1], m = this.me; ps.set(e.pointerId, [e.clientX, e.clientY]); this.touch = performance.now(); moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return;
      if (this.view === 'walk') { m.a += dx * .0032; m.p = clamp(m.p + dy * .0032, -1.3, 1.3); }
      else if (ps.size > 1) { const [a, b] = [...ps.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom = clamp(this.zoom * pinch / q, .25, 1.6); pinch = q; }
      else if (this.sTo) { const q = 2 * .176 * this.D / this.Hh; this.pan = [clamp(this.pan[0] + dx * q, -16, 16), clamp(this.pan[1] + dy * q, -14, 14)]; } else { this.yaw -= dx * .005; this.pitch = clamp(this.pitch + dy * .004, .02, 1.45); }
    });
    const up = e => { const had = ps.delete(e.pointerId); this.two = ps.size > 1; if (had && !ps.size && moved < 6 && e.type === 'pointerup' && this.view !== 'tour') this.tap(e); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.touch = performance.now(); if (this.view === 'walk') { const f = clamp(e.deltaY, -60, 60) * .02, m = this.me; m.vx += Math.sin(m.a) * f; m.vz += Math.cos(m.a) * f; } else this.zoom = clamp(this.zoom * (1 + e.deltaY * .001), .25, 1.6); }, { passive: false });
  }
  tap(e) { if (this.view !== 'walk') return super.tap(e); const k = this.roomAt(); k ? this.room(k) : this.close(); }
  level() { return clamp(Math.round(this.me.y / UP[0] - .1), 0, 2); }
  roomAt() { const m = this.me, f = this.level(); return Object.keys(ROOMS).find(k => { const r = ROOMS[k], [a, b, c, d] = r.b; return r.out ? !f && m.x > a && m.x < c && m.z > b && m.z < d : r.f === f && this.inside((PLAN[k] || r).p, -m.x, -m.z); }) || null; }
  stairs(x, y) { // height on the stairs above the floor they start from, or null
    if (x > -1.98 || x < -3.02 || y < -3.27 || y > -.55) return null; return clamp((y < -2.4 ? Math.atan2(-(x + 2), -(y + 2.4)) / PI * 8 : y < -1.45 ? 4 + (y + 2.4) / .95 * 5 : 9 + Math.atan2(y + 1.45, -(x + 2)) / PI * 8) / 13) * UP[0];
  }
  stroll(dt) {
    const m = this.me, on = (...k) => +k.some(q => this.keys.has(q)), f = clamp(on('KeyW', 'ArrowUp') + !!this.two) - on('KeyS', 'ArrowDown'), s = on('KeyD') - on('KeyA'), v = (on('ShiftLeft', 'ShiftRight') ? 4.2 : 2) / (Math.hypot(f, s) || 1), k = 1 - Math.exp(-dt * 9), R = .19; m.a += (on('ArrowLeft') - on('ArrowRight')) * dt * 1.7;
    m.vx += ((-Math.sin(m.a) * f + Math.cos(m.a) * s) * v - m.vx) * k; m.vz += ((-Math.cos(m.a) * f - Math.sin(m.a) * s) * v - m.vz) * k; const F = this.level(), n = Math.max(1, Math.ceil(Math.hypot(m.vx, m.vz) * dt / .05)); let x = -m.x, y = -m.z; const off = (qx, qy) => { const q = Math.hypot(qx, qy); if (q < R && q > 1e-5) { x += qx / q * (R - q); y += qy / q * (R - q); } return q; };
    for (let i = 0; i < n; i++) {
      x -= m.vx * dt / n; y -= m.vz * dt / n; for (const [a, b, c, d] of this.three.segs[F]) { const ex = c - a, ey = d - b, t = clamp(((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey || 1)); off(x - a - ex * t, y - b - ey * t); }
      if (this.stairs(x, y) == null) for (const [a, b, w, d] of BLOCK[F]) if (off(x - clamp(x, a, a + w), y - clamp(y, b, b + d)) <= 1e-5) { const e = [x - a, a + w - x, y - b, b + d - y], j = e.indexOf(Math.min(...e)); if (j < 2) x = j ? a + w + R : a - R; else y = j > 2 ? b + d + R : b - R; }
    }
    const r = Math.max(1, Math.hypot(x, y) / 40); m.x = -x / r; m.z = -y / r; const h = this.stairs(x, y), c = h == null ? [0, 1, 2].map(i => i * UP[0]) : [h, h + UP[0]]; let to = c.reduce((a, b) => Math.abs(b - m.y) < Math.abs(a - m.y) ? b : a); if (h == null && !to && (ROOMS[this.roomAt()]?.out ?? 1)) to = -.08 + (this.three.dip?.(x, y) || 0); m.y += (to - m.y) * (1 - Math.exp(-dt * 10));
  }

  // ---------- as sharp as the computer can keep up with ----------
  // Looks at the middle frame time of about two seconds. Slower than 28 pictures a second: a little less sharp. Fast: a little sharper. A step that did not help is taken back, because then the pixels are not what holds it up (a laptop saving power also stops at 30 a second)
  keepUp(now) {
    const p = this.pace; if (p.last && now - p.last < 400) p.t.push(now - p.last); p.last = now; if (now < p.at) { p.t.length = 0; return; } if (p.t.length < 30 || p.t.length < 100 && p.t.reduce((a, b) => a + b, 0) < 2000) return; const ms = p.t.sort((a, b) => a - b)[p.t.length >> 1]; p.t.length = 0; p.ms = ms;
    const to = (r, lean, why) => { p.was = [this.ratio, this.lean, ms, why, r]; this.ratio = r; this.lean = lean; this.size(); p.at = now + 700; }, w = p.was; p.was = null;
    if (w && w[3] === 'less' && w[4] < w[0] && ms > w[2] * .93) { this.ratio = w[0]; p.floor = now + 6e5; this.size(); p.at = now + 700; return; }
    if (w && w[3] === 'more' && ms > Math.max(23, w[2] * 1.25)) { this.ratio = w[0]; this.lean = w[1]; p.top = now + 120000; this.size(); p.at = now + 700; return; }
    if (ms > 36 && !(p.floor > now)) { if (!this.lean) to(this.ratio, true, 'less'); else if (this.ratio > .8) to(Math.max(.8, this.ratio * .85), true, 'less'); }
    else if (ms < 21 && !(p.top > now)) { if (this.ratio < p.max) to(Math.min(p.max, this.ratio * 1.15), this.lean, 'more'); else if (this.lean) to(this.ratio, false, 'more'); }
  }

  // ---------- every frame ----------
  frame(now) {
    const T = this.T3, X = this.three, dt = clamp((now - this.last) / 1000, 0, .1), msg = this.$('.msg').style; this.last = now; if (!this.ready) { msg.opacity = 1; this.born = now; return; } if (msg.opacity !== '0') msg.opacity = 0; const age = (now - this.born) / 1000; if (!this._h || !this.W) return;
    const G = this.G, U = X.su, walk = this.view !== 'house', _c = this._c ||= new T.Color(), _d = this._d ||= new T.Color(), v3 = this._v ||= new T.Vector3(), soon = k => 1 - Math.exp(-dt * k); G.time.value = age; this.fade = clamp(this.fade + dt * 1.6);
    if (age > 6 && !document.hidden) this.keepUp(now);
    if (this.T != null) { if (this.playing) { this.T += dt * 864e5 / 45; this.$('input').value = (this.T - this.t0) / 86400; } if (this.T >= this.t1) { this.T = this.t1; this.hold += dt; if (this.playing && this.hold > 2) this.leaveReplay(); } else this.hold = 0; }
    this.s = clamp(this.s + (this.sTo ? dt : -dt) / 1.5); this.e += (this.eTo - this.e) * soon(3.2); if (Math.abs(this.eTo - this.e) < .0005) this.e = this.eTo;
    const at = this.T ?? Date.now(), sT = this.sunTime(at), { el, az } = sunAt(sT), day = clamp((el + .09) / .3), night = 1 - day, dusk = Math.exp(-(((el - .035) / .1) ** 2)), S = ease(this.s), low = 1 - S;
    // weather, easing from one state to the next
    const real = this.st(SKY), wt = skyOf(this.look.w ? { state: this.look.w, attributes: { temperature: real?.attributes?.temperature, wind_speed: /pour|light/.test(this.look.w) ? 32 : 9, wind_bearing: 230 } } : real), W = this.air ||= { ...wt, mx: 0, mz: 0, wetness: clamp(wt.rain * 2), cover: wt.snow }; W.now = wt; for (const k of ['cloud', 'rain', 'snow', 'fog', 'storm', 'wx', 'wz']) W[k] += (wt[k] - W[k]) * soon(1.3); W.cover += (wt.snow - W.cover) * soon(.5); W.wetness += (clamp(wt.rain * 2) - W.wetness) * soon(.5);
    const c = W.cloud, sunny = 1 - .94 * c ** 1.4; W.mx += (W.wx * .04 + .004) * dt; W.mz += W.wz * .04 * dt; U.move.value.set(W.mx, W.mz); G.blow.value.set(W.wx, Math.hypot(W.wx, W.wz), W.wz); G.wet.value = W.wetness * low; G.white.value = W.cover * low;
    let flash = 0; if (W.storm > .5 && this.T == null) { // lightning, at most once every six seconds and soft, so it never flickers
      if (now > (this.nextBolt || 0)) { this.nextBolt = now + 6000 + Math.random() * 9000; this.boltAt = now; const g = X.bolt.geometry, p = g.attributes.position, a = (this.ya || 0) + PI + (Math.random() - .5) * 1.1, R = () => Math.random() - .5; let n = 0; const run = (x, y, z, k, l) => { for (let i = 0; i < k && n < 126; i++) { const q = [x + R() * l, y - l * .6, z + R() * l]; p.setXYZ(n++, x, y, z); p.setXYZ(n++, ...q); if (Math.random() < .16 && k > 8) run(...q, 6, l * .7); [x, y, z] = q; } }; run(Math.sin(a) * 170, 95, Math.cos(a) * 170, 26, 7); p.needsUpdate = true; g.setDrawRange(0, n); } flash = Math.exp(-(now - this.boltAt) / 260); }
    X.bolt.visible = flash > .06 && S < .5; X.bolt.material.opacity = flash;
    const dir = U.s.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), C = (o, a, b) => o.set(a).lerp(_c.set(b), day); // south is the garden side, -z
    C(U.a.value, '#080d1f', '#2468c4').lerp(C(_d, '#0e1118', '#7f8b97'), c * .9); C(U.b.value, '#1a2540', '#a9cdec').lerp(C(_d, '#1c212b', '#aab3bc'), c * .9); C(U.fogC.value, '#161d2b', '#a9c0d4').lerp(C(_d, '#1a1f29', '#b0b9c1'), c); for (const [q, k] of [[U.a, .5], [U.b, .9], [U.fogC, .8]]) q.value.multiplyScalar(1 + k * day); if (S) for (const q of [U.a, U.b, U.fogC]) q.value.lerp(_c.set('#10131a'), S * .85);
    U.h.value.set('#ff7a35').multiplyScalar(dusk * (1.9 - c * .95) * (1 - W.fog) * low); U.sunC.value.set('#fff0d8').lerp(_c.set('#ff7a35'), clamp(1.15 - el * 4.2)).multiplyScalar(clamp((el + .03) * 14) * sunny * (1 - .85 * clamp(W.rain * 1.5)) * low); U.cover.value = c * low; U.fog.value = clamp(W.fog); U.night.value = night * (1 - c * .97) * low; U.flash.value = flash * .5;
    C(U.top.value, '#1b2130', '#ffffff').lerp(C(_d, '#11141b', '#b9c1c9'), c * .8).lerp(_c.set('#ff9a6a'), dusk * .55 * (1 - c * .8)); C(U.low.value, '#080a10', '#8e9cab').lerp(_c.set('#6a3a4a'), dusk * .4 * (1 - c * .8)); U.top.value.multiplyScalar(1 + 1.3 * day); U.low.value.multiplyScalar(1 + .9 * day);
    const key = [el.toFixed(2), az * 8 | 0, c.toFixed(1), W.fog.toFixed(1), S.toFixed(1), flash > .5].join(), month = new Date(sT).getMonth(); if (key !== this.envK && now - (this.envAt || 0) > 400) { this.envK = key; this.envAt = now; this.sunSky(); }
    if (this.mon !== month) { this.mon = month; X.crowns.forEach(q => { q.visible = month > 3 && month < 10; q.material.color.set(month > 8 ? '#b98a3c' : '#7fae52'); }); const g = clamp(1 - Math.abs(month - 5.5) / 5); X.land.material.color.set('#8a9360').lerp(_c.set('#6fa048'), g); X.blades.material.color.set('#e6dab0').lerp(_c.set('#ffffff'), .35 + g * .65); }

    // the house opens, or its floors slide next to each other
    const out = ease(clamp(this.s * 1.6)), dn = 1 - ease(clamp(this.s * 1.6 - .6)), lay = this.spots(), open = Math.max(this.e, out), cut = open < .02 ? 99 : mix(3, 1.12, ease(clamp(open * 1.4)));
    X.floors.forEach((f, i) => { const n = i % 3; f.scale.setScalar(1 + (TILES[i][5] - 1) * out); f.position.set(-lay.at[i][0] * out, (n * UP[0] + n * 3.1 * this.e) * dn, -lay.at[i][1] * out); if (i < 3) X.cuts[i].value = i > 1 && cut < 50 ? cut - .6 : cut; });
    X.roof.position.y = 5.76 + 8.2 * this.e + 45 * S; X.ground.position.y = -70 * S; X.roof.visible = X.ground.visible = S < .8; { const p = X.cam.position, hide = !walk && (this.eTo || this.sTo || p.x > 6 && p.y < 16) ? 1 : 0; this.rowK = clamp((this.rowK ?? hide) + (hide ? dt : -dt) * .7); X.row.position.y = -12 * ease(this.rowK); X.row.visible = this.rowK < 1 && S < .8; const hn = !walk && (p.x < -5 && p.y < 17 || this.eTo && p.x < 2) ? 1 : 0; this.nearK = clamp((this.nearK ?? hn) + (hn ? dt : -dt) * .7); X.near.position.y = -13 * ease(this.nearK); X.near.visible = this.nearK < 1 && S < .8; } /* the neighbours sink away when they would stand in front */ const core = v3.set(0, 2.6 + 2.6 * this.e, 1.2).clone();
    const sun = X.sunL; sun.color.copy(U.sunC.value); sun.intensity = 9 * clamp(el * 9 + .15); if (el < -.05) { sun.color.set('#8ea9e0'); sun.intensity = 1.9 * (1 - c * .72) * low; } sun.target.position.set(0, 0, -2); sun.position.copy(el > -.02 ? dir : v3.set(.4, .8, .4)).multiplyScalar(60).add(sun.target.position);
    const sk = [az * 300 | 0, el * 300 | 0, this.e.toFixed(3), this.s.toFixed(3), month, this.doorK, this.rowK?.toFixed(2), this.nearK?.toFixed(2)].join(); if (sk !== this.shK && now - (this.shAt || 0) > 60) { this.shK = sk; this.shAt = now; X.renderer.shadowMap.needsUpdate = true; }

    // lamps in their real colour and brightness
    const lc = this.lampCol ||= {}, zl = {}; for (const id in X.glows) { const o = lc[id] ||= [0, 0, 0], k = soon(6); (id === 'street' || id === 'homes' ? (id === 'homes' ? [.13, .13, .13] : [1.1, .72, .4]).map(v => v * clamp(1.4 - day * 2.4)) : this.lampOf(id)).forEach((v, i) => o[i] += (v - o[i]) * k); X.glows[id].color.setRGB(...o).multiplyScalar(7); if (Math.max(...o) < .02) X.glows[id].color.setScalar(.008 + day * .25); }
    const sl = _d.copy(U.b.value).lerp(U.a.value, .35); { const g = (sl.r + sl.g + sl.b) / 3; sl.setRGB(mix(sl.r, g * 1.12, .78), mix(sl.g, g * 1.02, .78), mix(sl.b, g * .92, .78)); } for (const [z, Z] of Object.entries(X.zones)) {
      const sum = [0, 0, 0], ot = z === 'out'; Z.L.forEach((l, i) => { const q0 = lc[l[1]], av = (q0[0] + q0[1] + q0[2]) / 3, q = !ot && q0[2] > q0[0] * .2 && q0[1] > q0[0] * .5 ? q0.map(v => mix(v, av, .42)) : q0, /* the eye gets used to warm white light */ n = Z.L.filter(o => o[1] === l[1]).length, k = l[1] === 'street' ? 55 : (ot ? 9 : l[5] === 'n' ? 2.2 : l[5] === 's' ? 9 : 7) / n ** .62; Z.u.lampC.value[i].set(...q).multiplyScalar(k); q.forEach((v, j) => sum[j] += v * k); }); const b = zl[z] = sum.map(v => mix(v, (sum[0] + sum[1] + sum[2]) / 3, .4) / Z.area * .6);
      if (ot) continue; let wa = 0; Z.W.forEach((w, i) => { Z.u.winC.value[i].set(sl.r, sl.g, sl.b).multiplyScalar(1.5 * (1 + sunny * day * .8)); wa += w.area; }); const f = clamp(wa / Z.area * 1.6, .03, .5) * (z === 'top' ? 4 : 1), lift = open * (.03 + .79 * day), am = Z.u.amb.value.set(sl.r * f + b[0] + .008 + lift * .8, sl.g * f + b[1] + .008 + lift * .86, sl.b * f + b[2] + .008 + lift), e = clamp((am.x + am.y + am.z) * .5, .015, 1.2); for (const m of Z.mats) m.envMapIntensity = e; Z.lum = (am.x + am.y + am.z) / 3;
    }
    { const Z = X.zones.out; Z.W.forEach((w, i) => Z.u.winC.value[i].set(...(w.k ? zl[zoneOf(w.k)] : [0, 0, 0])).multiplyScalar(1.5 * low * (1 - open))); const mo = night * low * (1 - open * .5); Z.u.amb.value.set(.05 * mo, .065 * mo, .1 * mo).addScalar(flash * 1.2 + open * .12); for (const m of Z.mats) m.envMapIntensity = .85 + S * 1.2 + night * 2.3; }
    for (const k in ROOMS) { const q = X.rooms[k], h = (q.pulse *= Math.exp(-dt * 1.6)) * .5 + (this.sel === k && !walk ? .14 : 0); if (q.mesh && !ZONE[k]) for (const m of q.mesh) m.material.hiU.value.set(h, h * .75, h * .4); }
    for (const d of X.swing) { d.v = (d.v || 0) + ((walk && X.cam.position.distanceTo(d.at) < 2.6 ? 1 : 0) - (d.v || 0)) * soon(3.5); if (d.slide) d.g.position.set(d.home.x + d.slide[0] * d.v * .95, d.home.y, d.home.z + d.slide[1] * d.v * .95); else { d.g.rotation.y = mix(d.from, d.to, d.v); this.doorK = d.v.toFixed(2); } }
    for (const k in X.sound) { const q = X.sound[k], p = this.tune(k), v = p ? .5 + .5 * (p.attributes.volume_level ?? .3) : 0; q.halo.visible = !!p; q.rings.forEach((m, i) => { const t = (age * .5 + i / 3) % 1; m.visible = !!p; m.scale.setScalar((.2 + t * 1.2) * (walk ? .45 : 1)); m.material.opacity = (1 - t) * v * (walk ? .3 : 1); }); }

    // energy. Battery power: + charges, - gives back. Net power: + from the grid, - to the grid
    const w = Object.fromEntries(Object.keys(P).map(k => [k, this.num(P[k])])), each = (w.solar || 0) / 14, sum = (a, b, n) => a == null && b == null ? each * n : (a || 0) + (b || 0), minus = v => v == null ? null : -v, hot = (w.hp || 0) > 60, run = clamp((w.hp || 0) / 3000); w.house = w.net == null ? null : Math.max(0, w.net + (w.solar || 0) - (w.bat || 0));
    for (const q of X.panels) { q.ids.forEach((id, i) => { q.w.array[i] += (clamp((this.num(id) ?? each) / 380) ** .5 - q.w.array[i]) * .05; }); q.w.needsUpdate = true; }
    const home = ease(clamp(Math.max(this.e, this.s, +walk) * 1.5)), F2 = X.floors[2].position, k2 = 1 - .4 * home, soc = clamp((w.soc ?? 0) / 100), cp = X.cell.position; X.cell.scale.setScalar(k2); cp.set(mix(4.6, F2.x + 2.5, home), (F2.y + .1) * home, mix(1.4, F2.z + 3.75, home)); this.lab.bat.pos.copy(cp).y += 3.3 * k2;
    X.bat.scale.y = Math.max(.03, 2.3 * soc); X.bat.position.y = .12 + X.bat.scale.y / 2; X.bat.material.color.set(soc < .2 ? '#ff8a5c' : '#3fd07a').multiplyScalar(1.1 + .25 * Math.sin(age * 2)); X.batGlow.material.opacity = .12 + .12 * night; this.fan = (this.fan || 0) + (hot ? .8 + run * 1.6 : 0) * dt * 6; X.fan.rotation.x = this.fan; X.hpGlow.material.opacity = hot ? .12 + run * .4 : 0;
    const from = { solar: [[0, X.roof.position.y + 1.8, -.6], sum(w.top, w.bottom, 8)], shed: [[-5.5, 2.1, -17.2], sum(w.inv1, w.inv2, 6)], bat: [[cp.x, cp.y + 1.5 * k2, cp.z], minus(w.bat)], grid: [[1.45, -.02, 17.2], w.net], car: [[-5.45, 1, 5], minus(w.car)], hp: [[-3.7, 1.3, 1.6], minus(w.hp)], down: [[2.1, -.02, 17.2], w.down], up: [[2.7, -.02, 17.2], minus(w.up)] }, on = (walk ? 0 : 1) * clamp(age - 1.5) * (1 - out);
    for (const f of X.flows) { // internet on a log scale: 1 Mbit/s is a trickle, 1000 a torrent
      const [ps, pw] = from[f.key], wan = f.key === 'down' || f.key === 'up', p = pw || 0, mag = Math.abs(p) < (wan ? .01 : 20) ? 0 : Math.abs(p); f.w += (mag - f.w) * (wan ? soon(this.T == null ? .4 : 3.3) : .06); f.pts.visible = on > .01; f.ln.visible = on > .01 && f.w > (wan ? .005 : 15); if (on <= .01) continue; const k = wan ? clamp(Math.log10(1 + f.w) / 3) : 0, B = f.c; B.v0.set(...ps); B.v2.copy(core); B.v1.addVectors(B.v0, B.v2).multiplyScalar(.5); B.v1.y += f.key === 'solar' ? 0 : 1.8; if (wan || f.key === 'grid') { B.v1.set(ps[0], -.02, 9.5); B.v2.set(ps[0] * .4 + 1.2, -.02, 6.3); }
      const n = wan ? (f.w < .005 ? 0 : Math.round(8 + k * 150)) : f.w < 15 ? 0 : Math.round(clamp(10 + f.w / 22, 10, 150)), a = f.pts.geometry.attributes.position, b = f.ln.geometry.attributes.position; f.ph += dt * (wan ? .12 + k * .9 : .16 + clamp(f.w / 6000) * .35) * Math.sign(p || 1);
      for (let i = 0; i < n; i++) { B.getPoint((((i / n + f.ph) % 1) + 1) % 1, v3); a.setXYZ(i, v3.x + Math.sin(i * 12.9) * .13, v3.y + Math.sin(i * 7.7 + age) * .13, v3.z + Math.cos(i * 4.1) * .13); } for (let i = 0; i < 61; i++) { B.getPoint(i / 60, v3); b.setXYZ(i, v3.x, v3.y, v3.z); } a.needsUpdate = b.needsUpdate = true; f.pts.geometry.setDrawRange(0, n); f.pts.material.opacity = on; f.ln.material.opacity = on * (n ? .5 : .06);
    }
    const sa = X.spk.geometry.attributes.position; X.sparks = X.sparks.filter(q => (q.t += dt * .75) < 1); X.spk.visible = !walk; for (let i = 0; i < 180; i++) { const q = X.sparks[i]; if (!q || S && (S < 1 || q.k === 'roof')) { sa.setXYZ(i, 0, -999, 0); continue; } if (q.k === 'roof') v3.set(q.x * 6, X.roof.position.y + 2, 1.75 + q.z * 3); else { const { f, b } = ROOMS[q.k], F = X.floors[f]; v3.copy(X.rooms[q.k].at); v3.x += q.x * (b[2] - b[0]) * .7; v3.z += q.z * (b[3] - b[1]) * .7; v3.multiplyScalar(F.scale.x).add(F.position); } const t = ease(q.t); S ? v3.y += t * 3 : v3.lerp(core, t); v3.y += Math.sin(t * PI) * 1.6; sa.setXYZ(i, v3.x, v3.y, v3.z); } sa.needsUpdate = true;

    this.$('.app').classList.toggle('still', now - Math.max(this.touch || 0, this.moved || 0) > (this.view === 'tour' ? 2500 : 7000) && !this.$('.card').classList.contains('on') && now - this.born > 14000);
    // camera
    const cam = X.cam, cq = cam.position; let fov, fogN = 14, inn = 0; cam.up.set(0, 1, 0); this.floorY = -.07;
    if (this.view === 'walk') { this.stroll(dt); const m = this.me, k = this.inRoom = this.roomAt(); cq.set(m.x, m.y + 1.62 + Math.sin(age * 9) * .012 * clamp(Math.hypot(m.vx, m.vz) / 2), m.z); cam.rotation.set(m.p, m.a, 0, 'YXZ'); fov = 68; if (k && !ROOMS[k].out) { inn = 1; this.floorY = this.level() * UP[0]; } for (const q in SONOS) this.lab['s_' + q].d.classList.toggle('here', q === k); this.ya = m.a; }
    else if (this.view === 'tour') { this.w += dt / 62; const V = X.tour ||= [0, 3].map(o => new T.CatmullRomCurve3(TOUR.map(q => new T.Vector3(-q[o], q[o + 2], -q[o + 1])), false, 'centripetal')), t = clamp(this.w), g = t * .97 + .03 * ease(t); V[0].getPoint(g, cq); V[1].getPoint(g, v3).sub(cq); { const a = Math.atan2(v3.x, v3.z), b = Math.atan2(v3.y, Math.hypot(v3.x, v3.z)), L = this.w - dt / 62 <= 0 || !X.look3 ? X.look3 = [a, b, 0] : X.look3, d = ((a - L[0]) % (2 * PI) + 3 * PI) % (2 * PI) - PI; L[2] += (clamp(d * 1.6, -1, 1) - L[2]) * soon(4); L[0] += L[2] * dt; L[1] += (b - L[1]) * soon(2.2); v3.set(Math.sin(L[0]) * Math.cos(L[1]), Math.sin(L[1]), Math.cos(L[0]) * Math.cos(L[1])).add(cq); } cam.lookAt(v3); fov = 60; if (cq.z < 6.2 && cq.z > -5.8 && Math.abs(cq.x) < 3.9 && cq.y < 2.5) { inn = 1; this.floorY = 0; } this.ya = Math.atan2(cq.x - v3.x, cq.z - v3.z); if (this.w >= 1) this.go('house'); }
    else { // drift until someone touches it
      if (!this.sTo && (!this.touch || now - this.touch > 6000)) this.yaw += dt * (this.T != null ? .09 : .05); const M = (a, b) => mix(a, b, S), intro = 1 - ease(clamp(age / 5)), D = this.D = M((27 + 15 * this.e) * Math.max(1, (1.45 / Math.max(.42, this.W / this.Hh)) ** .68), lay.D) * this.zoom + intro * 34, ph = M(clamp(this.pitch + intro * .5 + this.e * .2, .02, 1.45), 1.22), ya = this.ya = M(this.yaw, PI * (1 + 2 * Math.round((this.yaw / PI - 1) / 2))) - intro * 1.8, cy = M(2.2 + 3.4 * this.e, .5), tx = this.pan[0] * S, tz = M(-1.2, this.pan[1] + lay.dz * this.zoom);
      cq.set(Math.sin(ya) * Math.cos(ph) * D + tx, Math.max(.35, cy + Math.sin(ph) * D), Math.cos(ya) * Math.cos(ph) * D + tz); cam.lookAt(tx, cy, tz); fov = 38 - 18 * S; fogN = D * .75; }
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); X.sky.position.copy(cq); X.air.roofY.value = X.roof.position.y; C(X.air.col.value, '#5b6a86', '#c3ccd6').addScalar(flash); X.air.at.value.set(walk ? cq.x : 0, 0, walk ? cq.z : -1);
    [[X.rain, W.rain, 2, .3], [X.splash, W.rain, 1, .6], [X.snow, W.snow, 1, .95]].forEach(([q, v, n, a], i) => { q.visible = v * low > .02; q.material.uniforms.show.value = clamp(v * 3) * low * a; q.geometry.setDrawRange(0, n * Math.round(X.count[i] * clamp(v))); });
    const zi = inn && (this.view === 'walk' ? zoneOf(this.inRoom) : cq.z > 1.3 && cq.x > .9 ? 'hall' : 'open'), ex = inn ? clamp(.8 / (X.zones[zi].lum + .28), .8, 2.3) : mix(2.5, .8 + .45 * c, day); this.ex = this.ex ? this.ex + (ex - this.ex) * soon(1.8) : ex; this.picture(now, W, S, fogN, inn);
    this.frames = (this.frames || 0) + 1; if (location.search.includes('debug') && now - (this.dbg || 0) > 1000) { const i = X.renderer.info; this.note = [`${((this.frames - (this.fr || 0)) * 1000 / (now - this.dbg)).toFixed(0)} fps, ratio ${this.ratio.toFixed(2)}${this.lean ? ' lean' : ''}, ${i.render.calls} calls, ${(i.render.triangles / 1e6).toFixed(1)} M triangles, ${i.programs.length} programs, error ${X.renderer.getContext().getError()}`, now]; this.dbg = now; this.fr = this.frames; } X.renderer.info.reset();
    this.text(now, age + 2, at, w); const say = (q, t) => { const e = this.$(q); if (e.textContent !== t) e.textContent = t; }, L = this.look; if (L.t || L.w) say('.wx', `Preview: ${[LOOKT[L.t], LOOKW[L.w]].filter(Boolean).join(', ').toLowerCase()}`); if (this.view === 'walk' && this.inRoom && this.T == null && !(this.note && now - this.note[1] < 6000)) say('.say', ROOMS[this.inRoom].n);
  }
  lampOf(id) { const s = this.st(id); if (s?.state !== 'on') return [0, 0, 0]; const a = s.attributes || {}, k = .25 + .75 * (a.brightness ?? 255) / 255, q = (a.rgb_color || [255, 190, 120]).map(v => (v / 255) ** 1.5), m = Math.max(.35, q[0] * .5 + q[1] * .4 + q[2] * .1); return q.map(v => v / m * k * .8); }
  picture(now, W, S, fogN, inn) {
    const T = this.T3, X = this.three, R = X.renderer, cam = X.cam, G = this.G, p = X.pass, w = X.main.width, h = X.main.height, want = S > .5 ? 0 : inn || G.wet.value;
    const flip = (m, n, d, M, to) => { // draws the scene as seen in the mirror plane n·p = d
      const c = cam.position, v = cam.getWorldDirection(new T.Vector3()), q = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); Object.assign(m, { fov: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far }); m.position.copy(c).addScaledVector(n, 2 * (d - n.dot(c))); m.up.copy(q.reflect(n)); m.lookAt(v.reflect(n).add(m.position)); m.updateMatrixWorld(); m.updateProjectionMatrix();
      M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); const pl = new T.Plane(n.clone(), -d - .015).applyMatrix4(m.matrixWorldInverse), k = new T.Vector4(...pl.normal.toArray(), pl.constant), e = m.projectionMatrix.elements; // leave out all that is behind the mirror
      k.multiplyScalar(2 / k.dot(new T.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]))); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      G.rT.value = X.dummy; G.rOn.value = 0; const hide = [X.blades, X.rain, X.splash, X.snow], was = hide.map(q => q.visible); hide.forEach(q => q.visible = false); R.setRenderTarget(to); R.render(X.scene, m); hide.forEach((q, i) => q.visible = was[i]); };
    const L2 = X.look2; L2.visible = false; if (this.view === 'walk' && S < .01 && cam.position.y > 3.2 && cam.position.y < 5.6 && cam.position.z > 2.4 && cam.position.z < 6.2) { if (L2.rt.width !== (w * .8 | 0)) L2.rt.setSize(w * .8 | 0, h * .8 | 0); flip(L2.cam, new T.Vector3(0, 0, 1), 2.33, L2.mat.uniforms.m.value, L2.rt); L2.visible = true; }
    if (want > .02 && this.lean && !inn && (this.odd = (this.odd || 0) + 1) % 3 && G.rT.value === X.mirror.texture) { /* the picture in the puddles may be two frames old */ }
    else if (want > .02) { // the scene mirrored in wet ground, or in the floor you walk on
      flip(X.mcam, new T.Vector3(0, 1, 0), this.floorY, G.rM.value, X.mirror); G.rT.value = X.mirror.texture; G.rY.value = this.floorY;
    }
    G.rOn.value = want > .02 ? 1 : 0; R.setRenderTarget(X.main); R.render(X.scene, cam);
    const D = X.main.depthTexture, set = (m, o) => { for (const k in o) { const u = m.uniforms[k]; Array.isArray(o[k]) ? u.value.set(...o[k]) : u.value?.copy && !o[k].isTexture ? u.value.copy(o[k]) : u.value = o[k]; } return m; }, px = q => [1 / q.width, 1 / q.height], nf = [cam.near, cam.far];
    X.draw(set(p.ao, { tD: D, iP: cam.projectionMatrixInverse, px: [1 / w, 1 / h], sc: cam.projectionMatrix.elements[5] * .5 }), X.ao[0]); X.draw(set(p.blur, { tA: X.ao[0].texture, tD: D, px: px(X.ao[0]), nf }), X.ao[1]);
    let src = X.main; X.bl.forEach((q, i) => { X.draw(set(p.down, { tA: src.texture, px: px(src), first: i ? 0 : 1.1 }), q); src = q; }); R.autoClear = false; for (let i = X.bl.length - 1; i; i--) X.draw(set(p.up, { tA: X.bl[i].texture, px: px(X.bl[i]) }), X.bl[i - 1]); R.autoClear = true;
    X.draw(set(p.out, { tC: X.main.texture, tA: X.ao[1].texture, tB: X.bl[0].texture, tD: D, nf, fogC: X.su.fogC.value, fogK: (.0018 + W.cloud * .0025 + W.snow * .004 + W.fog ** 1.4 * .06) * (1 - S) * (inn ? .15 : 1), fogN, ex: this.ex, seed: now % 997, fade: this.fade, px: [1 / w, 1 / h], sharp: clamp(R.domElement.width / w - 1, 0, 1) * .5 + .22 }), null);
  }
}
customElements.define('casa-x-pro', CasaXPro);
});
