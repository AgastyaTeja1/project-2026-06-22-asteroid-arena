import { Ship } from '../entities/Ship.ts';
import { Asteroid } from '../entities/Asteroid.ts';
import { Bullet } from '../entities/Bullet.ts';
import { UFO } from '../entities/UFO.ts';
import { Particle } from '../entities/Particle.ts';
import { PowerUp } from '../entities/PowerUp.ts';
import { CollisionEngine } from './CollisionEngine.ts';
import { AudioEngine } from './AudioEngine.ts';
import { InputState } from './InputHandler.ts';
import {
  GameStatus,
  AsteroidSize,
  UFOSize,
  PowerUpType,
  ASTEROID_SCORE,
  UFO_SCORE,
  DEFAULT_CONFIG,
} from '../types/game.ts';
import { randomBetween } from '../utils/math.ts';

const LEVEL_TRANSITION_MS = 2500;
const UFO_SPAWN_INTERVAL_BASE_MS = 18000;
const POWER_UP_DROP_CHANCE = 0.3;
const EXTRA_LIFE_THRESHOLD = 10000;

export class GameState {
  ship: Ship;
  asteroids: Asteroid[] = [];
  bullets: Bullet[] = [];
  ufos: UFO[] = [];
  particles: Particle[] = [];
  powerUps: PowerUp[] = [];

  score: number = 0;
  hiScore: number = 0;
  lives: number;
  level: number = 1;
  status: GameStatus = GameStatus.MENU;

  private collisions: CollisionEngine;
  private ufoSpawnTimer: number = 0;
  private levelTransitionTimer: number = 0;
  private nextExtraLifeAt: number = EXTRA_LIFE_THRESHOLD;
  private ufoActive: boolean = false;

  readonly width: number;
  readonly height: number;

  constructor(
    width: number = DEFAULT_CONFIG.width,
    height: number = DEFAULT_CONFIG.height,
    private readonly audio: AudioEngine,
  ) {
    this.width = width;
    this.height = height;
    this.lives = DEFAULT_CONFIG.initialLives;
    this.ship = new Ship(width / 2, height / 2);
    this.collisions = new CollisionEngine(width, height);
    this.hiScore = this.loadHiScore();
  }

  startGame(): void {
    this.score = 0;
    this.level = 1;
    this.lives = DEFAULT_CONFIG.initialLives;
    this.asteroids = [];
    this.bullets = [];
    this.ufos = [];
    this.particles = [];
    this.powerUps = [];
    this.nextExtraLifeAt = EXTRA_LIFE_THRESHOLD;
    this.ufoSpawnTimer = UFO_SPAWN_INTERVAL_BASE_MS;
    this.ufoActive = false;
    this.ship.respawn(this.width / 2, this.height / 2);
    this.spawnLevelAsteroids();
    this.status = GameStatus.PLAYING;
  }

  private spawnLevelAsteroids(): void {
    const count = DEFAULT_CONFIG.initialAsteroidCount + (this.level - 1);
    for (let i = 0; i < count; i++) {
      this.spawnAsteroid();
    }
  }

  private spawnAsteroid(): void {
    const margin = 100;
    let x: number, y: number;
    do {
      x = Math.random() < 0.5 ? randomBetween(0, margin) : randomBetween(this.width - margin, this.width);
      y = randomBetween(0, this.height);
    } while (
      Math.abs(x - this.ship.pos.x) < 80 &&
      Math.abs(y - this.ship.pos.y) < 80
    );
    this.asteroids.push(new Asteroid(x, y, AsteroidSize.LARGE));
  }

  update(dt: number, input: InputState): void {
    if (this.status === GameStatus.MENU) {
      if (input.start) {
        this.audio.init();
        this.startGame();
      }
      return;
    }

    if (this.status === GameStatus.GAME_OVER) {
      if (input.start) {
        this.audio.init();
        this.startGame();
      }
      return;
    }

    if (input.pause && this.status === GameStatus.PLAYING) {
      this.status = GameStatus.PAUSED;
      this.audio.stopThrust();
      this.audio.stopUFO();
      return;
    }

    if (input.pause && this.status === GameStatus.PAUSED) {
      this.status = GameStatus.PLAYING;
      return;
    }

    if (input.mute) {
      this.audio.toggleMute();
      if (!this.audio.isMuted && this.ufoActive && this.ufos.length > 0) {
        const ufo = this.ufos[0];
        if (ufo) this.audio.startUFO(ufo.size);
      }
    }

    if (this.status === GameStatus.PAUSED) return;

    if (this.status === GameStatus.LEVEL_TRANSITION) {
      this.levelTransitionTimer -= dt * 1000;
      this.updateParticles(dt);
      if (this.levelTransitionTimer <= 0) {
        this.level++;
        this.spawnLevelAsteroids();
        this.ufoSpawnTimer = this.getUFOSpawnInterval();
        this.ufoActive = false;
        this.status = GameStatus.PLAYING;
      }
      return;
    }

    this.handleShipInput(dt, input);
    this.ship.update(dt, this.width, this.height);

    this.updateBullets(dt);
    this.updateAsteroids(dt);
    this.updateUFOs(dt);
    this.updateParticles(dt);
    this.updatePowerUps(dt);
    this.handleUFOSpawning(dt);
    this.processCollisions();
    this.checkLevelComplete();
  }

  private handleShipInput(dt: number, input: InputState): void {
    if (input.rotateLeft) this.ship.rotateLeft(dt);
    if (input.rotateRight) this.ship.rotateRight(dt);

    if (input.thrust) {
      this.ship.applyThrust(dt);
      this.audio.startThrust();
    } else {
      this.audio.stopThrust();
    }

    if (input.shoot && this.ship.canShoot()) {
      this.ship.recordShot();
      const newBullets = Bullet.createFromShip(
        this.ship.pos.x,
        this.ship.pos.y,
        this.ship.angle,
        this.ship.spreadShot,
      );
      this.bullets.push(...newBullets);
      this.audio.playShoot();
    }
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) b.update(dt, this.width, this.height);
    this.bullets = this.bullets.filter((b) => !b.isDead);
  }

  private updateAsteroids(dt: number): void {
    for (const a of this.asteroids) a.update(dt, this.width, this.height);
  }

  private updateUFOs(dt: number): void {
    for (const ufo of this.ufos) {
      ufo.update(dt, this.width, this.height);
      if (ufo.readyToFire(dt)) {
        const bullet = Bullet.createFromUFO(
          ufo.pos.x,
          ufo.pos.y,
          this.ship.pos.x,
          this.ship.pos.y,
          ufo.isAccurate,
        );
        this.bullets.push(bullet);
        this.audio.playUFOShoot();
      }
    }
    const prevCount = this.ufos.length;
    this.ufos = this.ufos.filter((u) => u.active);
    if (prevCount > 0 && this.ufos.length === 0) {
      this.audio.stopUFO();
      this.ufoActive = false;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.isDead);
  }

  private updatePowerUps(dt: number): void {
    for (const p of this.powerUps) p.update(dt, this.width, this.height);
    this.powerUps = this.powerUps.filter((p) => !p.isDead);
  }

  private handleUFOSpawning(dt: number): void {
    if (this.ufoActive) return;
    this.ufoSpawnTimer -= dt * 1000;
    if (this.ufoSpawnTimer <= 0) {
      const size = this.level >= 4 && Math.random() < 0.5 ? UFOSize.SMALL : UFOSize.LARGE;
      const ufo = UFO.spawnOnEdge(size, this.width, this.height);
      this.ufos.push(ufo);
      this.ufoActive = true;
      this.audio.startUFO(size);
      this.ufoSpawnTimer = this.getUFOSpawnInterval();
    }
  }

  private getUFOSpawnInterval(): number {
    return Math.max(8000, UFO_SPAWN_INTERVAL_BASE_MS - this.level * 1200);
  }

  private processCollisions(): void {
    const result = this.collisions.detect(
      this.ship,
      this.asteroids,
      this.bullets,
      this.ufos,
      this.powerUps,
    );

    const toRemoveBullets = new Set<Bullet>();
    const toRemoveAsteroids = new Set<Asteroid>();
    const toRemoveUFOs = new Set<UFO>();
    const toRemovePowerUps = new Set<PowerUp>();

    for (const { bullet, asteroid } of result.bulletHitAsteroids) {
      toRemoveBullets.add(bullet);
      toRemoveAsteroids.add(asteroid);
      this.addScore(ASTEROID_SCORE[asteroid.size] ?? 0);
      const newAsteroids = asteroid.split(this.level * 4);
      this.asteroids.push(...newAsteroids);
      this.spawnExplosionParticles(asteroid.pos.x, asteroid.pos.y, asteroid.size);
      this.tryDropPowerUp(asteroid.pos.x, asteroid.pos.y);
    }

    for (const { bullet, ufo } of result.bulletHitUFOs) {
      toRemoveBullets.add(bullet);
      toRemoveUFOs.add(ufo);
      ufo.active = false;
      this.addScore(UFO_SCORE[ufo.size] ?? 0);
      this.spawnUFOExplosionParticles(ufo.pos.x, ufo.pos.y);
      this.audio.playUFOExplosion();
    }

    if (result.shipHitAsteroids.length > 0 || result.shipHitUFOs.length > 0 || result.ufoBulletsHitShip.length > 0) {
      if (!this.ship.invincible) {
        if (this.ship.shield) {
          for (const asteroid of result.shipHitAsteroids) {
            toRemoveAsteroids.add(asteroid);
            this.addScore(ASTEROID_SCORE[asteroid.size] ?? 0);
            const newAsteroids = asteroid.split(this.level * 4);
            this.asteroids.push(...newAsteroids);
            this.spawnExplosionParticles(asteroid.pos.x, asteroid.pos.y, asteroid.size);
          }
          this.ship.shield = false;
          this.ship.shieldTimer = 0;
        } else {
          this.killShip();
        }
      }
    }

    for (const bullet of result.ufoBulletsHitShip) {
      toRemoveBullets.add(bullet);
    }

    for (const powerUp of result.shipPickedUpPowerUps) {
      toRemovePowerUps.add(powerUp);
      if (powerUp.type === PowerUpType.EXTRA_LIFE) {
        this.lives = Math.min(this.lives + 1, 6);
        this.audio.playExtraLife();
      } else {
        this.ship.applyPowerUp(powerUp.type);
        this.audio.playPowerUp();
      }
    }

    this.bullets = this.bullets.filter((b) => !toRemoveBullets.has(b));
    this.asteroids = this.asteroids.filter((a) => !toRemoveAsteroids.has(a));
    this.ufos = this.ufos.filter((u) => !toRemoveUFOs.has(u));
    this.powerUps = this.powerUps.filter((p) => !toRemovePowerUps.has(p));
  }

  private killShip(): void {
    this.lives--;
    this.audio.stopThrust();
    this.spawnShipExplosionParticles(this.ship.pos.x, this.ship.pos.y);
    this.audio.playLifeLost();

    if (this.lives <= 0) {
      this.status = GameStatus.GAME_OVER;
      this.saveHiScore();
      this.audio.stopUFO();
      return;
    }

    this.ship.respawn(this.width / 2, this.height / 2);
  }

  private checkLevelComplete(): void {
    if (this.asteroids.length === 0 && this.ufos.length === 0 && this.status === GameStatus.PLAYING) {
      this.audio.stopUFO();
      this.audio.playLevelUp();
      this.ufoActive = false;
      this.bullets = this.bullets.filter((b) => !b.fromPlayer);
      this.status = GameStatus.LEVEL_TRANSITION;
      this.levelTransitionTimer = LEVEL_TRANSITION_MS;
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.hiScore) this.hiScore = this.score;
    if (this.score >= this.nextExtraLifeAt) {
      this.lives = Math.min(this.lives + 1, 6);
      this.nextExtraLifeAt += EXTRA_LIFE_THRESHOLD;
      this.audio.playExtraLife();
    }
  }

  private tryDropPowerUp(x: number, y: number): void {
    if (Math.random() < POWER_UP_DROP_CHANCE) {
      const includeExtra = this.lives < 3;
      this.powerUps.push(new PowerUp(x, y, PowerUp.randomType(includeExtra)));
    }
  }

  private spawnExplosionParticles(x: number, y: number, size: AsteroidSize): void {
    const count = size === AsteroidSize.LARGE ? 20 : size === AsteroidSize.MEDIUM ? 14 : 8;
    const color = size === AsteroidSize.LARGE ? '#aaaaaa' : size === AsteroidSize.MEDIUM ? '#888888' : '#666666';
    this.particles.push(...Particle.burst(x, y, color, count, 1.0));
    this.particles.push(...Particle.burst(x, y, '#ffffff', Math.floor(count / 3), 0.7));
  }

  private spawnUFOExplosionParticles(x: number, y: number): void {
    this.particles.push(...Particle.burst(x, y, '#ff4400', 25, 1.2));
    this.particles.push(...Particle.burst(x, y, '#ffaa00', 15, 0.9));
    this.particles.push(...Particle.ring(x, y, '#ff0000', 12, 160));
  }

  private spawnShipExplosionParticles(x: number, y: number): void {
    this.particles.push(...Particle.burst(x, y, '#00d4ff', 30, 1.3));
    this.particles.push(...Particle.burst(x, y, '#ffffff', 15, 1.0));
    this.particles.push(...Particle.ring(x, y, '#0066ff', 14, 180));
  }

  get isMuted(): boolean {
    return this.audio.isMuted;
  }

  private loadHiScore(): number {
    try {
      return parseInt(localStorage.getItem('asteroid-arena-hiscore') ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  private saveHiScore(): void {
    try {
      if (this.score > this.hiScore) this.hiScore = this.score;
      localStorage.setItem('asteroid-arena-hiscore', String(this.hiScore));
    } catch {
      // localStorage not available
    }
  }
}
