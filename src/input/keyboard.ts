/**
 * Pure keyboard state — no DOM. DOM wiring lives in src/main.ts.
 * Tracks held keys and double-tap timing for each key.
 */

export interface KeyboardState {
  held: Set<string>;
  _lastDown: Map<string, number>;  // most-recent keydown timestamp
  _prevDown: Map<string, number>;  // keydown before that (for double-tap)
}

export function createKeyboardState(): KeyboardState {
  return {
    held: new Set(),
    _lastDown: new Map(),
    _prevDown: new Map(),
  };
}

export function onKeyDown(s: KeyboardState, key: string, now: number): void {
  if (!s.held.has(key)) {
    // Key was not held — record tap timing.
    const prev = s._lastDown.get(key);
    if (prev !== undefined) s._prevDown.set(key, prev);
    s._lastDown.set(key, now);
  }
  s.held.add(key);
}

export function onKeyUp(s: KeyboardState, key: string): void {
  s.held.delete(key);
}

export function isHeld(s: KeyboardState, key: string): boolean {
  return s.held.has(key);
}

/**
 * Returns true if `key` was tapped twice within `windowMs`.
 * "Tapped" means: pressed, released, pressed again — so we need two distinct
 * keydown events. The check is non-destructive (call every frame, it stays
 * true until the window expires).
 */
export function wasDoubleTapped(
  s: KeyboardState,
  key: string,
  now: number,
  windowMs = 300,
): boolean {
  const last = s._lastDown.get(key);
  const prev = s._prevDown.get(key);
  if (last === undefined || prev === undefined) return false;
  return (last - prev) <= windowMs && (now - last) <= windowMs;
}
