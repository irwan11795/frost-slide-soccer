// FROST SLIDE — match.js
// One job: the match itself. Clock, score, phases, goals, slide charge,
// sprint bank, possession, the receipt/ledger, and the season table.
// Rendering lives in render.js; input lives in input.js; AI lives in ai.js.

import { HOME, AWAY, SEASON, SLIDE, TUNING } from './config.js';
import { mulberry32, roll, pick } from './random.js';

export const PHASES = {
  KICKOFF: 'kickoff',
  BUILD: 'build', // FROST have the ball, building an attack
  FINAL_THIRD: 'final', // in range: shooting opens up
  SHOT: 'shot', // a shot is flying
  GOAL: 'goal', // celebrating a goal
  DEFEND: 'defend', // EMBER have the ball, FROST must win it back
  FULL_TIME: 'fulltime',
};

// Which photo variant each phase shows.
export const PHASE_SCENE = {
  kickoff: 'kickoff',
  build: 'attack',
  final: 'attack',
  shot: 'shot',
  goal: 'goal',
  defend: 'attack',
  fulltime: 'fulltime',
};

export function newMatch(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    minute: 1,
    clockAcc: 0, // real seconds banked toward the next game minute
    homeGoals: 0,
    awayGoals: 0,
    phase: PHASES.KICKOFF,
    phaseTime: 0, // seconds spent in this phase
    position: 50, // field position 0 (own goal) .. 100 (their goal)
    possession: 'home', // 'home' | 'away'
    press: 0, // EMBER press 0..100; at 100 they shoot
    pressLevel: 1, // 1..3, shown as the threat level
    idleTime: 0, // seconds since the player's last action
    sprint: 100, // sprint bank 0..100, drains in the cold
    slideChargeM: 0, // slide metres banked toward +1 SHOT
    shotCharged: false, // next shot carries +1 SHOT
    lastSlideM: 0, // metres of the last pass's slide, labelled in frame
    lastAction: 'Kickoff — Matchday 3',
    scorer: null, // { name, minute } of the last goal
    log: ['Kickoff — Matchday 3', '6 clubs · 5 matchdays'],
    stats: { shots: 0, shotsOnTarget: 0, passes: 0, slides: 0, slideMetres: 0, tackles: 0 },
    possessionHome: 50, // running possession share for FROST
    possessionTicks: 0,
    lane: 0, // attack lane: -1 left, 0 centre, 1 right (steered with A/D)
    pendingShot: null, // a shot in flight, resolved 1.2 s after it is struck
    over: false,
    restartAt: 0,
  };
}

export function logEvent(m, text) {
  m.log.unshift(text);
  if (m.log.length > 6) m.log.pop();
  m.lastAction = text;
}

// A pass: the ball slides 8-18 m down the icy pitch. The slide distance is
// labelled in the frame and banked toward the next charged shot.
export function doPass(m) {
  if (m.over || m.phase === PHASES.SHOT || m.phase === PHASES.GOAL) return false;
  if (m.possession !== 'home') return false;
  const slideM = Math.round(roll(m.rng, SLIDE.passMinM, SLIDE.passMaxM));
  const coldPenalty = m.sprint < TUNING.lowStamina ? 0.7 : 1;
  const gain = Math.round(roll(m.rng, TUNING.passGainMin, TUNING.passGainMax) * coldPenalty);
  m.position = Math.min(96, m.position + gain);
  m.lastSlideM = slideM;
  m.slideChargeM += slideM;
  m.stats.passes++;
  m.stats.slideMetres += slideM;
  m.idleTime = 0;
  const passer = pick(m.rng, HOME.players.filter((p) => p.pos !== 'GK'));
  const receiver = pick(m.rng, HOME.players.filter((p) => p.pos !== 'GK' && p.name !== passer.name));
  logEvent(m, `${passer.name} → ${receiver.name} · SLIDE ${slideM} M`);
  if (m.slideChargeM >= SLIDE.chargePerShotM && !m.shotCharged) {
    m.shotCharged = true;
    m.slideChargeM = 0;
    logEvent(m, `SLIDE BANK FULL — next shot PAYS +1 SHOT`);
  }
  if (m.position >= TUNING.shootFromPosition) m.phase = PHASES.FINAL_THIRD;
  else if (m.phase === PHASES.KICKOFF) m.phase = PHASES.BUILD;
  return true;
}

// A sprint bursts forward and drains the sprint bank; the cold drains it too.
export function doSprint(m) {
  if (m.over || m.possession !== 'home') return false;
  if (m.sprint < 10) {
    logEvent(m, 'Sprint bank empty — frozen legs, pass instead');
    return false;
  }
  m.sprint = Math.max(0, m.sprint - TUNING.sprintDrain);
  m.position = Math.min(96, m.position + TUNING.sprintGain);
  m.idleTime = 0;
  logEvent(m, `Sprint burst +${TUNING.sprintGain} M · bank ${Math.round(m.sprint)}`);
  if (m.position >= TUNING.shootFromPosition) m.phase = PHASES.FINAL_THIRD;
  return true;
}

// A slide tackle: on ice it reaches 8 m instead of 6 m. Only wins the ball
// back while defending; it is the counter to the EMBER press.
export function doSlide(m) {
  if (m.over) return false;
  m.stats.slides++;
  m.idleTime = 0;
  if (m.possession !== 'away') {
    logEvent(m, `Slide tackle — ${SLIDE.tackleReachIceM} M reach on the ice, no ball to win`);
    return false;
  }
  const reach = SLIDE.tackleReachIceM;
  const need = 4 + m.pressLevel * 2; // press level sets how far the ball is
  if (reach >= need) {
    m.possession = 'home';
    m.press = 15;
    m.pressLevel = 1;
    m.position = 45;
    m.phase = PHASES.BUILD;
    m.stats.tackles++;
    logEvent(m, `SLIDE WINS IT BACK — ${reach} M reach beats the press`);
    return true;
  }
  logEvent(m, `Slide misses — press too tight at level ${m.pressLevel}`);
  return false;
}

// A shot: power from position, stamina and the banked slide charge.
// The shot flies for 1.2 s (the SHOT photo), then resolveShot settles it:
// goal, save, or miss. The scorer is named.
export function doShoot(m) {
  if (m.over || m.possession !== 'home') return false;
  if (m.position < TUNING.shootFromPosition) {
    logEvent(m, `Too far to shoot — build to ${TUNING.shootFromPosition} M first (now ${Math.round(m.position)})`);
    return false;
  }
  if (m.phase === PHASES.SHOT) return false;
  const shooter = pick(m.rng, HOME.players.filter((p) => p.pos === 'FW'));
  const power = Math.round(
    TUNING.shotBase +
      (m.position / 100) * TUNING.shotPositionBonus +
      (m.sprint / 100) * TUNING.shotStaminaBonus +
      (m.shotCharged ? SLIDE.shotBonus : 0),
  );
  const save = Math.round(TUNING.keeperSave + roll(m.rng, -TUNING.keeperVariance, TUNING.keeperVariance));
  m.stats.shots++;
  m.pendingShot = { shooter, power, save, charged: m.shotCharged };
  m.shotCharged = false;
  m.phase = PHASES.SHOT;
  m.phaseTime = 0;
  logEvent(m, `${shooter.name} shoots — power ${power} vs keeper ${save}`);
  return true;
}

function resolveShot(m) {
  const s = m.pendingShot;
  m.pendingShot = null;
  if (!s) {
    m.phase = PHASES.FINAL_THIRD;
    return;
  }
  if (s.power > s.save) {
    m.stats.shotsOnTarget++;
    m.homeGoals++;
    m.scorer = { name: s.shooter.name, minute: m.minute };
    m.phase = PHASES.GOAL;
    m.phaseTime = 0;
    m.position = 50;
    logEvent(m, `GOAL! ${s.shooter.name} ${m.minute}' · power ${s.power} beats ${s.save}${s.charged ? ' (+1 SHOT)' : ''}`);
  } else if (s.power > s.save - 12) {
    m.stats.shotsOnTarget++;
    logEvent(m, `Saved! ${s.shooter.name} ${s.power} vs keeper ${s.save} — corner, still FROST ball`);
    m.phase = PHASES.FINAL_THIRD;
  } else {
    logEvent(m, `Off target — ${s.shooter.name} ${s.power} vs keeper ${s.save}, goal kick EMBER`);
    m.possession = 'away';
    m.phase = PHASES.DEFEND;
    m.press = 30;
  }
}

// The away attack: when the press fills, EMBER shoot. Our keeper saves or not.
export function awayShoot(m) {
  const shooter = pick(m.rng, AWAY.players.filter((p) => p.pos === 'FW'));
  const power = Math.round(TUNING.awayShotBase + roll(m.rng, -8, 14));
  const save = Math.round(TUNING.awayKeeperSave + roll(m.rng, -8, 8));
  if (power > save) {
    m.awayGoals++;
    m.scorer = { name: shooter.name, minute: m.minute, away: true };
    m.phase = PHASES.GOAL;
    m.phaseTime = 0;
    m.position = 50;
    logEvent(m, `EMBER GOAL — ${shooter.name} ${m.minute}' · ${power} beats I. BERG ${save}`);
  } else {
    logEvent(m, `I. BERG SAVES — ${shooter.name} ${power} vs ${save}, FROST ball`);
    m.possession = 'home';
    m.phase = PHASES.BUILD;
    m.position = 40;
  }
  m.press = 20;
  m.pressLevel = 1;
}

// One simulation step (dt in real seconds). Clock, cold drain, press, phases.
export function tick(m, dt) {
  if (m.over) return;
  m.phaseTime += dt;
  // The compressed clock: 1 game minute per 2 real seconds.
  m.clockAcc += dt;
  while (m.clockAcc >= TUNING.secondsPerMinute) {
    m.clockAcc -= TUNING.secondsPerMinute;
    m.minute++;
    if (m.minute > TUNING.fullTimeMinute) {
      const level = m.homeGoals === m.awayGoals;
      if (level && m.minute <= TUNING.fullTimeMinute + TUNING.stoppageMinutes) {
        if (m.minute === TUNING.fullTimeMinute + 1) logEvent(m, `90' — level, +${TUNING.stoppageMinutes}' stoppage`);
      } else {
        finishMatch(m);
        return;
      }
    }
  }
  // The cold drains the sprint bank; it recovers slowly when not sprinting.
  m.sprint = Math.max(0, Math.min(100, m.sprint - TUNING.coldDrainPerSecond * dt + TUNING.sprintRegenPerSecond * dt * 0.5));
  // Possession share ticks toward whoever has the ball.
  m.possessionTicks++;
  const homeShare = m.possession === 'home' ? 1 : 0;
  m.possessionHome += (homeShare * 100 - m.possessionHome) * 0.002;
  // The press builds while EMBER hunt the ball; idle FROST lose it.
  if (m.possession === 'home') {
    m.idleTime += dt;
    m.press = Math.min(100, m.press + TUNING.pressRisePerSecond * dt * 0.4);
    if (m.idleTime > TUNING.pressIdleTurnoverSeconds && m.pressLevel >= 2) {
      m.possession = 'away';
      m.phase = PHASES.DEFEND;
      m.press = 45;
      logEvent(m, 'Pressed off it — EMBER win the ball, slide to take it back');
      m.idleTime = 0;
    }
  } else {
    m.press = Math.min(100, m.press + TUNING.pressRisePerSecond * dt);
    if (m.press >= TUNING.threatShotAt) awayShoot(m);
  }
  m.pressLevel = m.press < 35 ? 1 : m.press < 70 ? 2 : 3;
  // A goal celebration lasts 4 seconds, then kickoff resumes.
  if (m.phase === PHASES.GOAL && m.phaseTime > 4) {
    m.phase = PHASES.KICKOFF;
    m.phaseTime = 0;
    m.position = 50;
    m.possession = m.scorer && m.scorer.away ? 'home' : 'away';
    logEvent(m, m.scorer && m.scorer.away ? 'Kickoff — FROST chase the game' : 'Kickoff — EMBER chase the game');
  }
  if (m.phase === PHASES.SHOT && m.phaseTime > 1.2) resolveShot(m);
}

function finishMatch(m) {
  m.over = true;
  m.phase = PHASES.FULL_TIME;
  m.phaseTime = 0;
  const result = m.homeGoals > m.awayGoals ? 'FROST WIN' : m.homeGoals < m.awayGoals ? 'EMBER WIN' : 'DRAW';
  logEvent(m, `FULL TIME — FROST ${m.homeGoals}-${m.awayGoals} EMBER · ${result}`);
}

// The season table after this match, with FROST and EMBER updated.
export function seasonTable(m) {
  return SEASON.clubs.map((c) => {
    let points = c.points;
    if (c.short === 'FROST') points += m.homeGoals > m.awayGoals ? 3 : m.homeGoals === m.awayGoals ? 1 : 0;
    if (c.short === 'EMBER') points += m.awayGoals > m.homeGoals ? 3 : m.awayGoals === m.homeGoals ? 1 : 0;
    return { ...c, points };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

export function scoreLine(m) {
  return `FROST ${m.homeGoals}–${m.awayGoals} EMBER`;
}

export function clockText(m) {
  return m.over ? 'FT' : `${m.minute}'`;
}
