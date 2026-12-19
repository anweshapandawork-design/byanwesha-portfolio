import { THREE, GLTFLoader, RoomEnvironment, CANNON } from './18792beee7c076b41eced71d9e2fd56c.js';
// while Play sits hidden inside the home page, its page-wide listeners stay quiet
const hxOn = (t, f, o) => addEventListener(t, (e) => { if (!window.__hxPaused) f(e); }, o);
const gsap = window.gsap;

{
/* ───────── 1. SETTINGS: swap the model here ─────────
   model: any humanoid .glb or .gltf (here saved as .json) with a Mixamo-style skeleton (Tripo and Mixamo rigs work).
   bones: the names the pose code looks for. Only the end of each name has to match,
   so "mixamorig:LeftArm" and "LeftArm" both work. Rename here if your rig differs. */
const CONFIG = {
  imageLook: true,              // matches your generated reference picture: the painted texture reads as painted (matte, soft light, gentle facets)
  paintLook: false,             // true = flat cel bands; false = the real look below
  realLook: true,               // 6G-style: fabric creases from the normal map, soft sheen, glossy where the shine map says, lit by the studio light
  aboutLook: 3,                 // About: 3 = black and white (your choice), 2 = glass like 6G, 1 = ink sketch
  riso: false,                 // print look off: no red outline, no halftone or grain on her
  facets: false,                 // low-poly look: me.json carries patch normals (see facets.py), so each patch catches the light flat as she spins
                  // risograph print on her: grain, halftone shadows, off-register red outline              // Kim-style painted shading for the recoloured Michelle; false = the original soft-gloss look
  model: './assets/her.glb',             // you, made in Tripo, repainted from your generated front, back and side pictures (Mixamo-style rig). Michelle is still in the original Play page
  modelHeight: 2.4,              // was 2.6: about 8% smaller so the posters share the focus (Michelle was 2.2)
  show: { cards:true, zeroGravity:true, cardPreview:true, idleClips:false },   // idleClips: the borrowed idle/nod motion, off   // switch the saved extras back on here
  poleR: 0.036, pencilTop: 1.6, station: 1.75,                     // pencil is drawn flat; its length follows the cards
  drift: 0,   spinIdle: .9, spinPerUnit: 2.9,   // spinPerUnit: how far she turns per unit she slides (scrubs both ways)
  idleSpin: .9, maxSpin: 9,
  ringR: 1.45,
  cyl: { radius: innerWidth < 640 ? 8.2 : 7.2, perRow: 6, rowGap: 2.35 },   // the camera sits inside this ring, like 6G
  cards: 10,
  trail: { radius: .055, decay: .945, strength: .032 },
    orbit: .55,                                                       // how far the scene turns per unit you slide (6G-style)
  bones: { spine:'Spine', spine1:'Spine1', spine2:'Spine2', neck:'Neck', head:'Head', headTop:'HeadTop_End',
    lSh:'LeftShoulder', rSh:'RightShoulder', lArm:'LeftArm', lFore:'LeftForeArm', lHand:'LeftHand', lFinger:'LeftHandMiddle1',
    rArm:'RightArm', rFore:'RightForeArm', rHand:'RightHand', rFinger:'RightHandMiddle1',
    lUp:'LeftUpLeg', lLeg:'LeftLeg', lFoot:'LeftFoot', lToe:'LeftToeBase', lToeEnd:'LeftToe_End',
    rUp:'RightUpLeg', rLeg:'RightLeg', rFoot:'RightFoot', rToe:'RightToeBase', rToeEnd:'RightToe_End' }
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) { CONFIG.idleSpin = .35; CONFIG.trail.strength = 0; }
const $ = s => document.querySelector(s);
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);

/* Rainbow edge only where backdrop-filter:url() works (Chromium) */
if (navigator.userAgentData?.brands?.some(b => /Chrom/.test(b.brand))) document.documentElement.classList.add('can-edge-rgb');

/* ───────── 2. RENDERER, SCENE, CAMERA ───────── */
const canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance' }); }
catch (e) { $('#pct').textContent = 'This browser could not start WebGL.'; throw e; }
const DPR = Math.min(devicePixelRatio, 1.5);   // 1.5 is sharp enough on a retina laptop and runs much cooler than 2
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = false;   // soft shadows, drawn only when the floor is in view

const BG = new THREE.Color('#F3F3F3');
const scene = new THREE.Scene();
scene.background = BG.clone();
scene.fog = new THREE.Fog(BG, 9, 22);
const camera = new THREE.PerspectiveCamera(38, 1, .1, 60);
const lookAt = V(0,0,0);
CONFIG.pencilBottom = CONFIG.pencilTop - 2.6 - CONFIG.cards*CONFIG.station - 1.2 - 10;   // longer: room for the full routine
CONFIG.slideTop = CONFIG.pencilTop - 1.05; CONFIG.slideBottom = CONFIG.pencilBottom + 1.9;

{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .7; }   // soft studio light
scene.add(new THREE.HemisphereLight('#ffffff', '#e8e4e0', .9));
// studio lighting like 6G's photo-real figure: lights ride with the camera, so she is always lit from the front, whichever way she faces
const key = new THREE.DirectionalLight('#fff8f0', 1.55); scene.add(key, key.target);
key.castShadow = false; key.shadow.mapSize.set(1024, 1024); { const c = key.shadow.camera; c.left = -3; c.right = 3; c.top = 3; c.bottom = -3; c.near = .5; c.far = 30; } key.shadow.radius = 10; key.shadow.blurSamples = 16; key.shadow.bias = -.0004;     // soft box above-left of the lens
const fill = new THREE.DirectionalLight('#eef2ff', .9); scene.add(fill, fill.target);  // low fill from the right, keeps the blacks readable
const rim = new THREE.DirectionalLight('#ffffff', .9); scene.add(rim, rim.target);     // back light: a bright edge that lifts her off the white
const _lr = V(), _lu = V(), _lf = V();
function placeLights(target){
  camera.updateMatrixWorld(); _lr.setFromMatrixColumn(camera.matrixWorld, 0); _lu.setFromMatrixColumn(camera.matrixWorld, 1); _lf.setFromMatrixColumn(camera.matrixWorld, 2).negate();
  const put = (L, r, u, f) => { L.position.copy(target).addScaledVector(_lr, r).addScaledVector(_lu, u).addScaledVector(_lf, f); L.target.position.copy(target); };
  put(key, -3.5, 4.5, -6); put(fill, 4, -.5, -4); put(rim, 1.5, 3, 6);
}

/* ───────── 3. THE PENCIL: round, so hands can really wrap it, but coloured in flat drawn stripes
   that follow the viewer, with an ink outline, so it always reads like an illustration ───────── */
const pencil = new THREE.Group(); scene.add(pencil);
const PEN_DPR = { value: DPR };
/* A pencil drawn in ink: paper-white fill, wobbly outline, rings where the parts meet, and hand hatching for the shading.
   tone: 0 = plain wood/paint, 1 = graphite (denser), ring: extra grooves for the metal band */
function flatMat(tone = 0, ring = 0){
  return new THREE.ShaderMaterial({
    uniforms:{ uDpr: PEN_DPR, uTone:{ value: tone }, uRing:{ value: ring } },
    vertexShader:'varying vec3 vN; varying vec2 vUv; varying float vY; void main(){ vN = normalize(normalMatrix*normal); vUv = uv; vY = (modelMatrix*vec4(position,1.)).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float uDpr, uTone, uRing; varying vec3 vN; varying vec2 vUv; varying float vY;
      float rh(float p){ return fract(sin(p*127.1)*43758.5453); }
      float stroke(vec2 q, float gap, float w, float seed){                    // one set of diagonal hand-drawn lines, broken here and there
        float d = (q.x + q.y*1.15) / gap, id = floor(d);
        float jit = (rh(id + seed) - .5) * .35, gapOn = step(.18, rh(id*3.1 + floor(q.y/23.) + seed));
        return (1. - smoothstep(w*.5, w*.5 + .08, abs(fract(d) - .5 + jit*.3))) * gapOn; }
      void main(){
        vec3 paper = vec3(.985, .982, .975), ink = vec3(.16, .16, .18);
        float x = normalize(vN.xz).x; vec2 q = gl_FragCoord.xy / uDpr;
        float wob = sin(vY*37.) * .018 + sin(vY*91. + 1.3) * .01;
        float shade = smoothstep(.15 + wob, .55 + wob, x);                       // 0 lit side, 1 shadow side
        float h = 0.;
        h = max(h, stroke(q, 6.5 - uTone*2., .16, 1.) * step(.08, shade) * (.55 + .45*shade));
        h = max(h, stroke(q.yx * vec2(1., -1.), 5.5 - uTone*2., .14, 9.) * step(.6, shade));   // cross-hatch in the deepest shade
        h = max(h, uTone * .35);
        vec3 c = mix(paper, ink, clamp(h, 0., 1.) * .75);
        float edge = smoothstep(.86 + wob*2., .93 + wob*2., abs(x));            // wobbly silhouette line
        float fw = fwidth(vUv.y) * 1.6;
        float rings = 1. - smoothstep(fw*.6, fw*1.4, min(vUv.y, 1. - vUv.y));
        if (uRing > 0.) { float g = abs(fract(vUv.y*3.) - .5); rings = max(rings, (1. - smoothstep(.0, fw*3.*1.4, .5 - g)) * .8); }
        c = mix(c, ink, max(edge, rings));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
    extensions:{ derivatives:true }
  });
}
/* ── THE BÉZIER PENCIL ──
   The pencil is a path drawn with the pen tool: anchors with mirrored handles, joined by cubic Béziers.
   The last 4 units are a straight vertical line to the floor, so the landing and wave work exactly as before.
   She is posed on a straight local pencil (the original code, untouched), then the whole rig is carried
   along the curve and turned to its tangent each frame ("rider" frame). */
const PATH = { anchors:[], curve:null, len:1, straight:3, dirty:true };
function defaultAnchors(){
  const top = CONFIG.pencilTop, join = CONFIG.pencilBottom + PATH.straight, n = 11, A = [];
  for (let i = 0; i < n; i++) {
    const t = i/(n - 1), taper = Math.sin(Math.PI*.5*(1 - t)) ** 1.2;          // calm near the floor, so it joins the straight end
    A.push({ p:V(.6*Math.sin(i*1.15 + .5)*taper, top + (join - top)*t, .48*Math.cos(i*.95 + .2)*taper), h:V() });
  }
  for (let i = 0; i < n; i++) {                                                  // smooth handles (Catmull-Rom): pointing downhill
    const a = A[Math.max(0, i - 1)].p, b = A[Math.min(n - 1, i + 1)].p;
    A[i].h.subVectors(b, a).multiplyScalar(i === 0 || i === n - 1 ? .33 : .17);
  }
  A[n - 1].h.set(0, -A[n - 1].h.length(), 0);                                   // last anchor: handle locked vertical
  return A;
}
function rebuildCurve(){
  const A = PATH.anchors, cp = new THREE.CurvePath();
  for (let i = 0; i < A.length - 1; i++)                                         // h = out handle (downhill); in handle is its mirror
    cp.add(new THREE.CubicBezierCurve3(A[i].p.clone(), A[i].p.clone().add(A[i].h), A[i+1].p.clone().sub(A[i+1].h), A[i+1].p.clone()));
  const j = A[A.length - 1].p;
  cp.add(new THREE.LineCurve3(j.clone(), V(0, CONFIG.pencilBottom, 0)));
  PATH.curve = cp; PATH.len = cp.getLength();
}
/* where a local height y on the straight pencil sits on the curve: measured from the floor, so the bottom is exact */
const _rT = V(), _rUp = V();
function riderFrame(y, outPos, outQuat){
  const u = THREE.MathUtils.clamp(1 - (y - CONFIG.pencilBottom)/PATH.len, 0, 1);
  PATH.curve.getPointAt(u, outPos);
  PATH.curve.getTangentAt(Math.min(u, .9999), _rT);
  _rUp.copy(_rT).negate().normalize();
  outQuat.setFromUnitVectors(Y_UP, _rUp);
  return u;
}
const Y_UP = V(0, 1, 0);
/* The pole is drawn as a vector stroke, the way a selected path looks in a design tool:
   flat ink with one cel highlight so it still reads as something round to hold, and round caps at both ends. */
function strokeMat(){
  return new THREE.ShaderMaterial({
    vertexShader:'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 vN;
      void main(){
        vec3 ink = vec3(.048, .305, .991), lift = vec3(.30, .56, 1.);   // cobalt from the portfolio colour system (--color-cobalt #3E96FE), in linear light
        float x = normalize(vN.xz + 1e-5).x;                              // -1 lit edge, +1 shadow edge
        float band = 1. - smoothstep(-.62, -.5, x);                        // one crisp highlight band
        vec3 c = mix(ink, lift, band * .55);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  });
}
function buildPencil(){
  rebuildCurve();
  for (const m of [...pencil.children]) { pencil.remove(m); m.geometry.dispose(); }
  const r = CONFIG.poleR, crv = PATH.curve;
  const add = (geo, pos) => { const m = new THREE.Mesh(geo, MATS.stroke); m.position.copy(pos); m.userData.kind = 'pencil'; m.layers.enable(1); pencil.add(m); return m; };
  const body = new THREE.Curve(); body.getPoint = (t, out = V()) => crv.getPointAt(t, out);
  add(new THREE.TubeGeometry(body, 520, r, 28, false), V());
  add(new THREE.SphereGeometry(r, 28, 14), crv.getPointAt(0));             // round caps
  add(new THREE.SphereGeometry(r, 28, 14), crv.getPointAt(1));
  PATH.dirty = false;
}
const MATS = { stroke:strokeMat() };
PATH.anchors = defaultAnchors();
buildPencil();


/* Notebook lines far behind: they rush past as you slide, which sells the fall */
const paper = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, fog:false,
  vertexShader:'varying vec3 vW; varying float vX; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vX = position.x; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader:`varying vec3 vW; varying float vX; void main(){ float l = abs(fract(vW.y/.55) - .5); float line = 1. - smoothstep(.0, .018, .5 - l);
    float m = 1. - smoothstep(.0, .02, abs(vX + 3.2)); gl_FragColor = vec4(vec3(.6,.6,.62), line*.22 + m*.22); }`
}));
paper.renderOrder = -1; scene.add(paper); paper.visible = false;    // the old notebook paper, kept off: 6G's tube below replaces it
/* 6G's tube: a big open cylinder round everything, ruled in large faint squares that drift with the spiral (their shader, scaled .33) */
const TUBE = { r:32*.33, h:220*.33, cells:160 };
const tube = new THREE.Mesh(new THREE.CylinderGeometry(TUBE.r, TUBE.r, TUBE.h, 256, 72, true), new THREE.ShaderMaterial({
  side:THREE.BackSide, transparent:true, depthWrite:false,
  uniforms:{ uScroll:{ value:0 }, uStrength:{ value:.09 }, uLine:{ value:1.2 }, uColor:{ value:new THREE.Color(0, 0, 0) } },
  vertexShader:'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader:`uniform float uScroll, uStrength, uLine; uniform vec3 uColor; varying vec2 vUv; varying float vY;
    float lines(vec2 p){ vec2 d = abs(fract(p - .5) - .5), w = fwidth(p); float px = max(uLine, 1.); vec2 l = 1. - smoothstep(vec2(0.), w*px, d); return max(l.x, l.y) * uLine / px; }
    void main(){
      vec2 p = vec2(vUv.x * ${TUBE.cells.toFixed(1)} + uScroll * ${(.06*(Math.PI*2/8)/(2*Math.PI)*160).toFixed(4)},   // drifts with the spiral's screw, slower
                    (vY - uScroll * ${(.2*.6*.33).toFixed(4)}) / ${(2*Math.PI*32*.33/160).toFixed(4)});
      float a = lines(p / 4.) * uStrength;                                 // big squares only
      a *= 1. - smoothstep(${(TUBE.h/2 - 40*.33).toFixed(2)}, ${(TUBE.h/2).toFixed(2)}, abs(vY));
      gl_FragColor = vec4(uColor, a);
      #include <colorspace_fragment>
    }`
}));
tube.renderOrder = -1; tube.frustumCulled = false; scene.add(tube);

/* ───────── 4. PHYSICS WORLD (cannon-es) ───────── */
const world = new CANNON.World({ gravity: new CANNON.Vec3(0,0,0) });
world.allowSleep = false;
world.defaultContactMaterial.restitution = .35;
world.defaultContactMaterial.friction = .2;
const poleBody = new CANNON.Body({ mass:0, shape:new CANNON.Cylinder(CONFIG.poleR*1.2, CONFIG.poleR*1.2, CONFIG.pencilTop-CONFIG.pencilBottom, 8) });
poleBody.position.set(0,(CONFIG.pencilTop+CONFIG.pencilBottom)/2,0); world.addBody(poleBody);
const himBody = new CANNON.Body({ mass:0, type:CANNON.Body.KINEMATIC, shape:new CANNON.Sphere(.42) });
world.addBody(himBody);

/* ───────── 5. MOCK-UP CARDS (drawn in code, swap for real images later) ───────── */
const CARDS = [ // titles kept as labels; each card shows white for now
  { type:'Poster', title:'Monsoon', w:1, h:1.3, draw:'monsoon' },
  { type:'Tee', title:'Just a moo-ment', w:1, h:1.3, draw:'moo' },
  { type:'Website', title:'Fireflies', w:1.4, h:.98, draw:'fireflies' },
  { type:'Side project', title:'WhatTheHex', w:1, h:1.3, draw:'hex' },
  { type:'Poster', title:'Off Canvas', w:1, h:1.3, draw:'offcanvas' },
  { type:'Hobby', title:'Film rolls', w:1.4, h:.98, draw:'film' },
  { type:'Website', title:'Kaze no Oto', w:1.4, h:.98, draw:'kaze' },
  { type:'Tee', title:'Sharpen up', w:1, h:1.3, draw:'sharpen' },
  { type:'Hobby', title:'Sketchbook', w:1, h:1.3, draw:'sketch' },
  { type:'Side project', title:'Humanise it', w:1.4, h:.98, draw:'humanise' }
].slice(0, CONFIG.cards);

function paint(spec){
  const W = Math.round(spec.w*560), H = Math.round(spec.h*560);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const serif = s => `${s}px "Inter Tight", Arial, sans-serif`;
  const sans = (s,w=600) => `${w} ${s}px "Inter Tight", system-ui, sans-serif`;
  const rect = (x,y,w,h,col,r=0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill(); };
  const browser = (bg) => { rect(0,0,W,H,bg); rect(0,0,W,34,'#00000022'); ['#ff6159','#ffbd2e','#28c941'].forEach((col,i)=>{ g.fillStyle=col; g.beginPath(); g.arc(20+i*18,17,5.5,0,7); g.fill(); }); rect(90,9,W-180,16,'#ffffff33',8); };
  const tee = (col, cx, cy, s) => { g.save(); g.translate(cx,cy); g.scale(s,s); g.fillStyle = col; g.beginPath();
    g.moveTo(-60,-120); g.quadraticCurveTo(0,-95,60,-120); g.lineTo(150,-80); g.lineTo(120,-10); g.lineTo(90,-25); g.lineTo(95,140); g.lineTo(-95,140); g.lineTo(-90,-25); g.lineTo(-120,-10); g.lineTo(-150,-80); g.closePath();
    g.shadowColor = '#0003'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fill(); g.restore(); };
  switch (spec.draw) {
    case 'monsoon': rect(0,0,W,H,'#2140ff'); g.strokeStyle='#ffffff55'; g.lineWidth=2;
      for (let i=0;i<70;i++){ const x=(i*53)%W, y=(i*97)%H; g.beginPath(); g.moveTo(x,y); g.lineTo(x-14,y+60); g.stroke(); }
      g.fillStyle='#fff'; g.font=serif(150); g.fillText('Mon',30,H*.52); g.fillText('soon',30,H*.52+128);
      g.font=sans(20,500); g.fillText('Type poster series · 2026',32,H-36); break;
    case 'moo': rect(0,0,W,H,'#ffe6a8'); tee('#fff',W/2,H*.46,1.55);
      g.fillStyle='#1d1420'; [[-40,-20,26],[30,10,34],[-10,60,20],[50,-50,16]].forEach(([x,y,r])=>{ g.beginPath(); g.ellipse(W/2+x,H*.46+y,r,r*.8,.4,0,7); g.fill(); });
      g.font=serif(64); g.textAlign='center'; g.fillText('moo-ment',W/2,H-70); g.font=sans(20,500); g.fillText('Tee print',W/2,H-36); break;
    case 'fireflies': browser('#0d1628');
      for (let i=0;i<46;i++){ const x=(i*131)%W, y=60+(i*71)%(H-80), r=10+(i%5)*6; const rg=g.createRadialGradient(x,y,0,x,y,r); rg.addColorStop(0,'#fff6a8'); rg.addColorStop(.3,'#ffd84a99'); rg.addColorStop(1,'#ffd84a00'); g.fillStyle=rg; g.fillRect(x-r,y-r,r*2,r*2); }
      g.fillStyle='#fff8dc'; g.font=serif(96); g.fillText('Fireflies',44,H*.62); g.font=sans(20,400); g.fillStyle='#fff8dcaa'; g.fillText('An ecology in light, one page',46,H*.62+40); break;
    case 'hex': rect(0,0,W,H,'#fff'); ['#ff5a36','#ffc41f','#2bd48b','#2140ff','#1d1420'].forEach((col,i)=>{ rect(36,36+i*104,W-72,92,col,14); g.fillStyle=i===1?'#1d1420':'#fff'; g.font=sans(22,600); g.fillText(col.toUpperCase(),56,90+i*104); });
      g.fillStyle='#1d1420'; g.font=serif(62); g.fillText('WhatTheHex',34,H-38); break;
    case 'offcanvas': rect(0,0,W,H,'#ff5a36'); g.fillStyle='#1d1420'; g.beginPath(); g.arc(W*.72,H*.3,150,0,7); g.fill(); g.fillStyle='#ffe6a8'; g.beginPath(); g.arc(W*.3,H*.62,110,0,7); g.fill();
      g.fillStyle='#fff'; g.font=sans(118,600); g.fillText('OFF',28,H*.3); g.fillText('CANVAS',28,H*.3+104); g.font=sans(20,500); g.fillText('A design event',32,H-36); break;
    case 'film': { rect(0,0,W,H,'#f4efe6'); const sky=g.createLinearGradient(0,30,0,H-90); sky.addColorStop(0,'#ff9e7a'); sky.addColorStop(.6,'#ffd6a8'); sky.addColorStop(1,'#7a5cff'); g.fillStyle=sky; g.fillRect(30,30,W-60,H-120);
      g.fillStyle='#fff3c4'; g.beginPath(); g.arc(W*.62,H*.42,46,0,7); g.fill(); g.fillStyle='#4a3a8c'; g.beginPath(); g.moveTo(30,H-90); g.lineTo(W*.3,H*.5); g.lineTo(W*.55,H-90); g.fill(); g.fillStyle='#2e2466'; g.beginPath(); g.moveTo(W*.4,H-90); g.lineTo(W*.75,H*.55); g.lineTo(W-30,H-90); g.fill();
      g.fillStyle='#1d1420'; g.font=serif(40); g.fillText('Film rolls, 35mm',32,H-40); break; }
    case 'kaze': browser('#f4f1ea'); g.strokeStyle='#1d1420'; g.lineWidth=2;
      [[.2,.36],[.36,.3],[.52,.4],[.68,.32],[.84,.38]].forEach(([x,y],i)=>{ g.beginPath(); g.moveTo(W*x,34); g.lineTo(W*x,H*y); g.stroke(); g.fillStyle=['#2140ff','#ff5a36','#2bd48b','#ffc41f','#ff8aa6'][i]; g.beginPath(); g.arc(W*x,H*y+22,22,Math.PI,0); g.lineTo(W*x+22,H*y+26); g.lineTo(W*x-22,H*y+26); g.fill(); g.beginPath(); g.moveTo(W*x,H*y+26); g.lineTo(W*x,H*y+70); g.stroke(); rect(W*x-8,H*y+70,16,28,'#fff'); });
      g.fillStyle='#1d1420'; g.font=serif(70); g.fillText('Kaze no Oto',40,H-60); g.font=sans(18,400); g.fillText('A 2027 calendar of wind chimes',42,H-28); break;
    case 'sharpen': rect(0,0,W,H,'#c6efd6'); tee('#1d1420',W/2,H*.46,1.55); g.save(); g.translate(W/2,H*.47); g.rotate(-.6); rect(-90,-12,150,24,'#ffc41f',3); rect(60,-12,22,24,'#ff8aa6',3); g.fillStyle='#f0c993'; g.beginPath(); g.moveTo(-90,-12); g.lineTo(-125,0); g.lineTo(-90,12); g.fill(); g.restore();
      g.fillStyle='#1d1420'; g.textAlign='center'; g.font=serif(64); g.fillText('Sharpen up',W/2,H-70); g.font=sans(20,500); g.fillText('Tee print',W/2,H-36); break;
    case 'sketch': rect(0,0,W,H,'#fbf8f1'); g.strokeStyle='#d9d2c4'; g.lineWidth=1; for (let y=60;y<H;y+=32){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
      g.strokeStyle='#2b2833'; g.lineWidth=2.5; g.lineCap='round'; for (let k=0;k<5;k++){ g.beginPath(); for (let t=0;t<=1;t+=.02){ const x=60+t*(W-120), y=H*.25+k*62+Math.sin(t*9+k)*26+Math.sin(t*23)*6; t?g.lineTo(x,y):g.moveTo(x,y); } g.stroke(); }
      g.fillStyle='#1d1420'; g.font=serif(64); g.fillText('Sketchbook',36,H-44); break;
    case 'humanise': { const lg=g.createLinearGradient(0,0,W,H); lg.addColorStop(0,'#e8e0ff'); lg.addColorStop(1,'#ffd9e6'); g.fillStyle=lg; g.fillRect(0,0,W,H);
      rect(40,50,W*.55,58,'#fff',18); rect(W*.38,128,W*.56,58,'#1d1420',18); rect(40,206,W*.45,58,'#fff',18);
      g.font=sans(18,500); g.fillStyle='#1d1420'; g.fillText('Can you draft the email?',60,85); g.fillStyle='#fff'; g.fillText('Sure. Here is a version…',W*.38+20,163);
      rect(W-240,H-100,200,54,'#2140ff',27); g.fillStyle='#fff'; g.font=sans(22,600); g.fillText('Humanise it',W-210,H-65);
      g.fillStyle='#1d1420'; g.font=serif(56); g.fillText('Humanise it',40,H-50); break; }
  }
  return c;
}

/* Paper-bend: edges lag behind when a card moves (cheap version of 6G's cloth) */
const CARD_U = { bendH:{ value:0 }, bendV:{ value:0 }, center:{ value:5 }, bg:{ value:new THREE.Color('#ffffff') } };
function bendMat(opts, size){
  const m = new THREE.MeshStandardMaterial({ ...opts, transparent:true });
  m.userData.uBend = { value: 0 }; m.userData.uHover = { value: 0 }; m.userData.uFade = { value: 0 }; m.userData.uPeel = { value: 0 }; m.userData.uOcc = { value: 0 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uPeel:m.userData.uPeel, uBend:m.userData.uBend, uHover:m.userData.uHover, uFade:m.userData.uFade, uOcc:m.userData.uOcc, uSize:{ value:new THREE.Vector2(size.w, size.h) },
      uBendH:CARD_U.bendH, uBendV:CARD_U.bendV, uCenter:CARD_U.center, uBg:CARD_U.bg });
    sh.vertexShader = 'uniform float uBend, uBendH, uBendV, uCenter, uPeel; uniform vec2 uSize; varying float vBack, vCurl;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec2 q = position.xy / (uSize * .5);
       transformed.z += uBend * (q.x*q.x*.85 + q.y*q.y*.3);
       transformed.z -= ((1. - q.x*q.x) * uBendH + (1. - q.y*q.y) * uBendV) * uSize.y / ${(2.09*.33).toFixed(3)};   // 6G: arches across and along while scrolling
       // hover: the top-right corner peels off the wall. Paper past a diagonal fold line rolls round a small cylinder
       // (radius rr) towards you; the further past the fold, the further round it goes, so the back of the paper shows
       vCurl = 0.;
       { float P = uPeel * .42, d = (2. - q.x - q.y) * .5, u = P - d;
         if (u > 0.) { float rr = .07 + .05 * uPeel, th = min(u / rr, 2.7), dl = u - rr * sin(th);
           transformed.x -= dl * uSize.x * .5; transformed.y -= dl * uSize.y * .5;
           transformed.z += rr * (1. - cos(th)) * uSize.y * .5; vCurl = th / 2.7; } }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
       vBack = clamp((-mvPosition.z - uCenter) / 2.1 * .5 + .5, 0., 1.);`);
    sh.fragmentShader = 'uniform float uHover, uFade, uOcc; uniform vec3 uBg; varying float vBack, vCurl;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
      `#include <dithering_fragment>
       gl_FragColor.rgb *= 1. - vCurl * .22;                                  // the rolled paper catches less light
       float back = vBack * (1. - uHover);                                   // 6G: the far side of the spiral greys and sinks into the page
       gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(.299,.587,.114))), back*.15);
       gl_FragColor.rgb = mix(gl_FragColor.rgb, uBg, back*.15 + uFade);
       gl_FragColor.a *= (1. - smoothstep(.97, 1., uFade)) * (1. - uOcc*.9);`);
  };
  return m;
}

const cards = [], pickables = [];
/* 6G-style: cards sit on a curved grid, an invisible cylinder around you, each one bent to its curve */
const GRID = [];
/* 6G's helix (their numbers, scaled from his 5.2 to her ~1.7): radius 3.9, a card every 1/16 turn and .6 down,
   four strands a quarter turn apart; each card's area 2.11 (wide or tall), curved to the cylinder, bulging out */
const HELIX = { sc:.33*1.12, R:2.1, step:Math.PI*2/8/4, drop:.6*.33*1.25, strands:4, n:36, area:1.3*1.625 };   // pushed out from the pencil: she is slim, so 6G's tight ratio cut through her
for (let n = 0; n < HELIX.n; n++) {
  const base = CARDS[n % CARDS.length], asp = (n*7) % 3 === 0 ? 1.42 : .75;
  GRID.push({ ...base, w:Math.sqrt(HELIX.area*asp)*HELIX.sc, h:Math.sqrt(HELIX.area/asp)*HELIX.sc, k:n, R:HELIX.R,
    seed:[0,1,2,3,4].map(i => (Math.sin(n*12.9898 + i*78.233)*43758.5453 % 1 + 1) % 1 * Math.PI*2) });
}
function curvedCard(w, h, R){
  const g = new THREE.PlaneGeometry(w, h, 28, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = x/R; p.setX(i, Math.sin(a)*R); p.setZ(i, Math.cos(a)*R - R); }   // convex, on the helix's cylinder
  g.computeVertexNormals(); return g;
}
function buildCards(){
  GRID.forEach((spec, i) => {
    const canvasTex = null;          // the drawn mock-ups (paint) stay saved; cards are plain white placeholders for now
    const geo = curvedCard(spec.w, spec.h, spec.R);
    const front = new THREE.Mesh(geo, bendMat({ color:'#cdcac6', emissive:'#000000', emissiveIntensity:0, roughness:.8, side:THREE.FrontSide }, spec));
    const back = new THREE.Mesh(geo, bendMat({ color:'#c4c1bd', emissive:'#000000', emissiveIntensity:0, roughness:.9, side:THREE.BackSide }, spec));
    const mesh = new THREE.Group(); mesh.add(front, back); scene.add(mesh);
    front.userData = back.userData = { kind:'card', i };
    pickables.push(front, back);
    const body = new CANNON.Body({ mass:1, shape:new CANNON.Box(new CANNON.Vec3(spec.w/2, spec.h/2, .025)), linearDamping:.25, angularDamping:.55 });
    world.addBody(body);
    const c = { spec, mesh, body, mats:[front.material, back.material], bend:0, ret:1, img:canvasTex, k:spec.k, press:0, fade:0 };
    const p = slotPos(c); body.position.set(p.x, p.y, p.z);
    const q = slotQuat(c); body.quaternion.set(q.x, q.y, q.z, q.w);
    cards.push(c);
  });
}
const _sp = V();
/* 6G's place on the helix: n = this card's distance along it from the middle of the view (wrapped), the angle fixed per card
   (scroll only raises them: a screw), turn = the extra spin the wheel gives */
function helixN(c){ const N = HELIX.n, s = S.helixScroll || 0; return ((c.k - s + N/2) % N + N) % N - N/2; }
function slotAngle(c){ const n = helixN(c); return (n + (S.helixScroll || 0))*HELIX.step + (c.k % HELIX.strands)*Math.PI/2 - Math.PI*2/8*(S.helixTurn || 0); }
function slotPos(c){ const n = helixN(c), a = slotAngle(c); return _sp.set(Math.sin(a)*HELIX.R, (S.camY ?? CONFIG.slideTop) + .1 - n*HELIX.drop, Math.cos(a)*HELIX.R); }
const _sq = new THREE.Quaternion(), _se = new THREE.Euler(0,0,0,'YXZ');
function slotQuat(c){ _se.set(0, slotAngle(c), 0); return _sq.setFromEuler(_se); }   // faces out, as 6G's

/* ───────── 6. THE AVATAR: posed in code (like 6G), so any rig can drop in ───────── */
/* ── The routine. Each move is a pose (directions in the body's own space: +x is the side
   facing the pencil, +y up, +z forward), what holds the pencil, and how fast it spins.
   Moves change as you slide; the last one lands you on the floor. ── */
const POSE = {
  spin: { spine:[-.1,1,-.22], spine1:[-.1,1,-.14], spine2:[-.08,1,-.04], neck:[-.04,1,.12], head:[0,1,.12],
    lUp:[-.42,-.08,.9], rUp:[-.52,-.12,.85], lLeg:[-.1,-.95,-.18], rLeg:[-.14,-.95,-.24],
    lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] },
  flare: { lUp:[-.8,-.25,.5], rUp:[-.86,-.3,.4], lLeg:[-.85,-.4,.3], rLeg:[-.9,-.42,.15], spine:[-.2,1,-.25] },
  free: { spine:[0,1,.05], spine1:[0,1,.05], spine2:[0,1,.08], neck:[0,1,.1], head:[0,1,.05],
    lUp:[.22,-.95,.15], rUp:[-.22,-.95,.05], lLeg:[.15,-.9,-.35], rLeg:[-.12,-.95,-.2],
    lArm:[.8,.55,.15], lFore:[.55,.8,.2], rArm:[-.8,.55,.15], rFore:[-.55,.8,.2] }
};
/* One flowing combo: the hands keep the same grip all the way down, and only the legs and lean change,
   melting from one shape into the next across the whole slide. */
const CHAIR = { spine:[-.08,1,-.14], spine1:[-.08,1,-.08], spine2:[-.06,1,0], neck:[-.04,1,.12], head:[0,1,.12],
  lUp:[-.45,.22,.86], rUp:[-.55,.18,.81], lLeg:[.06,-.97,.18], rLeg:[0,-.97,.12],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.15,.99], rFore:[.1,.05,.99] };
const BACKHOOK = { spine:[-.32,1,-.18], spine1:[-.36,1,-.1], spine2:[-.38,1,0], neck:[-.2,1,.1], head:[-.12,1,.05],
  lUp:[.05,-.12,.99], rUp:[-.6,-.6,-.53], lLeg:[-.1,-.62,-.78], rLeg:[-.62,-.58,-.53],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };
const STAG = { spine:[-.18,1,-.2], spine1:[-.2,1,-.12], spine2:[-.2,1,-.02], neck:[-.1,1,.1], head:[-.05,1,.1],
  lUp:[.12,.15,.98], lLeg:[.05,-.95,.2], rUp:[-.25,-.55,-.8], rLeg:[-.25,-.5,-.83],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // stag: front knee up, back leg long behind
const ATTITUDE = { spine:[-.26,1,-.16], spine1:[-.3,1,-.08], spine2:[-.3,1,.02], neck:[-.16,1,.1], head:[-.1,1,.08],
  lUp:[.25,-.25,.93], lLeg:[.45,-.85,-.2], rUp:[-.88,-.3,.35], rLeg:[-.92,-.3,.25],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // one knee hooks the pole, the other leg reaches straight out
const TUCK = { spine:[-.12,1,-.2], spine1:[-.12,1,-.12], spine2:[-.1,1,-.02], neck:[-.05,1,.12], head:[0,1,.12],
  lUp:[-.2,.62,.76], rUp:[-.3,.58,.76], lLeg:[.02,-.9,-.42], rLeg:[-.04,-.9,-.42],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // tuck: knees pulled up to the chest, a tight fast spin
const ARCH = { spine:[-.42,1,-.32], spine1:[-.46,1,-.2], spine2:[-.46,1,-.06], neck:[-.26,1,.06], head:[-.2,1,.02],
  lUp:[-.12,-.86,-.5], rUp:[-.2,-.84,-.48], lLeg:[-.08,-.8,-.6], rLeg:[-.14,-.8,-.58],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // back arch: chest open, legs together swept behind
const SPLIT = { spine:[-.16,1,-.12], spine1:[-.18,1,-.06], spine2:[-.18,1,.02], neck:[-.08,1,.12], head:[-.04,1,.1],
  lUp:[.12,.3,.95], lLeg:[.12,.36,.93], rUp:[-.2,-.38,-.9], rLeg:[-.2,-.34,-.92],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // split: front leg straight ahead, back leg straight behind
const LAYBACK = { spine:[-.62,1,-.38], spine1:[-.68,1,-.24], spine2:[-.7,1,-.08], neck:[-.48,1,.02], head:[-.42,1,-.04],
  lUp:[.36,.06,.93], lLeg:[.42,-.88,-.12], rUp:[.3,0,.95], rLeg:[.36,-.9,-.16],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // layback: knees hooked on the pole, body arched far back
const ARABESQUE = { spine:[-.08,1,.16], spine1:[-.1,1,.14], spine2:[-.1,1,.12], neck:[-.04,1,.16], head:[0,1,.18],
  lUp:[.42,.02,.91], lLeg:[.5,-.86,-.1], rUp:[-.2,.1,-.97], rLeg:[-.2,.2,-.96],
  lArm:[.22,.86,.46], lFore:[.22,.86,.46], rArm:[-.05,-.25,.97], rFore:[.1,.05,.99] };   // ballerina arabesque: one hand on the pole, standing leg long, the other lifted high behind, free arm open
const MOVES = [
  { name:'Fireman spin', at:0,   anchor:'grip', yaw:1.22, spin:1,    flare:1,  pose:POSE.spin, grips:[{ side:'l', dy:0 }, { side:'r', dy:-.66 }] },
  { name:'Chair spin',   at:.1,  anchor:'grip', yaw:1.22, spin:1.15, flare:.5, pose:CHAIR,     grips:[{ side:'l', dy:0 }, { side:'r', dy:-.58 }] },
  { name:'Back hook',    at:.22, anchor:'grip', yaw:1.22, spin:1.05, flare:.3, pose:BACKHOOK,  grips:[{ side:'l', dy:0 }, { side:'r', dy:-.62 }] },
  { name:'Back hook',    at:.45, anchor:'grip', yaw:1.22, spin:1.05, flare:.3, pose:BACKHOOK,  grips:[{ side:'l', dy:0 }, { side:'r', dy:-.62 }] },   // held: the shape that reads as pole dance
  { name:'Tuck',         at:.6,  anchor:'grip', yaw:1.22, spin:1.35, flare:.2, pose:TUCK,      grips:[{ side:'l', dy:0 }, { side:'r', dy:-.62 }] },
  { name:'Back arch',    at:.74, anchor:'grip', yaw:1.22, spin:1,    flare:.3, pose:ARCH,      grips:[{ side:'l', dy:0 }, { side:'r', dy:-.62 }] },
  { name:'Fireman spin', at:.88, anchor:'grip', yaw:1.22, spin:.9,   flare:1,  pose:POSE.spin, grips:[{ side:'l', dy:0 }, { side:'r', dy:-.66 }] },
  // The wave is not on the scroll: it plays when your feet reach the floor. Left hand rests on the pencil, right hand waves in front.
  { name:'Wave', at:9, anchor:'feet', land:true, spin:0, flare:0,
    pose:{ spine:[-.05,1,-.02], spine1:[-.04,1,0], spine2:[-.02,1,.03], neck:[0,1,.06], head:[.04,1,.08],
      lUp:[.12,-1,.02], rUp:[-.1,-1,.06], lLeg:[.06,-1,-.03], rLeg:[-.05,-1,.02],
      lArm:[.2,-.97,.06], lFore:[.15,-.94,.24], rArm:[-.34,.12,.93], rFore:[-.1,.97,.2] }, grips:[] }
];
/* The ending grows out of the spin: the feet come down, the leftover momentum carries her round the pencil
   on her feet (fast at first, then slowing), the free arm opens and she turns to the camera, then lets go and waves. */
const SPINOUT = { name:'Spin out', anchor:'feet', ring:true, spin:0, flare:0, dy:0,
  pose:{ spine:[-.16,1,-.02], spine1:[-.16,1,0], spine2:[-.14,1,.04], neck:[-.06,1,.1], head:[-.02,1,.12],
    lUp:[.1,-1,.04], rUp:[-.04,-1,.16], lLeg:[.06,-1,-.06], rLeg:[-.02,-1,-.02],
    lArm:[-.05,-.55,.83], lFore:[-.1,-.6,.8], rArm:[-.9,.22,.28], rFore:[-.82,.42,.35] },
  grips:[{ side:'l', dy:-.12 }] };
const BODY = ['spine','spine1','spine2','neck','head'], LEGS = ['lUp','lLeg','rUp','rLeg'], ARMS = ['lArm','lFore','rArm','rFore'];
const CHILD = { spine:'spine1', spine1:'spine2', spine2:'neck', neck:'head', head:'headTop', lUp:'lLeg', lLeg:'lFoot', rUp:'rLeg', rLeg:'rFoot',
  lArm:'lFore', lFore:'lHand', rArm:'rFore', rFore:'rHand' };
const FINGERS = ['Index','Middle','Ring','Pinky'];

const avatar = { root:new THREE.Group(), bones:{}, fingers:{ l:{}, r:{} }, rest:new Map(), ready:false, proxy:null };
const rider = new THREE.Group(); scene.add(rider); rider.add(avatar.root);   // posed on a straight pole, then carried onto the curve
const clean = s => s.toLowerCase().replace(/[^a-z0-9]/g,'');
function findBone(model, name){ let hit = null; const n = clean(name);   // a bone, or a rig's end point (Tripo keeps fingertips, toe tips and head top as plain nodes)
  model.traverse(o => { if (!hit && (o.isBone || o.parent?.isBone) && clean(o.name).endsWith(n)) hit = o; }); return hit; }

/* Risograph print: grain, halftone dots in the shadows, and an ink outline printed a little off-register */
const RISO = { res:{ value:new THREE.Vector2(1, 1) }, dpr:{ value:1 } };
/* 6G's 'look' sweep: a front runs down her, head to feet, with a ragged pixel edge burning pink; above it the new look */
const LOOK = { from:{ value:0 }, to:{ value:0 }, sweep:{ value:1 }, top:{ value:2 }, height:{ value:1.8 }, behind:{ value:null }, on:{ value:0 } };   // looks: 0 colour, 1 sketch, 2 glass
function risoFill(mat){
  mat.onBeforeCompile = sh => {
    sh.uniforms.uRes = RISO.res; sh.uniforms.uDpr = RISO.dpr;
    Object.assign(sh.uniforms, { uLookFrom:LOOK.from, uLookTo:LOOK.to, uSweep:LOOK.sweep, uBodyTop:LOOK.top, uBodyH:LOOK.height, uBehind:LOOK.behind, uGlassOn:LOOK.on });
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vWY;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vWY = (modelMatrix * vec4(transformed, 1.)).y;');
    sh.fragmentShader = `#define RISO_PRINT ${CONFIG.riso ? 1 : 0}\n` + sh.fragmentShader.replace('void main() {', `uniform vec2 uRes; uniform float uDpr; uniform float uLookFrom, uLookTo, uSweep, uBodyTop, uBodyH, uGlassOn; uniform sampler2D uBehind; varying float vWY;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { vec3 base = diffuseColor.rgb; float lb = max(dot(base, vec3(.3,.59,.11)), .02);
        float shade = clamp(dot(gl_FragColor.rgb, vec3(.3,.59,.11)) / lb, 0., 1.4);
        vec2 q = gl_FragCoord.xy / uDpr; mat2 rot = mat2(.7071, -.7071, .7071, .7071);
#if RISO_PRINT
        vec2 cell = fract(rot * q / 4.2) - .5;
        float dotR = clamp((.98 - shade) * 1.25, 0., .62);                  // darker = bigger dots
        float inDot = 1. - smoothstep(dotR - .08, dotR + .02, length(cell));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, base * vec3(.62, .5, .55), inDot * .7);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, base, .35 * step(.9, shade));   // flat ink where lit
        float g = rh(floor(q)) - .5, g2 = rh(floor(q / 2.) + 7.) - .5;
        gl_FragColor.rgb *= 1. + g * .12 + g2 * .07;                         // riso paper grain
        gl_FragColor.rgb += step(.985, rh(floor(q) + 3.)) * .12;
#endif
        // the sketch look (our take on 6G's glass): paper white, ink hatching where she is in shadow
        float tone = clamp(1. - shade, 0., 1.);
        float h1 = step(.78, fract((q.x + q.y) / 4.5)) * step(.18, tone), h2 = step(.8, fract((q.x - q.y) / 4.)) * step(.42, tone);
        vec3 sketch = mix(vec3(.975, .972, .962), vec3(.16, .16, .18), clamp(max(h1, h2) * .85 + tone * .12, 0., 1.));
        vec3 col = gl_FragColor.rgb;
        float yN = (uBodyTop - vWY) / uBodyH;                               // 0 at her head, 1 at her feet
        float rag = (rh(floor(q / 4.)) - .5) * .09;                          // a ragged, blocky front
        float d = yN - (uSweep * 1.2 - .1) + rag;
        float L = d < 0. ? uLookTo : uLookFrom;
        if (L > .5 && L < 1.5) col = sketch;
        if (L > 2.5) { float gy = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); col = vec3(clamp((gy - .5) * 1.08 + .5, 0., 1.)); }   // black and white: her own light and shade, no colour
        if (L > 1.5 && L < 2.5 && uGlassOn > .5) {                                     // glass, as 6G's About: what is behind her, bent by her shape
          vec2 suv = gl_FragCoord.xy / uRes;
          vec3 nv = normalize(normal);
          float facing = clamp(abs(nv.z), 0., 1.), edge = 1. - facing;
          vec2 bend = nv.xy * (.035 + .05 * edge);
          vec3 seen = vec3(0.);
          for (int k = 0; k < 6; k++) { float a = float(k) * 1.047, r = .004 + .003 * float(k);   // a little frost
            vec2 o = vec2(cos(a), sin(a)) * r;
            seen.r += texture2D(uBehind, suv + bend * 1.08 + o).r; seen.g += texture2D(uBehind, suv + bend + o).g; seen.b += texture2D(uBehind, suv + bend * .92 + o).b; }
          seen /= 6.;
          vec3 tint = mix(vec3(.84, .86, .9), vec3(.42, .45, .55), smoothstep(.04, .7, edge));
          vec3 glass = seen * tint;
          glass = mix(glass, vec3(1.), smoothstep(.35, .55, edge) * (1. - smoothstep(.75, .95, edge)) * .55);   // a bright band just inside her outline
          glass += vec3(.35, .55, 1.) * pow(edge, 4.) * .35 + vec3(1., .5, .2) * pow(edge, 7.) * .3;   // 6G's coloured edges: blue, then warm
          glass *= mix(.5, 1.03, clamp(shade, 0., 1.));                   // keep her shading, so she reads as a solid
          col = glass;
        }
        float burn = (uSweep > 0. && uSweep < 1.) ? 1. - smoothstep(0., .075, abs(d)) : 0.;
        burn *= step(.25, rh(floor(q / 4.) + 11.));                           // in pixels, not a smooth line
        gl_FragColor.rgb = mix(col, vec3(.95, .1, .06), burn * .9); }`);   // the sweep's burning edge, red to match the cursor
  };
}
const inkMats = [], INK_RED = new THREE.Color('#c23a22'), INK_DARK = new THREE.Color('#29282d');
function inkOutline(mesh){
  const mat = new THREE.MeshBasicMaterial({ color:'#c23a22', side:THREE.BackSide }); inkMats.push(mat);
  mat.onBeforeCompile = sh => {
    sh.uniforms.uRes = RISO.res; sh.uniforms.uDpr = RISO.dpr;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform vec2 uRes; uniform float uDpr;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec3 vn = normalize((modelViewMatrix * vec4(objectNormal, 0.)).xyz);
        vec2 dir = normalize(vn.xy + 1e-5);
        gl_Position.xy += (dir * 1.7 + vec2(1.4, -1.1)) * uDpr * 2. / uRes * gl_Position.w;   // line weight + misregistration`);
  };
  const hull = new THREE.SkinnedMesh(mesh.geometry, mat);
  hull.bind(mesh.skeleton, mesh.bindMatrix); hull.frustumCulled = false; hull.raycast = () => {};
  mesh.add(hull);
}
const inked = [];
function setupAvatar(gltf){
  const model = gltf.scene;
  model.traverse(o => { if (o.isSkinnedMesh || o.isMesh) { o.frustumCulled = false;
    if (!o.material?.map) {                                       // plain mannequin: give it a soft white finish; textured models keep their clothes
      const dark = /joint/i.test(o.material?.name || o.name);
      o.material = new THREE.MeshStandardMaterial({ color: dark ? '#cfc8d2' : '#f6f3f0', roughness: dark ? .35 : .55, metalness: 0 });
    } else if (CONFIG.imageLook) {                                // like the generated reference: the texture is already painted, so light it softly and let it show
      const s = o.material;
      o.material = new THREE.MeshStandardMaterial({ map:s.map, normalMap:s.normalMap, normalScale:new THREE.Vector2(.8, -.8),   // folds and facets read
        roughnessMap:s.roughnessMap, roughness:1, metalness:0,                                       // the model's own shine map: a soft sheen on the jacket, matte skin and denim
        emissive:new THREE.Color('#ffffff'), emissiveMap:s.map, emissiveIntensity:.3,                // a little of its painted colour glows, so shadows stay coloured, but blacks stay black
        envMapIntensity:.75, side:THREE.FrontSide });
      risoFill(o.material);                                       // keeps the About looks (black and white still works)
    } else if (CONFIG.paintLook) {                                // painted, cel-style finish like Kim: flat colour bands, no gloss, no fabric bumps
      const steps = new Uint8Array([150, 190, 222, 245, 255]), ramp = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
      ramp.magFilter = ramp.minFilter = THREE.LinearFilter; ramp.needsUpdate = true;
      const map = o.material.map; o.material = new THREE.MeshToonMaterial({ map, gradientMap: ramp, side: THREE.FrontSide, flatShading: false });   // facets come from the model's own normals: big flat patches on the body, fine ones on face and hands
      risoFill(o.material); if (CONFIG.riso) inked.push(o);   // keeps the About looks; the print itself only when riso is on
    } else if (CONFIG.realLook) {                                 // 6G's look: real material detail, not flat paint
      const s = o.material;
      o.material = new THREE.MeshPhysicalMaterial({ map:s.map, normalMap:s.normalMap, normalScale:new THREE.Vector2(1.35, -1.35),   // glTF normal maps without tangents: green flipped
        roughnessMap:s.roughnessMap, metalnessMap:s.metalnessMap, roughness:1, metalness:1,
        sheen:.16, sheenRoughness:.6, sheenColor:new THREE.Color('#b8b8b8'), envMapIntensity:.85, side:THREE.FrontSide });   // blacks stay deep; only a soft fabric glint
      risoFill(o.material);                                       // keeps the About looks; no print
    } else { o.material.metalness = 0; o.material.roughness = .72; o.material.roughnessMap = null; o.material.metalnessMap = null; o.material.side = THREE.FrontSide; o.material.needsUpdate = true; }
    o.userData.kind = 'him'; } });
  for (const [k, n] of Object.entries(CONFIG.bones)) avatar.bones[k] = findBone(model, n);
  for (const [side, Side] of [['l','Left'],['r','Right']]) for (const f of [...FINGERS, 'Thumb'])
    avatar.fingers[side][f] = [1,2,3,4].map(i => findBone(model, `${Side}Hand${f}${i}`));
  model.traverse(o => { if (o.isBone) avatar.rest.set(o, o.quaternion.clone()); });
  { model.updateWorldMatrix(true, true); const hb = findBone(model, CONFIG.bones.head);   // the head's rest turn, so we can tell where the face points later
    if (hb) avatar.headRest = model.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hb.getWorldQuaternion(new THREE.Quaternion())).invert(); }
  const box = new THREE.Box3().setFromObject(model);
  const s = CONFIG.modelHeight / Math.max(.001, box.max.y - box.min.y);
  model.scale.multiplyScalar(s);
  avatar.root.add(model);
  for (const m of inked.splice(0)) inkOutline(m);
  model.traverse(o => { if (o.isMesh) o.layers.enable(2); });      // layer 2 = her silhouette, for the pink pixel cursor
  avatar.proxy = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .9, 4, 8), new THREE.MeshBasicMaterial({ visible:false }));
  avatar.proxy.userData.kind = 'him'; rider.add(avatar.proxy);
  const missing = Object.entries(avatar.bones).filter(([,b]) => !b).map(([k]) => k);
  if (missing.length) console.warn('Missing bones:', missing);
  avatar.ready = missing.length < 4;
}

const _a = V(), _b = V(), _cur = V(), _t = V(), _dq = new THREE.Quaternion(), _bw = new THREE.Quaternion(), _pw = new THREE.Quaternion();
function aimWorld(b, c, dirW){
  if (!b || !c) return;
  b.updateWorldMatrix(true, true);
  b.getWorldPosition(_a); c.getWorldPosition(_b);
  _cur.subVectors(_b, _a); if (_cur.lengthSq() < 1e-10) return; _cur.normalize();
  _dq.setFromUnitVectors(_cur, _t.copy(dirW).normalize());
  b.getWorldQuaternion(_bw); b.parent.getWorldQuaternion(_pw);
  b.quaternion.copy(_pw.invert().multiply(_dq.multiply(_bw)));
}
const wpos = (b, out = V()) => (b.updateWorldMatrix(true, false), b.getWorldPosition(out));
const segDir = (b, c) => wpos(c).sub(wpos(b)).normalize();
/* A real "hi": the recorded clip brings the arm up (elbow down, hand by the face); on top of it the forearm stands upright,
   the hand stays straight with the palm to you, and the whole forearm sways side to side from the elbow.
   The recorded wrist flap (hand flopping forward and down) is replaced. */
const _wq = new THREE.Quaternion(), _wq2 = new THREE.Quaternion();
function rotWorld(b, axis, ang){ b.updateWorldMatrix(true, false); b.getWorldQuaternion(_bw); b.parent.getWorldQuaternion(_pw);
  b.quaternion.copy(_pw.invert().multiply(_wq.setFromAxisAngle(axis, ang).multiply(_bw))); }
function waveHand(dt, stand){
  const B = avatar.bones, F = avatar.fingers?.r;
  // one smooth envelope of its own (not the clip crossfade weights, which made the arm dip and sweep out wide)
  const wOn = S.waving && (S.waveW || 0) > .05 ? 1 : 0, e0 = avatar.waveE || 0;
  const Kw = wOn ? 110 : 38, zw = wOn ? .58 : 1;                    // up: snappy with ~10% overshoot (the arm pops up, then settles); down: soft, no bounce
  avatar.waveV = (avatar.waveV || 0) + ((wOn - e0)*Kw - 2*zw*Math.sqrt(Kw)*(avatar.waveV || 0))*dt;
  avatar.waveE = THREE.MathUtils.clamp(e0 + avatar.waveV*dt, 0, 1.15);
  avatar.waveT = avatar.waveE > .001 ? (avatar.waveT || 0) + dt : 0;
  const env = avatar.waveE < 1 ? THREE.MathUtils.smoothstep(avatar.waveE, 0, 1) : avatar.waveE, w = stand*env, wc = Math.min(1, w);
  S.waveArmW = Math.min(1, env);
  if (w <= .001 || !B.rFore || !B.rHand || !B.rFinger || !B.lArm || !B.rArm || !F?.Index?.[0] || !F?.Pinky?.[0]) return;
  const toL = wpos(B.lArm).sub(wpos(B.rArm)); toL.y = 0; toL.normalize();       // her left, in the world
  const fwd = V().crossVectors(toL, Y).normalize();                               // the way her chest faces
  // the wave itself: quick at first, settling (three or four friendly waves, not a metronome)
  const t = avatar.waveT, f = 2*Math.PI*2.1, amp = .4*THREE.MathUtils.smoothstep(t, .05, .3)*(.7 + .3*Math.exp(-t*.9));
  const sway = amp*Math.sin(f*(t - .05)), lag = amp*.8*Math.sin(f*(t - .05) - 1.0);   // the hand trails the forearm (overlap), flicking past it at each end
  S.waveBob = Math.abs(Math.sin(f*(t - .05)))*wc;                                     // a small bob of the body with each wave
  // upper arm: one steady pose (elbow out to her side, a little forward, just below the shoulder), so the recorded
  // clip's own arm pumping doesn't mix a second rhythm into the wave
  if (B.rArm) { const up = V().copy(toL).multiplyScalar(-.78).addScaledVector(Y, -.38).addScaledVector(fwd, .42).normalize();
    aimWorld(B.rArm, B.rFore, segDir(B.rArm, B.rFore).lerp(up.applyAxisAngle(fwd, .12*sway), w).normalize()); }   // the elbow gives a little too (follow-through), opposite the hand
  if (B.rSh && B.rArm) aimWorld(B.rSh, B.rArm, segDir(B.rSh, B.rArm).lerp(Y, .14*wc).normalize());              // shoulder lifts with the arm
  // forearm: upright, a touch out to her right and forward, swinging in the plane that faces you
  const fore = V().copy(Y).addScaledVector(toL, -.18).addScaledVector(fwd, .12).normalize().applyAxisAngle(fwd, -sway);
  aimWorld(B.rFore, B.rHand, segDir(B.rFore, B.rHand).lerp(fore, w).normalize());
  // hand: carries straight on from the forearm, trailing the swing a little (never folding forward)
  const hand = segDir(B.rFore, B.rHand).applyAxisAngle(fwd, -(lag - sway)*.9).addScaledVector(fwd, .06).normalize();   // wrist loose: the hand lags the swing, tipped slightly back
  aimWorld(B.rHand, B.rFinger, segDir(B.rHand, B.rFinger).lerp(hand, wc).normalize());
  // palm to you: turn the hand about its own line so the thumb side points toward her middle
  const ax = segDir(B.rHand, B.rFinger), side = wpos(F.Index[0]).sub(wpos(F.Pinky[0]));
  side.addScaledVector(ax, -side.dot(ax)); const want = toL.clone().addScaledVector(ax, -toL.dot(ax));
  if (side.lengthSq() > 1e-8 && want.lengthSq() > 1e-8) { side.normalize(); want.normalize();
    const ang = Math.atan2(V().crossVectors(side, want).dot(ax), side.dot(want)); rotWorld(B.rHand, ax, ang*wc); }
  // fingers open and together, thumb relaxed
  for (const k of ['Index','Middle','Ring','Pinky']) for (let i = 0; i < (F[k]?.length || 0) - 1; i++) {
    const b = F[k][i], c = F[k][i + 1]; if (b && c) aimWorld(b, c, segDir(b, c).lerp(segDir(B.rHand, B.rFinger), wc*.72).normalize()); }   // open but soft: a little natural curl left in
  // the free hand goes to her hip, a beat behind the wave (it follows, it doesn't lead): confident, not a dangling arm
  if (B.lArm && B.lFore && B.lHand && B.lFinger && B.lUp && B.spine) {
    const hk = THREE.MathUtils.smoothstep(t, .12, .55)*wc;
    if (hk > .001) {
      const sc = CONFIG.modelHeight/1.7;
      const hip = wpos(B.lUp).addScaledVector(toL, .085*sc).addScaledVector(Y, .1*sc).addScaledVector(fwd, -.01*sc);
      const T = wpos(B.lHand).lerp(hip, hk);
      const hint = V().copy(toL).addScaledVector(fwd, -.45).addScaledVector(Y, -.1).normalize();   // elbow out to the side and a little back
      reach(B.lArm, B.lFore, B.lHand, T, hint, { a:wpos(B.spine), b:wpos(B.neck || B.spine), r:.16*sc });
      const fd = V().copy(fwd).multiplyScalar(.75).addScaledVector(Y, -.55).addScaledVector(toL, -.25).normalize();   // fingers round the front of the hip
      aimWorld(B.lHand, B.lFinger, segDir(B.lHand, B.lFinger).lerp(fd, hk).normalize());
    }
  }
}

/* Two-bone reach: shoulder to target with the elbow bent toward `hint`, so arms never fold through the body */
const _ax = V(), _ap = V();
function axisPoint(p, a, b){ _ax.subVectors(b, a); const t = THREE.MathUtils.clamp(_ap.subVectors(p, a).dot(_ax)/_ax.lengthSq(), 0, 1); return a.clone().addScaledVector(_ax, t); }
function segClear(p, q, torso){ let m = 1e9; for (let i = 0; i <= 6; i++) { const x = p.clone().lerp(q, i/6); m = Math.min(m, x.distanceTo(axisPoint(x, torso.a, torso.b))); } return m; }
const ELBOW = new Map();
function reach(up, low, end, T, hint, torso){
  const A = wpos(up), Bp = wpos(low), C = wpos(end);
  const l1 = A.distanceTo(Bp), l2 = Bp.distanceTo(C), d = T.clone().sub(A);
  const L = THREE.MathUtils.clamp(d.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2)*.998); d.normalize();
  const cosA = THREE.MathUtils.clamp((l1*l1 + L*L - l2*l2)/(2*l1*L), -1, 1), sinA = Math.sqrt(1 - cosA*cosA);
  const elbow = hh => { const h = hh.clone().addScaledVector(d, -hh.dot(d)); if (h.lengthSq() < 1e-6) h.set(0,-1,0); h.normalize();
    return A.clone().addScaledVector(d, l1*cosA).addScaledVector(h, l1*sinA); };
  let E = elbow(hint);
  if (torso) {                                                         // keep the arm out of the body: swing the elbow away until both bones clear
    const H = A.clone().addScaledVector(d, L);
    for (let i = 0; i < 6 && Math.min(segClear(A, E, torso), segClear(E, H, torso)) < torso.r; i++) {
      const away = E.clone().sub(axisPoint(E, torso.a, torso.b)).normalize();
      hint = hint.clone().multiplyScalar(.4).add(away).normalize(); E = elbow(hint);
    }
    const key = up.name, prevH = ELBOW.get(key);                       // ease the elbow direction so it never pops between frames
    if (prevH) { hint = prevH.lerp(hint, 1 - Math.exp(-S.dt*9)).normalize().clone(); E = elbow(hint); }
    ELBOW.set(key, hint.clone());
  }
  aimWorld(up, low, E.clone().sub(A));
  aimWorld(low, end, A.clone().addScaledVector(d, L).sub(E));
}

/* Wrap a hand round the pencil: palm on the surface, each finger joint following the pencil's real surface,
   fingers wrapping round the side facing the viewer (so the grip reads), thumb the other way */
function poleAt(y){                                               // the pole's centre at height y, in her straight-pole frame
  if (!PATH.curve) return V(0, y, 0);
  // find the curve point that sits at exactly this height in her frame: a bending curve is shorter in height than in length,
  // so mapping height straight to arc length put the far hand a few centimetres off the stroke
  const qi = _rq.clone().invert(), out = V(); let arc = y - CONFIG.pencilBottom;
  for (let k = 0; k < 6; k++) {
    const u = THREE.MathUtils.clamp(1 - arc/PATH.len, 0, 1);
    PATH.curve.getPointAt(u, out).sub(_rp).applyQuaternion(qi);
    const e = y - out.y; if (Math.abs(e) < 1e-4) break; arc += e;
  }
  return out;
}
let wrapSign = 1;
function wrapHand(side, axisY, amt){
  const B = avatar.bones, H = B[side + 'Hand'], M = B[side + 'Finger'], F = avatar.fingers[side];
  if (!H || !M || amt <= 0) return;
  const Rw = CONFIG.poleR + .012;                                    // finger centre-line, just off the surface
  const G = avatar.grip?.[side];                                     // set where the wrist target is worked out: one contact point drives it all
  const h = wpos(H), u = G ? G.u.clone() : V(h.x, 0, h.z); if (u.lengthSq() < 1e-6) u.set(1,0,0); u.normalize();
  const fwd = V(0, 0, 1).applyQuaternion(avatar.root.quaternion).setY(0).normalize();   // fixed to her body, so it never flips mid-spin
  const s = G ? G.s : V().crossVectors(Y, u).dot(fwd) >= 0 ? 1 : -1, tan = G ? G.tan.clone() : V().crossVectors(Y, u).normalize().multiplyScalar(s);
  // the hand runs round the pencil's surface, palm on it, with a slight upward tilt
  aimWorld(H, M, segDir(H, M).lerp(G ? G.dir.clone() : V().addScaledVector(u, -.62).addScaledVector(tan, .78).addScaledVector(Y, .06).normalize(), amt));
  // turn the palm to face the pencil: twist the hand about its own length until the palm normal points at the pencil
  if (F.Index?.[0] && F.Pinky?.[0]) {
    const dir = segDir(H, M), across = wpos(F.Index[0]).sub(wpos(F.Pinky[0]));
    const palm = side === 'r' ? V().crossVectors(across, dir) : V().crossVectors(dir, across);
    const want = u.clone().negate(); palm.addScaledVector(dir, -palm.dot(dir)); want.addScaledVector(dir, -want.dot(dir));
    if (palm.lengthSq() > 1e-8 && want.lengthSq() > 1e-8) {
      palm.normalize(); want.normalize();
      const ang = Math.atan2(V().crossVectors(palm, want).dot(dir), palm.dot(want));   // signed, about the hand's own line: never flips
      const qs = new THREE.Quaternion().setFromAxisAngle(dir, ang*amt);
      H.getWorldQuaternion(_bw); H.parent.getWorldQuaternion(_pw);
      H.quaternion.copy(_pw.invert().multiply(qs.multiply(_bw)));
    }
    { const k = 1 - Math.exp(-S.dt*20), pq = FPREV.get(H); if (pq) H.quaternion.copy(pq.slerp(H.quaternion, k)); FPREV.set(H, H.quaternion.clone()); }   // the hand eases into its grip
  }
  for (const f of [...FINGERS, 'Thumb']) {
    const chain = F[f]; if (!chain || chain.some(b => !b)) continue;
    const dir = f === 'Thumb' ? -s : s, R = f === 'Thumb' ? Rw - .002 : Rw;   // thumb tucks close round the near side
    for (let k = 0; k < 3; k++) {
      const K = wpos(chain[k]), len = K.distanceTo(wpos(chain[k+1]));
      const cx = G?.c?.x || 0, cz = G?.c?.z || 0, phi = Math.atan2(K.z - cz, K.x - cx), step = dir*len/R*(f === 'Thumb' ? 1.25 : 1.05);   // follow the pole's surface, one joint at a time
      // next point on the pencil's surface circle at this height (angle grows anticlockwise seen from above)
      const T = V(cx + Math.cos(phi - step)*R, K.y, cz + Math.sin(phi - step)*R);
      aimWorld(chain[k], chain[k+1], segDir(chain[k], chain[k+1]).lerp(T.sub(K).normalize(), amt));
    }
  }
  smoothFingers(side, 22);
}
const FPREV = new Map();
function smoothFingers(side, rate){                                 // fingers ease to their new curl instead of snapping frame to frame
  const k = 1 - Math.exp(-S.dt*rate), F = avatar.fingers[side];
  for (const f of [...FINGERS, 'Thumb']) for (const b of (F[f] || []).slice(0, 3)) { if (!b?.isBone) continue;
    const pq = FPREV.get(b); if (pq) b.quaternion.copy(pq.slerp(b.quaternion, k)); FPREV.set(b, b.quaternion.clone()); }
}
function relaxHands(w, waveW){                                      // standing: a soft natural curl, not the borrowed finger motion
  for (const side of ['l','r']) {
    const amt = w*(side === 'r' ? 1 - waveW : 1), B = avatar.bones, H = B[side + 'Hand'], M = B[side + 'Finger'], F = avatar.fingers[side];
    if (amt <= 0 || !H || !M || !F.Index?.[0] || !F.Pinky?.[0]) { if (side === 'r' && waveW > 0) smoothFingers(side, 14); continue; }
    const dir = segDir(H, M), across = wpos(F.Index[0]).sub(wpos(F.Pinky[0]));
    const palm = (side === 'r' ? V().crossVectors(across, dir) : V().crossVectors(dir, across)).normalize();
    for (const f of [...FINGERS, 'Thumb']) { const ch = F[f]; if (!ch || ch.some(b => !b)) continue;
      for (let j = 0; j < 3; j++) aimWorld(ch[j], ch[j+1], segDir(ch[j], ch[j+1]).lerp(palm, amt*(f === 'Thumb' ? .12 : .16 + .1*j)).normalize()); }
    smoothFingers(side, 14);
  }
}

/* Feet always pointed: the foot carries on the line of the shin */
function pointFeet(flat = 0){
  const B = avatar.bones;
  for (const s of ['l','r']) {
    const leg = B[s + 'Leg'], foot = B[s + 'Foot'], toe = B[s + 'Toe'], end = B[s + 'ToeEnd'];
    if (!leg || !foot || !toe) continue;
    const shin = segDir(leg, foot), fwd = V(0,0,1).applyQuaternion(avatar.root.quaternion);
    const d = shin.clone().addScaledVector(fwd, .22).normalize().lerp(fwd.clone().addScaledVector(Y, -.3).normalize(), flat).normalize();
    aimWorld(foot, toe, d); if (end) aimWorld(toe, end, d);
  }
}

/* soft floor shadow for the landing */
const shadow = new THREE.Mesh(new THREE.CircleGeometry(.55, 32), new THREE.MeshBasicMaterial({ color:'#7a3550', transparent:true, opacity:0, depthWrite:false, fog:false }));
shadow.rotation.x = -Math.PI/2; shadow.scale.set(1, .55, 1); scene.add(shadow);
const poleShadow = new THREE.Mesh(new THREE.CircleGeometry(.22, 32), new THREE.MeshBasicMaterial({ color:'#0a3a8a', transparent:true, opacity:0, depthWrite:false, fog:false }));
poleShadow.rotation.x = -Math.PI/2; scene.add(poleShadow);   // where the path meets the floor: it stands on the ground too
shadow.visible = false; poleShadow.visible = false;   // contact shadows: neutral, not tinted
const floor = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#d0d0d0'); gr.addColorStop(.7, '#4a4a4a'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.CircleGeometry(9, 72), new THREE.MeshBasicMaterial({ color:'#EDECEA', fog:true, opacity:.4, alphaMap:new THREE.CanvasTexture(c), transparent:true, depthWrite:false }));
  m.rotation.x = -Math.PI/2; m.position.y = CONFIG.pencilBottom; m.receiveShadow = true; m.renderOrder = 0; scene.add(m); return m; })();   // a soft-edged floor that fades into the room
/* Contact shadows (the 6G way): a camera under the floor looks up, draws her and the pole as darkness that fades with height,
   blurs it twice, and lays it on the floor. Soft, grounded, right under the feet, whatever the camera does. */
const CS = (() => {
  const SIZE = 5.5, RES = 512, H = 2.8, rt = new THREE.WebGLRenderTarget(RES, RES), rtB = new THREE.WebGLRenderTarget(RES, RES);
  rt.texture.generateMipmaps = rtB.texture.generateMipmaps = false;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(Math.PI/2), new THREE.MeshBasicMaterial({ map:rt.texture, transparent:true, opacity:.48, depthWrite:false, fog:false }));
  plane.scale.y = -1; plane.renderOrder = 1; plane.visible = false; scene.add(plane);
  const cam = new THREE.OrthographicCamera(-SIZE/2, SIZE/2, SIZE/2, -SIZE/2, 0, H); cam.rotation.x = Math.PI/2; cam.layers.set(1); scene.add(cam);
  const depth = new THREE.MeshDepthMaterial(); depth.depthTest = depth.depthWrite = false;
  depth.onBeforeCompile = sh => { sh.uniforms.ucolor = { value:new THREE.Color('#1e1a17') };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 ucolor;\nvoid main() {').replace('vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'vec4( ucolor, pow( 1.0 - fragCoordZ, 1.6 ) * 1.6 );'); };
  const blurM = new THREE.ShaderMaterial({ uniforms:{ tDiffuse:{ value:null }, dir:{ value:new THREE.Vector2() } }, depthTest:false, depthWrite:false,
    vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader:'uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv; void main(){ float w0 = .227027, w1 = .1945946, w2 = .1216216, w3 = .054054, w4 = .016216; vec4 s = texture2D(tDiffuse, vUv)*w0; s += (texture2D(tDiffuse, vUv + dir)+texture2D(tDiffuse, vUv - dir))*w1; s += (texture2D(tDiffuse, vUv + dir*2.)+texture2D(tDiffuse, vUv - dir*2.))*w2; s += (texture2D(tDiffuse, vUv + dir*3.)+texture2D(tDiffuse, vUv - dir*3.))*w3; s += (texture2D(tDiffuse, vUv + dir*4.)+texture2D(tDiffuse, vUv - dir*4.))*w4; gl_FragColor = s; }' });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurM));
  const blur = (px) => { blurM.uniforms.tDiffuse.value = rt.texture; blurM.uniforms.dir.value.set(px/RES, 0); renderer.setRenderTarget(rtB); renderer.render(qs, qc);
    blurM.uniforms.tDiffuse.value = rtB.texture; blurM.uniforms.dir.value.set(0, px/RES); renderer.setRenderTarget(rt); renderer.render(qs, qc); };
  const cc = new THREE.Color(); const c = V();
  return { plane, update(){
    if (!avatar.ready) return; c.copy(wpos(avatar.bones.spine)).lerp(V(0, 0, 0), .35);   // centred between her and the pole, so both pools fit
    const y = CONFIG.pencilBottom; plane.position.set(c.x, y + .004, c.z); cam.position.set(c.x, y, c.z); plane.visible = true;
    const bg = scene.background, fog = scene.fog, prev = renderer.getRenderTarget(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc);
    plane.visible = false; scene.background = null; scene.fog = null; scene.overrideMaterial = depth;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; blur(2.4); blur(1.0);
    renderer.setRenderTarget(prev); renderer.setClearColor(cc, ca); scene.background = bg; scene.fog = fog; plane.visible = true; } };
})();
const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, .03, 40), MATS.stroke); poleBase.position.set(0, CONFIG.pencilBottom + .02, 0); poleBase.layers.enable(1); poleBase.userData.kind = 'pencil'; scene.add(poleBase);   // a real pole stands in a base
/* ───────── 7. MOTION STATE ───────── */
/* Wave twice, then bring the hand down. Plays once after landing, and again when the cursor finds her */
function playGesture(name, reps, then, tok){
  const A = avatar.acts, a = A[name], idle = A.idle, mx = avatar.mixer;
  a.reset(); a.setLoop(reps > 1 ? THREE.LoopRepeat : THREE.LoopOnce, reps); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(1).play();
  idle.crossFadeTo(a, .35, false);
  const done = e => { if (e.action !== a) return; mx.removeEventListener('finished', done); if (tok !== undefined && tok !== S.danceTok) return;
    idle.enabled = true; idle.setEffectiveWeight(1).play(); a.crossFadeTo(idle, .45, false);
    if (then) { let t = 0; const wait = ev => { t += ev?.dt || 0; }; gsap.delayedCall(.45, then); } };
  mx.addEventListener('finished', done);
}
function waveHello(delay = 0, talk = false){
  if (S.waving || S.land < .95) return;
  S.waving = true;
  if (avatar.acts?.wave) {                                           // land, one wave, then the first dance starts by itself so you learn she dances
    const tok = S.danceTok = (S.danceTok || 0) + 1;
    gsap.delayedCall(delay, () => { if (tok !== S.danceTok || S.land < .95) { S.waving = false; return; }
      playGesture('wave', 1, () => { if (tok !== S.danceTok) return; S.waving = false; gsap.delayedCall(.4, () => { if (tok === S.danceTok && S.land > .95) danceNext(true); }); }, tok); });
    return;
  }
  if (avatar.nod) { avatar.nod.reset().setEffectiveWeight(.8).play(); }
  gsap.timeline({ delay, onStart:() => { S.waveStart = S.t; }, onComplete:() => { S.waving = false; } })
    .to(S, { waveAmt:1, duration:.3, ease:'back.out(1.8)' })           // the hand pops up: excited, not polite
    .to(S, { waveAmt:0, duration:.5, ease:'power2.inOut' }, '+=1.7');
}
const hintEl = (() => { const el = document.createElement('div'); el.setAttribute('aria-live', 'polite');
  el.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:40;pointer-events:none;padding:9px 16px;border-radius:999px;background:#141414;color:#F2F2F2;font:500 11px/1 MDUI,'Helvetica Neue',Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:0;transition:opacity .45s";
  (document.querySelector('[data-playroot]') || document.body).appendChild(el); return el; })();
function hint(t){ if (!t) { hintEl.style.opacity = 0; return; } hintEl.textContent = t; hintEl.style.opacity = 1; gsap.delayedCall(4.2, () => { if (hintEl.textContent === t) hintEl.style.opacity = 0; }); }
const DANCES = () => ['chicken', 'dance', 'swing'].filter(k => avatar.acts?.[k]);
function danceNext(auto){                                            // at the floor a click is always the next dance: chicken, hip hop, swing, round again
  const A = avatar.acts, L = DANCES(); if (!A || !L.length || S.land < .95) return;
  const tok = S.danceTok = (S.danceTok || 0) + 1; S.dancing = true; S.waving = true;
  const name = L[S.danceI = ((S.danceI ?? -1) + 1) % L.length], a = A[name];
  for (const k in A) if (k !== name && A[k].isRunning()) A[k].fadeOut(.35);
  a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.enabled = true; a.setEffectiveWeight(1); a.fadeIn(.35).play();
  if (auto && !S.hinted) { S.hinted = true; hint('Click her for another dance'); } else hint(null);
  gsap.delayedCall(Math.min(14, a.getClip().duration*4), () => { if (tok === S.danceTok) danceStop(); });   // after a while she settles back to breathing by herself
}
function danceStop(){ const A = avatar.acts; if (!A) return; S.danceTok = (S.danceTok || 0) + 1; S.dancing = false; S.waving = false;
  const idle = A.idle; idle.enabled = true; idle.reset().setEffectiveWeight(1).fadeIn(.4).play(); for (const k in A) if (k !== 'idle' && A[k].isRunning()) A[k].fadeOut(.4); }
const S = { spinPhase:0, flickVel:0, dt:1/60, yV:0, spinA:0, spinAcc:0, entry:0, waveAmt:0, waveStart:0, waving:false, ring0:0, ringD:Math.PI, ringA:0, face:0, gripH:2.25, walk0:0, walkA:0, walkTotal:Math.PI*2, land:0, landing:false, intro:true, orbit:0, y:CONFIG.slideTop, yT:CONFIG.slideTop, yVel:0, camY:CONFIG.slideTop + 1.2, lastDot:null, spinAngle:0, spinVel:CONFIG.idleSpin, rot:0, rotVel:.06, flare:0, free:0, zero:false,
  floatPos:V(), floatVel:V(), floatQ:new THREE.Quaternion(), floatSpin:V(), t:0 };
const Y = V(0,1,0), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _fp = V(), _fh = V(), _sh = V(), _inv = new THREE.Quaternion(), _qm = new THREE.Quaternion(), _flipX = new THREE.Quaternion().setFromAxisAngle(V(1,0,0), Math.PI);
const _dd = V(), _d2 = V(), _d3 = V(), _q3 = new THREE.Quaternion();
function routine(){
  const p = THREE.MathUtils.clamp((CONFIG.slideTop - S.y)/(CONFIG.slideTop - CONFIG.slideBottom), 0, 1);
  let i = 0; while (i < MOVES.length - 1 && p >= MOVES[i+1].at) i++;
  const cur = MOVES[i], nxt = MOVES[i+1];
  let WS = [[cur, 1]];
  if (nxt && !nxt.land) { const w = THREE.MathUtils.smootherstep(p, cur.at + (nxt.at - cur.at)*.6, nxt.at); if (w > .001) WS = [[cur, 1 - w], [nxt, w]]; }  // hold the shape, then flow
  if (S.land > .001) {                                                // sink, straddle, rise
    const L = S.land, CHEESE = MOVES[MOVES.length - 1];
    const u = Math.min(1, L/.65);
    S.ringA = S.ring0 + S.ringD*THREE.MathUtils.smootherstep(u, 0, 1);   // walks round the pencil: eases in, eases out
    S.spinAngle = S.ringA;
    S.face = THREE.MathUtils.smootherstep(L, .3, .7);                // turn toward the camera as she slows
    const step = Math.sin(u*Math.PI*3)*.1*(1 - u);                    // small soft steps while she travels
    const give = Math.sin(Math.PI*Math.min(1, L/.4));                 // knees soften as the feet take the weight
    SPINOUT.pose.lUp = [.04, -1, .04 + step + .14*give]; SPINOUT.pose.rUp = [-.03, -1, .08 - step + .14*give];   // knees soften, they don't squat or bow out
    SPINOUT.pose.lLeg = [.02, -1, -.06 - .18*give]; SPINOUT.pose.rLeg = [-.01, -1, -.03 - .18*give];
    const WAVE = MOVES[MOVES.length - 1], up = S.waveAmt;            // right arm: up and waving, or relaxed by her side
    WAVE.pose.rArm = [-.5*up - .25*(1 - up), -.42*up - .96*(1 - up), .38*up + .05*(1 - up)];   // elbow out and a little up: eager, still not a stage wave   // upper arm out in front, hand beside the face
    WAVE.pose.rFore = [-.16*up - .1*(1 - up), .96*up - .95*(1 - up), .18*up + .25*(1 - up)];   // hand up by her head
    SPINOUT.gripScale = 1 - THREE.MathUtils.smootherstep(L, .4, .56);   // let go first, then step away
    { const rel = 1 - SPINOUT.gripScale, mix = (a, b) => a.map((v, i) => v + (b[i] - v)*rel);   // hands come down to her sides, no arms out
      SPINOUT.pose.lArm = mix([-.05,-.55,.83], [.22,-.96,.1 - 1.2*step]); SPINOUT.pose.lFore = mix([-.1,-.6,.8], [.12,-.93,.28 - .5*step]);
      SPINOUT.pose.rArm = [-.22,-.96,.1 + 1.2*step]; SPINOUT.pose.rFore = [-.12,-.93,.28 + .5*step]; }   // the free arm relaxes with a bend and swings with the steps   // the free arm hangs; the grip lifts it, never flung out
    if (L < .32) { const a = THREE.MathUtils.smootherstep(L, 0, .32); WS = [...WS.map(([m, w]) => [m, w*(1 - a)]), [SPINOUT, a]]; }
    else if (L < .48) WS = [[SPINOUT, 1]];
    else { const c = THREE.MathUtils.smootherstep(L, .48, 1); /* push off: step away as the hand lets go */ WS = c < 1 ? [[SPINOUT, 1 - c], [CHEESE, c]] : [[CHEESE, 1]]; }
  }
  return WS.filter(([, w]) => w > .0005).slice(-2);
}
function moveQuat(m, out){
  if (m.land) { const e = V(-1.0, 0, 0).applyAxisAngle(Y, S.ring0 + S.ringD);   // face the camera itself, not just its direction
    return out.setFromAxisAngle(Y, Math.atan2(camLocal.x - e.x, camLocal.z - e.z) + .16); }   // a gentle three-quarter turn
  if (m.ring) return out.setFromAxisAngle(Y, S.ringA).multiply(_qm.setFromAxisAngle(Y, 1.22)).slerp(_q3.setFromAxisAngle(Y, S.orbit), S.face);   // turning out of the spin to face you
  out.setFromAxisAngle(Y, S.spinAngle).multiply(_qm.setFromAxisAngle(Y, m.yaw)); if (m.flip) out.multiply(_flipX);
  return out;
}
const SPR = {}, OMEGA = { lUp:17, rUp:17, lLeg:15, rLeg:15, spine:13, spine1:12, spine2:11, lArm:10, rArm:10, lFore:9, rFore:9, neck:8.5, head:7 };
function poseDir(k, WS){
  _dd.set(0,0,0);
  for (const [m, w] of WS) {
    const a = m.pose[k] || POSE.spin[k]; _d2.set(...a).normalize();
    if (m.flare && POSE.flare[k]) _d2.lerp(_d3.set(...POSE.flare[k]).normalize(), S.flare*m.flare).normalize();
    _dd.addScaledVector(_d2, w);
  }
  _dd.normalize();
  if (POSE.free[k]) _dd.lerp(_d2.set(...POSE.free[k]).normalize(), S.free);
  if (LEGS.includes(k)) _dd.z += Math.sin(S.t*2.3 + (k[0]==='l'?0:.8))*.05*(1-S.free) + Math.sin(S.t*.9 + k.length)*.12*S.free;
  if (BODY.includes(k)) _dd.x += Math.sin(S.t*1.1)*.025;
  const land = WS.find(([m]) => m.land)?.[1] || 0;
  if (k === 'rFore' && land) _dd.x += Math.sin((S.t - S.waveStart)*12)*.15*land*S.waveAmt;   // a quick, happy wave from the elbow (about two a second)     // the wave, in front, side to side
  if (LEGS.includes(k)) _dd.z -= THREE.MathUtils.clamp(S.spinAcc*.05, -.45, .45)*(1 - land);   // legs trail when the spin speeds up
  if ((k === 'rUp' || k === 'rLeg') && S.entry < 1) _dd.lerp(_d2.set(-.45,-.25,.86).normalize(), Math.sin(Math.PI*S.entry)*.85*(1 - S.free));   // entry: outside leg swings through
  _dd.normalize();
  // spring per body part (hips and legs first, then spine and arms, head last), slightly underdamped so it settles
  const st = SPR[k] || (SPR[k] = { x:_dd.clone(), v:V() }), om = OMEGA[k] || 10, z = .62, h = Math.min(S.dt, 1/30);
  st.v.addScaledVector(_d3.copy(_dd).sub(st.x), om*om*h).multiplyScalar(1/(1 + 2*z*om*h));
  st.x.addScaledVector(st.v, h);
  return _dd.copy(st.x).normalize().applyQuaternion(avatar.root.quaternion);
}
function anchorOf(m){
  const B = avatar.bones;
  if (m.anchor === 'grip') return wpos(B.lHand);
  if (m.anchor === 'knee') return wpos(B.lLeg);
  if (m.anchor === 'thighs') return wpos(B.lUp).add(wpos(B.rUp)).add(wpos(B.lLeg)).add(wpos(B.rLeg)).multiplyScalar(.25);
  const lf = wpos(B.lToeEnd || B.lFoot), rf = wpos(B.rToeEnd || B.rFoot), low = Math.min(lf.y, rf.y);
  return lf.add(rf).multiplyScalar(.5).setY(low);
}
function targetOf(m){
  if (m.anchor === 'grip' || m.anchor === 'knee') { const y = S.y + (m.dy || 0), pc = poleAt(y); return V(-(CONFIG.poleR + (m.anchor === 'knee' ? .1 : .022)), y, 0).applyAxisAngle(Y, S.spinAngle).add(V(pc.x, 0, pc.z)); }
  if (m.anchor === 'thighs') return V(0, S.y + m.dy, 0);
  const a = m.ring ? S.ringA : S.ring0 + S.ringD;                    // on the ring round the pencil; the wave happens where the spin-out ended
  const off = THREE.MathUtils.smootherstep(S.land, .42, .8);          // she only steps away after her hand has let go
  const sc = CONFIG.modelHeight/2.2;                                // her feet stay clear of the pole: a bigger body needs more room
  return V(-(.42*sc + (m.land ? .62 : .22)*sc*off), 0, 0).applyAxisAngle(Y, a).setY(CONFIG.pencilBottom + .01);
}
let landed = false;
const good = { pos:V(), quat:new THREE.Quaternion(), bones:new Map(), ok:false };
function keepOrRestore(){                                            // safety net: if any number breaks, hold the last good pose
  const r = avatar.root, ok = [r.position.x, r.position.y, r.position.z, r.quaternion.w].every(Number.isFinite)
    && [...avatar.rest.keys()].every(b => Number.isFinite(b.quaternion.w));
  if (ok) { good.pos.copy(r.position); good.quat.copy(r.quaternion); for (const b of avatar.rest.keys()) (good.bones.get(b) || good.bones.set(b, new THREE.Quaternion()).get(b)).copy(b.quaternion); good.ok = true; return; }
  S.restores = (S.restores || 0) + 1;
  if (good.ok) { r.position.copy(good.pos); r.quaternion.copy(good.quat); for (const [b, q] of good.bones) b.quaternion.copy(q); }
  for (const k in SPR) delete SPR[k];
  for (const k of ['spinVel','spinA','spinAcc','yV']) if (!Number.isFinite(S[k])) S[k] = 0;
  if (!Number.isFinite(S.spinAngle)) S.spinAngle = 0;
}
function updateAvatar(dt){
  if (!avatar.ready) return;
  const root = avatar.root, B = avatar.bones, WS = routine();
  avatar.moves = WS;
  if (S.zero) {
    S.floatVel.addScaledVector(_fh.copy(S.floatPos).sub(S.floatHome || V()), -.9*dt);   // a soft tether to where she let go: she drifts and turns in frame, never floats off the top
    S.floatVel.x += Math.sin(S.t*.7)*.05*dt; S.floatVel.y += Math.cos(S.t*.5)*.05*dt;
    S.floatVel.multiplyScalar(1 - .7*dt);
    S.floatPos.addScaledVector(S.floatVel, dt);
    _q2.setFromEuler(new THREE.Euler(S.floatSpin.x*dt, S.floatSpin.y*dt, S.floatSpin.z*dt)); S.floatQ.multiply(_q2).normalize();
  }
  moveQuat(WS[0][0], _q1); if (WS[1]) _q1.slerp(moveQuat(WS[1][0], _q2), WS[1][1]);
  root.quaternion.copy(_q1).slerp(S.floatQ, S.free);
  root.position.set(0,0,0);
  if (avatar.mixer) {                                                // sample the natural motion first, keep it aside
    for (const [b, q] of avatar.rest) b.quaternion.copy(q);
    avatar.mixer.update(dt); avatar.clipQ = avatar.clipQ || new Map();
    if (avatar.retarget) avatar.retarget();                           // retarget in world space (see where the clips load)
  }
  for (const [b, q] of avatar.rest) b.quaternion.copy(q);
  for (const k of [...BODY, ...LEGS]) aimWorld(B[k], B[CHILD[k]], poseDir(k, WS));
  { // spotting: the head finds the viewer as she turns, within a natural neck range (split between neck and head), eased
    const fwd = V(0, 0, 1).applyQuaternion(root.quaternion).setY(0).normalize();
    const toCam = V(camLocal.x - root.position.x, 0, camLocal.z - root.position.z).normalize();
    let ang = Math.atan2(fwd.x*toCam.z - fwd.z*toCam.x, fwd.dot(toCam));   // signed, about the vertical
    ang = -THREE.MathUtils.clamp(ang, -1.05, 1.05)*(1 - S.free)*(1 - (WS.find(([m]) => m.land)?.[1] || 0));
    S.look = (S.look ?? 0) + (ang - (S.look ?? 0))*(1 - Math.exp(-S.dt*4));
    for (const [b, k] of [[B.neck, .45], [B.head, .55]]) { if (!b) continue;
      b.getWorldQuaternion(_bw); b.parent.getWorldQuaternion(_pw);
      b.quaternion.copy(_pw.invert().multiply(_q3.setFromAxisAngle(Y, S.look*k).multiply(_bw))); }
  }
  const armDir = {}; for (const k of ARMS) armDir[k] = poseDir(k, WS).clone();   // once per frame (the springs step here)
  for (const s of ['l','r']) {                                        // shoulders rise with the arm (no stiff, pinned shoulder)
    const sh = B[s + 'Sh'], arm = B[s + 'Arm']; if (!sh || !arm) continue;
    const up = armDir[s + 'Arm'].y, gripUp = (S.hands?.[s]?.g || 0)*(s === 'l' ? 1 : .4);
    const lift = THREE.MathUtils.clamp(Math.max((up - .25)/.75, gripUp), 0, 1)*.32;
    if (lift > 0) aimWorld(sh, arm, segDir(sh, arm).lerp(Y, lift));
  }
  for (const k of ARMS) aimWorld(B[k], B[CHILD[k]], armDir[k]);
  pointFeet(WS.reduce((a, [m, w]) => a + w*(m.land ? 1 : m.ring ? THREE.MathUtils.smoothstep(S.land, .08, .45)*.9 : 0), 0));   // balls of the feet first, rolling down to flat
  const stand = WS.find(([m]) => m.land)?.[1] || 0;                 // once standing, the real idle motion carries the body, feet included (applied after the pointed-feet rule)
  const clipW = avatar.acts ? Math.min(1, Object.values(avatar.acts).reduce((a, x) => a + (x.enabled ? x.getEffectiveWeight() : 0), 0)) : 1;   // a finished wave fading out still counts: no one-frame snap to the default pose
  if (avatar.clipQ && stand > 0 && clipW > .5) {                  // only a fully driven clip pose; a part-empty mixer would hand back the raw T-pose
    const waveArm = new Set([B.rArm, B.rFore, B.rHand, ...['Index','Middle','Ring','Pinky','Thumb'].flatMap(f => avatar.fingers.r[f] || [])]);
    const fingerSet = avatar.fingerSet || (avatar.fingerSet = new Set(['l','r'].flatMap(s => ['Index','Middle','Ring','Pinky','Thumb'].flatMap(f => avatar.fingers[s][f] || [])))); 
    const planted = avatar.planted || (avatar.planted = new Set(['lUp','lLeg','lFoot','lToe','rUp','rLeg','rFoot','rToe'].map(k => avatar.bones[k]).concat([avatar.bones.spine?.parent]).filter(Boolean)));   // hips and legs stay ours: the recorded idle has no hip movement, so its leg turns would slide her feet
    const waveW = avatar.acts?.wave?.enabled ? avatar.acts.wave.getEffectiveWeight() : 0; S.waveW = waveW;
    const rFingers = avatar.rFingerSet || (avatar.rFingerSet = new Set(['Index','Middle','Ring','Pinky','Thumb'].flatMap(f => avatar.fingers.r[f] || [])));
    const cw = THREE.MathUtils.smoothstep(clipW, .5, .98);
    for (const [b, q] of avatar.clipQ) { if (planted.has(b)) continue;
      if (fingerSet.has(b)) continue;
      if (waveArm.has(b) && waveW > .02) continue;                  // the recorded wave flaps the hand forward: the waving arm is drawn by waveHand instead
      b.quaternion.slerp(q, stand*cw*(waveArm.has(b) ? 1 - Math.max(S.waveAmt, S.waveArmW || 0) : 1)); }
  }
  waveHand(dt, stand);
  if (stand > 0) relaxHands(THREE.MathUtils.smoothstep(stand, .5, 1), Math.max(S.waveAmt, S.waveArmW || 0));
  if (stand > 0) {                                                  // GTA-style stance: body turned a little away, chest back toward you, eyes on the camera
    const k = THREE.MathUtils.smoothstep(stand, .3, 1), model = root.children[0];
    for (const b of [B.spine1, B.spine2]) if (b) { b.getWorldQuaternion(_bw); b.parent.getWorldQuaternion(_pw);
      b.quaternion.copy(_pw.invert().multiply(_q3.setFromAxisAngle(Y, -.05*k).multiply(_bw))); }
    if (B.head && B.neck && avatar.headRest) {
      root.updateMatrixWorld(true);
      const mq = model.getWorldQuaternion(new THREE.Quaternion()), rel = mq.clone().invert().multiply(B.head.getWorldQuaternion(new THREE.Quaternion()));
      const face = V(0, 0, 1).applyQuaternion(rel.multiply(avatar.headRest)).applyQuaternion(mq).normalize();   // where her face points now
      const want = V().subVectors(camLocal, wpos(B.head)); want.y = THREE.MathUtils.clamp(want.y, -.03, .08)*Math.hypot(want.x, want.z); want.normalize();   // level gaze: turn to you, chin never drops
      const q = new THREE.Quaternion().setFromUnitVectors(face, want), ang = 2*Math.acos(Math.min(1, Math.abs(q.w)));
      if (ang > 1e-4) q.slerp(new THREE.Quaternion(), Math.max(0, 1 - .6/ang));   // at most ~35 degrees: a glance, never a neck twist
      for (const [b, w] of [[B.neck, .4], [B.head, .6]]) { const qs = new THREE.Quaternion().slerp(q, w*k*.9);
        b.getWorldQuaternion(_bw); b.parent.getWorldQuaternion(_pw); b.quaternion.copy(_pw.invert().multiply(qs.multiply(_bw))); }
      const wv = Math.max(S.waveAmt, S.waveArmW || 0);
      if (wv > 0) { const tilt = new THREE.Quaternion().setFromAxisAngle(want, .14*wv*k);   // a happy head tilt while she waves
        B.head.getWorldQuaternion(_bw); B.head.parent.getWorldQuaternion(_pw); B.head.quaternion.copy(_pw.invert().multiply(tilt.multiply(_bw))); }
    }
  }
  root.updateMatrixWorld(true);
  const pos = V();                                                   // place the body so its anchor sits where it should
  for (const [m, w] of WS) pos.addScaledVector(targetOf(m).sub(anchorOf(m)), w);
  _fp.copy(S.floatPos); _fp.y += S.y; root.position.copy(pos).lerp(_fp, S.free);
  if (S.free > .001 && S.floatCenter) {                             // zero gravity: she turns about her middle, not her feet, so she floats in frame
    root.updateMatrixWorld(true);
    const C = wpos(B.spine).add(wpos(B.spine2)).multiplyScalar(.5);
    const want = S.floatCenter.clone().add(S.floatPos).sub(S.floatHome || S.floatPos); want.y += S.y;
    root.position.addScaledVector(want.sub(C), S.free); }
  { const landW = WS.find(([m]) => m.land)?.[1] || 0; if (landW*S.waveAmt > 0) root.position.y += Math.abs(Math.sin((S.t - S.waveStart)*6))*.035*S.waveAmt*landW; }   // happy little bounce while she waves
  root.updateMatrixWorld(true);
  { // she is a solid body and the curve is a solid object: nothing of her may pass through it.
    // Each part keeps its own clearance from the curve AT ITS OWN HEIGHT (the curve bends away from the straight line her pose was made on);
    // the deepest overlap pushes the whole body out sideways, eased, and the arms then reach back to the grip.
    const sc = CONFIG.modelHeight/2.2, R = CONFIG.poleR, B = avatar.bones;
    // whole limbs, not just joints: points all along each bone (a thigh can cross the curve between hip and knee)
    const segs = [[B.spine?.parent, B.spine2, .16, .17], [B.spine2, B.head, .14, .11], [B.lUp, B.lLeg, .09, .07], [B.rUp, B.rLeg, .09, .07], [B.lLeg, B.lFoot, .065, .055], [B.rLeg, B.rFoot, .065, .055]];
    if (S.free > .5) segs.push([B.lArm, B.lFore, .055, .05], [B.rArm, B.rFore, .055, .05], [B.lFore, B.lHand, .05, .045], [B.rFore, B.rHand, .05, .045]);   // floating: the arms are solid too (on the pole the hands hold it)
    const parts = []; for (const [a, b, ra, rb] of segs) if (a && b) { const A = wpos(a), Bb = wpos(b); for (let k = 0; k <= 4; k++) parts.push([A.clone().lerp(Bb, k/4), ra + (rb - ra)*k/4]); }
    const push = V(); let worst = 0;
    for (const [P, c] of parts) {
      const pc = poleAt(P.y), d = V(P.x - pc.x, 0, P.z - pc.z), r = d.length(), need = R + c*sc;
      if (r < need) { if (r < 1e-4) d.copy(P).sub(wpos(B.spine)).setY(0); if (d.lengthSq() < 1e-8) d.set(1, 0, 0);
        const over = need - r; d.normalize().multiplyScalar(over); if (over > worst) worst = over; push.add(d); } }
    if (push.lengthSq() > 0) push.setLength(worst);
    const land = WS.find(([m]) => m.land)?.[1] || 0;
    push.multiplyScalar(1 - land);
    if (S.free > .001 && push.lengthSq() > 0) {                   // floating: she bumps off the curve like a real body — the float itself moves away and loses some speed
      const n = push.clone().normalize(), vn = S.floatVel.dot(n); if (vn < 0) S.floatVel.addScaledVector(n, -1.6*vn); }   // a bump: the drift bounces off the curve
    S.bodyPush = S.bodyPush || V(); S.bodyPush.lerp(push, 1 - Math.exp(-dt*14));   // quick but never a jump
    if (S.bodyPush.lengthSq() > 1e-10) { root.position.add(S.bodyPush); root.updateMatrixWorld(true); }
    if (DEBUG) avatar.dbgPen = worst;
  }
  // hands: reach for the pencil and wrap round it, elbows bent away from the body
  const backW = 0;
  const torso = { a:wpos(B.spine), b:wpos(B.neck), r:.2*CONFIG.modelHeight/2.2 };   // the body the arms must stay out of
  const out = s => V(s === 'l' ? 1 : -.6, s === 'l' ? -.35 : -1, s === 'l' ? -.25 : .15).normalize().applyQuaternion(root.quaternion);   // elbows out wide when the hands are overhead
  for (const side of ['l','r']) {
    let g = 0; const T = V();
    for (const [m, w0] of WS) { const gr = m.grips.find(q => q.side === side); if (!gr) continue;
      const w = w0*(m.gripScale ?? 1); g += w;
      const P = m.back ? V(Math.sin(S.orbit), 0, Math.cos(S.orbit)).multiplyScalar(CONFIG.poleR + .05).add(V(Math.cos(S.orbit), 0, -Math.sin(S.orbit)).multiplyScalar(side === 'l' ? -.02 : .02)).setY(CONFIG.pencilBottom + S.gripH + gr.dy)
                       : V(-(CONFIG.poleR + .022), S.y + (m.dy || 0) + gr.dy, 0).applyAxisAngle(Y, S.spinAngle);
      T.addScaledVector(P, w); }
    g *= 1 - S.free;
    const HS = S.hands || (S.hands = { l:{ g:0, T:null }, r:{ g:0, T:null } }), hs = HS[side], k = 1 - Math.exp(-dt*7);
    hs.g += (g - hs.g)*(g > hs.g ? 1 - Math.exp(-dt*3.2) : k); g = hs.g;   // reach for the pencil gently, let go a little quicker
    if (g > .001 && T.lengthSq() > 0) {                               // smooth the target in the spinning frame, so it glides without lagging the spin
      const tt = T.clone().multiplyScalar(1/Math.max(1e-3, WS.reduce((a, [m, w]) => a + (m.grips.find(q => q.side === side) ? w*(m.gripScale ?? 1) : 0), 0))).applyAxisAngle(Y, -S.spinAngle);   // average of the grips actually in use
      hs.T = hs.T ? hs.T.lerp(tt, k) : tt; }
    if (!(g > .001 && hs.T)) hs.used = false;
    if (g > .001 && hs.T) {
      T.copy(hs.T).applyAxisAngle(Y, S.spinAngle);
      if (side === 'r' && !WS.some(([m]) => m.back)) {               // bottom hand: grip the nearest point of the pencil its arm can reach
        const sh = wpos(B.rArm), reachLen = (sh.distanceTo(wpos(B.rFore)) + wpos(B.rFore).distanceTo(wpos(B.rHand)))*.97, pcs = poleAt(sh.y);
        const u = V(sh.x - pcs.x, 0, sh.z - pcs.z); if (u.lengthSq() < 1e-6) u.set(1,0,0); u.normalize().multiplyScalar(CONFIG.poleR + .022);
        const hd = Math.hypot(sh.x - u.x, sh.z - u.z), v = Math.sqrt(Math.max(0, reachLen*reachLen - hd*hd));
        T.set(u.x, THREE.MathUtils.clamp(T.y, sh.y - v, sh.y + v*.3), u.z);
      }
      if (side === 'l') {                                              // top hand: never aim above what the arm can actually reach, or the hand stops short in mid-air
        const sh = wpos(B.lArm), reachLen = (sh.distanceTo(wpos(B.lFore)) + wpos(B.lFore).distanceTo(wpos(B.lHand)))*.95;
        for (let it = 0; it < 3; it++) { const pq = poleAt(T.y), hd = Math.hypot(sh.x - pq.x, sh.z - pq.z) + CONFIG.poleR*.5;
          const v = Math.sqrt(Math.max(0, reachLen*reachLen - hd*hd)); T.y = THREE.MathUtils.clamp(T.y, sh.y - v, sh.y + v); }
      }
      const pc = poleAt(T.y);                                           // grip the real pole at this height (it bends on the Bézier page)
      { // the grip, worked out from ONE point: where the pencil lies across the base of the fingers.
        // The wrist sits back from it by the palm's length, and the hand's line runs round the pencil from there.
        const palmL = wpos(B[side + 'Hand']).distanceTo(wpos(B[side + 'Finger']));
        const fwdB = V(0, 0, 1).applyQuaternion(root.quaternion).setY(0).normalize();
        T.x += pc.x; T.z += pc.z;                                        // targets were measured from the straight axis: move them onto the real pole
        const uC = V(T.x - pc.x, 0, T.z - pc.z); if (uC.lengthSq() < 1e-8) uC.set(-1, 0, 0); uC.normalize();
        const side_ = V().crossVectors(Y, uC).dot(fwdB);              // which way round the pole the hand wraps: only switches when clearly past side-on
        if (hs.sg === undefined) hs.sg = side_ >= 0 ? 1 : -1; else if (side_ > .3) hs.sg = 1; else if (side_ < -.3) hs.sg = -1;
        const sg = hs.sg, tn = V().crossVectors(Y, uC).normalize().multiplyScalar(sg);
        const dh = V().addScaledVector(uC, -.08).addScaledVector(tn, .99).addScaledVector(Y, .05).normalize();   // palm flat on the pole, wrist tucked in: a fist round it, not a hook beside it
        const C = uC.clone().multiplyScalar(CONFIG.poleR + .012).add(V(pc.x, 0, pc.z)).setY(T.y);
        avatar.grip = avatar.grip || {}; avatar.grip[side] = { u:uC, s:sg, tan:tn, dir:dh, c:pc };
        T.copy(C).addScaledVector(dh, -palmL);
      }
      const now = wpos(B[side + 'Hand']);
      const goal = now.lerp(T, g).applyAxisAngle(Y, -S.spinAngle); goal.y -= S.y;   // cap the hand's speed relative to the spin and the slide, so it can never jump
      hs.last = hs.last && hs.used ? hs.last : goal.clone(); const step = goal.clone().sub(hs.last), maxStep = 2.6*dt;
      if (step.length() > maxStep) step.setLength(maxStep); hs.last.add(step); hs.used = true;
      const aim = hs.last.clone(); aim.y += S.y;
      aim.applyAxisAngle(Y, S.spinAngle);
      const shY = wpos(B[side + 'Arm']).y, over = THREE.MathUtils.smoothstep(aim.y - shY, -.15, .25);   // how far above the shoulder the hand is
      const low = V(side === 'l' ? .35 : -.35, -1, -.2).normalize().applyQuaternion(root.quaternion);    // elbow down and a little back
      reach(B[side + 'Arm'], B[side + 'Fore'], B[side + 'Hand'], aim, low.lerp(out(side), over).normalize(), torso);
      if (DEBUG) { avatar.dbgMiss = avatar.dbgMiss || {}; avatar.dbgMiss[side] = wpos(B[side + 'Hand']).distanceTo(T); avatar.dbgAim = avatar.dbgAim || {}; avatar.dbgAim[side] = wpos(B[side + 'Hand']).distanceTo(aim); }
      wrapHand(side, T.y, g);
    }
  }
  B.spine2.getWorldPosition(_sh);
  avatar.proxy.position.copy(_sh).y -= .25; avatar.proxy.quaternion.copy(root.quaternion);
  himBody.velocity.set((_sh.x-himBody.position.x)/Math.max(dt,1e-3), (_sh.y-himBody.position.y)/Math.max(dt,1e-3), (_sh.z-himBody.position.z)/Math.max(dt,1e-3));
  keepOrRestore();
  himBody.position.set(_sh.x, _sh.y, _sh.z);
  const land = WS.find(([m]) => m.land)?.[1] || 0;
  if (land*S.waveAmt > 0) aimWorld(B.rHand, B.rFinger, segDir(B.rHand, B.rFinger).lerp(segDir(B.rFore, B.rHand), land*S.waveAmt));   // waving hand straight up, palm to you
  const lf = wpos(B.lFoot), rf = wpos(B.rFoot); shadow.position.set((lf.x+rf.x)/2, CONFIG.pencilBottom + .005, (lf.z+rf.z)/2); shadow.material.opacity = S.land*.18; poleShadow.position.set(0, CONFIG.pencilBottom + .004, 0); poleShadow.material.opacity = .16;   // the path always stands on the ground, so its end never looks cut off in mid-air
}

/* ───────── 8. CARDS: springs to their slots, or free in zero gravity ───────── */
const _p = V(), _q = new THREE.Quaternion(), _err = new THREE.Quaternion(), _n = V(), _vel = V();
function updateCards(dt){
  for (const c of cards) {
    const b = c.body;
    c.ret = Math.min(1, c.ret + dt*.8);
    if (!S.zero && c !== drag.card) {
      if (c.ret >= 1) {                                                    // on the helix: exactly in place, like 6G
        const sp = slotPos(c), qd = slotQuat(c); b.position.set(sp.x, sp.y, sp.z); b.velocity.set(0,0,0);
        b.quaternion.set(qd.x, qd.y, qd.z, qd.w); b.angularVelocity.set(0,0,0); continue; }
      const sp = slotPos(c), k = 14*c.ret*c.ret, damp = 4.5*c.ret;
      b.velocity.x += (k*(sp.x-b.position.x) - damp*b.velocity.x)*dt;
      b.velocity.y += (k*(sp.y-b.position.y) - damp*b.velocity.y)*dt;
      b.velocity.z += (k*(sp.z-b.position.z) - damp*b.velocity.z)*dt;
      const qd = slotQuat(c);
      _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
      _err.copy(qd).multiply(_q.invert()); if (_err.w < 0) { _err.x*=-1; _err.y*=-1; _err.z*=-1; _err.w*=-1; }
      const ang = 2*Math.acos(Math.min(1, _err.w)), s = Math.sqrt(1 - _err.w*_err.w) || 1, g = 5*c.ret, m = Math.min(1, dt*6);
      b.angularVelocity.x += ((_err.x/s)*ang*g - b.angularVelocity.x)*m;
      b.angularVelocity.y += ((_err.y/s)*ang*g - b.angularVelocity.y)*m;
      b.angularVelocity.z += ((_err.z/s)*ang*g - b.angularVelocity.z)*m;
    } else if (S.zero && c !== drag.card) {
      _p.set(b.position.x, b.position.y, b.position.z);
      const lim = 4.6, out = _p.length() - lim;
      if (out > 0) b.velocity.vadd(new CANNON.Vec3(-_p.x/_p.length()*out*2*dt, -_p.y/_p.length()*out*2*dt, -_p.z/_p.length()*out*2*dt), b.velocity);
      if (Math.abs(b.position.z) > 3.4) b.velocity.z -= Math.sign(b.position.z)*dt*1.2;
    }
  }
}
function syncCards(){
  for (const c of cards) {
    const b = c.body;
    c.mesh.position.set(b.position.x, b.position.y, b.position.z);
    c.mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    _n.set(0,0,1).applyQuaternion(c.mesh.quaternion);
    _vel.set(b.velocity.x, b.velocity.y, b.velocity.z);
    const target = THREE.MathUtils.clamp(-_vel.dot(_n)*.05, -.32, .32);
    c.bend += (target - c.bend)*.15;
    c.mats[0].userData.uBend.value = c.mats[1].userData.uBend.value = c.bend;
    const hov = +(hoverCard === cards.indexOf(c));
    c.press = ease(c.press, hov, 7, S.dt); c.hover = ease(c.hover || 0, hov, 9, S.dt);
    c.delay ??= Math.random();
    const hideRaw = THREE.MathUtils.clamp((S.hide || 0)*1.7 - c.delay*.7, 0, 1), hv = hideRaw*hideRaw;
    c.mesh.scale.setScalar((1 + c.press*.1)*(1 - hv*.1));
    if (hv > 0) { c.mesh.position.y += hv*(c.delay - .5)*2*HELIX.sc; c.mesh.position.addScaledVector(_n.set(c.mesh.position.x, 0, c.mesh.position.z).normalize(), -hv*2.6*HELIX.sc); }
    const N = HELIX.n, n = Math.abs(helixN(c)), t = THREE.MathUtils.clamp((n - (N/2 - 1.6))/((N/2 - .3) - (N/2 - 1.6)), 0, 1);
    c.dim = ease(c.dim || 0, inFilter(c) ? 0 : .72, 6, S.dt);
    { // once she is standing for the hi, a card drifting between the lens and her goes see-through, so it never blocks her
      let occ = 0;
      if (false) { const A = camera.position, Bf = S.focus, ab = _n.copy(Bf).sub(A), L2 = ab.lengthSq();
        const tt = THREE.MathUtils.clamp(_vel.copy(c.mesh.position).sub(A).dot(ab)/L2, 0, 1);
        if (tt < .97) { const dd = c.mesh.position.distanceTo(_vel.copy(A).addScaledVector(ab, tt)); occ = 1 - THREE.MathUtils.smoothstep(dd, .75, 1.45); } }
      c.occ = ease(c.occ || 0, occ, 8, S.dt); }
    c.fade = Math.max(c.ret >= 1 ? t*t*(3 - 2*t) : 0, c.dim, THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((S.hide || 0)*1.7 - c.delay*.7, 0, 1), 0, .75));
    c.peel = ease(c.peel || 0, hov, hov ? 5 : 8, S.dt);
    for (const m of c.mats) { m.userData.uOcc.value = c.occ || 0; m.userData.uHover.value = c.hover; m.userData.uFade.value = c.fade; m.userData.uPeel.value = c.peel; }
    c.mesh.visible = c.fade < .99;
    for (const m of c.mats) m.userData.uFade.value = Math.min(c.fade, .995);
  }
}

/* ───────── 9. MOUSE-TRAIL DISTORTION (ping-pong render targets) ───────── */
const quadCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1), quadGeo = new THREE.PlaneGeometry(2,2);
let rtScene, rtMask, rtBehind;
const maskMat = new THREE.MeshBasicMaterial({ color:0xffffff, fog:false }), occludeMat = new THREE.MeshBasicMaterial({ colorWrite:false });
/* 6G's cursor trail, ported from their source: a coarse grid over the screen, stamped on the CPU as the pointer moves,
   decaying fast; shown only on her, as colour added on top (weak = red, strong = pink, strongest clips to white) */
/* 6G's surroundings, from their source: the spiral drifts on its own (.5 cards/s), slows to 20% while a card is hovered,
   the wheel adds a push that fades (rate 1.4); speeds ease at rate 5; the camera follows the mouse (rate 3) */
const SIX = { drift:.5, hoverPace:.2, pushGain:.45, pushMax:14*.45, pushFade:1.4, speedEase:5, cam:[.96, .576], camEase:3, camRef:14.3, band:.12 };
const ease = (a, b, rate, dt) => a + (b - a)*(1 - Math.exp(-rate*dt));
const BEND = { left:0, spin:0, across:0, along:0 };                    // 6G's followBend: cards arch with the wheel and settle
function bendInput(d, t = .005, n = .004){ BEND.left -= d*t; BEND.spin = THREE.MathUtils.clamp(BEND.spin + d*n, -2, 2); }
function followBend(dt){ const t = dt*60; if (t <= 0) return; const n = BEND.left*(1 - .9**t); BEND.left -= n; BEND.spin *= .92**t;
  BEND.across += (THREE.MathUtils.clamp(BEND.spin*.1, -.25, .25) - BEND.across)*(1 - .92**t);
  BEND.along += (THREE.MathUtils.clamp(n/t*8, -.15, .15) - BEND.along)*(1 - .88**t);
  CARD_U.bendH.value = BEND.across; CARD_U.bendV.value = BEND.along; }
const PT = { cr:.6, lr:202, size:1.4, brush:.05, strength:.7, decay:.83, warp:.5, blur:.02, intensity:5.5, bloom:.05 };
if (reduced) PT.strength = 0;
const PTG = Math.max(8, Math.round(PT.lr/(PT.cr*PT.size)));
const ptData = new Float32Array(4*PTG*PTG), ptTex = new THREE.DataTexture(ptData, PTG, PTG, THREE.RGBAFormat, THREE.FloatType);
ptTex.minFilter = ptTex.magFilter = THREE.NearestFilter; ptTex.needsUpdate = true;
const pt = { prev:null, x0:PTG, x1:-1, y0:PTG, y1:-1, on:false };
function ptShape(x, y){ const n = +(Math.abs(x) <= .1 || Math.abs(y) <= .1), r = +(1 - Math.abs((x - y)*Math.SQRT1_2) >= .92), i = +(1 - Math.abs((x + y)*Math.SQRT1_2) >= .92); return Math.min(1, 1 - n + Math.min(1, r + i)); }
function ptStamp(px, py, vx, vy, frames, w){
  const s = PTG*PT.brush*PT.cr, c = px*.5*PTG - s*.5, l = (2 - py)*.5*PTG + s*.5;
  const u = PT.lr/2*vx, d = -vy*(PT.lr/2), f = Math.hypot(u, d)**.9;
  const p = Math.sign(u)*Math.abs(u)**.9, m = Math.sign(d)*Math.abs(d)**.9, h = Math.hypot(p, m) || 1, g = p/h, gy = m/h;
  const ex0 = Math.max(0, Math.floor(c - s)), ex1 = Math.min(PTG - 1, Math.ceil(c + s)), ey0 = Math.max(0, Math.floor(l - s)), ey1 = Math.min(PTG - 1, Math.ceil(l + s));
  if (ex0 > ex1 || ey0 > ey1) return;
  pt.x0 = Math.min(pt.x0, ex0); pt.x1 = Math.max(pt.x1, ex1); pt.y0 = Math.min(pt.y0, ey0); pt.y1 = Math.max(pt.y1, ey1);
  for (let e = ex0; e <= ex1; e++) for (let t = ey0; t <= ey1; t++) {
    const nx = e + .5 - c, ny = t + .5 - l, uu = nx*nx + ny*ny; if (uu >= s*s || uu <= 0) continue;
    const dd = ptShape(nx/s, ny/s)*(1 - Math.sqrt(uu)/s)**2.6*2; if (dd <= 0) continue;
    const q = .3*PT.strength*dd*f*frames*w, k = 4*(e + PTG*t);
    ptData[k] += q*-g; ptData[k + 1] += q*gy; ptData[k + 2] = Math.min(1, ptData[k + 2] + q);
  }
}
function ptUpdate(dt){
  const t = dt*60; if (t <= 0) return;
  const r = mouse.in ? { x:THREE.MathUtils.clamp(mouse.x/innerWidth*2, 0, 2), y:THREE.MathUtils.clamp(mouse.y/innerHeight*2, 0, 2) } : null;
  if (r && !pt.prev) pt.prev = { ...r };
  const vx = r && pt.prev ? (r.x - pt.prev.x)/t : 0, vy = r && pt.prev ? (r.y - pt.prev.y)/t : 0;
  if (r) pt.prev = { ...r }; else pt.prev = null;
  const moving = (vx !== 0 || vy !== 0) && !!r;
  if (!moving && pt.x0 > pt.x1) return;
  const k = PT.decay**t; let most = 0;
  for (let y = pt.y0; y <= pt.y1; y++) for (let i = 4*(pt.x0 + PTG*y), end = 4*(pt.x1 + PTG*y); i <= end; i += 4) {
    const a = ptData[i] *= k, b = ptData[i + 1] *= k, c = ptData[i + 2] *= k; most = Math.max(most, c, Math.abs(a), Math.abs(b)); }
  if (moving) { const n = Math.round(1/PT.cr); for (let j = 1; j <= n; j++) ptStamp(r.x - vx*t*(1 - j/n), r.y - vy*t*(1 - j/n), vx, vy, t, 1/(PT.cr*n)); }
  else if (most < .001) { for (let y = pt.y0; y <= pt.y1; y++) ptData.fill(0, 4*(pt.x0 + PTG*y), 4*(pt.x1 + PTG*y + 1)); pt.x0 = pt.y0 = PTG; pt.x1 = pt.y1 = -1; }
  pt.on = pt.x0 <= pt.x1; ptTex.needsUpdate = true;
}
const PT_COL = ['#ff3a2a', '#f2190f', '#e00b05'].map(h => new THREE.Color().setRGB(...[1,3,5].map(i => parseInt(h.slice(i, i + 2), 16)/255)));   // cursor trail: all red now (was red, pink, rose)
const compMat = new THREE.ShaderMaterial({
  uniforms:{ uBand:{value:.12}, tScene:{value:null}, tMask:{value:null}, uTrail:{value:ptTex}, uTrailOn:{value:0}, uTrailBlur:{value:PT.blur*PT.cr}, uTrailWarp:{value:PT.warp*PT.cr},
    uTrailLow:{value:PT_COL[0]}, uTrailMid:{value:PT_COL[1]}, uTrailHigh:{value:PT_COL[2]}, uTrailGlow:{value:new THREE.Vector2(PT.intensity, PT.bloom)} },
  vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader:`uniform sampler2D tScene, tMask, uTrail; uniform float uBand, uTrailOn, uTrailBlur, uTrailWarp; uniform vec3 uTrailLow, uTrailMid, uTrailHigh; uniform vec2 uTrailGlow; varying vec2 vUv;
    vec4 trailField(vec2 uv){ float r = uTrailBlur;                       // 9 taps, 1 2 1: the blocks stay crisp, their levels soften
      return (texture2D(uTrail, uv + vec2(-r,-r)) + texture2D(uTrail, uv + vec2(r,-r)) + texture2D(uTrail, uv + vec2(-r,r)) + texture2D(uTrail, uv + vec2(r,r))
        + 2.*(texture2D(uTrail, uv + vec2(0.,-r)) + texture2D(uTrail, uv + vec2(-r,0.)) + texture2D(uTrail, uv + vec2(r,0.)) + texture2D(uTrail, uv + vec2(0.,r)))
        + 4.*texture2D(uTrail, uv)) / 16.; }
    vec3 trailColor(float b){ float speed = clamp(b, 0., 1.);
      vec3 ramp = mix(mix(uTrailLow, uTrailMid, smoothstep(0., .5, speed)), uTrailHigh, smoothstep(.5, 1., speed));
      float glow = clamp(pow(uTrailGlow.y / max(1. - speed, .001), 1.4), 0., 4.);
      return ramp * speed * (1. + glow) * uTrailGlow.x; }
    vec2 lens(vec2 uv, float spread){                                  // 6G's edge bands: wider toward the edge, pulled along to it
      float d = min(uv.y, 1. - uv.y), t = clamp(1. - d/uBand, 0., 1.), k = t*t*(3. - 2.*t)*spread;
      float x = .5 + (uv.x - .5)/(1. + .3*k);
      float ds = uBand - max(uBand - d, 0.)/(1. + .9*k); ds = d < uBand ? ds : d;
      return vec2(x, uv.y < .5 ? ds : 1. - ds); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      if (min(vUv.y, 1. - vUv.y) < uBand) { c = texture2D(tScene, lens(vUv, 1.)).rgb; c.r = texture2D(tScene, lens(vUv, 1.1)).r; c.b = texture2D(tScene, lens(vUv, .9)).b; }
      if (uTrailOn > .5) {
        vec4 field = trailField(vUv);
        float body = texture2D(tMask, vUv).r;
        if (body > .002) {
          vec2 wuv = vUv + field.rg * uTrailWarp;                          // her picture nudged along the stroke
          vec3 her = mix(c, texture2D(tScene, wuv).rgb, texture2D(tMask, wuv).r);
          // her clothes and skin are light where his are black: under the trail she first goes dark (like his hoodie), so the same
          // added colour reads the same - red at the edge, deeper red, then burning white
          vec3 disp = sRGBTransferOETF(vec4(her, 1.)).rgb;
          disp = mix(disp, disp * vec3(.16, .1, .12), smoothstep(.0, .22, field.b));
          vec3 shown = clamp(disp + trailColor(min(1., field.b * 1.6)), 0., 1.);   // added on display values, as 6G does
          // the burnt-white core: read from the unblurred blocks, so it is solid white squares with hard edges down the stroke
          float raw = texture2D(uTrail, vUv).b;
          shown = mix(shown, vec3(1.), step(.3, raw) * step(.22, field.b));
          c = mix(c, sRGBTransferEOTF(vec4(shown, 1.)).rgb, body);
        }
      }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
const compQuad = new THREE.Mesh(quadGeo, compMat);
function makeTargets(w, h){
  [rtScene, rtMask, rtBehind].forEach(t => t && t.dispose());
  rtBehind = new THREE.WebGLRenderTarget(Math.max(64, Math.round(w*DPR*.6)), Math.max(64, Math.round(h*DPR*.6)), { type:THREE.HalfFloatType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
  LOOK.behind.value = rtBehind.texture;
  rtMask = new THREE.WebGLRenderTarget(Math.max(64, Math.round(w/2)), Math.max(64, Math.round(h/2)), { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
  rtScene = new THREE.WebGLRenderTarget(w*DPR, h*DPR, { type:THREE.HalfFloatType, samples:4 });

}

function resize(){
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  renderer.getDrawingBufferSize(RISO.res.value); RISO.dpr.value = renderer.getPixelRatio();
  camera.aspect = w/h;
  camera.userData.dist = w/h < .8 ? 7.8 : w/h < 1.2 ? 6.4 : 5.5;
  camera.updateProjectionMatrix();
  makeTargets(w, h);
}
addEventListener('resize', resize); resize();

/* ───────── 10. POINTER: hover tags, grab and throw, flick to spin ───────── */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const camLocal = V(), _rp = V(), _rc = V(), _rq = new THREE.Quaternion(), _rv = V();
/* ───────── PEN TOOL: anchors (squares) and mirrored handles (circles), drawn over the scene like Figma ───────── */
const penUI = $('#pen-ui'), SVGNS = 'http://www.w3.org/2000/svg';
const penEls = [];
const mk = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (attrs.class === 'hit') penUI.insertBefore(e, penUI.firstChild); else penUI.appendChild(e); return e; };
function makePenEls(){
  penUI.replaceChildren(); penEls.length = 0;
  PATH.anchors.forEach((A, i) => {
    const last = i === PATH.anchors.length - 1, first = i === 0;
    const o = { lIn: first ? null : mk('line', {}), lOut: mk('line', {}),
      tIn: first ? null : mk('circle', { r:13, class:'hit' }), tOut: mk('circle', { r:13, class:'hit' }), tA: last ? null : mk('circle', { r:14, class:'hit' }),
      hIn: first ? null : mk('circle', { r:4, class:'h' + (last ? ' lock' : '') }), hOut: mk('circle', { r:4, class:'h' + (last ? ' lock' : '') }),
      a: mk('rect', { width:8, height:8, class:'a' + (last ? ' lock' : '') }) };
    if (last) o.a.style.cursor = 'default';
    const grab = (el, part) => el && el.addEventListener('pointerdown', e => penDown(e, i, part, el));
    grab(o.a, last ? null : 'a'); grab(o.hIn, 'in'); grab(o.hOut, 'out');
    grab(o.tA, 'a'); grab(o.tIn, 'in'); grab(o.tOut, 'out');
    for (const [t, v] of [[o.tA, o.a], [o.tIn, o.hIn], [o.tOut, o.hOut], [o.a, o.a], [o.hIn, o.hIn], [o.hOut, o.hOut]]) if (t && v) {
      t.addEventListener('pointerenter', () => { pen.hover++; v.classList.add('on'); });
      t.addEventListener('pointerleave', () => { pen.hover = Math.max(0, pen.hover - 1); if (pen.el !== v) v.classList.remove('on'); }); }
    penEls.push(o);
  });
}
const _pp = V(), _pq = V();
function toScreen(v){ _pp.copy(v).project(camera); return { x:(_pp.x + 1)/2*innerWidth, y:(1 - _pp.y)/2*innerHeight, ok:_pp.z < 1 && _pp.z > -1 }; }
const setXY = (el, a, b, tag) => { if (!el) return; if (tag === 'line') { el.setAttribute('x1', a.x); el.setAttribute('y1', a.y); el.setAttribute('x2', b.x); el.setAttribute('y2', b.y); } };
function drawPenTool(){
  if (penUI.classList.contains('off')) return;
  camera.updateMatrixWorld();
  { let near = pen.i >= 0 || pen.hover > 0;                            // is the cursor within reach of the path on screen?
    if (!near && mouse.in && PATH.curve) for (let i = 0; i <= 40 && !near; i++) { const q = toScreen(PATH.curve.getPointAt(i/40, _pq)); if (q.ok && Math.hypot(q.x - mouse.x, q.y - mouse.y) < 90) near = true; }
    penUI.classList.toggle('near', near); }
  PATH.anchors.forEach((A, i) => {
    const o = penEls[i], P = toScreen(A.p), hi = toScreen(A.p.clone().sub(A.h)), ho = toScreen(A.p.clone().add(A.h));
    const vis = P.ok && P.y > -80 && P.y < innerHeight + 80;
    for (const el of [o.a, o.hIn, o.hOut, o.lIn, o.lOut, o.tA, o.tIn, o.tOut]) if (el) el.style.display = vis ? '' : 'none';
    if (!vis) return;
    o.a.setAttribute('x', P.x - 4); o.a.setAttribute('y', P.y - 4);
    if (o.tA) { o.tA.setAttribute('cx', P.x); o.tA.setAttribute('cy', P.y); }
    if (o.tIn) { o.tIn.setAttribute('cx', hi.x); o.tIn.setAttribute('cy', hi.y); }
    o.tOut.setAttribute('cx', ho.x); o.tOut.setAttribute('cy', ho.y);
    if (o.hIn) { o.hIn.setAttribute('cx', hi.x); o.hIn.setAttribute('cy', hi.y); setXY(o.lIn, P, hi, 'line'); }
    o.hOut.setAttribute('cx', ho.x); o.hOut.setAttribute('cy', ho.y); setXY(o.lOut, P, ho, 'line');
  });
}
const DEBUG = location.hash.includes('debug');
const dbgEl = DEBUG ? document.body.appendChild(Object.assign(document.createElement('div'), { style:'position:fixed;left:10px;bottom:36px;z-index:99;font:13px monospace;background:#ff0;color:#000;padding:4px 6px' })) : null;
const pen = { i:-1, part:null, el:null, plane:new THREE.Plane(), off:V(), hover:0, hold:0 };
function penDown(e, i, part, el){
  if (!part) return;
  e.stopPropagation(); e.preventDefault();
  const A = PATH.anchors[i], pt = part === 'a' ? A.p.clone() : part === 'out' ? A.p.clone().add(A.h) : A.p.clone().sub(A.h);
  pen.i = i; pen.part = part; pen.el = el; el.classList.add('on'); document.body.classList.add('pen-drag');
  pen.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(), pt);
  ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); ray.setFromCamera(ndc, camera);
  const hit = ray.ray.intersectPlane(pen.plane, V()); pen.off.copy(hit ? pt.clone().sub(hit) : V());
  sfx.grab?.();
}
hxOn('pointermove', e => {
  if (pen.i < 0) return;
  ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); ray.setFromCamera(ndc, camera);
  const hit = ray.ray.intersectPlane(pen.plane, V()); if (!hit) return; hit.add(pen.off);
  const A = PATH.anchors[pen.i], last = pen.i === PATH.anchors.length - 1, MAXR = 2.2, MAXH = 4.5;
  if (pen.part === 'a') {                                   // anchors slide sideways only, so the pencil never gets shorter than her slide
    const y = A.p.y; A.p.copy(hit).setY(y);
    const r = Math.hypot(A.p.x, A.p.z); if (r > MAXR) { A.p.x *= MAXR/r; A.p.z *= MAXR/r; }
  } else {
    const h = hit.sub(A.p); if (pen.part === 'in') h.negate();   // mirrored handles: drag one, the other follows
    if (last) h.set(0, Math.min(-.3, h.y), 0);              // the floor end stays vertical
    if (h.y > -.25) h.y = -.25;                             // handles keep pointing downhill: no loops back up the pencil
    if (h.length() > MAXH) h.setLength(MAXH);
    A.h.copy(h);
  }
  PATH.dirty = true;
}, true);
hxOn('pointerup', () => { if (pen.i < 0) return; pen.hold = 1.4; pen.el?.classList.remove('on'); document.body.classList.remove('pen-drag'); pen.i = -1; });

makePenEls();

const mouse = { x:innerWidth/2, y:innerHeight/2, px:innerWidth/2, py:innerHeight/2, moved:false };
const drag = { card:null, constraint:null, joint:new CANNON.Body({ mass:0 }), plane:new THREE.Plane(), downAt:0, sx:0, sy:0, flick:false, lx:0, ly:0 };
drag.joint.collisionFilterGroup = 0; drag.joint.collisionFilterMask = 0; world.addBody(drag.joint);
const tag = $('#tag'), tagTxt = $('#tagtxt'), marks = document.querySelectorAll('.cursor-mark'), follow = { classList:{ toggle:(c, on) => marks.forEach(m => m.classList.toggle(c, on)), add:c => marks.forEach(m => m.classList.add(c)), remove:c => marks.forEach(m => m.classList.remove(c)), contains:c => marks[0].classList.contains(c) } };
const ICON = {
  drag:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4'/%3E%3C/svg%3E\")",
  spin:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 12a8 8 0 1 1-3-6.2M20 4v5h-5'/%3E%3C/svg%3E\")"
};
let tagState = '';
function setTag(state, text){
  if (state === tagState) return; tagState = state;
  follow.classList.toggle('tagged', !!state);
  if (!state) { tag.classList.remove('is-shown'); return; }
  tagTxt.textContent = text; tag.style.setProperty('--icon', state === 'card' ? ICON.drag : ICON.spin);
  tag.classList.remove('is-shown'); void tag.offsetWidth; tag.classList.add('is-shown');
}
// as on 6G (GSAP quickTo): the square and the tag catch up fast (.15s, power2.out), the label trails a little (.3s, power3.out)
const cursorParts = [['.cursor-cube', { duration:.15, ease:'power2.out' }], ['.cursor-tagbox', { duration:.05, ease:'power2.out' }], ['.cursor-lab', { duration:.05, ease:'power2.out' }]]
  .map(([sel, o]) => { const el = $(sel); return [gsap.quickTo(el, 'x', o), gsap.quickTo(el, 'y', o)]; });
let cursorInside = false;
const xTo = x => cursorParts.forEach(([fx]) => fx(x)), yTo = y => cursorParts.forEach(([, fy]) => fy(y));
function cursorTo(x, y){ if (!cursorInside) gsap.set('.cursor-follow', { x, y }); cursorInside = true; xTo(x); yTo(y); }   // first touch: appear right at the pointer, no fly-in
function edgeFlip(x, y){                                              // like 6G: the tag opens to the left / upward near the edges
  tag.classList.toggle('to-left', x > innerWidth - 220); tag.classList.toggle('to-up', y > innerHeight - 70); }

function pick(cx, cy){
  ndc.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1); ray.setFromCamera(ndc, camera);
  const objs = avatar.proxy ? [...pickables, avatar.proxy, ...pencil.children] : [...pickables, ...pencil.children];
  return ray.intersectObjects(objs, false)[0] || null;
}
let hoverCard = -1;
function hover(){
  if (drag.card || drag.flick) return;
  const hit = pick(mouse.x, mouse.y), kind = hit?.object.userData.kind;
  if (kind === 'card' && page === 'works') { const i = hit.object.userData.i; setTag('card', 'view work'); if (i !== hoverCard) { hoverCard = i; sfx.hoverTick(); } }
  else { hoverCard = -1; if (kind === 'him' && S.land > .95) setTag('himd', 'click to dance'); else if (kind === 'him') setTag('him', 'click or flick to spin'); else if (kind === 'pencil') setTag('him', 'spin the pencil'); else setTag('', ''); }
}

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  mouse.x = mouse.px = e.clientX; mouse.y = mouse.py = e.clientY;
  drag.downAt = performance.now(); drag.sx = e.clientX; drag.sy = e.clientY;
  const hit = pick(e.clientX, e.clientY);
  if (hit?.object.userData.kind === 'card' && page === 'works') {
    const c = cards[hit.object.userData.i]; drag.card = c;
    drag.joint.position.set(hit.point.x, hit.point.y, hit.point.z);
    const local = c.body.pointToLocalFrame(new CANNON.Vec3(hit.point.x, hit.point.y, hit.point.z));
    drag.constraint = new CANNON.PointToPointConstraint(c.body, local, drag.joint, new CANNON.Vec3(0,0,0), 40);
    world.addConstraint(drag.constraint);
    drag.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(), hit.point);
    document.body.classList.add('grabbing'); setTag('', ''); sfx.grab();
  } else { drag.flick = true; drag.lx = e.clientX; drag.ly = e.clientY; }
});
hxOn('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; mouse.in = e.pointerType === 'mouse' || e.buttons > 0;
  if (e.pointerType === 'mouse') cursorTo(e.clientX, e.clientY); edgeFlip(e.clientX, e.clientY);
  if (e.pointerType === 'mouse') follow.classList.add('is-shown');
  if (drag.card) {
    ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); ray.setFromCamera(ndc, camera);
    const p = ray.ray.intersectPlane(drag.plane, V()); if (p) drag.joint.position.set(p.x, p.y, p.z);
  } else if (drag.flick) {
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
    S.flickVel = THREE.MathUtils.clamp(S.flickVel + dx*.02, -CONFIG.maxSpin, CONFIG.maxSpin);
    if ((S.land || 0) < .05) slideBy(dy*.012);
  } else hover();
});
function release(e){
  const quick = performance.now() - drag.downAt < 320 && Math.hypot(e.clientX-drag.sx, e.clientY-drag.sy) < 6;
  if (!drag.card && drag.flick && quick) { const h = pick(e.clientX, e.clientY);
    if (h?.object.userData.kind === 'him') { drag.flick = false;
      if (S.land > .95) danceNext(false);
      else if ((S.land || 0) < .05) { const dir = Math.sign(S.flickVel) || 1; S.flickVel = THREE.MathUtils.clamp(S.flickVel + dir*5.5, -CONFIG.maxSpin, CONFIG.maxSpin); sfx.whoosh(); }
      hover(); return; } }
  if (drag.card) {
    world.removeConstraint(drag.constraint); drag.constraint = null;
    const c = drag.card; c.ret = 0; drag.card = null;
    document.body.classList.remove('grabbing');
    if (quick && CONFIG.show.cardPreview) openSheet(c); else if (c.body.velocity.length() > 2.5) sfx.whoosh();
  } else if (drag.flick && Math.abs(S.spinVel) > 3) sfx.whoosh();
  else if (drag.flick && quick && !sfx.isOn()) sfx.toggle();         // a plain click on empty space turns the sound on, as the label says
  drag.flick = false; hover();
}
hxOn('pointerup', release); hxOn('pointercancel', release);
hxOn('wheel', e => {
  const d = THREE.MathUtils.clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -120, 120);
  if (page === 'about') { aboutY = THREE.MathUtils.clamp(aboutY + d, 0, Math.max(0, (+aboutFlow.dataset.h || 0) - innerHeight*.6)); return; }
  if (page !== 'works') return;
  slideBy(-d*.0042);
  S.boost = THREE.MathUtils.clamp((S.boost || 0) + d*.012*SIX.pushGain, -SIX.pushMax, SIX.pushMax);   // 6G: the wheel pushes the spiral on
  bendInput(e.deltaY * (e.deltaMode === 1 ? 16 : 1));
}, { passive:true });
function slideBy(dy){ S.yT = THREE.MathUtils.clamp(S.yT + dy, CONFIG.slideBottom, CONFIG.slideTop); }
hxOn('keydown', e => {
  const k = { ArrowDown:-.5, PageDown:-2, ' ':-1.5, ArrowUp:.5, PageUp:2 }[e.key];
  if (k && !sheet.classList.contains('open')) { e.preventDefault(); slideBy(k); }
});
hxOn('pointerleave', () => setTag('', ''));
document.documentElement.addEventListener('mouseleave', () => { follow.classList.remove('is-shown'); mouse.in = false; cursorInside = false; });
hxOn('blur', () => { mouse.in = false; });

/* ───────── 11. ZERO GRAVITY, SOUND, CARD SHEET, CLOCK ───────── */
const zeroBtn = $('#zero');
function scrambleText(){
  const shuffle = t => { const c = [...t]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random()*(i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c.join(''); };
  const run = el => {
    if (el._scr) return; const word = el._word || (el._word = el.textContent), n = [...word].length, steps = 6; let k = 0;
    const tick = () => {
      if (el._last !== undefined && el.textContent !== el._last) { el._scr = 0; el._last = undefined; return; }   // the label was changed meanwhile (sound on/off): leave the new text alone
      if (k >= steps) { el.textContent = word; el._scr = 0; el._last = undefined; return; }
      const lock = Math.floor(n*k/steps), head = [...word].slice(0, lock).join(''), tail = [...word].slice(lock).join('');
      let mix = shuffle(tail); for (let tries = 0; mix === tail && tail.length > 1 && tries < 4; tries++) mix = shuffle(tail);
      el.textContent = el._last = head + mix; k++; el._scr = setTimeout(tick, 40);
    };
    tick();
  };
  const targets = [['.six-links a', el => el], ['.six-filters button', el => el], ['#snd', el => el.querySelector('.six-sound-label')], ['#zero', el => el.querySelector('.six-scr')]];
  for (const [sel, pick] of targets) document.querySelectorAll(sel).forEach(host => {
    host.addEventListener('pointerenter', () => { const el = pick(host); if (el) { el._word = el.textContent; run(el); } });
  });
}
zeroBtn.addEventListener('click', () => {
  S.zero = !S.zero; zeroBtn.setAttribute('aria-pressed', S.zero); zeroBtn.setAttribute('aria-checked', S.zero); document.body.classList.toggle('zero', S.zero);
  if (S.zero) {
    S.floatPos.copy(avatar.root.position); S.floatPos.y -= S.y; S.floatHome = S.floatPos.clone().add(V(0, .15, 0));
    { // she floats BESIDE the curve, far enough that a tumbling body (arms and legs out) clears it, on the side she was already on, across the view
      const Bn = avatar.bones, c = rider.worldToLocal(wpos(Bn.spine).add(wpos(Bn.spine2)).multiplyScalar(.5)), pc = poleAt(c.y);
      const toCam = V(camLocal.x - pc.x, 0, camLocal.z - pc.z).normalize(), side = V().crossVectors(Y, toCam).normalize();
      if (side.dot(V(c.x - pc.x, 0, c.z - pc.z)) < 0) side.negate();
      S.floatCenter = V(pc.x, c.y - S.y + .15, pc.z).addScaledVector(side, .62*CONFIG.modelHeight).addScaledVector(toCam, .15); }   // float from exactly where she is (the float is measured from her slide height)
    const tang = V(-Math.sin(S.spinAngle), 0, -Math.cos(S.spinAngle)).multiplyScalar(-Math.min(Math.abs(S.spinVel), 4)*.35);
    S.floatVel.copy(tang).multiplyScalar(.5).add(V(0,.25,0)); S.floatQ.copy(avatar.root.quaternion);
    S.floatSpin.set((Math.random()-.5)*.6, (Math.random()-.5)*.8, (Math.random()-.5)*.6);
    gsap.to(S, { free:1, duration:1.4, ease:'power2.out', overwrite:true });
    for (const c of cards) { c.body.linearDamping = .02; c.body.angularDamping = .05;
      c.body.velocity.vadd(new CANNON.Vec3((Math.random()-.5)*1.6, Math.random()*1.2 - .3, (Math.random()-.5)*1.2), c.body.velocity);
      c.body.angularVelocity.set((Math.random()-.5)*1.5, (Math.random()-.5)*1.5, (Math.random()-.5)*1.5); }
    sfx.glide(520, 180);
  } else {
    gsap.to(S, { free:0, duration:1.8, ease:'power3.inOut', overwrite:true });
    for (const c of cards) { c.body.linearDamping = .25; c.body.angularDamping = .55; c.ret = 0; }
    sfx.glide(180, 520);
  }
});

const sfx = (() => {
  let ac = null, on = false;
  const btn = $('#snd');
  btn.addEventListener('click', () => {
    on = !on; btn.setAttribute('aria-pressed', on); btn.querySelector('.six-sound-label').textContent = on ? 'Sound on' : 'Sound off'; document.querySelectorAll('.cursor-mark').forEach(m => m.classList.toggle('sound-on', on));
    try { if (on && !ac) ac = new (window.AudioContext || window.webkitAudioContext)(); ac?.resume(); } catch { on = false; }
    if (on) api.tick();
  });
  const env = (g, peak, d) => { g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(peak, ac.currentTime+.008); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime+d); };
  const osc = (f, d, peak, type='sine', f2) => { if (!on || !ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime+d); env(g, peak, d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+d+.05); };
  const noise = (d, f1, f2, peak) => { if (!on || !ac) return; const len = Math.floor(ac.sampleRate*d), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0); for (let i=0;i<len;i++) ch[i] = Math.random()*2-1;
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f1, ac.currentTime); bp.frequency.exponentialRampToValueAtTime(f2, ac.currentTime+d); env(g, peak, d); s.connect(bp).connect(g).connect(ac.destination); s.start(); };
  // 6G's synth: a note rises in 6 ms and falls away exponentially; noise is band-passed and swept
  const note = (f, t, d, g, type = 'sine', pan = 0) => { const o = ac.createOscillator(), a = ac.createGain(), p = ac.createStereoPanner();
    o.type = type; o.frequency.value = f; p.pan.value = pan; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(1e-4, t + d);
    o.connect(a).connect(p).connect(ac.destination); o.start(t); o.stop(t + d + .05); return o; };
  const sweep = (t, d, g, f1, f2) => { const len = Math.floor(ac.sampleRate*d), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random()*2 - 1;
    const sr = ac.createBufferSource(), bp = ac.createBiquadFilter(), a = ac.createGain(); sr.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + d);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + d*.4); a.gain.linearRampToValueAtTime(0, t + d); sr.connect(bp).connect(a).connect(ac.destination); sr.start(t); };
  const live = () => on && ac && ac.state === 'running';
  let lastTick = 0;
  const six = {
    tick:() => { if (!live()) return; const t = ac.currentTime; if (t - lastTick < .025) return; lastTick = t; note(1479.98, t, .07, .03); },
    click:() => { if (!live()) return; const t = ac.currentTime; note(739.99, t, .18, .04, 'triangle'); note(1108.73, t + .03, .2, .02); },
    open:(quiet = false) => { if (!live()) return; const t = ac.currentTime; [369.99, 554.37, 880].forEach((f, i) => note(f, t + i*.035, quiet ? .5 : 1.3, quiet ? .014 : .035, 'sine', (i - 1)*.3)); sweep(t, .4, quiet ? .008 : .05, 500, 2400); },
    close:() => { if (!live()) return; const t = ac.currentTime; note(554.37, t, .35, .035).frequency.exponentialRampToValueAtTime(369.99, t + .25); sweep(t, .25, .03, 2400, 500); }
  };
  const api = { isOn:() => on, toggle:() => btn.click(), open:six.open, close:six.close, click:six.click, hoverTick:six.tick, tick:() => osc(1400, .05, .04), grab:() => osc(260, .09, .08, 'triangle', 180), whoosh:() => noise(.35, 500, 2400, .12), glide:(a,b) => osc(a, .7, .06, 'sine', b) };
  return api;
})();

const sheet = $('#sheet');
const lines = (el, text, i0 = 0) => { el.innerHTML = ''; text.split('\n').forEach((t, i) => { const l = document.createElement('span'); l.className = 'lb-line'; l.style.setProperty('--i', i0 + i); const sp = document.createElement('span'); sp.textContent = t; l.append(sp); el.append(l); }); };
let sheetTimer = 0;
function openSheet(c){
  clearTimeout(sheetTimer);
  const img = $('#simg'); img.classList.add('is-soft');
  img.src = (c.img || (c.img = paint(c.spec))).toDataURL('image/png');
  requestAnimationFrame(() => requestAnimationFrame(() => img.classList.remove('is-soft')));   // soft first, then sharp over .6s, as 6G's pictures load
  lines($('#stitle'), c.spec.type.toUpperCase());
  lines($('#stext'), (c.spec.title + ' — mock-up card. A short case study or gallery will go here.').toUpperCase(), 2);
  $('#smeta').innerHTML = [['[Client]', c.spec.title], ['[Category]', c.spec.type], ['[Year]', '2026']].map(([k, v], i) => `<div><dt><span class="lb-line" style="--i:${4 + i}"><span>${k}</span></span></dt><dd><span class="lb-line" style="--i:${4 + i}"><span>${v.toUpperCase()}</span></span></dd></div>`).join('');
  sheet.classList.remove('is-leaving', 'is-closing'); sheet.classList.add('is-open', 'is-arriving');
  sheetTimer = setTimeout(() => sheet.classList.remove('is-arriving'), 1100);
  sfx.open(); $('.lb-box').focus({ preventScroll:true });
}
function closeSheet(){
  if (!sheet.classList.contains('is-open') || sheet.classList.contains('is-leaving')) return;
  clearTimeout(sheetTimer); sheet.classList.remove('is-arriving'); sheet.classList.add('is-leaving', 'is-closing'); sfx.close();
  sheetTimer = setTimeout(() => sheet.classList.remove('is-open', 'is-leaving', 'is-closing'), 300);
}
$('#sclose').addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
hxOn('keydown', e => { if (e.key === 'Escape') closeSheet(); });

const clock = $('#clock');
const tickClock = () => {                                          // 6G's clocks: h:mm, then AM/PM in grey
  const fmt = tz => { try { const p = new Intl.DateTimeFormat('en-US', { timeZone:tz, hour:'numeric', minute:'2-digit', hour12:true }).formatToParts(new Date());
    return [p.filter(x => x.type !== 'dayPeriod' && x.type !== 'literal' || x.value === ':').map(x => x.value).join(''), (p.find(x => x.type === 'dayPeriod') || {}).value || '']; } catch { return ['', '']; } };
  const [a, ap] = fmt('Asia/Kolkata'), [b, bp] = fmt(undefined);
  clock.textContent = a; $('#clockAp').textContent = ap; $('#clock2').textContent = b; $('#clock2Ap').textContent = bp; $('#year').textContent = new Date().getFullYear(); };
tickClock(); setInterval(tickClock, 15000);
/* 6G's sound icon: eight soft bands; flat when off, breathing when on (their path, their easing) */
const WAVE = [{x:.04,h:.28,w:.07},{x:.16,h:.6,w:.075},{x:.28,h:.46,w:.08},{x:.43,h:.74,w:.17},{x:.55,h:.92,w:.19},{x:.68,h:1,w:.19},{x:.8,h:.86,w:.17},{x:.915,h:.62,w:.14}];
const waveLv = WAVE.map(() => .06); let waveOff = 1, waveWait = 0;
function waveTick(dt){
  const on = sfx.isOn(), t = performance.now()/1000;
  waveOff += (+!on - waveOff)*Math.min(1, dt*8);
  const mb = on && window.__hxMus ? window.__hxMus.bands() : null;   // the site's music (hxMusic) drives the bars when it plays
  WAVE.forEach((b, i) => { const o = Math.sin(t*3 - i*.8)*.6 + Math.sin(t*1.7 - i*.45)*.4, want = on ? (mb ? .18 + mb[i]*1.05 : .8 + o*.16) : .06;
    waveLv[i] += (want - waveLv[i])*Math.min(1, dt*(want > waveLv[i] ? 30 : 9)); });
  if ((waveWait -= dt) > 0) return; waveWait = 1/30;
  let d = WAVE.map((b, i) => { const rx = b.w*9, ry = Math.max(Math.min(b.h*waveLv[i], 1)*11, .8)*(1 - waveOff) + .5*waveOff, cx = 1 + b.x*18, arc = `A${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 0`;
    return `M${(cx - rx).toFixed(2)} 12${arc} ${(cx + rx).toFixed(2)} 12${arc} ${(cx - rx).toFixed(2)} 12Z`; }).join('');
  const e = .5*waveOff; if (e >= .02) { const a = 1 + WAVE[0].x*18 - WAVE[0].w*9, z = 1 + WAVE[7].x*18 + WAVE[7].w*9; d += `M${z.toFixed(2)} ${(12 - e).toFixed(2)}H${a.toFixed(2)}V${(12 + e).toFixed(2)}H${z.toFixed(2)}Z`; }
  $('#sndwave').setAttribute('d', d);
}
/* 6G's filter list: grey items, the active one black with the little arrow before it; the cards not in it fade back */
const plural = t => /y$/i.test(t) ? t.slice(0, -1) + 'ies' : t + 's';
const FILTERS = ['Featured work', ...new Set(CARDS.map(c => plural(c.type)))];
let filterOn = 0;
$('#filters').innerHTML = FILTERS.map((f, i) => `<li style="--i:${i}"><button type="button" aria-pressed="${i === 0}">${f}</button></li>`).join('');
const placeArrow = () => { const b = $('#filters').children[filterOn], ul = $('#filters'); $('.six-arrow').style.transform = `translate(0, ${b.offsetTop + b.offsetHeight/2 - 3.5}px)`; };
[...$('#filters').querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', () => {
  filterOn = i; [...$('#filters').querySelectorAll('button')].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); placeArrow(); sfx.click();
}));
requestAnimationFrame(placeArrow); addEventListener('resize', placeArrow);
const inFilter = c => filterOn === 0 || plural(c.spec.type) === FILTERS[filterOn];
/* 6G's pages: Works / About / Contact. The cards melt away, a pink burn sweeps her into the page's look, the page's words rise in */
const ABOUT_TEXT = [
  'I design posters, tees, websites and side projects.',
  'This is where your story goes: where you started, what you make, and what keeps you curious.',
  'Swap these lines for your own words. Each block sits on alternating sides of her as you scroll.',
  'Thanks for scrolling all the way down.'
];
let page = 'works', aboutY = 0, aboutShown = 0;
const aboutFlow = $('#aboutFlow');
function layoutAbout(){
  aboutFlow.innerHTML = ''; let y = innerHeight*.55, n = 0;
  ABOUT_TEXT.forEach((t, i) => { const b = document.createElement('p'); b.className = 'ab-block ' + (i % 2 ? 'right' : 'left'); b.style.top = y + 'px';
    const words = t.toUpperCase().split(' '), per = 3; for (let k = 0; k < words.length; k += per) { const l = document.createElement('span'); l.className = 'ab-line';
      const sp = document.createElement('span'); sp.textContent = words.slice(k, k + per).join(' '); sp.style.setProperty('--n', n++); l.append(sp); b.append(l); }
    aboutFlow.append(b); y += b.offsetHeight + innerHeight*.28 + 220; });
  aboutFlow.dataset.h = y;
}
function goPage(p){
  if (p === page) return;
  const from = page; page = p;
  document.querySelectorAll('.six-links a').forEach(a => a.classList.toggle('is-active', a.dataset.page === p)); placeMark();
  document.body.classList.toggle('on-page', p !== 'works');
  $('.six-about').classList.toggle('is-open', p === 'about'); $('.six-contact').classList.toggle('is-open', p === 'contact');
  if (p === 'about') { layoutAbout(); aboutY = aboutShown = 0; }
  // the look sweep: from what she shows now to the page's look
  LOOK.from.value = LOOK.sweep.value >= 1 ? LOOK.to.value : LOOK.from.value; LOOK.to.value = p === 'about' ? CONFIG.aboutLook : 0;
  gsap.killTweensOf(LOOK.sweep); LOOK.sweep.value = 0; gsap.to(LOOK.sweep, { value:1, duration:1.4, ease:'power1.inOut' });
  wordmarkGo(p === 'about');
  sfx.open(true); closeSheet();
}
document.querySelectorAll('[data-page]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goPage(a.dataset.page); }));
hxOn('keydown', e => { if (e.key === 'Escape' && page !== 'works' && !sheet.classList.contains('is-open')) goPage('works'); });
const B_HEAD = () => avatar.bones && avatar.bones.head;
/* About's wordmark, as 6G's: a giant tall word across the top, behind her; its letters rise one by one (1.1s, 55ms apart), drop on leaving */
const WM = { text:'BYANWESHA PLAY', cv:document.createElement('canvas'), t:-1, on:false, x:[], w:[] };
WM.cv.width = 1600; WM.cv.height = 420; WM.ctx = WM.cv.getContext('2d');
WM.tex = new THREE.CanvasTexture(WM.cv); WM.tex.colorSpace = THREE.SRGBColorSpace; WM.tex.anisotropy = 4;
WM.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map:WM.tex, transparent:true, depthWrite:false, fog:false }));
WM.mesh.visible = false; WM.mesh.renderOrder = 0; WM.mesh.raycast = () => {}; scene.add(WM.mesh);
function wordmarkMeasure(){ const g = WM.ctx; g.font = '500 200px "Archivo Narrow", "Arial Narrow", sans-serif';
  const sizes = [...WM.text].map(ch => g.measureText(ch).width), total = sizes.reduce((a, b) => a + b, 0), k = (WM.cv.width - 40)/total;
  let x = 20; WM.x = []; WM.w = []; for (const w of sizes) { WM.x.push(x); WM.w.push(w*k); x += w*k; } WM.k = k; }
function wordmarkGo(on){ if (on === WM.on) return; WM.on = on; WM.t = 0; WM.settled = false; if (on) { wordmarkMeasure(); WM.mesh.visible = true; } }
const easeOut = p => 1 - Math.pow(1 - p, 4), easeIn = p => p*p*p;
function wordmarkTick(dt){
  if (!WM.mesh.visible) return;
  WM.t += dt;
  const g = WM.ctx, H = WM.cv.height, base = H - 20, n = WM.text.length; let moving = false;
  const drawn = WM.settled;   // once every letter has landed, stop redrawing (no texture upload every frame)
  if (!drawn) { g.clearRect(0, 0, WM.cv.width, H); g.save(); g.beginPath(); g.rect(0, 0, WM.cv.width, base + 4); g.clip();
  g.fillStyle = '#000'; g.font = '500 200px "Archivo Narrow", "Arial Narrow", sans-serif'; g.textBaseline = 'alphabetic';
  [...WM.text].forEach((ch, i) => {
    let off;
    if (WM.on) { const p = THREE.MathUtils.clamp((WM.t - .7 - i*.055)/1.1, 0, 1); off = (1 - easeOut(p))*H; moving ||= p < 1; }
    else { const p = THREE.MathUtils.clamp((WM.t - i*.014)/.5, 0, 1); off = easeIn(p)*H; moving ||= p < 1; }
    g.save(); g.translate(WM.x[i], base + off); g.scale(WM.k, 1.95); g.fillText(ch, 0, 0); g.restore();
  });
  g.restore(); WM.tex.needsUpdate = true; WM.settled = WM.on && !moving; }
  if (!WM.on && !moving && !drawn) { WM.mesh.visible = false; return; }
  // sit it across the top of the view, just behind the pencil, facing you
  const axis = V(0, camera.position.y, 0), D = camera.position.distanceTo(axis) + 1.1, dir = camera.getWorldDirection(V());
  const vh = 2*D*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), vw = vh*camera.aspect, wpx = innerWidth - 48, hpx = wpx*H/WM.cv.width;
  WM.mesh.scale.set(vw*wpx/innerWidth, vh*hpx/innerHeight, 1);
  const up = V(0, 1, 0).applyQuaternion(camera.quaternion), cy = (innerHeight/2 - (64 + hpx/2 - aboutShown))/innerHeight*vh;   // it scrolls away with the words, as on 6G
  WM.mesh.position.copy(camera.position).addScaledVector(dir, D).addScaledVector(up, cy); WM.mesh.quaternion.copy(camera.quaternion);
}
/* the dotted mark under the page you're on */
const placeMark = () => { const a = document.querySelector('.six-links .is-active'), m = $('.six-mark'); if (!a) return; m.style.setProperty('--x', a.offsetLeft + 'px'); m.style.setProperty('--w', a.offsetWidth + 'px'); };
requestAnimationFrame(placeMark); document.fonts?.ready.then(() => { placeMark(); placeArrow(); });

/* ───────── 12. LOOP ───────── */
const ctype = $('#ctype'), ctitle = $('#ctitle');
let last = performance.now(), front = -1;
function frame(now){
  if (window.__hxPaused && now - (window.__hxPt || 0) < 3000) { last = now; requestAnimationFrame(frame); return; }   // inside the home page and not shown: one frame every 3s keeps it warm, nothing more
  window.__hxPt = now;
  const dt = Math.min(.05, (now - last)/1000); last = now; S.t += dt; S.dt = dt;
  // slide: only scrolling moves her (drift 0 = she never slides down on her own); the body follows with weight
  if (!S.zero && !drag.card) S.yT = Math.max(CONFIG.slideBottom, S.yT - CONFIG.drift*dt*(S.intro ? 0 : 1));
  const nearFloor = S.y - CONFIG.slideBottom < .3;                 // feet on the floor: let go, turn round, wave
  if (nearFloor && !S.landing && Math.abs(S.yT - CONFIG.slideBottom) < .01) { S.landing = true;
    S.ring0 = S.spinAngle;
    const oEnd = (CONFIG.slideTop - CONFIG.slideBottom)*CONFIG.orbit;   // where the camera comes to rest
    const cam = V(Math.sin(oEnd), 0, Math.cos(oEnd)), right = V(Math.cos(oEnd), 0, -Math.sin(oEnd));
    const d = cam.multiplyScalar(.8).addScaledVector(right, -.6).normalize(), end = Math.atan2(d.z, -d.x);   // viewer-left of the pencil, so it stays on her holding side
    let delta = ((end - S.ring0) % (Math.PI*2) + Math.PI*2) % (Math.PI*2); if (delta < Math.PI*.3) delta += Math.PI*2;
    S.ringD = delta;
 gsap.to(S, { land:1, duration:2.9, ease:'none', overwrite:true, onComplete:() => waveHello(.15) }); }
  if (S.landing && S.yT > CONFIG.slideBottom + .12) { S.landing = false; gsap.killTweensOf(S, 'waveAmt'); S.waveAmt = 0; S.waving = false; S.danceTok = (S.danceTok || 0) + 1; S.dancing = false; hint(null);
    S.ring0 = S.ringA; S.ringD = 0;                                   // going back up: turn to the pencil from where she stands, no rewinding round it
    { const dA = (((S.ringA - S.spinAngle + Math.PI) % (Math.PI*2)) + Math.PI*2) % (Math.PI*2) - Math.PI;   // and the grip is taken on her side of it,
      S.spinPhase += dA; S.spinAngle += dA; }                         // not wherever the spin had left it (no arm thrown across)
    if (avatar.acts) { const idle = avatar.acts.idle;                // hand the body back to the breathing idle, never to no clip at all
      idle.enabled = true; idle.setEffectiveWeight(1).play();
      for (const k in avatar.acts) if (k !== 'idle' && avatar.acts[k].isRunning()) avatar.acts[k].crossFadeTo(idle, .3, false); }
    gsap.to(S, { land:0, duration:1.7, ease:'sine.inOut', overwrite:true }); }
  const prevY = S.y;
  if (S.land > .04) { S.y = CONFIG.slideBottom; S.yV = 0; }        // still on the floor: finish turning and take hold before rising (no leap)
  else { const om = 3.4, h = dt; S.yV += (om*om*(S.yT - S.y) - 2*om*S.yV)*h; S.yV = THREE.MathUtils.clamp(S.yV, -4.2, 4.2); S.y += S.yV*h; }   // slide eases like a spring, same top speed up and down
  S.yVel = (S.y - prevY)/Math.max(dt, 1e-3);
  const down = Math.max(0, -S.yVel), atEnd = S.y - CONFIG.slideBottom < .05 && down < .05;
  const mv = (avatar.moves || [[MOVES[0], 1]]).reduce((a, [m, w]) => a + m.spin*w, 0);
  // the spin is tied to her height on the pencil, so scrolling up plays scrolling down in reverse, exactly;
  // on top of that, a slow idle turn and any flick
  const built = THREE.MathUtils.smootherstep(S.entry, 0, 1), prevAngle = S.spinAngle, prevSpin = S.spinVel;
  if (S.land > .001) S.spinPhase = S.spinAngle - CONFIG.spinPerUnit*(CONFIG.slideTop - S.y);   // keep in step while she's on the floor
  else if (!S.zero) {
    S.flickVel *= Math.exp(-dt*1.4);
    S.spinPhase += (Math.max(mv, .7)*CONFIG.spinIdle*.55*built + S.flickVel)*dt;
    S.spinAngle = S.spinPhase + CONFIG.spinPerUnit*(CONFIG.slideTop - S.y);
  }
  S.spinVel = THREE.MathUtils.clamp((S.spinAngle - prevAngle)/Math.max(dt, 1e-3), -CONFIG.maxSpin, CONFIG.maxSpin);
  S.spinAcc += ((S.spinVel - prevSpin)/Math.max(dt, 1e-3) - S.spinAcc)*(1 - Math.exp(-dt*6));
  { // 6G drift: always on, 20% while a card is hovered, plus the wheel's fading push; in cards per second
    S.boost = ease(S.boost || 0, 0, SIX.pushFade, dt);
    const want = (reduced ? 0 : SIX.drift*(hoverCard >= 0 ? SIX.hoverPace : 1)) + S.boost;
    S.cardSpeed = ease(S.cardSpeed ?? SIX.drift, want, SIX.speedEase, dt);
    const u = S.cardSpeed*dt, d = THREE.MathUtils.clamp(u, 0, SIX.drift*dt);
    S.helixDrift = (S.helixDrift || 0) + u; S.helixTurn = (S.helixTurn || 0) + u - d*(1 - .085/(Math.PI/4*SIX.drift)); }
  S.helixScroll = (CONFIG.slideTop - S.y)/HELIX.drop + S.helixDrift;     // sliding down raises the screw by exactly her fall
  CARD_U.center.value = camera.position.distanceTo(V(0, camera.position.y, 0));
  followBend(dt);
  S.flare += (THREE.MathUtils.clamp((Math.abs(S.spinVel) - 1.2)/5, 0, .8) - S.flare)*(1 - Math.exp(-dt*3));
  // camera keeps you centred and circles the scene as you slide, like 6G
  S.camLead = ease(S.camLead || 0, THREE.MathUtils.clamp((S.yVel || 0)*.14, -.3, .45), 3, dt);
  S.camY = S.y - .82 - (CONFIG.modelHeight - 2.2)*1.0 + S.camLead;               // 6G framing: the whole figure centred, hands near the top, feet near the bottom               // frame the whole body: a taller figure hangs further below her hands
  S.orbit = (CONFIG.slideTop - S.y)*CONFIG.orbit;
  const dist = camera.userData.dist*.86 + Math.min(.8, Math.abs(S.yVel)*.18);   // closer: she fills ~80% of the height, like 6G's figure
  if (PATH.dirty) buildPencil();
  riderFrame(S.y, _rc, _rq);                                            // where she is on the curve, and which way is "up" there
  _rp.copy(_rc).sub(_rv.set(0, S.y, 0).applyQuaternion(_rq));           // rider = curve point, turned, minus her local height
  const editing = pen.i >= 0 || pen.hover > 0; pen.hold = editing ? 1.4 : Math.max(0, pen.hold - dt);
  // at the bottom the camera settles on ONE fixed point: the spot where she will stand (worked out once from the landing ring),
  // never on her moving bones (breathing, walking and waving made the whole view wobble)
  S.standCam = ease(S.standCam || 0, S.landing ? 1 : THREE.MathUtils.smootherstep(S.land || 0, 0, .6), S.landing ? 2.2 : 4, dt);
  const sc0 = S.standCam;
  if (S.landing) { const scl = CONFIG.modelHeight/2.2, a = S.ring0 + S.ringD;
    S.standSpot = (S.standSpot || V()).set(-(.42*scl + .62*scl)*.5, 0, 0).applyAxisAngle(Y, a).applyQuaternion(_rq).add(_rp); }   // halfway between her and the curve: both stay in the shot
  { const want = sc0 > 0 && S.standSpot ? _rc.clone().lerp(S.standSpot, sc0) : _rc, kx = editing ? 0 : (1 - Math.exp(-dt*(pen.hold > 0 ? 1.2 : sc0 > 0 ? 2.5 : 6)));   // while you edit the path the view holds still; after, it drifts back gently
    S.camFollow = S.camFollow || V(want.x, 0, want.z);
    S.camFollow.x += (want.x - S.camFollow.x)*kx; S.camFollow.z += (want.z - S.camFollow.z)*kx; }
  const cx = S.camFollow.x, cz = S.camFollow.z, dy = _rc.y - S.y;     // the curve sits a little off her straight-pole height
  const standCam = S.standCam;   // and it lets go as soon as she climbs, so going up never crops her head   // the stand framing starts the moment her feet touch, so the low hanging-shot never crops her head   // once she stands: eye to eye, not looking up at her from her knees
  if (S.frame) { const Fr = S.frame; if (!S.camT) S.camT = Fr.c.clone();
    if (!editing) { const ky = 1 - Math.exp(-dt*14), kx = 1 - Math.exp(-dt*6), wantY = Fr.c.y + THREE.MathUtils.clamp((S.yVel || 0)*.06, -.35, .35);
      const ax = S.land > .05 ? Fr.c.x : (Fr.c.x + _rc.x)*.5, az = S.land > .05 ? Fr.c.z : (Fr.c.z + _rc.z)*.5;
      S.camT.y += (wantY - S.camT.y)*ky; S.camT.x += (ax - S.camT.x)*kx; S.camT.z += (az - S.camT.z)*kx; }
    S.camH = ease(S.camH || Fr.h, Fr.h, 2.5, dt); }
  const T = S.camT || V(cx, S.camY + dy, cz);
  const fit = (S.camH || 2.7)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))/.62;
  const camHeight = T.y + .1, dist2 = Math.max(4.6, fit) + Math.min(.6, Math.abs(S.yVel || 0)*.12);                                   // standing: step back so her feet and the end of the path are both in frame
  camera.position.set(T.x + Math.sin(S.orbit)*dist2, camHeight, T.z + Math.cos(S.orbit)*dist2);
  { // 6G: the camera leans with the mouse, eased, and keeps looking at the middle
    const px = mouse.in ? mouse.x/innerWidth*2 - 1 : 0, py = mouse.in ? -(mouse.y/innerHeight)*2 + 1 : 0;
    if (!editing) { S.camPX = ease(S.camPX || 0, px, SIX.camEase, dt); S.camPY = ease(S.camPY || 0, py, SIX.camEase, dt); }
    const k = dist/SIX.camRef;
    camera.position.x += Math.cos(S.orbit)*S.camPX*SIX.cam[0]*k; camera.position.z -= Math.sin(S.orbit)*S.camPX*SIX.cam[0]*k;
    camera.position.y += S.camPY*SIX.cam[1]*k; }
  lookAt.set(T.x, T.y, T.z); camera.lookAt(lookAt); placeLights(lookAt);
  tube.position.y = S.camY; tube.material.uniforms.uScroll.value = S.helixScroll || 0;
  paper.rotation.y = S.orbit; paper.position.set(-Math.sin(S.orbit)*3, S.camY, -Math.cos(S.orbit)*3);
  paper.position.x = camera.position.x; paper.position.y = camera.position.y;
  rider.position.copy(_rp); rider.quaternion.copy(_rq); rider.updateMatrixWorld(true);
  camLocal.copy(camera.position); rider.worldToLocal(camLocal);         // the camera as seen from her straight pole
  rider.position.set(0,0,0); rider.quaternion.identity(); rider.updateMatrixWorld(true);   // pose her on the straight pole...
  updateAvatar(dt);
  rider.position.copy(_rp); rider.quaternion.copy(_rq); rider.updateMatrixWorld(true);     // ...then carry her onto the curve
  if (avatar.ready) S.focus = (S.focus || V()).copy(wpos(avatar.bones.spine)).add(wpos(avatar.bones.spine2)).multiplyScalar(.5);
  if (avatar.ready) { const Bn = avatar.bones, mn = V(1e9, 1e9, 1e9), mx = V(-1e9, -1e9, -1e9);   // her box this frame: what the camera frames
    for (const b of [Bn.headTop || Bn.head, Bn.head, Bn.lHand, Bn.rHand, Bn.lFoot, Bn.rFoot, Bn.lToeEnd, Bn.rToeEnd, Bn.spine]) if (b) { const q = wpos(b); mn.min(q); mx.max(q); }
    if (Bn.headTop) mx.y += .04; else mx.y += .18;
    S.frame = { c:mn.clone().add(mx).multiplyScalar(.5), h:Math.max(2.2, mx.y - mn.y + .2) }; }
  drawPenTool();
  if (DEBUG && avatar.ready && PATH.curve) {                        // #debug: how far each palm and fingertip is from the curve's surface
    const pts = PATH.dbgPts || (PATH.dbgPts = []); if (PATH.dbgN !== PATH.len) { PATH.dbgN = PATH.len; pts.length = 0; for (let i = 0; i <= 800; i++) pts.push(PATH.curve.getPointAt(i/800, V())); }
    const gap = p => { let m = 1e9; for (const q of pts) m = Math.min(m, q.distanceTo(p)); return m - CONFIG.poleR; };
    const B = avatar.bones, out = [];
    for (const sd of ['l','r']) { const H = B[sd + 'Hand'], M = B[sd + 'Finger']; if (!H || !M) continue;
      const palm = wpos(H).lerp(wpos(M), .6), tip = wpos(avatar.fingers[sd].Middle?.[2] || M);
      const gp = gap(palm), mx = PATH.dbgMax || (PATH.dbgMax = {}); const now = performance.now();
      if (!mx[sd] || now - mx[sd].t > 3000 || gp > mx[sd].v) mx[sd] = { v:gp, t:now, y:wpos(H).y.toFixed(2) };
      out.push(sd.toUpperCase() + ' palm ' + (gp*100).toFixed(1) + ' tip ' + (gap(tip)*100).toFixed(1) + ' max3s ' + (mx[sd].v*100).toFixed(1) + '@' + mx[sd].y + ' g ' + (S.hands?.[sd]?.g || 0).toFixed(2) + ' miss ' + ((avatar.dbgMiss?.[sd] || 0)*100).toFixed(1) + '/' + ((avatar.dbgAim?.[sd] || 0)*100).toFixed(1)); }
    dbgEl.textContent = out.join('   |   ') + '   y ' + S.y.toFixed(2) + '   overlap ' + ((avatar.dbgPen || 0)*100).toFixed(1);
  }
  if (avatar.ready && !avatar.shadowed) { avatar.shadowed = true; avatar.root.traverse(o => { if (o.isMesh && o !== avatar.proxy) o.layers.enable(1); }); }
  if (S.y - CONFIG.slideBottom < 3.2 || S.land > 0) CS.update(); else CS.plane.visible = false;
  updateCards(dt); waveTick(dt);
  S.hide = page !== 'works' ? Math.min(1, (S.hide || 0) + dt/.42) : Math.max(0, (S.hide || 0) - dt/.6);
  if (avatar.ready && B_HEAD()) { const top = wpos(B_HEAD()).y + .16, lf = wpos(avatar.bones.lToeEnd || avatar.bones.lFoot).y, rf = wpos(avatar.bones.rToeEnd || avatar.bones.rFoot).y;
    LOOK.top.value = top; LOOK.height.value = Math.max(.6, top - Math.min(lf, rf)); }
  { const lk = v => (v === 1 || v === 3) ? 1 : 0, gl = v => v === 2 ? 1 : 0, w = LOOK.sweep.value >= 1 ? 1 : LOOK.sweep.value;
    const sk = THREE.MathUtils.lerp(lk(LOOK.from.value), lk(LOOK.to.value), w), gg = THREE.MathUtils.lerp(gl(LOOK.from.value), gl(LOOK.to.value), w);
    for (const m of inkMats) { m.color.copy(INK_RED).lerp(INK_DARK, sk); m.transparent = true; m.opacity = 1 - gg; m.visible = gg < .99; } }
  aboutShown += (aboutY - aboutShown)*(1 - Math.exp(-dt*6)); aboutFlow.style.transform = `translate3d(0, ${(-aboutShown).toFixed(2)}px, 0)`;
  wordmarkTick(dt);
  world.step(1/60, dt, 3);
  syncCards();

  if (!S.zero) {
    let best = 1e9, bi = 0;
    cards.forEach((c, i) => { const d = Math.abs(helixN(c))*.2 + (1 + Math.cos(slotAngle(c) - S.orbit))*.6; if (d < best) { best = d; bi = i; } });
    const mn = (avatar.moves || [[MOVES[0]]]).reduce((a, b) => (b[1] > a[1] ? b : a), [MOVES[0], 0])[0].name;
    if (bi !== front || mn !== ctype.textContent) { front = bi; ctype.textContent = mn; ctitle.textContent = GRID[bi].title; }
  } else if (front !== -2) { front = -2; ctype.textContent = 'Broken'; ctitle.textContent = 'Grab anything'; }

  ptUpdate(S.dt); compMat.uniforms.uTrailOn.value = +pt.on;
  { const glassy = LOOK.from.value === 2 || LOOK.to.value === 2;        // only while glass is (or is becoming) on screen
    LOOK.on.value = +glassy;
    if (glassy && avatar.root) { avatar.root.visible = false; renderer.setRenderTarget(rtBehind); renderer.render(scene, camera); avatar.root.visible = true; } }
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  if (pt.on) { // her silhouette only, white on black, for the pixel cursor (only while there is a trail: no extra work otherwise)
    const bg = scene.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    scene.background = null; scene.overrideMaterial = maskMat; camera.layers.set(2); renderer.setClearColor(0x000000, 1);
    if (!pencil.userData.occ) { pencil.traverse(o => o.layers.enable(3)); for (const p of pickables) p.layers.enable(3); pencil.userData.occ = true; }
    renderer.setRenderTarget(rtMask); renderer.clear();
    renderer.autoClear = false; camera.layers.set(3); scene.overrideMaterial = occludeMat; renderer.render(scene, camera);   // the pencil hides her where it is in front
    camera.layers.set(2); scene.overrideMaterial = maskMat; renderer.render(scene, camera); renderer.autoClear = true;
    scene.background = bg; scene.overrideMaterial = null; camera.layers.set(0); renderer.setClearColor(cc, ca);
  }
  compMat.uniforms.tScene.value = rtScene.texture; compMat.uniforms.tMask.value = rtMask.texture;
  renderer.setRenderTarget(null); renderer.render(compQuad, quadCam);
  requestAnimationFrame(frame);
}

/* ───────── 13. LOAD: fonts and model first, then lift the pink curtain ───────── */
const pct = $('#pct');
const fontsReady = Promise.race([Promise.all([document.fonts.load('600 64px "Inter Tight"'), document.fonts.load('600 40px "Inter Tight"'), document.fonts.load('500 20px "Inter Tight"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
/* The model is glTF saved as .json with its geometry inside as base64. We unpack it here and
   hand the loader a .glb in memory, so nothing is fetched from a data: address. */
const loader = new GLTFLoader();
async function loadModel(url){
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  const total = +res.headers.get('content-length') || 0, reader = res.body.getReader(), parts = [];
  let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length;
    pct.textContent = total ? Math.min(100, Math.round(got/total*100)) + '%' : Math.round(got/1024) + ' KB'; }
  const bytes = new Uint8Array(got); let o = 0; for (const p of parts) { bytes.set(p, o); o += p.length; }
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) return parseGLB(bytes.buffer);  // a real .glb
  const json = JSON.parse(new TextDecoder().decode(bytes));
  // textures travel inside the file as base64; we decode them here (no image requests) and attach them after parsing
  const pics = [];
  if (json.images?.length) {
    const bitmaps = await Promise.all(json.images.map(async im => { const [h, b64] = im.uri.split(','); const mt = h.slice(5, h.indexOf(';'));
      return createImageBitmap(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: mt }), { imageOrientation:'none', premultiplyAlpha:'none' }); }));
    const slots = { baseColorTexture:'map', normalTexture:'normalMap', metallicRoughnessTexture:'roughnessMap', emissiveTexture:'emissiveMap', occlusionTexture:'aoMap' };   // the shine map drives roughness and metal (gold earrings shine, fabric stays soft)
    (json.materials || []).forEach(m => { const refs = { ...(m.pbrMetallicRoughness || {}), normalTexture:m.normalTexture, emissiveTexture:m.emissiveTexture, occlusionTexture:m.occlusionTexture };
      for (const [k, slot] of Object.entries(slots)) if (refs[k]) { const t = json.textures[refs[k].index]; pics.push({ mat:m.name, slot, bmp:bitmaps[t.source ?? t.extensions?.EXT_texture_webp?.source] }); } });
    for (const m of json.materials || []) { if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
    delete json.images; delete json.textures; delete json.samplers;
  }
  const attach = gltf => { gltf.scene.traverse(o => { if (!o.isMesh) return; for (const p of pics) if (p.mat === o.material.name) {
      const t = new THREE.Texture(p.bmp); t.flipY = false; t.colorSpace = p.slot === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      o.material[p.slot] = t; if (p.slot === 'roughnessMap') o.material.metalnessMap = t; o.material.needsUpdate = true; } }); return gltf; };
  const b0 = json.buffers?.[0], uri = b0?.uri || '';
  if (!uri.startsWith('data:')) return parseGLB(bytes.buffer);
  const bin = Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), c => c.charCodeAt(0));
  delete b0.uri;
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jl = (enc.length + 3) & ~3, bl = (bin.length + 3) & ~3, glb = new Uint8Array(28 + jl + bl), dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); glb.set(enc, 20); glb.fill(0x20, 20 + enc.length, 20 + jl);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); glb.set(bin, 28 + jl);
  return parseGLB(glb.buffer).then(attach);
}
const parseGLB = buf => new Promise((res, rej) => loader.parse(buf, '', res, rej));
const modelReady = loadModel(CONFIG.model);
// For testing: no loading screen and no drop-in. The scene runs at once; the mannequin appears on the pencil as soon as it loads.
// (The drop-in entrance and the loading curtain are kept in index.v13.bak / earlier versions, ready to bring back.)
$('#loader').style.display = 'none';
if (CONFIG.show.cards) buildCards();
zeroBtn.hidden = !CONFIG.show.zeroGravity;
scrambleText();
{ const go = () => requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('go'))); modelReady.then(go, go); setTimeout(go, 6000); }   // the words rise once the page is really on screen, not while it is still loading
S.free = 0; S.intro = false; S.entry = 1;
if (location.hash === '#floor') { S.y = CONFIG.slideBottom + .6; S.yT = CONFIG.slideBottom; }
if (location.hash === '#end') { S.y = S.yT = CONFIG.slideBottom + 2.4; setTimeout(() => { S.yT = CONFIG.slideBottom; }, 3500); }   // test link: watch the last stretch of the slide and the landing   // test link: start just above the floor, to check the landing and wave
requestAnimationFrame(t => { last = t; frame(t); });
modelReady.then(gltf => {
  setupAvatar(gltf);
  { // her own recorded motion (Mixamo, made on her skeleton): no retarget needed, the clips fit her bones as they are
    const model = avatar.root.children[0];
    avatar.mixer = new THREE.AnimationMixer(model); avatar.acts = {};
    for (const c of (gltf.animations || [])) { c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion')); avatar.acts[c.name] = avatar.mixer.clipAction(c); }
    const bones = []; model.traverse(b => { if (b.isBone) bones.push(b); });
    avatar.retarget = () => { for (const b of bones) (avatar.clipQ.get(b) || avatar.clipQ.set(b, new THREE.Quaternion()).get(b)).copy(b.quaternion); };
    avatar.planted = new Set();                                       // her clips carry the legs too: nothing held back
    for (const k of Object.keys(avatar.acts)) if (k !== 'idle') avatar.acts[k].enabled = false;
    if (avatar.acts.idle) avatar.acts.idle.play();
    window.__hxAv = avatar; window.__hxS = S; window.__hxCam = camera; window.__hxBotY = CONFIG.slideBottom;
  }

  if (CONFIG.show.idleClips) loadModel('gestures.json').then(g => {                              // natural motion: breathing idle and a friendly nod
    const model = avatar.root.children[0], names = new Set(); model.traverse(o => names.add(o.name));
    const clip = n => { const c = g.animations.find(a => a.name === n); if (!c) return null;
      c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion') && names.has(t.name.split('.')[0])); return c; };
    avatar.srcRest = new Map(); g.scene.traverse(o => { if (o.isBone || o.type === 'Object3D') avatar.srcRest.set(o.name, o.quaternion.clone().invert()); });   // the source rig's resting angles
    avatar.mixer = new THREE.AnimationMixer(model);
    const idle = clip('idle'), agree = clip('agree');
    if (idle) avatar.idle = avatar.mixer.clipAction(idle).play();
    if (agree) { avatar.nod = avatar.mixer.clipAction(agree); avatar.nod.setLoop(THREE.LoopOnce, 1); }
  }).catch(e => console.warn('gestures not loaded', e));
}).catch(err => { console.error(err); const l = $('#loader'); l.style.display = ''; pct.textContent = 'The model could not load: ' + (err?.message || err); });

/* ───────── 14. SHOW THAT THE POLE IS A PATH: once per visit, the pen tool demonstrates itself ───────── */
// The anchors and handles stay faintly visible from the start; a moment after Play appears, a cursor grabs the anchor
// nearest the middle of the screen and pulls the pole into a curve (easings.net easeInOutCubic), with one line saying
// what you can do. It leaves the pole gently bent, so it reads as a Bézier path, not a straight pole.
{
  const css = document.createElement('style');
  css.textContent = '#pen-ui{opacity:.45}#pen-ui.near,#pen-ui.demo,body.pen-drag #pen-ui{opacity:1}' +
    '.bz-hint{position:fixed;left:0;top:0;z-index:26;pointer-events:none;display:flex;align-items:flex-start;gap:6px;opacity:0;transition:opacity .35s;font:500 12px MDUI,"Helvetica Neue",Arial,sans-serif;letter-spacing:.02em}' +
    '.bz-hint.on{opacity:1}.bz-hint span{margin-top:16px;padding:6px 10px;border-radius:999px;background:#3E96FE;color:#fff;white-space:nowrap}';
  document.head.appendChild(css);
  const hint = document.createElement('div'); hint.className = 'bz-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 2l5 13 2-5.5 5.5-2z" fill="#3E96FE" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg><span>Drag the squares to bend the path</span>';
  document.body.appendChild(hint);
  let done = false; try { done = sessionStorage.getItem('hx_bz_demo') === '1'; } catch (e) {}
  const eio3 = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const run = () => {
    if (done || window.__hxPaused || !document.body.classList.contains('go') || pen.i >= 0) return false;
    const A = PATH.anchors; if (!A.length) return false;
    let k = -1, best = 1e9;                                   // the movable anchor closest to the middle of the screen
    for (let i = 0; i < A.length - 1; i++) { const q = toScreen(A[i].p); if (!q.ok) continue; const d = Math.abs(q.y - innerHeight * .45) + Math.abs(q.x - innerWidth / 2) * .3; if (d < best) { best = d; k = i; } }
    if (k < 0) return false;
    done = true; try { sessionStorage.setItem('hx_bz_demo', '1'); } catch (e) {}
    const P0 = A[k].p.clone(), side = P0.x > 0 ? -1 : 1, OUT = .95, REST = .5;
    penUI.classList.add('demo'); hint.classList.add('on');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now(), D = reduce ? 0 : 2600;
    const step = (now) => {
      const t = D ? Math.min(1, (now - t0) / D) : 1;
      // pull out, ease back to a softer bend: 0..0.55 out, 0.55..1 settle
      const amt = t < .55 ? OUT * eio3(t / .55) : OUT + (REST - OUT) * eio3((t - .55) / .45);
      if (pen.i < 0) { A[k].p.x = P0.x + side * amt; PATH.dirty = true; }
      const q = toScreen(A[k].p); hint.style.transform = 'translate(' + (q.x + 2) + 'px,' + (q.y + 2) + 'px)';
      if (t < 1) requestAnimationFrame(step);
      else setTimeout(() => { hint.classList.remove('on'); penUI.classList.remove('demo'); }, reduce ? 4000 : 1600);
    };
    requestAnimationFrame(step);
    return true;
  };
  const tryRun = () => { if (!run() && !done) setTimeout(tryRun, 700); };
  setTimeout(tryRun, 1800);
}

/* shared with the home page's Experiments ring: the same experiments, their covers, and a way to open one card's sheet */
try {
  window.__hxPlayCards = CARDS.map((s) => ({ title: s.title, type: s.type, w: s.w, h: s.h, cover: () => paint(s) }));
  window.__hxPlayOpen = (title) => { const c = cards.find((x) => x.spec && x.spec.title === title); if (c) openSheet(c); return !!c; };
  window.dispatchEvent(new Event('hxplaycards'));
} catch (e) { console.warn('play share', e); }
}

/* Break it apart: the whole screen turns negative. White blocks in difference blend invert everything under them;
   they arrive in the same block wave as every other move on the site, and leave the same way. */
(() => {
  if (window.__hxNeg) return; window.__hxNeg = 1;
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147482000;mix-blend-mode:difference;display:none';
  document.body.appendChild(cv); const g = cv.getContext('2d');
  let B = [], W = 0, H = 0, k = 0, want = 0, raf = 0;
  const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const build = () => { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; B = []; let y = 0, id = 0;
    while (y < H) { const h = 24 + Math.floor(rnd(id * 1.7) * 6) * 8; let x = -Math.floor(rnd(id * 2.3) * 40);
      while (x < W) { const w = 24 + Math.floor(rnd(id * 3.9 + y) * 12) * 8; B.push({ x, y, w, h, t: (1 - (y + h / 2) / H) * .78 + rnd(id * 5.1 + 2) * .22 }); x += w; id++; }
      y += h; } };
  const q = (x) => (x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2);
  const draw = () => { g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; const e = q(k);
    if (e >= 1) g.fillRect(0, 0, W, H); else for (const b of B) if (b.t <= e) g.fillRect(b.x, b.y, b.w, b.h); };
  const step = (t0, k0) => (now) => { k = Math.min(1, Math.max(0, k0 + (want ? 1 : -1) * (now - t0) / 520));
    draw(); if ((want && k < 1) || (!want && k > 0)) raf = requestAnimationFrame(step(t0, k0)); else if (!want) cv.style.display = 'none'; };
  const set = (on) => { on = on ? 1 : 0; if (on === want) return; want = on; cancelAnimationFrame(raf);
    if (on) { build(); cv.style.display = 'block'; } raf = requestAnimationFrame(step(performance.now(), k)); };
  addEventListener('resize', () => { if (cv.style.display !== 'none') { build(); draw(); } });
  const sync = () => set(document.body.classList.contains('zero') && !document.body.classList.contains('hx-home'));
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // leaving Play turns it off; coming back with it still on brings it back
  setInterval(() => { const hid = window.__hxPaused === true; if (hid && want) set(0); else if (!hid && !want && document.body.classList.contains('zero')) set(1); }, 250);
})();

