/**
 * Triangle meshes. Positions and per-vertex normals are stored in flat typed
 * arrays (xyz triples); `indices` is a triangle list. Normals are authored
 * per-face (vertices are NOT shared between faces) so the rasterizer gets crisp
 * flat shading straight from the vertex normals.
 */

export interface Mesh {
  /** Vertex positions, 3 floats per vertex. */
  positions: Float32Array;
  /** Triangle-list indices into the vertex arrays. */
  indices: Uint32Array;
  /** Per-vertex normals, 3 floats per vertex (unit length). */
  normals: Float32Array;
}

export function vertexCount(mesh: Mesh): number {
  return mesh.positions.length / 3;
}

export function triangleCount(mesh: Mesh): number {
  return mesh.indices.length / 3;
}

interface FaceDef {
  normal: [number, number, number];
  // Four corners (CCW seen from outside), each a unit-cube corner in [-0.5, 0.5].
  corners: [number, number, number][];
}

const n = 0.5;

const BOX_FACES: FaceDef[] = [
  { normal: [1, 0, 0], corners: [[n, -n, n], [n, -n, -n], [n, n, -n], [n, n, n]] },
  { normal: [-1, 0, 0], corners: [[-n, -n, -n], [-n, -n, n], [-n, n, n], [-n, n, -n]] },
  { normal: [0, 1, 0], corners: [[-n, n, n], [n, n, n], [n, n, -n], [-n, n, -n]] },
  { normal: [0, -1, 0], corners: [[-n, -n, -n], [n, -n, -n], [n, -n, n], [-n, -n, n]] },
  { normal: [0, 0, 1], corners: [[-n, -n, n], [n, -n, n], [n, n, n], [-n, n, n]] },
  { normal: [0, 0, -1], corners: [[n, -n, -n], [-n, -n, -n], [-n, n, -n], [n, n, -n]] },
];

/** Axis-aligned box centered at the origin with the given dimensions. */
export function createBox(width = 1, height = 1, depth = 1): Mesh {
  const positions = new Float32Array(BOX_FACES.length * 4 * 3);
  const normals = new Float32Array(BOX_FACES.length * 4 * 3);
  const indices = new Uint32Array(BOX_FACES.length * 6);
  const sx = width;
  const sy = height;
  const sz = depth;

  let v = 0; // vertex index
  let pi = 0; // position/normal float cursor
  let ii = 0; // index cursor
  for (const face of BOX_FACES) {
    const base = v;
    for (const [cx, cy, cz] of face.corners) {
      positions[pi] = cx * sx;
      positions[pi + 1] = cy * sy;
      positions[pi + 2] = cz * sz;
      normals[pi] = face.normal[0];
      normals[pi + 1] = face.normal[1];
      normals[pi + 2] = face.normal[2];
      pi += 3;
      v += 1;
    }
    indices[ii] = base;
    indices[ii + 1] = base + 1;
    indices[ii + 2] = base + 2;
    indices[ii + 3] = base;
    indices[ii + 4] = base + 2;
    indices[ii + 5] = base + 3;
    ii += 6;
  }

  return { positions, indices, normals };
}

/**
 * Merge an array of meshes (each with a local-space offset) into a single Mesh.
 * Positions are pre-shifted by the offset; indices are rebased.
 */
export function mergeMeshes(
  parts: Array<{ mesh: Mesh; ox: number; oy: number; oz: number }>,
): Mesh {
  let totalVerts = 0;
  let totalTris  = 0;
  for (const p of parts) {
    totalVerts += p.mesh.positions.length / 3;
    totalTris  += p.mesh.indices.length / 3;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals   = new Float32Array(totalVerts * 3);
  const indices   = new Uint32Array(totalTris * 3);

  let vOff = 0; // vertex float offset
  let iOff = 0; // index cursor
  let base  = 0; // vertex base for index rebasing

  for (const { mesh, ox, oy, oz } of parts) {
    const vCount = mesh.positions.length / 3;
    for (let i = 0; i < mesh.positions.length; i += 3) {
      positions[vOff + i]     = mesh.positions[i]!     + ox;
      positions[vOff + i + 1] = mesh.positions[i + 1]! + oy;
      positions[vOff + i + 2] = mesh.positions[i + 2]! + oz;
      normals  [vOff + i]     = mesh.normals  [i]!;
      normals  [vOff + i + 1] = mesh.normals  [i + 1]!;
      normals  [vOff + i + 2] = mesh.normals  [i + 2]!;
    }
    for (let i = 0; i < mesh.indices.length; i++) {
      indices[iOff + i] = mesh.indices[i]! + base;
    }
    vOff += mesh.positions.length;
    iOff += mesh.indices.length;
    base += vCount;
  }

  return { positions, indices, normals };
}

/**
 * Simple low-poly humanoid mesh. Feet at y=0, top of head ~1.95 m.
 * All body parts merged into one mesh; apply translate+rotateY as model matrix.
 */
export function createHumanoidMesh(): Mesh {
  const parts: Array<{ mesh: Mesh; ox: number; oy: number; oz: number }> = [
    { mesh: createBox(0.50, 0.55, 0.40), ox:  0.00, oy: 1.675, oz: 0 }, // head
    { mesh: createBox(0.65, 0.75, 0.35), ox:  0.00, oy: 1.025, oz: 0 }, // torso
    { mesh: createBox(0.22, 0.65, 0.22), ox: -0.44, oy: 1.025, oz: 0 }, // L arm
    { mesh: createBox(0.22, 0.65, 0.22), ox:  0.44, oy: 1.025, oz: 0 }, // R arm
    { mesh: createBox(0.28, 0.80, 0.28), ox: -0.19, oy: 0.400, oz: 0 }, // L leg
    { mesh: createBox(0.28, 0.80, 0.28), ox:  0.19, oy: 0.400, oz: 0 }, // R leg
  ];
  return mergeMeshes(parts);
}

/** Flat quad in the XZ plane at y = 0, facing +y, centered at the origin. */
export function createPlane(width = 1, depth = 1): Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const positions = new Float32Array([
    -hw, 0, hd,
    hw, 0, hd,
    hw, 0, -hd,
    -hw, 0, -hd,
  ]);
  const normals = new Float32Array([
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
  ]);
  const indices = new Uint32Array([0, 1, 2, 0, 2, 3]);
  return { positions, indices, normals };
}
