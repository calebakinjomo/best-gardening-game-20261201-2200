// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Warm cream soil, sage-green beds,
// terracotta pots and golden-hour light — SUNSPROUT's own palette. Beds are the hero:
// big, centre-frame, crops recognisable at every stage.

import { BED_LAYOUT, CROPS, CROP_ORDER, DAY_LENGTH, FIELD, FONT, PALETTE, PLOT_GAP, SEASONS, SEASON_TARGETS, STALL } from './config.js';
import { stageOf } from './crops.js';
import { TOOL_FERTILIZER, TOOL_HARVEST, TOOL_HOE, TOOL_NAMES, TOOL_SEEDS, TOOL_WATER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PLOT_W = 146;
const PLOT_H = 72;

function plotRect(bed, index) {
  const b = BED_LAYOUT[bed];
  return { x: b.x + 10 + index * (PLOT_W + PLOT_GAP), y: b.y + 10, w: PLOT_W, h: PLOT_H };
}

export function plotAt(x, y) {
  for (let b = 0; b < BED_LAYOUT.length; b += 1) {
    const bed = BED_LAYOUT[b];
    if (x < bed.x || x > bed.x + bed.w || y < bed.y || y > bed.y + bed.h) continue;
    for (let i = 0; i < 6; i += 1) {
      const r = plotRect(b, i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: b, plot: i, rect: r };
    }
  }
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    roundRect(x, y, w, h, 10);
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
  }

  // ---- background: golden-hour sky, fence, grass and paths ----
  function drawBackground(state) {
    const season = SEASONS[state.season];
    const g = context.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, season.sky);
    g.addColorStop(0.22, season.light);
    g.addColorStop(0.23, PALETTE.grass);
    g.addColorStop(1, PALETTE.grassDark);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    context.fillStyle = '#ffd94d';
    context.beginPath();
    context.arc(1180, 62, 30, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,217,77,0.35)';
    context.beginPath();
    context.arc(1180, 62, 44, 0, Math.PI * 2);
    context.fill();
    // Picket fence along the top of the garden.
    context.fillStyle = '#f3e3c0';
    for (let x = 20; x < 1260; x += 34) {
      context.fillRect(x, 108, 20, 26);
      context.beginPath();
      context.moveTo(x, 108);
      context.lineTo(x + 10, 98);
      context.lineTo(x + 20, 108);
      context.closePath();
      context.fill();
    }
    context.fillRect(16, 118, 1248, 6);
    // Dirt paths between the beds.
    context.fillStyle = PALETTE.path;
    for (const bed of BED_LAYOUT) context.fillRect(56, bed.y + bed.h + 2, 956, 10);
    // Heatwave shimmer / rain streaks.
    if (state.weather === 'rain') {
      context.strokeStyle = 'rgba(90,140,200,0.5)';
      context.lineWidth = 2;
      const t = state.elapsed * 900;
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 97 + t) % 1280;
        const y = (i * 53 + t * 1.4) % 720;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 6, y + 16);
        context.stroke();
      }
    }
  }

  // ---- one crop, drawn by species and growth stage ----
  function drawCrop(cropId, stage, cx, baseY, size, t) {
    const crop = CROPS[cropId];
    const s = size / 46;
    context.save();
    context.translate(cx, baseY);
    context.scale(s, s);
    if (stage === 0) {
      context.fillStyle = '#5a3a22';
      context.beginPath(); context.arc(-6, -3, 2.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(5, -2, 2.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(0, -5, 2.5, 0, Math.PI * 2); context.fill();
      context.restore();
      return;
    }
    const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 3 ? 2 : 1);
    context.rotate(sway * 0.02);
    if (cropId === 'sunflower') {
      context.strokeStyle = '#4e8f3e';
      context.lineWidth = 4;
      context.beginPath(); context.moveTo(0, 0); context.lineTo(0, stage === 1 ? -10 : stage === 2 ? -22 : -34); context.stroke();
      context.fillStyle = crop.leaf;
      context.beginPath(); context.ellipse(-8, -12, 8, 4, -0.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(8, -18, 8, 4, 0.5, 0, Math.PI * 2); context.fill();
      if (stage >= 2) {
        const hy = stage === 2 ? -26 : -38;
        for (let p = 0; p < 10; p += 1) {
          const a = (p / 10) * Math.PI * 2;
          context.fillStyle = stage >= 4 ? '#f2b705' : '#e8c85a';
          context.beginPath();
          context.ellipse(Math.cos(a) * 11, hy + Math.sin(a) * 11, 6, 3.5, a, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = '#6b4423';
        context.beginPath(); context.arc(0, hy, stage >= 4 ? 9 : 7, 0, Math.PI * 2); context.fill();
      }
    } else if (cropId === 'pumpkin') {
      context.strokeStyle = '#4e8f3e';
      context.lineWidth = 4;
      context.beginPath(); context.moveTo(0, 0); context.quadraticCurveTo(6, -14, 14, -16); context.stroke();
      context.fillStyle = crop.leaf;
      context.beginPath(); context.ellipse(-10, -8, 11, 5, -0.4, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(10, -10, 11, 5, 0.4, 0, Math.PI * 2); context.fill();
      if (stage >= 2) {
        const r = stage === 2 ? 7 : stage === 3 ? 12 : 17;
        context.fillStyle = crop.colour;
        context.beginPath(); context.ellipse(0, -r * 0.7, r, r * 0.85, 0, 0, Math.PI * 2); context.fill();
        context.strokeStyle = '#b85c14';
        context.lineWidth = 1.5;
        for (const off of [-5, 0, 5]) {
          context.beginPath(); context.moveTo(off, -r * 1.4); context.quadraticCurveTo(off * 1.4, -r * 0.7, off, 0); context.stroke();
        }
      }
    } else if (cropId === 'tomato') {
      context.strokeStyle = '#4e8f3e';
      context.lineWidth = 3.5;
      context.beginPath(); context.moveTo(0, 0); context.lineTo(0, stage === 1 ? -10 : -26); context.stroke();
      context.fillStyle = crop.leaf;
      for (const [lx, ly] of [[-9, -10], [9, -14], [-7, -20], [8, -22]]) {
        context.beginPath(); context.ellipse(lx, ly, 8, 4, lx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); context.fill();
      }
      if (stage >= 3) {
        context.fillStyle = stage >= 4 ? '#e2483d' : '#e8a13a';
        for (const [tx, ty] of [[-7, -8], [7, -12], [0, -20]]) {
          context.beginPath(); context.arc(tx, ty, stage >= 4 ? 6 : 4, 0, Math.PI * 2); context.fill();
        }
      }
    } else if (cropId === 'lettuce') {
      context.fillStyle = stage === 1 ? '#8fbf5a' : '#6da344';
      const r = stage === 1 ? 7 : stage === 2 ? 11 : 15;
      context.beginPath(); context.arc(-4, -r * 0.5, r * 0.8, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(4, -r * 0.5, r * 0.8, 0, Math.PI * 2); context.fill();
      context.fillStyle = stage >= 3 ? '#a8d878' : '#8fbf5a';
      context.beginPath(); context.arc(0, -r * 0.7, r * 0.75, 0, Math.PI * 2); context.fill();
    } else { // radish
      context.strokeStyle = '#5d9b4a';
      context.lineWidth = 3;
      context.beginPath(); context.moveTo(0, -2); context.lineTo(-6, -14); context.stroke();
      context.beginPath(); context.moveTo(0, -2); context.lineTo(5, -15); context.stroke();
      if (stage >= 2) {
        context.fillStyle = '#d94f5c';
        context.beginPath(); context.arc(0, -2, stage >= 4 ? 9 : stage === 3 ? 7 : 5, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#f2f2f2';
        context.beginPath(); context.arc(0, 2, stage >= 4 ? 4 : 3, 0, Math.PI * 2); context.fill();
      }
    }
    if (stage === 4) {
      // Ready sparkle.
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + cx);
      context.fillStyle = `rgba(255,240,150,${0.5 + 0.5 * tw})`;
      context.beginPath(); context.arc(-16, -26, 2.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(16, -30, 2, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  }

  function drawBeds(state) {
    for (let b = 0; b < BED_LAYOUT.length; b += 1) {
      const bed = BED_LAYOUT[b];
      const locked = b >= state.unlockedBeds;
      // Sage-green bed frame.
      roundRect(bed.x - 6, bed.y - 6, bed.w + 12, bed.h + 12, 12);
      context.fillStyle = locked ? '#9aa08e' : PALETTE.sage;
      context.fill();
      context.fillStyle = '#6b8a52';
      context.fillRect(bed.x - 6, bed.y - 6, bed.w + 12, 8);
      text(`BED ${b + 1}${state.scarecrow[b] ? '  🧍 scarecrow' : ''}${state.sprinkler[b] ? '  💦 sprinkler' : ''}`, bed.x + 2, bed.y - 12, 13, PALETTE.text, 'left', true);
      for (let i = 0; i < 6; i += 1) {
        const r = plotRect(b, i);
        const plot = state.plots[b][i];
        roundRect(r.x, r.y, r.w, r.h, 8);
        context.fillStyle = locked ? '#8a8f80' : plot.moisture > 0.6 ? PALETTE.soilWet : plot.moisture > 0.3 ? PALETTE.soil : PALETTE.soilDry;
        context.fill();
        if (locked) {
          text('🔒 unlocks next season', r.x + r.w / 2, r.y + r.h / 2 + 5, 13, '#f3e3c0', 'center', true);
          continue;
        }
        // Soil furrows.
        context.strokeStyle = 'rgba(0,0,0,0.12)';
        context.lineWidth = 2;
        for (const fy of [r.y + 20, r.y + 40]) {
          context.beginPath(); context.moveTo(r.x + 8, fy); context.lineTo(r.x + r.w - 8, fy); context.stroke();
        }
        if (plot.crop) {
          const stage = stageOf(plot, state.season);
          drawCrop(plot.crop, stage, r.x + r.w / 2, r.y + r.h - 12, 58, state.elapsed);
          if (stage === 4) {
            context.strokeStyle = '#ffd94d';
            context.lineWidth = 3;
            roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
            context.stroke();
            text('READY!', r.x + r.w / 2, r.y + 16, 12, '#ffd94d', 'center', true);
          }
          if (plot.fertilized) text('✦', r.x + r.w - 12, r.y + 16, 14, '#ffd94d', 'center');
          if (plot.aphids) {
            context.fillStyle = '#2b2b2b';
            for (const [ax, ay] of [[-14, -8], [0, -14], [12, -6]]) {
              context.beginPath(); context.arc(r.x + r.w / 2 + ax, r.y + 30 + ay, 3, 0, Math.PI * 2); context.fill();
            }
            text('APHIDS! hoe them', r.x + r.w / 2, r.y + r.h - 4, 10, '#ff6b5e', 'center', true);
          }
        } else {
          text('empty', r.x + r.w / 2, r.y + r.h / 2 + 4, 12, 'rgba(255,246,224,0.55)', 'center');
        }
        // Moisture meter under the soil.
        const mw = r.w - 20;
        context.fillStyle = 'rgba(0,0,0,0.25)';
        roundRect(r.x + 10, r.y + r.h - 9, mw, 5, 2.5);
        context.fill();
        context.fillStyle = plot.moisture > 0.4 ? PALETTE.water : '#e8a13a';
        roundRect(r.x + 10, r.y + r.h - 9, mw * plot.moisture, 5, 2.5);
        context.fill();
      }
    }
    // Bees over the sunflowers — only when sunflowers are actually growing.
    const hasSunflower = state.plots.some((bed) => bed.some((p) => p.crop === 'sunflower' && stageOf(p, state.season) >= 2));
    if (!hasSunflower) return;
    context.fillStyle = '#3a2a10';
    for (const bee of state.bees) {
      context.beginPath(); context.arc(bee.x, bee.y, 3.5, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#f2b705';
      context.beginPath(); context.arc(bee.x, bee.y, 2.2, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#3a2a10';
      context.strokeStyle = 'rgba(255,255,255,0.8)';
      context.lineWidth = 1;
      context.beginPath(); context.ellipse(bee.x - 3, bee.y - 4, 3, 2, -0.6, 0, Math.PI * 2); context.stroke();
    }
  }

  // ---- the gardener, watering can in hand ----
  function drawGardener(state) {
    const g = state.gardener;
    const t = state.elapsed;
    const bob = Math.sin(t * 6) * 1.5;
    context.save();
    context.translate(g.x, g.y + bob);
    // Legs.
    context.fillStyle = '#5a4632';
    context.fillRect(-9, 8, 7, 14);
    context.fillRect(2, 8, 7, 14);
    // Overalls.
    context.fillStyle = '#4e7a3a';
    roundRect(-13, -12, 26, 22, 6);
    context.fill();
    // Shirt sleeves + arms.
    context.fillStyle = '#e8dcc0';
    context.fillRect(-17, -10, 6, 14);
    context.fillRect(11, -10, 6, 14);
    // Head + straw hat.
    context.fillStyle = '#f2c89b';
    context.beginPath(); context.arc(0, -22, 10, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#e8c85a';
    context.beginPath(); context.ellipse(0, -28, 16, 5, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(0, -29, 8, Math.PI, 0); context.fill();
    context.fillStyle = '#c96f2e';
    context.fillRect(-8, -31, 16, 3);
    // The watering can, always in hand — bigger and tipped when it is the active tool.
    const watering = state.tool === TOOL_WATER;
    const cx = g.facing >= 0 ? 20 : -20;
    const cy = watering ? -6 : -2;
    context.save();
    context.translate(cx, cy);
    if (watering) context.rotate(g.facing >= 0 ? -0.35 : 0.35);
    context.fillStyle = '#3d8fb5';
    roundRect(-9, -7, 18, 14, 4);
    context.fill();
    context.fillStyle = '#2f7290';
    context.fillRect(-13, -4, 5, 4);
    context.beginPath(); context.moveTo(9, -2); context.lineTo(20, watering ? 6 : 2); context.lineTo(20, watering ? 10 : 6); context.lineTo(9, 4); context.closePath(); context.fill();
    context.strokeStyle = '#2f7290';
    context.lineWidth = 2.5;
    context.beginPath(); context.arc(-4, -9, 6, Math.PI, 0); context.stroke();
    context.restore();
    if (watering) {
      // Water droplets from the spout.
      context.fillStyle = 'rgba(74,168,216,0.85)';
      for (let i = 0; i < 4; i += 1) {
        const dy = ((t * 90 + i * 14) % 42);
        context.beginPath(); context.arc(cx + g.facing * 24, cy + 10 + dy, 2.2, 0, Math.PI * 2); context.fill();
      }
    }
    context.restore();
  }

  // ---- market stall ----
  function drawStall(state) {
    const s = STALL;
    panel(s.x, s.y, s.w, s.h, '#fff1cf');
    // Striped awning.
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = i % 2 ? '#fff6e0' : PALETTE.terracotta;
      context.fillRect(s.x + 6 + i * 28, s.y + 6, 28, 24);
    }
    text('🌻 MARKET STALL', s.x + s.w / 2, s.y + 52, 18, PALETTE.text, 'center', true);
    text('Sell your harvest here', s.x + s.w / 2, s.y + 70, 12, PALETTE.muted, 'center');
    let y = s.y + 86;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      const fav = crop.favSeason === state.season;
      const price = crop.price * (fav ? 2 : 1);
      context.fillStyle = crop.colour;
      context.beginPath(); context.arc(s.x + 26, y + 8, 8, 0, Math.PI * 2); context.fill();
      // Two lines per crop so the seed cost and sell price never collide:
      // name + days on top, seed/sell prices underneath, season bonus as a badge.
      text(`${crop.name} · ${crop.days}d`, s.x + 42, y + 13, 13, PALETTE.text, 'left', true);
      if (fav) text(`★2× ${SEASONS[crop.favSeason].name}`, s.x + s.w - 16, y + 13, 12, '#c96f2e', 'right', true);
      text(`seed ${crop.seedCost}c · sells ${price}c`, s.x + 42, y + 28, 11, PALETTE.muted, 'left');
      y += 30;
    }
    // Sell button.
    const total = CROP_ORDER.reduce((n, id) => n + state.harvest[id], 0);
    roundRect(s.x + 16, y + 8, s.w - 32, 34, 10);
    context.fillStyle = total > 0 ? '#4e8f3e' : '#b8a98a';
    context.fill();
    text(total > 0 ? `SELL ALL  (${total})  — press B` : 'SELL ALL  (basket empty)', s.x + s.w / 2, y + 29, 15, '#fff', 'center', true);
    y += 50;
    text('Seeds — click to buy (1 = 3c)', s.x + 16, y + 10, 12, PALETTE.muted, 'left', true);
    y += 16;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      roundRect(s.x + 16, y, s.w - 32, 18, 5);
      context.fillStyle = state.selectedSeed === id ? '#ffe9b8' : '#fff6e0';
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 1;
      context.stroke();
      text(`${crop.name} seeds ×${state.seeds[id]}  — ${crop.seedCost}c each`, s.x + 26, y + 13, 12, PALETTE.text, 'left');
      y += 20;
    }
    text('Fertilizer 4c · Scarecrow 25c · Sprinkler 40c', s.x + s.w / 2, s.y + s.h - 8, 11, PALETTE.muted, 'center');
  }

  // ---- HUD: calendar, coins, day counter ----
  function drawHud(state) {
    const season = SEASONS[state.season];
    // Top-left: season calendar strip.
    panel(16, 10, 330, 92);
    text(`${season.icon} ${season.name}  ·  Day ${state.day} / 28`, 30, 38, 20, PALETTE.text, 'left', true);
    text(`Year ${state.year}  ·  ${state.weather === 'rain' ? '🌧 Rain — free watering!' : state.weather === 'heatwave' ? '🔥 Heatwave — water often!' : '☀️ Sunny'}`, 30, 60, 13, PALETTE.muted, 'left');
    // 28-day mini calendar.
    for (let d = 0; d < 28; d += 1) {
      const x = 30 + d * 10.6;
      context.fillStyle = d + 1 === state.day ? season.accent : d + 1 < state.day ? '#c9b98a' : '#e8dcc0';
      context.beginPath(); context.arc(x, 84, d + 1 === state.day ? 6 : 4, 0, Math.PI * 2); context.fill();
    }
    text(`Next: ${SEASONS[(state.season + 1) % 4].name}`, 340, 84, 12, PALETTE.muted, 'right');
    // Top-centre: coins + season target.
    panel(470, 10, 340, 92);
    text(`🪙 ${state.coins} coins`, 640, 44, 26, PALETTE.text, 'center', true);
    const target = SEASON_TARGETS[state.season];
    const pct = Math.min(1, state.seasonEarned / target);
    context.fillStyle = '#e8dcc0';
    roundRect(490, 58, 300, 12, 6); context.fill();
    context.fillStyle = '#4e8f3e';
    roundRect(490, 58, 300 * pct, 12, 6); context.fill();
    text(`Season target: ${state.seasonEarned}/${target} coins earned`, 640, 92, 13, PALETTE.muted, 'center');
    // Top-right: day counter + end day.
    panel(1064, 10, 200, 92);
    text(`Day ${state.day} of 28`, 1164, 40, 20, PALETTE.text, 'center', true);
    text(`${Math.ceil(DAY_LENGTH - state.dayTime)}s left · N = end day`, 1164, 62, 12, PALETTE.muted, 'center');
    roundRect(1080, 70, 168, 26, 8);
    context.fillStyle = '#c96f2e';
    context.fill();
    text('🌙 END DAY (N)', 1164, 88, 13, '#fff', 'center', true);
    // Festival bunting in Autumn.
    if (state.season === 2) {
      for (let x = 60; x < 1240; x += 46) {
        context.fillStyle = ['#e2483d', '#f2b705', '#4e8f3e', '#4aa8d8'][(x / 46) % 4];
        context.beginPath(); context.moveTo(x, 112); context.lineTo(x + 22, 112); context.lineTo(x + 11, 126); context.closePath(); context.fill();
      }
    }
  }

  // ---- bottom HUD: seed inventory, tool bar, harvest basket ----
  function drawBottomHud(state) {
    // Seed inventory, bottom-left.
    panel(16, 576, 330, 128);
    text('🌱 SEED INVENTORY', 30, 600, 15, PALETTE.text, 'left', true);
    let y = 624;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      const selected = state.selectedSeed === id;
      context.fillStyle = selected ? '#ffe9b8' : 'transparent';
      if (selected) { roundRect(24, y - 15, 314, 20, 5); context.fill(); }
      context.fillStyle = crop.colour;
      context.beginPath(); context.arc(36, y - 6, 6, 0, Math.PI * 2); context.fill();
      text(`${crop.name} ×${state.seeds[id]}${selected ? '  ← selected' : ''}`, 50, y, 13, PALETTE.text, 'left', selected);
      text(`${crop.days}d · ${crop.price}c${crop.favSeason === state.season ? ' ★' : ''}`, 330, y, 12, PALETTE.muted, 'right');
      y += 20;
    }
    // Tool bar, bottom-centre.
    panel(370, 576, 540, 128);
    text('TOOLS — click a plot, or press 1–5', 640, 600, 14, PALETTE.text, 'center', true);
    const tools = [
      { icon: '🌱', label: 'Seeds', key: '1' },
      { icon: '🚿', label: 'Water', key: '2' },
      { icon: '⛏️', label: 'Hoe', key: '3' },
      { icon: '🧺', label: 'Harvest', key: '4' },
      { icon: '✦', label: 'Feed', key: '5' },
    ];
    tools.forEach((tool, i) => {
      const x = 390 + i * 104;
      const active = state.tool === i;
      roundRect(x, 612, 92, 76, 10);
      context.fillStyle = active ? '#ffe9b8' : '#fff';
      context.fill();
      context.strokeStyle = active ? '#c96f2e' : PALETTE.panelEdge;
      context.lineWidth = active ? 3 : 1.5;
      context.stroke();
      text(tool.icon, x + 46, 646, 26, PALETTE.text, 'center');
      text(tool.label, x + 46, 670, 13, PALETTE.text, 'center', active);
      text(`[${tool.key}]`, x + 46, 684, 11, PALETTE.muted, 'center');
    });
    // Harvest inventory, bottom-right.
    panel(934, 576, 330, 128);
    text('🧺 HARVEST BASKET', 948, 600, 15, PALETTE.text, 'left', true);
    let hy = 620;
    let total = 0;
    for (const id of CROP_ORDER) {
      const n = state.harvest[id];
      total += n;
      const crop = CROPS[id];
      context.fillStyle = crop.colour;
      context.beginPath(); context.arc(950, hy - 6, 6, 0, Math.PI * 2); context.fill();
      text(`${crop.name} ×${n}`, 964, hy, 13, PALETTE.text, 'left');
      hy += 17;
    }
    text(total > 0 ? `Sell at the stall for coins!` : 'Nothing harvested yet', 948, 700, 12, PALETTE.muted, 'left');
  }

  function drawMessage(state) {
    if (state.messageTime > 0 && state.message) {
      context.font = `700 16px ${FONT}`;
      const w = context.measureText(state.message).width + 28;
      panel((FIELD.width - w) / 2, 108, w, 34, 'rgba(74,50,32,0.92)');
      text(state.message, FIELD.width / 2, 131, 16, '#fff6e0', 'center', true);
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.colour;
      context.beginPath(); context.arc(p.x, p.y, p.size, 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawSummary(state) {
    const s = state.summary;
    if (!s) return;
    context.fillStyle = 'rgba(40,28,16,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 560;
    const h = s.festival ? 420 : 360;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h);
    const seasonName = SEASONS[s.season].name;
    text(s.festival ? '🎉 HARVEST FESTIVAL — Year 1 complete!' : `🌅 Morning — ${seasonName} Day ${s.day}`, x + w / 2, y + 56, 26, PALETTE.text, 'center', true);
    const lines = [
      `🌱 ${s.grew} crops grew overnight`,
      `🧺 ${s.harvested} crops harvested yesterday`,
      `🪙 ${s.earned} coins earned yesterday`,
      s.targetHit === undefined ? '' : s.targetHit ? `⭐ Season target ${s.target} hit — a new bed + crop unlocked!` : `🎯 Season target ${s.target} — ${s.target - 0} coins needed (keep selling!)`,
      s.festival ? `🏆 Total harvested: ${state.totalHarvested} crops · ${state.totalEarned} coins earned all year` : `Weather today: ${state.weather === 'rain' ? '🌧 Rain — free watering!' : state.weather === 'heatwave' ? '🔥 Heatwave — water often!' : '☀️ Sunny'}`,
    ].filter(Boolean);
    lines.forEach((line, i) => text(line, x + w / 2, y + 108 + i * 34, 18, PALETTE.text, 'center'));
    text('Press Space or click to start the new day', x + w / 2, y + h - 36, 16, '#c96f2e', 'center', true);
  }

  function drawPanelScreen(title, lines, prompt) {
    context.fillStyle = 'rgba(40,28,16,0.5)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 150 + lines.length * 36;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h);
    text(title, FIELD.width / 2, y + 66, 40, PALETTE.text, 'center', true);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 112 + i * 36, 19, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 34, 18, '#c96f2e', 'center', true);
  }

  function drawTitle(state, best) {
    drawBackground(state);
    drawBeds(state);
    drawGardener(state);
    text('🌻 SUNSPROUT', FIELD.width / 2, 92, 64, '#4a3220', 'center', true);
    text('The Four-Season Garden', FIELD.width / 2, 128, 26, '#7a5a3a', 'center');
    drawPanelScreen('SUNSPROUT', [
      'Plant seeds, water the soil, harvest at dawn — and sell at the stall.',
      'Radishes pay fast, pumpkins pay big, sunflowers help their neighbours.',
      'Move with WASD / arrows · tools 1–5 · click a plot to use a tool',
      'N ends the day · B sells your basket · hit the season target to unlock more!',
      best > 0 ? `Best harvest yet: ${best} crops` : '',
    ].filter(Boolean), 'Press Space or click to start gardening');
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#3a2a18';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawBackground(state);
    drawBeds(state);
    drawStall(state);
    drawGardener(state);
    drawParticles(state);
    drawHud(state);
    drawBottomHud(state);
    drawMessage(state);
    if (state.summary) drawSummary(state);
    else if (screen === SCREEN_PAUSED) drawPanelScreen('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
    else if (screen === SCREEN_OVER) drawPanelScreen('Harvest Festival!', [`You harvested ${state.totalHarvested} crops and earned ${state.totalEarned} coins.`, `Best harvest: ${best} crops`], 'Press Space to plant a new year');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
