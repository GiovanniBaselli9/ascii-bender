import { ASCII_RAMP, luminanceToChar } from './engine/ascii';

/**
 * S1 entry point. Draws a *static* ASCII test pattern filling the window so the
 * toolchain (Vite dev server, canvas, ASCII ramp) is verifiably wired up.
 * The real software-rasterizer render loop replaces this in S2.
 */

const CHAR_W = 8; // px per character cell (monospace advance, approximate)
const CHAR_H = 14; // px per character row
const FONT = `${CHAR_H}px "Courier New", ui-monospace, monospace`;

function setup(): void {
  const canvas = document.getElementById('screen');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('#screen canvas element not found');
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  const draw = (): void => {
    const dpr = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;

    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.font = FONT;
    ctx.textBaseline = 'top';

    const cols = Math.ceil(cssW / CHAR_W);
    const rows = Math.ceil(cssH / CHAR_H);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const u = col / cols;
        const v = row / rows;
        // Static interference pattern in [0, 1] — purely illustrative.
        const luminance = 0.5 + 0.5 * Math.sin(u * Math.PI * 4) * Math.cos(v * Math.PI * 4);
        const char = luminanceToChar(luminance);
        const green = Math.floor(110 + luminance * 140);
        ctx.fillStyle = `rgb(50, ${green}, 70)`;
        ctx.fillText(char, col * CHAR_W, row * CHAR_H);
      }
    }

    ctx.fillStyle = '#9fe';
    ctx.fillText(`ASCII Bender — S1 static test pattern  ramp="${ASCII_RAMP}"`, 8, 6);
  };

  draw();
  window.addEventListener('resize', draw);
}

setup();
