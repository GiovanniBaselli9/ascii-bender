import { describe, it, expect } from 'vitest';
import {
  createProjectilePool, spawnProjectile, updateProjectiles,
  spawnExplosionBurst, MAX_PROJECTILES,
} from '../../src/game/projectile';
import { create as vec3 } from '../../src/engine/math/vec3';

describe('Projectile pool', () => {
  it('pool starts with all inactive slots', () => {
    const pool = createProjectilePool();
    expect(pool.length).toBe(MAX_PROJECTILES);
    expect(pool.every(p => !p.active)).toBe(true);
  });

  it('spawnProjectile activates a slot with correct power', () => {
    const pool = createProjectilePool();
    const origin = vec3(0, 1, 0);
    const dir    = vec3(0, 0, -1);
    spawnProjectile(pool, origin, dir, 'fire');
    const active = pool.filter(p => p.active);
    expect(active.length).toBe(1);
    expect(active[0]!.power).toBe('fire');
  });

  it('projectile moves in spawn direction', () => {
    const pool = createProjectilePool();
    spawnProjectile(pool, vec3(0, 1, 0), vec3(0, 0, -1), 'air');
    const p = pool.find(pr => pr.active)!;
    const z0 = p.position.z;
    updateProjectiles(pool, 0.1);
    expect(p.position.z).toBeLessThan(z0); // moved in -Z
  });

  it('projectile expires after maxAge', () => {
    const pool = createProjectilePool();
    spawnProjectile(pool, vec3(0, 10, 0), vec3(1, 0, 0), 'fire');
    const p = pool.find(pr => pr.active)!;
    // Run well past maxAge.
    updateProjectiles(pool, 10);
    expect(p.active).toBe(false);
  });

  it('projectile deactivates on ground hit (y <= 0)', () => {
    const pool = createProjectilePool();
    spawnProjectile(pool, vec3(0, 0.1, 0), vec3(0, -1, 0), 'earth');
    updateProjectiles(pool, 1);
    expect(pool.find(p => p.active)).toBeUndefined();
  });

  it('onImpact callback fires on expiry', () => {
    const pool = createProjectilePool();
    spawnProjectile(pool, vec3(0, 10, 0), vec3(1, 0, 0), 'fire');
    let impacted = false;
    updateProjectiles(pool, 10, () => { impacted = true; });
    expect(impacted).toBe(true);
  });

  it('explosion burst spawns 8 shards', () => {
    const pool = createProjectilePool();
    spawnExplosionBurst(pool, vec3(0, 0, 0));
    const active = pool.filter(p => p.active);
    expect(active.length).toBe(8);
    for (const p of active) {
      expect(p.power).toBe('explosion');
    }
  });

  it('pool silently drops spawn when full', () => {
    const pool = createProjectilePool();
    for (let i = 0; i < MAX_PROJECTILES + 10; i++) {
      spawnProjectile(pool, vec3(0, 1, 0), vec3(1, 0, 0), 'air');
    }
    expect(pool.filter(p => p.active).length).toBe(MAX_PROJECTILES);
  });
});
