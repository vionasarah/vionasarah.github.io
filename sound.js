// Rain, music and small sounds, played live and tied to the film clock.
// Browsers keep a page silent until it is touched, so the first touch turns the sound on.
const F=n=>`media/snd/${n}.mp3`;
// film time, sound, volume, left-right
const Q=[[2.6, "petir", 0.5, -0.2], [3.7, "ting", 0.3, 0], [3.72, "tumbuh", 0.22, 0], [5.95, "tumbuh", 0.34, -0.3], [6.35, "ting", 0.14, -0.3], [6.9, "ting", 0.16, 0], [7.6, "ting", 0.26, 0.3], [9.2, "ting", 0.2, 0], [18.9, "pop", 0.35, 0.1], [19.75, "tumbuh", 0.3, 0.1], [33.9, "pop", 0.35, 0.1], [34.1, "ting", 0.3, 0.1], [46.3, "tumbuh", 0.5, 0], [55.7, "kertas", 0.6, -0.3], [56.12, "kertas", 0.6, -0.3], [56.54, "kertas", 0.6, -0.3], [66.6, "petir", 0.35, 0.2], [0.05, "lewat", 0.2, 0], [4.35, "lewat", 0.3, 0], [8.55, "lewat", 0.16, 0], [10.15, "lewat", 0.24, 0], [12.9, "lewat", 0.12, 0], [15.3, "lewat", 0.12, 0], [18.25, "lewat", 0.28, 0], [24.45, "lewat", 0.12, 0], [34.55, "lewat", 0.32, 0], [39.35, "lewat", 0.26, 0], [43.02, "lewat", 0.24, 0], [45.15, "lewat", 0.3, 0], [50.25, "lewat", 0.14, 0], [54.35, "lewat", 0.32, 0], [62.95, "lewat", 0.32, 0], [67.55, "lewat", 0.12, 0], [40.22, "ting", 0.3, 0], [40.24, "tumbuh", 0.25, 0], [40.48, "sedot", 0.42, 0], [41.38, "ting", 0.16, 0], [43.22, "ting", 0.2, 0]];
for(let i=0;i<7;i++)Q.push([21.95+i*.95,'pop',.3,[.35,-.35,.35,-.35,-.35,.35,.35][i]]);
for(let k=0;k<17;k++)Q.push([10.5+k*.11,'ketik',.1+(k*3%5)*.018,0]);for(let k=0;k<7;k++)Q.push([13.45+k*.25,'pop',.12,0]);for(let k=0;k<16;k++)Q.push([15.75+k*.15,'ketik',.1+(k*3%5)*.018,0]);
export const sound=(btn,film)=>{
  let own=[],ctx,buf={},out,rain,low,mus,on=true,next=0,live=false;
  const id=()=>document.documentElement.lang==='id',show=()=>{const s=on&&live;btn.classList.toggle('on',s);btn.setAttribute('aria-pressed',s);btn.setAttribute('aria-label',id()?(s?'Matikan suara':'Nyalakan suara'):(s?'Mute':'Turn sound on'))};
  const hit=(n,v,p,at)=>{if(!buf[n])return;const s=ctx.createBufferSource(),g=ctx.createGain(),q=ctx.createStereoPanner();s.buffer=buf[n];g.gain.value=v;q.pan.value=p;s.connect(g).connect(q).connect(out);s.start(at??0)};
  const wake=async()=>{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();out=ctx.createGain();out.gain.value=0;const c=ctx.createDynamicsCompressor();out.connect(c).connect(ctx.destination);
      low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=6000;rain=ctx.createGain();rain.gain.value=.3;low.connect(rain).connect(out);mus=ctx.createGain();mus.gain.value=.5;mus.connect(out);
      ctx.onstatechange=()=>{live=ctx.state==='running';show()};
      const names=['hujan','musik','petir','lewat','ketik','pop','tumbuh','kertas','ting','sedot','v1','v2','v3'];await Promise.all(names.map(async n=>{try{buf[n]=await ctx.decodeAudioData(await(await fetch(F(n))).arrayBuffer())}catch(e){console.warn('sound',n,e)}}));
      if(buf.hujan){const s=ctx.createBufferSource();s.buffer=buf.hujan;s.loop=true;s.loopStart=.1;s.loopEnd=11.9;s.connect(low);s.start()}}
    try{await ctx.resume()}catch{}live=ctx.state==='running';show()};
  // music: the 48.8-second phrase is started again exactly on time while its tail still rings
  const song=()=>{if(!buf.musik||!live)return;if(next<ctx.currentTime+.2){next=Math.max(next,ctx.currentTime+.05);const s=ctx.createBufferSource();s.buffer=buf.musik;s.connect(mus);s.start(next);next+=48.813559}};
  btn.addEventListener('click',()=>{if(!live){on=true;wake()}else{on=!on;show()}});
  film.addEventListener('pointerup',e=>{if(!live&&on&&!e.target.closest('#snd'))wake()});
  addEventListener('keydown',()=>{if(!live&&on)wake()},{once:true});
  document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():on&&ctx.resume()});
  new MutationObserver(show).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});show();wake();
  // the framed videos play their own sound; the music steps back while one of them is close
  // (played from its own sound file, because phones may refuse sound from a video that started by itself)
  const near=l=>{let duck=0;if(!ctx)return;const now=ctx.currentTime;l.forEach(([v,k],i)=>{const b=buf['v'+(i+1)],ok=live&&on&&!v.paused&&v.readyState>1&&k>.02&&b;let o=own[i];
      if(o&&(!ok||Math.abs(v.currentTime-(now-o.t))>.3)){o.g.gain.setTargetAtTime(0,now,.04);o.s.stop(now+.25);o=own[i]=null}
      if(ok&&!o&&v.currentTime<b.duration-.1){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=0;s.connect(g).connect(out);s.start(0,v.currentTime);o=own[i]={s,g,t:now-v.currentTime}}
      if(o){o.g.gain.setTargetAtTime(k*1.5,now,.06);duck=Math.max(duck,k)}});mus.gain.setTargetAtTime(.5-.42*duck,now,.15)};
  return{near,tick(a,b,speed,y){if(!live)return;song();const t=ctx.currentTime;out.gain.setTargetAtTime(on?Math.min(1,speed*1.05):0,t,.12);
    // the rain is loud outside, soft behind glass, and comes back near the window
    const o=y<-3.7?1:Math.max(.16,.42-(y+3.7)*.06);rain.gain.setTargetAtTime(.3*o,t,.2);low.frequency.setTargetAtTime(y<-3.7?7000:1500,t,.2);
    if(on&&b>a&&b-a<1)for(const q of Q)if(q[0]>a&&q[0]<=b)hit(q[1],q[2],q[3])}}};
