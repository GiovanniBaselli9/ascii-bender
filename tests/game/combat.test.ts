import { describe, it, expect } from 'vitest';
import { resolveProjectileHits, resolveTerrainHits, HIT_RADIUS } from '../../src/game/combat';
import { createProjectilePool, spawnProjectile } from '../../src/game/projectile';
import { createEnemy } from '../../src/game/enemy';
import { create as vec3 } from '../../src/engine/math/vec3';
import { createWorld } from '../../src/game/world';

function makeHitProjectile(ex: number, ez: number) {
  const pool = createProjectilePool();
  // Spawn projectile right at enemy position
  spawnProjectile(pool, vec3(ex, 0, ez), vec3(1, 0, 0), 'fire');
  // Move it to exactly the enemy position
  const p = pool.find(pr => pr.active)!;
  p.position.x = ex; p.position.y = 0; p.position.z = ez;
  return pool;
}

describe('Combat — projectile hits', () => {
  it('projectile within hit radius damages enemy', () => {
    const pool  = makeHitProjectile(0, 0);
    const enemy = createEnemy(HIT_RADIUS * 0.5, 0); // well inside radius
    const kills = resolveProjectileHits(pool, [enemy]);
    expect(enemy.health).toBe(2); // 3 - 1
    expect(kills).toBe(0);        // still alive
  });

  it('projectile outside hit radius does not damage', () => {
    const pool  = makeHitProjectile(0, 0);
    const enemy = createEnemy(HIT_RADIUS * 2, 0); // outside radius
    resolveProjectileHits(pool, [enemy]);
    expect(enemy.health).toBe(3);
  });

  it('enemy dies at 0 health, kill counted', () => {
    const enemy = createEnemy(0, 0);
    enemy.health = 1;
    const pool  = makeHitProjectile(0, 0);
    const kills = resolveProjectileHits(pool, [enemy]);
    expect(enemy.state).toBe('dead');
    expect(kills).toBe(1);
  });

  it('projectile deactivates after hit', () => {
    const pool  = makeHitProjectile(0, 0);
    const enemy = createEnemy(0, 0);
    resolveProjectileHits(pool, [enemy]);
    expect(pool.filter(p => p.active).length).toBe(0);
  });

  it('dead enemy is not hit', () => {
    const pool  = makeHitProjectile(0, 0);
    const enemy = createEnemy(0, 0);
    enemy.state = 'dead';
    resolveProjectileHits(pool, [enemy]);
    expect(enemy.health).toBe(3); // unchanged
  });

  it('one projectile hits only one enemy', () => {
    const pool = makeHitProjectile(0, 0);
    const e1   = createEnemy(0, 0);
    const e2   = createEnemy(0.1, 0); // also in range
    resolveProjectileHits(pool, [e1, e2]);
    // Only one should be hit (the first one found)
    const totalHits = (3 - e1.health) + (3 - e2.health);
    expect(totalHits).toBe(1);
  });
});

describe('Combat — terrain hits', () => {
  it('low projectile near water tile freezes it', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    const pool  = createProjectilePool();
    // Spawn at tile position, ground level
    spawnProjectile(pool, vec3(water.x, 0, water.z), vec3(0, 0, 1), 'ice');
    const p = pool.find(pr => pr.active)!;
    p.position.y = 0; // at ground
    resolveTerrainHits(pool, tiles);
    expect(water.state).toBe('frozen');
    expect(p.active).toBe(false);
  });

  it('high projectile does not trigger terrain hit', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    const pool  = createProjectilePool();
    spawnProjectile(pool, vec3(water.x, 5, water.z), vec3(0, 0, 1), 'ice');
    resolveTerrainHits(pool, tiles);
    expect(water.state).toBe('normal'); // unchanged
  });
});
