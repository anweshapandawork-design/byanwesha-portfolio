/* Canvas tick ruler, measured from premotio's .app-ruler__canvas
   pitch 11.55 css px, first tick at 3.9, tick 1 css px thick,
   base 50% width #d9d9d9 -> full width #6e6e73 across a smoothstep falloff (5.3 ticks)
   either side of the active span. The span glides with a lerp, no CSS transition. */
(function () {
  const PITCH = 11.55, TOP = 3.9, THICK = 1, R = 5.3;
  const BASE = [217, 217, 217], ACT = [110, 110, 115];
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  function o_w(r, css, fallback, k) { return css ? css[k] : (r.o[k] || fallback); }
  function Ruler(canvas, o) {
    o = o || {};
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.o = o; this.scale = o.scale || 1;
    this.side = o.side || 'left';            // which edge the ticks grow from
    this.base = o.base || BASE; this.act = o.act || ACT;
    this.cb = this.base.slice(); this.ca = this.act.slice(); this.kb = this.base.slice(); this.kc = this.act.slice();
    this.lerp = o.lerp == null ? 0.14 : o.lerp;
    this.a = this.ta = 0; this.b = this.tb = 0; this.raf = 0; this.last = 0;
    this.resize();
  }
  Ruler.prototype.count = function () { return Math.floor((this.H - TOP) / PITCH) + 1; };
  Ruler.prototype.resize = function (css) {
    const c = this.c, dpr = (window.devicePixelRatio || 1) * this.scale;
    const rc = c.getBoundingClientRect(); this.W = o_w(this, css, rc.width, 'w'); this.H = o_w(this, css, rc.height, 'h'); this.dpr = dpr;
    c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr);
    this.draw();
  };
  /* span is in tick units: a..b stays full width, falls off over R ticks each side */
  Ruler.prototype.set = function (a, b, snap) {
    this.ta = a; this.tb = b == null ? a : b;
    if (snap) { this.a = this.ta; this.b = this.tb; this.draw(); return; }
    this.kick();
  };
  Ruler.prototype.setColors = function (base, act, snap) {
    this.kb = base.slice(); this.kc = act.slice();
    if (snap) { this.cb = base.slice(); this.ca = act.slice(); this.draw(); return; }
    this.kick();
  };
  Ruler.prototype.kick = function () { if (this.raf) return; this.last = performance.now(); this.raf = requestAnimationFrame(this.step.bind(this)); };
  Ruler.prototype.step = function (now) {
    this.raf = 0; const dt = Math.min(64, now - this.last) / 16.667; this.last = now;
    const k = 1 - Math.pow(1 - this.lerp, dt);
    this.a += (this.ta - this.a) * k; this.b += (this.tb - this.b) * k;
    let cd = 0; for (let j = 0; j < 3; j++) { this.cb[j] += (this.kb[j] - this.cb[j]) * k; this.ca[j] += (this.kc[j] - this.ca[j]) * k; cd = Math.max(cd, Math.abs(this.kb[j] - this.cb[j]), Math.abs(this.kc[j] - this.ca[j])); }
    const done = Math.abs(this.ta - this.a) < 0.002 && Math.abs(this.tb - this.b) < 0.002 && cd < 0.5;
    if (done) { this.a = this.ta; this.b = this.tb; this.cb = this.kb.slice(); this.ca = this.kc.slice(); }
    this.draw(); if (!done) this.kick();
  };
  Ruler.prototype.draw = function () {
    const ctx = this.ctx, dpr = this.dpr, W = this.c.width, n = this.count();
    ctx.clearRect(0, 0, W, this.c.height);
    const th = Math.max(1, Math.round(THICK * dpr));
    for (let i = 0; i < n; i++) {
      const d = i < this.a ? this.a - i : i > this.b ? i - this.b : 0;
      const f = smooth(1 - d / R);
      const w = W * (0.5 + 0.5 * f), y = Math.floor((TOP + PITCH * i) * dpr);
      const r = this.cb[0] + (this.ca[0] - this.cb[0]) * f, g = this.cb[1] + (this.ca[1] - this.cb[1]) * f, b = this.cb[2] + (this.ca[2] - this.cb[2]) * f;
      ctx.fillStyle = 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
      ctx.fillRect(this.side === 'right' ? W - w : 0, y, w, th);
    }
  };
  /* y in css px inside the canvas -> tick index (float) */
  Ruler.prototype.tickAt = function (y) { return Math.max(0, Math.min(this.count() - 1, (y - TOP) / PITCH)); };
  window.Ruler = Ruler;
})();
