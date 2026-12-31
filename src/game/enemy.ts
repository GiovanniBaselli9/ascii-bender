import { type Vec3, create as vec3Create } from '../engine/math/vec3';

export type EnemyState = 'idle' | 'chasing' | 'dead';

export interface Enemy {
  position: Vec3;
  velocity: Vec3;
  health: number;
  maxHealth: number;
  state: EnemyState;
}

export const ENEMY_SPEED       = 3.5;  // m/s
export const ENEMY_CHASE_RANGE = 14;   // m — start chasing below this distance
export const ENEMY_MAX_HEALTH  = 3;

export function createEnemy(x: number, z: number): Enemy {
  return {
    position: vec3Create(x, 0, z),
    velocity: vec3Create(),
    health:   ENEMY_MAX_HEALTH,
    maxHealth: ENEMY_MAX_HEALTH,
    state: 'idle',
  };
}

export function updateEnemy(enemy: Enemy, playerPos: Vec3, dt: number): void {
  if (enemy.state === 'dead') return;

  const dx   = playerPos.x - enemy.position.x;
  const dz   = playerPos.z - enemy.position.z;
  const dist = Math.hypot(dx, dz);

  enemy.state = dist < ENEMY_CHASE_RANGE ? 'chasing' : 'idle';

  if (enemy.state === 'chasing' && dist > 0.5) {
    const inv = ENEMY_SPEED / dist;
    enemy.velocity.x = dx * inv;
    enemy.velocity.z = dz * inv;
    enemy.position.x += enemy.velocity.x * dt;
    enemy.position.z += enemy.velocity.z * dt;
    enemy.position.y = 0;
  } else {
    enemy.velocity.x = 0;
    enemy.velocity.z = 0;
  }
}

/**
 * Spawn `3 + wave * 2` enemies (capped at 20) evenly around the arena ring.
 * Deterministic: same wave always produces the same layout.
 */
export function spawnWave(wave: number): Enemy[] {
  const count  = Math.min(3 + wave * 2, 20);
  const result: Enemy[] = [];
  for (let i = 0; i < count; i++) {
    const angle  = (i / count) * Math.PI * 2;
    const radius = 14 + (i % 3) * 2; // 14 / 16 / 18
    result.push(createEnemy(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  return result;
}
