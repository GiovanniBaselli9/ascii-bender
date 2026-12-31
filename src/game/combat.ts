import type { Projectile } from './projectile';
import type { Enemy } from './enemy';
import { type WorldTile, applyPowerToTile } from './world';

/** Radius (m) within which a projectile hits an enemy. */
export const HIT_RADIUS = 1.5;

/**
 * Check all active projectiles against all living enemies.
 * Each projectile can hit at most one enemy; deactivates on hit.
 * Returns the number of enemy kills this call.
 */
export function resolveProjectileHits(
  projectiles: Projectile[],
  enemies: Enemy[],
): number {
  let kills = 0;
  const r2 = HIT_RADIUS * HIT_RADIUS;

  for (const p of projectiles) {
    if (!p.active) continue;
    for (const e of enemies) {
      if (e.state === 'dead') continue;
      const dx = e.position.x - p.position.x;
      const dy = e.position.y - p.position.y;
      const dz = e.position.z - p.position.z;
      if (dx * dx + dy * dy + dz * dz <= r2) {
        p.active = false;
        e.health--;
        if (e.health <= 0) {
          e.state = 'dead';
          kills++;
        }
        break; // one projectile hits one enemy
      }
    }
  }
  return kills;
}

/**
 * For each active projectile near the ground (y ≤ 0.5), find the closest
 * world tile within 2 m and apply the projectile's power to it.
 */
export function resolveTerrainHits(
  projectiles: Projectile[],
  tiles: WorldTile[],
): void {
  for (const p of projectiles) {
    if (!p.active || p.position.y > 0.5) continue;
    let best: WorldTile | null = null;
    let bestD = 4; // 2 m radius → dist² threshold = 4
    for (const t of tiles) {
      const dx = p.position.x - t.x;
      const dz = p.position.z - t.z;
      const d  = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = t; }
    }
    if (best) {
      applyPowerToTile(best, p.power);
      p.active = false;
    }
  }
}
