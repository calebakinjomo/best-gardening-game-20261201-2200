// The garden's state and rules, with no drawing and no browser in it: beds and plots,
// soil moisture that carries between days, planting / watering / harvesting, the market
// stall economy, seasons, weather events and the day cycle. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react (sound, particles, text)
// without the world knowing about screens or sound.

import { BEDS, CROPS, CROP_ORDER, DAY_LENGTH, FERTILIZER_COST, PLOTS_PER_BED, SCARECROW_COST, SEASON_TARGETS, SEASONS, SPRINKLER_COST } from './config.js';
import { growOvernight, isReady, saleValue } from './crops.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_ERROR = 32;
export const EVENT_APHID = 64;
export const EVENT_SEASON = 128;

export const TOOL_SEEDS = 0;
export const TOOL_WATER = 1;
export const TOOL_HOE = 2;
export const TOOL_HARVEST = 3;
export const TOOL_FERTILIZER = 4;
export const TOOL_NAMES = ['Seeds', 'Watering can', 'Hoe', 'Harvest basket', 'Fertilizer'];

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0.5, fertilized: false, aphids: false, tilled: true };
}

export function createWorld(random) {
  const plots = [];
  for (let b = 0; b < BEDS; b += 1) {
    const bed = [];
    for (let p = 0; p < PLOTS_PER_BED; p += 1) bed.push(emptyPlot());
    plots.push(bed);
  }
  const state = {
    plots,
    gardener: { x: 520, y: 600, facing: 1 },
    tool: TOOL_SEEDS,
    selectedSeed: 'radish',
    season: 0,
    day: 1,
    year: 1,
    coins: 40,
    seeds: { radish: 6, lettuce: 4, tomato: 2, sunflower: 2, pumpkin: 0 },
    harvest: { radish: 0, lettuce: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    seasonEarned: 0,
    totalEarned: 0,
    totalHarvested: 0,
    unlockedBeds: 2,
    scarecrow: [false, false, false, false],
    sprinkler: [false, false, false, false],
    weather: 'sunny',
    dayTime: 0,
    dayGrew: 0,
    dayHarvested: 0,
    dayEarned: 0,
    summary: null,
    festival: false,
    particles: [],
    bees: [],
    message: '',
    messageTime: 0,
    elapsed: 0,
  };

  function neighboursOf(bed, plot) {
    const out = [];
    if (plot > 0) out.push(state.plots[bed][plot - 1]);
    if (plot < PLOTS_PER_BED - 1) out.push(state.plots[bed][plot + 1]);
    if (bed > 0) out.push(state.plots[bed - 1][plot]);
    if (bed < BEDS - 1) out.push(state.plots[bed + 1][plot]);
    return out;
  }

  function reset() {
    for (const bed of plots) for (const plot of bed) Object.assign(plot, emptyPlot());
    state.gardener.x = 520;
    state.gardener.y = 600;
    state.tool = TOOL_SEEDS;
    state.selectedSeed = 'radish';
    state.season = 0;
    state.day = 1;
    state.year = 1;
    state.coins = 40;
    state.seeds = { radish: 6, lettuce: 4, tomato: 2, sunflower: 2, pumpkin: 0 };
    state.harvest = { radish: 0, lettuce: 0, tomato: 0, sunflower: 0, pumpkin: 0 };
    state.seasonEarned = 0;
    state.totalEarned = 0;
    state.totalHarvested = 0;
    state.unlockedBeds = 2;
    state.scarecrow = [false, false, false, false];
    state.sprinkler = [false, false, false, false];
    state.weather = 'sunny';
    state.dayTime = 0;
    state.summary = null;
    state.festival = false;
    state.particles = [];
    state.bees = [];
    state.message = '';
    state.elapsed = 0;
    rollWeather();
    spawnBees();
  }

  function rollWeather() {
    const r = random();
    if (state.season === 1 && r < 0.12) state.weather = 'heatwave';
    else if (r < 0.16) state.weather = 'rain';
    else state.weather = 'sunny';
    // Aphids arrive on a random unprotected bed.
    if (random() < 0.22) {
      const bed = Math.floor(random() * BEDS);
      if (bed < state.unlockedBeds && !state.scarecrow[bed]) {
        const plot = state.plots[bed][Math.floor(random() * PLOTS_PER_BED)];
        if (plot.crop) plot.aphids = true;
      }
    }
  }

  function spawnBees() {
    state.bees = [];
    for (let i = 0; i < 5; i += 1) {
      state.bees.push({ x: 200 + random() * 700, y: 180 + random() * 320, t: random() * 6.28, speed: 0.8 + random() * 0.8 });
    }
  }

  function puff(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({ x, y, vx: (random() - 0.5) * 90, vy: -30 - random() * 70, life: 0.6 + random() * 0.4, max: 1, colour, size: 3 + random() * 4 });
    }
    if (state.particles.length > 120) state.particles.splice(0, state.particles.length - 120);
  }

  function say(text) {
    state.message = text;
    state.messageTime = 3;
  }

  /** Apply the selected tool to a plot. Returns an event flag. */
  function useTool(bed, plotIndex, px, py) {
    const plot = state.plots[bed][plotIndex];
    if (state.tool === TOOL_SEEDS) {
      const seed = state.selectedSeed;
      if (plot.crop) { say('Already planted here — water it or wait for harvest.'); return EVENT_ERROR; }
      if (state.seeds[seed] <= 0) { say(`Out of ${CROPS[seed].name} seeds — buy more at the stall!`); return EVENT_ERROR; }
      plot.crop = seed;
      plot.growth = 0;
      state.seeds[seed] -= 1;
      puff(px, py, '#8fbf5a', 8);
      return EVENT_PLANT;
    }
    if (state.tool === TOOL_WATER) {
      if (!plot.crop && plot.moisture >= 0.95) { say('That soil is already soaked.'); return EVENT_ERROR; }
      plot.moisture = 1;
      puff(px, py, '#4aa8d8', 10);
      return EVENT_WATER;
    }
    if (state.tool === TOOL_HOE) {
      if (plot.aphids) {
        plot.aphids = false;
        puff(px, py, '#c0392b', 6);
        say('Aphids cleared!');
        return EVENT_HARVEST;
      }
      if (plot.crop) { say('Hoe is for clearing aphids — harvest a ready crop with the basket.'); return EVENT_ERROR; }
      plot.tilled = true;
      plot.moisture = Math.min(1, plot.moisture + 0.2);
      puff(px, py, '#a97e56', 6);
      return EVENT_WATER;
    }
    if (state.tool === TOOL_HARVEST) {
      if (!plot.crop) { say('Nothing planted here yet.'); return EVENT_ERROR; }
      if (!isReady(plot, state.season)) { say(`${CROPS[plot.crop].name} is not ready yet — keep watering!`); return EVENT_ERROR; }
      state.harvest[plot.crop] += 1;
      state.totalHarvested += 1;
      state.dayHarvested += 1;
      const crop = plot.crop;
      plot.crop = null;
      plot.growth = 0;
      puff(px, py, '#f2b705', 10);
      say(`${CROPS[crop].name} harvested! Sell it at the market stall.`);
      return EVENT_HARVEST;
    }
    if (state.tool === TOOL_FERTILIZER) {
      if (!plot.crop) { say('Fertilizer feeds a growing crop — plant something first.'); return EVENT_ERROR; }
      if (plot.fertilized) { say('Already fertilized.'); return EVENT_ERROR; }
      if (state.coins < FERTILIZER_COST) { say(`Fertilizer costs ${FERTILIZER_COST} coins.`); return EVENT_ERROR; }
      state.coins -= FERTILIZER_COST;
      plot.fertilized = true;
      puff(px, py, '#e8a13a', 8);
      return EVENT_PLANT;
    }
    return 0;
  }

  /** Sell everything in the harvest basket at the stall. Favoured-season crops pay double. */
  function sellHarvest() {
    let earned = 0;
    let count = 0;
    for (const id of CROP_ORDER) {
      const n = state.harvest[id];
      if (n > 0) {
        earned += n * saleValue(id, state.season);
        count += n;
        state.harvest[id] = 0;
      }
    }
    if (count === 0) { say('Basket is empty — harvest something first!'); return 0; }
    state.coins += earned;
    state.seasonEarned += earned;
    state.totalEarned += earned;
    state.dayEarned += earned;
    say(`Sold ${count} crops for ${earned} coins!`);
    return earned;
  }

  function buySeeds(cropId, n) {
    const cost = CROPS[cropId].seedCost * n;
    if (state.coins < cost) { say(`Need ${cost} coins for ${n} ${CROPS[cropId].name} seeds.`); return false; }
    state.coins -= cost;
    state.seeds[cropId] += n;
    say(`Bought ${n} ${CROPS[cropId].name} seeds.`);
    return true;
  }

  /** End the day: crops grow overnight, the season may turn, and a morning summary appears. */
  function endDay() {
    let grew = 0;
    let ready = 0;
    for (let b = 0; b < BEDS; b += 1) {
      if (b >= state.unlockedBeds) continue;
      if (state.sprinkler[b]) for (const plot of state.plots[b]) plot.moisture = 1;
      for (let p = 0; p < PLOTS_PER_BED; p += 1) {
        const report = growOvernight(state.plots[b][p], neighboursOf(b, p), state.season, state.weather);
        if (report.grew) grew += 1;
        if (report.ready) ready += 1;
      }
    }
    state.dayGrew = grew;
    state.dayTime = 0;
    const summary = {
      grew,
      ready,
      harvested: state.dayHarvested,
      earned: state.dayEarned,
      weather: state.weather,
      season: state.season,
      day: state.day,
    };
    state.dayHarvested = 0;
    state.dayEarned = 0;
    state.day += 1;
    let seasonEvent = 0;
    if (state.day > SEASONS[state.season].days) {
      state.day = 1;
      const target = SEASON_TARGETS[state.season];
      const hit = state.seasonEarned >= target;
      summary.targetHit = hit;
      summary.target = target;
      if (hit) {
        state.unlockedBeds = Math.min(BEDS, state.unlockedBeds + 1);
        const next = CROP_ORDER.find((id) => CROPS[id].unlock === (state.season + 1) % 4);
        if (next) say(`${SEASONS[(state.season + 1) % 4].name} unlocks ${CROPS[next].name} seeds!`);
      }
      state.season = (state.season + 1) % 4;
      state.seasonEarned = 0;
      if (state.season === 0) {
        state.year += 1;
        state.festival = true;
        summary.festival = true;
      }
      seasonEvent = EVENT_SEASON;
    }
    state.summary = summary;
    rollWeather();
    spawnBees();
    return EVENT_DAY | seasonEvent;
  }

  function step(dt, dx, dy) {
    state.elapsed += dt;
    state.dayTime += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    const g = state.gardener;
    g.x = Math.min(1000, Math.max(40, g.x + dx * 260 * dt));
    g.y = Math.min(640, Math.max(130, g.y + dy * 260 * dt));
    if (dx !== 0) g.facing = dx > 0 ? 1 : -1;
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const b of state.bees) {
      b.t += dt * b.speed;
      b.x += Math.sin(b.t * 2.1) * 22 * dt;
      b.y += Math.cos(b.t * 1.7) * 14 * dt;
    }
    if (state.dayTime >= DAY_LENGTH && !state.summary) return endDay();
    return 0;
  }

  reset();
  return {
    state, reset, step, useTool, sellHarvest, buySeeds, endDay, puff, say,
    seasonTarget() { return SEASON_TARGETS[state.season]; },
  };
}
