import { type Vec3, create as vec3Create, set as vec3Set } from '../engine/math/vec3';

export type PlayerState = 'grounded' | 'airborne' | 'flying';

export interface Player {
  position: Vec3;
  velocity: Vec3;
  state: PlayerState;
}

export interface PlayerActions {
  moveX: number;      // -1..1 camera-relative strafe
  moveZ: number;      // -1..1 camera-relative forward/back
  jump: boolean;      // Space press this step (grounded → airborne)
  flyToggle: boolean; // double-tap Space (airborne → flying)
  land: boolean;      // F key (flying → grounded)
  ascend: boolean;    // Space held while flying
  descend: boolean;   // Shift held while flying
}

const GRAVITY     = -20;  // m/s²
const JUMP_V      =   9;  // m/s upward impulse
const WALK_SPEED  =   8;  // m/s horizontal
const FLY_SPEED_H =  10;  // m/s horizontal while flying
const FLY_SPEED_V =   6;  // m/s vertical while flying
const GROUND_Y    =   0;

export function createPlayer(pos?: Vec3): Player {
  return {
    position: pos ? { ...pos } : vec3Create(0, 0, 0),
    velocity: vec3Create(0, 0, 0),
    state: 'grounded',
  };
}

export function updatePlayer(p: Player, a: PlayerActions, dt: number): void {
  switch (p.state) {
    case 'grounded':
      groundedUpdate(p, a, dt);
      break;
    case 'airborne':
      airborneUpdate(p, a, dt);
      break;
    case 'flying':
      flyingUpdate(p, a, dt);
      break;
  }
}

function groundedUpdate(p: Player, a: PlayerActions, dt: number): void {
  // Snap to ground.
  p.position.y = GROUND_Y;
  p.velocity.y = 0;

  // Horizontal movement.
  p.velocity.x = a.moveX * WALK_SPEED;
  p.velocity.z = a.moveZ * WALK_SPEED;

  // Integrate position.
  p.position.x += p.velocity.x * dt;
  p.position.z += p.velocity.z * dt;

  // Transition: jump.
  if (a.jump) {
    p.velocity.y = JUMP_V;
    p.state = 'airborne';
  }
}

function airborneUpdate(p: Player, a: PlayerActions, dt: number): void {
  // Transition: double-tap Space → fly.
  if (a.flyToggle) {
    vec3Set(p.velocity, 0, 0, 0);
    p.state = 'flying';
    return;
  }

  // Gravity.
  p.velocity.y += GRAVITY * dt;

  // Air-control horizontal (reduced responsiveness).
  p.velocity.x = a.moveX * WALK_SPEED;
  p.velocity.z = a.moveZ * WALK_SPEED;

  // Integrate.
  p.position.x += p.velocity.x * dt;
  p.position.y += p.velocity.y * dt;
  p.position.z += p.velocity.z * dt;

  // Land on ground.
  if (p.position.y <= GROUND_Y) {
    p.position.y = GROUND_Y;
    p.velocity.y = 0;
    p.state = 'grounded';
  }
}

function flyingUpdate(p: Player, a: PlayerActions, dt: number): void {
  // Transition: F key → land.
  if (a.land) {
    p.position.y = GROUND_Y;
    vec3Set(p.velocity, 0, 0, 0);
    p.state = 'grounded';
    return;
  }

  // Horizontal.
  p.velocity.x = a.moveX * FLY_SPEED_H;
  p.velocity.z = a.moveZ * FLY_SPEED_H;

  // Vertical.
  p.velocity.y = a.ascend ? FLY_SPEED_V : a.descend ? -FLY_SPEED_V : 0;

  // Integrate.
  p.position.x += p.velocity.x * dt;
  p.position.y += p.velocity.y * dt;
  p.position.z += p.velocity.z * dt;

  // Don't go below ground while flying.
  if (p.position.y < GROUND_Y) p.position.y = GROUND_Y;
}
