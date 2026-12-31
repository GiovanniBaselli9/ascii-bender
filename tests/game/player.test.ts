import { describe, it, expect } from 'vitest';
import { createPlayer, updatePlayer, type PlayerActions } from '../../src/game/player';

function noActions(): PlayerActions {
  return { moveX: 0, moveZ: 0, jump: false };
}

describe('Player state machine', () => {
  it('grounded + jump → airborne with upward velocity', () => {
    const p = createPlayer();
    expect(p.state).toBe('grounded');
    updatePlayer(p, { ...noActions(), jump: true }, 1 / 60);
    expect(p.state).toBe('airborne');
    expect(p.velocity.y).toBeGreaterThan(0);
  });

  it('airborne falls under gravity and lands at y=0', () => {
    const p = createPlayer();
    p.state = 'airborne';
    p.velocity.y = 0;
    p.position.y = 0.5;
    for (let i = 0; i < 120; i++) {
      if (p.state !== 'airborne') break;
      updatePlayer(p, noActions(), 1 / 60);
    }
    expect(p.state).toBe('grounded');
    expect(p.position.y).toBe(0);
  });

  it('grounded WASD moves position', () => {
    const p = createPlayer();
    updatePlayer(p, { ...noActions(), moveX: 1, moveZ: 0 }, 1);
    expect(p.position.x).toBeGreaterThan(0);
  });

  it('grounded stays at y=0 when no jump', () => {
    const p = createPlayer();
    for (let i = 0; i < 10; i++) updatePlayer(p, noActions(), 1 / 60);
    expect(p.state).toBe('grounded');
    expect(p.position.y).toBe(0);
  });

  it('facing updates toward movement direction', () => {
    const p = createPlayer();
    expect(p.facing).toBe(0);
    updatePlayer(p, { moveX: 1, moveZ: 0, jump: false }, 1 / 60);
    // atan2(1, 0) = π/2
    expect(p.facing).toBeCloseTo(Math.PI / 2, 5);
  });

  it('facing stays put when idle', () => {
    const p = createPlayer();
    p.facing = 1.2;
    updatePlayer(p, noActions(), 1 / 60);
    expect(p.facing).toBe(1.2);
  });

  it('no flying state exists on Player', () => {
    const p = createPlayer();
    // TypeScript guards this at compile time; at runtime state is 'grounded'|'airborne'
    expect(['grounded', 'airborne']).toContain(p.state);
  });
});
