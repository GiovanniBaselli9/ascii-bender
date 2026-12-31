import { ASCII_RAMP } from './engine/ascii';
import { createFramebuffer, clearFramebuffer } from './engine/framebuffer';
import { createTestArena } from './engine/scene';
import { renderScene } from './engine/rasterizer';
import {
  createOrbitCamera, rotate as camRotate, zoom as camZoom, getViewMatrix,
} from './engine/camera';
import { create as createMat4, perspective, multiply } from './engine/math/mat4';
import { create as vec3, type Vec3 } from './engine/math/vec3';
import { createKeyboardState, onKeyDown, onKeyUp, isHeld } from './input/keyboard';
import { createPlayer, updatePlayer } from './game/player';
import { buildActions, resolveActivePower } from './game/controls';
import {
  createProjectilePool, spawnProjectile, updateProjectiles, spawnExplosionBurst,
} from './game/projectile';
import { POWER_STYLE, ELEMENT_KEYS } from './game/element';
import { updateEnemy, spawnWave } from './game/enemy';
import { resolveProjectileHits } from './game/combat';

// --- Constants ---
const ENEMY_STYLE = { char: 'E', r: 255, g: 60, b: 60 };
const FB_W     = 160;
const FB_H     = 90;
const FOVY     = Math.PI / 3;
const NEAR     = 0.1;
const FAR      = 200;
const FIXED_DT = 1 / 60;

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

  const fb          = createFramebuffer(FB_W, FB_H);
  const scene       = createTestArena();
  const player      = createPlayer(vec3(0, 0, 0));
  const cam         = createOrbitCamera(vec3(0, 0, 0), 18, 0.4, 0.3);
  const kb          = createKeyboardState();
  const projectiles = createProjectilePool();

  let waveNum = 0;
  let enemies = spawnWave(waveNum);
  let score   = 0;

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

  // Mouse cast: left-click fires active power.
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    const power = resolveActivePower(kb);
    if (power === null) return;
    // Camera-forward direction (yaw only, slight upward tilt).
    const fwd = vec3(
      -Math.sin(cam.yaw) * 0.98,
       0.2,
      -Math.cos(cam.yaw) * 0.98,
    );
    const fLen = Math.hypot(fwd.x, fwd.y, fwd.z);
    fwd.x /= fLen; fwd.y /= fLen; fwd.z /= fLen;
    if (power === 'explosion') {
      // Explosion: burst outward immediately from the cast point.
      spawnExplosionBurst(projectiles, player.position);
    } else {
      spawnProjectile(projectiles, player.position, fwd, power);
    }
  });

  // Mouse-drag orbit.
  let isDragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('mousedown', e => {
    if (e.button === 2) { isDragging = true; lastX = e.clientX; lastY = e.clientY; }
  });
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
  // Also allow left-drag orbit when no element key is held.
  canvas.addEventListener('mousemove', e => {
    if (!(e.buttons & 1)) return;
    if (Object.keys(ELEMENT_KEYS).some(k => isHeld(kb, k))) return; // casting
    camRotate(cam, e.movementX * 0.005, e.movementY * 0.005);
  });

  // --- Fixed-timestep loop ---
  let lastTime    = performance.now();
  let accumulator = 0;

  function frame(now: number): void {
    const rawDt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    accumulator += rawDt;

    while (accumulator >= FIXED_DT) {
      updatePlayer(player, buildActions(kb, cam.yaw, now), FIXED_DT);
      updateProjectiles(projectiles, FIXED_DT);
      for (const e of enemies) updateEnemy(e, player.position, FIXED_DT);
      score += resolveProjectileHits(projectiles, enemies);
      // Wave clear: all enemies dead → next wave.
      if (enemies.every(e => e.state === 'dead')) {
        waveNum++;
        enemies = spawnWave(waveNum);
      }
      accumulator -= FIXED_DT;
    }

    cam.target.x = player.position.x;
    cam.target.y = player.position.y + 1;
    cam.target.z = player.position.z;

    getViewMatrix(_view, cam);
    perspective(_proj, FOVY, aspect, NEAR, FAR);
    multiply(_vp, _proj, _view);

    clearFramebuffer(fb);
    renderScene(fb, scene, _vp);

    // Resize canvas.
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

    // Player marker.
    drawPlayerMarker(ctx, player.position, _vp, cssW, cssH, player.state);

    // Projectiles.
    for (const p of projectiles) {
      if (!p.active) continue;
      drawWorldMarker(ctx, p.position, _vp, cssW, cssH, POWER_STYLE[p.power]);
    }

    // Enemies.
    for (const e of enemies) {
      if (e.state === 'dead') continue;
      drawWorldMarker(ctx, e.position, _vp, cssW, cssH, ENEMY_STYLE);
    }

    // HUD.
    const activePower = resolveActivePower(kb);
    drawHud(ctx, player, activePower, cssW, waveNum, score);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function project(pos: Vec3, vp: Float32Array, cssW: number, cssH: number): { sx: number; sy: number; visible: boolean } {
  const wx = vp[0]! * pos.x + vp[4]! * pos.y + vp[8]!  * pos.z + vp[12]!;
  const wy = vp[1]! * pos.x + vp[5]! * pos.y + vp[9]!  * pos.z + vp[13]!;
  const ww = vp[3]! * pos.x + vp[7]! * pos.y + vp[11]! * pos.z + vp[15]!;
  if (ww <= 0) return { sx: 0, sy: 0, visible: false };
  const sx = ( wx / ww * 0.5 + 0.5) * cssW;
  const sy = (-wy / ww * 0.5 + 0.5) * cssH;
  return { sx, sy, visible: sx >= 0 && sx <= cssW && sy >= 0 && sy <= cssH };
}

function drawPlayerMarker(
  ctx: CanvasRenderingContext2D,
  pos: Vec3, vp: Float32Array,
  cssW: number, cssH: number, state: string,
): void {
  const { sx, sy, visible } = project(pos, vp, cssW, cssH);
  if (!visible) return;
  const color = state === 'flying' ? '#8cf' : state === 'airborne' ? '#ff8' : '#fff';
  ctx.fillStyle = color;
  ctx.font = `${Math.round(cssW / FB_W * 1.5)}px "Courier New", monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText('@', sx, sy);
}

function drawWorldMarker(
  ctx: CanvasRenderingContext2D,
  pos: Vec3, vp: Float32Array,
  cssW: number, cssH: number,
  style: { char: string; r: number; g: number; b: number },
): void {
  const { sx, sy, visible } = project(pos, vp, cssW, cssH);
  if (!visible) return;
  ctx.fillStyle = `rgb(${style.r},${style.g},${style.b})`;
  ctx.font = `${Math.round(cssW / FB_W * 1.3)}px "Courier New", monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText(style.char, sx, sy);
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  player: { position: Vec3; state: string },
  activePower: string | null,
  cssW: number,
  wave: number,
  score: number,
): void {
  const powerStr = activePower ? `[${activePower.toUpperCase()}]` : '[none]';
  const style = activePower ? (POWER_STYLE as Record<string, { r: number; g: number; b: number }>)[activePower] : null;
  ctx.font = `11px "Courier New", monospace`;
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#0f0';
  ctx.fillText(
    `[${player.state.toUpperCase()}]  pos(${player.position.x.toFixed(1)}, ${player.position.y.toFixed(1)}, ${player.position.z.toFixed(1)})`,
    8, 8,
  );

  ctx.fillStyle = style ? `rgb(${style.r},${style.g},${style.b})` : '#888';
  ctx.fillText(`power: ${powerStr}  (hold 1-4, left-click cast)`, 8, 22);

  // Wave + score top-right.
  ctx.fillStyle = '#fc4';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${wave + 1}   SCORE ${score}`, cssW - 8, 8);
  ctx.textAlign = 'left';

  // Controls reminder bottom-left.
  ctx.fillStyle = '#444';
  ctx.textBaseline = 'bottom';
  ctx.fillText('WASD move · Space jump · dbl-Space fly · F land · RMB orbit · scroll zoom', 8, cssW * 9 / 16 - 4);
}

setup();
