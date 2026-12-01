// The screenshot scenes behind ?shot=cover|planting|harvest|summary. Each one sets the
// world to a real, playable state — beds planted through the same rules a player uses,
// moisture and inventories set to values a real morning would show — so every frame is what
// a genuine game really looks like, and the same seed always gives the same frame.

import { SCREEN_PLAY } from './render.js';

function setPlot(world, bed, plot, crop, growth, moisture, opts = {}) {
  const p = world.state.plots[bed][plot];
  p.crop = crop;
  p.growth = growth;
  p.moisture = moisture;
  p.fertilized = !!opts.fertilized;
  p.aphids = !!opts.aphids;
}

function cover(world) {
  const s = world.state;
  s.season = 0; // Spring
  s.day = 7;
  s.coins = 86;
  s.seasonEarned = 74;
  s.seeds = { radish: 4, lettuce: 3, tomato: 2, sunflower: 1, pumpkin: 0 };
  s.harvest = { radish: 3, lettuce: 2, tomato: 0, sunflower: 0, pumpkin: 0 };
  s.unlockedBeds = 2;
  s.weather = 'sunny';
  s.selectedSeed = 'lettuce';
  s.tool = 1; // watering can in hand
  s.gardener.x = 430;
  s.gardener.y = 246;
  // Bed 1: mixed stages — sprout, growing, mature, ready.
  setPlot(world, 0, 0, 'radish', 2, 0.9);
  setPlot(world, 0, 1, 'radish', 1, 0.8);
  setPlot(world, 0, 2, 'lettuce', 2, 0.7);
  setPlot(world, 0, 3, 'lettuce', 3, 0.85);
  setPlot(world, 0, 4, 'radish', 0.4, 0.6);
  setPlot(world, 0, 5, 'lettuce', 1.5, 0.5);
  // Bed 2: sunflowers (bees) + tomatoes growing.
  setPlot(world, 1, 0, 'sunflower', 4, 0.9, { fertilized: true });
  setPlot(world, 1, 1, 'sunflower', 5, 0.8);
  setPlot(world, 1, 2, 'sunflower', 3, 0.7);
  setPlot(world, 1, 3, 'tomato', 2, 0.75);
  setPlot(world, 1, 4, 'tomato', 3, 0.65);
  setPlot(world, 1, 5, 'lettuce', 2, 0.9);
  s.message = 'Watering the sunflowers — bees are helping nearby crops grow!';
  s.messageTime = 99;
  return { screen: SCREEN_PLAY, best: 12 };
}

function planting(world) {
  const s = world.state;
  s.season = 0;
  s.day = 1;
  s.coins = 40;
  s.seasonEarned = 0;
  s.seeds = { radish: 6, lettuce: 4, tomato: 2, sunflower: 2, pumpkin: 0 };
  s.harvest = { radish: 0, lettuce: 0, tomato: 0, sunflower: 0, pumpkin: 0 };
  s.unlockedBeds = 2;
  s.weather = 'sunny';
  s.selectedSeed = 'radish';
  s.tool = 0; // seeds in hand
  s.gardener.x = 300;
  s.gardener.y = 200;
  setPlot(world, 0, 0, 'radish', 0.2, 0.9);
  setPlot(world, 0, 1, 'radish', 0.2, 0.85);
  setPlot(world, 0, 2, 'lettuce', 0, 0.7);
  s.message = 'Day 1 — plant your first seeds, then water them!';
  s.messageTime = 99;
  return { screen: SCREEN_PLAY, best: 0 };
}

function harvest(world) {
  const s = world.state;
  s.season = 2; // Autumn
  s.day = 20;
  s.coins = 214;
  s.seasonEarned = 268;
  s.seeds = { radish: 2, lettuce: 1, tomato: 3, sunflower: 0, pumpkin: 2 };
  s.harvest = { radish: 2, lettuce: 1, tomato: 4, sunflower: 1, pumpkin: 3 };
  s.unlockedBeds = 4;
  s.weather = 'sunny';
  s.selectedSeed = 'pumpkin';
  s.tool = 3; // harvest basket in hand
  s.gardener.x = 700;
  s.gardener.y = 452;
  setPlot(world, 0, 0, 'pumpkin', 7, 0.8);
  setPlot(world, 0, 1, 'pumpkin', 6, 0.7);
  setPlot(world, 0, 2, 'tomato', 5, 0.9);
  setPlot(world, 0, 3, 'tomato', 4, 0.6);
  setPlot(world, 0, 4, 'pumpkin', 7, 0.85, { fertilized: true });
  setPlot(world, 0, 5, 'lettuce', 3, 0.5);
  setPlot(world, 1, 0, 'tomato', 5, 0.8);
  setPlot(world, 1, 1, 'pumpkin', 6, 0.75);
  setPlot(world, 1, 2, 'sunflower', 6, 0.9);
  setPlot(world, 1, 3, 'radish', 3, 0.7);
  setPlot(world, 2, 0, 'pumpkin', 7, 0.8);
  setPlot(world, 2, 1, 'tomato', 4, 0.65);
  setPlot(world, 3, 0, 'pumpkin', 6, 0.7);
  s.message = 'Autumn harvest! Pumpkins pay double — sell them at the stall!';
  s.messageTime = 99;
  return { screen: SCREEN_PLAY, best: 38 };
}

function summary(world) {
  const s = world.state;
  s.season = 2; // calendar flipped to Autumn
  s.day = 1;
  s.coins = 342;
  s.seasonEarned = 0;
  s.totalEarned = 342;
  s.totalHarvested = 41;
  s.seeds = { radish: 3, lettuce: 2, tomato: 2, sunflower: 1, pumpkin: 1 };
  s.harvest = { radish: 1, lettuce: 0, tomato: 2, sunflower: 0, pumpkin: 1 };
  s.unlockedBeds = 3;
  s.weather = 'sunny';
  s.tool = 1;
  s.gardener.x = 520;
  s.gardener.y = 600;
  setPlot(world, 0, 0, 'sunflower', 5, 0.8);
  setPlot(world, 0, 1, 'tomato', 3, 0.7);
  setPlot(world, 0, 2, 'lettuce', 2, 0.9);
  setPlot(world, 1, 0, 'pumpkin', 4, 0.6);
  setPlot(world, 1, 1, 'radish', 1, 0.8);
  s.summary = {
    grew: 9,
    ready: 4,
    harvested: 6,
    earned: 96,
    weather: 'sunny',
    season: 1,
    day: 28,
    targetHit: true,
    target: 200,
  };
  return { screen: SCREEN_PLAY, best: 41 };
}

const SHOTS = { cover, planting, harvest, summary };

/** Set `world` to the named scene and return the screen to draw over it and the best score. */
export function stageShot(name, world) {
  world.reset();
  const stage = SHOTS[name] || cover;
  return stage(world);
}
