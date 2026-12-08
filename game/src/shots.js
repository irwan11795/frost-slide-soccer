// FROST SLIDE — shots.js
// One job: the staged states for screenshots. ?shot=start|play|cover|shot
// |goal|end picks a frozen, deterministic frame; ?seed= sets its seed.
// A staged frame never ticks: the clock, the score and the labels stay put
// so a screenshot renders the same pixels every run.

import { newMatch, PHASES, logEvent } from './match.js';

function base(seed) {
  const m = newMatch(seed);
  m.log = [];
  return m;
}

export function stagedMatch(shot, seed) {
  const m = base(seed);
  switch (shot) {
    case 'start': {
      // Kickoff, 0-0, 1'. The opening frame.
      m.phase = PHASES.KICKOFF;
      logEvent(m, 'Kickoff — Matchday 3');
      logEvent(m, '6 clubs · 5 matchdays');
      return { match: m, ui: {} };
    }
    case 'play': {
      // Mid first half, building an attack.
      m.minute = 34;
      m.position = 58;
      m.phase = PHASES.BUILD;
      m.press = 22;
      m.pressLevel = 1;
      m.sprint = 78;
      m.stats.passes = 11;
      m.stats.slideMetres = 74;
      logEvent(m, 'NYSTROM → HALVORSEN');
      logEvent(m, 'FROST build the middle');
      return { match: m, ui: {} };
    }
    case 'cover': {
      // The cover: 89', 2-1, final-minute peak jeopardy. Shoot or cutback?
      // Timeline: 67' shot 1-0, 71' HALVORSEN goal 2-0, 84' FLARE pulls one
      // back 2-1, FT 2-1. The receipt must sit between the 71' goal frame
      // (8 shots / 26 passes) and full time (9 / 31).
      m.minute = 89;
      m.homeGoals = 2;
      m.awayGoals = 1;
      m.position = 82;
      m.phase = PHASES.FINAL_THIRD;
      m.press = 55;
      m.pressLevel = 2;
      m.sprint = 61;
      m.slideChargeM = 22;
      m.stats = { shots: 8, shotsOnTarget: 5, passes: 28, slides: 5, slideMetres: 96, tackles: 4 };
      m.possessionHome = 58;
      logEvent(m, 'HALVORSEN 71\' — 2-0');
      logEvent(m, 'PRESS Lv2 — 8 M AWAY');
      logEvent(m, 'SLIDE BANK 22/30 M');
      logEvent(m, 'FLARE 84\' — 2-1');
      return {
        match: m,
        ui: { forcedBigText: `89' — LAST CHANCE`, forcedSubText: 'SHOOT NOW or CUTBACK?' },
      };
    }
    case 'shot': {
      // The shot in flight, slide bank paying for it.
      m.minute = 67;
      m.homeGoals = 1;
      m.awayGoals = 0;
      m.position = 88;
      m.phase = PHASES.SHOT;
      m.press = 40;
      m.pressLevel = 2;
      m.sprint = 54;
      m.shotCharged = true;
      m.stats = { shots: 6, shotsOnTarget: 3, passes: 21, slides: 4, slideMetres: 79, tackles: 2 };
      m.possessionHome = 57;
      logEvent(m, 'HALVORSEN shoots!');
      logEvent(m, 'SLIDE 14 M — +1 SHOT');
      return {
        match: m,
        ui: {
          forcedBigText: 'SHOT!',
          slideLabel: { text: 'SLIDE 14 M — PAYS +1 SHOT', until: Number.POSITIVE_INFINITY },
        },
      };
    }
    case 'goal': {
      // The goal: scorer and minute named in the frame.
      m.minute = 71;
      m.homeGoals = 2;
      m.awayGoals = 0;
      m.phase = PHASES.GOAL;
      m.scorer = { name: 'R. HALVORSEN', minute: 71 };
      m.position = 50;
      m.possession = 'away'; // EMBER kick off after the goal
      m.sprint = 58;
      m.stats = { shots: 8, shotsOnTarget: 5, passes: 26, slides: 5, slideMetres: 91, tackles: 3 };
      m.possessionHome = 58;
      logEvent(m, `GOAL! HALVORSEN 71'`);
      logEvent(m, 'FROST double the lead');
      return { match: m, ui: {} };
    }
    case 'end': {
      // Full time: the ledger and the season table.
      m.minute = 90;
      m.homeGoals = 2;
      m.awayGoals = 1;
      m.over = true;
      m.phase = PHASES.FULL_TIME;
      m.sprint = 22;
      m.stats = { shots: 9, shotsOnTarget: 5, passes: 31, slides: 6, slideMetres: 148, tackles: 4 };
      m.possessionHome = 58;
      logEvent(m, `FULL TIME — FROST WIN`);
      logEvent(m, `GOAL! HALVORSEN 71'`);
      return { match: m, ui: {} };
    }
    default:
      return null;
  }
}
