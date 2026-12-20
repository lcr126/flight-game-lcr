# Golden Ridge Courier

[![Make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261220-1200/lcr126/flight-game-lcr/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![Live reward](https://make.fun/badge/best-flight-game-20261220-1200/lcr126/flight-game-lcr/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

Fly the mail through a mountain valley in **Golden Ridge Courier**, an original
flight game built for the [make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261220-1200).

## The sortie

You fly the Kestrel, a little red-and-gold bush plane, down Golden Ridge valley
with the day's mail. Thread all **8 glowing rings** over fields, a lake and
foothills, watch your fuel, then bring her down gently on the grass strip
(runway 27) for the landing bonus. Fly too low over the hills, stall her, or
come in too fast and the sortie ends in the valley.

## Controls

- **Arrow keys / WASD** — pitch and bank (banking turns the plane)
- **Shift / Ctrl** — throttle up / down (mouse press also adds throttle)
- **Mouse** — steer gently by moving the pointer
- **Space / click** — take off, restart after a sortie
- **P** — pause · **M** — mute · **R** — restart

## Instruments

The HUD shows altitude, speed, heading, score, rings and fuel, with a compass
strip on top. The lit panel at the bottom holds an artificial horizon, a
throttle gauge and a vertical-speed readout. The engine hum, ring chime and
landing thud are all synthesised live with WebAudio — no audio files.

## Play it

Static files, no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged from the game's own code with `?shot=start|play|approach|end&seed=1`.

## License

MIT — see [LICENSE](LICENSE).
