import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Asteroid } from '../src/entities/Asteroid.ts';
import { AsteroidSize } from '../src/types/game.ts';

describe('Asteroid', () => {
  beforeEach(() => {
    Asteroid.resetIdCounter();
  });

  describe('constructor', () => {
    it('initializes at given position', () => {
      const a = new Asteroid(50, 60, AsteroidSize.LARGE);
      expect(a.pos.x).toBe(50);
      expect(a.pos.y).toBe(60);
    });

    it('uses explicit velocity when provided', () => {
      const a = new Asteroid(0, 0, AsteroidSize.LARGE, 100, -50);
      expect(a.vel.x).toBe(100);
      expect(a.vel.y).toBe(-50);
    });

    it('has correct radius for LARGE', () => {
      const a = new Asteroid(0, 0, AsteroidSize.LARGE);
      expect(a.radius).toBe(44);
    });

    it('has correct radius for MEDIUM', () => {
      const a = new Asteroid(0, 0, AsteroidSize.MEDIUM);
      expect(a.radius).toBe(24);
    });

    it('has correct radius for SMALL', () => {
      const a = new Asteroid(0, 0, AsteroidSize.SMALL);
      expect(a.radius).toBe(12);
    });

    it('generates non-empty vertices', () => {
      const a = new Asteroid(0, 0, AsteroidSize.LARGE);
      expect(a.vertices.length).toBeGreaterThan(0);
    });

    it('assigns unique IDs', () => {
      const a = new Asteroid(0, 0, AsteroidSize.LARGE);
      const b = new Asteroid(0, 0, AsteroidSize.LARGE);
      expect(a.id).not.toBe(b.id);
    });
  });

  describe('update', () => {
    it('moves based on velocity', () => {
      const a = new Asteroid(100, 100, AsteroidSize.LARGE, 50, 30);
      a.update(1, 1000, 1000);
      expect(a.pos.x).toBeCloseTo(150);
      expect(a.pos.y).toBeCloseTo(130);
    });

    it('wraps past right edge', () => {
      // SMALL radius=12, pad=14, so wrap range is [-14, 1014] width=1028
      // pos=1005, vel=100, dt=0.5 → 1005+50=1055 → 1055-1028=27 < 50
      const a = new Asteroid(1005, 100, AsteroidSize.SMALL, 100, 0);
      a.update(0.5, 1000, 1000);
      expect(a.pos.x).toBeLessThan(50);
    });

    it('rotates over time', () => {
      const a = new Asteroid(100, 100, AsteroidSize.LARGE, 0, 0);
      const initialAngle = a.angle;
      a.update(1, 1000, 1000);
      expect(a.angle).not.toBeCloseTo(initialAngle);
    });
  });

  describe('split', () => {
    it('LARGE splits into 2 MEDIUMs', () => {
      const a = new Asteroid(100, 100, AsteroidSize.LARGE, 0, 0);
      const pieces = a.split();
      expect(pieces).toHaveLength(2);
      expect(pieces.every((p) => p.size === AsteroidSize.MEDIUM)).toBe(true);
    });

    it('MEDIUM splits into 2 SMALLs', () => {
      const a = new Asteroid(100, 100, AsteroidSize.MEDIUM, 0, 0);
      const pieces = a.split();
      expect(pieces).toHaveLength(2);
      expect(pieces.every((p) => p.size === AsteroidSize.SMALL)).toBe(true);
    });

    it('SMALL splits into nothing', () => {
      const a = new Asteroid(100, 100, AsteroidSize.SMALL, 0, 0);
      const pieces = a.split();
      expect(pieces).toHaveLength(0);
    });

    it('split pieces start at parent position', () => {
      const a = new Asteroid(200, 300, AsteroidSize.LARGE, 0, 0);
      const pieces = a.split();
      for (const p of pieces) {
        expect(p.pos.x).toBeCloseTo(200);
        expect(p.pos.y).toBeCloseTo(300);
      }
    });

    it('split pieces have non-zero velocity', () => {
      const a = new Asteroid(200, 300, AsteroidSize.LARGE, 0, 0);
      const pieces = a.split();
      for (const p of pieces) {
        expect(p.vel.magnitude()).toBeGreaterThan(0);
      }
    });

    it('split pieces travel in opposite directions (approximately)', () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.25);
      const a = new Asteroid(200, 300, AsteroidSize.LARGE, 0, 0);
      const [p1, p2] = a.split();
      vi.restoreAllMocks();
      if (!p1 || !p2) throw new Error('Missing pieces');
      const dot = p1.vel.normalize().dot(p2.vel.normalize());
      expect(dot).toBeLessThan(0);
    });
  });

  describe('resetIdCounter', () => {
    it('resets IDs to 0', () => {
      new Asteroid(0, 0, AsteroidSize.LARGE);
      new Asteroid(0, 0, AsteroidSize.LARGE);
      Asteroid.resetIdCounter();
      const a = new Asteroid(0, 0, AsteroidSize.LARGE);
      expect(a.id).toBe(0);
    });
  });
});
