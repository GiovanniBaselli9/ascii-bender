/**
 * Scene description: a list of objects (mesh + model transform + base color) and
 * a single directional light. The scene is pure data; the rasterizer consumes
 * it. `createTestArena()` builds the S2 demo/bench scene.
 */

import * as mat4 from './math/mat4';
import * as vec3 from './math/vec3';
import { createBox, createPlane, type Mesh } from './mesh';

/** 0–255 per channel. */
export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface SceneObject {
  mesh: Mesh;
  model: mat4.Mat4;
  color: RGB;
}

export interface DirectionalLight {
  /** Direction the light travels (will be normalized on use). */
  direction: vec3.Vec3;
  intensity: number;
  ambient: number;
}

export interface Scene {
  objects: SceneObject[];
  light: DirectionalLight;
}

/** model = translate(position) * scale(size), reused helper. */
function makeModel(position: vec3.Vec3, size: vec3.Vec3): mat4.Mat4 {
  const t = mat4.fromTranslation(mat4.create(), position);
  const s = mat4.fromScaling(mat4.create(), size);
  return mat4.multiply(mat4.create(), t, s);
}

/**
 * A simple lit arena: a ground plane plus a ring of boxes and a few tall
 * pillars. Deterministic (no randomness) so the bench is reproducible.
 */
export function createTestArena(): Scene {
  const box = createBox(1, 1, 1);
  const objects: SceneObject[] = [];

  // Ground.
  objects.push({
    mesh: createPlane(40, 40),
    model: mat4.create(),
    color: { r: 90, g: 110, b: 70 },
  });

  // Ring of cubes.
  const ringCount = 8;
  const ringRadius = 9;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    objects.push({
      mesh: box,
      model: makeModel(
        vec3.create(Math.cos(a) * ringRadius, 1, Math.sin(a) * ringRadius),
        vec3.create(2, 2, 2),
      ),
      color: { r: 180, g: 140, b: 90 },
    });
  }

  // Four tall pillars nearer the center.
  const pillarPositions: vec3.Vec3[] = [
    vec3.create(4, 3, 4),
    vec3.create(-4, 3, 4),
    vec3.create(4, 3, -4),
    vec3.create(-4, 3, -4),
  ];
  for (const p of pillarPositions) {
    objects.push({
      mesh: box,
      model: makeModel(p, vec3.create(1.4, 6, 1.4)),
      color: { r: 150, g: 150, b: 165 },
    });
  }

  // A central block.
  objects.push({
    mesh: box,
    model: makeModel(vec3.create(0, 1.5, 0), vec3.create(3, 3, 3)),
    color: { r: 200, g: 120, b: 110 },
  });

  return {
    objects,
    light: {
      direction: vec3.create(-0.5, -1, -0.35),
      intensity: 1,
      ambient: 0.18,
    },
  };
}
