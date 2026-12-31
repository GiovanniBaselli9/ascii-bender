import { type Vec3, create as vec3Create, set as vec3Set } from './math/vec3';
import { type Mat4, lookAt } from './math/mat4';

export interface OrbitCamera {
  target: Vec3;
  radius: number;
  yaw: number;   // radians, rotation around world Y
  pitch: number; // radians, elevation above the XZ plane
}

const PITCH_MIN = -Math.PI / 2 + 0.01;
const PITCH_MAX =  Math.PI / 2 - 0.01;

export function createOrbitCamera(
  target: Vec3 = vec3Create(0, 0, 0),
  radius = 15,
  yaw = 0,
  pitch = 0.3,
): OrbitCamera {
  return { target: { ...target }, radius, yaw, pitch };
}

export function rotate(cam: OrbitCamera, dYaw: number, dPitch: number): void {
  cam.yaw += dYaw;
  cam.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, cam.pitch + dPitch));
}

export function zoom(cam: OrbitCamera, delta: number): void {
  cam.radius = Math.max(1, cam.radius + delta);
}

/** Compute eye position from orbit parameters into `out`. */
export function getEye(out: Vec3, cam: OrbitCamera): Vec3 {
  const cosP = Math.cos(cam.pitch);
  return vec3Set(
    out,
    cam.target.x + cam.radius * cosP * Math.sin(cam.yaw),
    cam.target.y + cam.radius * Math.sin(cam.pitch),
    cam.target.z + cam.radius * cosP * Math.cos(cam.yaw),
  );
}

const _eye = vec3Create();
const _up  = vec3Create(0, 1, 0);

/** Write the view matrix into `out`. */
export function getViewMatrix(out: Mat4, cam: OrbitCamera): Mat4 {
  getEye(_eye, cam);
  return lookAt(out, _eye, cam.target, _up);
}
