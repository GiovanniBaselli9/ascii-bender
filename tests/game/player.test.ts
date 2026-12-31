import { describe, it, expect } from 'vitest';
import { createPlayer, updatePlayer, type PlayerActions } from '../../src/game/player';

function noActions(): PlayerActions {
  return { moveX: 0, moveZ: 0, jump: false, flyToggle: false, land: false, ascend: false, descend: false };
}

describe('Player state machine', () => {
  it('grounded + jump → airborne with upward velocity', () => {
    const p = createPlayer();
    expect(p.state).toBe('grounded');
    updatePlayer(p, { ...noActions(), jump: true }, 1 / 60);
    expect(p.state).toBe('airborne');
    expect(p.velocity.y).toBeGreaterThan(0);
  });

  it('airborne + flyToggle → flying with zeroed velocity', () => {
    const p = createPlayer();
    updatePlayer(p, { ...noActions(), jump: true }, 1 / 60);
    expect(p.state).toBe('airborne');
    updatePlayer(p, { ...noActions(), flyToggle: true }, 1 / 60);
    expect(p.state).toBe('flying');
    expect(p.velocity.y).toBe(0);
    expect(p.velocity.x).toBe(0);
  });

  it('flying + land → grounded at y=0', () => {
    const p = createPlayer();
    p.state = 'flying';
    p.position.y = 5;
    updatePlayer(p, { ...noActions(), land: true }, 1 / 60);
    expect(p.state).toBe('grounded');
    expect(p.position.y).toBe(0);
    expect(p.velocity.x).toBe(0);
    expect(p.velocity.y).toBe(0);
  });

  it('airborne falls under gravity and lands at y=0', () => {
    const p = createPlayer();
    p.state = 'airborne';
    p.velocity.y = 0;
    p.position.y = 0.5;
    // Run enough steps to land.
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

  it('flying ascend increases y', () => {
    const p = createPlayer();
    p.state = 'flying';
    p.position.y = 2;
    updatePlayer(p, { ...noActions(), ascend: true }, 1 / 60);
    expect(p.position.y).toBeGreaterThan(2);
  });

  it('flying descend decreases y (clamped to 0)', () => {
    const p = createPlayer();
    p.state = 'flying';
    p.position.y = 5;
    updatePlayer(p, { ...noActions(), descend: true }, 1 / 60);
    expect(p.position.y).toBeLessThan(5);
  });

  it('grounded stays at y=0 when no jump', () => {
    const p = createPlayer();
    for (let i = 0; i < 10; i++) updatePlayer(p, noActions(), 1 / 60);
    expect(p.state).toBe('grounded');
    expect(p.position.y).toBe(0);
  });
});
