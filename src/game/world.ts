import * as mat4 from '../engine/math/mat4';
import * as vec3 from '../engine/math/vec3';
import { createBox, createPlane } from '../engine/mesh';
import { type Scene, type SceneObject, type RGB } from '../engine/scene';
import { type Power } from './element';

export type TileType  = 'grass' | 'water' | 'rock';
export type TileState = 'normal' | 'frozen' | 'burning' | 'muddy';

export interface WorldTile {
  x: number; z: number;
  type:     TileType;
  state:    TileState;
  sceneObj: SceneObject;
}

export interface WorldData {
  scene: Scene;
  tiles: WorldTile[];
}

// --- helpers -----------------------------------------------------------

function makeModel(
  x: number, y: number, z: number,
  sx = 1, sy = 1, sz = 1,
): mat4.Mat4 {
  const t = mat4.fromTranslation(mat4.create(), vec3.create(x, y, z));
  const s = mat4.fromScaling(mat4.create(), vec3.create(sx, sy, sz));
  return mat4.multiply(mat4.create(), t, s);
}

function obj(
  mesh: ReturnType<typeof createBox>,
  x: number, y: number, z: number,
  sx: number, sy: number, sz: number,
  r: number, g: number, b: number,
): SceneObject {
  return { mesh, model: makeModel(x, y, z, sx, sy, sz), color: { r, g, b } };
}

// --- world creation ----------------------------------------------------

export function createWorld(): WorldData {
  const objects: SceneObject[] = [];
  const tiles: WorldTile[] = [];
  const box   = createBox(1, 1, 1);
  const tile2 = createPlane(2, 2);

  // Ground plane.
  objects.push(obj(createPlane(200, 200), 0, 0, 0, 1, 1, 1, 80, 110, 55));

  // === Lake zone (centre ~30, 20) ===
  // 6 × 5 grid of 2×2 m tiles, water surface slightly below ground (y = -0.05)
  const LAKE_OX = 30, LAKE_OZ = 20;
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 5; row++) {
      const wx = LAKE_OX + (col - 2.5) * 2;
      const wz = LAKE_OZ + (row - 2.0) * 2;
      const color: RGB = { r: 50, g: 100, b: 200 };
      const sceneObj: SceneObject = {
        mesh:  tile2,
        model: makeModel(wx, -0.05, wz),
        color,
      };
      objects.push(sceneObj);
      tiles.push({ x: wx, z: wz, type: 'water', state: 'normal', sceneObj });
    }
  }

  // Lake shore rocks.
  objects.push(obj(box, LAKE_OX - 7,  0.6, LAKE_OZ - 2, 1.5, 1.2, 1.5, 130, 125, 120));
  objects.push(obj(box, LAKE_OX + 7,  0.5, LAKE_OZ + 1, 1.2, 1.0, 1.0, 130, 125, 120));
  objects.push(obj(box, LAKE_OX + 1,  0.4, LAKE_OZ + 6, 1.0, 0.8, 1.2, 140, 135, 130));

  // === Rock ridge (around −28, −18) ===
  const ROCKS: Array<[number, number, number, number, number, number]> = [
    [-28, 1.5, -18, 2.0, 3.0, 2.0],
    [-32, 1.0, -15, 1.5, 2.0, 1.5],
    [-24, 2.0, -20, 2.5, 4.0, 2.0],
    [-26, 0.8, -13, 1.0, 1.6, 1.0],
    [-30, 1.2, -22, 1.8, 2.4, 2.2],
    [-22, 0.6, -16, 1.2, 1.2, 1.2],
    [-34, 1.8, -19, 2.2, 3.5, 1.8],
    [-20, 1.0, -24, 1.5, 2.0, 1.5],
  ];
  for (const [x, y, z, sx, sy, sz] of ROCKS) {
    objects.push(obj(box, x, y, z, sx, sy, sz, 120, 115, 110));
  }

  // === Trees (thin trunks + flat tops) ===
  const TREES: Array<[number, number]> = [
    [10, 15], [-12, 8], [5, -20], [-18, 25], [22, -10],
    [35, -15], [-5, 35], [15, 30], [-25, 5], [42, 25],
    [-10, -30], [28, 10], [-35, -10], [18, -28], [-8, 18],
  ];
  for (const [tx, tz] of TREES) {
    // Trunk.
    objects.push(obj(box, tx, 2.0, tz, 0.4, 4.0, 0.4, 100, 70, 40));
    // Canopy (flat wide box).
    objects.push(obj(box, tx, 4.5, tz, 2.5, 1.0, 2.5, 50, 130, 50));
  }

  // === Grass tufts / low detail objects ===
  const TUFTS: Array<[number, number]> = [
    [3, 8], [-7, -5], [15, 5], [-3, 22], [8, -12],
    [-15, -18], [25, -5], [-20, 15], [12, 25], [-30, 2],
    [40, 8], [5, -35], [-12, -25], [20, 18], [-8, -8],
    [33, -20], [-22, 30], [7, 40], [-35, 20], [18, -18],
  ];
  for (const [tx, tz] of TUFTS) {
    objects.push(obj(box, tx, 0.15, tz, 1.2, 0.3, 1.2, 70, 120, 45));
  }

  return {
    scene: {
      objects,
      light: {
        direction: vec3.create(-0.5, -1.0, -0.35),
        intensity: 1.0,
        ambient:   0.20,
      },
    },
    tiles,
  };
}

// --- reactive tiles ----------------------------------------------------

const TILE_COLORS: Record<TileState, RGB> = {
  normal:  { r:  50, g: 100, b: 200 }, // blue water (default; grass overridden)
  frozen:  { r: 200, g: 240, b: 255 }, // cyan-white ice
  burning: { r: 255, g: 100, b:  20 }, // orange fire
  muddy:   { r: 100, g:  80, b:  40 }, // brown mud
};

export function applyPowerToTile(tile: WorldTile, power: Power): void {
  if (tile.type === 'water') {
    if (power === 'ice' || power === 'water' || power === 'air') {
      tile.state = 'frozen';
      tile.sceneObj.color = { ...TILE_COLORS.frozen };
    } else if (power === 'fire' && tile.state === 'frozen') {
      tile.state = 'normal';
      tile.sceneObj.color = { ...TILE_COLORS.normal };
    }
  } else if (tile.type === 'grass') {
    if (power === 'fire') {
      tile.state = 'burning';
      tile.sceneObj.color = { ...TILE_COLORS.burning };
    } else if (power === 'mud') {
      tile.state = 'muddy';
      tile.sceneObj.color = { ...TILE_COLORS.muddy };
    }
  }
}

export function tileAt(
  tiles: WorldTile[],
  wx: number,
  wz: number,
): WorldTile | null {
  let best: WorldTile | null = null;
  let bestD = Infinity;
  for (const t of tiles) {
    const dx = wx - t.x;
    const dz = wz - t.z;
    const d  = dx * dx + dz * dz;
    if (d < bestD) { bestD = d; best = t; }
  }
  return bestD <= 4 ? best : null; // within 2 m of tile centre
}
