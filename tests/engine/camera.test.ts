import { describe, it, expect } from 'vitest';
import { createOrbitCamera, getEye, rotate, zoom } from '../../src/engine/camera';
import { create as vec3 } from '../../src/engine/math/vec3';

describe('OrbitCamera', () => {
  it('eye position at yaw=0, pitch=0 is behind target on +Z axis', () => {
    const cam = createOrbitCamera(vec3(0, 0, 0), 10, 0, 0);
    const eye = vec3();
    getEye(eye, cam);
    expect(eye.x).toBeCloseTo(0, 5);
    expect(eye.y).toBeCloseTo(0, 5);
    expect(eye.z).toBeCloseTo(10, 5);
  });

  it('eye is at correct radius', () => {
    const cam = createOrbitCamera(vec3(0, 0, 0), 7, 0, 0);
    const eye = vec3();
    getEye(eye, cam);
    const dist = Math.hypot(eye.x - 0, eye.y - 0, eye.z - 0);
    expect(dist).toBeCloseTo(7, 4);
  });

  it('pitch clamps to just below ±π/2', () => {
    const cam = createOrbitCamera(vec3(0, 0, 0), 10, 0, 0);
    rotate(cam, 0, Math.PI); // try to go past top
    expect(cam.pitch).toBeLessThan(Math.PI / 2);
    rotate(cam, 0, -Math.PI * 2); // try to go past bottom
    expect(cam.pitch).toBeGreaterThan(-Math.PI / 2);
  });

  it('yaw at π/2 places eye on -X axis', () => {
    const cam = createOrbitCamera(vec3(0, 0, 0), 10, Math.PI / 2, 0);
    const eye = vec3();
    getEye(eye, cam);
    expect(eye.x).toBeCloseTo(10, 4);
    expect(eye.z).toBeCloseTo(0, 4);
  });

  it('zoom clamps to minimum of 1', () => {
    const cam = createOrbitCamera(vec3(0, 0, 0), 2, 0, 0);
    zoom(cam, -100);
    expect(cam.radius).toBe(1);
  });
});
