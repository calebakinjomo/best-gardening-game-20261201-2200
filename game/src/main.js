// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between title, play, paused and festival screens.
//
// ?seed=N fixes the weather and events. ?shot=cover|planting|harvest|summary (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_APHID, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_PLANT, EVENT_SELL, EVENT_WATER, createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createRenderer, plotAt, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Gardening. Plant seeds, water them, harvest at dawn.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.totalHarvested > best) {
      best = world.state.totalHarvested;
      saveBest(best);
    }
    announce(`Harvest Festival! You harvested ${world.state.totalHarvested} crops.`);
  }

  function react(events) {
    if (events & EVENT_PLANT) audio.plant();
    if (events & EVENT_WATER) audio.water();
    if (events & EVENT_HARVEST) audio.harvest();
    if (events & EVENT_SELL) audio.coin();
    if (events & EVENT_ERROR) audio.error();
    if (events & EVENT_DAY) {
      audio.day();
      const s = world.state.summary;
      announce(`Morning. ${s.grew} crops grew, ${s.harvested} harvested, ${s.earned} coins earned.`);
      if (world.state.festival) endGame();
    }
  }

  function handleClick(click) {
    if (!click) return;
    audio.unlock();
    const state = world.state;
    if (state.summary) {
      state.summary = null;
      return;
    }
    // End-day button, top-right.
    if (click.x >= 1080 && click.x <= 1248 && click.y >= 70 && click.y <= 96) {
      react(world.endDay());
      return;
    }
    // Market stall: sell button or a seed row.
    if (click.x >= 1024 && click.x <= 1256 && click.y >= 148 && click.y <= 552) {
      const sellY = 148 + 214;
      if (click.y >= sellY && click.y <= sellY + 36) {
        const earned = world.sellHarvest();
        if (earned > 0) react(EVENT_SELL);
        return;
      }
      const seedTop = 148 + 276;
      const row = Math.floor((click.y - seedTop) / 22);
      if (row >= 0 && row < 5) {
        const ids = ['radish', 'lettuce', 'tomato', 'sunflower', 'pumpkin'];
        const id = ids[row];
        if (world.buySeeds(id, 3)) {
          state.selectedSeed = id;
          state.tool = 0;
          react(EVENT_PLANT);
        }
        return;
      }
      return;
    }
    // Seed inventory rows select that seed.
    if (click.x >= 16 && click.x <= 346 && click.y >= 609 && click.y <= 704) {
      const row = Math.floor((click.y - 609) / 20);
      if (row >= 0 && row < 5) {
        state.selectedSeed = ['radish', 'lettuce', 'tomato', 'sunflower', 'pumpkin'][row];
        state.tool = 0;
        announce(`${state.selectedSeed} seeds selected.`);
      }
      return;
    }
    // Tool bar.
    if (click.x >= 370 && click.x <= 910 && click.y >= 612 && click.y <= 688) {
      const col = Math.floor((click.x - 390) / 104);
      if (col >= 0 && col < 5) {
        state.tool = col;
        announce(`Tool: ${['Seeds', 'Watering can', 'Hoe', 'Harvest basket', 'Fertilizer'][col]}.`);
      }
      return;
    }
    // A plot in the garden.
    const hit = plotAt(click.x, click.y);
    if (hit) {
      if (hit.bed >= state.unlockedBeds) {
        announce('That bed unlocks next season.');
        audio.error();
        return;
      }
      const events = world.useTool(hit.bed, hit.plot, hit.rect.x + hit.rect.w / 2, hit.rect.y + hit.rect.h / 2);
      react(events);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    if (toolKey >= 0) {
      world.state.tool = toolKey;
      announce(`Tool: ${['Seeds', 'Watering can', 'Hoe', 'Harvest basket', 'Fertilizer'][toolKey]}.`);
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (world.state.summary) {
      if (actions & ACTION_CONFIRM) world.state.summary = null;
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
    } else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      react(world.endDay());
    } else if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
      const earned = world.sellHarvest();
      if (earned > 0) react(EVENT_SELL);
    }
    handleClick(input.takeClick());
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const dir = input.direction();
    const events = world.step(STEP, dir.x, dir.y);
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('SUNSPROUT. Press Space or click to start gardening.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
