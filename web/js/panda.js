// XannyPanda character builder. Shell-rendered fur, sculpted from primitives.
// Ember (B) is the chosen character; Pip (A) and Mochi (C) are kept on reserve.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V3=(x,y,z)=>new THREE.Vector3(x,y,z), C=h=>new THREE.Color(h);
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const segD=(p,a,b)=>{const ab=b.clone().sub(a),t=Math.min(1,Math.max(0,p.clone().sub(a).dot(ab)/ab.lengthSq()));return p.distanceTo(a.clone().addScaledVector(ab,t))};
const M=(p=[0,0,0],r=[0,0,0],s=[1,1,1])=>new THREE.Matrix4().compose(V3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),V3(...s));
export const FUR_BRIGHT={value:1};
const KEY=V3(.45,.8,.65).normalize(), FILL=V3(-.7,.3,.4).normalize();

/* ---------- fur: shell rendering ---------- */
const VS=`attribute vec3 fcol;attribute float flen;uniform float uLayer,uDroop;
varying vec3 vCol,vN,vObj,vW;varying float vLen;
void main(){vec3 p=position+normal*flen*uLayer;vec4 w=modelMatrix*vec4(p,1.);
w.y-=uDroop*uLayer*uLayer*flen;vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;vObj=position;vCol=fcol;vLen=flen;
gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`uniform float uLayer,uDensity,uBright;uniform vec3 uKey,uFill;varying vec3 vCol,vN,vObj,vW;varying float vLen;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){float h=.5;
if(uLayer>0.){if(vLen<.006)discard;vec3 q=vObj*uDensity,c=floor(q),f=fract(q);
 vec3 ctr=.25+.5*vec3(h31(c),h31(c+17.3),h31(c+41.7));h=h31(c+3.1);
 float r=.5*(1.-uLayer/(.4+.6*h));if(r<=0.||length(f-ctr)>r)discard;}
vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
float key=max(0.,dot(N,uKey)*.6+.4),fill=max(0.,dot(N,uFill)*.5+.5),sky=N.y*.5+.5,rim=pow(1.-max(dot(N,V),0.),3.);
vec3 col=vCol*(.88+.24*h);
vec3 lit=col*(key*vec3(1.,.95,.88)*1.25+fill*vec3(.55,.6,.75)*.35+mix(vec3(.28,.22,.2),vec3(.5,.55,.62),sky)*.5);
lit=lit*mix(.5,1.,uLayer)+rim*uLayer*vec3(1.,.9,.8)*.4*(col+.25);
gl_FragColor=vec4(lit*uBright,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function furMats(n,density,droop){const a=[];for(let i=0;i<=n;i++)a.push(new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,
 uniforms:{uBright:FUR_BRIGHT,uLayer:{value:i/n},uDensity:{value:density},uDroop:{value:droop},uKey:{value:KEY},uFill:{value:FILL}}}));return a}
function part(geo,{m,col,len,shape}){
 const pos=geo.attributes.position,n=pos.count,cs=new Float32Array(n*3),ls=new Float32Array(n),v=V3();
 for(let i=0;i<n;i++){v.fromBufferAttribute(pos,i);if(shape){shape(v);pos.setXYZ(i,v.x,v.y,v.z)}
  const c=col(v,i);cs.set([c.r,c.g,c.b],i*3);ls[i]=typeof len=='function'?len(v,i):len}
 if(shape)geo.computeVertexNormals();
 geo.setAttribute('fcol',new THREE.BufferAttribute(cs,3));geo.setAttribute('flen',new THREE.BufferAttribute(ls,1));
 geo.deleteAttribute('uv');if(m)geo.applyMatrix4(m);return geo}
function furGroup(parts,mats,pid){const g=new THREE.Group(),geo=mergeGeometries(parts);
 mats.forEach((mt,i)=>{const me=new THREE.Mesh(geo,mt);if(i==0)me.userData.pid=pid;else me.raycast=()=>{};g.add(me)});return g}
const sph=(a=40,b=28)=>new THREE.SphereGeometry(1,a,b);
function limb(a,b,r,colF,len){const d=a.clone().sub(b),L=d.length(),g=new THREE.CapsuleGeometry(r,L,8,18);
 const q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.normalize());
 return part(g,{col:v=>colF(v.y/(L/2+r)),len,m:new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V3(1,1,1))})}

/* ---------- small textures ---------- */
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const radial=(stops)=>tex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);stops.forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,w,w)});
const SHADOW=radial([[0,'rgba(30,20,10,.55)'],[.6,'rgba(30,20,10,.2)'],[1,'rgba(30,20,10,0)']]);
const BLUSH=radial([[0,'rgba(255,120,130,.75)'],[.7,'rgba(255,140,150,.25)'],[1,'rgba(255,150,160,0)']]);

/* ---------- the three designs ---------- */
export const PAL={
 pip:{rust:'#e2733a',rustL:'#f6a066',rustD:'#b9542a',white:'#fff4e6',belly:'#7a4128',dark:'#4f2c1f',tear:'#c95c2c',tearAmt:.6,ring:'#f8cf9f',tip:'#86412a',earIn:'#fbe3cf',iris:'#7a4422',pad:'#f4a3a0'},
 ember:{rust:'#b8471c',rustL:'#d26430',rustD:'#86300f',white:'#f3eadc',belly:'#2a1711',dark:'#1d110c',tear:'#8c3616',tearAmt:1,ring:'#d88a50',tip:'#35190e',earIn:'#e7dacb',iris:'#4b2a14',pad:'#3a2a26'},
 mochi:{rust:'#ff7d3c',rustL:'#ffa862',rustD:'#d95a22',white:'#fffaf2',belly:'#8f4c30',dark:'#5c3526',tear:'#e5692e',tearAmt:.5,ring:'#ffd6a6',tip:'#a5492a',earIn:'#ffe8d8',iris:'#5a3018',pad:'#ffb3b3'}};
for(const p of Object.values(PAL))for(const k in p)if(typeof p[k]=='string')p[k]=C(p[k]);

export const DESIGNS=[
 {id:'pip',letter:'A',name:'Pip',kind:'The cuddly plush',sit:true,fur:.05,density:85,shells:18,droop:.4,
  body:{y:.62,s:[.6,.66,.54]},neck:[0,1.12,.04],head:{off:[0,.42,.04],s:[.64,.55,.56]},
  ear:{dir:[.62,.72,-.05],s:[.22,.25,.1],point:.3,tilt:.4},cheek:{dir:[.78,-.32,.38],s:[.2,.17,.18]},muzzle:{dir:[0,-.38,.92],s:[.24,.16,.2]},
  eye:{dir:[.37,.04,.93],R:.1,tall:1.12},nose:[.075,.05,.055],mouth:.035,blush:true,
  arm:{sh:[.42,.98,.25],paw:[.3,.5,.6],r:.12},leg:{thigh:[.34,.3,.18],ts:[.26,.24,.3],a:[.36,.13,.32],b:[.4,.13,.7],r:.12},
  tail:{pts:[[0,.3,-.35],[.4,.18,-.8],[.9,.22,-.62],[1.05,.38,-.15],[.92,.55,.22]],R:.21,rings:6},acc:'scarf',
  blurb:['Big round head and extra-fluffy fur','Chubby paws with pink toe beans','Cozy striped scarf','Looks like a stuffed animal come to life']},
 {id:'ember',letter:'B',name:'Ember',kind:'The real red panda',sit:true,fur:.065,density:58,shells:20,droop:.7,
  body:{y:.68,s:[.5,.72,.5]},neck:[0,1.25,.12],head:{off:[0,.34,.08],s:[.5,.43,.46]},
  ear:{dir:[.66,.66,-.1],s:[.2,.25,.09],point:.5,tilt:.5},cheek:{dir:[.8,-.3,.3],s:[.17,.15,.16]},muzzle:{dir:[0,-.32,.95],s:[.2,.14,.24]},
  eye:{dir:[.4,.12,.9],R:.066,tall:1},nose:[.065,.045,.05],mouth:.028,blush:false,
  arm:{sh:[.36,1.05,.24],paw:[.27,.52,.56],r:.1},leg:{thigh:[.3,.32,.15],ts:[.22,.24,.32],a:[.32,.12,.3],b:[.36,.12,.66],r:.1},
  tail:{pts:[[0,.32,-.38],[.3,.15,-.92],[.95,.15,-.92],[1.28,.26,-.35],[1.12,.42,.2]],R:.17,rings:8},acc:null,
  blurb:['True-to-life colors and face markings','Long ringed tail and shaggy mountain fur','Dark legs and belly, like the real animal','Closest to a nature-show red panda']},
 {id:'mochi',letter:'C',name:'Mochi',kind:'The cartoon buddy',sit:false,fur:.04,density:95,shells:16,droop:.25,
  body:{y:.72,s:[.46,.5,.42]},neck:[0,1.12,.02],head:{off:[0,.58,.04],s:[.8,.68,.68]},
  ear:{dir:[.6,.75,-.05],s:[.26,.3,.1],point:.25,tilt:.35},cheek:{dir:[.82,-.32,.38],s:[.22,.18,.2]},muzzle:{dir:[0,-.4,.92],s:[.26,.17,.2]},
  eye:{dir:[.36,-.02,.93],R:.15,tall:1.2},nose:[.08,.055,.06],mouth:.04,blush:true,
  arm:{sh:[.4,.98,.05],paw:[.56,.6,.18],r:.11},leg:{hip:[.2,.45,0],ankle:[.21,.14,.03],r:.14,foot:[.22,.08,.12],fs:[.16,.1,.22]},
  tail:{pts:[[0,.45,-.35],[.2,.5,-.85],[.35,.95,-1.05],[.4,1.35,-1],[.3,1.6,-.85]],R:.2,rings:5},acc:'leaf',
  blurb:['Giant head and sparkly anime eyes','Rosy cheeks, stands on two feet','Leaf hat and prayer-flag bandana','Most expressive for talking and dancing']}];

/* ---------- builder ---------- */
const glossy=(c,r=.25)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:1,clearcoatRoughness:.05});
function ellSurf(c,s,dir){const n=V3(...dir).normalize();return{p:V3(c[0]+s[0]*n.x,c[1]+s[1]*n.y,c[2]+s[2]*n.z),n:V3(n.x/s[0],n.y/s[1],n.z/s[2]).normalize()}}
function place(obj,p,n,out=0){obj.position.copy(p).addScaledVector(n,out);obj.quaternion.setFromUnitVectors(V3(0,0,1),n);return obj}

export function buildPanda(D,pid=0){
 const P=PAL[D.id],F=D.fur,mats=furMats(D.shells,D.density,D.droop),root=new THREE.Group();
 const api={root,D,blink:0,nextBlink:1+Math.random()*3,wave:-1,phase:Math.random()*6};
 /* body + legs */
 const bodyParts=[],bc=[0,D.body.y,0],bs=D.body.s;
 bodyParts.push(part(sph(),{m:M(bc,[0,0,0],bs),len:F,col:d=>{const c=P.rust.clone();
  c.lerp(P.belly,ss(.1,.55,d.z)*ss(.45,-.15,d.y));c.lerp(P.rustL,ss(.5,1,d.y)*.3*(1-ss(0,.5,d.z)));c.lerp(P.dark,ss(-.55,-.95,d.y));return c}}));
 const limbCol=(t)=>P.dark.clone().lerp(P.rustD,ss(.3,.95,t)*.7);
 for(const sx of[-1,1]){
  if(D.sit){const L=D.leg;
   bodyParts.push(part(sph(),{m:M([L.thigh[0]*sx,L.thigh[1],L.thigh[2]],[0,0,0],L.ts),len:F*.9,col:d=>P.dark.clone().lerp(P.belly,ss(-.2,.8,d.y)*.6)}));
   bodyParts.push(limb(V3(L.a[0]*sx,L.a[1],L.a[2]),V3(L.b[0]*sx,L.b[1],L.b[2]),L.r,t=>P.dark.clone().lerp(P.belly,ss(.3,1,t)*.4),F*.55));
  }else{const L=D.leg;
   bodyParts.push(limb(V3(L.hip[0]*sx,...L.hip.slice(1)),V3(L.ankle[0]*sx,...L.ankle.slice(1)),L.r,limbCol,F*.6));
   bodyParts.push(part(sph(),{m:M([L.foot[0]*sx,L.foot[1],L.foot[2]],[0,0,0],L.fs),len:F*.5,col:()=>P.dark.clone()}));}
 }
 const body=furGroup(bodyParts,mats,pid);root.add(body);api.body=body;
 if(D.sit){const L=D.leg;for(const sx of[-1,1]){ // toe beans on the soles, facing forward
  const tip=V3(L.b[0]*sx,L.b[1],L.b[2]),dir=V3(L.b[0]*sx-L.a[0]*sx,0,L.b[2]-L.a[2]).normalize(),front=tip.clone().addScaledVector(dir,L.r+F*.35);
  const pm=new THREE.MeshStandardMaterial({color:P.pad,roughness:.55});
  const pad=new THREE.Mesh(sph(20,14),pm);place(pad,front.clone().add(V3(0,-.02,0)),dir);pad.scale.set(L.r*.55,L.r*.45,.03);root.add(pad);
  for(let k=-1;k<=1;k++){const b=new THREE.Mesh(sph(14,10),pm);place(b,front.clone().add(V3(k*L.r*.5,L.r*.55,-.01)),dir);b.scale.set(L.r*.2,L.r*.2,.025);root.add(b)}}}
 /* arms, each with a shoulder pivot */
 api.arms=[];
 for(const sx of[-1,1]){const A=D.arm,sh=V3(A.sh[0]*sx,A.sh[1],A.sh[2]),paw=V3(A.paw[0]*sx,A.paw[1],A.paw[2]);
  const g=furGroup([limb(V3(0,0,0),paw.clone().sub(sh),A.r,limbCol,F*.6)],mats,pid);g.position.copy(sh);root.add(g);api.arms.push(g)}
 /* tail */
 {const T=D.tail,o=V3(...T.pts[0]),curve=new THREE.CatmullRomCurve3(T.pts.map(p=>V3(...p).sub(o))),TS=120,RS=24;
  const rad=t=>T.R*(.62+.55*Math.sin(Math.PI*Math.min(t*.92+.04,1)))*(t>.85?1-(t-.85)*3.4:1);
  const geo=new THREE.TubeGeometry(curve,TS,1,RS,false),pos=geo.attributes.position,v=V3();
  for(let i=0;i<=TS;i++){const c=curve.getPointAt(i/TS),r=rad(i/TS);for(let j=0;j<=RS;j++){const k=i*(RS+1)+j;v.fromBufferAttribute(pos,k).sub(c).multiplyScalar(r).add(c);pos.setXYZ(k,v.x,v.y,v.z)}}
  const tcol=t=>{const ring=.5+.5*Math.cos(t*T.rings*2*Math.PI);return P.rust.clone().lerp(P.ring,ss(.55,.8,ring)*ss(.06,.15,t)).lerp(P.tip,ss(.8,.97,t))};
  const tg=part(geo,{col:(_,k)=>tcol(Math.floor(k/(RS+1))/TS),len:F*1.5});
  const end=curve.getPointAt(1),cap=part(sph(24,16),{m:M([end.x,end.y,end.z],[0,0,0],[rad(1)*1.02,rad(1)*1.02,rad(1)*1.02]),col:()=>P.tip.clone(),len:F*1.5});
  const g=furGroup([tg,cap],mats,pid);g.position.copy(o);root.add(g);api.tail=g}
 /* head */
 const H=new THREE.Group();H.position.set(...D.neck);root.add(H);api.head=H;
 const hc=D.head.off,hs=D.head.s,hp=[];
 const ax=d=>Math.abs(d.x),eyeA=V3(D.eye.dir[0],D.eye.dir[1],D.eye.dir[2]).normalize();
 const headLen=d=>F*(1-.6*ss(.55,.92,d.z)*(1-ss(.3,.65,ax(d))))*(1+.4*ss(.3,-.4,d.y)*ss(.4,.8,ax(d)));
 hp.push(part(sph(48,36),{m:M(hc,[0,0,0],hs),len:headLen,col:d=>{const c=P.rust.clone(),a=V3(ax(d),d.y,d.z);
  c.lerp(P.rustL,ss(.3,.95,d.y)*.4);
  c.lerp(P.white,1-ss(.12,.2,a.distanceTo(V3(.3,.44,.85))));                       // brow spots
  c.lerp(P.white,ss(.22,.5,a.x)*ss(.08,-.22,d.y)*ss(-.1,.3,d.z));                   // white cheeks
  c.lerp(P.white,ss(-.02,-.28,d.y)*ss(.5,.8,d.z)*(1-ss(.3,.48,a.x)));               // around the muzzle
  c.lerp(P.tear,(1-ss(.07,.13,segD(a,V3(eyeA.x,eyeA.y,eyeA.z),V3(.3,-.5,.82))))*P.tearAmt); // tear marks
  c.lerp(P.rustD,ss(-.2,-.9,d.z)*ss(.2,-.6,d.y)*.5);return c}}));
 for(const sx of[-1,1]){const E=D.ear,s=ellSurf(hc,hs,[E.dir[0]*sx,E.dir[1],E.dir[2]]);
  hp.push(part(sph(32,24),{shape:v=>{v.x*=1-E.point*Math.max(0,v.y)},len:v=>F*(.4+.8*ss(.6,.9,Math.hypot(v.x,v.y))),
   col:v=>{const r=Math.hypot(v.x,v.y);const c=v.z>0?P.dark.clone().lerp(P.earIn,ss(.1,-.7,v.y)*.8):P.rustD.clone();return c.lerp(P.white,ss(.68,.88,r)*(v.z>-.3?1:.3))},
   m:new THREE.Matrix4().makeTranslation(s.p.x,s.p.y-.03,s.p.z).multiply(M([0,0,0],[-.15,-sx*.25,-sx*E.tilt])).multiply(M([0,E.s[1]*.6,0],[0,0,0],E.s))}));
  const ck=ellSurf(hc,hs,[D.cheek.dir[0]*sx,D.cheek.dir[1],D.cheek.dir[2]]);
  hp.push(part(sph(),{m:M([ck.p.x-ck.n.x*.08,ck.p.y,ck.p.z-ck.n.z*.08],[0,0,0],D.cheek.s),len:F*1.6,col:d=>P.white.clone().lerp(P.rust,ss(.2,-.6,d.z)*.3)}))}
 const mz=ellSurf(hc,hs,D.muzzle.dir),ms=D.muzzle.s,mc=mz.p.clone().addScaledVector(mz.n,-ms[2]*.35);
 hp.push(part(sph(),{m:M(mc.toArray(),[0,0,0],ms),len:F*.3,col:d=>P.white.clone().lerp(P.rustL,ss(.5,.95,d.y)*.15)}));
 H.add(furGroup(hp,mats,pid));
 /* face details */
 const nose=new THREE.Mesh(sph(24,16),glossy(C('#22140e'),.3));nose.position.set(mc.x,mc.y+ms[1]*.45,mc.z+ms[2]*.95+F*.2);nose.scale.set(...D.nose);H.add(nose);
 const nh=new THREE.Mesh(sph(10,8),new THREE.MeshBasicMaterial({color:'#fff'}));nh.position.set(-.3,.45,.75);nh.scale.setScalar(.22);nose.add(nh);
 const mm=new THREE.MeshStandardMaterial({color:'#3a1d12',roughness:.6});
 for(const sx of[-1,1]){const t=new THREE.Mesh(new THREE.TorusGeometry(D.mouth,D.mouth*.22,8,20,Math.PI),mm);
  t.position.set(mc.x+sx*D.mouth*.98,mc.y-ms[1]*.12,mc.z+ms[2]*.98+F*.15);t.rotation.set(-.25,0,Math.PI);H.add(t)}
 { // mouth that opens when talking or eating
  const mo=new THREE.Group(),hole=new THREE.Mesh(sph(20,14),new THREE.MeshStandardMaterial({color:'#3b1210',roughness:.7}));
  const tongue=new THREE.Mesh(sph(16,10),new THREE.MeshStandardMaterial({color:'#e8737a',roughness:.6}));
  hole.scale.set(D.mouth*1.35,D.mouth*1.1,D.mouth*.5);tongue.scale.set(D.mouth*.8,D.mouth*.45,D.mouth*.4);tongue.position.set(0,-D.mouth*.55,D.mouth*.2);
  mo.add(hole,tongue);mo.position.set(mc.x,mc.y-ms[1]*.42,mc.z+ms[2]*.86+F*.1);mo.rotation.x=-.3;mo.scale.y=.01;H.add(mo);api.mouth=mo}
 api.eyes=[];
 const irisM=glossy(P.iris,.2),ballM=glossy(C('#120a06'),.2),shine=new THREE.MeshBasicMaterial({color:'#fff'});
 for(const sx of[-1,1]){const s=ellSurf(hc,hs,[D.eye.dir[0]*sx,D.eye.dir[1],D.eye.dir[2]]),R=D.eye.R,g=new THREE.Group(),inner=new THREE.Group();
  const add=(mat,r,z,sz,x=0,y=0)=>{const e=new THREE.Mesh(sph(28,20),mat);e.scale.set(r,r*D.eye.tall,r*sz);e.position.set(x,y,z);inner.add(e);return e};
  add(ballM,R,0,.62);add(irisM,R*.8,R*.16,.62);add(ballM,R*.5,R*.44,.5);
  add(shine,R*.26,R*.72,.4,-R*.32*sx,R*.38*D.eye.tall);add(shine,R*.11,R*.72,.4,R*.3*sx,-R*.35*D.eye.tall);
  if(D.id=='mochi')add(shine,R*.07,R*.74,.4,-R*.02*sx,R*.55);
  place(g,s.p,s.n,headLen(V3(D.eye.dir[0]*sx,D.eye.dir[1],D.eye.dir[2]).normalize())*.25);g.add(inner);H.add(g);api.eyes.push(inner);
  if(D.blush){const b=new THREE.Mesh(new THREE.CircleGeometry(.13,24),new THREE.MeshBasicMaterial({map:BLUSH,transparent:true,depthWrite:false}));
   const bs=ellSurf(hc,hs,[.62*sx,-.2,.74]);place(b,bs.p,bs.n,F*1.25);b.scale.set(1.2,.8,1);b.renderOrder=5;H.add(b)}}
 /* accessories */
 if(D.acc=='scarf'){const st=tex(256,16,(x,w,h)=>{['#2f8f8a','#f2c14e','#fff4e6','#2f8f8a','#e9573f','#fff4e6'].forEach((c,i)=>{x.fillStyle=c;x.fillRect(i*w/6,0,w/6,h)})});
  st.wrapS=st.wrapT=THREE.RepeatWrapping;st.repeat.set(4,1);const sm=new THREE.MeshStandardMaterial({map:st,roughness:.95});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.47,.1,16,48),sm);ring.position.set(0,1.06,.03);ring.rotation.set(Math.PI/2+.18,0,0);ring.scale.set(1,1.05,.8);root.add(ring);
  const st2=st.clone();st2.repeat.set(1,3);st2.needsUpdate=true;const end=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.36,6,12),new THREE.MeshStandardMaterial({map:st2,roughness:.95}));
  end.position.set(.24,.82,.58);end.rotation.set(-.35,0,.22);end.scale.set(1.2,1,.45);root.add(end)}
 if(D.acc=='leaf'){const red=new THREE.MeshStandardMaterial({color:'#d8442f',roughness:.8});
  const band=new THREE.Mesh(new THREE.TorusGeometry(.37,.05,12,40),red);band.position.set(0,1.07,.02);band.rotation.set(Math.PI/2+.25,0,0);root.add(band);
  const tri=new THREE.Shape();tri.moveTo(-.25,0);tri.lineTo(.25,0);tri.quadraticCurveTo(.06,-.22,0,-.32);tri.quadraticCurveTo(-.06,-.22,-.25,0);
  const dots=tex(64,64,(x,w)=>{x.fillStyle='#d8442f';x.fillRect(0,0,w,w);x.fillStyle='#f2c230';[[16,16],[48,40],[24,52]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,6,0,7);x.fill()})});
  dots.wrapS=dots.wrapT=THREE.RepeatWrapping;dots.repeat.set(4,4);
  const tm=new THREE.Mesh(new THREE.ShapeGeometry(tri),new THREE.MeshStandardMaterial({map:dots,roughness:.8,side:THREE.DoubleSide}));tm.position.set(0,1.06,.4);tm.rotation.x=-.42;root.add(tm);
  const lf=new THREE.Shape();lf.moveTo(0,0);lf.bezierCurveTo(.14,.08,.14,.3,0,.42);lf.bezierCurveTo(-.14,.3,-.14,.08,0,0);
  const leaf=new THREE.Mesh(new THREE.ShapeGeometry(lf,16),new THREE.MeshStandardMaterial({color:'#5fae4c',roughness:.5,side:THREE.DoubleSide}));
  leaf.position.set(hc[0]+.12,hc[1]+hs[1]+F*.6,hc[2]-.02);leaf.rotation.set(-.5,.3,-.5);H.add(leaf);
  const vein=new THREE.Mesh(new THREE.CylinderGeometry(.008,.012,.5,6),new THREE.MeshStandardMaterial({color:'#3d7f33'}));vein.position.set(0,.16,.002);leaf.add(vein)}
 api.H0=D.neck.slice();Object.assign(api,ACTIONS);api.update=update.bind(null,api);
 return api}


/* ---------- behaviour ---------- */
const ACTIONS={
 wave(){this.waveT=0},
 hop(){this.hopT=0},
 dance(sec=3){this.danceT=sec},
 eat(){this.eatT=1.6},
 talk(sec){this.talkT=Math.max(this.talkT||0,sec)},
 sleep(on){this.asleep=on},
 tickle(){this.hopT=0;this.giggleT=1.2},
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function update(p,dt,t,look,reduce){
 const m=reduce?0:1,ph=p.phase,sleep=p.asleep;
 p.body.scale.y=1+(sleep?.03*Math.sin(t*1.1):.012*Math.sin(t*2+ph))*m;
 // head: look at the pointer, droop when asleep
 let yaw=0,pitch=0,roll=.07*Math.sin(t*.9+ph)*m;
 if(look&&!sleep){const w=p.root.position;yaw=clamp(Math.atan2(look.x-w.x,3)*.8,-.6,.6)-p.root.rotation.y;pitch=clamp(-(look.y-1.6)*.12,-.25,.3)}
 if(sleep){pitch=.38;roll=.18}
 if(p.giggleT>0){p.giggleT-=dt;roll+=Math.sin(t*22)*.12}
 // dancing
 let sway=0,armUp=0;
 if(p.danceT>0){p.danceT-=dt;sway=Math.sin(t*7)*.16;roll+=Math.sin(t*7+1)*.12;armUp=1;if(Math.floor(t*3.5)!==Math.floor((t-dt)*3.5)&&p.hopT===undefined)p.hopT=0}
 p.root.rotation.z+=(sway-p.root.rotation.z)*.2;
 // eating: nod and chomp
 let chew=0;if(p.eatT>0){p.eatT-=dt;pitch+=.12+Math.sin(t*14)*.06;chew=.5+.5*Math.sin(t*14)}
 p.head.rotation.y+=(yaw-p.head.rotation.y)*.06;p.head.rotation.x+=(pitch-p.head.rotation.x)*.08;p.head.rotation.z+=(roll-p.head.rotation.z)*.15;
 p.tail.rotation.y=(.13+(p.danceT>0?.25:0))*Math.sin(t*(p.danceT>0?7:1.2)+ph)*m;p.tail.rotation.x=.04*Math.sin(t*.8+ph)*m;
 // eyes: blink, closed when asleep, squint when giggling
 p.nextBlink-=dt;if(p.nextBlink<0){p.blink=.16;p.nextBlink=2+Math.random()*4}
 if(p.blink>0)p.blink-=dt;let ey=p.blink>0?Math.max(.08,Math.abs(p.blink-.08)/.08):1;if(sleep)ey=.07;if(p.giggleT>0)ey=.35;
 p.eyes.forEach(e=>e.scale.y+=(ey-e.scale.y)*(sleep?.1:.6));
 // mouth: talking flaps, eating chomps
 let mo=.01;if(p.talkT>0){p.talkT-=dt;mo=.25+.75*Math.abs(Math.sin(t*11)*Math.sin(t*4.3+1))}else if(chew)mo=chew;else if(p.giggleT>0)mo=.8;
 if(p.mouth)p.mouth.scale.y+=(mo-p.mouth.scale.y)*.5;
 // arms: wave or dance
 if(p.waveT!==undefined){p.waveT+=dt;const w=p.waveT,env=Math.sin(Math.min(w/1.8,1)*Math.PI);p.arms[1].rotation.z=env*2.2+Math.sin(w*14)*.3*env;p.arms[1].rotation.x=-env*.3;if(w>1.8)p.waveT=undefined}
 else if(armUp){p.arms[1].rotation.z+=(1.9+Math.sin(t*7)*.3-p.arms[1].rotation.z)*.2;p.arms[0].rotation.z+=(-1.9+Math.sin(t*7)*.3-p.arms[0].rotation.z)*.2}
 else{p.arms[1].rotation.z*=.9;p.arms[1].rotation.x*=.9;p.arms[0].rotation.z+=(-.04*Math.sin(t*2+ph)*m-p.arms[0].rotation.z)*.2}
 // hop
 let hop=0;if(p.hopT!==undefined){p.hopT+=dt;hop=Math.sin(Math.min(p.hopT/.45,1)*Math.PI);if(p.hopT>.45)p.hopT=undefined}
 p.root.position.y=(p.baseY||0)+hop*.28;p.root.scale.set(1+hop*.04,1-hop*.03,1+hop*.04);
}
