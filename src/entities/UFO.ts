import { Vector2D } from '../utils/vector.ts';
import { wrapValue, randomBetween, randomSign } from '../utils/math.ts';
import { UFOSize } from '../types/game.ts';

const UFO_CONFIG = {
  [UFOSize.LARGE]: {
    radius: 28,
    speed: 90,
    fireIntervalMs: 2200,
    accurate: false,
    wobbleAmp: 60,
    wobbleFreq: 0.9,
  },
  [UFOSize.SMALL]: {
    radius: 16,
    speed: 130,
    fireIntervalMs: 1400,
    accurate: true,
    wobbleAmp: 45,
    wobbleFreq: 1.4,
  },
};

export class UFO {
  pos: Vector2D;
  vel: Vector2D;
  fireTimer: number;
  wobbleTimer: number = 0;
  readonly config: (typeof UFO_CONFIG)[UFOSize];
  active: boolean = true;

  constructor(
    x: number,
    y: number,
    public readonly size: UFOSize,
    canvasWidth: number,
  ) {
    this.config = UFO_CONFIG[size];
    this.pos = new Vector2D(x, y);
    const dir = x < canvasWidth / 2 ? 1 : -1;
    this.vel = new Vector2D(this.config.speed * dir, 0);
    this.fireTimer = this.config.fireIntervalMs * randomBetween(0.5, 1.0);
  }

  get radius(): number {
    return this.config.radius;
  }

  get isAccurate(): boolean {
    return this.config.accurate;
  }

  readyToFire(dt: number): boolean {
    this.fireTimer -= dt * 1000;
    if (this.fireTimer <= 0) {
      this.fireTimer = this.config.fireIntervalMs * randomBetween(0.8, 1.2);
      return true;
    }
    return false;
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    this.wobbleTimer += dt;

    const wobble = Math.sin(this.wobbleTimer * this.config.wobbleFreq * Math.PI * 2);
    const dy = wobble * this.config.wobbleAmp * dt;

    this.pos.x += this.vel.x * dt;
    this.pos.y += dy;

    this.pos.y = wrapValue(this.pos.y, 0, canvasHeight);

    if (this.pos.x < -this.radius * 2 || this.pos.x > canvasWidth + this.radius * 2) {
      this.active = false;
    }
  }

  static spawnOnEdge(size: UFOSize, canvasWidth: number, canvasHeight: number): UFO {
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -UFO_CONFIG[size].radius : canvasWidth + UFO_CONFIG[size].radius;
    const y = randomBetween(50, canvasHeight - 50);
    return new UFO(x, y, size, canvasWidth);
  }

  static randomSign = randomSign;
}
