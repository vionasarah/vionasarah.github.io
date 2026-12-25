{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// ---- videos and feed
const V=[['baca','Reading through a storm','Membaca saat badai','Realistic scene, with the sound of the rain.','Adegan realistis, dengan suara hujannya.'],['lulububu','Lulu and Bubu','Lulu dan Bubu','Two characters who stay the same across three worlds.','Dua karakter yang tetap sama di tiga dunia berbeda.'],['kafe','The last table in the café','Meja terakhir di kafe','Night street, wet glass, one warm lamp.','Jalan malam, kaca basah, satu lampu hangat.'],['colokan','The laptop that tingles','Laptop yang nyetrum','3D explainer, told in Indonesian.','Penjelasan 3D, dalam bahasa Indonesia.']];
$('#reels').innerHTML=V.map(v=>`<figure><button aria-label="${v[1]}"><img src="media/${v[0]}.jpg" loading="lazy" alt=""><i data-id="Putar">Play</i></button><figcaption><b data-id="${v[2]}">${v[1]}</b><span data-id="${v[4]}">${v[3]}</span></figcaption></figure>`).join('');
$$('#reels button').forEach((b,i)=>b.addEventListener('click',()=>{
  let v=b.querySelector('video');
  if(!v){v=document.createElement('video');v.src=`media/${V[i][0]}.mp4`;v.playsInline=true;v.poster=`media/${V[i][0]}.jpg`;b.querySelector('img').replaceWith(v);v.onended=v.onpause=()=>b.classList.remove('play');v.onplay=()=>b.classList.add('play')}
  $$('#reels video').forEach(o=>o!==v&&o.pause());
  if(v.paused)v.play().catch(()=>{});else v.pause();
}));
const F=['Cover: I am not a programmer, with a 3D laptop','Yona at her desk by a rainy window','Cover: meet Nara, the robot assistant','A small Nara figure on a book beside a laptop','Cover with a glowing key on a dark keyboard','A blackboard that says good vibes only','Cover with a 3D chain of steps','Reading by a rainy window','Cover: a cake shop standing on a 3D laptop'];
$('#feed').innerHTML=F.map((a,i)=>`<img src="media/f${i+1}.jpg" loading="lazy" alt="${a}">`).join('');
const seen=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&!matchMedia('(prefers-reduced-motion:reduce)').matches?x.target.play().catch(()=>{}):x.target.pause()),{threshold:.3});
$$('[data-auto]').forEach(v=>{v.controls=matchMedia('(prefers-reduced-motion:reduce)').matches;seen.observe(v)});

// ---- score sheet demo
const N=['Rina','Bagas','Mei','Dimas'],D=[[82,78,''],[74,80,''],[91,88,''],[68,75,'']];
const say=[[0,2,85,'Rina, eighty-five','Rina, delapan puluh lima'],[2,2,94,'Mei, ninety-four','Mei, sembilan puluh empat'],[3,2,79,'Dimas, seventy-nine','Dimas, tujuh puluh sembilan'],[1,2,88,'Bagas, eighty-eight','Bagas, delapan puluh delapan']];
let step=0,id=false;
$('#rows').innerHTML=N.map((n,r)=>`<tr><td>${n}</td>${[0,1,2].map(c=>`<td><input id="v${r}${c}" type="number" inputmode="numeric" min="0" max="100" aria-label="${n}, test ${c+1}" value="${D[r][c]}"></td>`).join('')}<td id="a${r}"></td></tr>`).join('');
const sum=()=>{const A=N.map((_,r)=>{const x=[0,1,2].map(c=>$(`#v${r}${c}`).value).filter(v=>v!=='').map(v=>Math.min(100,Math.max(0,+v)));const a=x.length?x.reduce((p,q)=>p+q)/x.length:null;$(`#a${r}`).textContent=a===null?'':a.toFixed(1);return a}).filter(a=>a!==null);
  $('#s1').textContent=A.length?(A.reduce((p,q)=>p+q)/A.length).toFixed(1):'0';$('#s2').textContent=A.length?Math.max(...A).toFixed(1):'0';$('#s3').textContent=A.length?Math.min(...A).toFixed(1):'0'};
$('#rows').addEventListener('input',sum);sum();
$('#mic').addEventListener('click',()=>{
  if(step>=say.length){step=0;say.forEach(s=>$(`#v${s[0]}${s[1]}`).value='');sum()}
  const s=say[step++],t=(id?s[4]:s[3]),h=$('#heard'),m=$('#mic');let k=0;m.disabled=true;h.dataset.busy=1;h.textContent='';
  const go=setInterval(()=>{h.textContent='“'+t.slice(0,++k)+'”';if(k>=t.length){clearInterval(go);const c=$(`#v${s[0]}${s[1]}`);c.value=s[2];c.classList.add('on');sum();setTimeout(()=>{c.classList.remove('on');m.disabled=false},900)}},45);
});

// ---- language
const T=$$('[data-id]').map(e=>[e,e.textContent,e.dataset.id]);
const lang=v=>{id=v;document.documentElement.lang=v?'id':'en';T.forEach(([e,a,b])=>{if(!(e.id==='heard'&&e.dataset.busy))e.textContent=v?b:a});$('#lang').textContent=v?'EN':'ID';$('#lang').setAttribute('aria-label',v?'Switch to English':'Ganti ke bahasa Indonesia');try{localStorage.setItem('vs-lang',v?'id':'en')}catch{}};
$('#lang').addEventListener('click',()=>lang(!id));
let L=null;try{L=localStorage.getItem('vs-lang')}catch{}
if(L?L==='id':/^id/i.test(navigator.language||''))lang(true);
}
