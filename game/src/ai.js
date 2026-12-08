// FROST SLIDE — ai.js
// One job: the away side. EMBER press the ball carrier, hold a shape, and
// pick the moment to shoot. Teammates hold support positions so a pass
// always has a lane. No rendering here; match.js owns the state.

import { PHASES } from './match.js';

// Where EMBER's press sits: the two nearest red shirts hunt the carrier,
// the rest drop into a mid-block. Returns a short intent line for the threat tag.
export function pressIntent(m) {
  if (m.possession !== 'home') return null;
  if (m.pressLevel >= 3) {
    return { text: 'EMBER PRESS Lv3 — TWO-MAN HUNT', distanceM: 4, counter: 'PASS FIRST-TIME OR SLIDE OUT' };
  }
  if (m.pressLevel === 2) {
    return { text: 'EMBER PRESS Lv2 — CLOSING 8 M', distanceM: 8, counter: 'SLIDE TO WIN BALL' };
  }
  return { text: 'EMBER PRESS Lv1 — SHAPE SET', distanceM: 14, counter: 'BUILD THROUGH THE MIDDLE' };
}

// The keeper's read on a shot: the higher the slide charge, the later he moves.
export function keeperRead(m) {
  if (m.shotCharged) return 'Keeper set late — shoot now';
  if (m.position >= 85) return 'Keeper off his line';
  return 'Keeper set — slide first';
}

// Teammate support: which lane the next pass should take, by field position.
export function passLane(m) {
  if (m.position < 40) return 'Lane: left wing — LINDQVIST';
  if (m.position < 65) return 'Lane: centre — NYSTROM';
  return 'Lane: cutback — HALVORSEN';
}

// EMBER's own build when they have the ball: they probe, then the press
// meter (match.js) decides their shot. This names the danger for the log.
export function awayBuildLine(m) {
  if (m.press < 40) return 'EMBER probe the left — FROST shape holds';
  if (m.press < 75) return 'EMBER work it wide — FLARE makes the run';
  return 'EMBER overload the box — SMOKE at the far post';
}
