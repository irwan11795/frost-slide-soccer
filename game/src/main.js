// FROST SLIDE — main.js
// One job: bootstrap. Parse ?seed= and ?shot=, load the photo scenes,
// wire input, run the loop, and raise window.__shotReady once the first
// frame is painted (the screenshot tool waits for it).

import { CANVAS_W, CANVAS_H } from './config.js';
import { newMatch, tick } from './match.js';
import { loadScenes, draw } from './render.js';
import { bindInput } from './input.js';
import { stagedMatch } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

// The UI transient state: slide labels and flash text, with expiry times.
const ui = {
  slideLabel: null,
  flashText: null,
  flashUntil: 0,
  forcedBigText: null,
  forcedSubText: null,
  lastPassCount: 0, // passes seen so far; a new pass raises the slide label
  flash(text) {
    this.flashText = text;
    this.flashUntil = performance.now() + 1800;
  },
};

let match;
let staged = false;

if (shot) {
  const stagedState = stagedMatch(shot, seed);
  if (stagedState) {
    match = stagedState.match;
    Object.assign(ui, stagedState.ui);
    staged = true;
  }
}
if (!match) match = newMatch(seed);

bindInput(canvas, () => match, (next) => { match = next; }, ui);

let last = performance.now();
let shotReady = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) {
    // A fresh slide label follows each pass for 2.5 seconds.
    if (match.stats.passes !== ui.lastPassCount) {
      ui.lastPassCount = match.stats.passes;
      const charged = match.shotCharged;
      ui.slideLabel = {
        text: charged
          ? `SLIDE ${match.lastSlideM} M — BANK FULL, +1 SHOT READY`
          : `SLIDE ${match.lastSlideM} M — PAYS +1 SHOT`,
        until: now + 2500,
      };
    }
    tick(match, dt);
  }
  draw(ctx, match, ui, now);
  window.__match = match; // live state for play-testing (score, clock, stats)
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

loadScenes()
  .then(() => requestAnimationFrame(frame))
  .catch((err) => {
    const el = document.getElementById('error');
    if (el) el.textContent = String(err && err.message ? err.message : err);
    window.__shotReady = true;
  });
