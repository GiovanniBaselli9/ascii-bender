import { ASCII_RAMP } from './engine/ascii';
import { createFramebuffer, clearFramebuffer } from './engine/framebuffer';
import { createTestArena } from './engine/scene';
import { renderScene } from './engine/rasterizer';
import { createOrbitCamera, rotate as camRotate, zoom as camZoom, getViewMatrix } from './engine/camera';
import { create as createMat4, perspective, multiply } from './engine/math/mat4';
import { create as vec3 } from './engine/math/vec3';

// --- Framebuffer dimensions (independent of window size) ---
const FB_W = 160;
const FB_H = 90;

const FOVY = Math.PI / 3;
const NEAR = 0.1;
const FAR  = 200;

// Preallocated matrices — zero per-frame allocations in the render loop.
const _view = createMat4();
const _proj = createMat4();
const _vp   = createMat4();

function setup(): void {
  const rawCanvas = document.getElementById('screen');
  if (!(rawCanvas instanceof HTMLCanvasElement)) throw new Error('#screen canvas not found');
  const canvas: HTMLCanvasElement = rawCanvas;

  const rawCtx = canvas.getContext('2d');
  if (!rawCtx) throw new Error('2D canvas context unavailable');
  const ctx: CanvasRenderingContext2D = rawCtx;

  const fb    = createFramebuffer(FB_W, FB_H);
  const scene = createTestArena();
  const cam   = createOrbitCamera(vec3(0, 1, 0), 18, 0.4, 0.3);

  let aspect = FB_W / FB_H;
  function onResize() {
    aspect = canvas.clientWidth / canvas.clientHeight;
  }
  window.addEventListener('resize', onResize);
  onResize();

  // --- Input ---
  let isDragging = false;
  let lastX = 0, lastY = 0;

  canvas.addEventListener('mousedown', e => { isDragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('mouseup',   () => { isDragging = false; });
  window.addEventListener('mousemove', e => {
    if (!isDragging) return;
    camRotate(cam, (e.clientX - lastX) * 0.005, (e.clientY - lastY) * 0.005);
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    camZoom(cam, e.deltaY * 0.02);
  }, { passive: false });

  const keys: Record<string, boolean> = {};
  window.addEventListener('keydown', e => { keys[e.key] = true; });
  window.addEventListener('keyup',   e => { keys[e.key] = false; });

  // --- Render loop ---
  let lastTime = performance.now();

  function frame(now: number): void {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    const orbitSpeed = 1.2 * dt;
    if (keys['ArrowLeft'])  camRotate(cam, -orbitSpeed, 0);
    if (keys['ArrowRight']) camRotate(cam,  orbitSpeed, 0);
    if (keys['ArrowUp'])    camRotate(cam, 0, -orbitSpeed);
    if (keys['ArrowDown'])  camRotate(cam, 0,  orbitSpeed);

    getViewMatrix(_view, cam);
    perspective(_proj, FOVY, aspect, NEAR, FAR);
    multiply(_vp, _proj, _view);

    clearFramebuffer(fb);
    renderScene(fb, scene, _vp);

    // Blit framebuffer to canvas.
    const dpr  = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    if (canvas.width  !== Math.floor(cssW * dpr) ||
        canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width  = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.font = `13px "Courier New", ui-monospace, monospace`;
    ctx.textBaseline = 'top';

    const cellW = cssW / FB_W;
    const cellH = cssH / FB_H;

    for (let row = 0; row < FB_H; row++) {
      for (let col = 0; col < FB_W; col++) {
        const idx = row * FB_W + col;
        const ch  = ASCII_RAMP[fb.chars[idx]!] ?? ' ';
        if (ch === ' ') continue;
        ctx.fillStyle = `rgb(${fb.r[idx]!},${fb.g[idx]!},${fb.b[idx]!})`;
        ctx.fillText(ch, col * cellW, row * cellH);
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

setup();
