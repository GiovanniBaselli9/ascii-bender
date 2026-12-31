import { ASCII_RAMP } from './engine/ascii';
import { createFramebuffer, clearFramebuffer } from './engine/framebuffer';
import { createTestArena } from './engine/scene';
import { renderScene } from './engine/rasterizer';
import {
  createOrbitCamera, rotate as camRotate, zoom as camZoom, getViewMatrix,
} from './engine/camera';
import { create as createMat4, perspective, multiply } from './engine/math/mat4';
import { create as vec3, type Vec3 } from './engine/math/vec3';
import { createKeyboardState, onKeyDown, onKeyUp } from './input/keyboard';
import { createPlayer, updatePlayer } from './game/player';
import { buildActions } from './game/controls';

// --- Constants ---
const FB_W     = 160;
const FB_H     = 90;
const FOVY     = Math.PI / 3;
const NEAR     = 0.1;
const FAR      = 200;
const FIXED_DT = 1 / 60;

// Preallocated matrices (zero per-frame allocation in render loop).
const _view = createMat4();
const _proj = createMat4();
const _vp   = createMat4();

function setup(): void {
  const rawCanvas = document.getElementById('screen');
  if (!(rawCanvas instanceof HTMLCanvasElement)) throw new Error('#screen canvas not found');
  const canvas: HTMLCanvasElement = rawCanvas;
  const rawCtx = canvas.getContext('2d');
  if (!rawCtx) throw new Error('2D context unavailable');
  const ctx: CanvasRenderingContext2D = rawCtx;

  const fb     = createFramebuffer(FB_W, FB_H);
  const scene  = createTestArena();
  const player = createPlayer(vec3(0, 0, 0));
  const cam    = createOrbitCamera(vec3(0, 0, 0), 18, 0.4, 0.3);
  const kb     = createKeyboardState();

  let aspect = FB_W / FB_H;
  function onResize() { aspect = canvas.clientWidth / canvas.clientHeight; }
  window.addEventListener('resize', onResize);
  onResize();

  // --- Input wiring ---
  window.addEventListener('keydown', e => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    onKeyDown(kb, e.key, performance.now());
  });
  window.addEventListener('keyup', e => onKeyUp(kb, e.key));

  // Mouse-drag orbit.
  let isDragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('mousedown', e => { isDragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('mouseup',   () => { isDragging = false; });
  window.addEventListener('mousemove', e => {
    if (!isDragging) return;
    camRotate(cam, (e.clientX - lastX) * 0.005, (e.clientY - lastY) * 0.005);
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    camZoom(cam, e.deltaY * 0.02);
  }, { passive: false });

  // --- Render loop ---
  let lastTime    = performance.now();
  let accumulator = 0;

  function frame(now: number): void {
    const rawDt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    accumulator += rawDt;

    // Fixed-timestep player physics.
    while (accumulator >= FIXED_DT) {
      updatePlayer(player, buildActions(kb, cam.yaw, now), FIXED_DT);
      accumulator -= FIXED_DT;
    }

    // Camera follows player.
    cam.target.x = player.position.x;
    cam.target.y = player.position.y + 1;
    cam.target.z = player.position.z;

    // View-projection.
    getViewMatrix(_view, cam);
    perspective(_proj, FOVY, aspect, NEAR, FAR);
    multiply(_vp, _proj, _view);

    // Rasterize scene.
    clearFramebuffer(fb);
    renderScene(fb, scene, _vp);

    // Resize canvas if needed.
    const dpr  = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    if (canvas.width  !== Math.floor(cssW * dpr) ||
        canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width  = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear.
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cssW, cssH);

    // Blit ASCII framebuffer.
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

    // Player marker drawn on top of the framebuffer.
    drawPlayerMarker(ctx, player.position, _vp, cssW, cssH, player.state);

    // HUD.
    ctx.fillStyle = '#0f0';
    ctx.font = `11px "Courier New", monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(
      `[${player.state.toUpperCase()}]  pos(${player.position.x.toFixed(1)}, ${player.position.y.toFixed(1)}, ${player.position.z.toFixed(1)})`,
      8, 8,
    );

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function drawPlayerMarker(
  ctx: CanvasRenderingContext2D,
  pos: Vec3,
  vp: Float32Array,
  cssW: number, cssH: number,
  state: string,
): void {
  const wx = vp[0]! * pos.x + vp[4]! * pos.y + vp[8]!  * pos.z + vp[12]!;
  const wy = vp[1]! * pos.x + vp[5]! * pos.y + vp[9]!  * pos.z + vp[13]!;
  const ww = vp[3]! * pos.x + vp[7]! * pos.y + vp[11]! * pos.z + vp[15]!;
  if (ww <= 0) return;
  const sx = ( wx / ww * 0.5 + 0.5) * cssW;
  const sy = (-wy / ww * 0.5 + 0.5) * cssH;
  if (sx < 0 || sx > cssW || sy < 0 || sy > cssH) return;

  const color = state === 'flying' ? '#8cf' : state === 'airborne' ? '#ff8' : '#fff';
  ctx.fillStyle = color;
  ctx.font = `${Math.round(cssW / FB_W * 1.5)}px "Courier New", monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText('@', sx, sy);
}

setup();
