/**
 * ASCII luminance ramp — seed of the engine's ascii module.
 *
 * Pure, DOM-free logic so it is unit-testable without a browser. The real
 * rasterizer-to-ASCII pipeline (framebuffer, color, resolution) arrives in S2;
 * this seed only establishes the ramp and the luminance→char mapping.
 */

/** Dark → bright luminance ramp. Index 0 is "empty", last index is "solid". */
export const ASCII_RAMP = ' .:-=+*#%@';

/**
 * Map a luminance in [0, 1] to a ramp character. Input is clamped, so callers
 * need not pre-clamp. Returns a single-character string.
 */
export function luminanceToChar(luminance: number, ramp: string = ASCII_RAMP): string {
  if (ramp.length === 0) return ' ';
  const clamped = luminance < 0 ? 0 : luminance > 1 ? 1 : luminance;
  const index = Math.round(clamped * (ramp.length - 1));
  return ramp[index] ?? ramp[ramp.length - 1] ?? ' ';
}
