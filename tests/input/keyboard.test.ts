import { describe, it, expect } from 'vitest';
import {
  createKeyboardState,
  onKeyDown, onKeyUp,
  isHeld, wasDoubleTapped,
} from '../../src/input/keyboard';

describe('KeyboardState', () => {
  it('isHeld returns true while key is down', () => {
    const kb = createKeyboardState();
    onKeyDown(kb, 'w', 100);
    expect(isHeld(kb, 'w')).toBe(true);
    onKeyUp(kb, 'w');
    expect(isHeld(kb, 'w')).toBe(false);
  });

  it('isHeld is false for keys never pressed', () => {
    const kb = createKeyboardState();
    expect(isHeld(kb, 'z')).toBe(false);
  });

  it('double-tap detected within window', () => {
    const kb = createKeyboardState();
    onKeyDown(kb, ' ', 0);
    onKeyUp(kb, ' ');
    onKeyDown(kb, ' ', 200); // 200 ms < 300 ms window
    expect(wasDoubleTapped(kb, ' ', 210)).toBe(true);
  });

  it('double-tap NOT detected when gap exceeds window', () => {
    const kb = createKeyboardState();
    onKeyDown(kb, ' ', 0);
    onKeyUp(kb, ' ');
    onKeyDown(kb, ' ', 400); // 400 ms > 300 ms window
    expect(wasDoubleTapped(kb, ' ', 410)).toBe(false);
  });

  it('double-tap NOT detected on first press only', () => {
    const kb = createKeyboardState();
    onKeyDown(kb, ' ', 0);
    expect(wasDoubleTapped(kb, ' ', 10)).toBe(false);
  });

  it('holding key does not re-trigger double-tap timing', () => {
    const kb = createKeyboardState();
    onKeyDown(kb, ' ', 0);
    onKeyDown(kb, ' ', 50); // held — should be ignored since already in held
    onKeyUp(kb, ' ');
    onKeyDown(kb, ' ', 100);
    // The second onKeyDown at t=50 should be ignored (already held).
    // So prev=0, last=100 → gap 100 ms → double-tap valid.
    expect(wasDoubleTapped(kb, ' ', 110)).toBe(true);
  });
});
