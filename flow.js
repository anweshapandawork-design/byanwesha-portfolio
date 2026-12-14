/* reel -> projects -> case study, as one pinned stage.
   One requestAnimationFrame loop drives every value (scroll progress, wipe, tone, hover, ruler).
   No CSS transitions: nothing here is eased by the browser, so nothing snaps. */
function rfStyles(font) {
  if (document.querySelector('style[data-rf-css]')) return;
  const css = (font === null ? '' : '@font-face{font-family:MDUI;src:url(' + (font || 'fonts/MDUI.otf') + ') format("opentype");font-weight:500;font-display:swap}') + `
.rf{position:relative;width:1280px;height:800px;overflow:hidden;background:#ECECEC;color:#141414;font-family:MDUI,'Helvetica Neue',Arial,sans-serif;outline:0}
.rf *{box-sizing:border-box}
.rf button{cursor:pointer;font:inherit;color:inherit}
.rf a{color:#141414;text-decoration:none}
.rf .rf-gl{position:absolute;background:rgba(20,20,20,.1)}
.rf .rf-abs{position:absolute}
.rf .rf-mono{font:400 12px/16px 'DM Mono',monospace}
.rf .rf-up{text-transform:uppercase;letter-spacing:.06em}
.rf .rf-mut{color:#5E5E5E}
.rf .rf-view{position:absolute;inset:0}
.rf .rf-pxb{position:relative;isolation:isolate;overflow:hidden;cursor:pointer}
.rf .rf-pxl{position:absolute;inset:0;z-index:0;pointer-events:none;border-radius:inherit;overflow:hidden;display:flex;flex-wrap:wrap;align-content:flex-start;width:240px}
.rf .rf-pxl.s{width:40px}
.rf .rf-pxl i{display:block;width:10px;height:10px;background:#E0352C;opacity:0;transition:opacity .1s ease-in-out}
.rf .rf-pxb:hover .rf-pxl i,.rf .rf-pxb:focus-visible .rf-pxl i{opacity:1}
.rf .rf-lab{position:relative;z-index:1;display:inline-flex;align-items:center;gap:10px;transition:color .18s ease .08s;white-space:nowrap}
.rf .rf-pxb:hover .rf-lab,.rf .rf-pxb:focus-visible .rf-lab{color:#F6F1E8}
.rf .rf-ni{display:block;overflow:hidden;flex:none}
.rf .rf-nig{transform-box:view-box;transform-origin:50% 50%}
.rf .rf-pxb:hover .rf-nig,.rf .rf-pxb:focus-visible .rf-nig{animation:rfnid .7s cubic-bezier(.76,0,.24,1) 1}
@keyframes rfnid{0%{transform:translateY(0)}55%{transform:translateY(120%)}55.1%{transform:translateY(-120%)}100%{transform:translateY(0)}}
.rf .rf-pill{display:inline-flex;align-items:center;height:40px;padding:0 6px 0 18px;border:0;border-radius:20px;background:#141414;color:#F6F1E8;font:500 13px/1 MDUI,'Helvetica Neue',Arial,sans-serif}
.rf .rf-chip{display:grid;place-items:center;width:28px;height:28px;border-radius:14px;background:#F6F1E8;color:#141414}
.rf .rf-shell{height:52px;padding:6px;display:flex;align-items:center;gap:14px;border-radius:26px;background:#F5F5F5}
.rf .rf-ruler{position:absolute;right:52px;top:100px;height:560px;width:21px;z-index:20;cursor:pointer}
.rf .rf-ruler canvas{display:block;width:100%;height:100%}
.rf [data-f=media]{position:absolute;left:40px;top:84px;width:1200px;height:688px;background:rgb(140,140,140)}
.rf .rf-row{position:relative;display:flex;align-items:center;width:1200px;height:136px;padding:0 84px 0 12px;border:0;border-top:1px solid rgba(20,20,20,.1);background:transparent;text-align:left}
.rf .rf-pv{flex:none;width:200px;height:100px;margin-right:40px;background:#DEDEDE;opacity:0}
.rf .rf-rc{display:grid;place-items:center;width:40px;height:40px;border-radius:20px;background:#141414;color:#F6F1E8}
.rf .rf-sx{scrollbar-width:none}.rf .rf-sx::-webkit-scrollbar{display:none}
.rf .rf-chap .rf-h{margin:28px 0 0;font:500 52px/1.02 MDUI,Arial,sans-serif;letter-spacing:-.02em}
.rf .rf-chap .rf-p1{margin:18px 0 0;font:500 20px/1.25 MDUI,Arial,sans-serif;max-width:520px}
.rf .rf-chap .rf-p2{margin:14px 0 0;font:400 13px/1.55 'DM Mono',monospace;max-width:480px}
.rf .rf-num{display:inline-grid;place-items:center;height:34px;min-width:52px;padding:0 14px;border:1px solid #141414;border-radius:17px;font:500 14px/1 MDUI,Arial,sans-serif}
.rf .rf-wipe{position:absolute;inset:0;z-index:60;pointer-events:none;display:flex;flex-wrap:wrap;align-content:flex-start}
.rf .rf-wipe i{display:block;width:64px;height:64px;background:#E0352C;opacity:0}
@media (prefers-reduced-motion:reduce){.rf .rf-nig{animation:none}}

.rf.rf-mini{position:absolute;left:0;top:0;width:1280px;height:800px;overflow:visible;background:transparent;pointer-events:none;z-index:45}
.rf.rf-mini .rf-shell,.rf.rf-mini .rf-ruler{pointer-events:none}
.rf.rf-mini.rf-live .rf-shell,.rf.rf-mini.rf-live .rf-ruler{pointer-events:auto}
.rf.rf-emb{background:transparent}
.rf.rf-emb [data-f=reel],.rf.rf-emb [data-f=hdr]{display:none !important}
.rf.rf-emb:not(.rf-on) .rf-gl{display:none}
.rf.rf-emb [data-f=projects],.rf.rf-emb [data-f=case]{background:#ECECEC}
`;
  const st = document.createElement('style'); st.setAttribute('data-rf-css', ''); st.textContent = css; document.head.appendChild(st);
}

function mountFlow(root, opts) {
  opts = opts || {};
  const RED = '#E0352C', BLUE = '#1B55CF', INK = '#141414';
  const P = [['01', 'Design system', 'Systems'], ['02', 'Dashboard migration', 'Product'], ['03', 'Rebrand', 'Brand'], ['04', 'Experiments', 'Play']];
  const CH = [['01', 'Problem'], ['02', 'Process'], ['03', 'Decisions'], ['04', 'Outcome']];
  const TONES = [[26, 26, 26], [140, 140, 140], [233, 230, 223], [224, 53, 44]];
  const PAIRS = { dark: [[74, 74, 74], [246, 241, 232]], mid: [[170, 170, 170], [20, 20, 20]], light: [[200, 196, 188], [20, 20, 20]], red: [[240, 150, 144], [246, 241, 232]], page: [[208, 208, 208], [110, 110, 115]] };
  const TONEKEY = ['dark', 'mid', 'light', 'red'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (c) => 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  const arrow = (rot) => '<svg class="rf-ni" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" style="transform:rotate(' + rot + 'deg)"><g class="rf-nig"><path d="M12 4.5L12 18.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-miterlimit="10"/><path d="M18 13.5L12 19.5L6 13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="10"/></g></svg>';
  const pill = (f, label, rot, extra) => '<button type="button" class="rf-pxb rf-pill" data-f="' + f + '" style="' + (extra || '') + '"><span class="rf-pxl" data-px="96" aria-hidden="true"></span><span class="rf-lab"><span>' + label + '</span><span class="rf-chip">' + arrow(rot) + '</span></span></button>';

  rfStyles(opts.font);
  if (opts.monoLink !== false && !document.querySelector('link[data-rf-mono]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap'; l.setAttribute('data-rf-mono', ''); document.head.appendChild(l); }

  /* ---------- markup ---------- */
  const EMB = !!opts.embedded;
  const shell = document.createElement('div'); shell.className = 'rf' + (EMB ? ' rf-emb' : ''); shell.tabIndex = 0; root.appendChild(shell);
  shell.innerHTML = `
<div class="rf-gl" style="left:40px;right:40px;top:28px;height:1px"></div><div class="rf-gl" style="left:40px;right:40px;top:84px;height:1px"></div><div class="rf-gl" style="left:40px;right:40px;top:772px;height:1px"></div><div class="rf-gl" style="top:28px;bottom:28px;left:40px;width:1px"></div><div class="rf-gl" style="top:28px;bottom:28px;left:1240px;width:1px"></div>
<section class="rf-view" data-f="reel">
  <div data-f="media"></div>
  <div class="rf-abs rf-shell" style="left:56px;bottom:48px;gap:10px;padding:0 18px 0 8px"><span class="rf-mono rf-up" style="padding-left:10px">Scroll</span>${arrow(0).replace('width="16" height="16"', 'width="14" height="14"')}</div>
  <div class="rf-abs rf-shell" style="right:56px;bottom:48px">
    <button type="button" data-f="play" class="rf-pxb" aria-label="Pause reel" style="flex:none;width:40px;height:40px;border:0;border-radius:20px;background:#141414;color:#F6F1E8;padding:0"><span class="rf-pxl s" data-px="16" aria-hidden="true"></span><span class="rf-lab" style="display:grid;place-items:center;width:100%;height:100%"><svg data-f="icpause" width="14" height="14" viewBox="0 0 14 14"><rect x="2.5" y="2" width="3" height="10" fill="currentColor"/><rect x="8.5" y="2" width="3" height="10" fill="currentColor"/></svg><svg data-f="icplay" style="display:none" width="14" height="14" viewBox="0 0 14 14"><path d="M3.5 2l8.5 5-8.5 5z" fill="currentColor"/></svg></span></button>
    <span class="rf-mono" style="font-variant-numeric:tabular-nums"><span data-f="now">00:11</span>&nbsp;<span class="rf-mut">/ 00:30</span></span>
    <span aria-hidden="true" style="width:1px;height:24px;background:#C4C4C4"></span>
    ${pill('skip', 'Skip to projects', -90)}
  </div>
</section>
<section class="rf-view" data-f="projects" style="display:none">
  <div class="rf-abs rf-mono rf-up rf-mut" style="left:52px;top:100px">Selected work</div>
  <div data-f="rows" class="rf-abs" style="left:40px;top:128px;width:1200px;border-bottom:1px solid rgba(20,20,20,.1)"></div>
  ${pill('replay', 'Replay reel', 180, 'position:absolute;right:56px;bottom:44px')}
</section>
<section class="rf-view" data-f="case" style="display:none">
  <div data-f="scroller" class="rf-sx rf-abs" style="left:40px;top:85px;width:1200px;height:687px;overflow-y:auto;background:#ECECEC">
    <div style="padding:24px 12px 0;display:flex;align-items:baseline;justify-content:space-between"><h1 data-f="ctitle" style="margin:0;font:500 64px/1 MDUI,Arial,sans-serif;letter-spacing:-.03em"></h1><span data-f="ctag" class="rf-mono rf-up rf-mut" style="margin-right:80px"></span></div>
    <div style="display:flex;align-items:flex-start;gap:40px;padding:32px 12px 0">
      <div style="position:sticky;top:24px;flex:none;width:540px;height:600px;background:#DEDEDE"></div>
      <div data-f="chaps" style="flex:1;min-width:0;padding-right:96px"></div>
    </div>
    <div style="height:160px"></div>
  </div>
  <div class="rf-abs rf-shell" style="right:56px;bottom:44px;z-index:5;gap:8px;box-shadow:0 0 0 1px rgba(20,20,20,.06)">${pill('allp', 'All projects', 90)}${pill('nextp', 'Next project', -90)}</div>
</section>
<div class="rf-ruler" data-f="ruler" role="slider" aria-label="Page ruler"><canvas data-f="rc"></canvas></div>
<svg data-f="hdr" aria-hidden="true" class="rf-abs" style="left:52px;top:40px;z-index:30" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#141414" stroke-width="2.4" stroke-linecap="round"><circle cx="16" cy="16" r="13.5"/><circle cx="11.5" cy="13" r="0.6" fill="#141414"/><circle cx="20.5" cy="13" r="0.6" fill="#141414"/><path d="M10.5 19c1.4 2.4 3.4 3.4 5.5 3.4s4.1-1 5.5-3.4"/></svg>
<nav data-f="hdr" aria-label="Primary" class="rf-abs rf-up" style="left:342px;width:596px;top:28px;height:56px;display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.06em;z-index:30"><a href="#work" data-f="navwork">Work</a><a href="#play">Play</a><a href="#about">About</a><a href="#resume">Resume</a></nav>
<div data-f="hdr" class="rf-abs rf-up" style="right:52px;top:28px;height:56px;display:flex;align-items:center;gap:18px;font-size:11px;letter-spacing:.06em;z-index:30"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1" y="2" width="9" height="9" fill="#E0352C"/><rect x="7.5" y="7.5" width="9" height="9" stroke="#141414" stroke-width="1.4"/></svg><span>Sound off</span><span aria-hidden="true" style="display:block;width:14px;height:1.5px;background:#141414"></span></div>
<div class="rf-wipe" data-f="wipe" aria-hidden="true"></div>`;
  const $ = (k) => shell.querySelector('[data-f="' + k + '"]');

  shell.querySelectorAll('.rf-pxl').forEach((el) => { el.innerHTML = Array.from({ length: +el.dataset.px }, () => '<i style="transition-delay:' + (Math.random() * 0.25).toFixed(3) + 's"></i>').join(''); });
  $('rows').innerHTML = P.map((p, i) => '<button type="button" class="rf-row" data-i="' + i + '"><span class="rf-mono rf-mut" style="flex:none;width:190px">' + p[0] + '</span><span style="flex:1;font:500 48px/1 MDUI,Arial,sans-serif;letter-spacing:-.03em">' + p[1] + '</span><span class="rf-pv"></span><span class="rf-mono rf-up rf-mut" style="flex:none;width:100px">' + p[2] + '</span><span class="rf-rc">' + arrow(-90) + '</span></button>').join('');
  $('chaps').innerHTML = CH.map((c, i) => '<section class="rf-chap" data-i="' + i + '" style="min-height:540px;padding:56px 0 0"><span class="rf-num">' + c[0] + '</span><h3 class="rf-h">' + c[1] + '</h3><p class="rf-p1">One-line summary.</p><p class="rf-p2">Supporting detail goes here.</p><div style="margin-top:28px;height:180px;background:#DEDEDE"></div></section>').join('');
  const wipeEl = $('wipe'), CELLS = 260, delays = [];
  wipeEl.innerHTML = Array.from({ length: CELLS }, (_, n) => { const d = ((n % 20) / 19) * 0.7 + Math.random() * 0.3 + Math.floor(n / 20) * 0.004; delays.push(Math.min(1, d)); return '<i></i>'; }).join('');
  const cells = [...wipeEl.children], cellO = new Float32Array(CELLS).fill(-1);

  /* ---------- state ---------- */
  let view = EMB ? 'none' : 'reel', cur = 0, playing = true, t = 11;
  let S = 0, ST = 0, lastWheel = 0, wipeCol = '', dirCol = BLUE;
  let timed = null;                       // a timed wipe (into / out of a case study)
  const hv = [0, 0, 0, 0], hvT = [0, 0, 0, 0];
  const tone = TONES[1].slice(); let toneI = -1, secShown = -1, kScale = 1, kFrame = 0, last = 0, gone = false;
  const rows = [...shell.querySelectorAll('.rf-row')];
  const sc = $('scroller'), media = $('media'), nowEl = $('now');
  const rc = new Ruler($('rc'), { side: 'right', w: 21, h: 560, scale: 1 });
  const PITCH = 11.55, TICK0 = 3.9, TOPY = 100;
  const nTk = () => rc.count();

  /* ---------- wipe: cell opacity is a function of progress w (0..1): cover to .5, reveal after ---------- */
  function paintWipe(w, col) {
    if (col !== wipeCol) { wipeCol = col; wipeEl.style.setProperty('--wc', col); cells.forEach((c) => { c.style.background = col; }); }
    for (let k = 0; k < CELLS; k++) {
      const d = delays[k];
      const o = w <= 0.5 ? clamp((w - d * 0.35) / 0.15, 0, 1) : clamp(1 - (w - (0.5 + d * 0.35)) / 0.15, 0, 1);
      const q = Math.round(o * 20) / 20;
      if (q !== cellO[k]) { cellO[k] = q; cells[k].style.opacity = q; }
    }
  }

  /* ---------- views ---------- */
  function show(v, i) {
    view = v; cur = i;
    $('reel').style.display = v === 'reel' ? '' : 'none'; $('projects').style.display = v === 'projects' ? '' : 'none'; $('case').style.display = v === 'case' ? '' : 'none';
    shell.classList.toggle('rf-on', v !== 'none');
    if (v === 'none') return;
    if (v === 'case') { $('ctitle').textContent = P[i][1]; $('ctag').textContent = P[i][2]; sc.scrollTop = 0; SM.target = 0; }
    if (v === 'reel') applyTone(true); else rc.setColors(PAIRS.page[0], PAIRS.page[1], true);
    spanRuler(true);
  }

  /* ---------- ruler spans ---------- */
  const yTick = (y) => (y - TOPY - TICK0) / PITCH;
  const rowSpan = (i) => [yTick(128 + 136 * i), yTick(128 + 136 * (i + 1)) - 1];
  const caseFrac = () => sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight);
  let lastSpan = '';
  function spanRuler(snap) {
    if (view === 'none') return;
    const n = nTk(); let a, b;
    if (view === 'reel') { a = b = t / 30 * (n - 1); }
    else if (view === 'projects') { [a, b] = rowSpan(cur); }
    else { const w = n / 4 - 1, f = caseFrac(); a = f * (n - 1 - w); b = a + w; }
    const key = a.toFixed(2) + b.toFixed(2); if (!snap && key === lastSpan) return; lastSpan = key; rc.set(a, b, snap);
  }
  function applyTone(snap) { const i = Math.min(3, Math.floor(t / 7.5)); const k = PAIRS[TONEKEY[i]]; rc.setColors(k[0], k[1], snap); }

  /* ---------- Lenis-style smooth scroll for the case study ---------- */
  const SM = { target: 0 };
  const smMax = () => Math.max(0, sc.scrollHeight - sc.clientHeight);
  const smTo = (y) => { SM.target = clamp(y, 0, smMax()); };
  const onCaseWheel = (e) => { if (e.ctrlKey) return; e.preventDefault(); const px = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY; smTo(SM.target + px / kScale); };
  sc.addEventListener('wheel', onCaseWheel, { passive: false });

  /* ---------- input ---------- */
  const onWheel = (e) => {
    if (EMB) { e.stopPropagation(); e.preventDefault(); if (view === 'projects' && !timed && e.deltaY < -30) toCase('close', cur, RED); return; }
    if (view === 'case' || timed) return;
    e.preventDefault(); lastWheel = performance.now();
    const px = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    ST = clamp(ST + px / kScale / 1700, 0, 1);
  };
  shell.addEventListener('wheel', onWheel, { passive: false });
  let ty = null;
  shell.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  shell.addEventListener('touchmove', (e) => { if (EMB) e.stopPropagation(); if (ty == null || view === 'case' || timed) return; const y = e.touches[0].clientY; ST = clamp(ST + (ty - y) / 900, 0, 1); lastWheel = performance.now(); ty = y; }, { passive: true });
  shell.addEventListener('keydown', (e) => {
    if (EMB) e.stopPropagation();
    if (timed) return;
    if (view !== 'case' && (e.key === 'ArrowDown' || e.key === 'PageDown')) { e.preventDefault(); ST = 1; }
    else if (view !== 'case' && (e.key === 'ArrowUp' || e.key === 'PageUp')) { e.preventDefault(); ST = 0; }
    else if (view === 'case' && e.key === 'Escape') toCase('projects', cur, BLUE);
  });
  function toCase(v, i, col) { if (timed) return; timed = { t0: performance.now(), dur: 1500, v, i, col, sw: false }; }
  $('skip').addEventListener('click', () => { if (!timed) ST = 1; });
  $('replay').addEventListener('click', () => { if (EMB) toCase('close', cur, RED); else if (!timed) ST = 0; });
  $('navwork').addEventListener('click', (e) => { e.preventDefault(); if (view === 'case') toCase('projects', cur, BLUE); else if (!timed) ST = 1; });
  $('allp').addEventListener('click', () => toCase('projects', cur, BLUE));
  $('nextp').addEventListener('click', () => toCase('case', (cur + 1) % 4, INK));
  $('rows').addEventListener('click', (e) => { const r = e.target.closest('.rf-row'); if (r) toCase('case', +r.dataset.i, INK); });
  rows.forEach((r, i) => { r.addEventListener('mouseenter', () => { hvT.fill(0); hvT[i] = 1; cur = i; spanRuler(); }); r.addEventListener('mouseleave', () => { hvT[i] = 0; }); });
  $('play').addEventListener('click', () => { playing = !playing; $('icpause').style.display = playing ? '' : 'none'; $('icplay').style.display = playing ? 'none' : ''; $('play').setAttribute('aria-label', playing ? 'Pause reel' : 'Play reel'); });
  $('ruler').addEventListener('click', (e) => {
    const r = $('ruler').getBoundingClientRect(), y = (e.clientY - r.top) / kScale, n = nTk(), i = rc.tickAt(y);
    if (view === 'reel') t = i / (n - 1) * 30;
    else if (view === 'projects') toCase('case', clamp(Math.floor((y + TOPY - 128) / 136), 0, 3), INK);
    else { const w = n / 4 - 1; smTo(clamp((i - w / 2) / (n - 1 - w), 0, 1) * smMax()); }
  });

  /* ---------- the one loop ---------- */
  function frame(now) {
    if (gone) return;
    if (EMB && root.style.display === 'none') { last = now; requestAnimationFrame(frame); return; }
    const dt = Math.min(64, now - (last || now)); last = now; const k60 = dt / 16.667;
    // reel clock
    if (view === 'reel' && playing) { t += dt / 1000; if (t >= 30) t -= 30; }
    if (view === 'reel') {
      const r = Math.floor(t); const txt = '00:' + (r < 10 ? '0' : '') + r; if (nowEl.textContent !== txt) nowEl.textContent = txt;
      const ti = Math.min(3, Math.floor(t / 7.5)); if (ti !== toneI) { toneI = ti; applyTone(false); }
      let mv = 0; for (let j = 0; j < 3; j++) { const d = TONES[ti][j] - tone[j]; tone[j] += d * (1 - Math.pow(1 - 0.045, k60)); mv += Math.abs(d); }
      if (mv > 0.2) media.style.background = rgb(tone);
      spanRuler();
    }
    // pinned stage: wheel moves ST, S follows it every frame, the wipe is scrubbed by S
    if (!timed) {
      if (view !== 'case' && !EMB) {
        if (now - lastWheel > 170 && ST > 0.005 && ST < 0.995 && lastWheel) ST = ST < 0.5 ? 0 : 1;   // settle on a section
        S += (ST - S) * (1 - Math.pow(1 - 0.09, k60)); if (Math.abs(ST - S) < 0.0005) S = ST;
        const w = clamp((S - 0.12) / 0.76, 0, 1);
        if (ST > S + 0.002) dirCol = BLUE; else if (ST < S - 0.002) dirCol = RED;
        paintWipe(w, dirCol);
        const v = w >= 0.5 ? 'projects' : 'reel'; if (v !== view) show(v, cur);
      }
    } else {
      const x = clamp((now - timed.t0) / timed.dur, 0, 1), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      paintWipe(e, timed.col);
      if (e >= 0.5 && !timed.sw) { timed.sw = true; show(timed.v === 'close' ? 'none' : timed.v, timed.i); if (timed.v === 'projects') { S = ST = 1; } }
      if (x >= 1) { const closing = timed.v === 'close'; timed = null; paintWipe(0, wipeCol); if (closing) { root.style.display = 'none'; if (opts.onClose) opts.onClose(); } }
    }
    // hover: row background, preview and chip are interpolated here, not by CSS
    for (let i = 0; i < 4; i++) {
      const d = hvT[i] - hv[i]; if (Math.abs(d) > 0.001) { hv[i] += d * (1 - Math.pow(1 - 0.16, k60)); } else if (hv[i] !== hvT[i]) hv[i] = hvT[i]; else continue;
      const h = hv[i], r = rows[i]; r.style.background = 'rgb(' + Math.round(mix(236, 245, h)) + ',' + Math.round(mix(236, 245, h)) + ',' + Math.round(mix(236, 245, h)) + ')';
      const pv = r.children[2]; pv.style.opacity = h.toFixed(3); pv.style.transform = 'translateX(' + ((1 - h) * 14).toFixed(2) + 'px)';
      r.children[4].style.background = 'rgb(' + Math.round(mix(20, 27, h)) + ',' + Math.round(mix(20, 85, h)) + ',' + Math.round(mix(20, 207, h)) + ')';
    }
    // case study: smooth scroll + scroll-spy
    if (view === 'case') {
      const d = SM.target - sc.scrollTop;
      if (Math.abs(d) > 0.4) sc.scrollTop += d * (1 - Math.pow(1 - 0.1, k60)); else if (d !== 0) sc.scrollTop = SM.target;
      spanRuler();
      const top = sc.getBoundingClientRect().top; let act = 0;
      shell.querySelectorAll('.rf-chap').forEach((el) => { if ((el.getBoundingClientRect().top - top) / kScale <= 687 * 0.45) act = +el.dataset.i; });
      if (act !== secShown) secShown = act;
      shell.querySelectorAll('.rf-chap').forEach((el) => { const on = +el.dataset.i === act ? 1 : 0; const prev = el._on == null ? 0 : el._on; const nx = Math.abs(on - prev) < 0.01 ? on : prev + (on - prev) * (1 - Math.pow(1 - 0.12, k60)); if (nx !== prev || el._on == null) { el._on = nx; const g = Math.round(mix(142, 20, nx)), g2 = Math.round(mix(107, 20, nx)); el.children[1].style.color = 'rgb(' + g + ',' + g + ',' + g + ')'; el.children[2].style.color = 'rgb(' + g2 + ',' + g2 + ',' + g2 + ')'; el.children[3].style.color = 'rgb(' + g2 + ',' + g2 + ',' + g2 + ')'; const n0 = el.children[0]; n0.style.background = 'rgb(' + Math.round(mix(236, 20, nx)) + ',' + Math.round(mix(236, 20, nx)) + ',' + Math.round(mix(236, 20, nx)) + ')'; n0.style.color = 'rgb(' + Math.round(mix(20, 246, nx)) + ',' + Math.round(mix(20, 241, nx)) + ',' + Math.round(mix(20, 232, nx)) + ')'; } });
    }
    if (++kFrame % 30 === 0) { const ks = shell.getBoundingClientRect().height / 800; if (Math.abs(ks - kScale) > 0.001) { kScale = ks; rc.scale = ks; rc.resize(); } }
    requestAnimationFrame(frame);
  }
  const rescale = () => { const k0 = shell.getBoundingClientRect().height / 800; if (k0 > 0 && Math.abs(k0 - kScale) > 0.001) { kScale = k0; rc.scale = k0; rc.resize(); } };
  rescale();
  show(EMB ? 'none' : 'reel', 0);
  requestAnimationFrame(frame);
  const api = {
    off: () => { gone = true; },
    active: () => EMB && root.style.display !== 'none',
    open: () => { if (!EMB || timed || view !== 'none') return; root.style.display = ''; rescale(); toCase('projects', cur, BLUE); },
    hideNow: () => { timed = null; show('none', cur); paintWipe(0, wipeCol || BLUE); root.style.display = 'none'; }
  };
  return api;
}
