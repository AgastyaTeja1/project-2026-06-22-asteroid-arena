import { describe, it, expect } from 'vitest';
import { Vector2D } from '../src/utils/vector.ts';

describe('Vector2D', () => {
  describe('constructor', () => {
    it('stores x and y', () => {
      const v = new Vector2D(3, 4);
      expect(v.x).toBe(3);
      expect(v.y).toBe(4);
    });
  });

  describe('add', () => {
    it('returns a new vector with summed components', () => {
      const a = new Vector2D(1, 2);
      const b = new Vector2D(3, 4);
      const result = a.add(b);
      expect(result.x).toBe(4);
      expect(result.y).toBe(6);
    });

    it('does not mutate the original', () => {
      const a = new Vector2D(1, 2);
      const b = new Vector2D(3, 4);
      a.add(b);
      expect(a.x).toBe(1);
    });
  });

  describe('sub', () => {
    it('returns correct subtraction', () => {
      const a = new Vector2D(5, 3);
      const b = new Vector2D(2, 1);
      const r = a.sub(b);
      expect(r.x).toBe(3);
      expect(r.y).toBe(2);
    });
  });

  describe('scale', () => {
    it('scales both components', () => {
      const v = new Vector2D(3, 4);
      const s = v.scale(2);
      expect(s.x).toBe(6);
      expect(s.y).toBe(8);
    });

    it('scale by 0 gives zero vector', () => {
      const v = new Vector2D(10, -5);
      const s = v.scale(0);
      expect(s.x).toBeCloseTo(0);
      expect(s.y).toBeCloseTo(0);
    });
  });

  describe('magnitude', () => {
    it('returns correct magnitude for 3-4-5 triangle', () => {
      const v = new Vector2D(3, 4);
      expect(v.magnitude()).toBeCloseTo(5);
    });

    it('returns 0 for zero vector', () => {
      const v = new Vector2D(0, 0);
      expect(v.magnitude()).toBe(0);
    });
  });

  describe('magnitudeSq', () => {
    it('returns squared magnitude', () => {
      const v = new Vector2D(3, 4);
      expect(v.magnitudeSq()).toBe(25);
    });
  });

  describe('normalize', () => {
    it('returns unit vector', () => {
      const v = new Vector2D(3, 4);
      const n = v.normalize();
      expect(n.magnitude()).toBeCloseTo(1);
    });

    it('returns zero vector when magnitude is 0', () => {
      const v = new Vector2D(0, 0);
      const n = v.normalize();
      expect(n.x).toBe(0);
      expect(n.y).toBe(0);
    });
  });

  describe('limit', () => {
    it('does not change vector below max', () => {
      const v = new Vector2D(3, 0);
      const l = v.limit(5);
      expect(l.x).toBeCloseTo(3);
    });

    it('limits vector above max', () => {
      const v = new Vector2D(10, 0);
      const l = v.limit(5);
      expect(l.magnitude()).toBeCloseTo(5);
    });
  });

  describe('dot', () => {
    it('calculates dot product', () => {
      const a = new Vector2D(1, 0);
      const b = new Vector2D(0, 1);
      expect(a.dot(b)).toBe(0);

      const c = new Vector2D(2, 3);
      const d = new Vector2D(4, 5);
      expect(c.dot(d)).toBe(23);
    });
  });

  describe('distanceTo', () => {
    it('returns correct distance', () => {
      const a = new Vector2D(0, 0);
      const b = new Vector2D(3, 4);
      expect(a.distanceTo(b)).toBeCloseTo(5);
    });
  });

  describe('distanceToWrapped', () => {
    it('finds shorter wrapped distance', () => {
      const a = new Vector2D(5, 0);
      const b = new Vector2D(995, 0);
      const dist = a.distanceToWrapped(b, 1000, 1000);
      expect(dist).toBeCloseTo(10);
    });

    it('returns normal distance when not closer via wrap', () => {
      const a = new Vector2D(100, 0);
      const b = new Vector2D(200, 0);
      const dist = a.distanceToWrapped(b, 1000, 1000);
      expect(dist).toBeCloseTo(100);
    });
  });

  describe('clone', () => {
    it('creates an independent copy', () => {
      const v = new Vector2D(5, 6);
      const c = v.clone();
      c.x = 99;
      expect(v.x).toBe(5);
    });
  });

  describe('addMut', () => {
    it('mutates in place', () => {
      const a = new Vector2D(1, 2);
      const b = new Vector2D(3, 4);
      a.addMut(b);
      expect(a.x).toBe(4);
      expect(a.y).toBe(6);
    });
  });

  describe('scaleMut', () => {
    it('mutates in place', () => {
      const v = new Vector2D(3, 4);
      v.scaleMut(2);
      expect(v.x).toBe(6);
      expect(v.y).toBe(8);
    });
  });

  describe('fromAngle', () => {
    it('creates vector pointing right for angle 0', () => {
      const v = Vector2D.fromAngle(0, 1);
      expect(v.x).toBeCloseTo(1);
      expect(v.y).toBeCloseTo(0);
    });

    it('creates vector pointing up for angle -PI/2', () => {
      const v = Vector2D.fromAngle(-Math.PI / 2, 1);
      expect(v.x).toBeCloseTo(0);
      expect(v.y).toBeCloseTo(-1);
    });

    it('respects magnitude', () => {
      const v = Vector2D.fromAngle(0, 5);
      expect(v.magnitude()).toBeCloseTo(5);
    });
  });

  describe('zero', () => {
    it('returns (0, 0)', () => {
      const v = Vector2D.zero();
      expect(v.x).toBe(0);
      expect(v.y).toBe(0);
    });
  });
});
