import { isHeld, wasDoubleTapped, type KeyboardState } from '../input/keyboard';
import type { PlayerActions } from './player';
import { type Element, type Power, ELEMENT_KEYS, resolveCombo } from './element';

export { type Element, type Power, resolveCombo };

/**
 * Read the held element keys from keyboard state.
 * Returns up to two distinct elements (sorted by key number).
 */
export function readElements(kb: KeyboardState): Element[] {
  const held: Element[] = [];
  for (const [key, el] of Object.entries(ELEMENT_KEYS)) {
    if (isHeld(kb, key)) held.push(el);
  }
  return held;
}

/**
 * Resolve the currently held elements into the Power to cast.
 * Two elements → combo (or first if no combo defined); one → that element;
 * none → null.
 */
export function resolveActivePower(kb: KeyboardState): Power | null {
  const els = readElements(kb);
  if (els.length === 0) return null;
  if (els.length === 1) return els[0]!;
  const combo = resolveCombo(els[0]!, els[1]!);
  return combo ?? els[0]!;
}

/**
 * Translates raw keyboard state + camera yaw into a PlayerActions snapshot.
 * Pure function — no side effects.
 */
export function buildActions(
  kb: KeyboardState,
  cameraYaw: number,
  now: number,
): PlayerActions {
  // Raw WASD input in camera-local space (z = forward, x = right).
  let localX = 0;
  let localZ = 0;
  if (isHeld(kb, 'w') || isHeld(kb, 'W')) localZ -= 1;
  if (isHeld(kb, 's') || isHeld(kb, 'S')) localZ += 1;
  if (isHeld(kb, 'a') || isHeld(kb, 'A')) localX -= 1;
  if (isHeld(kb, 'd') || isHeld(kb, 'D')) localX += 1;

  // Normalise diagonal input.
  const len = Math.hypot(localX, localZ);
  if (len > 1) { localX /= len; localZ /= len; }

  // Rotate by camera yaw so WASD is camera-relative.
  const sinY = Math.sin(cameraYaw);
  const cosY = Math.cos(cameraYaw);
  const moveX = localX * cosY - localZ * sinY;
  const moveZ = localX * sinY + localZ * cosY;

  return {
    moveX,
    moveZ,
    jump:      isHeld(kb, ' '),
    flyToggle: wasDoubleTapped(kb, ' ', now),
    land:      isHeld(kb, 'f') || isHeld(kb, 'F'),
    ascend:    isHeld(kb, ' '),
    descend:   isHeld(kb, 'Shift'),
  };
}
