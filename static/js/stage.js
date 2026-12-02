/*
 * Motion engine.
 * Everything turns around one hub below the screen, like a wheel of seasons.
 * A scene is drawn from a single number, d:
 *   d =  0  resting in place
 *   d = -1  fully turned away to the left
 *   d = +1  waiting to the right
 */
(function (R) {
  'use strict';
  const { clamp, img, reduced } = R.util;

  const smooth = (t) => t * t * (3 - 2 * t);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- One season's floating pieces ---------- */
  class Scene {
    constructor(blend, layer, { tin = true } = {}) {
      this.blend = blend;
      this.visible = null;
      this.items = blend.scene.map((s, i) => {
        const [name, x, y, size, rot, front, blur = 0] = s;
        const el = document.createElement('img');
        el.src = img(name);
        el.alt = '';
        el.draggable = false;
        el.className = 'piece' + (blur > 3 ? ' piece-far' : '');
        if (blur) el.style.filter = `blur(${blur}px)`;
        el.style.zIndex = front ? (blur ? 6 : 5) : 3;
        layer.appendChild(el);
        // Stable pseudo-random values so each piece moves a little differently.
        const seed = Math.abs(Math.sin((i + 1) * 12.9898 + blend.id.length * 7.13));
        const near = !blur;
        return { el, x: near ? x * 0.64 : x, y, size: near ? size * 0.86 : size, rot, blur, seed, depth: blur ? 1.7 : front ? 1.25 : 0.75 + seed * 0.25 };
      });
      if (tin) {
        this.tin = document.createElement('div');
        this.tin.className = 'piece piece-tin';
        this.tin.innerHTML = R.tin(blend, { label: false });
        this.tin.style.zIndex = 4;
        layer.appendChild(this.tin);
      }
      this.setVisible(false);
    }

    setVisible(v) {
      if (v === this.visible) return;
      this.visible = v;
      this.items.forEach((p) => { p.el.style.display = v ? '' : 'none'; });
      if (this.tin) this.tin.style.display = v ? '' : 'none';
    }

    layout(g) {
      this.g = g;
      this.items.forEach((p) => {
        p.px = p.size * g.th * g.ps;
        p.el.style.width = p.el.style.height = `${p.px}px`;
      });
      if (this.tin) {
        this.tin.style.height = `${g.th}px`;
        this.tin.style.width = `${g.th * 300 / 470}px`;
      }
    }

    render(d, time, mouse) {
      const g = this.g;
      if (!g) return;
      const still = reduced();
      const ad = Math.abs(d);
      if (ad >= 0.999) { this.setVisible(false); return; }
      this.setVisible(true);
      const dir = Math.sign(d);
      const hubX = g.cx;
      const hubY = g.cy + g.th * 1.55;

      this.items.forEach((p) => {
        // Staggered: some pieces leave sooner and arrive later than others.
        const local = still ? ad : clamp(ad * (1 + p.seed * 0.55), 0, 1);
        const e = ease(local);
        const rx = g.cx + p.x * g.th * g.sx - hubX;
        const ry = g.cy + p.y * g.th - hubY;
        const turn = still ? 0 : dir * e * (0.75 + p.depth * 0.45);
        const reach = still ? 1 : 1 + e * 0.28 * p.depth;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        let x = hubX + (rx * cos - ry * sin) * reach;
        let y = hubY + (rx * sin + ry * cos) * reach;
        let rot = p.rot + (still ? 0 : dir * e * (60 + p.seed * 150));
        if (!still) {
          x += mouse.x * 22 * p.depth;
          y += mouse.y * 16 * p.depth + Math.sin(time * (0.55 + p.seed * 0.5) + p.seed * 20) * 7 * p.depth;
          rot += Math.sin(time * 0.4 + p.seed * 40) * 4;
        }
        const scale = still ? 1 : 1 - e * 0.4;
        p.el.style.opacity = (1 - smooth(clamp((local - 0.4) / 0.6, 0, 1))).toFixed(3);
        p.el.style.transform = `translate3d(${(x - p.px / 2).toFixed(1)}px,${(y - p.px / 2).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      });

      if (this.tin) {
        const e = ease(ad);
        const w = g.th * 300 / 470;
        let x = g.cx + (still ? 0 : dir * e * g.w * 0.46);
        let y = g.cy + (still ? 0 : e * e * g.th * 0.3);
        if (!still) {
          x += mouse.x * 9;
          y += mouse.y * 6 + Math.sin(time * 0.8) * 5;
        }
        const rot = still ? 0 : dir * e * 24 + mouse.x * 1.4;
        const scale = still ? 1 : 1 - e * 0.5;
        this.tin.style.opacity = (1 - smooth(clamp((ad - 0.35) / 0.55, 0, 1))).toFixed(3);
        this.tin.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - g.th / 2).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      }
    }

    destroy() {
      this.items.forEach((p) => p.el.remove());
      if (this.tin) this.tin.remove();
    }
  }

  /* ---------- Weather: petals, bubbles, rain, embers, frost ---------- */
  class Weather {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cache = {};
      this.sets = {};
      this.w = this.h = 0;
    }
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.sets = {};
    }
    sprite(name) {
      if (!this.cache[name]) { const i = new Image(); i.src = img(name); this.cache[name] = i; }
      return this.cache[name];
    }
    particles(b) {
      if (!this.sets[b.id]) {
        const n = Math.round(b.weather.count * clamp(this.w / 1200, 0.45, 1));
        this.sets[b.id] = Array.from({ length: n }, () => ({
          x: Math.random() * this.w, y: Math.random() * this.h, k: Math.random(), p: Math.random() * 6.28
        }));
      }
      return this.sets[b.id];
    }
    clear() { this.ctx.clearRect(0, 0, this.w, this.h); }
    draw(b, alpha, time, dt) {
      if (alpha <= 0.01) return;
      const { ctx, w, h } = this;
      const cfg = b.weather;
      this.particles(b).forEach((q) => {
        const speed = 0.5 + q.k;
        if (cfg.kind === 'rain') {
          q.y += (520 + q.k * 420) * dt; q.x -= 90 * dt;
          if (q.y > h) { q.y = -40; q.x = Math.random() * (w + 120); }
          ctx.globalAlpha = alpha * (0.1 + q.k * 0.22);
          ctx.strokeStyle = '#d8f3e3'; ctx.lineWidth = 1 + q.k * 0.6;
          ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 5, q.y + 22 + q.k * 18); ctx.stroke();
        } else if (cfg.kind === 'ember') {
          q.y -= (16 + q.k * 34) * dt; q.x += Math.sin(time + q.p) * 14 * dt;
          if (q.y < -10) { q.y = h + 10; q.x = Math.random() * w; }
          const glow = 0.35 + 0.35 * Math.sin(time * 2.4 + q.p * 3);
          ctx.fillStyle = '#ffb34d';
          ctx.globalAlpha = alpha * glow * 0.22; ctx.beginPath(); ctx.arc(q.x, q.y, 5 + q.k * 6, 0, 6.283); ctx.fill();
          ctx.globalAlpha = alpha * glow; ctx.beginPath(); ctx.arc(q.x, q.y, 0.8 + q.k * 1.8, 0, 6.283); ctx.fill();
        } else if (cfg.kind === 'frost') {
          q.y += (8 + q.k * 20) * dt; q.x += Math.sin(time * 0.5 + q.p) * 12 * dt;
          if (q.y > h + 10) { q.y = -10; q.x = Math.random() * w; }
          ctx.fillStyle = '#ece6ff';
          ctx.globalAlpha = alpha * (0.2 + q.k * 0.5);
          ctx.beginPath(); ctx.arc(q.x, q.y, 0.7 + q.k * 2, 0, 6.283); ctx.fill();
        } else {
          q.y += cfg.vy * speed * dt;
          q.x += (cfg.vx * speed + Math.sin(time * 0.9 + q.p) * 18) * dt;
          if (q.y > h + 40) { q.y = -40; q.x = Math.random() * w; }
          if (q.y < -40) { q.y = h + 40; q.x = Math.random() * w; }
          if (q.x > w + 40) q.x = -40;
          const im = this.sprite(cfg.sprites[Math.floor(q.p) % cfg.sprites.length]);
          if (!im.complete || !im.naturalWidth) return;
          const s = cfg.size[0] + q.k * (cfg.size[1] - cfg.size[0]);
          ctx.save();
          ctx.globalAlpha = alpha * (0.35 + q.k * 0.5);
          ctx.translate(q.x, q.y);
          if (cfg.vy > 0) {
            ctx.rotate(q.p + time * (0.3 + q.k * 0.6));
            ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(time * 0.8 + q.p)));
          }
          const ratio = im.naturalWidth / im.naturalHeight;
          ctx.drawImage(im, -s * ratio / 2, -s / 2, s * ratio, s);
          ctx.restore();
        }
      });
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Animation loop that pauses when nothing is on screen ---------- */
  function loop(host, frame) {
    let id = 0, last = 0, onScreen = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const tick = (now) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      const k = 1 - Math.pow(0.002, dt);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      frame(now / 1000, dt, mouse);
      id = onScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!id && onScreen && !document.hidden) { last = 0; id = requestAnimationFrame(tick); } };
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      mouse.tx = clamp(e.clientX / window.innerWidth * 2 - 1, -1, 1);
      mouse.ty = clamp(e.clientY / window.innerHeight * 2 - 1, -1, 1);
    };
    const io = new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; wake(); });
    io.observe(host);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', wake);
    wake();
    return {
      wake,
      stop() {
        cancelAnimationFrame(id); id = 0; onScreen = false;
        io.disconnect();
        window.removeEventListener('pointermove', move);
        document.removeEventListener('visibilitychange', wake);
      }
    };
  }

  R.motion = { Scene, Weather, loop, ease, smooth };
})(window.RITU);
