import { type Vec3, create as vec3Create } from '../engine/math/vec3';

export type PlayerState = 'grounded' | 'airborne';

export interface Player {
  position: Vec3;
  velocity: Vec3;
  state:    PlayerState;
  facing:   number;  // world-space yaw (radians), 0 = facing +Z
}

export interface PlayerActions {
  moveX: number;  // -1..1 camera-relative strafe
  moveZ: number;  // -1..1 camera-relative forward/back
  jump:  boolean; // Space press this step
}

const GRAVITY    = -20;
const JUMP_V     =   9;
const WALK_SPEED =   8;
const GROUND_Y   =   0;

export function createPlayer(pos?: Vec3): Player {
  return {
    position: pos ? { ...pos } : vec3Create(0, 0, 0),
    velocity: vec3Create(0, 0, 0),
    state:    'grounded',
    facing:   0,
  };
}

export function updatePlayer(p: Player, a: PlayerActions, dt: number): void {
  if (p.state === 'grounded') {
    groundedUpdate(p, a, dt);
  } else {
    airborneUpdate(p, a, dt);
  }
}

function updateFacing(p: Player, moveX: number, moveZ: number): void {
  if (moveX * moveX + moveZ * moveZ > 0.01) {
    p.facing = Math.atan2(moveX, moveZ);
  }
}

function groundedUpdate(p: Player, a: PlayerActions, dt: number): void {
  p.position.y = GROUND_Y;
  p.velocity.y = 0;

  p.velocity.x = a.moveX * WALK_SPEED;
  p.velocity.z = a.moveZ * WALK_SPEED;

  p.position.x += p.velocity.x * dt;
  p.position.z += p.velocity.z * dt;

  updateFacing(p, a.moveX, a.moveZ);

  if (a.jump) {
    p.velocity.y = JUMP_V;
    p.state = 'airborne';
  }
}

function airborneUpdate(p: Player, a: PlayerActions, dt: number): void {
  p.velocity.y += GRAVITY * dt;

  p.velocity.x = a.moveX * WALK_SPEED;
  p.velocity.z = a.moveZ * WALK_SPEED;

  p.position.x += p.velocity.x * dt;
  p.position.y += p.velocity.y * dt;
  p.position.z += p.velocity.z * dt;

  updateFacing(p, a.moveX, a.moveZ);

  if (p.position.y <= GROUND_Y) {
    p.position.y = GROUND_Y;
    p.velocity.y = 0;
    p.state = 'grounded';
  }
}
