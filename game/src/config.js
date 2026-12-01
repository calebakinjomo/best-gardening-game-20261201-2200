// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Palette is SUNSPROUT's own: warm cream soil, sage-green beds, terracotta, golden-hour light.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One in-game day lasts this long in real seconds before the player ends it (or it ends itself). */
export const DAY_LENGTH = 75;

export const SEASONS = [
  { name: 'Spring', days: 28, sky: '#ffe9b8', light: '#fff3d6', accent: '#7ba05b', icon: '🌱' },
  { name: 'Summer', days: 28, sky: '#ffd98a', light: '#ffedb0', accent: '#e8a13a', icon: '☀️' },
  { name: 'Autumn', days: 28, sky: '#f7c98f', light: '#ffe0ae', accent: '#c96f2e', icon: '🍂' },
  { name: 'Winter', days: 28, sky: '#dfe9f2', light: '#eef3f7', accent: '#7a9bb5', icon: '❄️' },
];

/** Crops: days to grow, seed cost, sale price, favoured season (2x sale), unlock season. */
export const CROPS = {
  radish:    { name: 'Radish',    days: 2, seedCost: 2,  price: 6,  favSeason: 0, unlock: 0, colour: '#d94f5c', leaf: '#5d9b4a', emoji: '🌱' },
  lettuce:   { name: 'Lettuce',   days: 3, seedCost: 3,  price: 9,  favSeason: 0, unlock: 0, colour: '#8fbf5a', leaf: '#6da344', emoji: '🥬' },
  tomato:    { name: 'Tomato',    days: 4, seedCost: 5,  price: 16, favSeason: 1, unlock: 1, colour: '#e2483d', leaf: '#4e8f3e', emoji: '🍅' },
  sunflower: { name: 'Sunflower', days: 5, seedCost: 6,  price: 20, favSeason: 1, unlock: 1, colour: '#f2b705', leaf: '#5d9b4a', emoji: '🌻' },
  pumpkin:   { name: 'Pumpkin',   days: 6, seedCost: 8,  price: 30, favSeason: 2, unlock: 2, colour: '#e07b24', leaf: '#4e8f3e', emoji: '🎃' },
};
export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'sunflower', 'pumpkin'];

/** Season harvest-value targets: hit one to unlock the next season's crop and bed. */
export const SEASON_TARGETS = [120, 200, 300, 400];

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const FERTILIZER_COST = 4;
export const SCARECROW_COST = 25;
export const SPRINKLER_COST = 40;

/** Bed frames: x, y, width, height for the four beds (plots sit inside, 6 across). */
export const BED_LAYOUT = [
  { x: 64,  y: 148, w: 940, h: 92 },
  { x: 64,  y: 252, w: 940, h: 92 },
  { x: 64,  y: 356, w: 940, h: 92 },
  { x: 64,  y: 460, w: 940, h: 92 },
];
export const PLOT_GAP = 8;
/** Market stall occupies the right edge of the field. */
export const STALL = { x: 1024, y: 148, w: 232, h: 424 };

export const GARDENER = { width: 34, height: 46, speed: 260 };

export const PALETTE = {
  sky: '#ffe9b8',
  grass: '#a8c686',
  grassDark: '#93b574',
  path: '#e8d5a8',
  bedWood: '#8a6b48',
  bedSoil: '#7a5236',
  soil: '#8a5f3d',
  soilDry: '#a97e56',
  soilWet: '#6b452a',
  cream: '#fff6e0',
  panel: '#fff6e0',
  panelEdge: '#c9a86a',
  text: '#4a3220',
  muted: '#8a6f52',
  coin: '#f2b705',
  water: '#4aa8d8',
  terracotta: '#c96f2e',
  sage: '#7ba05b',
  danger: '#c0392b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'sunsprout.best-harvest';
export const SAVE_KEY = 'sunsprout.save.v1';
