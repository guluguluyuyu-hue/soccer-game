// Sunset Strikers — bootstrap, game loop and the self-test.
// A 2-minute, first-to-3 match of 4v4 soccer: Ember FC (you, orange) against
// Harbor City (blue), with an AI opponent, stamina, rising shots and a crowd
// that reacts to everything at the goalmouth.
import { Input } from './input.js';
import { makeRng } from './rng.js';
import { PITCH, drawPitch, drawPlayer, drawBall } from './pitch.js';
import { makeBall, resetBall, updateBall } from './ball.js';
import { makeTeams, allPlayers, pickControlled, updatePlayers, resetTeams } from './players.js';
import { makeMatch, startMatch, registerGoal, registerNearMiss, updateMatch } from './match.js';
import { drawScoreboard, drawBanner, drawHint, drawTitle, drawFullTime } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed') || 20261208));

const state = {
  teams: makeTeams(),
  ball: makeBall(),
  match: makeMatch(),
  controlled: null,
  shot: null, // the last hard shot, for near-miss / save reactions
  time: 0,
};
state.controlled = state.teams.home[3];

function toPitch(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * 960,
    y: ((clientY - r.top) / r.height) * 600,
  };
}
const input = new Input(canvas, toPitch);

function setStatus(text) {
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function kickoff(concededBy) {
  resetBall(state.ball, concededBy);
  resetTeams(state.teams, concededBy);
  state.controlled = pickControlled(state.teams, state.ball, null);
  state.shot = null;
}

function step(dt) {
  const m = state.match;
  if (m.phase === 'play') {
    m.clock = m.clock; // clock advances in updateMatch below
    const events = updatePlayers(state.teams, state.ball, activeInput, state.controlled, rng, dt);
    for (const e of events) {
      if (e.type === 'shoot') state.shot = { power: 640, reported: false };
    }
    state.controlled = pickControlled(state.teams, state.ball, state.controlled);
    const prevVx = state.ball.vx;
    const goal = updateBall(state.ball, dt);
    if (goal) {
      const team = goal === 'home' ? 0 : 1;
      registerGoal(m, team, rng);
      setStatus(`Goal! ${team === 0 ? 'Ember FC' : 'Harbor City'} score. ${m.score[0]}–${m.score[1]}.`);
    } else if (state.shot && !state.shot.reported) {
      // Near misses and saves: a hard shot that rattles the woodwork or dies
      // in the keeper's gloves gets a crowd reaction of its own.
      const gkTeam = state.ball.lastTouch === 0 ? state.teams.away : state.teams.home;
      const gk = gkTeam[0];
      const gkDist = Math.hypot(gk.x - state.ball.x, gk.y - state.ball.y);
      const speed = Math.hypot(state.ball.vx, state.ball.vy);
      const bouncedEnd = (state.ball.x <= PITCH.left + 0.5 && prevVx < -300)
        || (state.ball.x >= PITCH.right - 0.5 && prevVx > 300);
      if (gkDist < 30 && speed > 300) {
        registerNearMiss(m, 'save', rng);
        state.shot.reported = true;
      } else if (bouncedEnd && Math.abs(state.ball.y - 300) > 100) {
        registerNearMiss(m, 'miss', rng);
        state.shot.reported = true;
      }
      if (speed < 60) state.shot = null;
    }
    const transition = updateMatch(m, dt);
    if (transition === 'kickoff') {
      kickoff(m.scorer === 0 ? 1 : 0);
      setStatus('Play restarts at the centre.');
    } else if (transition === 'fulltime') {
      setStatus(`Full time. ${m.score[0]}–${m.score[1]}.`);
    }
  } else if (m.phase === 'goal') {
    const transition = updateMatch(m, dt);
    if (transition === 'kickoff') {
      kickoff(m.scorer === 0 ? 1 : 0);
      setStatus('Play restarts at the centre.');
    }
  }
}

function render(t) {
  ctx.clearRect(0, 0, 960, 600);
  drawPitch(ctx, state.match.crowd, t);
  const order = [...allPlayers(state.teams)].sort((a, b) => a.y - b.y);
  for (const p of order) drawPlayer(ctx, p, p === state.controlled && state.match.phase === 'play', t);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state.match);
  drawBanner(ctx, state.match, t);
  if (state.match.phase === 'title') drawTitle(ctx, t);
  else if (state.match.phase === 'fulltime') drawFullTime(ctx, state.match);
  else drawHint(ctx, state.match);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  state.time += dt;
  step(dt);
  render(state.time);
  requestAnimationFrame(frame);
}

// Title / full-time keys: Enter or a click starts, R restarts any time.
function handleMetaKeys() {
  for (const key of input.takeAnyKey()) {
    if (state.match.phase === 'title' && (key === 'Enter' || key === 'click')) {
      startMatch(state.match);
      kickoff(1);
      setStatus('Kick-off! Ember FC against Harbor City.');
    } else if (state.match.phase === 'fulltime' && (key === 'r' || key === 'R' || key === 'click')) {
      startMatch(state.match);
      kickoff(1);
      setStatus('Kick-off! A new match begins.');
    } else if ((key === 'r' || key === 'R') && state.match.phase === 'play') {
      startMatch(state.match);
      kickoff(1);
    }
  }
}

// ---- self-test (?selftest=1): play the real loop headlessly with scripted
// input and report what happened in the document title. No staged state.
function runSelfTest() {
  const out = document.getElementById('test-output');
  const lines = [];
  const scripted = {
    keys: new Set(),
    kickQueue: [],
    moveVector() {
      const c = state.controlled;
      const dx = state.ball.x - c.x, dy = state.ball.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      // Chase the ball; once close, drive at the goal instead.
      if (d < 34) {
        const gx = PITCH.right - c.x, gy = 300 - c.y;
        const gd = Math.hypot(gx, gy) || 1;
        return { x: gx / gd, y: gy / gd };
      }
      return { x: dx / d, y: dy / d };
    },
    get sprint() { return state.controlled.stamina > 30; },
    takeKicks() {
      const q = this.kickQueue;
      this.kickQueue = [];
      return q;
    },
    takeAnyKey() { return []; },
  };
  // Swap the live input for the scripted one by driving stepWith below.
  startMatch(state.match);
  kickoff(1);
  const dt = 1 / 60;
  let goalAt = -1;
  for (let i = 0; i < 60 * 90; i++) {
    // Scripted shooting: when the controlled player has the ball and is in
    // range, queue a shot at the far corner.
    const holderDist = Math.hypot(state.controlled.x - state.ball.x, state.controlled.y - state.ball.y);
    const distGoal = Math.hypot(PITCH.right - state.ball.x, 300 - state.ball.y);
    if (holderDist < 30 && distGoal < 300 && state.controlled.kickCooldown <= 0) {
      scripted.kickQueue.push({ x: PITCH.right, y: state.ball.y < 300 ? PITCH.goalBottom - 22 : PITCH.goalTop + 22, mouse: true });
    }
    // Run one step with the scripted input in place of the live one.
    stepWith(scripted, dt);
    if (goalAt < 0 && state.match.score[0] > 0) goalAt = i;
    if (state.match.phase === 'fulltime') break;
  }
  lines.push(`selftest score=${state.match.score[0]}-${state.match.score[1]}`);
  lines.push(`selftest goalAtStep=${goalAt}`);
  lines.push(`selftest phase=${state.match.phase}`);
  lines.push(`selftest clock=${state.match.clock.toFixed(1)}`);
  // Clock-expiry check: a fresh match with 2 seconds left must end (a goal
  // on the way only delays it through the celebration).
  startMatch(state.match);
  kickoff(1);
  state.match.clock = 2;
  for (let i = 0; i < 60 * 12 && state.match.phase !== 'fulltime'; i++) stepWith(scripted, dt);
  lines.push(`selftest expiryPhase=${state.match.phase}`);
  // Goal-reset check: force a goal, wait just past the celebration, and the
  // match must be back in play with the ball on the centre spot.
  startMatch(state.match);
  kickoff(1);
  registerGoal(state.match, 0, rng);
  for (let i = 0; i < 60 * 2.7; i++) stepWith(scripted, dt);
  lines.push(`selftest afterGoalPhase=${state.match.phase} ballAtCentre=${Math.abs(state.ball.x - 480) < 40 && Math.abs(state.ball.y - 300) < 40}`);
  const text = lines.join(' | ');
  out.textContent = text;
  document.title = `SELFTEST ${text}`;
  return text;
}

// step() reads the module-level `input`; stepWith lets the self-test drive
// the same update code with scripted input instead.
let activeInput = input;
function stepWith(scripted, dt) {
  const prev = activeInput;
  activeInput = scripted;
  step(dt);
  activeInput = prev;
}

if (params.get('selftest') === '1') {
  // The step function uses `input` through a getter indirection below.
  runSelfTest();
  render(state.time);
} else if (params.get('shot')) {
  applyShot(state, params.get('shot'));
  render(state.time);
  // Keep the staged frame alive for the screenshot; the loop still runs so
  // the crowd bounces and the banner breathes.
  requestAnimationFrame(function shotFrame(now) {
    state.time += 0.016;
    render(state.time);
    requestAnimationFrame(shotFrame);
  });
} else {
  setInterval(handleMetaKeys, 50);
  requestAnimationFrame(frame);
}
