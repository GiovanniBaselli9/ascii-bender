/**
 * Headless render benchmark.
 * Uses Vite's SSR module runner to load the TS engine without import-extension
 * issues, renders 600 frames of the test arena at 160×90, and prints avg
 * ms/frame. Target: < 16 ms (60 FPS budget).
 *
 * Run: node scripts/bench.ts
 */

/* eslint-disable */
// @ts-nocheck — bench runs in Node 24 (native TS stripping); no @types/node.

import { createServer } from 'vite';

const FRAMES    = 600;
const BUDGET_MS = 16;

// Resolve project root relative to this script without node:path/node:url.
const root = new URL('..', import.meta.url).pathname
  .replace(/^\/([A-Za-z]:)/, '$1') // strip leading slash on Windows (e.g. /C:/ → C:/)
  .replace(/\/$/, '');

const server = await createServer({
  root,
  server:   { middlewareMode: true },
  appType:  'custom',
  logLevel: 'error',
});

try {
  const { createFramebuffer, clearFramebuffer } =
    await server.ssrLoadModule('/src/engine/framebuffer.ts');
  const { renderScene } =
    await server.ssrLoadModule('/src/engine/rasterizer.ts');
  const { createTestArena } =
    await server.ssrLoadModule('/src/engine/scene.ts');
  const { createOrbitCamera, getViewMatrix, rotate: camRotate } =
    await server.ssrLoadModule('/src/engine/camera.ts');
  const mat4 =
    await server.ssrLoadModule('/src/engine/math/mat4.ts');
  const { create: vec3 } =
    await server.ssrLoadModule('/src/engine/math/vec3.ts');

  const fb    = createFramebuffer(160, 90);
  const scene = createTestArena();
  const cam   = createOrbitCamera(vec3(0, 1, 0), 18, 0, 0.3);
  const view  = mat4.create();
  const proj  = mat4.create();
  const vp    = mat4.create();

  mat4.perspective(proj, Math.PI / 3, 160 / 90, 0.1, 200);

  // Warm-up (10 frames, excluded from timing).
  for (let i = 0; i < 10; i++) {
    clearFramebuffer(fb);
    camRotate(cam, 0.01, 0);
    getViewMatrix(view, cam);
    mat4.multiply(vp, proj, view);
    renderScene(fb, scene, vp);
  }

  const t0 = performance.now();
  for (let i = 0; i < FRAMES; i++) {
    clearFramebuffer(fb);
    camRotate(cam, 0.01, 0);
    getViewMatrix(view, cam);
    mat4.multiply(vp, proj, view);
    renderScene(fb, scene, vp);
  }
  const elapsed = performance.now() - t0;
  const avg = elapsed / FRAMES;
  const pass = avg < BUDGET_MS;

  console.log(`bench: ${avg.toFixed(2)} ms/frame (${FRAMES} frames, ${elapsed.toFixed(0)} ms total)`);
  console.log(`budget: < ${BUDGET_MS} ms/frame  →  ${pass ? 'PASS ✓' : 'FAIL ✗'}`);
  process.exit(pass ? 0 : 1);
} finally {
  await server.close();
}
