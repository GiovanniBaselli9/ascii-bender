# ASCII Bender

Browser-based 3D ASCII third-person action game. You play an elemental bender
(fire / water / earth / air + combinations) with Zelda BotW/TotK-style movement
plus free flight.

## Stack

- **TypeScript** (strict) + **Vite** (dev/build) + **Vitest** (tests).
- Rendering: a **custom software 3D rasterizer**; its framebuffer is converted
  to ASCII characters (+ optional per-char color) and drawn on a `<canvas>`.
- No runtime dependencies. Dev deps: vite, typescript, vitest, eslint (+ its
  first-party plugins), jsdom.

## Commands

| Command          | What it does                                             |
| ---------------- | -------------------------------------------------------- |
| `npm run dev`    | Vite dev server (static ASCII pattern until S2).         |
| `npm run build`  | `tsc --noEmit` type-check, then `vite build`.            |
| `npm run test`   | Vitest, run once.                                        |
| `npm run lint`   | ESLint over the repo.                                    |
| `npm run bench`  | Headless render benchmark (stub until S2).               |
| `npm run preview`| Serve the production build.                              |

## Folder ownership

| Path          | Owner agent        | Contents                                   |
| ------------- | ------------------ | ------------------------------------------ |
| `src/engine`  | engine-programmer  | math, mesh, rasterizer, z-buffer, ascii, camera |
| `src/game`    | gameplay-designer  | player, powers, world, enemies, hud        |
| `src/input`   | gameplay-designer  | keyboard/mouse input                       |
| `tests/<x>`   | owner of `src/<x>` | mirrors the source tree                    |
| `scripts/`    | engine-programmer  | `bench.ts` and tooling                      |

Do not edit another agent's area; request a change instead.

## Conventions

- **Pure logic is framework- and DOM-free**: all math, physics, state-machine
  transitions and power/combo resolution must be unit-testable without a browser.
  Only `src/main.ts`, rendering output and input live near the DOM.
- **No per-frame allocations** in the hot render/update loops — reuse buffers.
- The ASCII framebuffer stores **char + color** per cell (elements need color).
- Fixed-timestep simulation (60 Hz) decoupled from rendering.
- TypeScript **strict** mode; keep `npm run lint` clean.

## Rules

- **Run `npm run test && npm run lint` before declaring any task done.** Build
  and bench too when engine/perf is touched.
- **No new dependencies without asking.** Approved set only: vite, typescript,
  vitest, eslint (+ first-party plugins), jsdom.
- Label assumptions. Summarize files touched + why at the end of a task.

## Default controls (confirm per session)

- Move `WASD` (camera-relative), camera orbit with the mouse.
- `Space` jump; **double-tap `Space` in air → Fly**; while flying `Space`
  ascend / `Shift` descend; `F` land / exit flight. (Confirm in S3.)
- Elements `1` Fire `2` Water `3` Earth `4` Air; **left mouse** casts.
- **Combo:** hold two element keys together, then cast. (Confirm in S4.)
- Powers and flight are **unlimited** (no stamina / mana / cooldown; only a
  particle cap for performance).

## Combination defaults (confirm in S4)

Fire+Air = explosion · Water+Earth = mud (slows) · **Water+Air = ice** (freezes
wet cells into solid, slippery, walkable surfaces).
