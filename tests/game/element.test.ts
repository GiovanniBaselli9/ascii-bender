import { describe, it, expect } from 'vitest';
import { resolveCombo, POWER_STYLE, ELEMENT_KEYS } from '../../src/game/element';

describe('Element combos', () => {
  it('Fire + Air = explosion', () => {
    expect(resolveCombo('fire', 'air')).toBe('explosion');
    expect(resolveCombo('air', 'fire')).toBe('explosion'); // order-independent
  });

  it('Water + Earth = mud', () => {
    expect(resolveCombo('water', 'earth')).toBe('mud');
    expect(resolveCombo('earth', 'water')).toBe('mud');
  });

  it('Water + Air = ice', () => {
    expect(resolveCombo('water', 'air')).toBe('ice');
    expect(resolveCombo('air', 'water')).toBe('ice');
  });

  it('Undefined combos return null', () => {
    expect(resolveCombo('fire', 'water')).toBeNull();
    expect(resolveCombo('fire', 'earth')).toBeNull();
    expect(resolveCombo('earth', 'air')).toBeNull();
  });

  it('Same element returns null', () => {
    expect(resolveCombo('fire', 'fire')).toBeNull();
  });

  it('All powers have a visual style', () => {
    const powers = ['fire', 'water', 'earth', 'air', 'explosion', 'mud', 'ice'] as const;
    for (const p of powers) {
      const style = POWER_STYLE[p];
      expect(style).toBeDefined();
      expect(typeof style.char).toBe('string');
      expect(style.r).toBeGreaterThanOrEqual(0);
      expect(style.g).toBeGreaterThanOrEqual(0);
      expect(style.b).toBeGreaterThanOrEqual(0);
    }
  });

  it('Element key map covers 1-4', () => {
    expect(ELEMENT_KEYS['1']).toBe('fire');
    expect(ELEMENT_KEYS['2']).toBe('water');
    expect(ELEMENT_KEYS['3']).toBe('earth');
    expect(ELEMENT_KEYS['4']).toBe('air');
  });
});
