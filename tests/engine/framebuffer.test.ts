import { describe, it, expect } from 'vitest';
import { createFramebuffer, clearFramebuffer } from '../../src/engine/framebuffer';

describe('Framebuffer', () => {
  it('creates with correct dimensions', () => {
    const fb = createFramebuffer(80, 45);
    expect(fb.width).toBe(80);
    expect(fb.height).toBe(45);
    expect(fb.chars.length).toBe(80 * 45);
    expect(fb.depth.length).toBe(80 * 45);
  });

  it('clear resets chars and color to 0, depth to Infinity', () => {
    const fb = createFramebuffer(4, 4);
    fb.chars[5] = 7;
    fb.r[5] = 255;
    fb.g[5] = 128;
    fb.b[5] = 64;
    fb.depth[5] = 0.5;
    clearFramebuffer(fb);
    expect(fb.chars[5]).toBe(0);
    expect(fb.r[5]).toBe(0);
    expect(fb.g[5]).toBe(0);
    expect(fb.b[5]).toBe(0);
    expect(fb.depth[5]).toBe(Infinity);
  });

  it('defaults to 160x90', () => {
    const fb = createFramebuffer();
    expect(fb.width).toBe(160);
    expect(fb.height).toBe(90);
    expect(fb.chars.length).toBe(160 * 90);
  });

  it('cell reads/writes survive a round-trip', () => {
    const fb = createFramebuffer(10, 10);
    const idx = 3 * 10 + 7;
    fb.chars[idx] = 5;
    fb.r[idx] = 200;
    fb.g[idx] = 100;
    fb.b[idx] = 50;
    fb.depth[idx] = 0.3;
    expect(fb.chars[idx]).toBe(5);
    expect(fb.r[idx]).toBe(200);
    expect(fb.g[idx]).toBe(100);
    expect(fb.b[idx]).toBe(50);
    expect(fb.depth[idx]).toBeCloseTo(0.3);
  });
});
