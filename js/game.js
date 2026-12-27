import { CONFIG } from './config.js';
import { CosmicEnvironment } from './environment.js';
import { Player, Projectile, Asteroid, Enemy, Particle, PowerUp, Barrier, HazardZone, Waypoint } from './entities.js';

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
    this.waveTime = 0;
    this.waveCollisions = 0;

    this.starfield = new CosmicEnvironment(window.innerWidth, window.innerHeight);
    this.player = null;
    this.projectiles = [];
    this.asteroids = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.barriers = [];
    this.hazards = [];
    this.waypoints = [];
    this.shakeTimer = 0;
    this.shakeEnabled = true;
    this.bannerText = '';
    this.bannerTimer = 0;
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
    this.sound.startMusic();
    this.score = 0;
    this.wave = 1;
    this.waveTime = 0;
    this.waveCollisions = 0;
    this.player = new Player(this.width / 2, this.height / 2);
    this.projectiles = [];
    this.asteroids = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.barriers = [];
    this.hazards = [];
    this.waypoints = [];
    this.spawnWave();
    this.state = 'PLAYING';
    this.updateHUD();
  }

  returnToMenu() {
    this.sound.updateEngine(false, false);
    this.state = 'MENU';
    this.player = null;
    this.projectiles = [];
    this.asteroids = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.barriers = [];
    this.hazards = [];
    this.waypoints = [];
  }

  nextLevel() {
    if (this.state !== 'LEVEL_COMPLETED') return;
    this.wave += 1;
    this.asteroids = [];
    this.projectiles = [];
    this.spawnWave();
    this.state = 'PLAYING';
    this.lastTime = performance.now();
    this.updateHUD();
  }
  togglePause() {
    if (this.state === 'PLAYING') {
      this.sound.updateEngine(false, false);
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
    this.waypoints = [];
    this.waveTime = 0;
    this.waveCollisions = 0;

    if (this.wave === 1) {
      // Level 1: Beginner-friendly Nebula Training Area
      this.waypoints = [
        new Waypoint(this.width * 0.25, this.height * 0.3, 1),
        new Waypoint(this.width * 0.75, this.height * 0.32, 2),
        new Waypoint(this.width * 0.5, this.height * 0.75, 3),
      ];
      // Limited, slow asteroids
      for (let i = 0; i < 2; i++) {
        const pos = this.randomSafePosition(240);
        const angle = Math.random() * Math.PI * 2;
        this.asteroids.push(new Asteroid(pos.x, pos.y, 26, Math.cos(angle) * 45, Math.sin(angle) * 45));
      }
      this.barriers = [];
      this.hazards = [];
      this.bannerText = 'SECTOR 1: TRAINING NEBULA';
      this.bannerTimer = 3.0;
      return;
    }

    if (this.wave === 2) {
      // Level 2: Stronger currents, staggered barrier gauntlet, and increased asteroid hazards
      this.bannerText = 'SECTOR 2: DEEP NEBULA — Stronger Currents & Hazards';
      this.bannerTimer = 3.5;

      for (let i = 0; i < 8; i++) {
        const pos = this.randomSafePosition(200);
        const angle = Math.random() * Math.PI * 2;
        const speed = CONFIG.ASTEROID.BASE_SPEED + 45 + Math.random() * 55;
        const radius = CONFIG.ASTEROID.MIN_RADIUS + Math.random() * (CONFIG.ASTEROID.MAX_RADIUS - CONFIG.ASTEROID.MIN_RADIUS);
        this.asteroids.push(new Asteroid(pos.x, pos.y, radius, Math.cos(angle) * speed, Math.sin(angle) * speed));
      }

      for (let i = 0; i < 2; i++) {
        const pos = this.randomEdgePosition();
        this.enemies.push(new Enemy(pos.x, pos.y));
      }

      // Shifting stage geometry: oscillating gate barriers + rotating space structure
      this.barriers = [
        // Sliding gate pair that opens & closes the central passage
        new Barrier(this.width * 0.5, this.height * 0.28, 160, 0, {
          rotSpeed: 0,
          oscX: 110,
          oscSpeed: 1.1,
          oscPhase: 0,
        }),
        new Barrier(this.width * 0.5, this.height * 0.72, 160, 0, {
          rotSpeed: 0,
          oscX: -110,
          oscSpeed: 1.1,
          oscPhase: 0,
        }),
        // Rotating cross-beam space structures
        new Barrier(this.width * 0.26, this.height * 0.5, 145, 0, {
          rotSpeed: 0.65,
          vx: 0,
          vy: 0,
        }),
        new Barrier(this.width * 0.26, this.height * 0.5, 145, Math.PI / 2, {
          rotSpeed: 0.65,
          vx: 0,
          vy: 0,
        }),
        new Barrier(this.width * 0.74, this.height * 0.5, 145, 0, {
          rotSpeed: -0.65,
          vx: 0,
          vy: 0,
        }),
        new Barrier(this.width * 0.74, this.height * 0.5, 145, Math.PI / 2, {
          rotSpeed: -0.65,
          vx: 0,
          vy: 0,
        }),
      ];

      // Strategic hazard zones
      this.hazards = [
        new HazardZone(this.width * 0.28, this.height * 0.72, 95),
        new HazardZone(this.width * 0.72, this.height * 0.72, 95),
      ];
      return;
    }

    this.bannerText = `SECTOR ${this.wave}: HOSTILE VOID`;
    this.bannerTimer = 3.0;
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
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    this.waveTime += dt;

    this.player.update(dt, this.input, this.width, this.height);
    this.sound.updateEngine(this.player.thrusting, this.player.boosting);

    // Apply invisible nebula current drift forces (gentler in Wave 1, stronger in Wave 2+)
    const drift = this.starfield.getDriftForce(this.player.x, this.player.y);
    const driftScale = this.wave === 1 ? 0.55 : (this.wave === 2 ? 1.35 : 1.45);
    this.player.vx += drift.fx * driftScale * dt;
    this.player.vy += drift.fy * driftScale * dt;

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
    if (this.particles.length > 180) {
      this.particles.splice(0, this.particles.length - 180);
    }

    for (const pu of this.powerUps) pu.update(dt);
    this.powerUps = this.powerUps.filter((pu) => pu.life > 0);

    for (const b of this.barriers) b.update(dt, this.width, this.height);
    for (const h of this.hazards) h.update(dt, this.width, this.height);
    for (const w of this.waypoints) w.update(dt);

    // Waypoint collection in Wave 1 training
    for (let i = this.waypoints.length - 1; i >= 0; i--) {
      const w = this.waypoints[i];
      if (Math.hypot(this.player.x - w.x, this.player.y - w.y) < this.player.radius + w.radius) {
        this.sound.playPowerUp();
        this.score += 100;
        this.spawnExplosion(w.x, w.y, CONFIG.COLORS.CYAN, 16);
        this.waypoints.splice(i, 1);
      }
    }

    this.handleCollisions(dt);

    const waveCleared = this.wave === 1
      ? this.waypoints.length === 0
      : (this.asteroids.length === 0 && this.enemies.length === 0);

    if (waveCleared) {
      const speedBonus = Math.max(0, Math.round((60 - this.waveTime) * 15));
      const cleanBonus = this.waveCollisions === 0 ? 300 : 0;
      const totalBonus = speedBonus + cleanBonus;
      this.score += totalBonus;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem(CONFIG.STORAGE_KEY, String(this.highScore));
      }

      this.updateHUD();
      this.sound.updateEngine(false, false);
      this.sound.playLevelComplete();

      if (this.wave >= 2) {
        this.state = 'VICTORY';
        this.ui.onVictory(this.score, this.highScore);
      } else {
        this.state = 'LEVEL_COMPLETED';
        this.ui.onLevelComplete(this.wave, totalBonus, this.score);
      }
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
    this.waveCollisions += 1;
    this.player.hull = Math.max(0, this.player.hull - amount);
    this.player.invulnTimer = CONFIG.PLAYER.INVULN_TIME;
    this.player.hitFlashTimer = 0.25;
    if (this.shakeEnabled) this.shakeTimer = 0.25;
    this.sound.playExplosion(1.2);
    this.spawnExplosion(this.player.x, this.player.y, CONFIG.COLORS.DANGER, 18);

    if (this.player.hull <= 0) {
      this.endGame();
    }
  }

  endGame() {
    this.sound.updateEngine(false, false);
    this.state = 'GAMEOVER';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(CONFIG.STORAGE_KEY, String(this.highScore));
    }
    this.ui.onGameOver(this.score, this.wave, this.highScore);
  }

  updateHUD() {
    if (!this.player) return;
    const drift = this.starfield.getDriftForce(this.player.x, this.player.y);
    const driftMag = Math.hypot(drift.fx, drift.fy);
    const inHazard = this.hazards.some(
      (h) => Math.hypot(this.player.x - h.x, this.player.y - h.y) < h.radius + this.player.radius * 0.5
    );

    let navStatus = 'CLEAR';
    if (inHazard) navStatus = 'HAZARD';
    else if (this.player.boosting) navStatus = 'BOOST';
    else if (driftMag > 25) navStatus = 'DRIFTING';

    this.ui.updateHUD({
      score: this.score,
      wave: this.wave,
      timer: Math.max(0, Math.ceil(60 - this.waveTime)),
      highScore: Math.max(this.score, this.highScore),
      hull: Math.round(this.player.hull),
      boost: Math.round(this.player.boost),
      navStatus,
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
    for (const w of this.waypoints) w.draw(this.ctx);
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

    if (this.bannerTimer > 0 && this.state === 'PLAYING') {
      this.ctx.save();
      this.ctx.globalAlpha = Math.min(1, this.bannerTimer);
      this.ctx.fillStyle = '#7dd3fc';
      this.ctx.font = '700 20px Orbitron, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.shadowBlur = 14;
      this.ctx.shadowColor = '#38bdf8';
      this.ctx.fillText(this.bannerText, this.width / 2, 105);
      this.ctx.restore();
    }

    if (this.wave === 1 && this.state === 'PLAYING') {
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(10, 16, 32, 0.75)';
      this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      this.ctx.lineWidth = 1;
      const msg = 'TRAINING SECTOR: Fly through the numbered waypoints (1–3) • Feel the gentle nebula drift';
      this.ctx.font = '600 14px Rajdhani, sans-serif';
      const tw = this.ctx.measureText(msg).width + 36;
      const bx = (this.width - tw) / 2;
      const by = this.height - 54;
      this.ctx.beginPath();
      this.ctx.roundRect(bx, by, tw, 34, 8);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = '#e0f2fe';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(msg, this.width / 2, by + 17);
      this.ctx.restore();
    }
  }
}
