import { Vector2D } from '../utils/vector.ts';
import { wrapValue } from '../utils/math.ts';
import { PowerUpType } from '../types/game.ts';

const THRUST_FORCE = 220;
const MAX_SPEED = 420;
const ROTATION_SPEED = 3.6;
const FRICTION_PER_SEC = 0.55;
const SHOOT_INTERVAL_MS = 320;
const RAPID_FIRE_INTERVAL_MS = 100;
const SHIP_RADIUS = 15;
const INVINCIBLE_DURATION_MS = 3000;
const POWER_UP_DURATION_MS = 8000;
const SHIELD_DURATION_MS = 10000;
const TIME_WARP_DURATION_MS = 5000;

export class Ship {
  pos: Vector2D;
  vel: Vector2D;
  angle: number = -Math.PI / 2;
  thrusting: boolean = false;

  invincible: boolean = true;
  invincibleTimer: number = INVINCIBLE_DURATION_MS;

  shield: boolean = false;
  shieldTimer: number = 0;
  rapidFire: boolean = false;
  rapidFireTimer: number = 0;
  spreadShot: boolean = false;
  spreadShotTimer: number = 0;
  timeWarp: boolean = false;
  timeWarpTimer: number = 0;

  private shootCooldown: number = 0;

  constructor(x: number, y: number) {
    this.pos = new Vector2D(x, y);
    this.vel = Vector2D.zero();
  }

  get radius(): number {
    return SHIP_RADIUS;
  }

  rotateLeft(dt: number): void {
    this.angle -= ROTATION_SPEED * dt;
  }

  rotateRight(dt: number): void {
    this.angle += ROTATION_SPEED * dt;
  }

  applyThrust(dt: number): void {
    this.thrusting = true;
    const speedMult = this.timeWarp ? 0.35 : 1.0;
    const accel = Vector2D.fromAngle(this.angle, THRUST_FORCE * dt * speedMult);
    this.vel.addMut(accel);
    const maxSpd = MAX_SPEED * speedMult;
    const mag = this.vel.magnitude();
    if (mag > maxSpd) {
      this.vel.scaleMut(maxSpd / mag);
    }
  }

  canShoot(): boolean {
    return this.shootCooldown <= 0;
  }

  recordShot(): void {
    this.shootCooldown = this.rapidFire ? RAPID_FIRE_INTERVAL_MS : SHOOT_INTERVAL_MS;
  }

  applyPowerUp(type: PowerUpType): void {
    switch (type) {
      case PowerUpType.RAPID_FIRE:
        this.rapidFire = true;
        this.rapidFireTimer = POWER_UP_DURATION_MS;
        break;
      case PowerUpType.SPREAD_SHOT:
        this.spreadShot = true;
        this.spreadShotTimer = POWER_UP_DURATION_MS;
        break;
      case PowerUpType.SHIELD:
        this.shield = true;
        this.shieldTimer = SHIELD_DURATION_MS;
        break;
      case PowerUpType.TIME_WARP:
        this.timeWarp = true;
        this.timeWarpTimer = TIME_WARP_DURATION_MS;
        break;
      case PowerUpType.EXTRA_LIFE:
        break;
    }
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    const friction = Math.pow(1 - FRICTION_PER_SEC, dt);
    this.vel.scaleMut(friction);

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    this.pos.x = wrapValue(this.pos.x, 0, canvasWidth);
    this.pos.y = wrapValue(this.pos.y, 0, canvasHeight);

    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= dt * 1000;
      if (this.invincibleTimer <= 0) {
        this.invincible = false;
        this.invincibleTimer = 0;
      }
    }

    if (this.shootCooldown > 0) this.shootCooldown -= dt * 1000;

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt * 1000;
      if (this.shieldTimer <= 0) {
        this.shield = false;
        this.shieldTimer = 0;
      }
    }
    if (this.rapidFireTimer > 0) {
      this.rapidFireTimer -= dt * 1000;
      if (this.rapidFireTimer <= 0) {
        this.rapidFire = false;
        this.rapidFireTimer = 0;
      }
    }
    if (this.spreadShotTimer > 0) {
      this.spreadShotTimer -= dt * 1000;
      if (this.spreadShotTimer <= 0) {
        this.spreadShot = false;
        this.spreadShotTimer = 0;
      }
    }
    if (this.timeWarpTimer > 0) {
      this.timeWarpTimer -= dt * 1000;
      if (this.timeWarpTimer <= 0) {
        this.timeWarp = false;
        this.timeWarpTimer = 0;
      }
    }

    this.thrusting = false;
  }

  respawn(x: number, y: number): void {
    this.pos = new Vector2D(x, y);
    this.vel = Vector2D.zero();
    this.angle = -Math.PI / 2;
    this.invincible = true;
    this.invincibleTimer = INVINCIBLE_DURATION_MS;
    this.shield = false;
    this.shieldTimer = 0;
    this.rapidFire = false;
    this.rapidFireTimer = 0;
    this.spreadShot = false;
    this.spreadShotTimer = 0;
    this.timeWarp = false;
    this.timeWarpTimer = 0;
    this.shootCooldown = 0;
    this.thrusting = false;
  }

  getActivePowerUps(): Array<{ type: PowerUpType; timerMs: number; maxMs: number }> {
    const active = [];
    if (this.shield) active.push({ type: PowerUpType.SHIELD, timerMs: this.shieldTimer, maxMs: SHIELD_DURATION_MS });
    if (this.rapidFire) active.push({ type: PowerUpType.RAPID_FIRE, timerMs: this.rapidFireTimer, maxMs: POWER_UP_DURATION_MS });
    if (this.spreadShot) active.push({ type: PowerUpType.SPREAD_SHOT, timerMs: this.spreadShotTimer, maxMs: POWER_UP_DURATION_MS });
    if (this.timeWarp) active.push({ type: PowerUpType.TIME_WARP, timerMs: this.timeWarpTimer, maxMs: TIME_WARP_DURATION_MS });
    return active;
  }
}
