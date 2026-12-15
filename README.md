# 🏮 Senja di Pasar Malam

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/rohmansyah123/spot-the-difference-makefun/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/rohmansyah123/spot-the-difference-makefun/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A spot-the-difference stroll through three Indonesian scenes, painted
entirely in code on a canvas — no image files, no libraries, no network
requests. Built for the make.fun bounty *"Make the best spot the
difference game"*.

## The scenes

1. **Pasar Malam** — a night market at dusk: turning bianglala (ferris
   wheel), satay stalls, festoon lights, a balloon seller, a sleeping
   cat. 5 differences.
2. **Taman Kota Senja** — a city park at dusk: fountain, kite, clock
   tower, ducks on the pond, a jogger. 7 differences.
3. **Pelabuhan Fajar** — a harbour at dawn: fishing boat, lighthouse,
   drying nets, fish crates, seagulls. 10 differences.

One difference in every scene **wanders** — an extra firefly drifting
through the market and the park, a lantern floating on the harbour
water. It only exists in one picture, and it will not sit still.

## How to play

- Click a difference in **either** picture. Found differences are ringed
  in green on both pictures, and the counter shows how many remain.
- Keyboard: arrow keys steer the magnifier (shown on both pictures at
  once), **Enter** marks, **H** hint, **P** pause, **R** restart,
  **M** mute.
- A wrong click costs 40 points, 5 seconds and one of your 3 hearts.
- Finds in a row build a **streak** that multiplies points; finishing
  early earns a time bonus and up to three stars.
- Hints are limited per scene and cost 60 points — the lantern light
  pulses around one unfound difference.

Sound is synthesised with WebAudio: bronze-key plucks that climb the
pentatonic ladder as your streak grows, over a slow gamelan-flavoured
loop. Everything runs offline from static files.

## Run it

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the make.fun dossier
```

Layout: `game/` is the static game (`index.html` + `src/*.js` ES
modules), `screenshots/` holds real gameplay captures, `main.ts` copies
both to the output directory and writes `dossier.json` via the vendored
make.fun library in `vendor/`. MIT licensed.
