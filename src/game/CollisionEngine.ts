import { circlesOverlapWrapped } from '../utils/math.ts';
import { Ship } from '../entities/Ship.ts';
import { Asteroid } from '../entities/Asteroid.ts';
import { Bullet } from '../entities/Bullet.ts';
import { UFO } from '../entities/UFO.ts';
import { PowerUp } from '../entities/PowerUp.ts';

export interface CollisionResult {
  bulletHitAsteroids: Array<{ bullet: Bullet; asteroid: Asteroid }>;
  bulletHitUFOs: Array<{ bullet: Bullet; ufo: UFO }>;
  shipHitAsteroids: Asteroid[];
  shipHitUFOs: UFO[];
  ufoBulletsHitShip: Bullet[];
  shipPickedUpPowerUps: PowerUp[];
}

export class CollisionEngine {
  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {}

  detect(
    ship: Ship,
    asteroids: Asteroid[],
    bullets: Bullet[],
    ufos: UFO[],
    powerUps: PowerUp[],
  ): CollisionResult {
    const result: CollisionResult = {
      bulletHitAsteroids: [],
      bulletHitUFOs: [],
      shipHitAsteroids: [],
      shipHitUFOs: [],
      ufoBulletsHitShip: [],
      shipPickedUpPowerUps: [],
    };

    const hitBullets = new Set<Bullet>();
    const hitAsteroids = new Set<Asteroid>();
    const hitUFOs = new Set<UFO>();

    for (const bullet of bullets) {
      if (hitBullets.has(bullet)) continue;

      if (bullet.fromPlayer) {
        for (const asteroid of asteroids) {
          if (hitAsteroids.has(asteroid)) continue;
          if (this.overlap(bullet.pos.x, bullet.pos.y, bullet.radius, asteroid.pos.x, asteroid.pos.y, asteroid.radius)) {
            result.bulletHitAsteroids.push({ bullet, asteroid });
            hitBullets.add(bullet);
            hitAsteroids.add(asteroid);
            break;
          }
        }
        if (hitBullets.has(bullet)) continue;
        for (const ufo of ufos) {
          if (hitUFOs.has(ufo)) continue;
          if (this.overlap(bullet.pos.x, bullet.pos.y, bullet.radius, ufo.pos.x, ufo.pos.y, ufo.radius)) {
            result.bulletHitUFOs.push({ bullet, ufo });
            hitBullets.add(bullet);
            hitUFOs.add(ufo);
            break;
          }
        }
      } else {
        if (!ship.invincible && !ship.shield) {
          if (this.overlap(bullet.pos.x, bullet.pos.y, bullet.radius, ship.pos.x, ship.pos.y, ship.radius)) {
            result.ufoBulletsHitShip.push(bullet);
            hitBullets.add(bullet);
          }
        }
      }
    }

    if (!ship.invincible) {
      const effectiveRadius = ship.shield ? ship.radius + 8 : ship.radius;
      for (const asteroid of asteroids) {
        if (hitAsteroids.has(asteroid)) continue;
        if (this.overlap(ship.pos.x, ship.pos.y, effectiveRadius, asteroid.pos.x, asteroid.pos.y, asteroid.radius)) {
          if (ship.shield) {
            result.shipHitAsteroids.push(asteroid);
            hitAsteroids.add(asteroid);
          } else {
            result.shipHitAsteroids.push(asteroid);
          }
        }
      }

      for (const ufo of ufos) {
        if (this.overlap(ship.pos.x, ship.pos.y, ship.radius, ufo.pos.x, ufo.pos.y, ufo.radius)) {
          if (!ship.shield) {
            result.shipHitUFOs.push(ufo);
          }
        }
      }
    }

    for (const powerUp of powerUps) {
      if (this.overlap(ship.pos.x, ship.pos.y, ship.radius + 10, powerUp.pos.x, powerUp.pos.y, powerUp.radius)) {
        result.shipPickedUpPowerUps.push(powerUp);
      }
    }

    return result;
  }

  private overlap(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): boolean {
    return circlesOverlapWrapped(x1, y1, r1, x2, y2, r2, this.width, this.height);
  }
}
