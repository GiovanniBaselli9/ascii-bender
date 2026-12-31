import { describe, it, expect } from 'vitest';
import * as mat4 from '../../src/engine/math/mat4';
import * as vec3 from '../../src/engine/math/vec3';

const closeVec = (a: vec3.Vec3, x: number, y: number, z: number, eps = 1e-5): void => {
  expect(Math.abs(a.x - x)).toBeLessThan(eps);
  expect(Math.abs(a.y - y)).toBeLessThan(eps);
  expect(Math.abs(a.z - z)).toBeLessThan(eps);
};

describe('mat4', () => {
  it('identity leaves a point unchanged', () => {
    const m = mat4.create();
    closeVec(mat4.transformPoint(vec3.create(), m, vec3.create(2, -3, 4)), 2, -3, 4);
  });

  it('identity * m === m', () => {
    const m = mat4.fromTranslation(mat4.create(), vec3.create(1, 2, 3));
    const i = mat4.create();
    const out = mat4.multiply(mat4.create(), i, m);
    expect(Array.from(out)).toEqual(Array.from(m));
  });

  it('fromTranslation translates a point', () => {
    const m = mat4.fromTranslation(mat4.create(), vec3.create(10, -5, 2));
    closeVec(mat4.transformPoint(vec3.create(), m, vec3.create(1, 1, 1)), 11, -4, 3);
  });

  it('fromScaling scales a point', () => {
    const m = mat4.fromScaling(mat4.create(), vec3.create(2, 3, 4));
    closeVec(mat4.transformPoint(vec3.create(), m, vec3.create(1, 1, 1)), 2, 3, 4);
  });

  it('multiply composes transforms (translate after scale)', () => {
    // out = T * S  => scale first, then translate
    const t = mat4.fromTranslation(mat4.create(), vec3.create(1, 2, 3));
    const s = mat4.fromScaling(mat4.create(), vec3.create(2, 2, 2));
    const ts = mat4.multiply(mat4.create(), t, s);
    closeVec(mat4.transformPoint(vec3.create(), ts, vec3.create(1, 1, 1)), 3, 4, 5);
  });

  it('fromYRotation by 90° maps +x to -z', () => {
    const m = mat4.fromYRotation(mat4.create(), Math.PI / 2);
    closeVec(mat4.transformPoint(vec3.create(), m, vec3.create(1, 0, 0)), 0, 0, -1);
  });

  it('lookAt puts the eye at the origin and the target on -z', () => {
    const view = mat4.lookAt(
      mat4.create(),
      vec3.create(0, 0, 5),
      vec3.create(0, 0, 0),
      vec3.create(0, 1, 0),
    );
    // eye -> origin
    closeVec(mat4.transformPoint(vec3.create(), view, vec3.create(0, 0, 5)), 0, 0, 0);
    // target -> 5 units down -z
    closeVec(mat4.transformPoint(vec3.create(), view, vec3.create(0, 0, 0)), 0, 0, -5);
  });

  it('perspective keeps an on-axis point centered and in NDC z range', () => {
    const p = mat4.perspective(mat4.create(), Math.PI / 2, 1, 1, 100);
    const ndc = mat4.transformPoint(vec3.create(), p, vec3.create(0, 0, -10));
    expect(Math.abs(ndc.x)).toBeLessThan(1e-5);
    expect(Math.abs(ndc.y)).toBeLessThan(1e-5);
    expect(ndc.z).toBeGreaterThan(-1);
    expect(ndc.z).toBeLessThan(1);
  });

  it('perspective maps the near plane to NDC z = -1', () => {
    const p = mat4.perspective(mat4.create(), Math.PI / 2, 1, 1, 100);
    const ndc = mat4.transformPoint(vec3.create(), p, vec3.create(0, 0, -1));
    expect(Math.abs(ndc.z - -1)).toBeLessThan(1e-5);
  });
});
