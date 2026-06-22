import { Ship } from '../entities/Ship.ts';
import { Asteroid } from '../entities/Asteroid.ts';
import { Bullet } from '../entities/Bullet.ts';
import { UFO } from '../entities/UFO.ts';
import { Particle } from '../entities/Particle.ts';
import { PowerUp } from '../entities/PowerUp.ts';
import { GameState } from './GameState.ts';
import { GameStatus, PowerUpType } from '../types/game.ts';
import { lerp } from '../utils/math.ts';

interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  twinkleSpeed: number;
  phase: number;
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private time: number = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly width: number,
    private readonly height: number,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D context');
    this.ctx = ctx;
    canvas.width = width;
    canvas.height = height;
    this.generateStars();
  }

  private generateStars(): void {
    for (let i = 0; i < 180; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: Math.random() < 0.85 ? Math.random() * 1.2 : Math.random() * 2.5 + 0.5,
        brightness: Math.random() * 0.6 + 0.3,
        twinkleSpeed: Math.random() * 2 + 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  render(state: GameState, dt: number): void {
    this.time += dt;
    this.clear();
    this.drawStars();

    if (state.status === GameStatus.MENU) {
      this.drawMenuAsteroids(state.asteroids);
      this.drawMenuScreen(state.hiScore);
      return;
    }

    if (state.status === GameStatus.GAME_OVER) {
      this.drawMenuAsteroids(state.asteroids);
      this.drawParticles(state.particles);
      this.drawGameOverScreen(state.score, state.hiScore);
      return;
    }

    this.drawParticles(state.particles);
    this.drawPowerUps(state.powerUps);
    this.drawAsteroids(state.asteroids);
    this.drawBullets(state.bullets);
    this.drawUFOs(state.ufos);

    if (state.status !== GameStatus.LEVEL_TRANSITION) {
      this.drawShip(state.ship);
    }

    this.drawHUD(state);

    if (state.status === GameStatus.PAUSED) {
      this.drawPausedOverlay();
    }

    if (state.status === GameStatus.LEVEL_TRANSITION) {
      this.drawLevelTransition(state.level + 1);
    }
  }

  private clear(): void {
    this.ctx.fillStyle = '#000011';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawStars(): void {
    for (const star of this.stars) {
      const twinkle = Math.sin(this.time * star.twinkleSpeed + star.phase) * 0.3 + 0.7;
      const alpha = star.brightness * twinkle;
      this.ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  private drawMenuAsteroids(asteroids: Asteroid[]): void {
    for (const a of asteroids) {
      this.drawAsteroid(a, 0.3);
    }
  }

  private drawShip(ship: Ship): void {
    if (ship.invincible && Math.floor(this.time * 12) % 2 === 0) return;

    const ctx = this.ctx;
    const { x, y } = ship.pos;
    const angle = ship.angle;
    const size = ship.radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    if (ship.shield) {
      const shieldPulse = Math.sin(this.time * 6) * 0.2 + 0.8;
      ctx.shadowBlur = 20 * shieldPulse;
      ctx.shadowColor = '#00aaff';
      ctx.strokeStyle = `rgba(0,170,255,${(shieldPulse * 0.8).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 18;
    ctx.shadowColor = '#00d4ff';
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.65, size * 0.85);
    ctx.lineTo(0, size * 0.45);
    ctx.lineTo(-size * 0.65, size * 0.85);
    ctx.closePath();
    ctx.stroke();

    ctx.shadowBlur = 6;
    ctx.strokeStyle = 'rgba(180,240,255,0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (ship.thrusting) {
      const flicker = 0.7 + Math.random() * 0.3;
      const thrustLen = (size * 1.2 + Math.random() * size * 0.6) * flicker;

      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ff6600';
      ctx.strokeStyle = '#ff8800';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, size * 0.5);
      ctx.lineTo(0, size * 0.5 + thrustLen);
      ctx.lineTo(size * 0.3, size * 0.5);
      ctx.stroke();

      ctx.shadowColor = '#ffdd00';
      ctx.strokeStyle = 'rgba(255,220,0,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-size * 0.15, size * 0.5);
      ctx.lineTo(0, size * 0.5 + thrustLen * 0.7);
      ctx.lineTo(size * 0.15, size * 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawAsteroid(asteroid: Asteroid, alphaOverride?: number): void {
    const ctx = this.ctx;
    const { x, y } = asteroid.pos;
    const alpha = alphaOverride ?? 1.0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(asteroid.angle);
    ctx.globalAlpha = alpha;

    const grd = ctx.createLinearGradient(
      -asteroid.radius, -asteroid.radius,
      asteroid.radius, asteroid.radius,
    );
    grd.addColorStop(0, 'rgba(160,150,140,0.3)');
    grd.addColorStop(1, 'rgba(80,75,70,0.1)');

    ctx.beginPath();
    const verts = asteroid.vertices;
    if (verts.length > 0) {
      ctx.moveTo(verts[0]?.x ?? 0, verts[0]?.y ?? 0);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i]?.x ?? 0, verts[i]?.y ?? 0);
      }
      ctx.closePath();
    }

    ctx.fillStyle = grd;
    ctx.fill();

    ctx.shadowBlur = 12;
    ctx.shadowColor = '#8899aa';
    ctx.strokeStyle = '#9aabb8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.shadowBlur = 4;
    ctx.strokeStyle = 'rgba(200,210,220,0.6)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  private drawAsteroids(asteroids: Asteroid[]): void {
    for (const a of asteroids) this.drawAsteroid(a);
  }

  private drawBullets(bullets: Bullet[]): void {
    const ctx = this.ctx;
    for (const bullet of bullets) {
      const color = bullet.fromPlayer ? '#00ffff' : '#ff4400';
      const glow = bullet.fromPlayer ? '#00aaff' : '#ff2200';

      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = glow;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bullet.pos.x, bullet.pos.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.pos.x, bullet.pos.y, bullet.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawUFOs(ufos: UFO[]): void {
    const ctx = this.ctx;
    for (const ufo of ufos) {
      const { x, y } = ufo.pos;
      const r = ufo.radius;
      const pulse = Math.sin(this.time * 4) * 0.15 + 0.85;

      ctx.save();
      ctx.translate(x, y);

      ctx.shadowBlur = 20 * pulse;
      ctx.shadowColor = '#ff3300';

      ctx.strokeStyle = '#ff4400';
      ctx.fillStyle = 'rgba(60,0,0,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(40,0,0,0.7)';
      ctx.strokeStyle = '#ff6600';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.3, r * 0.55, r * 0.38, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      const dotCount = 5;
      for (let i = 0; i < dotCount; i++) {
        const dx = ((i - Math.floor(dotCount / 2)) * r * 0.38);
        const dotPulse = Math.sin(this.time * 6 + i * 1.2) * 0.4 + 0.6;
        ctx.fillStyle = `rgba(255,100,0,${dotPulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(dx, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawParticles(particles: Particle[]): void {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPowerUps(powerUps: PowerUp[]): void {
    const ctx = this.ctx;
    for (const pu of powerUps) {
      const { x, y } = pu.pos;
      const r = pu.radius;
      const pulse = Math.sin(this.time * 4) * 0.2 + 0.8;
      const fade = pu.lifeRatio < 0.3 ? pu.lifeRatio / 0.3 : 1;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(pu.rotation);
      ctx.globalAlpha = fade;

      ctx.shadowBlur = 18 * pulse;
      ctx.shadowColor = pu.color;
      ctx.strokeStyle = pu.color;
      ctx.lineWidth = 2;

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `${pu.color}22`;
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${r * 0.75}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pu.label, 0, 0);

      ctx.restore();
    }
  }

  private drawHUD(state: GameState): void {
    const ctx = this.ctx;
    const pad = 16;

    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00d4ff';
    ctx.fillStyle = '#00d4ff';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(state.score).padStart(6, '0'), pad, pad);

    ctx.shadowColor = '#888888';
    ctx.fillStyle = '#888888';
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText(`HI: ${String(state.hiScore).padStart(6, '0')}`, pad, pad + 28);

    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#aaaaaa';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(`LEVEL ${state.level}`, this.width / 2, pad);

    const lifeIconSize = 12;
    const lifeSpacing = 26;
    const lifeStartX = this.width - pad - lifeIconSize;
    for (let i = 0; i < state.lives; i++) {
      const lx = lifeStartX - i * lifeSpacing;
      const ly = pad + 10;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-Math.PI / 2);
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00d4ff';
      ctx.strokeStyle = '#00d4ff';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -lifeIconSize);
      ctx.lineTo(lifeIconSize * 0.65, lifeIconSize * 0.85);
      ctx.lineTo(0, lifeIconSize * 0.45);
      ctx.lineTo(-lifeIconSize * 0.65, lifeIconSize * 0.85);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    const activePowerUps = state.ship.getActivePowerUps();
    if (activePowerUps.length > 0) {
      const barW = 80;
      const barH = 6;
      const barPad = 4;
      const startY = this.height - pad - activePowerUps.length * (barH + barPad + 16);

      activePowerUps.forEach(({ type, timerMs, maxMs }, i) => {
        const y = startY + i * (barH + barPad + 16);
        const ratio = timerMs / maxMs;
        const colors: Record<PowerUpType, string> = {
          [PowerUpType.RAPID_FIRE]: '#ff6600',
          [PowerUpType.SPREAD_SHOT]: '#ffdd00',
          [PowerUpType.SHIELD]: '#00aaff',
          [PowerUpType.TIME_WARP]: '#cc00ff',
          [PowerUpType.EXTRA_LIFE]: '#00ff88',
        };
        const color = colors[type] ?? '#ffffff';
        const labels: Record<PowerUpType, string> = {
          [PowerUpType.RAPID_FIRE]: 'RAPID FIRE',
          [PowerUpType.SPREAD_SHOT]: 'SPREAD SHOT',
          [PowerUpType.SHIELD]: 'SHIELD',
          [PowerUpType.TIME_WARP]: 'TIME WARP',
          [PowerUpType.EXTRA_LIFE]: 'EXTRA LIFE',
        };
        const label = labels[type] ?? type;

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(pad, y, barW, barH);
        ctx.shadowBlur = 8;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        ctx.fillRect(pad, y, barW * ratio, barH);

        ctx.shadowBlur = 6;
        ctx.fillStyle = color;
        ctx.font = '11px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, pad, y);
      });
    }

    if (state.isMuted) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '12px "Courier New", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('[M] MUTED', this.width - pad, pad + 28);
    }
  }

  private drawMenuScreen(hiScore: number): void {
    const ctx = this.ctx;
    const cx = this.width / 2;
    const cy = this.height / 2;

    const vignette = ctx.createRadialGradient(cx, cy, this.height * 0.2, cx, cy, this.height * 0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,17,0.7)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    const titlePulse = Math.sin(this.time * 1.5) * 0.1 + 0.9;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowBlur = 40 * titlePulse;
    ctx.shadowColor = '#00d4ff';
    ctx.fillStyle = '#00d4ff';
    ctx.font = `bold 64px "Courier New", monospace`;
    ctx.fillText('ASTEROID', cx, cy - 80);

    ctx.shadowColor = '#ff4400';
    ctx.fillStyle = '#ff9900';
    ctx.font = `bold 64px "Courier New", monospace`;
    ctx.fillText('ARENA', cx, cy - 10);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(200,220,255,0.6)';
    ctx.font = '15px "Courier New", monospace';
    ctx.fillText('ROTATE: ← → / A D       THRUST: ↑ / W', cx, cy + 65);
    ctx.fillText('SHOOT:  SPACE / ↓ / S    PAUSE:  P / ESC', cx, cy + 90);

    const blink = Math.floor(this.time * 2) % 2 === 0;
    if (blink) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillText('— PRESS ENTER OR SPACE TO START —', cx, cy + 135);
    }

    if (hiScore > 0) {
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#ffaa00';
      ctx.fillStyle = '#ffaa00';
      ctx.font = '14px "Courier New", monospace';
      ctx.fillText(`HIGH SCORE: ${String(hiScore).padStart(6, '0')}`, cx, cy + 168);
    }

    ctx.restore();
  }

  private drawGameOverScreen(score: number, hiScore: number): void {
    const ctx = this.ctx;
    const cx = this.width / 2;
    const cy = this.height / 2;

    ctx.fillStyle = 'rgba(0,0,10,0.75)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowBlur = 30;
    ctx.shadowColor = '#ff0000';
    ctx.fillStyle = '#ff3300';
    ctx.font = 'bold 60px "Courier New", monospace';
    ctx.fillText('GAME OVER', cx, cy - 60);

    ctx.shadowBlur = 12;
    ctx.shadowColor = '#00d4ff';
    ctx.fillStyle = '#00d4ff';
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText(`SCORE: ${String(score).padStart(6, '0')}`, cx, cy + 10);

    if (score >= hiScore && score > 0) {
      const pulse = Math.sin(this.time * 4) * 0.3 + 0.7;
      ctx.shadowColor = '#ffdd00';
      ctx.fillStyle = `rgba(255,200,0,${pulse.toFixed(2)})`;
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText('★ NEW HIGH SCORE! ★', cx, cy + 50);
    } else {
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#888888';
      ctx.font = '16px "Courier New", monospace';
      ctx.fillText(`HIGH SCORE: ${String(hiScore).padStart(6, '0')}`, cx, cy + 50);
    }

    const blink = Math.floor(this.time * 2) % 2 === 0;
    if (blink) {
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px "Courier New", monospace';
      ctx.fillText('— PRESS ENTER OR SPACE TO PLAY AGAIN —', cx, cy + 100);
    }

    ctx.restore();
  }

  private drawLevelTransition(nextLevel: number): void {
    const ctx = this.ctx;
    const cx = this.width / 2;
    const cy = this.height / 2;

    ctx.fillStyle = 'rgba(0,0,10,0.6)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const scale = lerp(1.4, 1.0, Math.min(1, this.time * 2));
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.shadowBlur = 30;
    ctx.shadowColor = '#00ff88';
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillText(`LEVEL ${nextLevel}`, 0, -15);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(200,220,255,0.7)';
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText('INCOMING...', 0, 30);

    ctx.restore();
  }

  private drawPausedOverlay(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,10,0.6)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 24;
    ctx.shadowColor = '#ffdd00';
    ctx.fillStyle = '#ffdd00';
    ctx.font = 'bold 52px "Courier New", monospace';
    ctx.fillText('PAUSED', this.width / 2, this.height / 2 - 20);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(200,220,255,0.7)';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('PRESS P OR ESC TO RESUME', this.width / 2, this.height / 2 + 35);
    ctx.fillText('[M] TOGGLE MUTE', this.width / 2, this.height / 2 + 58);
    ctx.restore();
  }
}
