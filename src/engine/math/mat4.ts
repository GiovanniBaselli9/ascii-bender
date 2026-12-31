/**
 * 4x4 matrix math, column-major (WebGL/gl-matrix convention): element at row
 * `r`, column `c` is stored at index `c * 4 + r`. Matrices are `Float32Array`
 * of length 16. All producing functions take an `out` to avoid per-frame
 * allocation. `multiply(out, a, b)` computes the transform that applies `b`
 * then `a` to a column vector (i.e. `a * b`).
 */

import type { Vec3 } from './vec3';

export type Mat4 = Float32Array;

export function create(): Mat4 {
  return identity(new Float32Array(16));
}

export function identity(out: Mat4): Mat4 {
  out[0] = 1; out[1] = 0; out[2] = 0; out[3] = 0;
  out[4] = 0; out[5] = 1; out[6] = 0; out[7] = 0;
  out[8] = 0; out[9] = 0; out[10] = 1; out[11] = 0;
  out[12] = 0; out[13] = 0; out[14] = 0; out[15] = 1;
  return out;
}

export function copy(out: Mat4, a: Mat4): Mat4 {
  out.set(a);
  return out;
}

/** out = a * b. Safe when out aliases a or b. */
export function multiply(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  const a00 = a[0]!, a01 = a[1]!, a02 = a[2]!, a03 = a[3]!;
  const a10 = a[4]!, a11 = a[5]!, a12 = a[6]!, a13 = a[7]!;
  const a20 = a[8]!, a21 = a[9]!, a22 = a[10]!, a23 = a[11]!;
  const a30 = a[12]!, a31 = a[13]!, a32 = a[14]!, a33 = a[15]!;

  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4]!;
    const b1 = b[col * 4 + 1]!;
    const b2 = b[col * 4 + 2]!;
    const b3 = b[col * 4 + 3]!;
    out[col * 4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[col * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[col * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[col * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  }
  return out;
}

export function fromTranslation(out: Mat4, v: Vec3): Mat4 {
  identity(out);
  out[12] = v.x;
  out[13] = v.y;
  out[14] = v.z;
  return out;
}

export function fromScaling(out: Mat4, v: Vec3): Mat4 {
  identity(out);
  out[0] = v.x;
  out[5] = v.y;
  out[10] = v.z;
  return out;
}

export function fromXRotation(out: Mat4, rad: number): Mat4 {
  const s = Math.sin(rad);
  const c = Math.cos(rad);
  identity(out);
  out[5] = c; out[6] = s;
  out[9] = -s; out[10] = c;
  return out;
}

export function fromYRotation(out: Mat4, rad: number): Mat4 {
  const s = Math.sin(rad);
  const c = Math.cos(rad);
  identity(out);
  out[0] = c; out[2] = -s;
  out[8] = s; out[10] = c;
  return out;
}

export function fromZRotation(out: Mat4, rad: number): Mat4 {
  const s = Math.sin(rad);
  const c = Math.cos(rad);
  identity(out);
  out[0] = c; out[1] = s;
  out[4] = -s; out[5] = c;
  return out;
}

/**
 * Perspective projection (right-handed, -z forward, NDC z in [-1, 1]).
 * `fovy` in radians. `far` may be Infinity.
 */
export function perspective(
  out: Mat4,
  fovy: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  const f = 1 / Math.tan(fovy / 2);
  out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
  out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
  out[8] = 0; out[9] = 0; out[11] = -1;
  out[12] = 0; out[13] = 0; out[15] = 0;
  if (far !== Infinity) {
    const nf = 1 / (near - far);
    out[10] = (far + near) * nf;
    out[14] = 2 * far * near * nf;
  } else {
    out[10] = -1;
    out[14] = -2 * near;
  }
  return out;
}

/** Right-handed view matrix looking from `eye` toward `center` with `up`. */
export function lookAt(out: Mat4, eye: Vec3, center: Vec3, up: Vec3): Mat4 {
  const EPS = 1e-6;
  if (
    Math.abs(eye.x - center.x) < EPS &&
    Math.abs(eye.y - center.y) < EPS &&
    Math.abs(eye.z - center.z) < EPS
  ) {
    return identity(out);
  }

  let z0 = eye.x - center.x;
  let z1 = eye.y - center.y;
  let z2 = eye.z - center.z;
  let len = 1 / Math.hypot(z0, z1, z2);
  z0 *= len; z1 *= len; z2 *= len;

  let x0 = up.y * z2 - up.z * z1;
  let x1 = up.z * z0 - up.x * z2;
  let x2 = up.x * z1 - up.y * z0;
  len = Math.hypot(x0, x1, x2);
  if (len === 0) {
    x0 = 0; x1 = 0; x2 = 0;
  } else {
    len = 1 / len;
    x0 *= len; x1 *= len; x2 *= len;
  }

  const y0 = z1 * x2 - z2 * x1;
  const y1 = z2 * x0 - z0 * x2;
  const y2 = z0 * x1 - z1 * x0;

  out[0] = x0; out[1] = y0; out[2] = z0; out[3] = 0;
  out[4] = x1; out[5] = y1; out[6] = z1; out[7] = 0;
  out[8] = x2; out[9] = y2; out[10] = z2; out[11] = 0;
  out[12] = -(x0 * eye.x + x1 * eye.y + x2 * eye.z);
  out[13] = -(y0 * eye.x + y1 * eye.y + y2 * eye.z);
  out[14] = -(z0 * eye.x + z1 * eye.y + z2 * eye.z);
  out[15] = 1;
  return out;
}

/** Transform a point (w = 1) and perform the perspective divide. */
export function transformPoint(out: Vec3, m: Mat4, p: Vec3): Vec3 {
  const x = p.x;
  const y = p.y;
  const z = p.z;
  let w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  if (w === 0) w = 1;
  out.x = (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w;
  out.y = (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w;
  out.z = (m[2]! * x + m[6]! * y + m[10]! * z + m[14]!) / w;
  return out;
}

/** Transform a direction (ignores translation, no divide). */
export function transformDirection(out: Vec3, m: Mat4, d: Vec3): Vec3 {
  const x = d.x;
  const y = d.y;
  const z = d.z;
  out.x = m[0]! * x + m[4]! * y + m[8]! * z;
  out.y = m[1]! * x + m[5]! * y + m[9]! * z;
  out.z = m[2]! * x + m[6]! * y + m[10]! * z;
  return out;
}
