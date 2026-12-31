export interface Framebuffer {
  width: number;
  height: number;
  chars: Uint8Array;
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  depth: Float32Array;
}

export function createFramebuffer(width = 160, height = 90): Framebuffer {
  const size = width * height;
  const fb: Framebuffer = {
    width,
    height,
    chars: new Uint8Array(size),
    r: new Uint8Array(size),
    g: new Uint8Array(size),
    b: new Uint8Array(size),
    depth: new Float32Array(size),
  };
  clearFramebuffer(fb);
  return fb;
}

export function clearFramebuffer(fb: Framebuffer): void {
  fb.chars.fill(0);
  fb.r.fill(0);
  fb.g.fill(0);
  fb.b.fill(0);
  fb.depth.fill(Infinity);
}
