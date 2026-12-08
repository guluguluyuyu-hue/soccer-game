// The players: two teams of four (a goalkeeper and three outfielders), the
// human's controlled player, stamina for sprinting, and the AI — opponents who
// chase, dribble, pass and shoot, teammates who hold their shape, and
// goalkeepers who track the ball and dive.
//
// Possession is sticky: whoever owns the ball keeps it while they dribble, and
// a defender wins it back only by pressing the ball carrier for a beat
// (pressT) — so shaping a move, passing early and shooting before the press
// lands is how attacks survive.
import { PITCH, HOME, AWAY } from './pitch.js';
import { kickBall } from './ball.js';
import { range } from './rng.js';

const NAMES = {
  home: ['Mara', 'Juno', 'Theo', 'Kip'],
  away: ['Ravi', 'Sena', 'Otto', 'Finn'],
};

function makePlayer(team, role, num, x, y) {
  return {
    team, role, num,
    name: NAMES[team === 0 ? 'home' : 'away'][num - 1] || `P${num}`,
    x, y, vx: 0, vy: 0,
    home: { x, y },
    stamina: 100,
    sprinting: false,
    kickCooldown: 0,
    stealCooldown: 0,
  };
}

// Formations: Ember (home) line up left, attacking right; Harbor mirror them.
export function makeTeams() {
  const home = [
    makePlayer(0, 'gk', 1, PITCH.left + 26, 300),
    makePlayer(0, 'out', 2, PITCH.left + 190, 190),
    makePlayer(0, 'out', 3, PITCH.left + 190, 410),
    makePlayer(0, 'out', 4, PITCH.left + 300, 300),
  ];
  const away = [
    makePlayer(1, 'gk', 1, PITCH.right - 26, 300),
    makePlayer(1, 'out', 2, PITCH.right - 190, 190),
    makePlayer(1, 'out', 3, PITCH.right - 190, 410),
    makePlayer(1, 'out', 4, PITCH.right - 300, 300),
  ];
  return { home, away };
}

export function allPlayers(teams) {
  return [...teams.home, ...teams.away];
}

export function teamGoalX(team) {
  // The goal this team attacks.
  return team === 0 ? PITCH.right : PITCH.left;
}

export function teamOwnGoalX(team) {
  return team === 0 ? PITCH.left : PITCH.right;
}

function nearestTo(players, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return { player: best, dist: bd };
}

// Possession: a fast or high ball is loose; an owner keeps the ball while
// they stay close to it; a loose ball is picked up by the nearest player.
// A defender pressing the carrier for PRESS_TIME steals it.
const PRESS_TIME = 0.55;

export function updatePossession(teams, ball, dt) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380 || ball.z > 24) {
    ball.owner = null;
    ball.pressBy = null; ball.pressT = 0;
    return;
  }
  if (ball.owner) {
    const o = ball.owner;
    if (Math.hypot(o.x - ball.x, o.y - ball.y) > 42) {
      ball.owner = null; ball.pressBy = null; ball.pressT = 0;
    }
    return;
  }
  const { player, dist } = nearestTo(allPlayers(teams), ball.x, ball.y);
  if (player && dist < 28 && player.stealCooldown <= 0) {
    ball.owner = player;
    ball.lastTouch = player.team;
  }
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const s = Math.min(speed, (d / dt) * 0.5 + speed * 0.4);
  p.vx += ((dx / d) * s - p.vx) * Math.min(1, dt * 10);
  p.vy += ((dy / d) * s - p.vy) * Math.min(1, dt * 10);
}

function applyMotion(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PITCH.left - 24, Math.min(PITCH.right + 24, p.x));
  p.y = Math.max(PITCH.top - 10, Math.min(PITCH.bottom + 10, p.y));
}

function drainStamina(p, sprinting, dt) {
  if (sprinting) p.stamina = Math.max(0, p.stamina - 26 * dt);
  else p.stamina = Math.min(100, p.stamina + 13 * dt);
}

// The human's controlled player: the Ember outfielder nearest the ball.
// Control switches only when another is clearly closer, so it never flickers.
export function pickControlled(teams, ball, current) {
  const outs = teams.home.filter((p) => p.role === 'out');
  const { player, dist } = nearestTo(outs, ball.x, ball.y);
  if (!current) return player;
  const curDist = Math.hypot(current.x - ball.x, current.y - ball.y);
  return dist < curDist - 26 ? player : current;
}

// A pass target: the teammate best placed ahead of the holder.
function bestPassTarget(holder, mates, ball) {
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    if (m === holder || m.role === 'gk') continue;
    const forward = holder.team === 0 ? m.x - holder.x : holder.x - m.x;
    const score = forward * 1.4 - Math.hypot(m.x - ball.x, m.y - ball.y) * 0.4;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// Decide a kick for an AI holder: shoot when close to goal, pass when a
// teammate is better placed, otherwise keep dribbling.
function aiKick(holder, teams, ball, rng) {
  const goalX = teamGoalX(holder.team);
  const goalY = 300;
  const distGoal = Math.hypot(goalX - ball.x, goalY - ball.y);
  const mates = holder.team === 0 ? teams.home : teams.away;
  if (distGoal < 280 && rng() < 0.4) {
    const corner = rng() < 0.5 ? PITCH.goalTop + 22 : PITCH.goalBottom - 22;
    kickBall(ball, holder, goalX, corner + range(rng, -14, 14), 580, 120);
    ball.lastTouch = holder.team;
    return 'shoot';
  }
  const target = bestPassTarget(holder, mates, ball);
  if (target && rng() < 0.45) {
    kickBall(ball, holder, target.x, target.y, 360, 40);
    ball.lastTouch = holder.team;
    return 'pass';
  }
  return null;
}

export function updatePlayers(teams, ball, input, controlled, rng, dt) {
  updatePossession(teams, ball, dt);
  const holder = ball.owner;
  const events = [];

  for (const p of allPlayers(teams)) {
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    const isControlled = p === controlled;
    const isHolder = p === holder;
    let sprint = false;

    if (p.role === 'gk') {
      // Goalkeeper: hold the line, shuffle with the ball. A keeper who
      // gathers the ball clears it upfield at once.
      if (isHolder) {
        const mates = p.team === 0 ? teams.home : teams.away;
        const target = bestPassTarget(p, mates, ball) || { x: 480, y: 300 };
        kickBall(ball, p, target.x, target.y, 420, 60);
        ball.lastTouch = p.team;
        p.kickCooldown = 0.6;
        events.push({ type: 'pass', team: p.team });
      }
      const gx = teamOwnGoalX(p.team) + (p.team === 0 ? 18 : -18);
      const ty = 300 + (ball.y - 300) * 0.6;
      moveToward(p, gx, ty, 190, dt);
      // Dive: only once the shot is close, and after a beat of reaction.
      // The keeper reads where the ball will cross the line, not where it is.
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      const incoming = p.team === 0 ? ball.vx < -260 : ball.vx > 260;
      const close = Math.abs(ball.x - gx) < 320;
      if (incoming && ballSpeed > 300 && close && ball.z < 30) {
        p.reactT = (p.reactT || 0) + dt;
        if (p.reactT > 0.08) {
          const tHit = (gx - ball.x) / (ball.vx || 1);
          const yCross = ball.y + ball.vy * Math.max(0, tHit);
          const cy = Math.max(PITCH.goalTop + 6, Math.min(PITCH.goalBottom - 6, yCross));
          moveToward(p, gx, cy, 520, dt);
          sprint = true;
        }
      } else {
        p.reactT = 0;
      }
    } else if (isControlled) {
      const mv = input.moveVector();
      const hasBall = ball.owner === p;
      const wantSprint = input.sprint && p.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
      sprint = wantSprint;
      // Sprinting with the ball is slower: the press can catch a dribbler
      // who just runs, so attacks have to pass or shoot before it lands.
      const speed = wantSprint ? (hasBall ? 260 : 300) : 215;
      p.vx += (mv.x * speed - p.vx) * Math.min(1, dt * 12);
      p.vy += (mv.y * speed - p.vy) * Math.min(1, dt * 12);
    } else if (p.team === 1) {
      // Harbor AI: nearest outfielder hunts the ball; the holder drives at goal.
      const mates = teams.away;
      const { player: chaser } = nearestTo(mates.filter((q) => q.role === 'out'), ball.x, ball.y);
      if (isHolder) {
        moveToward(p, teamGoalX(1), 300 + (p.y - 300) * 0.2, 195, dt);
        if (p.kickCooldown <= 0) {
          const did = aiKick(p, teams, ball, rng);
          if (did) { p.kickCooldown = 0.9; events.push({ type: did, team: 1 }); }
        }
      } else if (p === chaser) {
        // Cut the carrier off: run at where the ball is going, not where it is.
        moveToward(p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, 215, dt);
      } else {
        // Support: hold a goal-side shape between the ball and our goal.
        const sx = p.home.x + (ball.x - 480) * 0.25;
        const sy = p.home.y + (ball.y - 300) * 0.3;
        moveToward(p, sx, sy, 180, dt);
      }
    } else {
      // Ember teammates without the ball: push up into space, stay goal-side.
      const sx = p.home.x + (ball.x - 480) * 0.35;
      const sy = p.home.y + (ball.y - 300) * 0.35;
      moveToward(p, sx, sy, 185, dt);
    }

    drainStamina(p, sprint, dt);
    p.sprinting = sprint;
    applyMotion(p, dt);
  }

  // Pressing: a defender glued to the carrier steals the ball after a beat.
  if (holder) {
    const foes = holder.team === 0 ? teams.away : teams.home;
    const { player: presser, dist } = nearestTo(foes.filter((q) => q.role === 'out'), ball.x, ball.y);
    if (presser && dist < 20 && presser.stealCooldown <= 0) {
      if (ball.pressBy === presser) ball.pressT += dt;
      else { ball.pressBy = presser; ball.pressT = dt; }
      if (ball.pressT >= PRESS_TIME) {
        ball.owner = presser;
        ball.lastTouch = presser.team;
        holder.stealCooldown = 0.8;
        ball.pressBy = null; ball.pressT = 0;
        events.push({ type: 'steal', team: presser.team });
      }
    } else {
      ball.pressBy = null; ball.pressT = 0;
    }
  }

  // Dribbling: the holder nudges the ball along with them.
  if (ball.owner && ball.z < 24) {
    const h = ball.owner;
    const dx = ball.x - h.x, dy = ball.y - h.y;
    const d = Math.hypot(dx, dy) || 1;
    const push = Math.max(0, 26 - d);
    ball.x += (dx / d) * push * 0.5 + h.vx * dt * 0.55;
    ball.y += (dy / d) * push * 0.5 + h.vy * dt * 0.55;
    ball.vx = h.vx * 0.55;
    ball.vy = h.vy * 0.55;
  }

  // The human's kicks: Space, or a click that aims the kick at the cursor.
  if (controlled && ball.owner === controlled && controlled.kickCooldown <= 0) {
    for (const kick of input.takeKicks()) {
      const goalX = teamGoalX(0);
      const distGoal = Math.hypot(goalX - ball.x, 300 - ball.y);
      let tx, ty, power, lift, kind;
      if (kick.mouse) {
        tx = kick.x; ty = kick.y;
        const d = Math.hypot(tx - ball.x, ty - ball.y);
        const towardGoal = (goalX - ball.x) * (tx - ball.x) > 0;
        power = towardGoal && d > 200 ? 600 : 380;
        lift = towardGoal && d > 200 ? 130 : 50;
        kind = towardGoal && d > 200 ? 'shoot' : 'pass';
      } else if (distGoal < 320) {
        const corner = ball.y < 300 ? PITCH.goalBottom - 24 : PITCH.goalTop + 24;
        tx = goalX; ty = corner;
        power = 600; lift = 130; kind = 'shoot';
      } else {
        const target = bestPassTarget(controlled, teams.home, ball);
        if (target) { tx = target.x; ty = target.y; }
        else { tx = goalX; ty = 300; }
        power = 380; lift = 45; kind = 'pass';
      }
      kickBall(ball, controlled, tx, ty, power, lift);
      ball.lastTouch = 0;
      controlled.kickCooldown = 0.55;
      events.push({ type: kind, team: 0 });
      break; // one kick per frame
    }
  } else {
    input.takeKicks(); // swallow stale kicks while the ball is elsewhere
  }

  return events;
}

// Reset both teams to their kick-off formation; `kickingOff` takes the ball.
export function resetTeams(teams, kickingOff) {
  const fresh = makeTeams();
  teams.home = fresh.home;
  teams.away = fresh.away;
  void kickingOff;
}

export { HOME, AWAY };
