// The ball: friction, wall bounces, goal detection, and the kick itself.
// A shot can rise (z) — a hard shot lifts off the grass and has to stay under
// the crossbar to count; a ball over the bar bounces back off the woodwork.
import { PITCH } from './pitch.js';

export function makeBall() {
  return { x: 480, y: 300, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, lastTouch: -1, owner: null, pressBy: null, pressT: 0 };
}

export function resetBall(ball, teamKickingOff) {
  ball.x = 480; ball.y = 300; ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.lastTouch = teamKickingOff;
  ball.owner = null; ball.pressBy = null; ball.pressT = 0;
}

// Kick the ball from `from` toward (`tx`, `ty`). `power` sets the speed and
// how high the shot rises; `lift` adds the rising arc of a struck shot.
export function kickBall(ball, from, tx, ty, power, lift) {
  const dx = tx - from.x, dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = lift;
  ball.spin = 0;
  ball.owner = null; // a kicked ball is loose until someone gathers it
  ball.pressBy = null; ball.pressT = 0;
}

// Returns 'home' | 'away' | null. A goal only counts while the ball is under
// the crossbar; over it, the ball rattles the woodwork and comes back.
export function updateBall(ball, dt) {
  const { left, top, right, bottom, goalTop, goalBottom, crossbar } = PITCH;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt; // gravity pulls a rising shot back down
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  const drag = Math.pow(0.35, dt); // rolling friction
  ball.vx *= drag; ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }

  const inMouth = ball.y > goalTop && ball.y < goalBottom;
  const underBar = ball.z < crossbar;
  if (ball.x < left) {
    if (inMouth && underBar) return 'away'; // into the left goal, which Ember defends
    ball.x = left; ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > right) {
    if (inMouth && underBar) return 'home';
    ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.55; }
  // A ball that crossed the line high clips the bar and drops.
  if ((ball.x <= left || ball.x >= right) && inMouth && !underBar) {
    ball.vx = -ball.vx * 0.4;
    ball.vz = Math.abs(ball.vz) * 0.3;
  }
  return null;
}
