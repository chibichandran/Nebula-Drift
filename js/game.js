import { CONFIG } from './config.js';
import { CosmicEnvironment } from './environment.js';
import { Player, Projectile, Asteroid, Enemy, Particle, PowerUp, Barrier, HazardZone } from './entities.js';

export class Game {
  constructor(canvas, input, sound, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.ui = ui;

    this.state = 'MENU'; // MENU | PLAYING | PAUSED | GAMEOVER
    this.score = 0;
    this.wave = 1;
    this.highScore = Number(localStorage.getItem(CONFIG.STORAGE_KEY)) || 0;

    this.starfield = new CosmicEnvironment(window.innerWidth, window.innerHeight);
    this.player = null;
    this.projectiles = [];
    this.asteroids = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.barriers = [];
    this.hazards = [];
    this.shakeTimer = 0;
    this.lastTime = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.starfield.resize(this.width, this.height);
  }

  start() {
    this.sound.init();
    this.score = 0;
    this.wave = 1;
    this.player = new Player(this.width / 2, this.height / 2);
    this.projectiles = [];
    this.asteroids = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.barriers = [];
    this.hazards = [];
    this.spawnWave();
    this.state = 'PLAYING';
    this.updateHUD();
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      return true;
    }
    if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      return false;
    }
    return null;
  }

  spawnWave() {
    const asteroidCount = 4 + this.wave * 2;
    for (let i = 0; i < asteroidCount; i++) {
      const pos = this.randomEdgePosition();
      const angle = Math.random() * Math.PI * 2;
      const speed = CONFIG.ASTEROID.BASE_SPEED + Math.random() * 50 + this.wave * 8;
      const radius = CONFIG.ASTEROID.MIN_RADIUS + Math.random() * (CONFIG.ASTEROID.MAX_RADIUS - CONFIG.ASTEROID.MIN_RADIUS);
      this.asteroids.push(new Asteroid(pos.x, pos.y, radius, Math.cos(angle) * speed, Math.sin(angle) * speed));
    }

    const enemyCount = Math.floor(this.wave / 2) + (this.wave > 1 ? 1 : 0);
    for (let i = 0; i < enemyCount; i++) {
      const pos = this.randomEdgePosition();
      this.enemies.push(new Enemy(pos.x, pos.y));
    }

    // Spawn energy barriers & dangerous hazard regions at a fair distance from player
    this.barriers = Array.from({ length: Math.min(4, 1 + Math.floor(this.wave / 2)) }, () => {
      const pos = this.randomSafePosition(180);
      return new Barrier(pos.x, pos.y, 110 + Math.random() * 60);
    });

    this.hazards = Array.from({ length: Math.min(3, Math.ceil(this.wave / 2)) }, () => {
      const pos = this.randomSafePosition(200);
      return new HazardZone(pos.x, pos.y, 75 + Math.random() * 35);
    });
  }

  randomSafePosition(minDist = 180) {
    for (let i = 0; i < 12; i++) {
      const x = this.width * 0.15 + Math.random() * this.width * 0.7;
      const y = this.height * 0.15 + Math.random() * this.height * 0.7;
      if (!this.player || Math.hypot(x - this.player.x, y - this.player.y) >= minDist) {
        return { x, y };
      }
    }
    return this.randomEdgePosition();
  }

  randomEdgePosition() {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return { x: Math.random() * this.width, y: -30 };
    if (side === 1) return { x: this.width + 30, y: Math.random() * this.height };
    if (side === 2) return { x: Math.random() * this.width, y: this.height + 30 };
    return { x: -30, y: Math.random() * this.height };
  }

  spawnExplosion(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 200;
      this.particles.push(new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, 0.45 + Math.random() * 0.3, 2.5));
    }
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000 || 0.016);
    this.lastTime = timestamp;

    if (this.state === 'PLAYING') {
      this.update(dt);
    } else {
      this.starfield.update(dt, 20, 10);
    }

    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    if (this.shakeTimer > 0) this.shakeTimer -= dt;

    this.player.update(dt, this.input, this.width, this.height);

    // Apply invisible nebula current drift forces
    const drift = this.starfield.getDriftForce(this.player.x, this.player.y);
    this.player.vx += drift.fx * dt;
    this.player.vy += drift.fy * dt;

    this.starfield.update(dt, this.player.vx, this.player.vy);

    // Emit glowing exhaust trail & floating particles based on speed
    if (this.player.thrusting || this.player.speedRatio > 0.2) {
      const exhaustColor = this.player.boosting ? CONFIG.COLORS.VIOLET : CONFIG.COLORS.CYAN;
      const backAngle = this.player.angle + Math.PI;
      const exX = this.player.x + Math.cos(backAngle) * (this.player.radius * 0.85);
      const exY = this.player.y + Math.sin(backAngle) * (this.player.radius * 0.85);
      const spread = (Math.random() - 0.5) * 0.45;
      const exSpeed = 60 + this.player.speedRatio * 120;
      this.particles.push(
        new Particle(
          exX + (Math.random() - 0.5) * 8,
          exY + (Math.random() - 0.5) * 8,
          Math.cos(backAngle + spread) * exSpeed,
          Math.sin(backAngle + spread) * exSpeed,
          exhaustColor,
          0.28 + Math.random() * 0.2,
          this.player.boosting ? 3.2 : 2.2
        )
      );
    }

    if (this.input.fire && this.player.canFire()) {
      const noseX = this.player.x + Math.cos(this.player.angle) * (this.player.radius + 6);
      const noseY = this.player.y + Math.sin(this.player.angle) * (this.player.radius + 6);
      this.projectiles.push(new Projectile(noseX, noseY, this.player.angle, false));
      this.sound.playLaser(false);
    }

    for (const p of this.projectiles) p.update(dt);
    this.projectiles = this.projectiles.filter((p) => p.life > 0);

    for (const a of this.asteroids) a.update(dt, this.width, this.height);

    for (const e of this.enemies) {
      e.update(dt, this.player);
      if (e.canFire()) {
        this.projectiles.push(new Projectile(e.x, e.y, e.angle, true));
        this.sound.playLaser(true);
      }
    }

    for (const pt of this.particles) pt.update(dt);
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const pu of this.powerUps) pu.update(dt);
    this.powerUps = this.powerUps.filter((pu) => pu.life > 0);

    for (const b of this.barriers) b.update(dt, this.width, this.height);
    for (const h of this.hazards) h.update(dt, this.width, this.height);

    this.handleCollisions(dt);

    if (this.asteroids.length === 0 && this.enemies.length === 0) {
      this.wave += 1;
      this.spawnWave();
    }

    this.updateHUD();
  }

  handleCollisions(dt) {
    // Player projectiles vs Asteroids & Enemies
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.isEnemy) {
        if (this.player.invulnTimer <= 0 && Math.hypot(p.x - this.player.x, p.y - this.player.y) < p.radius + this.player.radius) {
          this.projectiles.splice(i, 1);
          this.damagePlayer(18);
        }
        continue;
      }

      let hit = false;
      for (let j = this.asteroids.length - 1; j >= 0; j--) {
        const a = this.asteroids[j];
        if (Math.hypot(p.x - a.x, p.y - a.y) < p.radius + a.radius) {
          a.hp -= 1;
          hit = true;
          this.spawnExplosion(p.x, p.y, CONFIG.COLORS.CYAN, 5);
          if (a.hp <= 0) {
            this.score += Math.round(a.radius * 2);
            this.sound.playExplosion(a.radius / 30);
            this.spawnExplosion(a.x, a.y, '#94a3b8', 16);
            if (Math.random() < 0.14) {
              this.powerUps.push(new PowerUp(a.x, a.y, Math.random() < 0.6 ? 'hull' : 'rapid'));
            }
            this.asteroids.splice(j, 1);
          }
          break;
        }
      }

      if (!hit) {
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          const e = this.enemies[k];
          if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius) {
            e.hp -= 1;
            hit = true;
            this.spawnExplosion(p.x, p.y, CONFIG.COLORS.DANGER, 6);
            if (e.hp <= 0) {
              this.score += 150;
              this.sound.playExplosion(1);
              this.spawnExplosion(e.x, e.y, CONFIG.COLORS.DANGER, 20);
              this.enemies.splice(k, 1);
            }
            break;
          }
        }
      }

      if (hit) this.projectiles.splice(i, 1);
    }

    // Player vs Asteroids, Enemies & Barriers (with knockback response)
    if (this.player.invulnTimer <= 0) {
      for (const a of this.asteroids) {
        const dx = this.player.x - a.x;
        const dy = this.player.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.player.radius + a.radius * 0.85;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          this.player.x = a.x + nx * minDist;
          this.player.y = a.y + ny * minDist;
          this.player.vx = nx * 240;
          this.player.vy = ny * 240;
          this.damagePlayer(25);
          break;
        }
      }
      for (const e of this.enemies) {
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.player.radius + e.radius;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          this.player.vx = nx * 220;
          this.player.vy = ny * 220;
          this.damagePlayer(30);
          break;
        }
      }
      for (const b of this.barriers) {
        const { x1, y1, x2, y2 } = b.getEndpoints();
        const segX = x2 - x1;
        const segY = y2 - y1;
        const segLenSq = segX * segX + segY * segY;
        const t = Math.max(0, Math.min(1, ((this.player.x - x1) * segX + (this.player.y - y1) * segY) / segLenSq));
        const closestX = x1 + t * segX;
        const closestY = y1 + t * segY;
        const dx = this.player.x - closestX;
        const dy = this.player.y - closestY;
        const dist = Math.hypot(dx, dy);
        const minDist = this.player.radius + b.thickness;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          this.player.x = closestX + nx * minDist;
          this.player.y = closestY + ny * minDist;
          this.player.vx = nx * 260;
          this.player.vy = ny * 260;
          this.damagePlayer(22);
          break;
        }
      }
    }

    // Player vs Dangerous Hazard Regions (continuous damage)
    for (const h of this.hazards) {
      if (Math.hypot(this.player.x - h.x, this.player.y - h.y) < h.radius + this.player.radius * 0.5) {
        this.player.hull = Math.max(0, this.player.hull - 18 * dt);
        this.player.hitFlashTimer = 0.1;
        if (Math.random() < 0.25) {
          this.spawnExplosion(this.player.x, this.player.y, CONFIG.COLORS.DANGER, 2);
        }
        if (this.player.hull <= 0) {
          this.endGame();
          break;
        }
      }
    }

    // Player vs PowerUps
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      if (Math.hypot(this.player.x - pu.x, this.player.y - pu.y) < this.player.radius + pu.radius) {
        this.sound.playPowerUp();
        if (pu.type === 'hull') {
          this.player.hull = Math.min(CONFIG.PLAYER.MAX_HULL, this.player.hull + 25);
        } else {
          this.player.rapidTimer = 6;
        }
        this.powerUps.splice(i, 1);
      }
    }
  }

  damagePlayer(amount) {
    this.player.hull = Math.max(0, this.player.hull - amount);
    this.player.invulnTimer = CONFIG.PLAYER.INVULN_TIME;
    this.player.hitFlashTimer = 0.25;
    this.shakeTimer = 0.25;
    this.sound.playExplosion(1.2);
    this.spawnExplosion(this.player.x, this.player.y, CONFIG.COLORS.DANGER, 18);

    if (this.player.hull <= 0) {
      this.endGame();
    }
  }

  endGame() {
    this.state = 'GAMEOVER';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(CONFIG.STORAGE_KEY, String(this.highScore));
    }
    this.ui.onGameOver(this.score, this.wave, this.highScore);
  }

  updateHUD() {
    if (!this.player) return;
    this.ui.updateHUD({
      score: this.score,
      wave: this.wave,
      highScore: Math.max(this.score, this.highScore),
      hull: Math.round(this.player.hull),
      boost: Math.round(this.player.boost),
    });
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.starfield.draw(this.ctx);

    if (this.state === 'MENU') return;

    this.ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 24;
      this.ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    for (const h of this.hazards) h.draw(this.ctx);
    for (const b of this.barriers) b.draw(this.ctx);
    for (const pu of this.powerUps) pu.draw(this.ctx);
    for (const p of this.projectiles) p.draw(this.ctx);
    for (const a of this.asteroids) a.draw(this.ctx);
    for (const e of this.enemies) e.draw(this.ctx);
    for (const pt of this.particles) pt.draw(this.ctx);

    if (this.player && this.state !== 'GAMEOVER') {
      // Subtle space distortion / hull reaction when drifting in a current
      const drift = this.starfield.getDriftForce(this.player.x, this.player.y);
      const driftMag = Math.hypot(drift.fx, drift.fy);
      if (driftMag > 25) {
        const intensity = Math.min(1, driftMag / 240);
        this.ctx.save();
        this.ctx.globalAlpha = intensity * 0.28;
        this.ctx.strokeStyle = '#a855f7';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(
          this.player.x - (drift.fx / driftMag) * 6,
          this.player.y - (drift.fy / driftMag) * 6,
          this.player.radius + 10 + intensity * 6,
          0,
          Math.PI * 2
        );
        this.ctx.stroke();
        this.ctx.restore();
      }

      this.player.draw(this.ctx);
    }

    this.ctx.restore();
  }
}
