import { describe, it, expect } from 'vitest';
import { createBox, createPlane, createHumanoidMesh, vertexCount, triangleCount } from '../../src/engine/mesh';

describe('mesh primitives', () => {
  it('box has 24 vertices and 12 triangles', () => {
    const box = createBox(2, 2, 2);
    expect(vertexCount(box)).toBe(24);
    expect(triangleCount(box)).toBe(12);
    expect(box.indices.length).toBe(36);
  });

  it('box vertices respect the requested dimensions', () => {
    const box = createBox(4, 2, 6);
    let maxX = 0;
    let maxY = 0;
    let maxZ = 0;
    for (let i = 0; i < box.positions.length; i += 3) {
      maxX = Math.max(maxX, Math.abs(box.positions[i]!));
      maxY = Math.max(maxY, Math.abs(box.positions[i + 1]!));
      maxZ = Math.max(maxZ, Math.abs(box.positions[i + 2]!));
    }
    expect(maxX).toBeCloseTo(2);
    expect(maxY).toBeCloseTo(1);
    expect(maxZ).toBeCloseTo(3);
  });

  it('all box normals are unit length', () => {
    const box = createBox();
    for (let i = 0; i < box.normals.length; i += 3) {
      const len = Math.hypot(box.normals[i]!, box.normals[i + 1]!, box.normals[i + 2]!);
      expect(len).toBeCloseTo(1);
    }
  });

  it('humanoid mesh has correct vertex count (6 boxes × 24 verts)', () => {
    const h = createHumanoidMesh();
    expect(vertexCount(h)).toBe(6 * 24); // 144
    expect(triangleCount(h)).toBe(6 * 12); // 72
  });

  it('humanoid mesh feet at y≥0, head top near 1.9 m', () => {
    const h = createHumanoidMesh();
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < h.positions.length; i += 3) {
      minY = Math.min(minY, h.positions[i]!);
      maxY = Math.max(maxY, h.positions[i]!);
    }
    expect(minY).toBeGreaterThanOrEqual(-0.001); // feet at or above y=0
    expect(maxY).toBeGreaterThan(1.8);            // top of head > 1.8 m
  });

  it('plane is 4 vertices / 2 triangles facing +y', () => {
    const plane = createPlane(10, 10);
    expect(vertexCount(plane)).toBe(4);
    expect(triangleCount(plane)).toBe(2);
    for (let i = 0; i < plane.normals.length; i += 3) {
      expect(plane.normals[i]).toBe(0);
      expect(plane.normals[i + 1]).toBe(1);
      expect(plane.normals[i + 2]).toBe(0);
    }
  });
});
