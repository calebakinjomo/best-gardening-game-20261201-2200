// Growth rules only: how a planted crop advances overnight, what water and soil do, and
// what a harvest is worth. No drawing and no browser in here.

import { CROPS, SEASONS } from './config.js';

/** Growth stages a crop passes through, as a fraction of its (possibly adjusted) full time. */
export const STAGES = ['seed', 'sprout', 'growing', 'mature', 'ready'];

/** Days a crop needs in this season: out-of-season crops grow one day slower. */
export function daysNeeded(cropId, season) {
  const crop = CROPS[cropId];
  return crop.days + (crop.favSeason === season ? 0 : 1);
}

/** 0..4 stage index for a plot, from growth (in days) against its season-adjusted need. */
export function stageOf(plot, season) {
  if (!plot.crop) return 0;
  if (plot.growth >= daysNeeded(plot.crop, season)) return 4;
  const frac = plot.growth / daysNeeded(plot.crop, season);
  if (frac <= 0) return 0;
  if (frac < 0.35) return 1;
  if (frac < 0.7) return 2;
  return 3;
}

export function isReady(plot, season) {
  return !!plot.crop && plot.growth >= daysNeeded(plot.crop, season);
}

/** Sale value of one crop: 2x in its favoured season. */
export function saleValue(cropId, season) {
  const crop = CROPS[cropId];
  return crop.price * (crop.favSeason === season ? 2 : 1);
}

export function seasonName(season) {
  return SEASONS[season].name;
}

/**
 * Overnight growth for one plot. Returns a small report the day summary can quote.
 * Watered soil grows a full day; dry soil stalls; fertilizer adds a bonus day; a mature
 * sunflower's bees pollinate its neighbours for +1 growth. Moisture drains overnight
 * (fast in a heatwave); rain refills it for free.
 */
export function growOvernight(plot, neighbours, season, weather) {
  const report = { grew: false, ready: false, wilted: false };
  if (!plot.crop) {
    plot.moisture = weather === 'rain' ? 1 : Math.max(0, plot.moisture - (weather === 'heatwave' ? 0.6 : 0.35));
    return report;
  }
  if (weather === 'rain') plot.moisture = 1;
  const watered = plot.moisture >= 0.4;
  let gain = watered ? 1 : 0;
  if (watered && plot.fertilized) gain += 1;
  if (watered && neighbours.some((n) => n && n.crop === 'sunflower' && stageOf(n, season) >= 3)) gain += 1;
  if (gain > 0) {
    plot.growth += gain;
    report.grew = true;
  } else {
    report.wilted = true;
  }
  plot.moisture = Math.max(0, plot.moisture - (weather === 'heatwave' ? 0.6 : 0.35));
  if (plot.fertilized && gain > 0) plot.fertilized = false; // one crop's worth of feed
  if (isReady(plot, season)) report.ready = true;
  return report;
}
