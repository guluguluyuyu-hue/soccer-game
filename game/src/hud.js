// The HUD: the scoreboard and clock, the big banners, the title screen, the
// full-time screen and the controls hint. Everything is drawn on the canvas
// so the screenshots show the whole game at a glance.
import { HOME, AWAY } from './pitch.js';
import { clockText, resultText, WIN_GOALS } from './match.js';

export function drawScoreboard(ctx, match) {
  const w = 340, h = 40, x = (960 - w) / 2, y = 8;
  ctx.fillStyle = 'rgba(8, 20, 12, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = HOME.color;
  ctx.fillText(HOME.short, x + 52, y + h / 2 + 1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = AWAY.color;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(AWAY.short, x + w - 52, y + h / 2 + 1);
  // Clock chip, right of the score.
  ctx.fillStyle = 'rgba(8, 20, 12, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x + w + 8, y, 74, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(clockText(match), x + w + 45, y + h / 2 + 1);
  // Match shape chip, left of the score.
  ctx.fillStyle = 'rgba(8, 20, 12, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x - 108, y, 100, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#e8f1ff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`FIRST TO ${WIN_GOALS}`, x - 58, y + h / 2 + 1);
}

export function drawBanner(ctx, match, t) {
  if (match.bannerT <= 0 || !match.banner) return;
  const a = Math.min(1, match.bannerT);
  const pop = 1 + Math.sin(Math.min(1, match.phaseT * 4) * Math.PI) * 0.06;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(480, 210);
  ctx.scale(pop, pop);
  ctx.font = '900 64px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(match.banner, 0, 0);
  ctx.fillStyle = match.banner === 'GOOOAL!' ? '#ffd23f' : '#fff';
  ctx.fillText(match.banner, 0, 0);
  ctx.restore();
  // Crowd reaction line under the banner.
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'italic 600 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6;
  ctx.fillText(match.crowdText, 480, 258);
  ctx.restore();
  void t;
}

export function drawHint(ctx, match) {
  if (match.phase !== 'play') return;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
  ctx.fillText('WASD / arrows to move · Shift to sprint · Space or click to pass / shoot · R to restart', 480, 556);
  ctx.shadowBlur = 0;
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(6, 16, 10, 0.62)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 58px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14;
  ctx.fillText('SUNSET STRIKERS', 480, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = '600 21px sans-serif';
  ctx.fillText(`${HOME.name}  vs  ${AWAY.name}  —  first to ${WIN_GOALS}, or two minutes`, 480, 214);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#d7e5db';
  ctx.fillText('You are Ember FC, in orange. Control switches to the Ember player nearest the ball.', 480, 246);
  ctx.fillText('Pass with a click toward a teammate, shoot with Space or a click at goal.', 480, 270);
  ctx.fillText('Sprint with Shift — but watch the stamina ring: tired legs run slower.', 480, 294);
  const blink = 0.55 + Math.sin(t * 3) * 0.45;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press Enter or click to kick off', 480, 356);
  ctx.restore();
  ctx.fillStyle = '#9db8a6';
  ctx.font = '13px sans-serif';
  ctx.fillText('WASD / arrows move · Shift sprint · Space / click pass & shoot · R restart', 480, 420);
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6, 16, 10, 0.72)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 52px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
  ctx.fillText('FULL TIME', 480, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${HOME.short} ${match.score[0]}  –  ${match.score[1]} ${AWAY.short}`, 480, 252);
  ctx.font = '600 20px sans-serif';
  ctx.fillText(resultText(match), 480, 296);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#d7e5db';
  const goals = match.goals.map((g) => `${g.team === 0 ? HOME.short : AWAY.short} ${Math.floor(g.at / 60)}:${String(Math.floor(g.at % 60)).padStart(2, '0')}`).join('   ·   ');
  ctx.fillText(goals || 'No goals — a defensive masterclass.', 480, 332);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R or click to play again', 480, 392);
}
