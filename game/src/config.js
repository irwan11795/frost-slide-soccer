// FROST SLIDE — config.js
// One job: every constant the game reads. Tuning, clubs, players, slide zones.
// Nothing here runs; match.js and ai.js read these values.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const TITLE = 'FROST SLIDE';
export const SUBTITLE = '7v7 Soccer on an Icy Dawn Pitch';
export const COMPETITION = 'FROST CUP';

// The season: 6 clubs, 5 matchdays. This match is Matchday 3.
// Points and form are the table BEFORE this match kicks off.
export const SEASON = {
  matchday: 3,
  totalMatchdays: 5,
  clubs: [
    { name: 'FROST UNITED', short: 'FROST', points: 4, form: 'W-D', color: '#7ec8f2' },
    { name: 'EMBER ATHLETIC', short: 'EMBER', points: 4, form: 'L-W', color: '#e05a4e' },
    { name: 'GLACIER ROVERS', short: 'GLACIER', points: 3, form: 'D-W', color: '#9fd8d0' },
    { name: 'AURORA FC', short: 'AURORA', points: 3, form: 'W-L', color: '#b78ae0' },
    { name: 'BLIZZARD TOWN', short: 'BLIZZARD', points: 1, form: 'D-L', color: '#d8dee8' },
    { name: 'NORTHWIND FC', short: 'NORTH', points: 1, form: 'L-D', color: '#f2c14e' },
  ],
};

// 7v7 squads. Home wears ice-blue and white; away wears dark red and black.
export const HOME = {
  name: 'FROST UNITED',
  short: 'FROST',
  kit: '#7ec8f2',
  players: [
    { num: 1, name: 'I. BERG', pos: 'GK' },
    { num: 2, name: 'K. LINDQVIST', pos: 'DF' },
    { num: 3, name: 'M. SOLBERG', pos: 'DF' },
    { num: 6, name: 'A. NYSTROM', pos: 'MF' },
    { num: 8, name: 'J. FROST', pos: 'MF' },
    { num: 9, name: 'R. HALVORSEN', pos: 'FW' },
    { num: 11, name: 'E. VINTER', pos: 'FW' },
  ],
};

export const AWAY = {
  name: 'EMBER ATHLETIC',
  short: 'EMBER',
  kit: '#e05a4e',
  players: [
    { num: 1, name: 'T. ASH', pos: 'GK' },
    { num: 2, name: 'B. COAL', pos: 'DF' },
    { num: 4, name: 'D. SLAG', pos: 'DF' },
    { num: 5, name: 'F. PYRE', pos: 'MF' },
    { num: 7, name: 'G. CINDER', pos: 'MF' },
    { num: 9, name: 'H. FLARE', pos: 'FW' },
    { num: 10, name: 'O. SMOKE', pos: 'FW' },
  ],
};

// FROST SLIDE — the one mechanic. The frozen pitch makes everything slide.
// A pass slides 8-18 m (labelled in the frame). A slide tackle reaches 8 m on
// ice instead of 6 m on grass. Slide distance feeds the shot charge.
export const SLIDE = {
  passMinM: 8,
  passMaxM: 18,
  tackleReachIceM: 8,
  tackleReachGrassM: 6,
  chargePerShotM: 30, // slide metres banked to earn +1 SHOT
  shotBonus: 12, // power added by a charged shot
};

// Match tuning. The 90-minute clock is compressed: 1 game minute per 2 real seconds.
export const TUNING = {
  secondsPerMinute: 2,
  fullTimeMinute: 90,
  stoppageMinutes: 2, // added when the score is level at 90'
  sprintDrain: 12,
  coldDrainPerSecond: 1.0,
  sprintRegenPerSecond: 2.0,
  lowStamina: 25,
  passGainMin: 8,
  passGainMax: 16,
  sprintGain: 6,
  shootFromPosition: 65, // field position (0-100) where shooting opens up
  shotBase: 40,
  shotPositionBonus: 20,
  shotStaminaBonus: 20,
  keeperSave: 72, // shot power must beat this (plus seeded variance)
  keeperVariance: 10,
  pressRisePerSecond: 1.2,
  pressIdleTurnoverSeconds: 6, // no input while pressed: the ball is lost
  threatShotAt: 100,
  awayShotBase: 55,
  awayKeeperSave: 70,
};

// The season memory (P9): what the game remembers from earlier matchdays.
// FROST form W-D means MD1 won, MD2 drawn — the badge shows it every frame.
export const MEMORY = {
  past: [{ line: 'MD1 3–1 GLACIER' }, { line: 'MD2 1–1 AURORA' }],
};

// Photo variants: one whole painted image per match state (gate v1.7, C4
// painted-only). The ball's painted position in each image (fractions of the
// canvas), so the UI "BALL" tag points at the ball itself — never floating
// over empty pitch. Measured 8 Dec 2026 with visual grounding on the
// rendered frames, per Yua's note (seq 8073): the ball must sit where the
// moment puts it.
// K4 (referee): no referee appears in any scene — N/A by consistent absence
// (the same N/A the DUSK STRIKERS audit records). No frame shows one, so no
// frame can contradict another.
export const SCENES = {
  kickoff: { file: 'assets/scene-kickoff.jpg', ball: { x: 0.493, y: 0.681 } },
  attack: { file: 'assets/scene-attack.jpg', ball: { x: 0.57, y: 0.831 } },
  shot: { file: 'assets/scene-shot.jpg', ball: { x: 0.537, y: 0.288 } },
  goal: { file: 'assets/scene-goal.jpg', ball: { x: 0.855, y: 0.713 } },
  fulltime: { file: 'assets/scene-fulltime.jpg', ball: { x: 0.488, y: 0.754 } },
};
