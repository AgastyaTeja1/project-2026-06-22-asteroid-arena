import { Vector2D } from '../utils/vector.ts';
import { randomBetween } from '../utils/math.ts';

export interface ParticleOptions {
  x: number;
  y: number;
  color: string;
  speed?: number;
  lifeMs?: number;
  size?: number;
  angle?: number;
}

export class Particle {
  pos: Vector2D;
  vel: Vector2D;
  lifetime: number;
  maxLifetime: number;
  color: string;
  size: number;

  constructor(opts: ParticleOptions) {
    this.pos = new Vector2D(opts.x, opts.y);
    const speed = opts.speed ?? randomBetween(30, 180);
    const angle = opts.angle ?? Math.random() * Math.PI * 2;
    this.vel = Vector2D.fromAngle(angle, speed);
    this.lifetime = opts.lifeMs ?? randomBetween(400, 900);
    this.maxLifetime = this.lifetime;
    this.color = opts.color;
    this.size = opts.size ?? randomBetween(1.5, 4);
  }

  get isDead(): boolean {
    return this.lifetime <= 0;
  }

  get alpha(): number {
    return Math.max(0, this.lifetime / this.maxLifetime);
  }

  update(dt: number): void {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.vel.scaleMut(Math.pow(0.92, dt * 60));
    this.lifetime -= dt * 1000;
  }

  static burst(
    x: number,
    y: number,
    color: string,
    count: number,
    speedMult: number = 1,
  ): Particle[] {
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      particles.push(
        new Particle({
          x,
          y,
          color,
          speed: randomBetween(40, 200) * speedMult,
          lifeMs: randomBetween(350, 950),
          size: randomBetween(1.5, 5),
        }),
      );
    }
    return particles;
  }

  static ring(x: number, y: number, color: string, count: number, speed: number): Particle[] {
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      particles.push(
        new Particle({
          x,
          y,
          color,
          speed,
          angle: (i / count) * Math.PI * 2,
          lifeMs: randomBetween(300, 700),
          size: randomBetween(2, 4),
        }),
      );
    }
    return particles;
  }
}
