# SUNSPROUT — The Four-Season Garden

![SUNSPROUT — Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)
![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/calebakinjomo/best-gardening-game-20261201-2200/rank.svg)
![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/calebakinjomo/best-gardening-game-20261201-2200/reward.svg)

[Make the best gardening game — $100 in USDC](https://make.fun/bounty/best-gardening-game-20261201-2200) · [make.fun](https://make.fun/?ref=hdavhdvz)

A cozy-but-deep top-down 2D gardening game, built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC. Plain Canvas 2D, zero dependencies, no network — open `game/index.html` in any browser and play.

## How to play

- **Move** with WASD or the arrow keys. **Click a plot** to use the selected tool, or press **1–5** to switch tools: Seeds, Watering can, Hoe, Harvest basket, Fertilizer.
- **Plant** seeds in a plot, **water** it (each plot has a moisture meter that carries between days), and crops grow overnight.
- **Harvest** ready crops with the basket, then **sell** them at the market stall (press **B**, or click SELL ALL).
- **N** ends the day. Each morning brings a summary: what grew, what was harvested, what was earned.
- **Crops pay off on different schedules:** Radish 2 days, Lettuce 3, Tomato 4 (Summer bonus), Sunflower 5 (its bees pollinate neighbours for +1 growth), Pumpkin 6 (Autumn bonus, big payout).
- **Seasons matter:** 28-day seasons, 4 in a year. A crop's favoured season pays **double**; out-of-season crops grow one day slower. Hit the season's earnings target to unlock a new crop and a new bed. End of Year 1 is the Harvest Festival.
- **Events:** rain days water everything for free, heatwaves drain moisture fast, aphids attack a bed (clear them with the hoe, or buy a scarecrow). Fertilizer adds a growth day; sprinklers auto-water a bed.

## Files

- `game/index.html` — the page
- `game/src/config.js` — crops, seasons, prices, palette
- `game/src/input.js` — keyboard + pointer input
- `game/src/world.js` — beds, plots, soil moisture, day cycle, economy
- `game/src/crops.js` — growth rules (seasons, water, fertilizer, bees)
- `game/src/render.js` — all drawing (beds, crops, gardener, stall, HUD)
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/shots.js` — staged screenshot states (`?shot=cover|planting|harvest|summary`)
- `game/src/main.js` — game loop, screens, click handling
- `main.ts` — hands the game in (Node 22, stdlib only)
- `serve.ts` — `node serve.ts`, then open http://localhost:8080

## License

MIT — see `LICENSE`.
