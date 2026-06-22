import { describe, it, expect, vi } from 'vitest';
import {
  clamp,
  lerp,
  wrapValue,
  circlesOverlap,
  circlesOverlapWrapped,
  angleTo,
  randomBetween,
  randomInt,
} from '../src/utils/math.ts';

describe('clamp', () => {
  it('clamps below min', () => expect(clamp(-5, 0, 10)).toBe(0));
  it('clamps above max', () => expect(clamp(15, 0, 10)).toBe(10));
  it('passes through value in range', () => expect(clamp(5, 0, 10)).toBe(5));
  it('handles equal min and max', () => expect(clamp(7, 5, 5)).toBe(5));
});

describe('lerp', () => {
  it('returns start at t=0', () => expect(lerp(0, 100, 0)).toBe(0));
  it('returns end at t=1', () => expect(lerp(0, 100, 1)).toBe(100));
  it('returns midpoint at t=0.5', () => expect(lerp(0, 100, 0.5)).toBe(50));
  it('clamps t to [0,1]', () => {
    expect(lerp(0, 100, 2)).toBe(100);
    expect(lerp(0, 100, -1)).toBe(0);
  });
});

describe('wrapValue', () => {
  it('wraps value below min', () => expect(wrapValue(-1, 0, 10)).toBe(9));
  it('wraps value at or above max', () => expect(wrapValue(10, 0, 10)).toBe(0));
  it('passes through values in range', () => expect(wrapValue(5, 0, 10)).toBe(5));
  it('wraps multiple times', () => expect(wrapValue(-21, 0, 10)).toBe(9));
  it('wraps large values', () => expect(wrapValue(25, 0, 10)).toBe(5));
  it('handles 0 range gracefully', () => expect(wrapValue(5, 5, 5)).toBe(5));
});

describe('circlesOverlap', () => {
  it('detects overlapping circles', () => {
    expect(circlesOverlap(0, 0, 5, 3, 0, 5)).toBe(true);
  });

  it('detects non-overlapping circles', () => {
    expect(circlesOverlap(0, 0, 2, 10, 0, 2)).toBe(false);
  });

  it('detects circles touching exactly (no overlap)', () => {
    expect(circlesOverlap(0, 0, 5, 10, 0, 5)).toBe(false);
  });
});

describe('circlesOverlapWrapped', () => {
  it('detects overlap across horizontal wrap', () => {
    expect(circlesOverlapWrapped(2, 50, 10, 98, 50, 10, 100, 100)).toBe(true);
  });

  it('detects overlap across vertical wrap', () => {
    expect(circlesOverlapWrapped(50, 2, 10, 50, 98, 10, 100, 100)).toBe(true);
  });

  it('works like normal overlap when no wrap needed', () => {
    expect(circlesOverlapWrapped(0, 0, 5, 3, 0, 5, 1000, 1000)).toBe(true);
  });

  it('correctly identifies non-overlap even with wrap', () => {
    expect(circlesOverlapWrapped(0, 0, 5, 50, 0, 5, 100, 100)).toBe(false);
  });
});

describe('angleTo', () => {
  it('returns 0 for rightward direction', () => {
    expect(angleTo(0, 0, 1, 0)).toBeCloseTo(0);
  });

  it('returns PI/2 for downward direction', () => {
    expect(angleTo(0, 0, 0, 1)).toBeCloseTo(Math.PI / 2);
  });

  it('returns PI for leftward direction', () => {
    expect(angleTo(0, 0, -1, 0)).toBeCloseTo(Math.PI);
  });
});

describe('randomBetween', () => {
  it('returns value within range (mocked)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const result = randomBetween(10, 20);
    expect(result).toBeCloseTo(15);
    vi.restoreAllMocks();
  });

  it('returns min when Math.random returns 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(randomBetween(5, 15)).toBeCloseTo(5);
    vi.restoreAllMocks();
  });

  it('returns max when Math.random returns 1', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
    expect(randomBetween(5, 15)).toBeCloseTo(15);
    vi.restoreAllMocks();
  });
});

describe('randomInt', () => {
  it('returns integer in range', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const result = randomInt(0, 10);
    expect(Number.isInteger(result)).toBe(true);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThanOrEqual(10);
    vi.restoreAllMocks();
  });
});
