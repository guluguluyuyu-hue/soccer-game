// Staged scenes for screenshots (?shot=kickoff|play|goal|end). Each one sets up
// a real game state — the same objects the live game uses — and freezes it at
// a moment that shows the game at its best. Nothing is drawn by hand here.
import { PITCH } from './pitch.js';
import { resetBall } from './ball.js';
import { makeTeams } from './players.js';

function formation(state) {
  state.teams = makeTeams();
  resetBall(state.ball, 0);
  state.controlled = state.teams.home[3];
}

export function applyShot(state, name) {
  const m = state.match;
  formation(state);
  if (name === 'kickoff') {
    m.phase = 'play'; m.phaseT = 0;
    m.clock = 120; m.score = [0, 0]; m.goals = [];
    m.banner = 'KICK-OFF!'; m.bannerT = 99; m.crowd = 0.5;
    m.crowdText = 'The whistle blows — we are underway!';
    state.ball.x = 480; state.ball.y = 300;
  } else if (name === 'play') {
    m.phase = 'play'; m.phaseT = 0;
    m.clock = 72; m.score = [1, 0]; m.goals = [{ team: 0, at: 34 }];
    m.banner = ''; m.bannerT = 0; m.crowd = 0.55;
    m.crowdText = 'Ember press high — the crowd senses a second!';
    // Ember on the attack: the ball at the edge of the Harbor box, Mara
    // sprinting onto it, Harbor scrambling back.
    state.ball.x = 706; state.ball.y = 286; state.ball.vx = 260; state.ball.vy = 60;
    state.teams.home[3].x = 648; state.teams.home[3].y = 292; // Theo, on the ball
    state.teams.home[3].vx = 220; state.teams.home[3].sprinting = true;
    state.teams.home[1].x = 560; state.teams.home[1].y = 200;
    state.teams.home[2].x = 590; state.teams.home[2].y = 430;
    state.teams.away[1].x = 760; state.teams.away[1].y = 230;
    state.teams.away[2].x = 780; state.teams.away[2].y = 380;
    state.teams.away[3].x = 740; state.teams.away[3].y = 320;
    state.teams.away[0].x = PITCH.right - 40; state.teams.away[0].y = 272;
    state.controlled = state.teams.home[3];
  } else if (name === 'goal') {
    m.phase = 'goal'; m.phaseT = 1.1;
    m.clock = 58; m.score = [2, 1];
    m.goals = [{ team: 0, at: 34 }, { team: 1, at: 51 }, { team: 0, at: 62 }];
    m.banner = 'GOOOAL!'; m.bannerT = 99; m.crowd = 1;
    m.crowdText = 'GOOOAL! What a finish!';
    m.scorer = 0;
    // The ball is in the net; the scorer wheels away, Harbor's keeper beaten.
    state.ball.x = PITCH.right + 12; state.ball.y = 268; state.ball.z = 0;
    state.teams.home[3].x = 800; state.teams.home[3].y = 240;
    state.teams.home[1].x = 700; state.teams.home[1].y = 200;
    state.teams.home[2].x = 720; state.teams.home[2].y = 380;
    state.teams.away[0].x = PITCH.right - 60; state.teams.away[0].y = 300;
    state.teams.away[3].x = 820; state.teams.away[3].y = 340;
    state.controlled = state.teams.home[3];
  } else if (name === 'end') {
    m.phase = 'fulltime'; m.phaseT = 0;
    m.clock = 0; m.score = [2, 1]; m.winner = 0;
    m.goals = [{ team: 0, at: 34 }, { team: 1, at: 51 }, { team: 0, at: 62 }];
    m.banner = 'FULL TIME'; m.bannerT = 0; m.crowd = 0.9;
    m.crowdText = 'Ember FC take the spoils!';
    state.ball.x = 620; state.ball.y = 320;
    state.teams.home[1].x = 500; state.teams.home[1].y = 220;
    state.teams.home[2].x = 540; state.teams.home[2].y = 400;
    state.teams.home[3].x = 600; state.teams.home[3].y = 300;
    state.controlled = state.teams.home[3];
  }
  return true;
}
