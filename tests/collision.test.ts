import { describe, it, expect, beforeEach } from 'vitest';
import { CollisionEngine } from '../src/game/CollisionEngine.ts';
import { Ship } from '../src/entities/Ship.ts';
import { Asteroid } from '../src/entities/Asteroid.ts';
import { Bullet } from '../src/entities/Bullet.ts';
import { UFO } from '../src/entities/UFO.ts';
import { PowerUp } from '../src/entities/PowerUp.ts';
import { AsteroidSize, UFOSize, PowerUpType } from '../src/types/game.ts';
import { Asteroid as AsteroidClass } from '../src/entities/Asteroid.ts';

const W = 900;
const H = 650;

function makeEngine() {
  return new CollisionEngine(W, H);
}

function makeShip(x: number, y: number): Ship {
  const s = new Ship(x, y);
  s.invincible = false;
  return s;
}

describe('CollisionEngine', () => {
  beforeEach(() => {
    AsteroidClass.resetIdCounter();
  });

  describe('bullet vs asteroid', () => {
    it('detects player bullet hitting asteroid', () => {
      const engine = makeEngine();
      const ship = makeShip(500, 500);
      const asteroid = new Asteroid(200, 200, AsteroidSize.LARGE, 0, 0);
      const bullet = new Bullet(200, 200, 0, true);
      const result = engine.detect(ship, [asteroid], [bullet], [], []);
      expect(result.bulletHitAsteroids).toHaveLength(1);
      expect(result.bulletHitAsteroids[0]?.asteroid).toBe(asteroid);
      expect(result.bulletHitAsteroids[0]?.bullet).toBe(bullet);
    });

    it('does not detect bullet far from asteroid', () => {
      const engine = makeEngine();
      const ship = makeShip(500, 500);
      const asteroid = new Asteroid(600, 600, AsteroidSize.LARGE, 0, 0);
      const bullet = new Bullet(100, 100, 0, true);
      const result = engine.detect(ship, [asteroid], [bullet], [], []);
      expect(result.bulletHitAsteroids).toHaveLength(0);
    });

    it('does not match UFO bullet vs asteroid', () => {
      const engine = makeEngine();
      const ship = makeShip(500, 500);
      const asteroid = new Asteroid(200, 200, AsteroidSize.LARGE, 0, 0);
      const bullet = new Bullet(200, 200, 0, false);
      const result = engine.detect(ship, [asteroid], [bullet], [], []);
      expect(result.bulletHitAsteroids).toHaveLength(0);
    });
  });

  describe('bullet vs UFO', () => {
    it('detects player bullet hitting UFO', () => {
      const engine = makeEngine();
      const ship = makeShip(500, 500);
      const ufo = new UFO(200, 200, UFOSize.LARGE, W);
      const bullet = new Bullet(200, 200, 0, true);
      const result = engine.detect(ship, [], [bullet], [ufo], []);
      expect(result.bulletHitUFOs).toHaveLength(1);
    });

    it('does not match UFO bullet vs UFO', () => {
      const engine = makeEngine();
      const ship = makeShip(500, 500);
      const ufo = new UFO(200, 200, UFOSize.LARGE, W);
      const bullet = new Bullet(200, 200, 0, false);
      const result = engine.detect(ship, [], [bullet], [ufo], []);
      expect(result.bulletHitUFOs).toHaveLength(0);
    });
  });

  describe('ship vs asteroid', () => {
    it('detects ship colliding with asteroid', () => {
      const engine = makeEngine();
      const ship = makeShip(200, 200);
      const asteroid = new Asteroid(200, 200, AsteroidSize.LARGE, 0, 0);
      const result = engine.detect(ship, [asteroid], [], [], []);
      expect(result.shipHitAsteroids).toHaveLength(1);
    });

    it('invincible ship does not collide', () => {
      const engine = makeEngine();
      const ship = new Ship(200, 200);
      ship.invincible = true;
      const asteroid = new Asteroid(200, 200, AsteroidSize.LARGE, 0, 0);
      const result = engine.detect(ship, [asteroid], [], [], []);
      expect(result.shipHitAsteroids).toHaveLength(0);
    });

    it('ship with shield collides but is handled separately', () => {
      const engine = makeEngine();
      const ship = makeShip(200, 200);
      ship.shield = true;
      const asteroid = new Asteroid(200, 200, AsteroidSize.LARGE, 0, 0);
      const result = engine.detect(ship, [asteroid], [], [], []);
      expect(result.shipHitAsteroids).toHaveLength(1);
    });
  });

  describe('UFO bullet vs ship', () => {
    it('detects UFO bullet hitting ship', () => {
      const engine = makeEngine();
      const ship = makeShip(200, 200);
      const bullet = new Bullet(200, 200, 0, false);
      const result = engine.detect(ship, [], [bullet], [], []);
      expect(result.ufoBulletsHitShip).toHaveLength(1);
    });

    it('UFO bullet does not hit invincible ship', () => {
      const engine = makeEngine();
      const ship = new Ship(200, 200);
      ship.invincible = true;
      const bullet = new Bullet(200, 200, 0, false);
      const result = engine.detect(ship, [], [bullet], [], []);
      expect(result.ufoBulletsHitShip).toHaveLength(0);
    });
  });

  describe('power-up pickup', () => {
    it('detects ship near power-up', () => {
      const engine = makeEngine();
      const ship = makeShip(100, 100);
      const pu = new PowerUp(100, 100, PowerUpType.SHIELD);
      const result = engine.detect(ship, [], [], [], [pu]);
      expect(result.shipPickedUpPowerUps).toHaveLength(1);
    });

    it('does not detect power-up when far', () => {
      const engine = makeEngine();
      const ship = makeShip(100, 100);
      const pu = new PowerUp(500, 500, PowerUpType.SHIELD);
      const result = engine.detect(ship, [], [], [], [pu]);
      expect(result.shipPickedUpPowerUps).toHaveLength(0);
    });
  });

  describe('wrap-around collisions', () => {
    it('detects bullet hitting asteroid across edge wrap', () => {
      const engine = makeEngine();
      const ship = makeShip(450, 325);
      const asteroid = new Asteroid(5, 100, AsteroidSize.LARGE, 0, 0);
      const bullet = new Bullet(W - 5, 100, 0, true);
      const result = engine.detect(ship, [asteroid], [bullet], [], []);
      expect(result.bulletHitAsteroids).toHaveLength(1);
    });
  });
});
