import { describe, it, expect } from 'vitest';
import { create as createMat4, perspective, multiply } from '../../src/engine/math/mat4';
import { create as createVec3 } from '../../src/engine/math/vec3';
import { createOrbitCamera, getViewMatrix } from '../../src/engine/camera';

function projectPoint(x: number, y: number, z: number) {
  const cam = createOrbitCamera(createVec3(0, 0, 0), 10, 0, 0);
  const view = createMat4();
  getViewMatrix(view, cam);
  const proj = createMat4();
  perspective(proj, Math.PI / 3, 16 / 9, 0.1, 100);
  const vp = createMat4();
  multiply(vp, proj, view);

  // Manual transform
  const m = vp;
  const wx = m[0]! * x + m[4]! * y + m[8]!  * z + m[12]!;
  const wy = m[1]! * x + m[5]! * y + m[9]!  * z + m[13]!;
  const wz = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
  const ww = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  return { ndcX: wx / ww, ndcY: wy / ww, ndcZ: wz / ww, w: ww };
}

describe('Projection', () => {
  it('a point directly in front of the camera projects near NDC origin', () => {
    // Camera at (0,0,10) looking at origin; a point at origin should project center.
    const { ndcX, ndcY } = projectPoint(0, 0, 0);
    expect(Math.abs(ndcX)).toBeLessThan(0.1);
    expect(Math.abs(ndcY)).toBeLessThan(0.1);
  });

  it('a point to the right projects with positive NDC x', () => {
    const { ndcX } = projectPoint(3, 0, 0);
    expect(ndcX).toBeGreaterThan(0);
  });

  it('a point above projects with positive NDC y', () => {
    const { ndcY } = projectPoint(0, 3, 0);
    expect(ndcY).toBeGreaterThan(0);
  });

  it('a point behind the camera has w <= 0 (culled)', () => {
    // Camera at (0,0,10); a point at (0,0,20) is behind it.
    const { w } = projectPoint(0, 0, 20);
    expect(w).toBeLessThanOrEqual(0);
  });

  it('visible point NDC z is in [-1, 1]', () => {
    const { ndcZ } = projectPoint(0, 0, 0);
    expect(ndcZ).toBeGreaterThanOrEqual(-1);
    expect(ndcZ).toBeLessThanOrEqual(1);
  });
});
