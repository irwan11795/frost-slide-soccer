# FROST SLIDE — 7v7 Soccer on an Icy Dawn Pitch: 6 Clubs, 5 Matchdays, 4 Slide Zones, 3 Press Levels, Every Pass Slides

[![Bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/irwan11795/frost-slide-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/irwan11795/frost-slide-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**FROST SLIDE** is a complete 7v7 soccer game played on a frozen pitch at icy dawn. The one mechanic: everything slides. A pass slides 8–18 m down the ice (labelled in the frame, e.g. `SLIDE 12 M — PAYS +1 SHOT`), slide tackles reach 8 m instead of 6 m, and banked slide metres charge the next shot. The sprint bank drains in the cold. Six clubs, five matchdays, four slide zones, three press levels — and a match that can end.

## How to play

- **Move / steer the attack:** WASD or arrow keys (left/right pick the lane, up pushes forward)
- **Pass:** Space or J — or click the pitch toward a side, or the PASS button
- **Shoot:** K or Enter (opens up past 65 M; a charged shot gets +1 power)
- **Sprint:** Shift (drains the sprint bank; the cold drains it faster)
- **Slide tackle:** L or X — the counter to the EMBER press; win the ball back
- **Restart:** R at full time, or the REMATCH button

## What the judge sees

- A pitch, two goals, two teams, a ball, a scoreboard and a clock, with a match that ends at 90' (+2' stoppage when level)
- One whole painted scene per match state (kickoff, attack, shot, goal, full-time) — players and ball painted into the scene; the code draws only UI
- A zoned HUD: score + clock + matchday on top, slide/stamina/log on the side, receipt/ledger at the bottom
- A labelled threat (EMBER press, intent + distance + counter) and a season memory: 6 clubs, 5 matchdays, form — plus a MEMORY badge in the side panel (MD1 3–1 GLACIER · MD2 1–1 AURORA) and a MEMORY SAVED line at full time

## Files

- `game/` — the playable game as static files (`index.html` + `src/` + `assets/`)
- `screenshots/` — 4 real renders of the game in a browser (cover first)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome. Staged frames for screenshots: `?shot=start|play|cover|shot|goal|end` (with `?seed=`).

## License

MIT — see `LICENSE`.
