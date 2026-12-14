/* the reel's controls, on the picture: play, time, skip in one pill, and the tick ruler on the right edge.
   hooks: { total, seek(s), togglePause() -> paused, skip() } */
function mountReelControls(layer, hooks) {
  rfStyles(null);
  const arrow = '<svg class="rf-ni" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" style="transform:rotate(-90deg)"><g class="rf-nig"><path d="M12 4.5L12 18.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-miterlimit="10"/><path d="M18 13.5L12 19.5L6 13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="10"/></g></svg>';
  const w = document.createElement('div'); w.className = 'rf rf-mini'; w.setAttribute('data-rctl', ''); w.style.opacity = '0';
  const tot = Math.round(hooks.total), tt = '00:' + (tot < 10 ? '0' : '') + tot;
  w.innerHTML = '<div class="rf-gl" style="left:40px;right:40px;top:28px;height:1px"></div><div class="rf-gl" style="left:40px;right:40px;top:84px;height:1px"></div><div class="rf-gl" style="left:40px;right:40px;top:772px;height:1px"></div><div class="rf-gl" style="top:28px;bottom:28px;left:40px;width:1px"></div><div class="rf-gl" style="top:28px;bottom:28px;left:1240px;width:1px"></div>'
    + '<div class="rf-abs rf-shell" style="left:56px;bottom:48px;gap:10px;padding:0 18px 0 8px"><span class="rf-mono rf-up" style="padding-left:10px">Scroll</span>' + arrow.replace('width="16" height="16"', 'width="14" height="14"').replace('rotate(-90deg)', 'rotate(0deg)') + '</div>'
    + '<div class="rf-ruler" data-r="ruler" style="right:52px;top:100px"><canvas data-r="rc"></canvas></div>'
    + '<div class="rf-abs rf-shell" style="right:56px;bottom:48px">'
    + '<button type="button" data-r="play" class="rf-pxb" aria-label="Pause reel" style="flex:none;width:40px;height:40px;border:0;border-radius:20px;background:#141414;color:#F6F1E8;padding:0"><span class="rf-pxl s" data-px="16" aria-hidden="true"></span><span class="rf-lab" style="display:grid;place-items:center;width:100%;height:100%"><svg data-r="icpause" width="14" height="14" viewBox="0 0 14 14"><rect x="2.5" y="2" width="3" height="10" fill="currentColor"/><rect x="8.5" y="2" width="3" height="10" fill="currentColor"/></svg><svg data-r="icplay" style="display:none" width="14" height="14" viewBox="0 0 14 14"><path d="M3.5 2l8.5 5-8.5 5z" fill="currentColor"/></svg></span></button>'
    + '<span class="rf-mono" style="font-variant-numeric:tabular-nums;color:#141414"><span data-r="now">00:00</span>&nbsp;<span class="rf-mut">/ ' + tt + '</span></span>'
    + '<span aria-hidden="true" style="width:1px;height:24px;background:#C4C4C4"></span>'
    + '<button type="button" data-r="skip" class="rf-pxb rf-pill"><span class="rf-pxl" data-px="96" aria-hidden="true"></span><span class="rf-lab"><span>Skip to projects</span><span class="rf-chip">' + arrow + '</span></span></button></div>';
  layer.appendChild(w);
  const $ = (k) => w.querySelector('[data-r="' + k + '"]');
  w.querySelectorAll('.rf-pxl').forEach((el) => { el.innerHTML = Array.from({ length: +el.dataset.px }, () => '<i style="transition-delay:' + (Math.random() * 0.25).toFixed(3) + 's"></i>').join(''); });
  const rc = new Ruler($('rc'), { side: 'right', w: 21, h: 560, scale: 1 });
  const LIGHT = [[217, 217, 217], [110, 110, 115]], DARK = [[74, 74, 74], [246, 241, 232]];
  let dark = null, lastSec = -1, paused = false, frame = 0;
  $('play').addEventListener('click', () => { paused = hooks.togglePause(); $('icpause').style.display = paused ? 'none' : ''; $('icplay').style.display = paused ? '' : 'none'; $('play').setAttribute('aria-label', paused ? 'Play reel' : 'Pause reel'); });
  $('skip').addEventListener('click', () => hooks.skip());
  $('ruler').addEventListener('click', (e) => {
    const k = $('ruler').getBoundingClientRect().height / 560 || 1, y = (e.clientY - $('ruler').getBoundingClientRect().top) / k, n = rc.count();
    hooks.seek(rc.tickAt(y) / (n - 1) * hooks.total);
  });
  return {
    tick(T0, isDark) {
      const sec = Math.floor(T0); if (sec !== lastSec) { lastSec = sec; $('now').textContent = '00:' + (sec < 10 ? '0' : '') + sec; }
      if (isDark !== dark) { dark = isDark; const c = isDark ? DARK : LIGHT; rc.setColors(c[0], c[1], dark === null); }
      const n = rc.count(), p = T0 / hooks.total * (n - 1); rc.set(p, p);
      if (++frame % 30 === 0) { const k = layer.getBoundingClientRect().height / 800; if (k > 0 && Math.abs(k - rc.scale) > 0.001) { rc.scale = k; rc.resize(); } }
    },
    vis(op, pe) { w.style.opacity = op; w.classList.toggle('rf-live', pe === 'auto'); },
    isPaused: () => paused
  };
}
