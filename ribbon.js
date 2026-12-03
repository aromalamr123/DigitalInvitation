// Satin ribbon tied in an infinity bow across the opening card.
//
// The ribbon is drawn on a canvas so it can behave like real fabric:
//  - the satin catches the light and shows its darker underside where it twists
//  - pulling a tail stretches it and draws the loops back through the knot
//  - once untied, the two halves slip off the card edges and fall with gravity,
//    fluttering and twisting in the air (a small Verlet cloth simulation)
(function () {
  const FRONT = [214, 146, 128];  // satin face
  const BACK = [172, 104, 90];    // duller underside
  const SHEEN = '255, 238, 228';
  const GOLD = 'rgba(214, 178, 116, .9)';

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  class SatinRibbon {
    constructor({ canvas, anchor, handle, onUntie }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.anchor = anchor;
      this.handle = handle;
      this.onUntie = onUntie;
      this.state = 'tied';     // tied → slipping → falling → gone
      this.pull = 0;           // how far a tail has been pulled (px)
      this.side = 1;           // which tail: -1 left, 1 right
      this.drag = null;
      this.auto = null;
      this.strands = [];
      this.width = 17;
      this.resize = this.resize.bind(this);
      this.frame = this.frame.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
      this.bindPointer();
      this.last = performance.now();
      requestAnimationFrame(this.frame);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.vw = window.innerWidth;
      this.vh = window.innerHeight;
      this.canvas.width = Math.round(this.vw * dpr);
      this.canvas.height = Math.round(this.vh * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    knot() {
      const r = this.anchor.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + 46 };
    }

    // ---------- interaction ----------
    bindPointer() {
      const h = this.handle;
      h.addEventListener('pointerdown', (e) => {
        if (this.state !== 'tied' || this.auto) return;
        const k = this.knot();
        this.side = e.clientX < k.x ? -1 : 1;
        this.drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
        h.setPointerCapture?.(e.pointerId);
      });
      h.addEventListener('pointermove', (e) => {
        if (!this.drag || this.state !== 'tied') return;
        this.drag.dx = e.clientX - this.drag.x0;
        this.drag.dy = e.clientY - this.drag.y0;
        this.pull = clamp(this.drag.dy, 0, 140);
        if (this.pull > 78) this.untie();
      });
      const up = () => {
        if (!this.drag) return;
        const pulled = this.pull;
        this.drag = null;
        if (this.state !== 'tied') return;
        if (pulled > 34) this.untie();
        else if (pulled < 8) this.tug();
      };
      h.addEventListener('pointerup', up);
      h.addEventListener('pointercancel', () => { this.drag = null; });
      h.addEventListener('click', () => this.tug()); // keyboard Enter / Space
    }

    // A tap gives the ribbon a quick tug on the right tail, then unties it.
    tug() {
      if (this.state !== 'tied' || this.auto || this.drag) return;
      this.side = 1;
      this.auto = { start: performance.now() };
    }

    untie() {
      if (this.state !== 'tied') return;
      this.state = 'slipping';
      this.slipStart = performance.now();
      this.slipFrom = this.pull;
      this.onUntie?.();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.state = 'gone';
        this.canvas.remove();
      }
    }

    // ---------- tied geometry ----------
    tailEnd(k, side, t) {
      const sway = Math.sin(t * 1.7 + (side > 0 ? 1.4 : 0)) * 3;
      const base = { x: k.x + side * 30 + sway, y: k.y + 74 };
      if (side === this.side && this.pull > 0) {
        const dx = this.drag ? this.drag.dx * .45 : 0;
        return { x: base.x + dx, y: base.y + this.pull };
      }
      return base;
    }

    tail(k, side, t) {
      const end = this.tailEnd(k, side, t);
      const start = { x: k.x + side * 3, y: k.y + 7 };
      const ctrl = { x: lerp(start.x, end.x, .35) - side * 8, y: lerp(start.y, end.y, .5) };
      const pts = [];
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        pts.push({
          x: a * start.x + b * ctrl.x + c * end.x,
          y: a * start.y + b * ctrl.y + c * end.y,
          th: .35 * Math.sin(u * 2.6 + t * 1.3 + side) + side * .15,
        });
      }
      return pts;
    }

    band(k, side) {
      const pts = [];
      const from = side < 0 ? -14 : this.vw + 14;
      const to = k.x + side * 9;
      const n = Math.max(6, Math.round(Math.abs(to - from) / 8));
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        pts.push({ x: lerp(from, to, u), y: k.y, th: .08 });
      }
      return pts;
    }

    loop(k, side, scale, t) {
      const L = 74 * scale, H = 56 * scale;
      const breathe = 1 + Math.sin(t * 1.8) * .015;
      const pts = [];
      const n = 34;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        pts.push({
          x: k.x + side * L * breathe * Math.sin(Math.PI * u),
          y: k.y - H * .5 * Math.sin(2 * Math.PI * u) + 5 * Math.sin(Math.PI * u) * scale,
          th: .95 * Math.cos(2 * Math.PI * u),
          w: .32 + .68 * Math.pow(Math.sin(Math.PI * u), .55),
        });
      }
      return pts;
    }

    // ---------- falling simulation ----------
    startFalling(k, t) {
      const make = (side) => {
        const band = this.band(k, side);
        const tail = this.tail(k, side, t);
        const pts = band.concat(tail.slice(1));
        const tailFrom = band.length;
        return {
          side,
          pinnedUntil: performance.now() + 260 + Math.random() * 120,
          seed: Math.random() * 10,
          p: pts.map((q, i) => {
            const isTail = i >= tailFrom;
            const pulled = isTail && side === this.side;
            const vy = isTail ? (pulled ? 5 : 1.5) : 0;
            return { x: q.x, y: q.y, px: q.x - side * (isTail ? .4 : 0), py: q.y - vy, th: q.th };
          }),
          rest: pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y)),
        };
      };
      this.strands = [make(-1), make(1)];
      this.fallStart = performance.now();
      this.state = 'falling';
    }

    simulate(dt, t) {
      const g = 2100;
      const steps = Math.ceil(dt / (1 / 120));
      const h = dt / steps;
      const now = performance.now();
      for (let s = 0; s < steps; s++) {
        for (const st of this.strands) {
          const pinned = now < st.pinnedUntil;
          st.p.forEach((q, i) => {
            if (i === 0 && pinned) return;
            const vx = (q.x - q.px) * .988;
            const vy = (q.y - q.py) * .985;
            q.px = q.x; q.py = q.y;
            const flutter = Math.sin(t * 7 + i * .45 + st.seed) * 160 + st.side * 60;
            q.x += vx + flutter * h * h;
            q.y += vy + g * h * h;
          });
          for (let it = 0; it < 6; it++) {
            for (let i = 0; i < st.rest.length; i++) {
              const a = st.p[i], b = st.p[i + 1];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || .0001;
              const diff = (d - st.rest[i]) / d;
              const aFixed = i === 0 && pinned;
              const wa = aFixed ? 0 : .5, wb = aFixed ? 1 : .5;
              a.x += dx * diff * wa; a.y += dy * diff * wa;
              b.x -= dx * diff * wb; b.y -= dy * diff * wb;
            }
          }
        }
      }
      // Twist follows the sideways motion, smoothed along the ribbon.
      for (const st of this.strands) {
        const p = st.p;
        for (let i = 0; i < p.length; i++) p[i].th += (p[i].x - p[i].px) * .05 + Math.sin(t * 5 + i * .3 + st.seed) * .015;
        for (let i = 1; i < p.length - 1; i++) p[i].th = p[i].th * .6 + (p[i - 1].th + p[i + 1].th) * .2;
      }
      return this.strands.every((st) => st.p.every((q) => q.y > this.vh + 40));
    }

    // ---------- drawing ----------
    strip(pts, { notch = false, alpha = 1, shadow = 0, gloss = null } = {}) {
      const ctx = this.ctx;
      const n = pts.length;
      if (n < 2) return;
      const L = [], R = [], cs = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let tx = b.x - a.x, ty = b.y - a.y;
        const len = Math.hypot(tx, ty) || 1;
        tx /= len; ty /= len;
        const c = Math.cos(pts[i].th || 0);
        const hw = this.width * .5 * (pts[i].w ?? 1) * Math.max(.16, Math.abs(c));
        L.push({ x: pts[i].x - ty * hw, y: pts[i].y + tx * hw, tx, ty });
        R.push({ x: pts[i].x + ty * hw, y: pts[i].y - tx * hw });
        cs.push(c);
      }
      if (notch) {
        const e = pts[n - 1], t = L[n - 1];
        pts = pts.slice();
        pts[n - 1] = { x: e.x - t.tx * this.width * .55, y: e.y - t.ty * this.width * .55 };
      }

      if (shadow > 0) {
        ctx.fillStyle = `rgba(92, 54, 40, ${shadow})`;
        ctx.beginPath();
        L.forEach((q, i) => (i ? ctx.lineTo(q.x + 1.5, q.y + 4) : ctx.moveTo(q.x + 1.5, q.y + 4)));
        for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i].x + 1.5, R[i].y + 4);
        ctx.fill();
      }

      ctx.globalAlpha = alpha;
      for (let i = 0; i < n - 1; i++) {
        const c = (cs[i] + cs[i + 1]) / 2;
        const front = c >= 0;
        const lit = .64 + .36 * Math.abs(c);
        const spec = front ? Math.pow(Math.abs(c), 8) * 26 : 0;
        const g = gloss ? gloss(pts[i]) : 0;
        const base = front ? FRONT : BACK;
        const col = base.map((v) => Math.round(clamp(v * lit + spec + g * 60, 0, 255)));
        ctx.fillStyle = ctx.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (notch && i === n - 2) {
          ctx.moveTo(L[i].x, L[i].y); ctx.lineTo(L[i + 1].x, L[i + 1].y);
          ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
          ctx.lineTo(R[i + 1].x, R[i + 1].y); ctx.lineTo(R[i].x, R[i].y);
        } else {
          ctx.moveTo(L[i].x, L[i].y); ctx.lineTo(L[i + 1].x, L[i + 1].y);
          ctx.lineTo(R[i + 1].x, R[i + 1].y); ctx.lineTo(R[i].x, R[i].y);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();

      }
      // satin sheen: one continuous soft light band running along the ribbon
      const p = (A, B, f) => ({ x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f) });
      const avg = cs.reduce((t, c) => t + Math.max(0, c), 0) / n;
      if (avg > .05) {
        const top = [], bottom = [];
        for (let i = 0; i < n; i++) {
          const k = Math.max(0, cs[i]);         // sheen fades where the ribbon turns over
          const f0 = .5 - .3 * k, f1 = .5 - .06 * k;
          top.push(p(L[i], R[i], f0));
          bottom.push(p(L[i], R[i], f1));
        }
        ctx.fillStyle = `rgba(${SHEEN}, ${.42 * avg})`;
        ctx.beginPath();
        top.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        for (let i = n - 1; i >= 0; i--) ctx.lineTo(bottom[i].x, bottom[i].y);
        ctx.closePath(); ctx.fill();
      }
      if (gloss) {                              // a slow glint travelling along the band
        for (let i = 0; i < n - 1; i++) {
          const g = gloss(pts[i]);
          if (g < .02) continue;
          ctx.fillStyle = `rgba(${SHEEN}, ${g})`;
          ctx.beginPath();
          ctx.moveTo(L[i].x, L[i].y); ctx.lineTo(L[i + 1].x, L[i + 1].y);
          ctx.lineTo(R[i + 1].x, R[i + 1].y); ctx.lineTo(R[i].x, R[i].y);
          ctx.closePath(); ctx.fill();
        }
      }
      // fine gold edging like a wired-edge ribbon
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = .9;
      for (const edge of [L, R]) {
        ctx.beginPath();
        edge.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    drawKnot(k, scale) {
      if (scale <= .02) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.scale(scale, scale);
      const grad = ctx.createLinearGradient(0, -11, 0, 11);
      grad.addColorStop(0, '#e2a594'); grad.addColorStop(.45, '#c0786a');
      grad.addColorStop(.55, '#a8604f'); grad.addColorStop(1, '#cf8f7e');
      ctx.fillStyle = grad;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = .9;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-8.5, -11, 17, 22, 6) : ctx.rect(-8.5, -11, 17, 22);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 62, 48, .45)';
      ctx.lineWidth = .8;
      for (const x of [-3, 2.5]) {
        ctx.beginPath(); ctx.moveTo(x, -9); ctx.quadraticCurveTo(x + 1.5, 0, x, 9); ctx.stroke();
      }
      ctx.fillStyle = `rgba(${SHEEN}, .35)`;
      ctx.fillRect(-6, -9, 3, 18);
      ctx.restore();
    }

    frame(now) {
      if (this.state === 'gone') return;
      const dt = Math.min(.033, (now - this.last) / 1000);
      this.last = now;
      const t = now / 1000;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.vw, this.vh);
      const k = this.knot();

      if (this.auto && this.state === 'tied') {
        const u = clamp((now - this.auto.start) / 380);
        this.pull = easeOut(u) * 84;
        if (u >= 1) this.untie();
      } else if (!this.drag && this.state === 'tied') {
        this.pull *= .82; // springs back if let go early
      }

      if (this.state === 'tied' || this.state === 'slipping') {
        let loopScale = 1 - .55 * clamp(this.pull / 84);
        let knotScale = 1;
        if (this.state === 'slipping') {
          const u = clamp((now - this.slipStart) / 200);
          loopScale *= 1 - easeOut(u);
          knotScale = 1 - u;
          if (u >= 1) { this.startFalling(k, t); }
        }
        const sheenX = ((t * 120) % (this.vw + 400)) - 200;
        const gloss = (q) => .22 * Math.exp(-Math.pow((q.x - sheenX) / 46, 2));
        if (this.state !== 'falling') {
          for (const side of [-1, 1]) this.strip(this.tail(k, side, t), { notch: true, shadow: .12 });
          for (const side of [-1, 1]) this.strip(this.band(k, side), { shadow: .14, gloss });
          if (loopScale > .03) for (const side of [-1, 1]) this.strip(this.loop(k, side, loopScale, t), { shadow: .1 });
          this.drawKnot(k, knotScale);
        }
      }

      if (this.state === 'falling') {
        const done = this.simulate(dt, t);
        const lift = clamp((now - this.fallStart) / 500);
        for (const st of this.strands) this.strip(st.p, { notch: true, shadow: .12 * (1 - lift) });
        if (done) {
          this.state = 'gone';
          this.canvas.remove();
          return;
        }
      }
      requestAnimationFrame(this.frame);
    }
  }

  window.SatinRibbon = SatinRibbon;
})();
