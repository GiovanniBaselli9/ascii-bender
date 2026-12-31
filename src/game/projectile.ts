/**
 * Zero-allocation projectile pool. `MAX_PROJECTILES` slots preallocated;
 * inactive ones are reused. Projectiles travel in a straight line and expire
 * after `maxAge` seconds or when they hit ground (y ≤ 0).
 */

import { type Vec3, create as vec3Create, set as vec3Set } from '../engine/math/vec3';
import { type Power, POWER_SPEED, POWER_MAX_AGE } from './element';

export interface Projectile {
  position: Vec3;
  velocity: Vec3;
  power: Power;
  age: number;
  maxAge: number;
  active: boolean;
}

export const MAX_PROJECTILES = 64;

export function createProjectilePool(): Projectile[] {
  const pool: Projectile[] = [];
  for (let i = 0; i < MAX_PROJECTILES; i++) {
    pool.push({
      position: vec3Create(),
      velocity: vec3Create(),
      power: 'fire',
      age: 0,
      maxAge: 1,
      active: false,
    });
  }
  return pool;
}

/**
 * Spawn a projectile from `origin` going in `dir` (unit vector) for the given
 * `power`. Reuses the first inactive slot; silently drops if the pool is full.
 */
export function spawnProjectile(
  pool: Projectile[],
  origin: Vec3,
  dir: Vec3,
  power: Power,
): void {
  const slot = pool.find(p => !p.active);
  if (!slot) return;

  const speed = POWER_SPEED[power];
  vec3Set(slot.position, origin.x + dir.x * 0.8, origin.y + 0.6, origin.z + dir.z * 0.8);
  vec3Set(slot.velocity, dir.x * speed, dir.y * speed, dir.z * speed);
  slot.power  = power;
  slot.age    = 0;
  slot.maxAge = POWER_MAX_AGE[power];
  slot.active = true;
}

/**
 * Advance all active projectiles by `dt` seconds.
 * Calls `onImpact(p)` when a projectile expires or hits the ground (y ≤ 0).
 */
export function updateProjectiles(
  pool: Projectile[],
  dt: number,
  onImpact?: (p: Projectile) => void,
): void {
  for (const p of pool) {
    if (!p.active) continue;

    p.position.x += p.velocity.x * dt;
    p.position.y += p.velocity.y * dt;
    p.position.z += p.velocity.z * dt;
    p.age += dt;

    const expired = p.age >= p.maxAge || p.position.y <= 0;
    if (expired) {
      onImpact?.(p);
      p.active = false;
    }
  }
}

/**
 * Spawn 8 outward burst shards at `origin` (used for explosion impact).
 */
export function spawnExplosionBurst(pool: Projectile[], origin: Vec3): void {
  const count = 8;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const dir = vec3Create(Math.cos(angle), 0.3, Math.sin(angle));
    const len = Math.hypot(dir.x, dir.y, dir.z);
    dir.x /= len; dir.y /= len; dir.z /= len;
    spawnProjectile(pool, origin, dir, 'explosion');
  }
}
