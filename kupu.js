// A butterfly made of light comes through the window, writes a name in the air above the desk, and settles on the flowers.
// Everything is a function of the film clock, so pausing, skipping and filming all stay exact.
import * as THREE from 'three';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
// time, then position in the room's axes (window at y=-3.7, desk at y=3)
let P=[],W=2.3;const PIERCE=3.7,WRITE=[5.9,7.6],GONE=[9.1,10.2],Z=2.6;
const route=h=>[[0,2.0,-7.3,1.9],[1,1.3,-6.7,2.2],[2,.95,-5.9,2.65],[2.9,.3,-4.9,2.6],[3.7,.05,-3.7,2.3],[4.4,.5,-1.9,2.5],[5.1,.1,.3,2.65],[5.6,-h,2.2,2.45],[5.9,-h,2.7,Z],[6.35,-h*.5,2.8,Z+.12],[6.8,.02,2.8,Z-.08],[7.25,h*.55,2.8,Z+.12],[7.6,h,2.75,Z+.12],[8.3,h*.5,2.4,2.22],[9.2,.1,2.5,2.1],[10.1,-.55,2.75,2],[10.9,-.78,3.03,1.79],[11.3,-.78,3.04,1.775],[99,-.78,3.04,1.775]];
const path=t=>{let i=0;while(i<P.length-2&&t>=P[i+1][0])i++;const a=P[i],b=P[i+1],d=b[0]-a[0],u=clamp((t-a[0])/d),o=[];
  const m=(j,k)=>{const p=P[Math.max(0,j-1)],q=P[Math.min(P.length-1,j+1)];return j>=P.length-3?0:(q[k]-p[k])/(q[0]-p[0])};
  for(let k=1;k<4;k++)o.push((2*u**3-3*u*u+1)*a[k]+(u**3-2*u*u+u)*d*m(i,k)+(3*u*u-2*u**3)*b[k]+(u**3-u*u)*d*m(i+1,k));return o};

const wing=()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  const shape=[()=>{x.beginPath();x.moveTo(14,262);x.bezierCurveTo(60,130,230,10,440,18);x.bezierCurveTo(500,24,500,90,462,150);x.bezierCurveTo(424,214,330,262,14,268)},()=>{x.beginPath();x.moveTo(14,264);x.bezierCurveTo(170,246,330,262,376,330);x.bezierCurveTo(410,390,362,452,300,446);x.bezierCurveTo(286,476,262,500,244,488);x.bezierCurveTo(226,470,228,446,214,430);x.bezierCurveTo(120,410,50,340,14,264)}];
  for(const[i,s]of[[1,shape[1]],[0,shape[0]]]){x.save();s();x.clip();const g=x.createRadialGradient(20,264,10,20,264,i?430:500);g.addColorStop(0,'#fffbe6');g.addColorStop(.3,'#ffd98a');g.addColorStop(.62,'#ff9f86');g.addColorStop(.86,'#c43a62');g.addColorStop(1,'#6d1330');x.fillStyle=g;x.fillRect(0,0,512,512);
    x.strokeStyle='#8a2440';x.globalAlpha=.55;x.lineWidth=4;(i?[[250,470],[300,440],[352,400],[372,344]]:[[180,96],[290,40],[400,30],[474,70],[462,140],[400,205]]).forEach(([a,b])=>{x.beginPath();x.moveTo(20,264);x.quadraticCurveTo(a*.5+10,b*.55+(i?100:122),a,b);x.stroke()});
    x.globalAlpha=1;s();x.lineWidth=30;x.strokeStyle='#5a1024';x.stroke();x.fillStyle='#ffeccd';(i?[[356,356],[338,412],[292,428]]:[[452,48],[474,92],[446,140],[404,182],[352,212]]).forEach(([a,b])=>{x.beginPath();x.arc(a,b,6.5,0,7);x.fill()});x.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};

export const kupu=async(home,halo,name)=>{
  await document.fonts.load('italic 200px Tulis',name).catch(()=>{});
  // ---- the butterfly: +y is its head, +z its back
  const fly=new THREE.Group(),mat=new THREE.MeshBasicMaterial({map:wing(),transparent:true,alphaTest:.05,side:THREE.DoubleSide,toneMapped:false,depthWrite:false}),wings=[1,-1].map(s=>{const g=new THREE.PlaneGeometry(.5,.5).translate(.25,0,0),m=new THREE.Mesh(g,mat),h=new THREE.Group();m.scale.x=s;h.add(m);fly.add(h);return h});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),new THREE.MeshBasicMaterial({color:'#4a1420'}));body.scale.set(.75,5.2,.75);body.position.y=-.03;fly.add(body);
  for(const s of[1,-1]){const q=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,.07,0),new THREE.Vector3(s*.025,.16,.02),new THREE.Vector3(s*.085,.2,.03)),8,.0035,5),body.material);fly.add(q)}
  fly.traverse(o=>o.renderOrder=5);home.add(fly);
  const add=(c,o=0)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));home.add(m);return m},glow=add('#ffb873',.5);
  // ---- light dust it leaves behind
  const N=230,pos=new Float32Array(N*3),al=new Float32Array(N),tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('a',new THREE.BufferAttribute(al,1));
  const dotV='attribute float a;varying float v;uniform float s;void main(){v=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(26.*s,s*(12.+34.*a)/-m.z);gl_Position=projectionMatrix*m;}',dotF='varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.62,.3),vec3(1.,.93,.75),v)*v*(smoothstep(.5,0.,d)*.6+smoothstep(.16,0.,d)),1.);}';
  const scale={value:1},trail=new THREE.Points(tg,new THREE.ShaderMaterial({uniforms:{s:scale},vertexShader:dotV,fragmentShader:dotF,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));trail.frustumCulled=false;home.add(trail);
  const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
  // ---- a ring of light where it passes through the glass
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.ShaderMaterial({uniforms:{p:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float p;void main(){float r=length(u),a=0.;for(int i=0;i<3;i++){float q=p*1.25-float(i)*.16;a+=q>0.?smoothstep(.05,0.,abs(r-q*.95))*(1.-clamp(q,0.,1.))*(1.-float(i)*.28):0.;}a+=smoothstep(.4,0.,r)*exp(-p*7.)*.5;gl_FragColor=vec4(vec3(1.,.7,.42)*.55*a*smoothstep(1.,.8,r),1.);}'}));
  ring.position.set(.05,-3.66,2.3);ring.rotation.x=Math.PI/2;home.add(ring);
  // ---- the name: red = strokes, green = soft light round them
  const cw=2048,ch=768,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const x=cv.getContext('2d');let f=420;do x.font=`italic ${f}px Tulis,"DM Serif Display",serif`;while(x.measureText(name).width>cw*.8&&(f-=6));
  const tw=x.measureText(name).width;x.fillStyle='#000';x.fillRect(0,0,cw,ch);x.textAlign='center';x.textBaseline='alphabetic';const by=ch*.62;x.globalCompositeOperation='lighter';x.lineJoin='round';
  x.fillStyle=x.strokeStyle='#0f0';x.lineWidth=10;for(const[b,o]of[[70,.55],[26,.5]]){x.filter=`blur(${b}px)`;x.globalAlpha=o;x.fillText(name,cw/2,by);x.strokeText(name,cw/2,by)}x.filter='none';x.globalAlpha=1;x.fillStyle=x.strokeStyle='#f00';x.lineWidth=5;x.fillText(name,cw/2,by);x.strokeText(name,cw/2,by);
  const span=name.length>6?1.93:1.45,half=span/2+.1;W=span*cw/tw;P=route(half);const nt=new THREE.CanvasTexture(cv);nt.anisotropy=8;const nu={m:{value:nt},on:{value:0},off:{value:0},t:{value:0}},H=W*ch/cw,x0=.5-tw/cw/2,x1=.5+tw/cw/2;
  const txt=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.ShaderMaterial({uniforms:nu,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float on,off,t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=texture2D(m,u).rg;float k=n(u*vec2(26.,10.))*.65+n(u*vec2(70.,28.))*.35,w=smoothstep(on+.012,on-.03,u.x+(k-.5)*.03),head=exp(-abs(u.x-on)*26.)*step(.001,on)*step(on,1.);
 float g=off*1.35,a=w*smoothstep(g-.22,g+.02,k*.8+u.y*.35+.02),edge=off>0.?smoothstep(.16,0.,abs(k*.8+u.y*.35+.02-g)):0.;float sh=.5+.5*sin(u.x*9.-t*2.2+u.y*4.);
 vec3 c=mix(vec3(1.,.8,.46),vec3(1.,.97,.86),clamp(sh*.55+head+edge,0.,1.));float s=q.r*a,l=q.g*a*(.62+.1*sin(t*2.));gl_FragColor=vec4(c*s+vec3(1.,.55,.24)*l*(1.-s)*.95,max(s,l*.5));}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
  txt.position.set(0,3.02,Z);txt.rotation.x=Math.PI/2;txt.renderOrder=3;home.add(txt);
  // sparks that carry the letters away
  const px=x.getImageData(0,0,cw,ch).data,D=[];for(let i=0,g=0;D.length<420&&g<60000;g++){const X=Math.floor(hash(g+.3)*cw),Y=Math.floor(hash(g*1.7+9.1)*ch);if(px[(Y*cw+X)*4]>120)D.push([X/cw,1-Y/ch,hash(g+4.4),hash(g+8.8)])}
  const dp=new Float32Array(D.length*3),da=new Float32Array(D.length),dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('a',new THREE.BufferAttribute(da,1));const dust=new THREE.Points(dg,trail.material.clone());dust.material.uniforms.s={value:1};dust.frustumCulled=false;dust.renderOrder=4;home.add(dust);
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(6.4,4.4),new THREE.ShaderMaterial({uniforms:{o:{value:0}},transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float o;void main(){float a=1.-smoothstep(.0,1.,length(u));gl_FragColor=vec4(.07,.015,.03,a*a*(3.-2.*a)*o);}'}));shade.position.set(0,3.56,Z);shade.rotation.x=Math.PI/2;shade.renderOrder=2;home.add(shade);
  const n=new THREE.Vector3(),fw=new THREE.Vector3(),rt=new THREE.Vector3(),B=new THREE.Matrix4();
  // eye is the camera in room axes; returns how much the room should dim
  home.userData.KF={fly,glow,wings,ring,trail};
  return(ft,w,eye,ratio)=>{
    scale.value=ratio;dust.material.uniforms.s.value=ratio*.5;const p=path(ft),q=path(ft+.06),rest=ease((ft-10.8)/.5);fly.position.set(...p);if(rest<1){fly.position.z+=Math.sin(w*9)*.018*(1-rest)}
    n.set(eye[0]-p[0],eye[1]-p[1],eye[2]-p[2]).normalize().multiplyScalar(.8);n.z+=.5;n.normalize();fw.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);if(fw.lengthSq()>1e-8)fw.normalize();fw.multiplyScalar(.75*(1-rest));fw.z+=.55;fw.x+=.25*rest;fw.addScaledVector(n,-fw.dot(n)).normalize();rt.crossVectors(fw,n);B.makeBasis(rt,fw,n);fly.quaternion.setFromRotationMatrix(B);
    const far=ft<2.6?.62:.62+.12*ease((ft-2.6)/2);fly.scale.setScalar(far*(1-.3*rest)*ease(ft/.5));const beat=(1-rest)*(.28+.62*Math.sin(w*25))+rest*(.62+.38*Math.sin(w*1.9));wings[0].rotation.y=-beat;wings[1].rotation.y=beat;
    glow.position.copy(fly.position);glow.scale.setScalar(1.15*(1-.45*rest)*ease(ft/.5));glow.material.opacity=.5-.26*rest;
    for(let i=0;i<N;i++){const step=11.6/N,k=Math.floor((ft/step-i)/N),te=(k*N+i)*step,age=ft-te,L=1.15+hash(i)*.7;if(te<.2||te>10.7||age>L||age<0){al[i]=0;continue}const o=path(te);for(let j=0;j<3;j++)pos[i*3+j]=o[j]+(hash(i*3.1+j)-.5)*(.1+age*.24)-(j===2?age*age*.1:0);al[i]=Math.pow(1-age/L,1.6)*(.55+.45*Math.sin(w*14+i*2.3))}
    tg.attributes.position.needsUpdate=tg.attributes.a.needsUpdate=true;trail.visible=ft<13;
    const r=(ft-PIERCE)/1.5;ring.visible=r>0&&r<1;ring.material.uniforms.p.value=r;
    const o=clamp((ft-WRITE[0])/(WRITE[1]-WRITE[0])),g=clamp((ft-GONE[0])/(GONE[1]-GONE[0]));txt.visible=shade.visible=o>0&&g<1;nu.on.value=o<1?Math.max(.001,x0-.02+(x1-x0+.05)*clamp(((path(ft)[0]+half)/(2*half)))):1.1;nu.off.value=g;nu.t.value=w;txt.position.z=Z+Math.sin(w*1.1)*.012;
    const dim=ease((ft-5.2)/.9)*(1-ease((ft-9.3)/1));shade.material.uniforms.o.value=.62*dim;
    dust.visible=ft>GONE[0]&&ft<GONE[1]+1.1;if(dust.visible){D.forEach(([X,Y,a,b],i)=>{const s=(ft-GONE[0]-Y*.35-a*.55)/1.2,k=clamp(s);dp[i*3]=(X-.5)*W+Math.sin(k*4+b*6)*.1*k;dp[i*3+1]=3;dp[i*3+2]=Z+(Y-.5)*H+k*k*(.35+.4*b);da[i]=s<=0||s>=1?0:Math.sin(k*Math.PI)*.6});dg.attributes.position.needsUpdate=dg.attributes.a.needsUpdate=true}
    return dim}};
