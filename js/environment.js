export class CosmicEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.starLayers = [];
    this.nebulae = [];
    this.galaxies = [];
    this.dust = [];
    this.currents = [];

    this.resize(width, height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    // 3 parallax star layers: far, mid, near
    const layerConfigs = [
      { count: 110, sizeMax: 1.1, speed: 0.015, alpha: 0.45, color: '#93c5fd' },
      { count: 70, sizeMax: 1.7, speed: 0.035, alpha: 0.7, color: '#e0f2fe' },
      { count: 35, sizeMax: 2.4, speed: 0.065, alpha: 0.95, color: '#7dd3fc' },
    ];

    this.starLayers = layerConfigs.map((cfg) => ({
      speed: cfg.speed,
      color: cfg.color,
      stars: Array.from({ length: cfg.count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * cfg.sizeMax + 0.4,
        baseAlpha: Math.random() * cfg.alpha + 0.2,
        twinkleSpeed: Math.random() * 2.2 + 0.8,
        phase: Math.random() * Math.PI * 2,
      })),
    }));

    // Colorful nebula clouds (blue, purple, cyan)
    const nebulaColors = [
      'rgba(56, 189, 248, 0.14)',  // Cyan
      'rgba(168, 85, 247, 0.14)',  // Purple
      'rgba(37, 99, 235, 0.16)',   // Deep Blue
      'rgba(139, 92, 246, 0.12)',  // Violet
    ];

    this.nebulae = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.max(width, height) * (0.22 + Math.random() * 0.18),
      color: nebulaColors[i % nebulaColors.length],
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 6,
      phase: Math.random() * Math.PI * 2,
    }));

    // Distant galaxies
    this.galaxies = Array.from({ length: 3 }, (_, i) => ({
      x: width * (0.2 + i * 0.3) + (Math.random() - 0.5) * 120,
      y: height * (0.25 + (i % 2) * 0.45) + (Math.random() - 0.5) * 100,
      radius: 45 + Math.random() * 45,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.04),
      tilt: 0.45 + Math.random() * 0.3,
      hue: i % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(168, 85, 247, 0.22)',
    }));

    // Floating space dust particles
    this.dust = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 14,
      size: Math.random() * 2 + 1,
      alpha: Math.random() * 0.35 + 0.1,
      color: Math.random() > 0.5 ? '#38bdf8' : '#a855f7',
    }));

    // Invisible nebula current zones (push, pull, curve)
    const types = ['push', 'pull', 'curve'];
    this.currents = Array.from({ length: 5 }, (_, i) => ({
      x: width * (0.15 + Math.random() * 0.7),
      y: height * (0.15 + Math.random() * 0.7),
      radius: 170 + Math.random() * 110,
      type: types[i % types.length],
      angle: Math.random() * Math.PI * 2,
      spin: Math.random() > 0.5 ? 1 : -1,
      strength: 180 + Math.random() * 90,
    }));
  }

  getDriftForce(x, y) {
    let fx = 0;
    let fy = 0;

    for (const c of this.currents) {
      const dx = c.x - x;
      const dy = c.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist >= c.radius || dist < 1) continue;

      const t = 1 - dist / c.radius;
      const falloff = t * t * (3 - 2 * t); // smoothstep
      const force = c.strength * falloff;

      if (c.type === 'push') {
        fx += Math.cos(c.angle) * force;
        fy += Math.sin(c.angle) * force;
      } else if (c.type === 'pull') {
        fx += (dx / dist) * force;
        fy += (dy / dist) * force;
      } else if (c.type === 'curve') {
        // Tangential swirl + gentle inward curve
        const nx = dx / dist;
        const ny = dy / dist;
        fx += (-ny * c.spin * 0.9 + nx * 0.25) * force;
        fy += (nx * c.spin * 0.9 + ny * 0.25) * force;
      }
    }

    return { fx, fy };
  }

  update(dt, vx = 0, vy = 0) {
    this.time += dt;

    // Update nebula clouds
    for (const neb of this.nebulae) {
      neb.x += (neb.vx - vx * 0.01) * dt;
      neb.y += (neb.vy - vy * 0.01) * dt;
      neb.phase += dt * 0.4;

      if (neb.x < -neb.radius) neb.x = this.width + neb.radius;
      if (neb.x > this.width + neb.radius) neb.x = -neb.radius;
      if (neb.y < -neb.radius) neb.y = this.height + neb.radius;
      if (neb.y > this.height + neb.radius) neb.y = -neb.radius;
    }

    // Update distant galaxies
    for (const gal of this.galaxies) {
      gal.angle += gal.rotSpeed * dt;
      gal.x -= vx * 0.008 * dt;
      gal.y -= vy * 0.008 * dt;
    }

    // Update parallax star layers
    for (const layer of this.starLayers) {
      for (const star of layer.stars) {
        star.x -= (vx * layer.speed + 8 * layer.speed) * dt;
        star.y -= vy * layer.speed * dt;
        star.phase += star.twinkleSpeed * dt;

        if (star.x < 0) star.x += this.width;
        if (star.x > this.width) star.x -= this.width;
        if (star.y < 0) star.y += this.height;
        if (star.y > this.height) star.y -= this.height;
      }
    }

    // Update floating space dust (reacts subtly to invisible nebula currents)
    for (const mote of this.dust) {
      const drift = this.getDriftForce(mote.x, mote.y);
      const driftMag = Math.hypot(drift.fx, drift.fy);
      mote.energy = Math.min(1, driftMag / 220);

      mote.vx = mote.vx * 0.96 + (drift.fx * 0.25) * dt;
      mote.vy = mote.vy * 0.96 + (drift.fy * 0.25) * dt;

      mote.x += (mote.vx - vx * 0.08) * dt;
      mote.y += (mote.vy - vy * 0.08) * dt;

      if (mote.x < 0) mote.x += this.width;
      if (mote.x > this.width) mote.x -= this.width;
      if (mote.y < 0) mote.y += this.height;
      if (mote.y > this.height) mote.y -= this.height;
    }
  }

  draw(ctx) {
    // 1. Nebula clouds
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const neb of this.nebulae) {
      const pulse = 1 + Math.sin(neb.phase) * 0.06;
      const r = neb.radius * pulse;
      const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, r);
      grad.addColorStop(0, neb.color);
      grad.addColorStop(0.55, neb.color.replace(/[\d.]+\)$/, '0.05)'));
      grad.addColorStop(1, 'rgba(4, 6, 13, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(neb.x, neb.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Distant galaxies
    for (const gal of this.galaxies) {
      ctx.save();
      ctx.translate(gal.x, gal.y);
      ctx.rotate(gal.angle);
      ctx.scale(1, gal.tilt);

      const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, gal.radius);
      coreGrad.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
      coreGrad.addColorStop(0.35, gal.hue);
      coreGrad.addColorStop(1, 'rgba(4, 6, 13, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, gal.radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle spiral arms
      ctx.strokeStyle = gal.hue;
      ctx.lineWidth = 2;
      for (let arm = 0; arm < 2; arm++) {
        ctx.beginPath();
        for (let t = 0; t < 18; t++) {
          const theta = t * 0.28 + arm * Math.PI;
          const dist = t * (gal.radius / 20);
          const px = Math.cos(theta) * dist;
          const py = Math.sin(theta) * dist;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Multi-layer twinkling stars
    for (const layer of this.starLayers) {
      ctx.fillStyle = layer.color;
      for (const star of layer.stars) {
        const flicker = 0.65 + 0.35 * Math.sin(star.phase);
        ctx.globalAlpha = star.baseAlpha * flicker;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 4. Floating space dust (glows & streaks subtly in stronger currents)
    for (const mote of this.dust) {
      const energy = mote.energy || 0;
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, mote.alpha + energy * 0.35);
      ctx.fillStyle = mote.color;
      ctx.shadowBlur = 8 + energy * 10;
      ctx.shadowColor = mote.color;

      if (energy > 0.18) {
        ctx.strokeStyle = mote.color;
        ctx.lineWidth = mote.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(mote.x, mote.y);
        ctx.lineTo(mote.x - mote.vx * 0.06, mote.y - mote.vy * 0.06);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
