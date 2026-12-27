import { CONFIG } from './config.js';

export class Starfield {
  constructor(width, height, count = 160) {
    this.stars = [];
    this.resize(width, height, count);
  }

  resize(width, height, count = 160) {
    this.width = width;
    this.height = height;
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.8 + 0.4,
      alpha: Math.random() * 0.7 + 0.2,
      speed: Math.random() * 18 + 6,
      twinkleSpeed: Math.random() * 2 + 1,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  update(dt, vx = 0, vy = 0) {
    for (const star of this.stars) {
      star.x -= (vx * 0.04 + star.speed * 0.2) * dt;
      star.y -= (vy * 0.04) * dt;
      star.phase += star.twinkleSpeed * dt;

      if (star.x < 0) star.x += this.width;
      if (star.x > this.width) star.x -= this.width;
      if (star.y < 0) star.y += this.height;
      if (star.y > this.height) star.y -= this.height;
    }
  }

  draw(ctx) {
    for (const star of this.stars) {
      const flicker = 0.65 + 0.35 * Math.sin(star.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha * flicker})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, life = 0.5, size = 2.5) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class Projectile {
  constructor(x, y, angle, isEnemy = false) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * CONFIG.PROJECTILE.SPEED * (isEnemy ? 0.55 : 1);
    this.vy = Math.sin(angle) * CONFIG.PROJECTILE.SPEED * (isEnemy ? 0.55 : 1);
    this.radius = CONFIG.PROJECTILE.RADIUS;
    this.life = CONFIG.PROJECTILE.LIFE;
    this.isEnemy = isEnemy;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    ctx.save();
    const color = this.isEnemy ? CONFIG.COLORS.DANGER : CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class Asteroid {
  constructor(x, y, radius, vx, vy) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.vx = vx;
    this.vy = vy;
    this.angle = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 1.8;
    this.hp = Math.ceil(radius / 14);
    this.vertices = this.generateVertices();
  }

  generateVertices() {
    const count = 9 + Math.floor(Math.random() * 5);
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = this.radius * (0.75 + Math.random() * 0.35);
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return pts;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.rotSpeed * dt;

    if (this.x < -this.radius) this.x = width + this.radius;
    if (this.x > width + this.radius) this.x = -this.radius;
    if (this.y < -this.radius) this.y = height + this.radius;
    if (this.y > height + this.radius) this.y = -this.radius;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = '#94a3b8';
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    this.vertices.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner mineral facet detail
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.radius * 0.2, -this.radius * 0.15, this.radius * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class Enemy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = CONFIG.ENEMY.RADIUS;
    this.angle = 0;
    this.hp = 2;
    this.fireTimer = Math.random() * CONFIG.ENEMY.FIRE_COOLDOWN;
  }

  update(dt, player) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.angle = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);

    if (dist > 180) {
      this.vx = Math.cos(this.angle) * CONFIG.ENEMY.SPEED;
      this.vy = Math.sin(this.angle) * CONFIG.ENEMY.SPEED;
    } else {
      this.vx *= 0.95;
      this.vy *= 0.95;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.fireTimer -= dt;
  }

  canFire() {
    if (this.fireTimer <= 0) {
      this.fireTimer = CONFIG.ENEMY.FIRE_COOLDOWN;
      return true;
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.shadowBlur = 14;
    ctx.shadowColor = CONFIG.COLORS.DANGER;
    ctx.strokeStyle = CONFIG.COLORS.DANGER;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(-this.radius, -this.radius * 0.85);
    ctx.lineTo(-this.radius * 0.5, 0);
    ctx.lineTo(-this.radius, this.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner mineral facet detail
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.radius * 0.2, -this.radius * 0.15, this.radius * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class PowerUp {
  constructor(x, y, type = 'hull') {
    this.x = x;
    this.y = y;
    this.type = type; // 'hull' | 'rapid'
    this.radius = 12;
    this.life = 10;
    this.pulse = 0;
  }

  update(dt) {
    this.life -= dt;
    this.pulse += dt * 4;
  }

  draw(ctx) {
    const color = this.type === 'hull' ? CONFIG.COLORS.SUCCESS : CONFIG.COLORS.GOLD;
    const scale = 1 + Math.sin(this.pulse) * 0.12;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);
    ctx.shadowBlur = 14;
    ctx.shadowColor = color;
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 12px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.type === 'hull' ? '+' : '⚡', 0, 1);
    ctx.restore();
  }
}

export class Barrier {
  constructor(x, y, length = 130, angle = Math.random() * Math.PI * 2, options = {}) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.length = length;
    this.angle = angle;
    this.rotSpeed = options.rotSpeed ?? (Math.random() - 0.5) * 0.55;
    this.vx = options.vx ?? (Math.random() - 0.5) * 45;
    this.vy = options.vy ?? (Math.random() - 0.5) * 45;
    this.oscX = options.oscX ?? 0;
    this.oscY = options.oscY ?? 0;
    this.oscSpeed = options.oscSpeed ?? 1.2;
    this.oscPhase = options.oscPhase ?? 0;
    this.thickness = 7;
  }

  getEndpoints() {
    const dx = Math.cos(this.angle) * (this.length / 2);
    const dy = Math.sin(this.angle) * (this.length / 2);
    return {
      x1: this.x - dx,
      y1: this.y - dy,
      x2: this.x + dx,
      y2: this.y + dy,
    };
  }

  update(dt, width, height) {
    this.angle += this.rotSpeed * dt;

    if (this.oscX !== 0 || this.oscY !== 0) {
      this.oscPhase += this.oscSpeed * dt;
      this.x = this.baseX + Math.sin(this.oscPhase) * this.oscX;
      this.y = this.baseY + Math.sin(this.oscPhase) * this.oscY;
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const pad = this.length * 0.6;
    if (this.x < -pad) this.x = width + pad;
    if (this.x > width + pad) this.x = -pad;
    if (this.y < -pad) this.y = height + pad;
    if (this.y > height + pad) this.y = -pad;
  }

  draw(ctx) {
    const { x1, y1, x2, y2 } = this.getEndpoints();
    ctx.save();
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#f43f5e';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = this.thickness * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }
}

export class HazardZone {
  constructor(x, y, radius = 85) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.vx = (Math.random() - 0.5) * 22;
    this.vy = (Math.random() - 0.5) * 22;
    this.pulse = Math.random() * Math.PI * 2;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.pulse += dt * 3;

    if (this.x < -this.radius) this.x = width + this.radius;
    if (this.x > width + this.radius) this.x = -this.radius;
    if (this.y < -this.radius) this.y = height + this.radius;
    if (this.y > height + this.radius) this.y = -this.radius;
  }

  draw(ctx) {
    const alpha = 0.16 + Math.sin(this.pulse) * 0.06;
    ctx.save();
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
    grad.addColorStop(0, `rgba(244, 63, 94, ${alpha * 1.5})`);
    grad.addColorStop(0.7, `rgba(244, 63, 94, ${alpha})`);
    grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + Math.sin(this.pulse) * 0.15})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class Waypoint {
  constructor(x, y, index = 1) {
    this.x = x;
    this.y = y;
    this.index = index;
    this.radius = 30;
    this.pulse = index * 1.2;
  }

  update(dt) {
    this.pulse += dt * 3.5;
  }

  draw(ctx) {
    const scale = 1 + Math.sin(this.pulse) * 0.1;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);

    ctx.shadowBlur = 18;
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.strokeStyle = CONFIG.COLORS.CYAN;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = CONFIG.COLORS.GOLD;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.font = 'bold 13px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.index), 0, 1);
    ctx.restore();
  }
}

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.radius = CONFIG.PLAYER.RADIUS;
    this.hull = CONFIG.PLAYER.MAX_HULL;
    this.boost = CONFIG.PLAYER.MAX_BOOST;
    this.fireTimer = 0;
    this.rapidTimer = 0;
    this.invulnTimer = 0;
    this.thrusting = false;
    this.boosting = false;
    this.idleTime = 0;
    this.angularVel = 0;
    this.bank = 0;
    this.speedRatio = 0;
    this.hitFlashTimer = 0;
  }

  update(dt, input, width, height) {
    // Smooth angular velocity & banking animation
    const targetTurn = (input.turnRight ? 1 : 0) - (input.turnLeft ? 1 : 0);
    const targetAngVel = targetTurn * CONFIG.PLAYER.TURN_SPEED;
    this.angularVel += (targetAngVel - this.angularVel) * Math.min(1, dt * 12);
    this.angle += this.angularVel * dt;
    this.bank += (targetTurn - this.bank) * Math.min(1, dt * 10);

    this.boosting = input.boost && this.boost > 5 && input.thrust;
    this.thrusting = input.thrust;

    if (this.boosting) {
      this.boost = Math.max(0, this.boost - CONFIG.PLAYER.BOOST_DRAIN * dt);
    } else {
      this.boost = Math.min(CONFIG.PLAYER.MAX_BOOST, this.boost + CONFIG.PLAYER.BOOST_REGEN * dt);
    }

    if (input.thrust) {
      const accel = CONFIG.PLAYER.THRUST * (this.boosting ? CONFIG.PLAYER.BOOST_MULTIPLIER : 1);
      this.vx += Math.cos(this.angle) * accel * dt;
      this.vy += Math.sin(this.angle) * accel * dt;
    }

    if (input.brake) {
      this.vx *= 0.94;
      this.vy *= 0.94;
    }

    this.vx *= CONFIG.PLAYER.DRAG;
    this.vy *= CONFIG.PLAYER.DRAG;

    const speed = Math.hypot(this.vx, this.vy);
    const max = CONFIG.PLAYER.MAX_SPEED * (this.boosting ? 1.4 : 1);
    if (speed > max) {
      this.vx = (this.vx / speed) * max;
      this.vy = (this.vy / speed) * max;
    }
    this.speedRatio = Math.min(1, speed / CONFIG.PLAYER.MAX_SPEED);

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < 0) this.x = width;
    if (this.x > width) this.x = 0;
    if (this.y < 0) this.y = height;
    if (this.y > height) this.y = 0;

    if (this.fireTimer > 0) this.fireTimer -= dt;
    if (this.rapidTimer > 0) this.rapidTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
    this.idleTime += dt;
  }

  canFire() {
    if (this.fireTimer <= 0) {
      this.fireTimer = this.rapidTimer > 0 ? CONFIG.PLAYER.FIRE_COOLDOWN * 0.45 : CONFIG.PLAYER.FIRE_COOLDOWN;
      return true;
    }
    return false;
  }

  draw(ctx) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0) {
      return;
    }

    const idlePulse = 0.75 + 0.25 * Math.sin(this.idleTime * 5);
    const idleBob = this.thrusting ? 0 : Math.sin(this.idleTime * 2.6) * 1.8;

    ctx.save();
    ctx.translate(this.x, this.y + idleBob);
    ctx.rotate(this.angle);
    // Subtle banking/tilt effect when turning
    ctx.scale(1, 1 - Math.abs(this.bank) * 0.16);

    // Engine core glow & animated flames scaled by movement speed
    const intensity = Math.max(this.thrusting ? 0.65 : 0.2, this.speedRatio);
    const nacelleOffsets = [-7, 7];
    for (const ny of nacelleOffsets) {
      const coreRadius = (3.5 + idlePulse * 1.2) + intensity * (this.boosting ? 5.5 : 3.5);
      const coreColor = this.boosting ? CONFIG.COLORS.VIOLET : CONFIG.COLORS.CYAN;

      const glow = ctx.createRadialGradient(-this.radius * 0.75, ny, 0, -this.radius * 0.75, ny, coreRadius * 2.2);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.35, coreColor);
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-this.radius * 0.75, ny, coreRadius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (this.thrusting || this.speedRatio > 0.15) {
        const flameLen = (8 + intensity * 20) * (this.boosting ? 1.45 : 1) + Math.random() * 6;
        const flameGrad = ctx.createLinearGradient(-this.radius * 0.75, ny, -this.radius * 0.75 - flameLen, ny);
        flameGrad.addColorStop(0, '#ffffff');
        flameGrad.addColorStop(0.3, coreColor);
        flameGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-this.radius * 0.75, ny - 3.5);
        ctx.lineTo(-this.radius * 0.75 - flameLen, ny);
        ctx.lineTo(-this.radius * 0.75, ny + 3.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Outer contrast rim glow for clarity against nebula
    ctx.shadowBlur = 14;
    ctx.shadowColor = this.hitFlashTimer > 0 ? CONFIG.COLORS.DANGER : CONFIG.COLORS.CYAN;

    // Swept metallic wings
    const wingGrad = ctx.createLinearGradient(-this.radius, -this.radius, this.radius, this.radius);
    wingGrad.addColorStop(0, '#334155');
    wingGrad.addColorStop(0.5, '#64748b');
    wingGrad.addColorStop(1, '#1e293b');

    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.35, 0);
    ctx.lineTo(-this.radius * 0.6, -this.radius * 1.15);
    ctx.lineTo(-this.radius * 1.05, -this.radius * 0.95);
    ctx.lineTo(-this.radius * 0.75, 0);
    ctx.lineTo(-this.radius * 1.05, this.radius * 0.95);
    ctx.lineTo(-this.radius * 0.6, this.radius * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central metallic fuselage
    const hullGrad = ctx.createLinearGradient(-this.radius, 0, this.radius + 6, 0);
    hullGrad.addColorStop(0, '#1e293b');
    hullGrad.addColorStop(0.55, '#94a3b8');
    hullGrad.addColorStop(1, '#e2e8f0');

    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(this.radius + 7, 0);
    ctx.lineTo(0, -6.5);
    ctx.lineTo(-this.radius * 0.85, -4.5);
    ctx.lineTo(-this.radius * 0.7, 0);
    ctx.lineTo(-this.radius * 0.85, 4.5);
    ctx.lineTo(0, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glass cockpit canopy
    ctx.shadowBlur = 0;
    const canopyGrad = ctx.createLinearGradient(-2, -3.5, 9, 3.5);
    canopyGrad.addColorStop(0, '#0284c7');
    canopyGrad.addColorStop(0.5, '#38bdf8');
    canopyGrad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.ellipse(3.5, 0, 6.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wingtip navigation lights
    ctx.fillStyle = `rgba(125, 211, 252, ${0.5 + idlePulse * 0.5})`;
    ctx.beginPath();
    ctx.arc(-this.radius * 0.85, -this.radius * 0.95, 1.8, 0, Math.PI * 2);
    ctx.arc(-this.radius * 0.85, this.radius * 0.95, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
