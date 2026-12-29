// Lightweight canvas particle bursts, resonance rings, and detent pulses.

export class EffectsManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.ambientTimer = 0;
    this.reducedMotion = false;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
    if (this.reducedMotion) this.clear();
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.ambientTimer = 0;
  }

  emitRing(x, y, options = {}) {
    if (this.reducedMotion) return;
    this.rings.push({
      x,
      y,
      radius: options.startRadius ?? 28,
      maxRadius: options.maxRadius ?? 120,
      lineWidth: options.lineWidth ?? 2.8,
      color: options.color ?? '#4de2ff',
      age: 0,
      life: options.life ?? 0.65,
    });
  }

  emitBurst(x, y, options = {}) {
    if (this.reducedMotion) return;
    const count = options.count ?? 18;
    const speedMin = options.speedMin ?? 55;
    const speedMax = options.speedMax ?? 190;
    const colors = options.colors ?? ['#4de2ff', '#a78bfa', '#34d399', '#ffffff'];
    const size = options.size ?? 2.6;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: size * (0.65 + Math.random() * 0.7),
        color: colors[i % colors.length],
        age: 0,
        life: (options.life ?? 0.75) * (0.7 + Math.random() * 0.5),
      });
    }
  }

  emitDetentPulse(element) {
    this.emitRing(element.x, element.y, {
      startRadius: element.radius - 4,
      maxRadius: element.radius + 26,
      lineWidth: 2,
      color: element.color ?? '#4de2ff',
      life: 0.34,
    });
  }

  emitLockSpark(x, y, dtSec, holdProgress) {
    if (this.reducedMotion || holdProgress <= 0.01) return;
    this.ambientTimer += dtSec;
    const interval = Math.max(0.06, 0.16 - holdProgress * 0.08);
    if (this.ambientTimer < interval) return;
    this.ambientTimer = 0;

    this.emitRing(x, y, {
      startRadius: 34,
      maxRadius: 72 + holdProgress * 42,
      lineWidth: 2,
      color: '#34d399',
      life: 0.45,
    });

    this.emitBurst(x, y, {
      count: 4,
      speedMin: 35,
      speedMax: 95,
      colors: ['#34d399', '#4de2ff', '#ffffff'],
      size: 2.0,
      life: 0.48,
    });
  }

  emitWinCelebration(x, y) {
    this.emitRing(x, y, {
      startRadius: 30,
      maxRadius: 210,
      lineWidth: 4,
      color: '#34d399',
      life: 0.95,
    });
    this.emitRing(x, y, {
      startRadius: 16,
      maxRadius: 155,
      lineWidth: 3,
      color: '#4de2ff',
      life: 0.75,
    });
    this.emitBurst(x, y, {
      count: 34,
      speedMin: 80,
      speedMax: 270,
      colors: ['#34d399', '#4de2ff', '#a78bfa', '#fbbf24', '#ffffff'],
      size: 3.1,
      life: 1.05,
    });
  }

  update(dtSec) {
    const dt = Math.max(0, Math.min(0.05, dtSec));

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const ring = this.rings[i];
      ring.age += dt;
      if (ring.age >= ring.life) {
        this.rings.splice(i, 1);
      }
    }

    const drag = Math.pow(0.18, dt);
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
    }
  }

  render(ctx) {
    if (this.rings.length === 0 && this.particles.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const ring of this.rings) {
      const t = ring.age / ring.life;
      const eased = 1 - Math.pow(1 - t, 3);
      const r = ring.radius + (ring.maxRadius - ring.radius) * eased;
      const alpha = Math.max(0, (1 - t) * 0.85);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(0.8, ring.lineWidth * (1 - t * 0.7));
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const t = p.age / p.life;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.6, p.radius * (1 - t * 0.45)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
