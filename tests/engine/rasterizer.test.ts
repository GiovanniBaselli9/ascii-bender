import { describe, it, expect } from 'vitest';
import { createFramebuffer, clearFramebuffer } from '../../src/engine/framebuffer';
import { renderScene } from '../../src/engine/rasterizer';
import { create as createMat4, perspective, multiply, lookAt, identity } from '../../src/engine/math/mat4';
import { create as vec3 } from '../../src/engine/math/vec3';
import type { Scene } from '../../src/engine/scene';
import { createBox } from '../../src/engine/mesh';

function makeViewProj() {
  const view = createMat4();
  lookAt(view, vec3(0, 0, 5), vec3(0, 0, 0), vec3(0, 1, 0));
  const proj = createMat4();
  perspective(proj, Math.PI / 3, 1, 0.1, 100);
  const vp = createMat4();
  multiply(vp, proj, view);
  return vp;
}

function makeFlatScene(modelZ: number): Scene {
  // A single box-face triangle at given depth, light from directly in front.
  const model = createMat4();
  identity(model);
  model[14] = modelZ; // translate on Z
  return {
    objects: [{ mesh: createBox(2, 2, 2), model, color: { r: 200, g: 100, b: 50 } }],
    light: { direction: vec3(0, 0, 1), intensity: 1, ambient: 0.1 },
  };
}

describe('Rasterizer', () => {
  it('renders at least one pixel for a box directly in front of camera', () => {
    const fb = createFramebuffer(80, 45);
    clearFramebuffer(fb);
    const vp = makeViewProj();
    const scene = makeFlatScene(0);
    renderScene(fb, scene, vp);
    const anyPixel = fb.chars.some(c => c > 0);
    expect(anyPixel).toBe(true);
  });

  it('z-buffer: nearer triangle wins regardless of draw order', () => {
    const fb = createFramebuffer(80, 45);
    const vp = makeViewProj();

    // Scene A: near box (z=0) drawn first, then far box (z=-2).
    const nearFirst: Scene = {
      objects: [
        { mesh: createBox(2, 2, 2), model: (() => { const m = createMat4(); identity(m); return m; })(), color: { r: 255, g: 0, b: 0 } },
        { mesh: createBox(2, 2, 2), model: (() => { const m = createMat4(); identity(m); m[14] = -2; return m; })(), color: { r: 0, g: 255, b: 0 } },
      ],
      light: { direction: vec3(0, 0, 1), intensity: 1, ambient: 0.5 },
    };

    // Scene B: far box (z=-2) drawn first, then near box (z=0).
    const farFirst: Scene = {
      objects: [
        { mesh: createBox(2, 2, 2), model: (() => { const m = createMat4(); identity(m); m[14] = -2; return m; })(), color: { r: 0, g: 255, b: 0 } },
        { mesh: createBox(2, 2, 2), model: (() => { const m = createMat4(); identity(m); return m; })(), color: { r: 255, g: 0, b: 0 } },
      ],
      light: { direction: vec3(0, 0, 1), intensity: 1, ambient: 0.5 },
    };

    clearFramebuffer(fb);
    renderScene(fb, nearFirst, vp);
    const rA = new Uint8Array(fb.r);
    const gA = new Uint8Array(fb.g);

    clearFramebuffer(fb);
    renderScene(fb, farFirst, vp);
    const rB = fb.r;
    const gB = fb.g;

    // Both orderings should produce the same result for every pixel.
    for (let i = 0; i < rA.length; i++) {
      expect(rB[i]).toBe(rA[i]);
      expect(gB[i]).toBe(gA[i]);
    }
  });

  it('z-buffer depth holds the nearer z value', () => {
    const fb = createFramebuffer(80, 45);
    clearFramebuffer(fb);
    const vp = makeViewProj();
    const scene = makeFlatScene(0);
    renderScene(fb, scene, vp);
    // After rendering, every written depth should be < Infinity.
    const written = Array.from(fb.depth).filter(d => d < Infinity);
    expect(written.length).toBeGreaterThan(0);
    // All written depths should be in NDC range [-1, 1].
    for (const d of written) {
      expect(d).toBeGreaterThanOrEqual(-1);
      expect(d).toBeLessThanOrEqual(1);
    }
  });
});
