import { Vector2D } from '../utils/vector.ts';
import { wrapValue } from '../utils/math.ts';
import { PowerUpType } from '../types/game.ts';

const POWER_UP_RADIUS = 14;
const POWER_UP_LIFETIME_MS = 8000;
const POWER_UP_DRIFT_SPEED = 25;

const POWER_UP_COLORS: Record<PowerUpType, string> = {
  [PowerUpType.RAPID_FIRE]: '#ff6600',
  [PowerUpType.SPREAD_SHOT]: '#ffdd00',
  [PowerUpType.SHIELD]: '#00aaff',
  [PowerUpType.TIME_WARP]: '#cc00ff',
  [PowerUpType.EXTRA_LIFE]: '#00ff88',
};

const POWER_UP_LABELS: Record<PowerUpType, string> = {
  [PowerUpType.RAPID_FIRE]: 'RF',
  [PowerUpType.SPREAD_SHOT]: 'SS',
  [PowerUpType.SHIELD]: 'SH',
  [PowerUpType.TIME_WARP]: 'TW',
  [PowerUpType.EXTRA_LIFE]: '+1',
};

export class PowerUp {
  pos: Vector2D;
  vel: Vector2D;
  lifetime: number = POWER_UP_LIFETIME_MS;
  rotation: number = 0;

  constructor(
    x: number,
    y: number,
    public readonly type: PowerUpType,
  ) {
    this.pos = new Vector2D(x, y);
    const angle = Math.random() * Math.PI * 2;
    this.vel = Vector2D.fromAngle(angle, POWER_UP_DRIFT_SPEED);
  }

  get radius(): number {
    return POWER_UP_RADIUS;
  }

  get color(): string {
    return POWER_UP_COLORS[this.type];
  }

  get label(): string {
    return POWER_UP_LABELS[this.type];
  }

  get isDead(): boolean {
    return this.lifetime <= 0;
  }

  get lifeRatio(): number {
    return Math.max(0, this.lifetime / POWER_UP_LIFETIME_MS);
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.rotation += dt * 1.5;
    this.lifetime -= dt * 1000;

    this.pos.x = wrapValue(this.pos.x, 0, canvasWidth);
    this.pos.y = wrapValue(this.pos.y, 0, canvasHeight);
  }

  static randomType(includeExtraLife: boolean = false): PowerUpType {
    const types: PowerUpType[] = [
      PowerUpType.RAPID_FIRE,
      PowerUpType.SPREAD_SHOT,
      PowerUpType.SHIELD,
      PowerUpType.TIME_WARP,
    ];
    if (includeExtraLife) types.push(PowerUpType.EXTRA_LIFE);
    return types[Math.floor(Math.random() * types.length)] as PowerUpType;
  }
}
