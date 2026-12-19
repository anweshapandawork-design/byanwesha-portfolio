/* Journey, between the reel and About. One scroll position (P) drives everything, so motion follows your finger and settles when you stop.
   P: 0 reel -> 1..NP the projects (pixel blend between them) -> NP+1 experiments (pixel blend out of the last project)
      -> the experiments ring turns one card per scroll (Enter Play or the front card walks into Play) -> END the layer lifts away and About is underneath.
   Hooks from the page: window.__hxLS, window.__hxRawOf(pageY), window.__hxZEND; it sets window.__jOn while in charge. */
import * as THREE from './three.min.js';
await new Promise(r=>{const t=()=>window.gsap&&window.__hxLS&&window.__hxRawOf?r():setTimeout(t,120);t();});
const gsap=window.gsap,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- placeholder content: your three mock pictures ---------- */
const IMG=['./goreach.jpg','./process.jpg','./relo.jpg'];
const PROJ=[{slug:'goreach',name:'GoReach',q:'How might we make investing feel like a clearer path, not a gamble?',role:'Product designer',year:'2025',result:'Headline result goes here'},
  {slug:'design-system',name:'Design system',q:'How might we make a design system teams actually want to use?',role:'Design systems lead',year:'2025',result:'Headline result goes here'},
  {slug:'relo',name:'Relo',q:'How might we bring back the right context at the right moment?',role:'Product designer',year:'2024',result:'Headline result goes here'}];
let EXP=['cow.loading','pencil.spin','furin.chimes','humanise.pill','fireflies.idea','vision.board'];
const NP=PROJ.length;let NE=EXP.length;
const img=i=>{const m=new Image();m.src=IMG[((i%IMG.length)+IMG.length)%IMG.length];m.alt='';m.draggable=false;return m;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- layer ---------- */
const jr=document.createElement('div');jr.id='jr';jr.setAttribute('role','region');jr.setAttribute('aria-label','Selected work and experiments');
jr.innerHTML=`<div class="jedge" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="deck">${PROJ.map((p,i)=>`<div class="dk"><img src="${IMG[i]}" alt=""></div>`).join('')}<div class="fsh" role="button" tabindex="-1" data-cur="View case study"></div></div><canvas class="jgl"></canvas>
 <div class="jl" data-l="proj"><div class="ph"><h2 class="cht">Selected work</h2><span class="pc">01 / ${String(NP).padStart(2,'0')}</span></div>${PROJ.map(p=>`<div class="st"><div class="sl"><h3 class="nm mk"><span>${p.name}</span></h3><p class="hq"><span class="mk"><span>${p.q}</span></span></p></div><dl class="meta"><div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Result</dt><dd>${p.result}</dd></div></dl></div>`).join('')}</div>
 <div class="jl" data-l="exp"><div class="eh"><h2 class="cht">Experiments</h2><a class="pill" href="#play">Enter Play ↗</a></div><div class="ring3"><div class="world"></div></div><p class="rcap"><b></b><span></span></p><div class="rnav"><button type="button" class="rb" data-d="-1" aria-label="Previous experiment">‹</button><button type="button" class="rb" data-d="1" aria-label="Next experiment">›</button></div></div>
 <nav class="rail" aria-label="Where you are"><span data-r="reel">Reel</span><span data-r="proj">Work</span><span data-r="exp">Experiments</span><span data-r="about">About</span></nav>
 <div class="jcur" aria-hidden="true"><span></span></div><p class="sr" aria-live="polite"></p>`;
document.body.appendChild(jr);
const $=s=>jr.querySelector(s),LY={proj:$('[data-l=proj]'),exp:$('[data-l=exp]')};
const on=(k,v=true)=>LY[k].classList.toggle('on',v);
let VW=innerWidth,VH=innerHeight;
const spans=e=>[...e.querySelectorAll('.mk>span')];

/* ---------- rail ---------- */
const RAIL=[...jr.querySelectorAll('.rail span')];let railK='';
function railSet(k){if(k===railK)return;railK=k;RAIL.forEach(s=>s.classList.toggle('on',s.dataset.r===k));}
const SR=$('.sr'),say=t=>{SR.textContent=t;};

/* ---------- WebGL: the pixel blend. A side can be "nothing", so the reel and the experiments page show through ---------- */
const cvs=$('.jgl'),U={uMode:{value:0},uA:{value:null},uB:{value:null},uP:{value:0},uNA:{value:0},uNB:{value:0},uRes:{value:new THREE.Vector2(1,1)},uIA:{value:1.5},uIB:{value:1.5},uT:{value:0},uRect:{value:new THREE.Vector4(0,0,1,1)},uRad:{value:10},uOut:{value:1},uBlk:{value:null},uBS:{value:new THREE.Vector2(1,1)},uPeel:{value:0}};let GL=null;
let renderer=null,TX=[];
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
function blockTex(W,H){const cols=Math.ceil(W/8),rows=Math.ceil(H/8),d=new Uint8Array(cols*rows*4),seed=7;let y=0,id=0;
  while(y<H){const h0=24+Math.floor(rnd(seed+id*1.7)*6)*8;let x=-Math.floor(rnd(seed+id*2.3)*40),rowH=h0;
    while(x<W){const w=24+Math.floor(rnd(seed+id*3.9+y)*12)*8,jag=rnd(seed+id*5.1+2),h=h0,t=(1-(y+h/2)/H)*.78+jag*.22,v=Math.round(clamp(t,0,1)*255);
      for(let cy=y/8|0;cy<Math.min(rows,(y+h)/8|0);cy++)for(let cx=Math.max(0,x/8|0);cx<Math.min(cols,Math.ceil((x+w)/8));cx++){const o=(cy*cols+cx)*4;d[o]=v;d[o+3]=255;}
      x+=w;id++;}
    y+=rowH;}
  const tx=new THREE.DataTexture(d,cols,rows,THREE.RGBAFormat);tx.magFilter=tx.minFilter=THREE.NearestFilter;tx.needsUpdate=true;U.uBlk.value=tx;U.uBS.value.set(cols,rows);}
const size=()=>{if(!renderer)return;blockTex(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,VW<760?1.5:1.75));renderer.setSize(innerWidth,innerHeight,false);U.uRes.value.set(innerWidth,innerHeight);};
function initGL(){if(renderer||GL===false)return;try{renderer=new THREE.WebGLRenderer({canvas:cvs,antialias:false,alpha:true});renderer.setClearColor(0x000000,0);}catch(e){GL=false;return;}
  TX=IMG.map(src=>{const t=new THREE.TextureLoader().load(src,tt=>{tt.userData.a=tt.image.naturalWidth/tt.image.naturalHeight;});t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;});
  const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;varying vec2 vUv;uniform sampler2D uA,uB,uBlk;uniform float uP,uIA,uIB,uT,uNA,uNB,uRad,uOut,uPeel,uMode;uniform vec2 uRes,uBS;uniform vec4 uRect;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
      vec2 cover(vec2 uv,float ia,float z){float pa=uRect.z/uRect.w;vec2 s=vec2(min(1.,pa/ia),min(1.,ia/pa));return (uv-.5)*s*(1.-z)+.5;}
      void main(){vec2 sp=vUv*uRes,lu=(sp-uRect.xy)/uRect.zw;
        /* Play's paper peel: the top-right corner lifts past a diagonal fold and lies back over the card, showing the paper's back */
        float pk=uPeel*.24,flap=0.,fshade=0.;vec2 qq=lu*2.-1.;
        if(pk>.001&&abs(qq.x)<1.02&&abs(qq.y)<1.02){float c=2.-2.*pk,s0=qq.x+qq.y;
          if(s0>c){gl_FragColor=vec4(0.);return;}                       /* the corner has lifted away */
          vec2 mq=qq+(c-s0)*vec2(1.);                                     /* where this point would be if the flap lay flat */
          if(abs(mq.x)<=1.&&abs(mq.y)<=1.){flap=1.;fshade=clamp((c-s0)/(2.*pk+.0001),0.,1.);}
          else if(s0>c-.12*pk-.02){fshade=-(1.-clamp((c-s0)/(.12*pk+.02),0.,1.));}}
        /* the pixel dissolve: soft patches of pixels swap over, with a pixelated edge where they change (no red) */
        float cl=max(18.,uRes.x/64.);vec2 blk=(floor(vUv*uRes/cl)+.5)*cl/uRes;float n=fbm(blk*vec2(uRes.x/uRes.y,1.)*1.6),th=uP*1.3-.15,m=step(n,th);
        float band=smoothstep(.16,.0,abs(th-n))*sin(uP*3.14159),pc=cl*mix(1.,.5,step(.08,abs(th-n)));vec2 pv=mix(vUv,(floor(vUv*uRes/pc)+.5)*pc/uRes,step(.001,band));lu=(pv*uRes-uRect.xy)/uRect.zw;
        vec2 q=abs(sp-(uRect.xy+uRect.zw*.5))-uRect.zw*.5+uRad;float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad,ins=1.-smoothstep(-.6,.6,sd);
        vec3 grey=vec3(.925);float gr=(h(vUv*uRes+fract(uT))-.5)*.035*ins,al=mix(uOut,1.,ins);
        vec4 a=uNA>.5?vec4(0.):vec4(mix(grey,texture2D(uA,cover(lu,uIA,.05*uP)).rgb+gr,ins)*al,al),b=uNB>.5?vec4(0.):vec4(mix(grey,texture2D(uB,cover(lu,uIB,.08*(1.-uP))).rgb+gr,ins)*al,al);
        if(uMode>.5&&uMode<1.5){a=vec4(0.);b=vec4(grey,1.);}else if(uMode>1.5){a=vec4(grey,1.);}   /* reel out in pixels to the page, then the card in, in pixels */
        vec4 c=mix(a,b,m);
        if(flap>.5){vec3 back=vec3(.965,.957,.94)*(.86+.14*fshade);c=vec4(back,1.);}else if(fshade<0.){c.rgb*=1.+fshade*.25;}   /* the paper's back, and the shadow the flap casts */
        gl_FragColor=c;}`})));
  size();
  GL=(a,b,p,t)=>{U.uNA.value=a<0?1:0;U.uNB.value=b<0?1:0;U.uA.value=TX[Math.max(a,0)];U.uB.value=TX[Math.max(b,0)];U.uIA.value=TX[Math.max(a,0)].userData.a||1.5;U.uIB.value=TX[Math.max(b,0)].userData.a||1.5;U.uP.value=p;U.uT.value=t*.001;renderer.render(scene,cam);};}

/* ---------- the frame: a big card on the grey page, text below it ---------- */
const CR={};function cardGeo(){const mob=VW<760,top=(mob?118:clamp(VH*.14,92,130)+46),below=mob?230:200;
  let w=mob?VW-40:Math.min(VW*.8,(VH-top-below)*1.6),h=mob?Math.min(VH-top-below,w*1.25):w/1.6;if(!mob&&h>VH-top-below){h=VH-top-below;w=h*1.6;}
  Object.assign(CR,{x:(VW-w)/2,y:top,w,h});U.uRect.value.set(CR.x,VH-CR.y-CR.h,CR.w,CR.h);U.uRad.value=mob?8:10;
  [$('.ph'),$('.eh')].forEach(h=>Object.assign(h.style,{left:CR.x+'px',top:(CR.y-(mob?54:66))+'px',width:CR.w+'px'}));
  [...DK,FSH].forEach(d=>Object.assign(d.style,{left:CR.x+'px',top:CR.y+'px',width:CR.w+'px',height:CR.h+'px',borderRadius:U.uRad.value+'px'}));cvs.style.transformOrigin=`${CR.x+CR.w/2}px ${CR.y+CR.h/2}px`;
  STS.forEach(st=>Object.assign(st.style,{left:CR.x+'px',top:(CR.y+CR.h+(mob?18:26))+'px',width:CR.w+'px'}));}
/* ---------- project titles: appear when a project settles ---------- */
const STS=[...jr.querySelectorAll('.st')],DK=[...jr.querySelectorAll('.dk')],FSH=jr.querySelector('.fsh');
/* how each card lies in the pile: its own small turn and nudge, so the stack feels handled, not printed */
const LIE=[{r:-.35,x:-2},{r:.55,x:3},{r:-.45,x:-3},{r:.4,x:2},{r:-.5,x:-2}];let TK=-1;
function titleTo(k){if(k===TK)return;const old=STS[TK];if(old){gsap.to(spans(old),{yPercent:-115,duration:reduce?.01:.35,ease:'power3.in',stagger:.02,overwrite:true,onComplete:()=>{if(STS[TK]!==old)old.classList.remove('live');}});}
  TK=k;const s=STS[k];if(s){say(`${PROJ[k].name}, project ${k+1} of ${NP}. Press Enter to open the case study.`);$('.pc').textContent=`${String(k+1).padStart(2,'0')} / ${String(NP).padStart(2,'0')}`;s.classList.add('live');gsap.fromTo(spans(s),{yPercent:115},{yPercent:0,duration:reduce?.01:.8,ease:'expo.out',stagger:.05,delay:old?.12:0,overwrite:true});}}

/* ---------- experiments: a ring your scroll turns, one card at a time. Clicking the front card (or Enter Play) walks you into Play ---------- */
/* the ring holds Play's own experiments (same names, covers and shapes as Play) once Play shares them; until then, stand-ins */
const world=$('.world');let RC=[];
function buildRing(list){world.innerHTML='';RC=list.map((it,i)=>{const o=document.createElement('div');o.className='rc';const c=document.createElement('a');c.className='xc';c.href='#experiments';c.draggable=false;c.setAttribute('role','button');c.setAttribute('aria-label',it.title);c.dataset.i=i;
    if(it.src&&/\.(mp4|webm|mov)(\?|$)/i.test(it.src)){const v=document.createElement('video');Object.assign(v,{src:it.src,muted:true,loop:true,autoplay:true,playsInline:true});v.setAttribute('muted','');v.setAttribute('playsinline','');c.appendChild(v);}   /* a card can be a video: it loops, silent */
    else if(it.src){const m=new Image();m.src=it.src;m.alt='';m.draggable=false;c.appendChild(m);}else c.appendChild(img(i));o.appendChild(c);world.appendChild(o);
    c.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(dragged)return;const f=front();if(i===f)toPlay(i);else{let d=mod(i-f,NE);if(d>NE/2)d-=NE;turnTo(Math.round(RT)+d);}});return {o,c};});
  EXP=list.map(x=>x.title);NE=EXP.length;SHAPE=list.map(x=>({a:.8,k:x.k}));RK=-1;if(XG.ch!==undefined)rowGeo();}
let SHAPE=[];
$('.pill').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toPlay(-1);});
const XG={},XU=.5;let END=NP+3;
cardGeo();
/* each experiment keeps its own shape: same height, its own width (stand-in shapes until the real covers arrive) */
buildRing(EXP.map((t,i)=>({title:t,a:[1,.7,1.6,1,1.7,.72][i%6],k:['Square','Poster','Website','Square','Website','Poster'][i%6]})));
function usePlayCards(){const L=window.__hxPlayCards;if(!L||!L.length||usePlayCards.done)return;usePlayCards.done=1;
  buildRing(L.map(x=>({title:x.title,a:x.w/x.h,k:x.type})));}   /* Play's list and shapes, so a click opens the right piece; the pictures stay the mock ones until real ones are added */
addEventListener('hxplaycards',usePlayCards);
function rowGeo(){const mob=VW<760;XG.ch=mob?Math.min(VH*.28,VW*.5):Math.min(VH*.3,250);const g=XG.ch*.12;
  XG.w=RC.map((_,j)=>XG.ch*SHAPE[j%SHAPE.length].a);const C=XG.w.reduce((s,w)=>s+w+g,0);XG.rad=C/(2*Math.PI);
  let acc=0;XG.th=XG.w.map(w=>{const c=acc+w/2;acc+=w+g;return c/XG.rad*180/Math.PI;});   /* each card's place on the ring, by the room it takes */
  RC.forEach(({c},j)=>Object.assign(c.style,{width:XG.w[j]+'px',height:XG.ch+'px',left:-XG.w[j]/2+'px',top:-XG.ch/2+'px'}));XG.units=0;END=NP+2;}
rowGeo();usePlayCards();
var RK=-1,PUSH=0,RR=0,RT=0;   /* the ring turns on its own: drag, arrows, keys or a click, never the page scroll */
const mod=(a,n)=>((a%n)+n)%n,front=()=>mod(Math.round(RR),NE);
function angleAt(x){const b=Math.floor(x),f=x-b,i0=mod(b,NE),i1=mod(b+1,NE),a0=XG.th[i0],a1=XG.th[i1]+(i1<i0?360:0);return a0+(a1-a0)*f+360*Math.floor(b/NE);}
function turnTo(t){RT=t;}
function turnBy(d){RT=Math.round(RT)+d;}
function ringCur(){RC.forEach(({c},j)=>{const f=j===front();c.dataset.cur=f?'Open in Play':'Bring forward';c.setAttribute('aria-label',f?`${EXP[j]}: open in Play`:`${EXP[j]}: bring forward`);c.classList.toggle('front',f);});}
function ringDraw(){const e=1,rot=-angleAt(RR);
  world.style.transform=`translateZ(${PUSH*XG.rad*1.6}px) rotateX(-6deg) rotateY(${rot}deg)`;
  RC.forEach((r,j)=>{const a=XG.th[j]+(1-e)*(220+j*18),t=XG.rad*(1+(1-e)*1.6)*(1+PUSH*.9),y=(1-e)*(j-NE/2)*XG.ch*.4;
    r.o.style.transform=`rotateY(${a}deg) translateZ(${t}px) translateY(${y}px)`;
    const face=Math.cos((a+rot)*Math.PI/180);r.o.style.opacity=(e*(.12+.88*clamp((face+.15)/1.15,0,1))).toFixed(3);r.c.style.setProperty('--fog',(.75*(1-face)/2).toFixed(3));});   /* the back of the ring steps away so the front card leads */
  const k=front();if(k!==RK){RK=k;ringCur();say(`${EXP[k]}, experiment ${k+1} of ${NE}.`);$('.rcap b').textContent=EXP[k];$('.rcap span').textContent=`${SHAPE[k%SHAPE.length].k} · ${String(k+1).padStart(2,'0')} / ${String(NE).padStart(2,'0')}`;if(P>X0()-.2)tickSound();}}
function tickSound(){try{window.__hxTick&&window.__hxTick();}catch(e){}}
/* into Play: step inside the ring, then the site's own Play wipe takes over */
let going=false;
async function toPlay(i){if(going||!window.__hxPL)return;going=true;active=false;const title=i>=0?EXP[i]:null;
  await gsap.to({v:0},{v:1,duration:reduce?.01:.7,ease:'power2.in',onUpdate(){PUSH=this.targets()[0].v;ringDraw();}});
  const ok=window.__hxPL.show();setTimeout(()=>{PUSH=0;leave();going=false;},ok===false?0:520);
  if(title&&ok!==false){let n=0;const open=()=>{if(document.body.classList.contains('in-play')&&window.__hxPlayOpen&&window.__hxPlayOpen(title))return;if(n++<40)setTimeout(open,100);};setTimeout(open,1300);}}   /* lands on that experiment's card */

/* ---------- the scroll position ---------- */
let P=0,PT=0,dir=1,lastIn=0,touching=false,siteAt='',active=false,since=0;
const site=()=>window.__hxLS,aboutRaw=()=>window.__hxRawOf(5430);
function siteTo(w){if(w===siteAt)return;siteAt=w;site().scrollTo(w==='about'?aboutRaw():window.__hxZEND,{immediate:true,force:true});}
function enter(p,pt,at){initGL();if(!window.__hxPlayCards)try{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Shift'}));}catch(e){}   /* wake Play so the ring can show its real experiments */
  FSH.tabIndex=0;window.__jOn=true;active=true;since=performance.now();P=p;PT=pt;dir=Math.sign(pt-p)||1;lastIn=performance.now();siteAt=at;TK=-1;railK='';jr.classList.add('on');gsap.set(jr,{autoAlpha:1});render(performance.now());}
function leave(){if(!restoring){if(P>=END-.01)replaceURL('#about');else if(P<=.01)replaceURL('');}active=false;FSH.tabIndex=-1;HOV=0;curOff();on('proj',false);on('exp',false);STS.forEach(s=>s.classList.remove('live'));TK=-1;jr.classList.remove('on');gsap.set(jr,{autoAlpha:0,y:0,backgroundColor:'rgba(236,236,236,0)'});window.__jOn=false;window.__hxQuiet&&window.__hxQuiet(400);}
const X0=()=>NP+1,X1=()=>END-1;
function stopFor(v,d){const B=(lo)=>{const f=v-lo;return lo+(d>0?(f>.12?1:0):(f<.88?0:1));};   /* a small push in a direction is enough to arrive at the next resting point */
  if(v<=0)return 0;if(v>=END)return END;
  if(v<X0())return B(Math.floor(v));
  if(v<X1()){const lo=X0()+Math.floor((v-X0())/XU)*XU,f=(v-lo)/XU;return lo+XU*(d>0?(f>.12?1:0):(f<.88?0:1));}   /* the ring: one card per stop */
  return B(X1());}
/* reel -> first project: the reel leaves in pixels to the page, then the card arrives in pixels (the same language as the projects) */
function render(t){
  /* canvas: reel -> projects -> experiments, always the pixel blend */
  if(P<X0()&&GL){cvs.style.visibility='';
    if(P<1){const h=P<.5;U.uMode.value=h?1:2;GL(-1,0,h?P*2:(P-.5)*2,t);U.uMode.value=0;}else if(P<NP)GL(Math.floor(P)-1,Math.min(NP-1,Math.floor(P)),P-Math.floor(P),t);else GL(NP-1,-1,clamp(P-NP,0,1),t);}
  else cvs.style.visibility='hidden';
  /* the page behind: transparent over the reel, the experiments page from the last project on */
  jr.style.backgroundColor=P>=1?'rgb(236,236,236)':'rgba(236,236,236,0)';U.uOut.value=P<1?1:0;
  /* the pile: projects still to come lie under the top card, each turned its own small way; they straighten as they come up */
  const deckIn=clamp(P,0,1)*clamp(NP+1-P,0,1),sm=x=>x*x*(3-2*x);
  DK.forEach((d,j)=>{const sl=j-(P-1),L=LIE[j%LIE.length];if(sl<=.03||sl>2.98||deckIn<=0){d.style.visibility='hidden';return;}d.style.visibility='';const k=Math.min(sl,2.2);
    d.style.transform=`translate(${(L.x*k).toFixed(1)}px,${(-k*15).toFixed(1)}px) rotate(${(L.r*k).toFixed(2)}deg) scale(${(1-k*.045).toFixed(4)})`;d.style.setProperty('--veil',(.34+k*.16).toFixed(3));
    d.style.opacity=(deckIn*clamp(2.98-sl,0,1)).toFixed(3);d.style.zIndex=String(10-j);});
  /* the top card lies with its own small turn too, tilts a touch while it changes, and settles */
  let rz=0;if(P<1)rz=LIE[0].r*.5*sm(clamp(P,0,1));else{const k0=clamp(Math.floor(P-1),0,NP-1),f=P-1-k0,k1=Math.min(k0+1,NP-1);rz=(LIE[k0].r+(LIE[k1].r-LIE[k0].r)*sm(clamp(f,0,1)))*.6;}
  const tf=reduce?0:P>=1&&P<=NP+1?Math.sin(Math.PI*(P-Math.floor(P))):0;
  const lift0=HOV*(VW<760?0:7),tr=`translateY(${(-lift0).toFixed(2)}px) perspective(1600px) rotateX(${(tf*2.4*dir).toFixed(2)}deg) rotateZ(${(rz-tf*.6*dir).toFixed(2)}deg) scale(${(1-tf*.015).toFixed(4)})`;
  cvs.style.transform=P>=1?tr:'';FSH.style.transform=tr;FSH.style.setProperty('--hov',HOV.toFixed(3));FSH.style.opacity=P>=1&&P<NP+.5?'1':'0';
  on('exp',P>NP);on('proj',P>.3&&P<NP+.6);$('.ph').style.opacity=clamp(Math.min((P-.3)/.6,(NP+.6-P)/.6),0,1);
  if(P>NP){const f=clamp(P-NP,0,1),e=1-Math.pow(1-f,3);$('.eh').style.opacity=e;$('.rcap').style.opacity=clamp((P-X0()+.3)/.3,0,1);ringDraw();}
  /* the last stretch: the layer lifts like the page carrying on, About is underneath */
  const lift=clamp(P-X1(),0,1);jr.style.transform=lift?`translateY(${-lift*VH}px)`:'';
  if(P>=1)siteTo(P>X1()+.02?'about':'zend');
  /* titles and rail */
  const k=Math.round(P-1);titleTo(P>.7&&P<NP+.3&&Math.abs(P-1-k)<.3?k:-1);
  if(P<.5)railSet('reel',0);else if(P<NP+.5)railSet('proj',clamp(k,0,NP-1));else if(P<END-.5)railSet('exp',front());else railSet('about',0);}
let lastT=performance.now();
gsap.ticker.add(()=>{const t=performance.now(),dt=Math.min(.1,(t-lastT)/1000);lastT=t;if(!active)return;
  if(!touching&&t-lastIn>150)PT=stopFor(PT,dir);
  P=reduce?PT:P+(PT-P)*(1-Math.exp(-dt*3.6));if(Math.abs(PT-P)<.0005)P=PT;
  if(!rdrag)RR+=(RT-RR)*(reduce?1:1-Math.exp(-dt*7));if(Math.abs(RT-RR)<.001)RR=RT;
  HOV+=((hovOn&&atProject()>=0?1:0)-HOV)*(1-Math.exp(-dt*(hovOn?7:10)));U.uPeel.value=0;   /* the paper peel belongs to Experiments (and Play); Work cards just lift */
  render(t);syncURL();
  if(!touching&&t-lastIn>150&&P===PT&&t-since>250){if(P<=0)leave();else if(P>=END)leave();}});

/* ---------- the top card is a thing you can pick up: it lifts on hover, a label follows the cursor, a click opens the case study ---------- */
let HOV=0,hovOn=false;const CUR=$('.jcur'),CURL=CUR.querySelector('span');
const atProject=()=>{const k=Math.round(P-1);return Math.abs(P-1-k)<.06&&k>=0&&k<NP?k:-1;};
function curOn(t){CURL.textContent=t;CUR.classList.add('on');}function curOff(){CUR.classList.remove('on');}
jr.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;CUR.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;const el=e.target.closest&&e.target.closest('[data-cur]');
  if(el&&(el!==FSH||atProject()>=0))curOn(el.dataset.cur);else curOff();hovOn=el===FSH;});
jr.addEventListener('pointerleave',()=>{curOff();hovOn=false;});
FSH.addEventListener('click',()=>{const k=atProject();if(k>=0)openCase(k);});
FSH.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();const k=atProject();if(k>=0)openCase(k);}});

/* ---------- the case study: opens with the site's block wave, closes the same way (Esc, Back, or the browser's back button) ---------- */
const CASE=document.createElement('section');CASE.id='jcase';CASE.setAttribute('role','dialog');CASE.setAttribute('aria-modal','true');CASE.tabIndex=-1;document.body.appendChild(CASE);
let caseK=-1;
function wave(col){return new Promise(res=>{if(reduce){res(()=>Promise.resolve());return;}const cv=document.createElement('canvas'),W=innerWidth,H=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.ceil(W*dpr);cv.height=Math.ceil(H*dpr);cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483000;pointer-events:none';document.body.appendChild(cv);
  const g=cv.getContext('2d');g.scale(dpr,dpr);const q4=x=>x<.5?8*x**4:1-Math.pow(-2*x+2,4)/2,seed=Math.random()*100,B=[];
  {const PX=Math.max(18,W/64);let id=0;for(let y=0;y<H;y+=PX)for(let x=0;x<W;x+=PX){const jag=rnd(seed+id*5.1+2);   /* square pixels, the dissolve's size */
    B.push({x,y,w:PX+.5,h:PX+.5,t:(1-(y+PX/2)/H)*.78+jag*.22,u:((y+PX/2)/H)*.78+rnd(seed+id*8.3)*.22});id++;}}
  const IN=480,OUT=440;let t0=performance.now();
  const paint=(k,out)=>{g.clearRect(0,0,W,H);for(const b of B){const v=out?b.u:b.t,on=out?v>=k:v<=k;if(!on)continue;g.fillStyle=col;g.fillRect(b.x,b.y,b.w,b.h);}};
  const inStep=now=>{const k=q4(Math.min(1,(now-t0)/IN));paint(k,false);if(k<1)requestAnimationFrame(inStep);else res(()=>new Promise(done=>{t0=performance.now();
    const outStep=n2=>{const k2=q4(Math.min(1,Math.max(0,(n2-t0-40)/OUT)));paint(k2,true);if(k2<1)requestAnimationFrame(outStep);else{cv.remove();done();}};requestAnimationFrame(outStep);}));};
  requestAnimationFrame(inStep);});}
function caseHTML(k){const p=PROJ[k];return `<div class="cin"><button class="cback" type="button">← Back to work</button>
  <header class="chd"><p class="clab">Case study · ${String(k+1).padStart(2,'0')} / ${String(NP).padStart(2,'0')}</p><h1 class="ctt">${p.name}</h1><p class="cq">${p.q}</p>
  <dl class="meta"><div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Result</dt><dd>${p.result}</dd></div></dl></header>
  <figure class="ccov"><img src="${IMG[k]}" alt="${p.name} cover"></figure>
  <div class="cbody"><section><h2>The problem</h2><p>Write the problem here: who it was for and what was in the way.</p></section><section><h2>What I did</h2><p>Write the approach here: the key decisions and why.</p></section><section><h2>Outcome</h2><p>Write the result here: the number, the quote, what changed.</p></section></div>
  <button class="cnext" type="button">Next: ${PROJ[(k+1)%NP].name} →</button></div>`;}
let caseBusy=false;
async function openCase(k,fromPop){if(caseBusy||caseK===k)return;caseBusy=true;curOff();const reveal=await wave('#141414');
  caseK=k;CASE.innerHTML=caseHTML(k);CASE.setAttribute('aria-label',PROJ[k].name+' case study');CASE.classList.add('on');CASE.scrollTop=0;document.documentElement.classList.add('j-case');
  CASE.querySelector('.cback').onclick=()=>closeCase();CASE.querySelector('.cnext').onclick=()=>{const n=(k+1)%NP;caseBusy=false;caseK=-1;openCase(n);dir=1;PT=n+1;P=PT;};
  if(!fromPop)pushURL(`#work/${PROJ[k].slug}/case`);await reveal();CASE.focus({preventScroll:true});caseBusy=false;}
async function closeCase(fromPop){if(caseBusy||caseK<0)return;caseBusy=true;const k=caseK,reveal=await wave('#141414');CASE.classList.remove('on');CASE.innerHTML='';caseK=-1;document.documentElement.classList.remove('j-case');
  if(!fromPop)replaceURL(`#work/${PROJ[k].slug}`);await reveal();FSH.focus({preventScroll:true});caseBusy=false;}
CASE.addEventListener('wheel',e=>e.stopPropagation(),{capture:false,passive:true});
addEventListener('keydown',e=>{if(e.key==='Escape'&&caseK>=0){e.preventDefault();e.stopImmediatePropagation();closeCase();}},true);
CASE.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...CASE.querySelectorAll('button,a[href]')];if(!f.length)return;const first=f[0],last=f[f.length-1];   /* keep keyboard focus inside the case study */
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===CASE)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});

/* ---------- the address bar follows you: every project, the experiments and About have a link; Back and refresh work ---------- */
let lastHash=location.hash,restoring=false;
function hashFor(){if(caseK>=0)return `#work/${PROJ[caseK].slug}/case`;const k=atProject();if(k>=0)return `#work/${PROJ[k].slug}`;if(P>=X0()-.01&&P<=X1()+.01)return '#experiments';if(P>=END-.01)return '#about';return null;}
function pushURL(h){if(h===location.hash)return;try{history.pushState({j:1},'',h);}catch(e){}lastHash=h;}
function replaceURL(h){if(h===location.hash)return;try{history.replaceState({j:1},'',h||location.pathname+location.search);}catch(e){}lastHash=h;}
function syncURL(){if(restoring||!active||P!==PT||touching)return;const h=hashFor();if(!h||h===lastHash)return;
  const chap=x=>x?x.split('/').slice(0,2).join('/'):'';(h==='#experiments'&&lastHash==='#experiments')?0:(chap(h)!==chap(lastHash)&&!(h.startsWith('#work')&&lastHash.startsWith('#work'))?pushURL(h):replaceURL(h));}
function parse(h){const m=/^#work\/([\w-]+)(\/case)?$/.exec(h||'');if(m){const k=PROJ.findIndex(p=>p.slug===m[1]);if(k>=0)return {k,c:!!m[2]};}
  if(h==='#experiments')return {x:1};if(h==='#about')return {a:1};if(!h||h==='#'||h==='#top')return {home:1};return null;}
function goState(st,fromPop){if(!st)return;
  if(caseK>=0&&!(st.k!=null&&st.c&&st.k===caseK))closeCase(true);
  if(st.k!=null||st.x){const to=st.k!=null?st.k+1:X0();
    if(window.__jOn&&active){dir=Math.sign(to-PT)||1;PT=to;lastIn=performance.now()-151;}else{const ls=site();if(!ls)return;ls.scrollTo(window.__hxZEND,{immediate:true,force:true});enter(to,to,'zend');}
    if(st.c&&caseK!==st.k)setTimeout(()=>openCase(st.k,true),fromPop?0:200);return;}
  if(st.a){if(window.__jOn&&active)fadeOut('about');else window.__hxJump&&window.__hxJump(5430);return;}
  if(st.home){if(window.__jOn&&active)fadeOut('zend').then(()=>window.__hxReelGo&&window.__hxReelGo(0));else if(window.__hxReelGo)window.__hxReelGo(0);}}
addEventListener('popstate',()=>{lastHash=location.hash;restoring=true;goState(parse(location.hash),true);setTimeout(()=>restoring=false,1200);});
/* opened from a link (or refreshed): go straight there once the page is ready */
{const st=parse(location.hash);if(st&&(st.k!=null||st.x)){restoring=true;const go=()=>{goState(st);setTimeout(()=>restoring=false,1500);};
  const ready=()=>window.__hxLdDone||document.querySelector('[data-ld]')?.style.display==='none';let n=0;const w=()=>{if(ready()||n++>80)go();else setTimeout(w,100);};setTimeout(w,300);}}

/* ---------- the ring: drag it round, swipe it on a phone, use the arrows ---------- */
let rdrag=null,dragged=false;const RING=$('.ring3');RING.dataset.cur='Drag to turn';
jr.querySelectorAll('.rb').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();turnBy(+b.dataset.d);}));
const pxPer=()=>Math.max(120,XG.ch*1.1);
RING.addEventListener('dragstart',e=>e.preventDefault());   /* links and pictures must not be dragged out: the drag turns the ring */
RING.addEventListener('pointerdown',e=>{if(Math.abs(P-X0())>.05||e.button>0)return;rdrag={x:e.clientX,r:RR,id:e.pointerId,t:performance.now(),v:0,lx:e.clientX};dragged=false;});
addEventListener('pointermove',e=>{if(!rdrag||e.pointerId!==rdrag.id)return;const dx=e.clientX-rdrag.x;if(Math.abs(dx)>5)dragged=true;if(!dragged)return;
  const now=performance.now();rdrag.v=(e.clientX-rdrag.lx)/Math.max(1,now-rdrag.t);rdrag.t=now;rdrag.lx=e.clientX;RR=RT=rdrag.r-dx/pxPer();},true);
addEventListener('pointerup',e=>{if(!rdrag||e.pointerId!==rdrag.id)return;const fl=-rdrag.v*180/pxPer();RT=Math.round(RR+clamp(fl,-2,2));rdrag=null;setTimeout(()=>dragged=false,0);},true);
addEventListener('pointercancel',()=>{if(rdrag){RT=Math.round(RR);rdrag=null;}},true);
let sideAcc=0,sideT=0,wLast=0,wMag=0;

/* ---------- input: wheel, touch and keys all just move P ---------- */
let gLo=0,gHi=1e9;   /* one swipe moves at most one resting point; momentum can't carry you past it */
function stops(){return [0,...Array.from({length:NP},(_,i)=>i+1),X0(),END];}
function gestureStart(){const S=stops(),here=S.reduce((a,b)=>Math.abs(b-PT)<Math.abs(a-PT)?b:a,S[0]),i=S.indexOf(here);gLo=S[Math.max(0,i-1)];gHi=S[Math.min(S.length-1,i+1)];}
function push(d){if(!d)return;dir=Math.sign(d);PT=clamp(PT+d,Math.max(0,gLo),Math.min(END,gHi));lastIn=performance.now();}
addEventListener('wheel',e=>{if(!window.__jOn||!active||caseK>=0)return;e.preventDefault();e.stopImmediatePropagation();{const n=performance.now(),m=Math.abs(e.deltaY)+Math.abs(e.deltaX);if(n-wLast>170&&(m>wMag*1.05||n-wLast>600))gestureStart();wLast=n;wMag=m;}if(Math.abs(P-X0())<.05&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){const n=performance.now();if(n-sideT>220)sideAcc=0;sideT=n;sideAcc+=e.deltaX;if(Math.abs(sideAcc)>60){turnBy(Math.sign(sideAcc));sideAcc=-Math.sign(sideAcc)*1e4;}return;}const dy=e.deltaY*(e.deltaMode===1?16:1);push(dy/(VH*.9));},{passive:false,capture:true});
let ty=null;
addEventListener('touchstart',e=>{if(!window.__jOn||!active||caseK>=0)return;gestureStart();ty=e.touches[0].clientY;touching=true;},{passive:true,capture:true});
let tx0=null,tyx=null,tAxis='';
addEventListener('touchmove',e=>{if(!window.__jOn||!active||ty==null)return;const y=e.touches[0].clientY,x=e.touches[0].clientX;if(tx0==null){tx0=x;tyx=y;tAxis='';}
  if(!tAxis&&Math.hypot(x-tx0,y-tyx)>8)tAxis=Math.abs(x-tx0)>Math.abs(y-tyx)&&Math.abs(P-X0())<.05?'x':'y';e.preventDefault();e.stopImmediatePropagation();if(tAxis==='x')return;push((ty-y)/(VH*.8));ty=y;},{passive:false,capture:true});
addEventListener('touchend',e=>{if(ty==null)return;if(tAxis==='x'&&tx0!=null){const dx=e.changedTouches[0].clientX-tx0;if(Math.abs(dx)>30)turnBy(dx<0?1:-1);}ty=null;tx0=null;tAxis='';touching=false;lastIn=performance.now()-151;},{passive:true,capture:true});
const KEYS=()=>[0,...Array.from({length:NP},(_,i)=>i+1),X0(),END];
addEventListener('keydown',e=>{const v={ArrowDown:1,PageDown:1,' ':1,ArrowUp:-1,PageUp:-1}[e.key];
  if(caseK>=0)return;
  if(window.__jOn&&active&&Math.abs(P-X0())<.05&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();e.stopImmediatePropagation();turnBy(e.key==='ArrowRight'?1:-1);return;}
  if(window.__jOn&&active){if(v){e.preventDefault();e.stopImmediatePropagation();const ks=KEYS();const nx=v>0?ks.find(x=>x>PT+.01):[...ks].reverse().find(x=>x<PT-.01);if(nx!=null){dir=v;PT=nx;lastIn=performance.now()-151;}}return;}
  const ls=site();if(ls&&v>0&&Math.abs(ls.scroll-window.__hxZEND)<=2){e.preventDefault();e.stopImmediatePropagation();window.__jStart();}},{capture:true});

/* ---------- entry points the page calls ---------- */
let anyLast=0,streamStart=0,reelAt=0;
let anyMag=0;addEventListener('wheel',e=>{const n=performance.now(),m=Math.abs(e.deltaY);if(n-anyLast>170&&(m>anyMag*1.05||n-anyLast>600))streamStart=n;anyLast=n;anyMag=m;},{capture:true,passive:true});
{const ls=window.__hxLS;let was=false;if(ls&&ls.on)ls.on('scroll',()=>{const at=Math.abs(ls.scroll-window.__hxZEND)<=2;if(at&&!was)reelAt=performance.now();was=at;});}
window.__jStart=(to)=>{if(window.__jOn)return;if(!to&&reelAt&&streamStart<reelAt&&performance.now()-anyLast<600)return;   /* the tail of the swipe that brought you to the reel stops there */
  enter(0,to||.2,'zend');gestureStart();gLo=0;gHi=1;};
window.__jUp=()=>{if(window.__jOn)return;enter(END,END-.2,'about');gLo=X0();gHi=END;};
window.__jSkip=async(t,after)=>{if(window.__jOn)return;window.__jJump=true;window.__jOn=true;jr.classList.add('on');gsap.set(jr,{autoAlpha:0,y:0,backgroundColor:'rgb(236,236,236)'});
  await gsap.to(jr,{autoAlpha:1,duration:.35});site().scrollTo(t,{immediate:true,force:true});await new Promise(r=>setTimeout(r,60));await gsap.to(jr,{autoAlpha:0,duration:.45});
  leave();window.__jJump=false;after&&after();};
/* Work in the header, the cue, Skip to projects: arrive on the first project, from wherever you are */
function startAtWork(){const ls=site();if(!ls)return;const Z=window.__hxZEND;
  if(window.__jOn&&active){dir=PT>1?-1:1;PT=1;lastIn=performance.now()-151;return;}
  if(Math.abs(ls.scroll-Z)<=2){window.__jStart(1);return;}
  if(ls.scroll<Z&&window.__hxReelGo)window.__hxReelGo(Z);else ls.scrollTo(Z,{duration:1.1,force:true});   /* from the home: the site's own dive into the reel */
  const t0=performance.now(),wait=()=>{if(Math.abs(ls.scroll-Z)<=2){setTimeout(()=>window.__jStart(1),120);return;}if(performance.now()-t0<4000)requestAnimationFrame(wait);};requestAnimationFrame(wait);}
window.__hxToProjects=startAtWork;
/* the header while the journey is up: Work moves you here; Home and About fade the layer out and let the page go there; Play leaves once its wipe covers */
async function fadeOut(at){active=false;siteTo(at);await gsap.to(jr,{autoAlpha:0,duration:reduce?.01:.35,ease:'power2.out'});leave();}
document.addEventListener('click',e=>{if(!window.__jOn||!active||!e.target.closest)return;const a=e.target.closest('a');if(!a||jr.contains(a))return;
  const to=a.getAttribute('data-goto'),home=to==='top'||a.getAttribute('aria-label')==='byanwesha, home';
  if(to==='work'){e.preventDefault();e.stopImmediatePropagation();startAtWork();return;}
  if(home){e.preventDefault();e.stopImmediatePropagation();fadeOut('zend').then(()=>window.__hxReelGo&&window.__hxReelGo(0));return;}
  if(to==='about'){e.preventDefault();e.stopImmediatePropagation();fadeOut('about');return;}
  if(a.matches('[data-playlink],[data-enterplay],a[href="#play"]')){setTimeout(()=>{if(window.__jOn)leave();},520);}},true);
addEventListener('resize',()=>{VW=innerWidth;VH=innerHeight;size();cardGeo();rowGeo();if(active)render(performance.now());});
