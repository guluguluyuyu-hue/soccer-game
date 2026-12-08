// The pitch: its measurements and everything drawn on it — grass stripes,
// markings, goals with nets, the crowd around the touchlines, the players and
// the ball. All coordinates live in pitch space (the canvas is 960x600).

export const PITCH = {
  left: 34, top: 34, right: 926, bottom: 566,
  goalTop: 250, goalBottom: 350, goalDepth: 30, crossbar: 26,
};

export const HOME = { name: 'Ember FC', short: 'EMB', color: '#e8491d', trim: '#ffd23f', dark: '#8f2a10' };
export const AWAY = { name: 'Harbor City', short: 'HAR', color: '#2563eb', trim: '#e8f1ff', dark: '#123a8f' };

function stripes(ctx) {
  const { left, top, right, bottom } = PITCH;
  const bands = 10;
  const w = (right - left) / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(left + i * w, top, w + 1, bottom - top);
  }
}

function markings(ctx) {
  const { left, top, right, bottom, goalTop, goalBottom } = PITCH;
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const x0 = side === 1 ? left : right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(side === 1 ? left : right - 118, cy - 132, 118, 264);
    ctx.strokeRect(side === 1 ? left : right - 52, cy - 78, 52, 156);
    ctx.beginPath(); ctx.arc(x0 + dir * 82, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    // Corner arcs.
  }
  const corners = [
    [left, top, 0, Math.PI / 2],
    [right, top, Math.PI / 2, Math.PI],
    [left, bottom, -Math.PI / 2, 0],
    [right, bottom, Math.PI, Math.PI * 1.5],
  ];
  for (const [cxp, cyp, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cxp, cyp, 12, a0, a1);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const { left, right, goalTop, goalBottom, goalDepth } = PITCH;
  const x0 = side === 1 ? left - goalDepth : right;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, goalTop, goalDepth, goalBottom - goalTop);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.strokeRect(x0, goalTop, goalDepth, goalBottom - goalTop);
  // Net mesh.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let x = x0 + 6; x < x0 + goalDepth; x += 6) {
    ctx.beginPath(); ctx.moveTo(x, goalTop); ctx.lineTo(x, goalBottom); ctx.stroke();
  }
  for (let y = goalTop + 8; y < goalBottom; y += 8) {
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + goalDepth, y); ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(side === 1 ? left - 2 : right - 2, goalTop - 4, 4, 8);
  ctx.fillRect(side === 1 ? left - 2 : right - 2, goalBottom - 4, 4, 8);
}

// The crowd: rows of tiny supporters around the pitch who bounce when excited.
export function drawCrowd(ctx, excitement, t) {
  const { left, top, right, bottom } = PITCH;
  const colors = ['#ffd23f', '#f8fafc', '#e8491d', '#2563eb', '#ff8fa3', '#7dd3fc', '#fda4af'];
  const bounce = excitement * 5;
  let i = 0;
  const dot = (x, y) => {
    const b = Math.abs(Math.sin(t * 6 + i * 1.7)) * bounce;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.arc(x, y - b, 3.2, 0, Math.PI * 2); ctx.fill();
    i++;
  };
  for (let x = left + 6; x < right; x += 13) { dot(x, 14); dot(x, 586); }
  for (let y = top + 10; y < bottom; y += 13) { dot(14, y); dot(946, y); }
}

export function drawPitch(ctx, excitement, t) {
  ctx.fillStyle = '#123f22';
  ctx.fillRect(0, 0, 960, 600);
  stripes(ctx);
  markings(ctx);
  drawGoal(ctx, 1);
  drawGoal(ctx, -1);
  drawCrowd(ctx, excitement, t);
}

export function drawPlayer(ctx, p, controlled, t) {
  const team = p.team === 0 ? HOME : AWAY;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // Body: kit circle with trim ring and number.
  ctx.fillStyle = team.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Goalkeeper wears a bright bib.
  if (p.role === 'gk') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(p.x, p.y - 15, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Sprint puff when tired legs give out: a small stamina ring under the controlled player.
  if (controlled) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 19 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
    // Stamina arc above the player.
    ctx.strokeStyle = p.stamina > 25 ? '#4ade80' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 21, 8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100); ctx.stroke();
  }
}

export function drawBall(ctx, ball) {
  // Shadow shrinks as the ball rises (z), the ball itself lifts off the grass.
  const z = ball.z || 0;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8 - Math.min(3, z * 0.06), 3.5, 0, 0, Math.PI * 2); ctx.fill();
  const by = ball.y - z;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(ball.x, by, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ball.x, by, 8, 0, Math.PI * 2); ctx.stroke();
  // Classic pentagon patches, rotated as the ball rolls.
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(ball.x, by, 3, 0, Math.PI * 2); ctx.fill();
  const a = ball.spin || 0;
  for (let k = 0; k < 3; k++) {
    const ang = a + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(ang) * 6, by + Math.sin(ang) * 6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion trail when it travels fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 6, by - (ball.vy / speed) * 6);
    ctx.stroke();
  }
}
