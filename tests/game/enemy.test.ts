import { describe, it, expect } from 'vitest';
import {
  createEnemy, updateEnemy, spawnWave,
  ENEMY_CHASE_RANGE, ENEMY_MAX_HEALTH,
} from '../../src/game/enemy';
import { create as vec3 } from '../../src/engine/math/vec3';

describe('Enemy AI', () => {
  it('starts idle', () => {
    const e = createEnemy(0, 10);
    expect(e.state).toBe('idle');
    expect(e.health).toBe(ENEMY_MAX_HEALTH);
  });

  it('switches to chasing when player enters range', () => {
    const e = createEnemy(0, 10);
    const player = vec3(0, 0, 10 - ENEMY_CHASE_RANGE + 1); // just inside range
    updateEnemy(e, player, 1 / 60);
    expect(e.state).toBe('chasing');
  });

  it('stays idle when player is out of range', () => {
    const e = createEnemy(0, 0);
    const player = vec3(0, 0, ENEMY_CHASE_RANGE + 5);
    updateEnemy(e, player, 1 / 60);
    expect(e.state).toBe('idle');
  });

  it('moves toward player when chasing', () => {
    const e = createEnemy(0, 10);
    const player = vec3(0, 0, 0);
    const z0 = e.position.z;
    updateEnemy(e, player, 1 / 60);
    // Enemy should have moved toward player (z decreased)
    expect(e.position.z).toBeLessThan(z0);
  });

  it('stays at y=0 (ground) while chasing', () => {
    const e = createEnemy(5, 5);
    const player = vec3(0, 0, 0);
    updateEnemy(e, player, 0.5);
    expect(e.position.y).toBe(0);
  });

  it('dead enemies do not move', () => {
    const e = createEnemy(0, 5);
    e.state = 'dead';
    const x0 = e.position.x;
    updateEnemy(e, vec3(0, 0, 0), 1);
    expect(e.position.x).toBe(x0);
  });
});

describe('Wave spawning', () => {
  it('wave 1 spawns 5 enemies', () => {
    expect(spawnWave(1).length).toBe(5);
  });

  it('wave 2 spawns 7 enemies', () => {
    expect(spawnWave(2).length).toBe(7);
  });

  it('enemy count is capped at 20', () => {
    expect(spawnWave(100).length).toBe(20);
  });

  it('all enemies start alive at y=0', () => {
    const enemies = spawnWave(1);
    for (const e of enemies) {
      expect(e.state).toBe('idle');
      expect(e.position.y).toBe(0);
      expect(e.health).toBe(ENEMY_MAX_HEALTH);
    }
  });
});
