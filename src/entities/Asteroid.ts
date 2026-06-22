import { Vector2D } from '../utils/vector.ts';
import { wrapValue, randomBetween } from '../utils/math.ts';
import { AsteroidSize, ASTEROID_RADIUS, ASTEROID_SPEED } from '../types/game.ts';

export class Asteroid {
  pos: Vector2D;
  vel: Vector2D;
  angle: number = 0;
  spinRate: number;
  vertices: Vector2D[];
  readonly id: number;
  private static nextId = 0;

  constructor(
    x: number,
    y: number,
    public readonly size: AsteroidSize,
    vx?: number,
    vy?: number,
  ) {
    this.id = Asteroid.nextId++;
    this.pos = new Vector2D(x, y);

    if (vx !== undefined && vy !== undefined) {
      this.vel = new Vector2D(vx, vy);
    } else {
      const baseSpeed = ASTEROID_SPEED[size];
      const speed = randomBetween(baseSpeed * 0.5, baseSpeed * 1.6);
      const angle = Math.random() * Math.PI * 2;
      this.vel = Vector2D.fromAngle(angle, speed);
    }

    this.spinRate = randomBetween(-1.8, 1.8);
    this.vertices = this.generateVertices();
  }

  get radius(): number {
    return ASTEROID_RADIUS[this.size];
  }

  private generateVertices(): Vector2D[] {
    const count = 9 + Math.floor(Math.random() * 4);
    const vertices: Vector2D[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const variance = randomBetween(0.65, 1.35);
      const r = this.radius * variance;
      vertices.push(new Vector2D(Math.cos(a) * r, Math.sin(a) * r));
    }
    return vertices;
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.angle += this.spinRate * dt;

    const pad = this.radius + 2;
    this.pos.x = wrapValue(this.pos.x, -pad, canvasWidth + pad);
    this.pos.y = wrapValue(this.pos.y, -pad, canvasHeight + pad);
  }

  split(levelSpeedBonus: number = 0): Asteroid[] {
    if (this.size === AsteroidSize.SMALL) return [];

    const nextSize =
      this.size === AsteroidSize.LARGE ? AsteroidSize.MEDIUM : AsteroidSize.SMALL;

    const splitAngle = Math.random() * Math.PI * 2;
    const baseSpeed = ASTEROID_SPEED[nextSize] + levelSpeedBonus;
    const splitSpeed = randomBetween(baseSpeed * 0.6, baseSpeed * 1.2);

    return [
      new Asteroid(
        this.pos.x,
        this.pos.y,
        nextSize,
        this.vel.x * 0.4 + Math.cos(splitAngle) * splitSpeed,
        this.vel.y * 0.4 + Math.sin(splitAngle) * splitSpeed,
      ),
      new Asteroid(
        this.pos.x,
        this.pos.y,
        nextSize,
        this.vel.x * 0.4 - Math.cos(splitAngle) * splitSpeed,
        this.vel.y * 0.4 - Math.sin(splitAngle) * splitSpeed,
      ),
    ];
  }

  static resetIdCounter(): void {
    Asteroid.nextId = 0;
  }
}
