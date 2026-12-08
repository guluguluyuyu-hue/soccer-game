// The match: the clock, the score, the phases of a game (title, playing, the
// goal celebration, full time) and the crowd's reactions. A match lasts two
// minutes, or ends early when a team reaches three goals.
import { HOME, AWAY } from './pitch.js';

export const MATCH_SECONDS = 120;
export const WIN_GOALS = 3;

export function makeMatch() {
  return {
    phase: 'title', // title | play | goal | fulltime
    phaseT: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    banner: '',
    bannerT: 0,
    crowd: 0.15, // 0 calm .. 1 roaring
    crowdText: 'The crowd settles in…',
    scorer: -1,
    winner: -1, // 0 home, 1 away, 2 draw
    goals: [],
  };
}

const GOAL_LINES = [
  'GOOOAL! The crowd is on its feet!',
  'GOOOAL! What a finish!',
  'GOOOAL! Top bins — unstoppable!',
];
const SAVE_LINES = [
  'What a save! The keeper read it all the way.',
  'Off the woodwork! So close!',
];
const NEAR_LINES = [
  'Just wide! The crowd gasps.',
  ' inches away! The fans hold their breath.',
];

export function startMatch(match) {
  match.phase = 'play';
  match.phaseT = 0;
  match.clock = MATCH_SECONDS;
  match.score = [0, 0];
  match.goals = [];
  match.winner = -1;
  match.scorer = -1;
  match.banner = 'KICK-OFF!';
  match.bannerT = 1.6;
  match.crowdText = 'The whistle blows — we are underway!';
}

export function registerGoal(match, team, rng) {
  match.score[team]++;
  match.scorer = team;
  match.phase = 'goal';
  match.phaseT = 0;
  match.goals.push({ team, at: MATCH_SECONDS - match.clock });
  match.banner = 'GOOOAL!';
  match.bannerT = 2.4;
  match.crowd = 1;
  match.crowdText = GOAL_LINES[Math.floor(rng() * GOAL_LINES.length)];
}

export function registerNearMiss(match, kind, rng) {
  match.crowd = Math.max(match.crowd, 0.6);
  match.crowdText = kind === 'save'
    ? SAVE_LINES[Math.floor(rng() * SAVE_LINES.length)]
    : NEAR_LINES[Math.floor(rng() * NEAR_LINES.length)];
  match.banner = kind === 'save' ? 'SAVED!' : 'SO CLOSE!';
  match.bannerT = 1.4;
}

// Advance the clock and the phase timers. Returns 'kickoff' when the goal
// celebration ends and play restarts, 'fulltime' when the match is over.
export function updateMatch(match, dt) {
  match.phaseT += dt;
  match.bannerT = Math.max(0, match.bannerT - dt);
  match.crowd = Math.max(0.12, match.crowd - dt * 0.25);
  if (match.phase === 'play') {
    match.clock = Math.max(0, match.clock - dt);
    if (match.clock <= 0 || match.score[0] >= WIN_GOALS || match.score[1] >= WIN_GOALS) {
      match.phase = 'fulltime';
      match.phaseT = 0;
      match.winner = match.score[0] === match.score[1] ? 2 : match.score[0] > match.score[1] ? 0 : 1;
      match.banner = 'FULL TIME';
      match.bannerT = 0;
      match.crowd = 0.9;
      match.crowdText = match.winner === 2
        ? 'Honours even — what a game!'
        : `${match.winner === 0 ? HOME.name : AWAY.name} take the spoils!`;
      return 'fulltime';
    }
  } else if (match.phase === 'goal' && match.phaseT >= 2.6) {
    match.phase = 'play';
    match.phaseT = 0;
    match.banner = '';
    return 'kickoff';
  }
  return null;
}

export function clockText(match) {
  const s = Math.ceil(match.clock);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function resultText(match) {
  if (match.winner === 2) return 'It ends all square.';
  return `${match.winner === 0 ? HOME.name : AWAY.name} win ${match.score[0]}–${match.score[1]}.`;
}
