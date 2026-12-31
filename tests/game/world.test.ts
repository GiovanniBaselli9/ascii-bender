import { describe, it, expect } from 'vitest';
import { createWorld, applyPowerToTile, tileAt } from '../../src/game/world';

describe('World creation', () => {
  it('creates a scene with many objects', () => {
    const { scene } = createWorld();
    expect(scene.objects.length).toBeGreaterThan(30);
  });

  it('creates water tiles for the lake', () => {
    const { tiles } = createWorld();
    const waterTiles = tiles.filter(t => t.type === 'water');
    expect(waterTiles.length).toBe(30); // 6×5
  });
});

describe('applyPowerToTile', () => {
  it('water + ice → frozen, color changes', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    const prevColor = { ...water.sceneObj.color };
    applyPowerToTile(water, 'ice');
    expect(water.state).toBe('frozen');
    expect(water.sceneObj.color).not.toEqual(prevColor);
  });

  it('water + water → frozen', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    applyPowerToTile(water, 'water');
    expect(water.state).toBe('frozen');
  });

  it('water + fire → no change', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    applyPowerToTile(water, 'fire');
    expect(water.state).toBe('normal');
  });

  it('frozen + fire → back to normal (thawed)', () => {
    const { tiles } = createWorld();
    const water = tiles.find(t => t.type === 'water')!;
    applyPowerToTile(water, 'ice');
    expect(water.state).toBe('frozen');
    applyPowerToTile(water, 'fire');
    expect(water.state).toBe('normal');
  });
});

describe('tileAt', () => {
  it('returns tile near a known lake position', () => {
    const { tiles } = createWorld();
    // Lake centre ~(30, 20); first tile in list is near there
    const t = tiles[0]!;
    const found = tileAt(tiles, t.x + 0.5, t.z + 0.5);
    expect(found).not.toBeNull();
  });

  it('returns null far from any tile', () => {
    const { tiles } = createWorld();
    expect(tileAt(tiles, 0, 0)).toBeNull(); // origin is ground, not a tile
  });
});
