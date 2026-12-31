/**
 * Software triangle rasterizer — the hot render path.
 * Zero per-frame allocations: all scratch buffers are preallocated at module
 * load. `renderScene` transforms vertices, culls, rasterizes with an edge-
 * function test, z-buffers, and writes flat-Lambert-shaded ASCII ramp indices
 * plus RGB color into the framebuffer.
 */

import { multiply, type Mat4 } from './math/mat4';
import type { Framebuffer } from './framebuffer';
import type { Scene } from './scene';

// Module-level scratch — allocated once, reused every frame.
const MAX_VERTS = 4096;
const _clipVerts = new Float32Array(MAX_VERTS * 4); // x,y,z,w per vertex
const _mvp = new Float32Array(16);

/** Signed 2-D edge function (positive when (cx,cy) is to the left of a→b). */
function edge(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

/**
 * Render every object in `scene` into `fb` using the combined view-projection
 * matrix `viewProj`. Assumes `fb` has already been cleared this frame.
 */
export function renderScene(fb: Framebuffer, scene: Scene, viewProj: Mat4): void {
  const { width: W, height: H, chars, r, g, b, depth } = fb;

  // Normalize light direction once per frame.
  const ld = scene.light.direction;
  const ll = Math.hypot(ld.x, ld.y, ld.z);
  const ldx = ll > 0 ? -ld.x / ll : 0;
  const ldy = ll > 0 ? -ld.y / ll : 0;
  const ldz = ll > 0 ? -ld.z / ll : 0;
  const intensity = scene.light.intensity;
  const ambient = scene.light.ambient;

  for (const obj of scene.objects) {
    const { mesh, model, color: col } = obj;

    // MVP = viewProj * model
    multiply(_mvp, viewProj, model);

    const { positions, indices, normals } = mesh;
    const nVerts = (positions.length / 3) | 0;

    // Transform all vertices to clip space (MVP * [px,py,pz,1]).
    for (let v = 0; v < nVerts; v++) {
      const px = positions[v * 3]!;
      const py = positions[v * 3 + 1]!;
      const pz = positions[v * 3 + 2]!;
      _clipVerts[v * 4]     = _mvp[0]! * px + _mvp[4]! * py + _mvp[8]!  * pz + _mvp[12]!;
      _clipVerts[v * 4 + 1] = _mvp[1]! * px + _mvp[5]! * py + _mvp[9]!  * pz + _mvp[13]!;
      _clipVerts[v * 4 + 2] = _mvp[2]! * px + _mvp[6]! * py + _mvp[10]! * pz + _mvp[14]!;
      _clipVerts[v * 4 + 3] = _mvp[3]! * px + _mvp[7]! * py + _mvp[11]! * pz + _mvp[15]!;
    }

    // Model's upper-left 3×3 for flat normal transform (OK for axis-aligned normals).
    const m0 = model[0]!, m1 = model[1]!, m2 = model[2]!;
    const m4 = model[4]!, m5 = model[5]!, m6 = model[6]!;
    const m8 = model[8]!, m9 = model[9]!, m10 = model[10]!;

    const nTris = (indices.length / 3) | 0;

    for (let t = 0; t < nTris; t++) {
      const i0 = indices[t * 3]!;
      const i1 = indices[t * 3 + 1]!;
      const i2 = indices[t * 3 + 2]!;

      const cx0 = _clipVerts[i0 * 4]!, cy0 = _clipVerts[i0 * 4 + 1]!,
            cz0 = _clipVerts[i0 * 4 + 2]!, w0  = _clipVerts[i0 * 4 + 3]!;
      const cx1 = _clipVerts[i1 * 4]!, cy1 = _clipVerts[i1 * 4 + 1]!,
            cz1 = _clipVerts[i1 * 4 + 2]!, w1  = _clipVerts[i1 * 4 + 3]!;
      const cx2 = _clipVerts[i2 * 4]!, cy2 = _clipVerts[i2 * 4 + 1]!,
            cz2 = _clipVerts[i2 * 4 + 2]!, w2  = _clipVerts[i2 * 4 + 3]!;

      // Skip triangles behind the near plane.
      if (w0 <= 0 || w1 <= 0 || w2 <= 0) continue;

      // Perspective divide → NDC.
      const nx0 = cx0 / w0, ny0 = cy0 / w0, nz0 = cz0 / w0;
      const nx1 = cx1 / w1, ny1 = cy1 / w1, nz1 = cz1 / w1;
      const nx2 = cx2 / w2, ny2 = cy2 / w2, nz2 = cz2 / w2;

      // Trivial frustum cull (whole triangle outside one plane).
      if (nx0 < -1 && nx1 < -1 && nx2 < -1) continue;
      if (nx0 >  1 && nx1 >  1 && nx2 >  1) continue;
      if (ny0 < -1 && ny1 < -1 && ny2 < -1) continue;
      if (ny0 >  1 && ny1 >  1 && ny2 >  1) continue;
      if (nz0 >  1 && nz1 >  1 && nz2 >  1) continue;

      // NDC → screen (y flipped: NDC +y is up, screen +y is down).
      const sx0 = (nx0 * 0.5 + 0.5) * W;
      const sy0 = (ny0 * -0.5 + 0.5) * H;
      const sx1 = (nx1 * 0.5 + 0.5) * W;
      const sy1 = (ny1 * -0.5 + 0.5) * H;
      const sx2 = (nx2 * 0.5 + 0.5) * W;
      const sy2 = (ny2 * -0.5 + 0.5) * H;

      // Signed triangle area (edge function over all three vertices).
      const area = edge(sx0, sy0, sx1, sy1, sx2, sy2);
      if (area <= 0) continue; // back-face or degenerate
      const invArea = 1 / area;

      // Flat Lambert shading: transform precomputed face normal to world space.
      const fnx = normals[t * 3]!;
      const fny = normals[t * 3 + 1]!;
      const fnz = normals[t * 3 + 2]!;
      let wnx = m0 * fnx + m4 * fny + m8 * fnz;
      let wny = m1 * fnx + m5 * fny + m9 * fnz;
      let wnz = m2 * fnx + m6 * fny + m10 * fnz;
      const wl = Math.hypot(wnx, wny, wnz);
      if (wl > 0) { const inv = 1 / wl; wnx *= inv; wny *= inv; wnz *= inv; }

      const lambert = wnx * ldx + wny * ldy + wnz * ldz;
      const lum = Math.min(1, ambient + intensity * Math.max(0, lambert));
      const rampIdx = Math.min(9, Math.round(lum * 9)) | 0;

      // Bounding box clamped to framebuffer.
      const bx0 = Math.max(0,     Math.ceil( Math.min(sx0, sx1, sx2)));
      const bx1 = Math.min(W - 1, Math.floor(Math.max(sx0, sx1, sx2)));
      const by0 = Math.max(0,     Math.ceil( Math.min(sy0, sy1, sy2)));
      const by1 = Math.min(H - 1, Math.floor(Math.max(sy0, sy1, sy2)));

      for (let py = by0; py <= by1; py++) {
        for (let px = bx0; px <= bx1; px++) {
          const pcx = px + 0.5;
          const pcy = py + 0.5;

          const e0 = edge(sx1, sy1, sx2, sy2, pcx, pcy);
          const e1 = edge(sx2, sy2, sx0, sy0, pcx, pcy);
          const e2 = edge(sx0, sy0, sx1, sy1, pcx, pcy);
          if (e0 < 0 || e1 < 0 || e2 < 0) continue;

          // Barycentric z-interpolation.
          const b0 = e0 * invArea;
          const b1 = e1 * invArea;
          const b2 = e2 * invArea;
          const dz = b0 * nz0 + b1 * nz1 + b2 * nz2;

          const idx = py * W + px;
          if (dz >= depth[idx]!) continue;

          depth[idx] = dz;
          chars[idx] = rampIdx;
          r[idx] = col.r;
          g[idx] = col.g;
          b[idx] = col.b;
        }
      }
    }
  }
}
