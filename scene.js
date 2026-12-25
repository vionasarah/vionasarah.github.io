// The opening film: one camera flight through a rainy-night study where every kind of work lives.
// It plays by itself; holding pauses it, dragging while holding looks around.
import * as THREE from 'three';
import M from './models.js';
import RM from './room.js';
import NR from './nara.js';
import {sound} from './sound.js';
import {kupu} from './kupu.js';
import {portal} from './portal.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const $=s=>document.querySelector(s),film=$('#film'),canvas=$('#film canvas'),hint=$('#hint'),dark=$('#dark'),caps=[...document.querySelectorAll('.cap')],nm=$('#nm');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const word=(en,id)=>document.documentElement.lang==='id'?id:en;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

// ---- chapters and camera keys. The room is measured with z up and the window at y=-3.6
// [time, camera x y z, look x y z, how much further back on a phone]
const ADD=16,END=55+ADD,CH=[0,9.4,18.6,19.4+ADD,30+ADD,38.6+ADD,47.2+ADD];
const K=[
 [0,1.5,-9.8,3.1,-.2,0,2.6,1],[4.6,.25,-6.4,2.25,0,3,2.35,1],[7.3,0,-3.5,2.18,0,3.3,2.3,1],[9.6,-.15,-.9,2.15,0,3.3,1.95,1],
 [12,.16,1.65,1.78,0,3.35,1.5,1.62],[17.4,-.14,1.8,1.7,0,3.35,1.5,1.62],
 [20.4,1.0,1.3,1.92,1.15,2.93,1.79,1.6,1.24],[33.2,1.28,1.22,1.86,1.15,2.93,1.79,1.6,1.24],
 [20.6,.3,1.95,2.2,3.9,1.8,2.33,1.06,1.1],[22.6,.75,1.8,2.3,3.9,1.75,2.35,1.06,1.1],[25.4,.75,0,2.3,3.9,0,2.35,1.06,1.1],[28.6,.75,-1.7,2.3,3.9,-1.7,2.35,1.06,1.1],
 [32,1.85,-2.95,1.85,0,-.5,.8,1.02],[37,-1.65,-3.1,2.1,0,-.5,.85,1.02],
 [41,-.4,-1.2,2.25,-3.9,-.3,2.3,1.66,1.2],[46,-.6,.5,2.35,-3.9,.12,2.3,1.66,1.2],
 [49.6,.25,1.5,2.05,0,-3.6,2.3,1.1],[55,0,-1.4,2.2,0,-7,2.6,1.1]].map((k,i)=>i<8?k:[k[0]+ADD,...k.slice(1)]);

let tall=false;
let R;try{R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{nm.className='see';hint.textContent=''}
if(R){
R.toneMapping=THREE.AgXToneMapping;R.toneMappingExposure=1.35;
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(38,1,.05,60);S.background=new THREE.Color('#0b0a1c');
const home=new THREE.Group();home.rotation.x=-Math.PI/2;S.add(home); // lets everything below use the room's own axes
const tex=t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return tex(new THREE.CanvasTexture(c))};
let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;

// ---- the room: light was computed once and stored, so this is a single cheap draw
const U={dim:{value:1},lm:{value:null},env:{value:null},shine:{value:0},flash:{value:0},flick:{value:1}};
const roomMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:`
attribute vec4 nm;attribute vec4 al;attribute vec4 li;attribute vec2 lu;varying vec3 vP,vN;varying vec4 vA,vL;varying vec2 vU;varying float vM;
void main(){vec3 p=mix(vec3(-5.,-5.,-.6),vec3(5.,5.,5.6),position);vP=p;vN=nm.xyz;vM=max(nm.w,0.);vA=al;vL=li;vU=lu;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`
uniform sampler2D lm;uniform samplerCube env;uniform float shine,flash,flick,dim;varying vec3 vP,vN;varying vec4 vA,vL;varying vec2 vU;varying float vM;uniform vec3 eye;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){vec3 a=lin(vA.rgb),n=normalize(vN),v=normalize(vP-eye),c;
 if(vL.a>.4&&vL.a<.6){c=a*vL.r*21.*flick;}
 else{vec3 l=vL.a>.6?texture2D(lm,vU).rgb:vL.rgb;l=l*l*5.;
  l+=vec3(.55,.65,1.)*flash*max(0.,dot(n,normalize(vec3(0.,-4.,2.6)-vP)))*2.2;
  if(dot(n,v)>0.)n=-n;vec3 r=reflect(v,n);float f=pow(1.-max(0.,-dot(n,v)),4.),ro=vA.a;
  vec3 e=textureCube(env,vec3(r.x,r.z,-r.y),2.2+ro*4.5).rgb*shine;
  c=a*l*(1.-vM*.75)+e*mix(vec3((.035+.35*f)*(1.-ro)),a*1.15,vM);}
 c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,.9)*dim;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #ifdef TONE_MAPPING
 vec3 k=clamp(gl_FragColor.rgb,0.,1.);gl_FragColor.rgb=mix(k,k*k*(3.-2.*k),.3);
 #endif
 #include <colorspace_fragment>
}`});roomMat.uniforms.eye={value:new THREE.Vector3()};
const build=async()=>{const q=new Uint8Array(await new Response(new Blob([bytes(RM)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),[n,k]=new Uint32Array(q.buffer,0,2),o=new Uint8Array(n*24),I=new Uint32Array(k);
 for(let c=0,p=8;c<24;c++)for(let i=0,x=0;i<n;i++)o[i*24+c]=x=(x+q[p++])&255;
 for(let i=0,x=0,p=8+n*24;i<k;i++,p++){const z=(q[p]|q[p+k]<<8|q[p+2*k]<<16|q[p+3*k]<<24)>>>0;x+=(z>>>1)^-(z&1);I[i]=x}
 const g=new THREE.BufferGeometry(),v=o.buffer,a=new THREE.InterleavedBuffer(new Uint16Array(v),12),b=new THREE.InterleavedBuffer(new Uint8Array(v),24),s=new THREE.InterleavedBuffer(new Int8Array(v),24);
 g.setAttribute('position',new THREE.InterleavedBufferAttribute(a,3,0,true));g.setAttribute('nm',new THREE.InterleavedBufferAttribute(s,4,8,true));g.setAttribute('al',new THREE.InterleavedBufferAttribute(b,4,12,true));g.setAttribute('li',new THREE.InterleavedBufferAttribute(b,4,16,true));g.setAttribute('lu',new THREE.InterleavedBufferAttribute(a,2,10,true));
 g.setIndex(new THREE.BufferAttribute(I,1));const m=new THREE.Mesh(g,roomMat);m.frustumCulled=false;home.add(m)};

// ---- outside: a blurred city, falling rain, and drops on the glass
{const c=paint(1024,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#151a45');g.addColorStop(.5,'#4a3a78');g.addColorStop(1,'#a0526a');x.fillStyle=g;x.fillRect(0,0,w,h);x.filter='blur(2.5px)';
  for(let l=0;l<3;l++){x.fillStyle=['#332b5c','#211c45','#120f2a'][l];let q=-20;while(q<w){const b=50+rnd()*90,t=h*(.42+l*.1+rnd()*.2);x.fillRect(q,t,b,h);for(let i=0;i<b*.35;i++){if(rnd()<.55){x.globalAlpha=.35+rnd()*.6;x.fillStyle=rnd()<.75?'#ffb765':'#ffd9a8';x.fillRect(q+6+Math.floor(rnd()*(b-12)/9)*9,t+10+Math.floor(rnd()*(h-t)/13)*13,6,8)}}x.globalAlpha=1;x.fillStyle=['#332b5c','#211c45','#120f2a'][l];q+=b+rnd()*14}}
  for(let i=0;i<110;i++){const X=rnd()*w,Y=h*(.6+rnd()*.38),r=6+rnd()*26,k=x.createRadialGradient(X,Y,r*.55,X,Y,r),o=['255,170,90','255,120,130','255,215,160','150,170,255'][Math.floor(rnd()*4)];k.addColorStop(0,`rgba(${o},.32)`);k.addColorStop(.85,`rgba(${o},.24)`);k.addColorStop(1,`rgba(${o},0)`);x.fillStyle=k;x.fillRect(X-r,Y-r,2*r,2*r)}});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(34,24),new THREE.MeshBasicMaterial({map:c,toneMapped:false,side:THREE.DoubleSide}));m.position.set(0,-17,4.5);m.rotation.x=Math.PI/2;home.add(m)}
const T0={value:0};
{const n=700,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=(rnd()-.5)*11,y=-4.15-rnd()*7,z=rnd()*8;for(let j=0;j<2;j++){p.set([x,y,z],i*6+j*3);e[i*2+j]=j}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
 const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:T0},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;float s=9.+fract(p.x*7.)*4.;p.z=mod(p.z-t*s,8.)-.6+e*.34;p.x+=e*.03;a=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.62,.68,.95)*.42*a,1.);}'}));m.frustumCulled=false;home.add(m)}
const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.7,3.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:T0,a:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec2 u;uniform float t,a;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
vec2 dr(vec2 p,float k,float s){vec2 g=p*k,i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=(vec2(h(i+3.1),h(i+7.7))-.5)*.6;float d=length((f-o)*vec2(1.,.85)),z=.10+.16*r,li=fract(r*9.+t*.05*s);float m=smoothstep(z,z*.72,d)*step(.45,r)*smoothstep(0.,.1,li)*smoothstep(1.,.7,li);float hi=smoothstep(z*.55,0.,length(f-o+vec2(.3,-.35)*z))*m;return vec2(m,hi);}
vec2 run(vec2 p){vec2 g=vec2(p.x*9.,p.y*1.6);float c=floor(g.x),r=h(vec2(c,2.));g.y+=t*(.10+.16*r)+r*7.;float y=fract(g.y);vec2 f=vec2(fract(g.x)-.5+sin(p.y*22.+r*20.)*.09,y-.22);float on=step(.5,h(vec2(c,floor(g.y))));float d=length(f*vec2(1.,3.4));float m=smoothstep(.2,.14,d)*on;float tr=smoothstep(.09,.02,abs(f.x))*step(.0,f.y)*smoothstep(.75,.0,f.y)*.4*on;return vec2(max(m,tr),smoothstep(.09,0.,length(f*vec2(1.,3.4)+vec2(.06,-.08)))*m);}
void main(){vec2 p=u*vec2(3.7,3.2);vec2 q=dr(p*vec2(1.,.7),13.,1.)*vec2(1.,.3)+dr(p+4.,27.,2.)*vec2(.55,.15)+run(p)*vec2(1.2,.6);float m=clamp(q.x,0.,1.),g=clamp(q.y,0.,1.);gl_FragColor=vec4(mix(vec3(.16,.15,.3),vec3(1.,.86,.78),g*.9+.12),(m*.2+g*.34+.03)*a);}`}));
glass.position.set(0,-3.7,2.35);glass.rotation.x=Math.PI/2;home.add(glass);

// ---- halos round the lamps, dust in the air, steam from the cup
const halo=paint(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.42)');g.addColorStop(.5,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
const lamp=(x,y,z,s,c='#ffad66',o=.5)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x,y,z);m.scale.setScalar(s);m.userData.o=o;home.add(m);return m};
[[-1.1,-.6,3.06],[1.2,.7,3.21],[-2.4,1.4,2.96]].forEach(p=>lamp(...p,1.5));lamp(-1.3,3.1,1.72,1.5);const wick=[lamp(1.6,3.24,1.23,.62,'#ff9a45',.6),lamp(1.68,-2.9,.79,.8,'#ff9a45',.6)];
const fairy=[];[3.52,2.62,1.72].forEach(z=>{for(let i=1;i<20;i+=2)fairy.push(lamp(-3.84,-1.75+i*.175,z-.12*Math.sin(Math.PI*i/20)-.035,.3,'#ffb870',.5))});
{const n=60,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([(rnd()-.5)*7.4,(rnd()-.5)*6.6,rnd()*4],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 home.add(new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:T0},vertexShader:'uniform float t;varying float a;void main(){vec3 p=position;p.z=mod(p.z+t*.05,4.);p.x+=sin(t*.3+p.y*4.)*.14;vec4 m=modelViewMatrix*vec4(p,1.);a=.35+.35*sin(t+position.x*20.);gl_PointSize=min(7.,13./-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.72,.45)*a*smoothstep(.5,0.,d),1.);}'})))}
// ---- Nara, from the original drawings: each pose is a rounded surface, front and back
const NH=.98,poses={},nara=new THREE.Group();nara.position.set(1.15,2.93,1.272);home.add(nara);
for(const[k,d]of Object.entries(NR)){const q=bytes(d.z),g=new THREE.PlaneGeometry(NH*d.w/d.h,NH,d.w,d.h),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,q[i]/255*220/900*NH*.86);
  const back=g.clone(),bp=back.attributes.position;for(let i=0;i<bp.count;i++)bp.setZ(i,-bp.getZ(i)*.8);
  const t=tex(new THREE.TextureLoader().load(`media/nara/${k}.webp`)),m=new THREE.MeshBasicMaterial({map:t,alphaTest:.5,color:'#fff1ea',toneMapped:false,side:THREE.DoubleSide}),o=new THREE.Group();
  o.add(new THREE.Mesh(g,m),new THREE.Mesh(back,m.clone()));o.children[1].material.color.set('#8f7480');o.children.forEach(e=>e.position.set(NH*d.w/d.h*(.5-d.cx),NH/2,0));o.rotation.x=Math.PI/2;o.visible=false;nara.add(o);poses[k]=o}
{const m=new THREE.Mesh(new THREE.PlaneGeometry(.62,.42),new THREE.MeshBasicMaterial({map:halo,color:'#000',transparent:true,opacity:.6,depthWrite:false}));m.position.z=.004;nara.add(m)}
// what each part of Nara is made of: side and height of the label, then the spot on the drawing it points to
const PART=[[1,.9,245,60,'Brain','Otak','Claude'],[-1,.79,155,200,'Eyes','Mata','vidIQ','Metricool'],[1,.68,225,262,'Voice','Suara','Google AI Studio','ElevenLabs'],[-1,.53,238,361,'Memory','Ingatan','Notion','Google Drive'],[-1,.27,45,385,'Design hand','Tangan desain','Canva','Blender'],[1,.43,285,385,'Video hand','Tangan video','Remotion','Three.js'],[1,.18,280,650,'Legs','Kaki','Buffer','Make']];
const NJ=NR.jelas,spot=(x,y)=>[(x/388-NJ.cx)*NH*388/900,(900-y)/900*NH];
const tags=PART.map(([s,z,ax,ay],i)=>{const [X,Z]=spot(ax,ay),cv=document.createElement('canvas');cv.width=520;cv.height=PART[i][7]?236:170;const t=tex(new THREE.CanvasTexture(cv)),m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5*cv.height/520),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false}));m.rotation.x=Math.PI/2;const g=new THREE.Group();g.position.set(s*.5,-.2,z);g.add(m);nara.add(g);
  const l=new THREE.Mesh(new THREE.CylinderGeometry(.0034,.0034,1,6).translate(0,.5,0),new THREE.MeshBasicMaterial({color:'#ffc27a',toneMapped:false})),A=new THREE.Vector3(X,-.15,Z),B=new THREE.Vector3(s*.26,-.2,z);l.position.copy(A);l.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());nara.add(l);
  const d=new THREE.Mesh(new THREE.SphereGeometry(.013,12,8),new THREE.MeshBasicMaterial({color:'#ffe0a8',toneMapped:false}));d.position.copy(A);nara.add(d);
  const h=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:'#ffcf6b',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));h.position.copy(A);nara.add(h);return{cv,t,g,l,d,h,n:B.distanceTo(A)}});
const drawTags=()=>{tags.forEach(({cv,t},i)=>{const x=cv.getContext('2d'),p=PART[i],H=cv.height;x.clearRect(0,0,520,H);x.fillStyle='#f8ebe3';x.beginPath();x.roundRect(6,6,508,H-12,34);x.fill();x.lineWidth=6;x.strokeStyle='#d9953f';x.stroke();x.textBaseline='middle';x.fillStyle='#8a2440';x.font='700 44px Figtree,sans-serif';x.fillText(word(p[4],p[5]),32,46);
  x.fillStyle='#2e0815';p.slice(6).forEach((n,j)=>{let f=p[7]?64:80;do x.font=`${f}px "DM Serif Display",Georgia,serif`;while(x.measureText(n).width>456&&(f-=2));x.fillText(n,32,(p[7]?112:114)+j*70)});t.needsUpdate=true})};

// while her parts are explained, a fine line of gold light follows her outline
const auraM=[];{const im=new Image(),g=new THREE.Group();g.rotation.x=Math.PI/2;nara.add(g);im.onload=()=>{const m=110,w=im.width,h=im.height,layer=(blur,times,fat)=>paint(w+2*m,h+2*m,x=>{const s=document.createElement('canvas');s.width=w+2*m;s.height=h+2*m;const y=s.getContext('2d');for(let i=0;i<24;i++)y.drawImage(im,m+Math.cos(i*.2618)*fat,m+Math.sin(i*.2618)*fat);y.globalCompositeOperation='source-in';const G=y.createLinearGradient(0,0,w,h);G.addColorStop(0,'#fff3c4');G.addColorStop(.5,'#ffcf6b');G.addColorStop(1,'#ffe7a6');y.fillStyle=G;y.fillRect(0,0,s.width,s.height);x.shadowColor='#ffb52e';x.shadowBlur=blur;for(let i=0;i<times;i++)x.drawImage(s,0,0);x.shadowBlur=0;x.globalCompositeOperation='destination-out';for(let i=0;i<3;i++)x.drawImage(im,m,m)}); // only the edge stays, her own colours are untouched
  [[80,3,5,.02,1],[14,2,6,.01,1]].forEach(([b,n,f,z,o])=>{const q=new THREE.Mesh(new THREE.PlaneGeometry((w+2*m)/900*NH,(h+2*m)/900*NH),new THREE.MeshBasicMaterial({map:layer(b,n,f),transparent:true,opacity:0,toneMapped:false,depthWrite:false,depthTest:false}));q.position.set(w/900*NH*(.5-NR.jelas.cx),NH/2,-z);q.renderOrder=-1;q.userData.o=o;g.add(q);auraM.push(q)})};im.src='media/nara/jelas.webp';auraM.g=g}
const aura=(ft,w)=>{const s=ease((ft-19.7)/1.2)*(1-ease((ft-33.1)/.6)),beat=Math.max(0,...PART.map((_,i)=>{const d=ft-21.9-i*.95;return d<0?0:Math.exp(-d*2.4)}));auraM.g.rotation.y=poses.jelas.rotation.y;auraM.forEach((q,i)=>q.material.opacity=s*q.userData.o*(i?.8+.2*beat:.42+.1*Math.sin(w*2.1)+.45*beat))};

const steam=[...Array(5)].map(()=>lamp(.8,2.64,1.2,.2,'#ffe9dc',0));

// ---- captured reflections, used by metal, wood and the little farm
const cubeT=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(.1,40,cubeT);cube.position.set(0,2.1,0);S.add(cube);

// ---- the GradeNest screen, painted from the film clock
const pc=document.createElement('canvas');pc.width=1000;pc.height=760;const px=pc.getContext('2d'),pt=tex(new THREE.CanvasTexture(pc));
const NM=['Rina','Bagas','Mei','Dimas'],SC=[[82,78,85],[74,80,88],[91,88,94],[68,75,79]],SAY=[['Rina, eighty-five','Rina, delapan puluh lima'],['Bagas, eighty-eight','Bagas, delapan puluh delapan'],['Mei, ninety-four','Mei, sembilan puluh empat'],['Dimas, seventy-nine','Dimas, tujuh puluh sembilan']];
let sig='';
const scores=t=>{const u=(t-15.7)/.62,n=clamp(Math.floor(u),0,4),k=n<4&&u>0?clamp((u-n)/.7):0,line=n<4?SAY[n][word(0,1)]:word('All scores are in','Semua nilai masuk'),txt=n<4?line.slice(0,Math.ceil(line.length*k)):line,q='n'+n+txt+document.documentElement.lang;if(q===sig)return;sig=q;
  const F=(s,w=500)=>px.font=`${w} ${s}px Figtree,sans-serif`,X=[430,580,730,890];
  px.fillStyle='#fff';px.fillRect(0,0,1000,760);px.fillStyle='#2e0815';px.textBaseline='middle';px.textAlign='left';px.font='54px "DM Serif Display",Georgia,serif';px.fillText('GradeNest',50,66);
  px.fillStyle='#5a1024';px.beginPath();px.roundRect(50,116,900,92,22);px.fill();px.fillStyle='#e3a04a';px.beginPath();px.arc(104,162,24+(k>0&&k<1?Math.sin(k*30)*5:0),0,7);px.fill();px.fillStyle='#f8ebe3';F(36);px.fillText(txt?`“${txt}”`:'',150,164);
  px.fillStyle='#2e0815';F(28);px.fillText(word('Name','Nama'),54,250);px.textAlign='center';[word('Test','Tes')+' 1',word('Test','Tes')+' 2',word('Test','Tes')+' 3',word('Avg','Rata')].forEach((h,i)=>px.fillText(h,X[i],250));
  NM.forEach((a,r)=>{const y=326+r*106;px.fillStyle='#e9c6ba';px.fillRect(50,y-52,900,2);px.fillStyle='#2e0815';px.textAlign='left';F(36,600);px.fillText(a,54,y);px.textAlign='center';const has=r<n;
    for(let c=0;c<3;c++){const v=c<2||has;px.fillStyle=c===2&&r===n-1&&n<4?'#e3a04a':'#f8ebe3';px.beginPath();px.roundRect(X[c]-58,y-36,116,72,16);px.fill();px.fillStyle='#2e0815';F(36);if(v)px.fillText(SC[r][c],X[c],y+2)}
    const a3=SC[r].slice(0,has?3:2);px.fillStyle='#5a1024';F(40,700);px.fillText((a3.reduce((p,q)=>p+q)/a3.length).toFixed(1),X[3],y+2)});
  pt.needsUpdate=true};
const flat=(w,h,map,o={})=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false,...o}));
// her two generators, repainted from the real apps: questions on ruled paper, lesson plans on a chalkboard
const rr=(x,y,w,h,r,c)=>{px.fillStyle=c;px.beginPath();px.roundRect(x,y,w,h,r);px.fill()},tx=(s,x,y,c,f)=>{px.fillStyle=c;px.font=f+' Figtree,sans-serif';px.fillText(s,x,y)};
const ASK=[[['Makhluk hidup yang membuat','makanannya sendiri disebut …'],['Living things that make their','own food are called …'],['konsumen','produsen','pengurai'],['consumers','producers','decomposers'],1],[['Hubungan lebah dan bunga','termasuk simbiosis …'],['Bees and flowers live in a','relationship called …'],['mutualisme','parasitisme','komensalisme'],['mutualism','parasitism','commensalism'],0]];
const quiz=t=>{const u=clamp((t-10.4)/2),n=Math.floor(u*42),k='q'+n+document.documentElement.lang;if(k===sig)return;sig=k;px.textAlign='left';px.textBaseline='middle';px.fillStyle='#f6f7fb';px.fillRect(0,0,1000,760);px.fillStyle='#1c3fa8';px.fillRect(0,0,1000,128);
  tx(word('Question generator','Generator Soal'),44,66,'#fff','800 50px');rr(36,158,330,570,22,'#fff');
  [[word('Subject','Mapel'),word('Science','IPA')],[word('Grade','Kelas'),word('Grade 7','SMP 7')],[word('Topic','Topik'),word('Ecosystem','Ekosistem')],[word('Questions','Jumlah'),word('10','10 soal')]].forEach(([a,b],i)=>{tx(a,60,196+i*106,'#5b6378','600 24px');rr(58,214+i*106,286,56,12,'#eef2fd');tx(b,76,243+i*106,'#141a2b','700 29px')});
  rr(58,642,286,62,14,n<3?'#d22f2f':'#1c3fa8');tx(word('Make questions','Buat soal'),word(82,126),674,'#fff','800 30px');
  rr(392,158,572,570,22,'#fff');for(let y=214;y<720;y+=44){px.fillStyle='#e9eefb';px.fillRect(394,y,568,2)}px.fillStyle='#e58a8a';px.fillRect(448,160,3,566);let left=n-3;
  ASK.forEach((q,i)=>{const y=204+i*272,L=word(q[1],q[0]),O=word(q[3],q[2]);if(left<=0)return;tx(i+1+'.',408,y,'#1c3fa8','800 32px');L.forEach((s,j)=>{const v=clamp((left-j*4)/4);tx(s.slice(0,Math.ceil(s.length*v)),466,y+j*42,'#141a2b','600 31px')});left-=8;O.forEach((s,j)=>{if(left<=j*2)return;const ok=j===q[4]&&left>8;if(ok)rr(462,y+66+j*46,360,42,10,'#fdecec');tx('ABC'[j]+'.  '+s,476,y+88+j*46,ok?'#d22f2f':'#3a4258',(ok?800:500)+' 29px')});left-=10});
  pt.needsUpdate=true};
const STEP=[['Identifikasi','Learners'],['Desain pembelajaran','Lesson design'],['Pengalaman belajar','Activities'],['Asesmen','Assessment'],['Bahan ajar','Reading material'],['Lembar kerja','Worksheet'],['Rubrik','Rubric']];
const plan=t=>{const u=clamp((t-13.3)/1.9),n=Math.floor(u*24),d=Math.min(7,Math.floor(u*7.6)),k='m'+n+document.documentElement.lang;if(k===sig)return;sig=k;px.textAlign='left';px.textBaseline='middle';px.fillStyle='#1f3b31';px.fillRect(0,0,1000,760);const G=px.createRadialGradient(200,0,20,200,0,700);G.addColorStop(0,'#2f5c4b');G.addColorStop(1,'#1f3b3100');px.fillStyle=G;px.fillRect(0,0,1000,760);
  tx(word('Lesson plan generator','Generator Modul Ajar'),44,72,'#f3f5ef','800 50px');rr(44,118,word(290,240),6,3,'#f4c542');
  rr(36,158,330,570,22,'#fff');[[word('Subject','Mapel'),word('Science','IPA')],[word('Grade','Kelas'),word('Grade 7','SMP 7')],[word('Topic','Topik'),word('Ecosystem','Ekosistem')],[word('Time','Waktu'),'2 × 3 JP']].forEach(([a,b],i)=>{if(i===3&&word(1,0))b='2 × 120 min';tx(a,60,196+i*106,'#5a6862','600 24px');rr(58,214+i*106,286,56,12,'#eef3ef');tx(b,76,243+i*106,'#1c2622','700 29px')});rr(58,642,286,62,14,'#f4c542');tx(word('Make the plan','Buat modul'),word(98,116),674,'#1c2622','800 30px');
  rr(392,158,572,570,22,'#f3f6f3');tx(d<7?word('Writing part ','Menyusun bagian ')+(d+1)+word(' of 7',' dari 7')+'…':word('Done. Ready for Word','Selesai, siap diunduh Word'),424,204,'#2f6b55','800 31px');rr(424,236,508,14,7,'#d7e2db');rr(424,236,Math.max(14,508*u),14,7,'#f4c542');
  STEP.forEach((s,i)=>{const y=302+i*60,on=i<d;rr(424,y-20,40,40,10,on?'#2f6b55':'#dfe6df');if(on){px.strokeStyle='#fff';px.lineWidth=6;px.lineCap='round';px.lineJoin='round';px.beginPath();px.moveTo(434,y);px.lineTo(442,y+8);px.lineTo(455,y-8);px.stroke()}tx(word(s[1],s[0]),486,y+1,on?'#1c2622':'#93a098',(on?700:500)+' 31px')});pt.needsUpdate=true};
const sheet=t=>t<13?quiz(t):t<15.4?plan(t):scores(t);
window.apps={quiz,plan,scores,pc,pt};
let lap;{const g=new THREE.Group();g.position.set(0,3.3,1.08);g.rotation.x=-14*Math.PI/180;const m=flat(1.07,.74,pt);m.position.set(0,-.019,.415);m.rotation.x=Math.PI/2;g.add(m);lap=m;home.add(g);const l=lamp(0,3.1,1.5,1.6,'#ffd9d0',.12)}

// ---- the three framed videos, and the recording on the farm's phone
const L1=new THREE.TextureLoader(),vids=[['v1',19.2+ADD,31+ADD],['v2',999,999],['v3',28.2+ADD,33+ADD],['v4',30+ADD,39.4+ADD]].map(([n,a,b],i)=>{
  const v=document.createElement('video');Object.assign(v,{src:`media/k/${n}.mp4`,muted:true,loop:true,volume:1,playsInline:true,preload:'none'});v.setAttribute('playsinline','');
  const t=tex(new THREE.VideoTexture(v));t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const still=tex(L1.load(`media/k/${n}.jpg`));if(i===3)for(const q of[t,still]){q.repeat.x=.62;q.offset.x=.19}
  const m=flat(i<3?1.12:1.72,i<3?1.99:3.2,still);v.addEventListener('timeupdate',()=>{if(v.currentTime>.05&&m.material.map!==t){m.material.map=t;m.material.needsUpdate=true}});
  if(i<3){m.position.set(3.872,1.75-i*1.75,2.35);m.rotation.set(Math.PI/2,-Math.PI/2,0,'YXZ');m.matrixAutoUpdate=false;const e=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,-1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(-1,0,0));e.setPosition(m.position);m.matrix.copy(e);home.add(m)}return{v,a,b,m}});

// ---- the feed, clipped to the strings of lights
const tiles=[...Array(9)].map((_,i)=>{const g=new THREE.Group(),r=Math.floor(i/3),c=i%3,s=new THREE.Group();g.position.set(-3.83,1.08-c*1.08,[3.52,2.62,1.72][r]-.13);
  const e=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0));s.quaternion.setFromRotationMatrix(e);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(.66,.8),new THREE.MeshBasicMaterial({color:'#efe0d4',side:THREE.DoubleSide}));f.position.y=-.4;const m=flat(.59,.7,tex(L1.load(`media/k/f${i+1}.jpg`)));m.position.set(0,-.385,.004);const k=new THREE.Mesh(new THREE.BoxGeometry(.05,.09,.03),new THREE.MeshBasicMaterial({color:'#c98a4a'}));k.position.set(0,0,.012);const sw=new THREE.Group();sw.add(f,m,k);s.add(sw);g.add(s);home.add(g);g.userData=sw;return g});
tiles.forEach((g,i)=>g.position.y=-g.position.y);

// ---- the farm that grows on the rug
const load=new GLTFLoader();load.setMeshoptDecoder(MeshoptDecoder);
const get=async(n,p)=>{const f=await load.parseAsync(bytes(M[n]).buffer,'');f.scene.traverse(e=>{if(e.isMesh){const m=e.material;m.envMapIntensity=1;if(m.emissive.r+m.emissive.g>0){m.emissiveIntensity*=.5;m.color.multiplyScalar(.8)}}});p.add(f.scene);return f.scene};
const farm=new THREE.Group();farm.position.set(0,.03,.55);S.add(farm);const sun=new THREE.DirectionalLight(0xffd2a8,2.6);sun.position.set(-2,5,3);const cool=new THREE.DirectionalLight(0x8fa0ff,1.1);cool.position.set(1,3,6);S.add(sun,cool,new THREE.HemisphereLight(0xffc7a0,0x5a2030,1.1));
const ring=new THREE.Mesh(new THREE.RingGeometry(.86,.9,64),new THREE.MeshBasicMaterial({color:'#ffc27a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(0,.045,.55);S.add(ring);
const pool=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:halo,color:'#000',transparent:true,opacity:.8,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.set(0,.04,.55);S.add(pool);
let truck;const FS=.44;

// ---- size and camera path
const size=()=>{const W=film.clientWidth,H=film.clientHeight;tall=W/H<1;R.setPixelRatio(Math.min(devicePixelRatio,W<900?1.75:1.5));R.setSize(W,H,false);C.aspect=W/H;C.fov=tall?60:44;C.setViewOffset(W,H,tall?0:-W*.15,tall?H*.12:0,W,H);C.updateProjectionMatrix();if(ready)drawTags()};
let ready=false;const ro=new ResizeObserver(size);ro.observe(film);size();
const at=i=>{const k=K[i],f=tall?k[7]:k[8]??1;return[k[4]+(k[1]-k[4])*f,k[5]+(k[2]-k[5])*f,k[6]+(k[3]-k[6])*f,k[4],k[5],k[6]]};
const cam=t=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const d=K[i+1][0]-K[i][0],u=clamp((t-K[i][0])/d),u2=u*u,u3=u2*u,p=at(i),q=at(i+1);
  const sl=(j,me)=>{if(j===0){const n=at(1);return me.map((v,x)=>(n[x]-v)/(K[1][0]-K[0][0]))}if(j===K.length-1){const n=at(j-1);return me.map((v,x)=>(v-n[x])/(K[j][0]-K[j-1][0]))}const a=at(j-1),b=at(j+1),w=K[j+1][0]-K[j-1][0];return me.map((v,x)=>(v-a[x])*(b[x]-v)<=0?0:(b[x]-a[x])/w*.92)};
  const A=sl(i,p),B=sl(i+1,q);return p.map((v,x)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*A[x]+(3*u2-2*u3)*q[x]+(u3-u2)*d*B[x])};

// ---- controls
let rate=1.5,T=0,speed=0,held=false,parked=calm,look=0,x0=0,seen=true,W0=0;
const fast=$('#fast');fast.addEventListener('click',()=>{rate={1:1.5,1.5:2,2:.5,.5:1}[rate];fast.textContent=(rate+'×').replace('.',word('.',','));fast.setAttribute('aria-label',word('Speed ','Kecepatan ')+rate);if(parked){parked=false;tell()}});
const snd=sound($('#snd'),film);
const io=new IntersectionObserver(e=>seen=e[0].isIntersecting,{threshold:.12});io.observe(film);
const tell=()=>{film.classList.toggle('hold',held||parked);hint.textContent=held?word('Paused. Drag to look around.','Berhenti. Geser untuk melihat sekeliling.'):parked?word('Paused. Press to play.','Berhenti. Tekan untuk memutar.'):word('Hold to pause','Tahan untuk berhenti')};
film.addEventListener('pointerdown',e=>{if(!ready||e.target.closest('button,a'))return;held=true;x0=e.clientX;tell()});
addEventListener('pointermove',e=>{if(held){look=clamp(look+(e.clientX-x0)*.003,-.9,.9);x0=e.clientX}});
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>{if(held){held=false;parked=false;tell()}});
film.addEventListener('contextmenu',e=>e.preventDefault());
film.addEventListener('keydown',e=>{if(e.target!==film)return;const c=CH.findLastIndex(x=>T>=x);if(e.key===' '){e.preventDefault();parked=!parked;tell()}else if(e.key==='ArrowRight')T=CH[(c+1)%7];else if(e.key==='ArrowLeft')T=CH[Math.max(0,c-1)]});
const bar=$('#bar');bar.innerHTML=CH.map((_,i)=>`<button aria-label="${['Introduction','Web apps','AI agent','AI video','3D and AR','Social media','Contact'][i]}"></button>`).join('');
const seg=[...bar.children];seg.forEach((b,i)=>b.addEventListener('click',()=>{T=CH[i]+.01;parked=false;tell()}));
new MutationObserver(()=>{sig='';drawTags();if(ready)tell()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

// ---- one frame: t is film time, w is a clock for rain, dust and candles
let magic=()=>0;let cap=-1;const eye=new THREE.Vector3(),aim=new THREE.Vector3();
const glows=[];home.children.forEach(o=>{if(o.isSprite&&!steam.includes(o))glows.push([o,o.material.opacity])});
const arcDim=s=>glows.forEach(([o,a])=>o.material.opacity=a*(1-.6*s));
// the camera jumps quickly from one thing to the next, then drifts: [film time, length of the jump, camera time, drift to]
const LEAP=[[0,1.3,3,3.5],[4.4,1,7.3,8.2],[8.6,.7,9.4,9.8],[10.2,.7,12.1,12.6],[12.95,.5,14,14.6],[15.35,.5,16.4,17.2],[18.3,.7,20.6,23],[24.5,.6,25.5,31],[34.6,.8,36.5,37.6],[39.4,.33,41.3,41.5],[43.11,.02,44.5,44.9],[45.2,.8,48,49],[50.3,.6,51,53.2],[54.4,.8,57,59.8],[60,.6,61,62],[63,.9,65.6,67.2],[67.6,.6,68.4,70.2],[END,1,70.2,70.2]];
const lens=t=>{let i=0;while(i<LEAP.length-2&&t>=LEAP[i+1][0])i++;const c=LEAP[i],n=LEAP[i+1],a=i?LEAP[i-1][3]:.4,u=clamp((t-c[0])/c[1]);if(u<1)return a+(c[2]-a)*(u<.32?u*u*4.88:1-Math.pow(1-u,3)*1.59);return c[2]+(c[3]-c[2])*clamp((t-c[0]-c[1])/Math.max(.01,n[0]-c[0]-c[1]))};
// the door in the middle frame keeps real seconds: 39 to 43.6 on the film clock lasts seven of them
const DOOR=[39,43.6,7],inside=t=>t<34.9||t>46.1?null:t<DOOR[1]?(t-DOOR[0])/(DOOR[1]-DOOR[0])*DOOR[2]:DOOR[2]+(t-DOOR[1])/1.5;let door=null;
const frame=(ft,w)=>{
  const v=cam(lens(ft)),t=ft<18.4?ft:Math.max(18.4,ft-ADD),c=Math.cos(look),s=Math.sin(look),dx=v[3]-v[0],dy=v[4]-v[1];
  C.position.set(v[0],v[2],-v[1]);aim.set(v[0]+dx*c-dy*s,v[5],-(v[1]+dx*s+dy*c));C.lookAt(aim);roomMat.uniforms.eye.value.set(v[0],v[1],v[2]);
  T0.value=w;U.flick.value=1+Math.sin(w*9)*.012+Math.sin(w*23)*.012;
  // two far flashes of lightning: one before going in, one at the end
  const fl=a=>{const d=t-a;return d<0||d>1.1?0:(Math.exp(-d*9)+.8*Math.exp(-Math.pow((d-.28)*12,2)))*(1-d/1.1)};U.flash.value=calm?0:Math.max(fl(2.6),fl(50.6))*.8;
  glass.material.uniforms.a.value=clamp(Math.abs(v[1]+3.7)/.7);
  wick.forEach((m,i)=>m.material.opacity=m.userData.o*(.85+.15*Math.sin(w*11+i*2)*Math.sin(w*7.3)));
  const f=ease((t-38.4)/2.4);fairy.forEach((m,i)=>m.material.opacity=.32+.3*f+.14*Math.sin(w*2.2+i*1.9));
  steam.forEach((m,i)=>{const p=(w*.22+i/5)%1;m.position.set(.8+Math.sin(p*7+i)*.03,2.64,1.17+p*.42);m.scale.setScalar(.1+p*.22);m.material.opacity=.1*Math.sin(p*Math.PI)});
  tiles.forEach((g,i)=>{const p=clamp((t-39.7-Math.floor(i/3)*.42)/.9),q=1-Math.pow(1-clamp(p*2.6),3),k=Math.exp(-p*5)*Math.cos(p*13);g.visible=p>0&&t<48.5;g.position.x=-3.83+(1-q)*1.7;g.scale.setScalar(.25+.75*q);g.userData.rotation.x=(1-q)*-.9+k*.3*(p<1?1:0);g.userData.rotation.z=Math.sin(w*.9+i*1.4)*.022});
  const gr=t<30?0:t>39.6?0:1,p=clamp((t-30.4)/1.9),b=p<=0?0:1-Math.pow(1-p,3)*Math.cos(p*8);farm.visible=pool.visible=gr>0&&b>.01;farm.scale.set(FS*Math.min(1.04,ease(p*2.4)),FS*Math.max(.001,b),FS*Math.min(1.04,ease(p*2.4)));pool.material.opacity=.75*ease(p*2);farm.rotation.y=(t-34)*.05;
  const o=clamp((t-29.9)/1.6);ring.visible=t>29.9&&t<33;ring.scale.setScalar(.25+o*1.25);ring.material.opacity=(1-o)*.9;
  if(truck){const d=(w*.2)%1;truck.position.z=mix(-.75,.98,d);truck.scale.setScalar(ease(d/.08)*(1-ease((d-.92)/.08))+.001)}
  vids.forEach((o,i)=>{if(i<3){const m=o.m.material.map;if(m){m.repeat.set(.9,.9);m.offset.set(.05+clamp((o.m.position.y-v[1])*.028,-.05,.05),.05)}}});
  lap.material.color.setScalar(1-.82*ease((ft-18.6)/1.2)*(1-ease((ft-31)/1)));
  if(t>7&&t<20)sheet(t);
  // Nara waves, explains, then gives a thumbs-up; a little hop hides each change
  const po=ft<18.9?'hai':ft<33.9?'jelas':'jempol';for(const k in poses)poses[k].visible=k===po;
  const hop=a=>{const d=(ft-a)/.5;return d>-.5&&d<.5?Math.cos(d*Math.PI):0},hp=Math.max(hop(18.9),hop(33.9),.35*hop(11.5));nara.position.z=1.272+hp*.13;nara.rotation.y=Math.sin(w*1.7)*.018;nara.scale.set(1-hp*.05,1-hp*.05,1+hp*.07+Math.sin(w*2.4)*.006);
  poses[po].rotation.set(Math.PI/2,ft<18.9?Math.sin(w*5)*.05:Math.sin(w*.8)*.16+(ft-24)*.02,0);
  const show=ease((ft-19.1)/.8)*(1-ease((ft-33.6)/1));const mg=magic(ft,w,v,R.getPixelRatio()*film.clientHeight/420);U.dim.value=(1-.7*show)*(1-.42*mg);arcDim(Math.max(show,mg*.6));aura(ft,w);
  tags.forEach((o,i)=>{const p=ft>34.5?0:clamp((ft-21.9-i*.95)/.5),b=p<=0?.0001:1-Math.pow(1-p,3)*Math.cos(p*7),z=1-ease((ft-33.2)/.5),q=clamp((ft-21.9-i*.95)/1.3);o.g.visible=o.l.visible=o.d.visible=o.h.visible=p>0&&z>.02;o.g.scale.setScalar(b*z*(tall?.88:.94));o.g.position.x=PART[i][0]*(tall?.44:.49);o.l.scale.set(1,o.n*ease(p*1.6)*z,1);o.g.position.y=-.2+Math.sin(w*1.3+i)*.008;o.h.scale.setScalar(.1+.2*Math.sin(clamp(q)*Math.PI));o.h.material.opacity=z*(.3+.4*(1-q))});
  const n=CH.findLastIndex(x=>ft>=x);if(n!==cap){cap=n;caps.forEach((e,i)=>e.classList.toggle('on',i===n))}
  dark.style.opacity=Math.max(ease((ft-END+.8)/.8),1-ease(t/.9));
  seg.forEach((e,i)=>e.style.setProperty('--p',clamp((ft-CH[i])/((CH[i+1]??END)-CH[i]))));
  if(door)door.set(inside(ft));if(door?.on)door.draw(w);else R.render(S,C)};
let last=0;
// in front of each frame the film takes its time, so the video can be heard in its own sound: [from, to, seconds]
const STAY=[[37.7,38.5,2.4],DOOR,[44.3,44.9,3.4]],ear=[38.1,41.4,44.6];
const loop=now=>{requestAnimationFrame(loop);const real=Math.min(.3,(now-last)/1000),dt=Math.min(.05,real);last=now;if(!seen){vids.forEach(o=>o.v.pause());snd.tick(T,T,0,0);return}
  speed=mix(speed,held||parked?0:1,1-Math.exp(-dt*9));if(!held)look*=Math.exp(-dt*3);const T1=T;const z=STAY.find(q=>T>=q[0]&&T<q[1]);T=(T+(z?real*speed*(z[1]-z[0])/z[2]:dt*speed*rate))%END;const D=door&&inside(T);if(door)door.play(D,!held&&!parked);snd.near([0,1,2].map(i=>i===1?[door?door.video:vids[1].v,D>3.1&&D<6.25?1:0]:[vids[i].v,clamp(1.35-Math.abs(T-ear[i])/(i?1.1:1.3))]));W0+=dt*speed;snd.tick(T1,T,speed,cam(lens(T))[1]);
  vids.forEach(o=>{if(T>o.a-8&&T<o.a&&o.v.preload==='none')o.v.preload='auto';const go=T>o.a&&T<o.b&&!held&&!parked;if(go&&o.v.paused){if(T<o.a+.4)o.v.currentTime=0;o.v.play().catch(()=>{})}if(!go&&!o.v.paused)o.v.pause()});
  frame(T,W0)};
hint.textContent=word('Opening the room…','Menyiapkan dunianya…');
(async()=>{try{
  const [lm]=await Promise.all([L1.loadAsync('media/light.jpg'),build()]);lm.flipY=true;U.lm.value=lm;
  const land=await get('kebun',farm);truck=new THREE.Group();truck.position.set(-.05,.25,0);land.add(truck);await get('truk',truck);
  {const h=new THREE.Group();h.position.set(0,.02,-.95);h.rotation.x=-10*Math.PI/180;const m=vids[3].m;m.position.set(0,1.75,.14);h.add(m);land.add(h)}
  farm.visible=false;frame(0,0);const near=[glass];near.forEach(m=>m.visible=false);cube.update(R,S);near.forEach(m=>m.visible=true);U.env.value=cubeT.texture;U.shine.value=1;
  const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromCubemap(cubeT.texture).texture;S.environmentIntensity=1.2;
  await Promise.race([Promise.all([document.fonts.load('60px "DM Serif Display"'),document.fonts.ready]),new Promise(r=>setTimeout(r,1500))]);
  magic=await kupu(home,halo,'Viona Sarah');drawTags();ready=true;tell();window.film={frame,set:t=>{T=t;parked=true;speed=0},cam,get t(){return T}};portal({S,C,R,home,hole:vids[1].m,KF:home.userData.KF,lite:innerWidth<900}).then(d=>door=d).catch(e=>console.warn('door',e));requestAnimationFrame(n=>{last=n;film.classList.add('on');loop(n)});
}catch(e){console.error(e);nm.className='see';hint.textContent=word('The film could not load. The work is still below.','Film gagal dimuat. Karyanya tetap ada di bawah.')}})();
}
