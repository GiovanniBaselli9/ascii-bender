import type { Projectile } from './projectile';
import type { Enemy } from './enemy';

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
