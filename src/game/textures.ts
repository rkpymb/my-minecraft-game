import * as THREE from 'three';
import {
  AnyItemId,
  BLOCK_DEFS,
  BlockId,
  SPECIAL_ITEMS,
  SpecialItemId,
  TEX,
  isBlockId,
} from './types';

const TILE_PX = 16;
const ATLAS_GRID = 8; // 8x8 = 64 tiles
const ATLAS_PX = TILE_PX * ATLAS_GRID; // 128x128

// Deterministic pixel hash so textures always look crisp and handcrafted
function hash(x: number, y: number, seed: number): number {
  let n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function px(ctx: CanvasRenderingContext2D, ox: number, oy: number, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, 1, 1);
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  palette: string[],
  seed: number,
) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const idx = Math.floor(hash(x, y, seed) * palette.length);
      px(ctx, ox, oy, x, y, palette[idx]);
    }
  }
}

function drawBrickOverlay(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  mortar: string,
  highlight: string,
  offset = true,
) {
  for (let y = 0; y < 16; y++) {
    const isH = y === 0 || y === 8 || y === 15;
    for (let x = 0; x < 16; x++) {
      const row = y < 8 ? 0 : 1;
      const isV = offset
        ? row === 0
          ? x === 0 || x === 8
          : x === 4 || x === 12
        : x === 0 || x === 8;
      if (isH || isV) {
        px(ctx, ox, oy, x, y, mortar);
      } else if (y === 1 || y === 9) {
        px(ctx, ox, oy, x, y, highlight);
      }
    }
  }
}

function drawTile(ctx: CanvasRenderingContext2D, tileIndex: number) {
  const col = tileIndex % ATLAS_GRID;
  const row = Math.floor(tileIndex / ATLAS_GRID);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;

  switch (tileIndex) {
    case TEX.GRASS_TOP:
      fillNoise(ctx, ox, oy, ['#5b8e3e', '#659944', '#507f36', '#6da34c'], 1);
      break;

    case TEX.GRASS_SIDE:
      fillNoise(ctx, ox, oy, ['#7d5839', '#6e4d32', '#896140', '#63442c'], 2);
      for (let x = 0; x < 16; x++) {
        const drop = 2 + Math.floor(hash(x, 0, 12) * 3);
        for (let y = 0; y <= drop; y++) {
          px(ctx, ox, oy, x, y, y === drop ? '#4c7933' : hash(x, y, 3) > 0.4 ? '#639642' : '#538338');
        }
      }
      break;

    case TEX.DIRT:
      fillNoise(ctx, ox, oy, ['#7a5538', '#6c4b31', '#855d3e', '#61422a'], 4);
      break;

    case TEX.STONE:
      fillNoise(ctx, ox, oy, ['#7b8085', '#6f747a', '#858b91', '#676c72'], 5);
      for (let y = 2; y < 14; y += 5) {
        for (let x = 1; x < 15; x++) {
          if (hash(x, y, 55) > 0.58) px(ctx, ox, oy, x, y, '#5c6166');
        }
      }
      break;

    case TEX.SNOW_TOP:
      fillNoise(ctx, ox, oy, ['#eef5fa', '#e5eff7', '#f6fafd', '#dbe8f3'], 6);
      break;

    case TEX.SNOW_GRASS_SIDE:
      fillNoise(ctx, ox, oy, ['#79563a', '#6b4b32', '#825e40', '#5f422b'], 7);
      for (let x = 0; x < 16; x++) {
        const drop = 3 + Math.floor(hash(x, 1, 77) * 3);
        for (let y = 0; y <= drop; y++) {
          px(ctx, ox, oy, x, y, y === drop ? '#c4d8ea' : hash(x, y, 8) > 0.45 ? '#eef5fb' : '#dfeaf4');
        }
      }
      break;

    case TEX.SNOW_BLOCK:
      fillNoise(ctx, ox, oy, ['#ebf3f9', '#e1ecf6', '#f4f9fc', '#d5e4f1'], 9);
      break;

    case TEX.SNOW_BRICKS:
      fillNoise(ctx, ox, oy, ['#edf4fa', '#e3edf5', '#f5fafe'], 10);
      drawBrickOverlay(ctx, ox, oy, '#b5cadc', '#ffffff', true);
      break;

    case TEX.PACKED_ICE:
      // Deep glacier-blue diagonal bands matching Image 2 close-up
      fillNoise(ctx, ox, oy, ['#5e93cc', '#6fa4db', '#5488c2', '#7cb1e6'], 11);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const band = (x + y) % 8;
          if (band === 0 || band === 1) {
            px(ctx, ox, oy, x, y, hash(x, y, 111) > 0.3 ? '#9cd0f5' : '#89c2ef');
          } else if (band === 4) {
            px(ctx, ox, oy, x, y, '#4a7cb5');
          } else if (band === 2 && hash(x, y, 112) > 0.55) {
            px(ctx, ox, oy, x, y, '#bce3fc');
          }
        }
      }
      break;

    case TEX.PACKED_ICE_BRICKS:
      fillNoise(ctx, ox, oy, ['#5d92ca', '#6ea3da', '#7fb3e8'], 12);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if ((x + y) % 7 === 0) px(ctx, ox, oy, x, y, '#96cbf2');
        }
      }
      drawBrickOverlay(ctx, ox, oy, '#386394', '#b8e0fb', true);
      break;

    case TEX.PACKED_ICE_WALL:
      fillNoise(ctx, ox, oy, ['#7ab4e0', '#8ac2ea', '#6ca4d1'], 13);
      for (let x = 0; x < 16; x++) {
        px(ctx, ox, oy, x, 0, '#c0e4fb');
        px(ctx, ox, oy, x, 15, '#4c7ea8');
      }
      break;

    case TEX.CHISELED_PACKED_ICE:
      fillNoise(ctx, ox, oy, ['#7cb6e3', '#8bc3ed', '#6da7d6'], 14);
      // Carved diamond rune motif
      ctx.fillStyle = '#4779a3';
      ctx.fillRect(ox + 1, oy + 1, 14, 1);
      ctx.fillRect(ox + 1, oy + 14, 14, 1);
      ctx.fillRect(ox + 1, oy + 1, 1, 14);
      ctx.fillRect(ox + 14, oy + 1, 1, 14);
      for (let d = 0; d < 4; d++) {
        px(ctx, ox, oy, 7 + d, 4 + d, '#d2f0ff');
        px(ctx, ox, oy, 8 - d, 4 + d, '#d2f0ff');
        px(ctx, ox, oy, 7 + d, 11 - d, '#4779a3');
        px(ctx, ox, oy, 8 - d, 11 - d, '#4779a3');
      }
      px(ctx, ox, oy, 7, 7, '#e8f9ff');
      px(ctx, ox, oy, 8, 7, '#e8f9ff');
      px(ctx, ox, oy, 7, 8, '#a7e4ff');
      px(ctx, ox, oy, 8, 8, '#a7e4ff');
      break;

    case TEX.BRITTLE_ICE:
      ctx.fillStyle = 'rgba(176, 224, 250, 0.72)';
      ctx.fillRect(ox, oy, 16, 16);
      fillNoise(ctx, ox, oy, ['#b5e4fc', '#9dd8f7', '#cceeff', '#8fcdf0'], 15);
      // Crisp white fracture lines
      const cracks: [number, number][] = [
        [2, 1], [3, 2], [4, 3], [5, 4], [6, 4], [7, 5], [8, 6], [9, 7],
        [6, 5], [5, 6], [5, 7], [4, 8], [3, 9],
        [9, 7], [10, 6], [11, 5], [12, 4],
        [8, 7], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12],
        [3, 10], [2, 11], [1, 12],
        [10, 11], [9, 12], [8, 13], [7, 14],
      ];
      cracks.forEach(([x, y]) => {
        px(ctx, ox, oy, x, y, '#f4fbff');
        if (y + 1 < 16) px(ctx, ox, oy, x, y + 1, '#5d9ec4');
      });
      // Bezel frame
      ctx.strokeStyle = '#dff5ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;

    case TEX.CALCITE:
      fillNoise(ctx, ox, oy, ['#dfe2de', '#d6dad5', '#e7eae6', '#cfd4cf'], 16);
      // Pale mineral veins
      for (let i = 0; i < 16; i++) {
        px(ctx, ox, oy, i, Math.floor(3 + Math.sin(i * 0.6) * 1.8), '#b8beb9');
        px(ctx, ox, oy, i, Math.floor(11 + Math.cos(i * 0.5) * 1.5), '#b8beb9');
        if (hash(i, 9, 16) > 0.6) px(ctx, ox, oy, i, Math.floor(7 + Math.sin(i) * 1), '#eef0ed');
      }
      break;

    case TEX.POLISHED_CALCITE:
      fillNoise(ctx, ox, oy, ['#e7e9e5', '#e1e4df', '#eceee9'], 17);
      ctx.strokeStyle = '#bfc4be';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      for (let x = 2; x < 14; x++) {
        px(ctx, ox, oy, x, 1, '#f7f8f6');
        px(ctx, ox, oy, 1, x, '#f4f6f3');
      }
      break;

    case TEX.POLISHED_CALCITE_BRICKS:
      fillNoise(ctx, ox, oy, ['#e6e8e3', '#dee1dc', '#ecede8'], 18);
      drawBrickOverlay(ctx, ox, oy, '#b5bbb4', '#f8f9f7', true);
      break;

    case TEX.CHISELED_SOULSHALE:
      fillNoise(ctx, ox, oy, ['#243038', '#1d2830', '#2b3942', '#182128'], 19);
      // Outer teal inlaid frame
      ctx.strokeStyle = '#387e8a';
      ctx.strokeRect(ox + 1.5, oy + 1.5, 13, 13);
      // Ancient City soul-face glyph
      const glyph: [number, number][] = [
        [5, 4], [6, 4], [9, 4], [10, 4],
        [4, 5], [5, 5], [6, 5], [9, 5], [10, 5], [11, 5],
        [5, 6], [6, 6], [9, 6], [10, 6],
        [7, 7], [8, 7],
        [4, 9], [11, 9], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 10],
        [5, 11], [6, 11], [9, 11], [10, 11],
      ];
      glyph.forEach(([x, y]) => px(ctx, ox, oy, x, y, '#4dd8eb'));
      break;

    case TEX.CHISELED_SOULSHALE_TOP:
      fillNoise(ctx, ox, oy, ['#212d35', '#1b252c', '#293640'], 20);
      ctx.strokeStyle = '#2d6873';
      ctx.strokeRect(ox + 2.5, oy + 2.5, 11, 11);
      ctx.fillStyle = '#3fc7db';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      break;

    case TEX.ICICLE:
      fillNoise(ctx, ox, oy, ['#b7e8fc', '#9dd9f5', '#dcf5ff', '#80c6eb'], 21);
      for (let y = 0; y < 16; y++) {
        px(ctx, ox, oy, 6, y, '#effbff');
        px(ctx, ox, oy, 9, y, '#62a9d1');
      }
      break;

    case TEX.ICE_CRYSTAL:
      fillNoise(ctx, ox, oy, ['#6de7ff', '#38ccf2', '#a8f3ff', '#1fa8d1'], 22);
      for (let y = 0; y < 16; y++) {
        px(ctx, ox, oy, 7, y, '#e6fcff');
        px(ctx, ox, oy, 8, y, '#b3f5ff');
      }
      break;

    case TEX.SPRUCE_LOG_SIDE:
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const ridge = x % 3 === 0 ? '#302014' : hash(x, Math.floor(y / 2), 23) > 0.5 ? '#473020' : '#3a2618';
          px(ctx, ox, oy, x, y, ridge);
        }
      }
      break;

    case TEX.SPRUCE_LOG_TOP:
      fillNoise(ctx, ox, oy, ['#69482e', '#593b25', '#785337'], 24);
      ctx.strokeStyle = '#3a2515';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.strokeStyle = '#4e331f';
      ctx.strokeRect(ox + 3.5, oy + 3.5, 9, 9);
      break;

    case TEX.SPRUCE_LEAVES:
      fillNoise(ctx, ox, oy, ['#24442f', '#1d3826', '#2c5238', '#172e1f'], 25);
      // Frost dusting on spruce needles
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y < 4 && hash(x, y, 251) > 0.45) px(ctx, ox, oy, x, y, '#d5e6ef');
          else if (hash(x, y, 252) > 0.88) px(ctx, ox, oy, x, y, '#b5cfde');
        }
      }
      break;

    case TEX.SPRUCE_PLANKS:
      fillNoise(ctx, ox, oy, ['#735032', '#68472b', '#7e5938'], 26);
      for (let y = 0; y < 16; y += 4) {
        for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, y, '#4e341e');
      }
      px(ctx, ox, oy, 7, 1, '#4e341e');
      px(ctx, ox, oy, 7, 2, '#4e341e');
      px(ctx, ox, oy, 13, 9, '#4e341e');
      px(ctx, ox, oy, 13, 10, '#4e341e');
      break;

    case TEX.COBBLESTONE:
      fillNoise(ctx, ox, oy, ['#787c82', '#63676d', '#8c9096', '#56595e'], 27);
      for (let y = 0; y < 16; y += 4) {
        for (let x = 0; x < 16; x++) {
          if (hash(x, y, 271) > 0.3) px(ctx, ox, oy, x, y, '#45484c');
        }
      }
      break;

    case TEX.DEEPSLATE:
      fillNoise(ctx, ox, oy, ['#464a52', '#3c4047', '#50555e', '#34373e'], 28);
      for (let y = 0; y < 16; y += 3) {
        for (let x = 0; x < 16; x++) {
          if (hash(x, y, 281) > 0.5) px(ctx, ox, oy, x, y, '#2b2e33');
        }
      }
      break;

    case TEX.JUKEBOX_SIDE:
      // Rich mahogany jukebox with woven diamond speaker grille (matches Image 2!)
      fillNoise(ctx, ox, oy, ['#6b3b24', '#5c311d', '#78442b'], 29);
      ctx.strokeStyle = '#33190d';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.strokeStyle = '#8b5235';
      ctx.strokeRect(ox + 1.5, oy + 1.5, 13, 13);
      // Dark woven diamond grille
      for (let y = 3; y <= 12; y++) {
        for (let x = 3; x <= 12; x++) {
          const check = (x + y) % 2 === 0;
          px(ctx, ox, oy, x, y, check ? '#211109' : '#4a2616');
        }
      }
      break;

    case TEX.JUKEBOX_TOP:
      fillNoise(ctx, ox, oy, ['#6f3f27', '#613520', '#7c482e'], 30);
      ctx.strokeStyle = '#33190d';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#18100c';
      ctx.fillRect(ox + 3, oy + 7, 10, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 5, oy + 7, 6, 1);
      break;

    case TEX.CHEST_SIDE:
      fillNoise(ctx, ox, oy, ['#8e5a20', '#7e4f1b', '#9e6626'], 31);
      ctx.strokeStyle = '#2a1a08';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#2a1a08';
      ctx.fillRect(ox + 1, oy + 5, 14, 1);
      break;

    case TEX.CHEST_FRONT:
      fillNoise(ctx, ox, oy, ['#8e5a20', '#7e4f1b', '#9e6626'], 32);
      ctx.strokeStyle = '#2a1a08';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#2a1a08';
      ctx.fillRect(ox + 1, oy + 5, 14, 1);
      // Crisp silver latch (matches Image 2!)
      ctx.fillStyle = '#9aa5b1';
      ctx.fillRect(ox + 7, oy + 4, 2, 4);
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(ox + 7, oy + 4, 1, 2);
      break;

    case TEX.CHEST_TOP:
      fillNoise(ctx, ox, oy, ['#a37533', '#95692c', '#b0803c'], 33);
      ctx.strokeStyle = '#3f2c12';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;

    case TEX.COPPER_CHEST_SIDE:
      fillNoise(ctx, ox, oy, ['#c8754b', '#b86840', '#d48259', '#5aa492'], 34);
      ctx.strokeStyle = '#5c311b';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#4c2614';
      ctx.fillRect(ox + 1, oy + 5, 14, 1);
      ctx.fillStyle = '#5dd3ba';
      ctx.fillRect(ox + 7, oy + 4, 2, 4);
      break;

    case TEX.COPPER_CHEST_FRONT:
      drawTile(ctx, TEX.COPPER_CHEST_SIDE);
      break;

    case TEX.TORCH:
      ctx.fillStyle = '#754c24';
      ctx.fillRect(ox + 6, oy + 5, 4, 11);
      ctx.fillStyle = '#ff6d1f';
      ctx.fillRect(ox + 5, oy + 1, 6, 5);
      ctx.fillStyle = '#ffd147';
      ctx.fillRect(ox + 6, oy + 2, 4, 3);
      ctx.fillStyle = '#fff8c2';
      ctx.fillRect(ox + 7, oy + 3, 2, 2);
      break;

    case TEX.GLASS:
      ctx.fillStyle = 'rgba(210, 238, 252, 0.25)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.strokeStyle = '#bfe3f7';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      px(ctx, ox, oy, 3, 3, '#f0faff');
      px(ctx, ox, oy, 4, 2, '#f0faff');
      px(ctx, ox, oy, 11, 12, '#e6f7ff');
      break;

    case TEX.FROZEN_WATER:
      fillNoise(ctx, ox, oy, ['#4d88c4', '#5894cf', '#417bb5', '#68a3db'], 35);
      for (let i = 0; i < 14; i++) {
        px(ctx, ox, oy, i, (i + 3) % 16, '#8ac0ee');
      }
      break;

    case TEX.BEDROCK:
      fillNoise(ctx, ox, oy, ['#2d3033', '#1c1f21', '#424549', '#0f1112'], 36);
      break;

    case TEX.SOUL_LANTERN:
      ctx.fillStyle = '#1f2933';
      ctx.fillRect(ox + 3, oy + 2, 10, 12);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(ox + 5, oy + 4, 6, 8);
      ctx.fillStyle = '#ccfbff';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      break;

    case TEX.BLUE_ICE:
      // Vibrant sapphire racing ice matching Image 1 boat track!
      fillNoise(ctx, ox, oy, ['#3f78d1', '#4d87e0', '#346bc2', '#5b96eb'], 40);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const b = (x + y * 2) % 9;
          if (b === 0 || b === 1) px(ctx, ox, oy, x, y, '#83b9f7');
          else if (b === 5) px(ctx, ox, oy, x, y, '#2957a8');
        }
      }
      break;

    case TEX.LAVA:
      // Glowing incandescent orange-gold molten lava
      fillNoise(ctx, ox, oy, ['#e64b00', '#ff6e00', '#ff9214', '#c73200'], 41);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const v = Math.sin(x * 0.9 + y * 0.7) * Math.cos(y * 0.6 - x * 0.4);
          if (v > 0.45) px(ctx, ox, oy, x, y, '#ffd859');
          else if (v > 0.2) px(ctx, ox, oy, x, y, '#ffaa2b');
          else if (v < -0.55) px(ctx, ox, oy, x, y, '#991f00');
        }
      }
      break;

    case TEX.LANTERN:
      // Dark iron lantern frame with warm golden-amber flame core (Image 2!)
      ctx.fillStyle = '#252c36';
      ctx.fillRect(ox + 3, oy + 2, 10, 12);
      ctx.fillStyle = '#181c22';
      ctx.fillRect(ox + 2, oy + 3, 12, 2);
      ctx.fillRect(ox + 2, oy + 12, 12, 2);
      ctx.fillStyle = '#ff8a1e';
      ctx.fillRect(ox + 5, oy + 5, 6, 7);
      ctx.fillStyle = '#ffd15c';
      ctx.fillRect(ox + 6, oy + 6, 4, 5);
      ctx.fillStyle = '#fff8c9';
      ctx.fillRect(ox + 7, oy + 7, 2, 3);
      break;

    case TEX.ICICLE_CLUSTER_DOWN:
    case TEX.ICICLE_CLUSTER_UP: {
      ctx.clearRect(ox, oy, 16, 16);
      const down = tileIndex === TEX.ICICLE_CLUSTER_DOWN;
      const spikes = [
        { x: 1, len: 9 }, { x: 3, len: 13 }, { x: 5, len: 7 }, { x: 7, len: 15 },
        { x: 9, len: 11 }, { x: 11, len: 14 }, { x: 13, len: 8 }, { x: 15, len: 6 },
      ];
      for (const s of spikes) {
        for (let i = 0; i < s.len; i++) {
          const py = down ? i : 15 - i;
          const t = i / s.len;
          const c = t > 0.72 ? '#f0fbff' : t > 0.35 ? '#a5d8f0' : '#6c9ec2';
          px(ctx, ox, oy, s.x, py, c);
          if (i < s.len * 0.45 && s.x + 1 < 16) px(ctx, ox, oy, s.x + 1, py, '#d2ecfa');
        }
      }
      break;
    }

    case TEX.PATH_TOP: {
      fillNoise(ctx, ox, oy, ['#b89c5f', '#a68b52', '#c7ab6e', '#947a46'], 45);
      break;
    }

    case TEX.OAK_PLANKS: {
      fillNoise(ctx, ox, oy, ['#b58b52', '#a87e45', '#c2985d'], 46);
      ctx.fillStyle = '#735328';
      for (let r = 0; r < 16; r += 4) ctx.fillRect(ox, oy + r, 16, 1);
      ctx.fillRect(ox + 7, oy + 1, 1, 3);
      ctx.fillRect(ox + 13, oy + 5, 1, 3);
      ctx.fillRect(ox + 4, oy + 9, 1, 3);
      ctx.fillRect(ox + 11, oy + 13, 1, 3);
      break;
    }

    case TEX.OAK_LOG_SIDE: {
      fillNoise(ctx, ox, oy, ['#6b5130', '#5e4628', '#785c36', '#4d3920'], 47);
      for (let c = 0; c < 16; c += 3) {
        ctx.fillStyle = '#42301b';
        ctx.fillRect(ox + c, oy, 1, 16);
      }
      break;
    }

    case TEX.OAK_LOG_TOP: {
      fillNoise(ctx, ox, oy, ['#a8804e', '#967144'], 48);
      ctx.strokeStyle = '#5c4324';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#856239';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#6b4d2b';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }

    case TEX.FARMLAND: {
      fillNoise(ctx, ox, oy, ['#593c23', '#4f351e', '#66462a'], 49);
      ctx.fillStyle = '#3d2815';
      for (let r = 1; r < 16; r += 3) ctx.fillRect(ox, oy + r, 16, 1);
      break;
    }

    case TEX.WHEAT: {
      ctx.clearRect(ox, oy, 16, 16);
      for (let c = 1; c < 16; c += 2) {
        const h = 10 + ((c * 7) % 5);
        for (let r = 16 - h; r < 16; r++) {
          px(ctx, ox, oy, c, r, r < 7 ? '#e8c94f' : r < 11 ? '#c7a132' : '#7ea83e');
        }
      }
      break;
    }

    case TEX.WATER: {
      fillNoise(ctx, ox, oy, ['#2d6cdf', '#387ef0', '#245dc4', '#4e93ff'], 51);
      ctx.fillStyle = 'rgba(205,235,255,0.45)';
      ctx.fillRect(ox + 2, oy + 4, 5, 1);
      ctx.fillRect(ox + 9, oy + 11, 5, 1);
      break;
    }

    case TEX.HAY_SIDE: {
      fillNoise(ctx, ox, oy, ['#d9b634', '#c9a426', '#e6c84e'], 52);
      for (let c = 0; c < 16; c += 2) {
        ctx.fillStyle = c % 4 === 0 ? '#b5911f' : '#ebd05e';
        ctx.fillRect(ox + c, oy, 1, 16);
      }
      ctx.fillStyle = '#b52828';
      ctx.fillRect(ox, oy + 4, 16, 2);
      ctx.fillRect(ox, oy + 11, 16, 2);
      break;
    }

    case TEX.HAY_TOP: {
      fillNoise(ctx, ox, oy, ['#e3c342', '#cfa929', '#b8941e'], 53);
      ctx.fillStyle = '#b52828';
      ctx.fillRect(ox, oy + 7, 16, 2);
      break;
    }

    case TEX.CRAFTING_TOP: {
      ctx.fillStyle = '#996c3a';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.strokeStyle = '#4f3217';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#4f3217';
      ctx.fillRect(ox + 5, oy, 1, 16);
      ctx.fillRect(ox + 10, oy, 1, 16);
      ctx.fillRect(ox, oy + 5, 16, 1);
      ctx.fillRect(ox, oy + 10, 16, 1);
      ctx.fillStyle = '#c29357';
      ctx.fillRect(ox + 2, oy + 2, 2, 2);
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      ctx.fillRect(ox + 12, oy + 12, 2, 2);
      break;
    }

    case TEX.CRAFTING_SIDE: {
      fillNoise(ctx, ox, oy, ['#a87d47', '#966d3b', '#b88b52'], 55);
      ctx.fillStyle = '#4d3116';
      ctx.fillRect(ox, oy, 16, 2);
      ctx.fillRect(ox, oy + 14, 16, 2);
      // Tool silhouette (saw & hammer)
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 3, oy + 5, 3, 6);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(ox + 4, oy + 10, 1, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox + 9, oy + 5, 4, 3);
      ctx.fillStyle = '#6b4724';
      ctx.fillRect(ox + 10, oy + 8, 2, 4);
      break;
    }

    case TEX.FURNACE_FRONT: {
      fillNoise(ctx, ox, oy, ['#7d7d7d', '#6e6e6e', '#8c8c8c', '#5e5e5e'], 56);
      ctx.fillStyle = '#262626';
      ctx.fillRect(ox + 3, oy + 2, 10, 4);
      ctx.fillRect(ox + 3, oy + 9, 10, 5);
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(ox + 5, oy + 11, 6, 3);
      ctx.fillStyle = '#ffd152';
      ctx.fillRect(ox + 6, oy + 12, 4, 2);
      break;
    }

    case TEX.BED_TOP: {
      ctx.fillStyle = '#c42b2b';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = '#e03c3c';
      ctx.fillRect(ox + 1, oy + 6, 14, 9);
      ctx.fillStyle = '#f2f4f7';
      ctx.fillRect(ox + 1, oy + 1, 14, 5);
      ctx.fillStyle = '#d4d9df';
      ctx.fillRect(ox + 2, oy + 4, 12, 2);
      break;
    }

    case TEX.DOOR: {
      fillNoise(ctx, ox, oy, ['#9c723e', '#8a6232', '#ad814a'], 58);
      ctx.fillStyle = '#4a3215';
      ctx.strokeStyle = '#4a3215';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillRect(ox + 3, oy + 2, 4, 4);
      ctx.fillRect(ox + 9, oy + 2, 4, 4);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(ox + 12, oy + 8, 2, 2);
      ctx.fillStyle = '#6e4c24';
      ctx.fillRect(ox + 3, oy + 9, 10, 5);
      break;
    }

    case TEX.BOOKSHELF: {
      ctx.fillStyle = '#a87d47';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = '#382513';
      ctx.fillRect(ox, oy + 2, 16, 5);
      ctx.fillRect(ox, oy + 9, 16, 5);
      const bookColors = ['#b83232', '#2d68b8', '#338a4b', '#d19b2e', '#75469e', '#d6c5a3'];
      for (let i = 0; i < 16; i += 2) {
        ctx.fillStyle = bookColors[(i * 3) % bookColors.length];
        ctx.fillRect(ox + i, oy + 2, 2, 5);
        ctx.fillStyle = bookColors[(i + 2) % bookColors.length];
        ctx.fillRect(ox + i, oy + 9, 2, 5);
      }
      break;
    }

    case TEX.MOSSY_COBBLE: {
      fillNoise(ctx, ox, oy, ['#787c7f', '#666a6d', '#8a8e91', '#496e3b', '#3b5c2f'], 60);
      ctx.fillStyle = '#334d28';
      ctx.fillRect(ox + 2, oy + 5, 4, 3);
      ctx.fillRect(ox + 9, oy + 10, 5, 3);
      break;
    }

    case TEX.WOOL_WHITE: {
      fillNoise(ctx, ox, oy, ['#eef2f6', '#e2e8f0', '#f8fafc', '#d5dde6'], 61);
      break;
    }

    case TEX.WOOL_RED: {
      fillNoise(ctx, ox, oy, ['#c92a2a', '#b82525', '#db3b3b', '#a61e1e'], 62);
      break;
    }

    case TEX.BELL: {
      fillNoise(ctx, ox, oy, ['#f5c542', '#e0a928', '#ffde6b', '#b88314'], 63);
      ctx.fillStyle = '#fff5bd';
      ctx.fillRect(ox + 4, oy + 3, 3, 9);
      break;
    }

    default:
      fillNoise(ctx, ox, oy, ['#8899aa', '#778899'], tileIndex);
  }
}

export interface AtlasBundle {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  iconCache: Map<AnyItemId, string>;
}

let cachedBundle: AtlasBundle | null = null;

export function getAtlasBundle(renderer?: THREE.WebGLRenderer): AtlasBundle {
  if (cachedBundle) return cachedBundle;

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_PX;
  canvas.height = ATLAS_PX;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, ATLAS_PX, ATLAS_PX);

  for (let i = 0; i < 64; i++) {
    drawTile(ctx, i);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  if (renderer) {
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  texture.needsUpdate = true;

  cachedBundle = { texture, canvas, iconCache: new Map() };
  return cachedBundle;
}

// Dedicated repeating animated lava CanvasTexture so lavafalls visibly flow!
let cachedLavaTex: THREE.CanvasTexture | null = null;
export function getLavaTexture(renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  if (cachedLavaTex) return cachedLavaTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const v =
        Math.sin(x * 0.45 + Math.sin(y * 0.35) * 1.6) * 0.55 +
        Math.cos(y * 0.39 - x * 0.25) * 0.45;
      if (v > 0.45) ctx.fillStyle = '#ffe066';
      else if (v > 0.15) ctx.fillStyle = '#ffa024';
      else if (v > -0.25) ctx.fillStyle = '#ff5e00';
      else if (v > -0.6) ctx.fillStyle = '#d93800';
      else ctx.fillStyle = '#9e1f00';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (renderer) tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  cachedLavaTex = tex;
  return tex;
}

export function getTileUV(tileIndex: number): [number, number, number, number] {
  const col = tileIndex % ATLAS_GRID;
  const row = Math.floor(tileIndex / ATLAS_GRID);
  // Slight inset prevents bleeding between adjacent tiles
  const pad = 0.002;
  const u0 = col / ATLAS_GRID + pad;
  const u1 = (col + 1) / ATLAS_GRID - pad;
  // Flip V because Canvas y=0 is top while WebGL v=1 is top
  const v1 = 1 - row / ATLAS_GRID - pad;
  const v0 = 1 - (row + 1) / ATLAS_GRID + pad;
  return [u0, v0, u1, v1];
}

// Generate crisp 32x32 isometric/pixel icons for hotbar & inventory
export function getItemIconUrl(id: AnyItemId): string {
  const bundle = getAtlasBundle();
  const existing = bundle.iconCache.get(id);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (isBlockId(id)) {
    const def = BLOCK_DEFS[id];
    const drawTileTo = (tileIdx: number, dx: number, dy: number, dw: number, dh: number, shade?: string) => {
      const col = tileIdx % ATLAS_GRID;
      const row = Math.floor(tileIdx / ATLAS_GRID);
      ctx.drawImage(bundle.canvas, col * 16, row * 16, 16, 16, dx, dy, dw, dh);
      if (shade) {
        ctx.fillStyle = shade;
        ctx.fillRect(dx, dy, dw, dh);
      }
    };

    if (def.shape === 'icicle-down') {
      ctx.fillStyle = '#c9f0ff';
      ctx.beginPath(); ctx.moveTo(9, 4); ctx.lineTo(23, 4); ctx.lineTo(16, 29); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fc7e8';
      ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(23, 4); ctx.lineTo(16, 29); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2fcff';
      ctx.fillRect(11, 5, 3, 12);
    } else if (def.shape === 'icicle-up') {
      ctx.fillStyle = '#c9f0ff';
      ctx.beginPath(); ctx.moveTo(9, 28); ctx.lineTo(23, 28); ctx.lineTo(16, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fc7e8';
      ctx.beginPath(); ctx.moveTo(16, 28); ctx.lineTo(23, 28); ctx.lineTo(16, 3); ctx.closePath(); ctx.fill();
    } else if (def.shape === 'crystal') {
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath(); ctx.moveTo(16, 2); ctx.lineTo(24, 15); ctx.lineTo(19, 29); ctx.lineTo(13, 29); ctx.lineTo(8, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath(); ctx.moveTo(16, 3); ctx.lineTo(16, 28); ctx.lineTo(10, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(21, 16, 5, 11);
      ctx.fillRect(6, 17, 4, 10);
    } else if (def.shape === 'torch' || def.shape === 'lantern') {
      drawTileTo(def.texSide, 2, 2, 28, 28);
    } else if (def.shape === 'slab') {
      drawTileTo(def.texSide, 4, 14, 24, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(4, 14, 24, 3);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.strokeRect(4.5, 14.5, 23, 11);
    } else if (def.shape === 'stairs') {
      drawTileTo(def.texSide, 4, 16, 24, 12);
      drawTileTo(def.texSide, 14, 6, 14, 12);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.strokeRect(4.5, 16.5, 23, 11);
      ctx.strokeRect(14.5, 6.5, 13, 11);
    } else if (def.shape === 'wall') {
      drawTileTo(def.texSide, 10, 4, 12, 24);
      drawTileTo(def.texSide, 4, 10, 24, 12, 'rgba(0,0,0,0.12)');
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.strokeRect(10.5, 4.5, 11, 23);
    } else if (def.shape === 'chest') {
      const fTile = id === BlockId.CopperChest ? TEX.COPPER_CHEST_SIDE : TEX.CHEST_FRONT;
      drawTileTo(fTile, 4, 7, 24, 20);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.strokeRect(4.5, 7.5, 23, 19);
    } else if (def.shape === 'wheat' || def.shape === 'door' || def.shape === 'bell') {
      drawTileTo(def.texSide, 2, 2, 28, 28);
    } else if (def.shape === 'bed') {
      drawTileTo(TEX.BED_TOP, 3, 10, 26, 16);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.strokeRect(3.5, 10.5, 25, 15);
    } else if (def.shape === 'fence') {
      drawTileTo(def.texSide, 12, 4, 8, 24);
      drawTileTo(def.texSide, 4, 10, 24, 5);
      drawTileTo(def.texSide, 4, 19, 24, 5);
    } else {
      // Crisp Minecraft-style angled 2.5D cube preview
      ctx.save();
      // Left-top face (slightly brighter top)
      ctx.beginPath();
      ctx.moveTo(16, 3); ctx.lineTo(28, 9); ctx.lineTo(16, 15); ctx.lineTo(4, 9); ctx.closePath();
      ctx.clip();
      drawTileTo(def.texTop, 4, 3, 24, 13, 'rgba(255,255,255,0.14)');
      ctx.restore();

      // Left face
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(4, 9); ctx.lineTo(16, 15); ctx.lineTo(16, 29); ctx.lineTo(4, 23); ctx.closePath();
      ctx.clip();
      drawTileTo(def.texSide, 4, 9, 13, 20, 'rgba(0,0,0,0.06)');
      ctx.restore();

      // Right face (shadowed)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(16, 15); ctx.lineTo(28, 9); ctx.lineTo(28, 23); ctx.lineTo(16, 29); ctx.closePath();
      ctx.clip();
      drawTileTo(def.texSide, 15, 9, 14, 20, 'rgba(0,0,0,0.28)');
      ctx.restore();

      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(16, 3); ctx.lineTo(28, 9); ctx.lineTo(28, 23); ctx.lineTo(16, 29);
      ctx.lineTo(4, 23); ctx.lineTo(4, 9); ctx.closePath();
      ctx.stroke();
    }
  } else {
    const item = SPECIAL_ITEMS[id as SpecialItemId];
    switch (id) {
      case SpecialItemId.SilkTouchPickaxe:
        ctx.fillStyle = '#754c24';
        ctx.fillRect(14, 10, 4, 18);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(6, 5, 20, 5);
        ctx.fillRect(4, 8, 5, 6);
        ctx.fillRect(23, 8, 5, 6);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(8, 6, 16, 2);
        // Silk glint
        ctx.fillStyle = '#d8b4fe';
        ctx.fillRect(15, 4, 2, 2);
        break;
      case SpecialItemId.DiamondSword:
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(25, 4); ctx.lineTo(28, 7); ctx.lineTo(13, 22); ctx.lineTo(10, 19); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath(); ctx.moveTo(25, 5); ctx.lineTo(26, 6); ctx.lineTo(12, 20); ctx.lineTo(11, 19); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(6, 16, 10, 3);
        ctx.fillStyle = '#754c24';
        ctx.fillRect(4, 23, 6, 5);
        break;
      case SpecialItemId.IceBall:
      case SpecialItemId.Snowball: {
        const isIce = id === SpecialItemId.IceBall;
        ctx.fillStyle = isIce ? '#5cc8f5' : '#cbd5e1';
        ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isIce ? '#b8f0ff' : '#f1f5f9';
        ctx.beginPath(); ctx.arc(14, 14, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(11, 10, 4, 3);
        if (isIce) {
          ctx.fillStyle = '#22a1d6';
          ctx.fillRect(18, 17, 4, 2);
          ctx.fillRect(14, 21, 5, 2);
        }
        break;
      }
      case SpecialItemId.PotionOfFreezing:
      case SpecialItemId.WarmElixir: {
        const isCold = id === SpecialItemId.PotionOfFreezing;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(13, 4, 6, 5);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(13, 2, 6, 3);
        ctx.fillStyle = isCold ? '#0891b2' : '#c2410c';
        ctx.beginPath(); ctx.arc(16, 19, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isCold ? '#67e8f9' : '#fdba74';
        ctx.beginPath(); ctx.arc(14, 18, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(11, 14, 3, 3);
        break;
      }
      case SpecialItemId.ArrowOfFreezing:
        ctx.fillStyle = '#78502e';
        ctx.fillRect(5, 15, 20, 3);
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath(); ctx.moveTo(28, 16.5); ctx.lineTo(19, 10); ctx.lineTo(19, 23); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e0f7ff';
        ctx.fillRect(3, 12, 5, 9);
        break;
      case SpecialItemId.MusicDiscFlurry:
      case SpecialItemId.MusicDiscGlacier:
      case SpecialItemId.MusicDiscAurora:
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.ellipse(16, 16, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3f3f46';
        ctx.beginPath(); ctx.ellipse(16, 16, 9, 6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = item?.accentColor ?? '#38bdf8';
        ctx.beginPath(); ctx.ellipse(16, 16, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(15, 15, 2, 2);
        break;
      case SpecialItemId.AcaciaBoat:
      case SpecialItemId.CherryBoat: {
        const isCherry = id === SpecialItemId.CherryBoat;
        const hull = isCherry ? '#f2a6bc' : '#ea7034';
        const trim = isCherry ? '#c9768f' : '#b84b1a';
        const inside = isCherry ? '#fcd5e0' : '#f7a579';
        // Hull silhouette
        ctx.fillStyle = hull;
        ctx.fillRect(4, 15, 24, 7);
        ctx.fillRect(6, 22, 20, 3);
        ctx.fillStyle = inside;
        ctx.fillRect(6, 13, 20, 3);
        ctx.fillStyle = trim;
        ctx.fillRect(4, 19, 24, 2);
        // Oars
        ctx.fillStyle = '#6e4522';
        ctx.fillRect(2, 11, 6, 3);
        ctx.fillRect(24, 11, 6, 3);
        break;
      }
      case SpecialItemId.Bread:
        ctx.fillStyle = '#8a5219';
        ctx.fillRect(4, 13, 24, 11);
        ctx.fillRect(6, 11, 20, 14);
        ctx.fillStyle = '#d99641';
        ctx.fillRect(6, 12, 20, 9);
        ctx.fillStyle = '#f0bc68';
        ctx.fillRect(8, 13, 5, 4);
        ctx.fillRect(16, 13, 6, 4);
        break;
      case SpecialItemId.Emerald:
        ctx.fillStyle = '#065f46';
        ctx.beginPath(); ctx.moveTo(16, 3); ctx.lineTo(25, 11); ctx.lineTo(25, 22); ctx.lineTo(16, 29); ctx.lineTo(7, 22); ctx.lineTo(7, 11); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(22, 12); ctx.lineTo(22, 20); ctx.lineTo(16, 26); ctx.lineTo(10, 20); ctx.lineTo(10, 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6ee7b7';
        ctx.fillRect(12, 9, 4, 8);
        break;
      case SpecialItemId.GoldenApple:
        ctx.fillStyle = '#78502e';
        ctx.fillRect(15, 4, 3, 5);
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath(); ctx.arc(16, 18, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(14.5, 16.5, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(11, 12, 4, 4);
        break;
      case SpecialItemId.DiamondPickaxe:
        ctx.fillStyle = '#754c24';
        ctx.fillRect(14, 11, 4, 17);
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(5, 5, 22, 5);
        ctx.fillRect(3, 8, 5, 7);
        ctx.fillRect(24, 8, 5, 7);
        ctx.fillStyle = '#a5f3fc';
        ctx.fillRect(7, 6, 18, 2);
        break;
      case SpecialItemId.DiamondAxe:
        ctx.fillStyle = '#754c24';
        ctx.fillRect(12, 9, 4, 19);
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(14, 4, 12, 12);
        ctx.fillRect(18, 14, 6, 4);
        ctx.fillStyle = '#a5f3fc';
        ctx.fillRect(16, 6, 8, 4);
        break;
      case SpecialItemId.Bow:
        ctx.fillStyle = '#78350f';
        ctx.fillRect(18, 4, 4, 4);
        ctx.fillRect(21, 7, 4, 18);
        ctx.fillRect(18, 24, 4, 4);
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(11, 6, 2, 20);
        ctx.fillRect(12, 15, 11, 2);
        break;
      case SpecialItemId.EnderPearl:
        ctx.fillStyle = '#064e3b';
        ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0d9488';
        ctx.beginPath(); ctx.arc(15, 15, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5eead4';
        ctx.beginPath(); ctx.arc(13, 13, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ccfbf1';
        ctx.fillRect(11, 10, 3, 3);
        break;
      case SpecialItemId.FlintAndSteel:
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(16, 8, 10, 16);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(18, 10, 6, 12);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(6, 12, 9, 10);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(13, 5, 4, 5);
        break;
      case SpecialItemId.WaterBucket:
      case SpecialItemId.LavaBucket: {
        const isLava = id === SpecialItemId.LavaBucket;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(6, 10, 20, 16);
        ctx.fillRect(9, 25, 14, 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(8, 12, 16, 11);
        ctx.fillStyle = isLava ? '#ff6a00' : '#2563eb';
        ctx.fillRect(8, 9, 16, 6);
        ctx.fillStyle = isLava ? '#fde047' : '#93c5fd';
        ctx.fillRect(10, 10, 6, 3);
        break;
      }
      case SpecialItemId.Elytra:
        ctx.fillStyle = '#475569';
        ctx.fillRect(4, 9, 10, 16);
        ctx.fillRect(18, 9, 10, 16);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(6, 11, 7, 11);
        ctx.fillRect(19, 11, 7, 11);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(13, 6, 6, 6);
        break;
      case SpecialItemId.Diamond:
        ctx.fillStyle = '#0891b2';
        ctx.beginPath(); ctx.moveTo(16, 3); ctx.lineTo(27, 16); ctx.lineTo(16, 29); ctx.lineTo(5, 16); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(24, 16); ctx.lineTo(16, 26); ctx.lineTo(8, 16); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(12, 10, 4, 6);
        break;
      case SpecialItemId.IronIngot:
      case SpecialItemId.GoldIngot: {
        const isGold = id === SpecialItemId.GoldIngot;
        ctx.fillStyle = isGold ? '#a16207' : '#64748b';
        ctx.fillRect(5, 13, 22, 11);
        ctx.fillStyle = isGold ? '#facc15' : '#cbd5e1';
        ctx.fillRect(7, 11, 18, 9);
        ctx.fillStyle = isGold ? '#fef08a' : '#f8fafc';
        ctx.fillRect(9, 12, 10, 3);
        break;
      }
      case SpecialItemId.CookedSteak:
        ctx.fillStyle = '#451a03';
        ctx.fillRect(5, 10, 22, 13);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(7, 12, 18, 9);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(9, 13, 8, 5);
        break;
      case SpecialItemId.Cake:
        ctx.fillStyle = '#d97706';
        ctx.fillRect(5, 15, 22, 11);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(5, 11, 22, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(8, 10, 4, 4);
        ctx.fillRect(16, 9, 4, 4);
        ctx.fillRect(21, 11, 3, 3);
        break;
    }
  }

  const url = c.toDataURL();
  bundle.iconCache.set(id, url);
  return url;
}
