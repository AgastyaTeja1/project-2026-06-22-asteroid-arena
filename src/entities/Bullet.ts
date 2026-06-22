import { Vector2D } from '../utils/vector.ts';
import { wrapValue } from '../utils/math.ts';

const BULLET_SPEED = 600;
const BULLET_LIFETIME_MS = 1100;
const BULLET_RADIUS = 3;

export class Bullet {
  pos: Vector2D;
  vel: Vector2D;
  lifetime: number = BULLET_LIFETIME_MS;
  readonly fromPlayer: boolean;

  constructor(x: number, y: number, angle: number, fromPlayer: boolean = true, speedMult: number = 1) {
    this.pos = new Vector2D(x, y);
    this.vel = Vector2D.fromAngle(angle, BULLET_SPEED * speedMult);
    this.fromPlayer = fromPlayer;
  }

  get radius(): number {
    return BULLET_RADIUS;
  }

  get isDead(): boolean {
    return this.lifetime <= 0;
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.lifetime -= dt * 1000;

    this.pos.x = wrapValue(this.pos.x, 0, canvasWidth);
    this.pos.y = wrapValue(this.pos.y, 0, canvasHeight);
  }

  static createFromShip(
    shipX: number,
    shipY: number,
    shipAngle: number,
    spread: boolean,
  ): Bullet[] {
    const nose = Vector2D.fromAngle(shipAngle, 18);
    const baseX = shipX + nose.x;
    const baseY = shipY + nose.y;

    if (!spread) {
      return [new Bullet(baseX, baseY, shipAngle, true)];
    }

    const spreadAngle = Math.PI / 10;
    return [
      new Bullet(baseX, baseY, shipAngle, true),
      new Bullet(baseX, baseY, shipAngle - spreadAngle, true, 0.9),
      new Bullet(baseX, baseY, shipAngle + spreadAngle, true, 0.9),
    ];
  }

  static createFromUFO(
    ufoX: number,
    ufoY: number,
    targetX: number,
    targetY: number,
    accurate: boolean,
  ): Bullet {
    let angle = Math.atan2(targetY - ufoY, targetX - ufoX);
    if (!accurate) {
      angle += (Math.random() - 0.5) * (Math.PI * 0.9);
    }
    return new Bullet(ufoX, ufoY, angle, false, 0.7);
  }
}
