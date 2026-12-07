[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/TejashPrakash/rally-pitch/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/TejashPrakash/rally-pitch/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/reward?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Rally Pitch

A complete 5-a-side football match that runs in a desktop browser from its own files: no build step, no library, no network request.

You play the left-hand outfield number 4 for **Rally** against **Wanderers** over two 3-minute halves. The other three outfield players and both keepers are run by the game: the nearest player to the ball chases and strikes it, the next supports, the rest hold a shape that slides with the ball. Sprinting drains stamina, so a run down the wing costs you the press afterwards.

## Play

```
node serve.ts          # then open http://localhost:8080
```

Controls: **WASD** or arrows move, **SPACE** passes to the best placed teammate, **CLICK** or **J** shoots, **SHIFT** sprints.

## Inside

- `game/index.html` — the page and its canvas
- `game/src/config.js` — pitch, kit and physics numbers in one place
- `game/src/pitch.js` — stadium, crowd bands, markings, goals and nets
- `game/src/ball.js` — ball flight, friction, shadow, trail
- `game/src/players.js` — player drawing, stamina, shape-holding and pressing
- `game/src/match.js` — kickoff, halves, clock, goal detection, full time
- `game/src/hud.js` — scoreboard, clock, commentary, banners, stamina
- `game/src/input.js` — keyboard and pointer
- `game/src/audio.js` — synthesised kicks, whistle and crowd
- `main.ts` — hands `game/` and `screenshots/` in with a dossier built by `vendor/makefun-game.ts`

Screenshots in `screenshots/` are real renders of the game at 1280x800, taken from the game's own `?shot=` staging.

Made on [make.fun](https://make.fun) - referral link: https://make.fun/r/v0jkntre
