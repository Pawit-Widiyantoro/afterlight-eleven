# Afterlight Eleven

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Pawit-Widiyantoro/afterlight-eleven/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Pawit-Widiyantoro/afterlight-eleven/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Afterlight Eleven** is a self-contained club-management and live soccer game. Set the Northstar Athletic training focus and shape, then take control of the captain on match night. Build team chemistry through passes and interceptions to ignite **Pulse Break**, a short, high-intensity run that can turn a derby.

## Play

Use Node.js 22.18 or newer:

```sh
node serve.ts
```

Open [http://localhost:8080](http://localhost:8080). The game uses only local files and makes no network requests.

## Match controls

- **W A S D** or **arrow keys** — move the captain.
- **Space** — pass; shoot when in the attacking half.
- **F** — trigger Pulse Break when the meter is full.
- **Mouse** — click the pitch to play the ball; aim at the far corner to shoot.
- **Pause** — pause or resume the match.

## The manager's loop

Choose first-touch, pressing, or team-resonance training; change the starting shape; play a complete match with a clock and full-time result; then return to the club with an updated season record. Balanced, high-press, and counter orders change how the teams move.

## Entry runner

`main.ts` copies `game/` and the real browser screenshots in `screenshots/` into the grader's `/output` and creates its game dossier. Run it locally with `MAKEFUN_OUTPUT_DIR=out node main.ts` on a POSIX shell, or set `$env:MAKEFUN_OUTPUT_DIR='out'; node main.ts` in PowerShell.

MIT licensed. The dossier helper in `vendor/makefun-game.ts` is provided by the make.fun competition kit.
