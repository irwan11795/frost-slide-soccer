// FROST SLIDE — input.js
// One job: keyboard and mouse. Every action routes into match.js; nothing
// here owns state. WASD/arrows steer the attack, Space passes, K shoots,
// Shift sprints, L slides, R restarts. The bottom-bar buttons do the same
// for the mouse, and a click on the photo passes toward that side.

import { doPass, doShoot, doSprint, doSlide, newMatch, PHASES } from './match.js';

const BUTTONS = [
  { id: 'pass', label: 'PASS [Space]', x: 800, w: 112 },
  { id: 'shoot', label: 'SHOOT [K]', x: 916, w: 112 },
  { id: 'slide', label: 'SLIDE [L]', x: 1032, w: 112 },
  { id: 'sprint', label: 'SPRINT [Shift]', x: 1148, w: 112 },
];

export function buttonRects() {
  // Bottom bar buttons, y 664..708 in canvas space.
  return BUTTONS.map((b) => ({ ...b, y: 664, h: 44 }));
}

function steer(m, dir) {
  if (m.over) return;
  if (m.lane === undefined) m.lane = 0;
  if (dir === 'left') m.lane = Math.max(-1, m.lane - 1);
  if (dir === 'right') m.lane = Math.min(1, m.lane + 1);
  if (dir === 'forward') {
    m.position = Math.min(96, m.position + 2);
    m.idleTime = 0;
    if (m.position >= 65 && m.phase === PHASES.BUILD) m.phase = PHASES.FINAL_THIRD;
  }
  if (dir === 'back') {
    m.position = Math.max(8, m.position - 3);
    m.idleTime = 0;
  }
}

function act(m, id) {
  if (id === 'pass') return doPass(m);
  if (id === 'shoot') return doShoot(m);
  if (id === 'slide') return doSlide(m);
  if (id === 'sprint') return doSprint(m);
  return false;
}

export function bindInput(canvas, getMatch, setMatch, ui) {
  const state = { keys: new Set() };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const m = getMatch();
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === 'r' && m.over) {
      setMatch(newMatch(m.seed + 1));
      ui.flash('REMATCH — FROST vs EMBER, Matchday 3');
      return;
    }
    if (m.over) return;
    if (k === ' ' || k === 'j') act(m, 'pass');
    else if (k === 'k' || k === 'enter') act(m, 'shoot');
    else if (k === 'l' || k === 'x') act(m, 'slide');
    else if (k === 'shift') act(m, 'sprint');
    else if (k === 'w' || k === 'arrowup') steer(m, 'forward');
    else if (k === 's' || k === 'arrowdown') steer(m, 'back');
    else if (k === 'a' || k === 'arrowleft') steer(m, 'left');
    else if (k === 'd' || k === 'arrowright') steer(m, 'right');
  });

  // Mouse: the bottom-bar buttons, or a click on the photo passes toward
  // the side clicked (left / centre / right lane).
  canvas.addEventListener('click', (e) => {
    const m = getMatch();
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    if (m.over) {
      // REMATCH button: centre panel, x 490..790, y 504..544.
      if (y > 504 && y < 544 && x > 490 && x < 790) {
        setMatch(newMatch(m.seed + 1));
        ui.flash('REMATCH — FROST vs EMBER, Matchday 3');
      }
      return;
    }
    for (const b of buttonRects()) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        act(m, b.id);
        return;
      }
    }
    if (y < 650 && m.possession === 'home') {
      if (m.lane === undefined) m.lane = 0;
      m.lane = x < 426 ? -1 : x > 853 ? 1 : 0;
      act(m, 'pass');
    }
  });

  return state;
}
