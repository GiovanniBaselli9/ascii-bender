import { describe, it, expect } from 'vitest';
import * as vec3 from '../../src/engine/math/vec3';

const close = (a: number, b: number, eps = 1e-6): boolean => Math.abs(a - b) < eps;

describe('vec3', () => {
  it('add / sub / scale', () => {
    const out = vec3.create();
    expect(vec3.add(out, vec3.create(1, 2, 3), vec3.create(4, 5, 6))).toEqual({
      x: 5,
      y: 7,
      z: 9,
    });
    expect(vec3.sub(out, vec3.create(4, 5, 6), vec3.create(1, 2, 3))).toEqual({
      x: 3,
      y: 3,
      z: 3,
    });
    expect(vec3.scale(out, vec3.create(1, -2, 3), 2)).toEqual({ x: 2, y: -4, z: 6 });
  });

  it('scaleAndAdd computes a + b * s', () => {
    const out = vec3.create();
    expect(vec3.scaleAndAdd(out, vec3.create(1, 1, 1), vec3.create(2, 0, -1), 3)).toEqual({
      x: 7,
      y: 1,
      z: -2,
    });
  });

  it('dot and cross follow the right-hand rule (x × y = z)', () => {
    expect(vec3.dot(vec3.create(1, 2, 3), vec3.create(4, 5, 6))).toBe(32);
    const out = vec3.cross(vec3.create(), vec3.create(1, 0, 0), vec3.create(0, 1, 0));
    expect(out).toEqual({ x: 0, y: 0, z: 1 });
  });

  it('length and normalize', () => {
    expect(vec3.length(vec3.create(3, 4, 0))).toBe(5);
    const n = vec3.normalize(vec3.create(), vec3.create(0, 0, 8));
    expect(n).toEqual({ x: 0, y: 0, z: 1 });
    expect(close(vec3.length(n), 1)).toBe(true);
  });

  it('normalize of a zero vector is zero (no NaN)', () => {
    const n = vec3.normalize(vec3.create(), vec3.create(0, 0, 0));
    expect(n).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('lerp interpolates', () => {
    const out = vec3.lerp(vec3.create(), vec3.create(0, 0, 0), vec3.create(10, 20, 30), 0.5);
    expect(out).toEqual({ x: 5, y: 10, z: 15 });
  });
});
