import { isHeld, type KeyboardState } from '../input/keyboard';
import type { PlayerActions } from './player';
import { type Element, type Power, ELEMENT_KEYS, resolveCombo } from './element';

export { type Element, type Power, resolveCombo };

export function readElements(kb: KeyboardState): Element[] {
  const held: Element[] = [];
  for (const [key, el] of Object.entries(ELEMENT_KEYS)) {
    if (isHeld(kb, key)) held.push(el);
  }
  return held;
}

export function resolveActivePower(kb: KeyboardState): Power | null {
  const els = readElements(kb);
  if (els.length === 0) return null;
  if (els.length === 1) return els[0]!;
  const combo = resolveCombo(els[0]!, els[1]!);
  return combo ?? els[0]!;
}

export function buildActions(kb: KeyboardState, cameraYaw: number): PlayerActions {
  let localX = 0;
  let localZ = 0;
  if (isHeld(kb, 'w') || isHeld(kb, 'W')) localZ -= 1;
  if (isHeld(kb, 's') || isHeld(kb, 'S')) localZ += 1;
  if (isHeld(kb, 'a') || isHeld(kb, 'A')) localX -= 1;
  if (isHeld(kb, 'd') || isHeld(kb, 'D')) localX += 1;

  const len = Math.hypot(localX, localZ);
  if (len > 1) { localX /= len; localZ /= len; }

  // Camera is at +yaw from the target, so rotate input by -yaw to get world direction.
  const sinY = Math.sin(cameraYaw);
  const cosY = Math.cos(cameraYaw);

  return {
    moveX:  localX * cosY + localZ * sinY,
    moveZ: -localX * sinY + localZ * cosY,
    jump:  isHeld(kb, ' '),
  };
}
