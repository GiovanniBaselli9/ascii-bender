export type Element = 'fire' | 'water' | 'earth' | 'air';
export type ComboEffect = 'explosion' | 'mud' | 'ice';
export type Power = Element | ComboEffect;

/** Maps keyboard key to element. */
export const ELEMENT_KEYS: Readonly<Record<string, Element>> = {
  '1': 'fire',
  '2': 'water',
  '3': 'earth',
  '4': 'air',
};

/**
 * Returns the combo effect when two different elements are combined,
 * or null if no combo is defined. Order-independent.
 */
export function resolveCombo(a: Element, b: Element): ComboEffect | null {
  if (a === b) return null;
  const key = [a, b].sort().join('+');
  const table: Readonly<Record<string, ComboEffect>> = {
    'air+fire':   'explosion',
    'earth+water': 'mud',
    'air+water':   'ice',
  };
  return table[key] ?? null;
}

/** Visual style (ASCII char + RGB) for each power. */
export const POWER_STYLE: Readonly<Record<Power, { char: string; r: number; g: number; b: number }>> = {
  fire:      { char: '*', r: 255, g:  90, b:  20 },
  water:     { char: '~', r:  60, g: 160, b: 255 },
  earth:     { char: '#', r:  90, g: 160, b:  50 },
  air:       { char: '-', r: 190, g: 210, b: 230 },
  explosion: { char: '@', r: 255, g: 210, b:   0 },
  mud:       { char: '+', r: 110, g:  70, b:  25 },
  ice:       { char: '+', r: 160, g: 220, b: 255 },
};

/** Projectile speed (m/s) for each power. */
export const POWER_SPEED: Readonly<Record<Power, number>> = {
  fire:      18,
  water:     13,
  earth:      9,
  air:       22,
  explosion: 14,
  mud:       11,
  ice:       19,
};

/** Projectile lifetime (s) for each power. */
export const POWER_MAX_AGE: Readonly<Record<Power, number>> = {
  fire:      2.5,
  water:     3.5,
  earth:     4.0,
  air:       3.0,
  explosion: 0.6,  // burst shard, lives short
  mud:       4.0,
  ice:       3.0,
};
