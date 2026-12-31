import { describe, it, expect } from 'vitest';
import { ASCII_RAMP, luminanceToChar } from '../src/engine/ascii';

describe('ascii ramp (smoke)', () => {
  it('maps minimum luminance to the darkest ramp char', () => {
    expect(luminanceToChar(0)).toBe(ASCII_RAMP[0]);
  });

  it('maps maximum luminance to the brightest ramp char', () => {
    expect(luminanceToChar(1)).toBe(ASCII_RAMP[ASCII_RAMP.length - 1]);
  });

  it('clamps out-of-range luminance', () => {
    expect(luminanceToChar(-5)).toBe(ASCII_RAMP[0]);
    expect(luminanceToChar(5)).toBe(ASCII_RAMP[ASCII_RAMP.length - 1]);
  });

  it('returns a single character', () => {
    for (let i = 0; i <= 10; i++) {
      expect(luminanceToChar(i / 10)).toHaveLength(1);
    }
  });
});
