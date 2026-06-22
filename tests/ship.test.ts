import { describe, it, expect, beforeEach } from 'vitest';
import { Ship } from '../src/entities/Ship.ts';
import { PowerUpType } from '../src/types/game.ts';

describe('Ship', () => {
  let ship: Ship;

  beforeEach(() => {
    ship = new Ship(100, 100);
  });

  describe('constructor', () => {
    it('initializes at given position', () => {
      expect(ship.pos.x).toBe(100);
      expect(ship.pos.y).toBe(100);
    });

    it('starts with zero velocity', () => {
      expect(ship.vel.x).toBe(0);
      expect(ship.vel.y).toBe(0);
    });

    it('starts invincible', () => {
      expect(ship.invincible).toBe(true);
    });

    it('points up (-PI/2)', () => {
      expect(ship.angle).toBeCloseTo(-Math.PI / 2);
    });

    it('has correct radius', () => {
      expect(ship.radius).toBe(15);
    });
  });

  describe('rotation', () => {
    it('rotateLeft decreases angle', () => {
      const before = ship.angle;
      ship.rotateLeft(1);
      expect(ship.angle).toBeLessThan(before);
    });

    it('rotateRight increases angle', () => {
      const before = ship.angle;
      ship.rotateRight(1);
      expect(ship.angle).toBeGreaterThan(before);
    });

    it('rotation scales with dt', () => {
      const s1 = new Ship(0, 0);
      const s2 = new Ship(0, 0);
      s1.rotateRight(1);
      s2.rotateRight(0.5);
      expect(s1.angle - (-Math.PI / 2)).toBeCloseTo(2 * (s2.angle - (-Math.PI / 2)));
    });
  });

  describe('thrust', () => {
    it('applies thrust and sets thrusting flag', () => {
      ship.applyThrust(1);
      expect(ship.thrusting).toBe(true);
      expect(ship.vel.magnitude()).toBeGreaterThan(0);
    });

    it('thrust direction matches ship angle', () => {
      ship.angle = 0;
      ship.applyThrust(1);
      expect(ship.vel.x).toBeGreaterThan(0);
      expect(ship.vel.y).toBeCloseTo(0, 1);
    });

    it('thrusting flag is cleared after update', () => {
      ship.applyThrust(0.016);
      ship.update(0.016, 1000, 1000);
      expect(ship.thrusting).toBe(false);
    });
  });

  describe('shooting', () => {
    it('can shoot initially', () => {
      expect(ship.canShoot()).toBe(true);
    });

    it('cannot shoot immediately after recording a shot', () => {
      ship.recordShot();
      expect(ship.canShoot()).toBe(false);
    });

    it('can shoot again after cooldown expires', () => {
      ship.recordShot();
      ship.update(0.5, 1000, 1000);
      expect(ship.canShoot()).toBe(true);
    });
  });

  describe('invincibility', () => {
    it('becomes vulnerable after timer expires', () => {
      ship.update(4, 1000, 1000);
      expect(ship.invincible).toBe(false);
    });

    it('remains invincible while timer is running', () => {
      ship.update(1, 1000, 1000);
      expect(ship.invincible).toBe(true);
    });
  });

  describe('screen wrapping', () => {
    it('wraps past right edge', () => {
      // vel=500, pos=999, dt=0.1 → after friction~0.918: 999 + 500*0.918*0.1 ≈ 1044.9 → wraps to ~44.9
      ship.vel.x = 500;
      ship.pos.x = 999;
      ship.update(0.1, 1000, 1000);
      expect(ship.pos.x).toBeLessThan(50);
    });

    it('wraps past bottom edge', () => {
      ship.vel.y = 500;
      ship.pos.y = 999;
      ship.update(0.1, 1000, 1000);
      expect(ship.pos.y).toBeLessThan(50);
    });
  });

  describe('power-ups', () => {
    it('applies shield power-up', () => {
      ship.applyPowerUp(PowerUpType.SHIELD);
      expect(ship.shield).toBe(true);
      expect(ship.shieldTimer).toBeGreaterThan(0);
    });

    it('applies rapid fire power-up', () => {
      ship.applyPowerUp(PowerUpType.RAPID_FIRE);
      expect(ship.rapidFire).toBe(true);
    });

    it('applies spread shot power-up', () => {
      ship.applyPowerUp(PowerUpType.SPREAD_SHOT);
      expect(ship.spreadShot).toBe(true);
    });

    it('applies time warp power-up', () => {
      ship.applyPowerUp(PowerUpType.TIME_WARP);
      expect(ship.timeWarp).toBe(true);
    });

    it('shield expires after timer runs out', () => {
      ship.applyPowerUp(PowerUpType.SHIELD);
      ship.update(15, 1000, 1000);
      expect(ship.shield).toBe(false);
    });

    it('rapid fire shoot interval is shorter', () => {
      ship.recordShot();
      ship.update(0.15, 1000, 1000);
      expect(ship.canShoot()).toBe(false);

      ship.applyPowerUp(PowerUpType.RAPID_FIRE);
      ship.recordShot();
      ship.update(0.15, 1000, 1000);
      expect(ship.canShoot()).toBe(true);
    });
  });

  describe('respawn', () => {
    it('resets position and velocity', () => {
      ship.vel.x = 200;
      ship.respawn(500, 300);
      expect(ship.pos.x).toBe(500);
      expect(ship.pos.y).toBe(300);
      expect(ship.vel.x).toBe(0);
      expect(ship.vel.y).toBe(0);
    });

    it('resets invincibility', () => {
      ship.update(5, 1000, 1000);
      expect(ship.invincible).toBe(false);
      ship.respawn(100, 100);
      expect(ship.invincible).toBe(true);
    });

    it('clears all power-ups', () => {
      ship.applyPowerUp(PowerUpType.SHIELD);
      ship.applyPowerUp(PowerUpType.RAPID_FIRE);
      ship.respawn(100, 100);
      expect(ship.shield).toBe(false);
      expect(ship.rapidFire).toBe(false);
    });
  });

  describe('getActivePowerUps', () => {
    it('returns empty array with no power-ups', () => {
      expect(ship.getActivePowerUps()).toHaveLength(0);
    });

    it('returns list of active power-ups', () => {
      ship.applyPowerUp(PowerUpType.SHIELD);
      ship.applyPowerUp(PowerUpType.RAPID_FIRE);
      const active = ship.getActivePowerUps();
      expect(active.length).toBe(2);
      const types = active.map((p) => p.type);
      expect(types).toContain(PowerUpType.SHIELD);
      expect(types).toContain(PowerUpType.RAPID_FIRE);
    });
  });
});
