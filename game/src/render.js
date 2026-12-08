// FROST SLIDE — render.js
// One job: draw everything. The scene is ONE whole painted image per
// state (the players and the ball are painted into it); this file draws only
// UI on top: the HUD zones, tags, panels, ledger and big-moment text.
// No vector players, no vector ball — C4 painted-only, gate v1.7 (CEO 8142).

import { CANVAS_W, CANVAS_H, TITLE, SCENES, SLIDE, SEASON, MEMORY } from './config.js';
import { PHASES, PHASE_SCENE, seasonTable, scoreLine, clockText } from './match.js';
import { pressIntent, keeperRead, passLane } from './ai.js';
import { buttonRects } from './input.js';

const images = {};
let shownScene = null;
let prevScene = null;
let fadeStart = 0;

export function loadScenes() {
  const jobs = Object.entries(SCENES).map(
    ([name, s]) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          images[name] = img;
          resolve(name);
        };
        img.onerror = () => reject(new Error(`scene image failed: ${s.file}`));
        img.src = s.file;
      }),
  );
  return Promise.all(jobs);
}

function drawPhotoCover(ctx, img) {
  const scale = Math.max(CANVAS_W / img.width, CANVAS_H / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (CANVAS_W - w) / 2, (CANVAS_H - h) / 2, w, h);
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(6,18,30,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126,200,242,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, ctx2, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function meter(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 5);
  ctx.fill();
  bar(ctx, null, label, x, y - 9, 11, '#9fb8c8', 'left', 700);
  bar(ctx, null, valueText, x + w, y - 9, 11, '#ffffff', 'right', 700);
}

function tag(ctx, x, y, lines, accent) {
  // A broadcast-style label: coloured edge, dark body, text lines.
  ctx.font = '700 13px Arial, Helvetica, sans-serif';
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
  const h = lines.length * 18 + 12;
  ctx.fillStyle = 'rgba(6,18,30,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 4, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : '#c8dce8';
    ctx.fillText(l, x + 12, y + 12 + i * 18 + 5);
  });
  return { x, y, w, h };
}

export function draw(ctx, m, ui, now) {
  // 1. The photographic scene, crossfading between state variants.
  const scene = PHASE_SCENE[m.phase] || 'attack';
  if (shownScene !== scene) {
    prevScene = shownScene;
    shownScene = scene;
    fadeStart = now;
  }
  const fade = Math.min(1, (now - fadeStart) / 350);
  if (prevScene && images[prevScene] && fade < 1) {
    ctx.globalAlpha = 1;
    drawPhotoCover(ctx, images[prevScene]);
    ctx.globalAlpha = fade;
    drawPhotoCover(ctx, images[scene]);
    ctx.globalAlpha = 1;
  } else if (images[scene]) {
    drawPhotoCover(ctx, images[scene]);
  } else {
    ctx.fillStyle = '#0a2436';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Legibility gradients under the HUD zones.
  let g = ctx.createLinearGradient(0, 0, 0, 130);
  g.addColorStop(0, 'rgba(4,14,24,0.55)');
  g.addColorStop(1, 'rgba(4,14,24,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, 130);
  g = ctx.createLinearGradient(0, CANVAS_H - 130, 0, CANVAS_H);
  g.addColorStop(0, 'rgba(4,14,24,0)');
  g.addColorStop(1, 'rgba(4,14,24,0.6)');
  ctx.fillStyle = g;
  ctx.fillRect(0, CANVAS_H - 130, CANVAS_W, 130);

  drawTopBar(ctx, m);
  drawSidePanel(ctx, m, ui);
  drawBottomBar(ctx, m);
  drawBallTag(ctx, m, scene);
  drawThreatTag(ctx, m);
  drawSlideLabel(ctx, m, ui, now);
  drawBigMoment(ctx, m, ui, now);
  if (m.over) drawFullTime(ctx, m);
}

function drawTopBar(ctx, m) {
  ctx.fillStyle = 'rgba(6,18,30,0.88)';
  ctx.fillRect(0, 0, CANVAS_W, 56);
  ctx.fillStyle = '#7ec8f2';
  ctx.fillRect(0, 56, CANVAS_W, 2);
  bar(ctx, null, TITLE, 18, 20, 24, '#ffffff', 'left', 800);
  bar(ctx, null, 'FROST CUP · 7v7 · ICY DAWN', 18, 42, 11, '#7ec8f2', 'left', 700);
  bar(ctx, null, scoreLine(m), CANVAS_W / 2, 24, 30, '#ffffff', 'center', 800);
  bar(ctx, null, `MATCHDAY ${SEASON.matchday}/5`, CANVAS_W / 2, 46, 11, '#9fb8c8', 'center', 700);
  bar(ctx, null, clockText(m), CANVAS_W - 18, 22, 30, '#f2c14e', 'right', 800);
  const lane = m.lane === -1 ? 'LANE LEFT' : m.lane === 1 ? 'LANE RIGHT' : 'LANE CENTRE';
  bar(ctx, null, `${lane} · ${m.possession === 'home' ? 'FROST BALL' : 'EMBER BALL'}`, CANVAS_W - 18, 44, 11, '#9fb8c8', 'right', 700);
}

function drawSidePanel(ctx, m, ui) {
  const x = 1052;
  const y = 68;
  const w = 212;
  panel(ctx, x, y, w, 350, 0.86);
  let cy = y + 18;
  bar(ctx, null, 'SPRINT BANK', x + 12, cy, 12, '#7ec8f2', 'left', 800);
  cy += 24;
  meter(ctx, x + 12, cy, w - 24, 12, m.sprint / 100, m.sprint < 25 ? '#e05a4e' : '#7ec8f2', m.sprint < 25 ? 'COLD — LEGS FROZEN' : 'COLD DRAIN 1.5×', `${Math.round(m.sprint)}`);
  cy += 34;
  bar(ctx, null, 'SLIDE CHARGE', x + 12, cy, 12, '#f2c14e', 'left', 800);
  cy += 24;
  meter(ctx, x + 12, cy, w - 24, 12, m.shotCharged ? 1 : m.slideChargeM / SLIDE.chargePerShotM, '#f2c14e', m.shotCharged ? 'CHARGED' : `BANK ${Math.round(m.slideChargeM)}/${SLIDE.chargePerShotM} M`, m.shotCharged ? '+1 SHOT' : `${Math.round(m.slideChargeM)} M`);
  cy += 34;
  bar(ctx, null, 'KEEPER READ', x + 12, cy, 12, '#9fd8d0', 'left', 800);
  cy += 14;
  bar(ctx, null, keeperRead(m), x + 12, cy, 11, '#ffffff', 'left', 600);
  cy += 18;
  bar(ctx, null, passLane(m), x + 12, cy, 11, '#ffffff', 'left', 600);
  cy += 26;
  bar(ctx, null, 'MATCH LOG', x + 12, cy, 12, '#7ec8f2', 'left', 800);
  cy += 16;
  ctx.font = '600 11px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#c8dce8';
  const lines = m.log.slice(0, 5);
  lines.forEach((l, i) => {
    ctx.fillText(`› ${l.slice(0, 24)}`, x + 12, cy + i * 15);
  });
  // P9 memory badge: what the season remembers (past matchdays, fixed).
  cy += 5 * 15 + 12;
  bar(ctx, null, 'MEMORY — SEASON', x + 12, cy, 12, '#f2c14e', 'left', 800);
  cy += 16;
  ctx.font = '600 11px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#c8dce8';
  MEMORY.past.forEach((p, i) => {
    ctx.fillText(p.line, x + 12, cy + i * 15);
  });
  // No threat box here: the labelled threat lives as the broadcast tag over
  // the play (drawThreatTag), so the panel stays inside its own width.
}

function drawBottomBar(ctx, m) {
  ctx.fillStyle = 'rgba(6,18,30,0.88)';
  ctx.fillRect(0, 656, CANVAS_W, 64);
  ctx.fillStyle = '#7ec8f2';
  ctx.fillRect(0, 656, CANVAS_W, 2);
  bar(ctx, null, 'FROST SLIDE — 7v7 · 6 CLUBS · 5 MATCHDAYS · 4 SLIDE ZONES · 3 PRESS LEVELS · EVERY PASS SLIDES', 18, 672, 12, '#7ec8f2', 'left', 700);
  const s = m.stats;
  bar(
    ctx,
    null,
    `RECEIPT — SHOTS ${s.shots} · ON TARGET ${s.shotsOnTarget} · PASSES ${s.passes} · SLIDES ${s.slides} · SLIDE ${s.slideMetres} M · TACKLES ${s.tackles} · POSS ${Math.round(m.possessionHome)}%`,
    18,
    696,
    13,
    '#ffffff',
    'left',
    700,
  );
  // Mouse buttons (also the keyboard hints).
  for (const b of buttonRects()) {
    ctx.fillStyle = 'rgba(126,200,242,0.16)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,200,242,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    bar(ctx, null, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 12, '#ffffff', 'center', 700);
  }
}

function drawBallTag(ctx, m, scene) {
  if (m.over) return; // after the whistle the ball is irrelevant; the panel owns the frame
  const pos = SCENES[scene].ball;
  const x = pos.x * CANVAS_W;
  const y = pos.y * CANVAS_H;
  // Keep the tag out of the side panel (x 1052–1264, y 68–418): a ball
  // low on the right — e.g. in the net at (1094, 513) — sits below the
  // panel, so its tag is safe there.
  if (x > 1040 && y < 430) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x, y - 12);
  ctx.stroke();
  tag(ctx, x - 24, y - 62, ['BALL'], '#ffffff');
}

function drawThreatTag(ctx, m) {
  if (m.possession !== 'home' || m.over) return;
  if (m.phase === PHASES.GOAL || m.phase === PHASES.SHOT) return;
  const intent = pressIntent(m);
  if (!intent) return;
  // Broadcast tag over the pressing defender, top-left of the play area.
  tag(ctx, 24, 76, [intent.text, `${intent.distanceM} M AWAY · ${intent.counter}`], '#e05a4e');
}

function drawSlideLabel(ctx, m, ui, now) {
  const label = ui.slideLabel;
  if (!label || now > label.until) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (label.until - now) / 400);
  bar(ctx, null, label.text, CANVAS_W / 2 - 130, 620, 26, '#f2c14e', 'center', 800);
  ctx.restore();
}

function drawBigMoment(ctx, m, ui, now) {
  let text = null;
  let sub = null;
  if (ui.forcedBigText) {
    text = ui.forcedBigText;
    sub = ui.forcedSubText || null;
  } else if (m.phase === PHASES.GOAL && m.scorer) {
    text = m.scorer.away ? 'EMBER GOAL!' : 'GOAL!';
    sub = `${m.scorer.name} ${m.scorer.minute}' — ${scoreLine(m)}`;
  } else if (m.phase === PHASES.SHOT) {
    text = 'SHOT!';
    sub = null;
  } else if (!m.over && m.minute >= 88 && (m.phase === PHASES.FINAL_THIRD || m.phase === PHASES.BUILD)) {
    text = `89' — LAST CHANCE`;
    sub = 'SHOOT NOW or CUTBACK?';
  }
  if (ui.flashText && now < ui.flashUntil) {
    text = ui.flashText;
    sub = null;
  }
  if (!text) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 58px Arial, Helvetica, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(4,14,24,0.85)';
  ctx.strokeText(text, CANVAS_W / 2 - 130, 340);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, CANVAS_W / 2 - 130, 340);
  if (sub) {
    ctx.font = '700 20px Arial, Helvetica, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, CANVAS_W / 2 - 130, 382);
    ctx.fillStyle = '#f2c14e';
    ctx.fillText(sub, CANVAS_W / 2 - 130, 382);
  }
  ctx.restore();
}

function drawFullTime(ctx, m) {
  // Centre ledger panel over the full-time photo.
  const x = 290;
  const y = 120;
  const w = 700;
  const h = 470;
  ctx.fillStyle = 'rgba(4,14,24,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, x, y, w, h, 0.94);
  bar(ctx, null, 'FULL TIME', x + w / 2, y + 32, 34, '#ffffff', 'center', 800);
  bar(ctx, null, scoreLine(m), x + w / 2, y + 72, 26, '#f2c14e', 'center', 800);
  bar(ctx, null, 'FROST CUP · MATCHDAY 3 OF 5', x + w / 2, y + 100, 12, '#9fb8c8', 'center', 700);
  const s = m.stats;
  const rows = [
    `Shots ${s.shots} (on target ${s.shotsOnTarget})`,
    `Passes ${s.passes} · slide distance ${s.slideMetres} M`,
    `Slides ${s.slides} · tackles won ${s.tackles}`,
    `Possession FROST ${Math.round(m.possessionHome)}%`,
  ];
  rows.forEach((r, i) => bar(ctx, null, r, x + w / 2, y + 140 + i * 24, 15, '#ffffff', 'center', 600));
  bar(ctx, null, 'SEASON TABLE', x + w / 2, y + 246, 13, '#7ec8f2', 'center', 800);
  seasonTable(m).forEach((c, i) => {
    const line = `${i + 1}. ${c.name} — ${c.points} PTS · ${c.form}`;
    bar(ctx, null, line, x + w / 2, y + 272 + i * 20, 13, c.short === 'FROST' ? '#f2c14e' : '#c8dce8', 'center', c.short === 'FROST' ? 800 : 600);
  });
  // P9 receipt: the season memory, updated with this match.
  const result = m.homeGoals > m.awayGoals ? 'W' : m.homeGoals < m.awayGoals ? 'L' : 'D';
  bar(ctx, null, `MEMORY SAVED — MD3 ${scoreLine(m)} · FORM W-D-${result}`, x + w / 2, y + h - 84, 13, '#f2c14e', 'center', 700);
  // Restart button (mouse) / R key.
  ctx.fillStyle = 'rgba(126,200,242,0.2)';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 150, y + h - 56, 300, 40, 8);
  ctx.fill();
  ctx.strokeStyle = '#7ec8f2';
  ctx.lineWidth = 1;
  ctx.stroke();
  bar(ctx, null, 'REMATCH [R]', x + w / 2, y + h - 35, 15, '#ffffff', 'center', 700);
}
