import {
  BlockId,
  BiomeName,
  WATER_LEVEL,
  WORLD_X,
  WORLD_Y,
  WORLD_Z,
} from './types';

// Deterministic hash-based 2D/3D value noise for repeatable terrain & caves
function hash2(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 1274126177) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1597334677);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise2(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = smooth(x - xi);
  const zf = smooth(z - zi);
  const a = hash2(xi, zi, seed);
  const b = hash2(xi + 1, zi, seed);
  const c = hash2(xi, zi + 1, seed);
  const d = hash2(xi + 1, zi + 1, seed);
  return a + (b - a) * xf + (c - a) * zf + (a - b - c + d) * xf * zf;
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const zf = smooth(z - zi);

  const n000 = hash3(xi, yi, zi, seed);
  const n100 = hash3(xi + 1, yi, zi, seed);
  const n010 = hash3(xi, yi + 1, zi, seed);
  const n110 = hash3(xi + 1, yi + 1, zi, seed);
  const n001 = hash3(xi, yi, zi + 1, seed);
  const n101 = hash3(xi + 1, yi, zi + 1, seed);
  const n011 = hash3(xi, yi + 1, zi + 1, seed);
  const n111 = hash3(xi + 1, yi + 1, zi + 1, seed);

  const x00 = n000 + (n100 - n000) * xf;
  const x10 = n010 + (n110 - n010) * xf;
  const x01 = n001 + (n101 - n001) * xf;
  const x11 = n011 + (n111 - n011) * xf;
  const y0 = x00 + (x10 - x00) * yf;
  const y1 = x01 + (x11 - x01) * yf;
  return y0 + (y1 - y0) * zf;
}

export class VoxelWorld {
  public readonly blocks: Uint8Array;
  public readonly heightMap: Int16Array;

  constructor() {
    this.blocks = new Uint8Array(WORLD_X * WORLD_Y * WORLD_Z);
    this.heightMap = new Int16Array(WORLD_X * WORLD_Z);
  }

  public inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < WORLD_X && y >= 0 && y < WORLD_Y && z >= 0 && z < WORLD_Z;
  }

  public idx(x: number, y: number, z: number): number {
    return (y * WORLD_Z + z) * WORLD_X + x;
  }

  public get(x: number, y: number, z: number): BlockId {
    if (x < 0 || x >= WORLD_X || y < 0 || y >= WORLD_Y || z < 0 || z >= WORLD_Z) {
      return BlockId.Air;
    }
    return this.blocks[this.idx(x, y, z)] as BlockId;
  }

  public set(x: number, y: number, z: number, id: BlockId) {
    if (!this.inBounds(x, y, z)) return;
    this.blocks[this.idx(x, y, z)] = id;
  }

  public getBiomeAt(x: number, y: number, z: number): BiomeName {
    if (x >= 13 && x <= 32 && z >= 13 && z <= 32 && y <= 13) return 'Ancient City';
    if (y < WATER_LEVEL - 2 && x >= 16 && x <= 62 && z >= 10 && z <= 42) return 'Ice Caves';
    if (x >= 8 && x <= 35 && z >= 45 && z <= 70 && y >= WATER_LEVEL) return 'Snowy Village';
    if (Math.abs(x - (58 + Math.sin(z * 0.08) * 5)) < 6 && y <= WATER_LEVEL + 3) return 'Frozen River';
    if (z > 61) return 'Taiga Border';
    return 'Snowy Peaks';
  }

  public generate() {
    const seed = 2642026;
    this.blocks.fill(BlockId.Air);

    // 1. Base terrain heightmap with Snowy Peaks, Frozen River, and Taiga Border
    for (let z = 0; z < WORLD_Z; z++) {
      for (let x = 0; x < WORLD_X; x++) {
        const n1 = noise2(x * 0.045, z * 0.045, seed);
        const n2 = noise2(x * 0.11, z * 0.11, seed + 7) * 0.35;
        let h = 24 + Math.floor((n1 + n2 - 0.5) * 9);

        // Flatten spawn plaza around (40, 44) slightly for shrine + arch
        const ds = Math.hypot(x - 40, z - 44);
        if (ds < 10) {
          const blend = Math.max(0, 1 - ds / 10);
          h = Math.round(h * (1 - blend) + 24 * blend);
        }

        // Flatten Snowy Village valley (x: 9..34, z: 46..69) cleanly at y = 24
        if (x >= 6 && x <= 37 && z >= 43 && z <= 72) {
          const vx = Math.max(0, Math.max(9 - x, x - 34));
          const vz = Math.max(0, Math.max(46 - z, z - 69));
          const vd = Math.hypot(vx, vz);
          const vb = Math.max(0, 1 - vd / 4.2);
          h = Math.round(h * (1 - vb) + 24 * vb);
        }

        // Dramatic snowy mountain rim near northern & western edges (natural perimeter)
        const edgeNorth = Math.max(0, 14 - z) / 14;
        const edgeWest = Math.max(0, 12 - x) / 12;
        const edgeEast = Math.max(0, x - (WORLD_X - 13)) / 12;
        h += Math.round((edgeNorth * edgeNorth * 11) + (edgeWest * edgeWest * 8) + (edgeEast * edgeEast * 7));

        // Winding Frozen River running N-S on east side
        const riverCenter = 58 + Math.sin(z * 0.085) * 5.2;
        const riverDist = Math.abs(x - riverCenter);
        if (riverDist < 4.5) {
          const rb = 1 - riverDist / 4.5;
          h = Math.min(h, Math.round(WATER_LEVEL - 2 * rb));
        }

        h = Math.max(6, Math.min(WORLD_Y - 6, h));
        this.heightMap[z * WORLD_X + x] = h;

        const isTaiga = z > 63 + Math.sin(x * 0.12) * 3;
        const isSnowPeak = h >= 29;

        for (let y = 0; y <= h; y++) {
          if (y === 0) {
            this.set(x, y, z, BlockId.Bedrock);
          } else if (y < 9) {
            this.set(x, y, z, BlockId.Deepslate);
          } else if (y < h - 3) {
            // Mix Calcite and Packed Ice beneath cold terrain
            const underCold = !isTaiga && noise3(x * 0.12, y * 0.15, z * 0.12, seed + 22) > 0.52;
            this.set(x, y, z, underCold ? (hash3(x, y, z, seed + 3) > 0.45 ? BlockId.PackedIce : BlockId.Calcite) : BlockId.Stone);
          } else if (y < h) {
            this.set(x, y, z, isSnowPeak ? BlockId.SnowBlock : BlockId.Dirt);
          } else {
            if (h < WATER_LEVEL) {
              this.set(x, y, z, BlockId.Dirt);
            } else if (isSnowPeak) {
              this.set(x, y, z, BlockId.SnowBlock);
            } else if (isTaiga) {
              this.set(x, y, z, BlockId.Grass);
            } else {
              this.set(x, y, z, BlockId.SnowyGrass);
            }
          }
        }

        // Fill Frozen River surface
        if (h < WATER_LEVEL) {
          for (let y = h + 1; y < WATER_LEVEL; y++) {
            this.set(x, y, z, BlockId.FrozenWater);
          }
          this.set(x, WATER_LEVEL, z, hash2(x, z, 99) > 0.72 ? BlockId.PackedIce : BlockId.FrozenWater);
        }
      }
    }

    // 2. Carve Main Subterranean Ice Cave Biome (beneath x: 24..54, z: 14..36, y: 10..20)
    this.carveIceCaves(seed);

    // 3. Carve Ancient City Ruin Chamber (x: 15..31, z: 16..31, y: 5..12)
    this.buildAncientCityRuin();

    // 4. Carve glowing Ice Cave Entrance Arch + Staircase right in front of spawn!
    this.buildCaveEntranceAndShrine();

    // 5. Build Complete Authentic Minecraft Snowy Village (Blacksmith, Library, Cottage, Church, Farms, Well & Bell!)
    this.buildSnowyVillage();

    // 6. Place Spruce Trees organically on surface (avoid shrine, arch, river & village)
    this.placeSpruceTrees(seed);

    // 7. Add Brittle Ice Showcase Patch & Calcite Arch near spawn ridge
    this.buildSurfaceShowcase();
  }

  private carveIceCaves(seed: number) {
    // Primary cavernous Ice Cave chamber centered at (40, 14, 24)
    for (let z = 12; z <= 37; z++) {
      for (let x = 25; x <= 56; x++) {
        const dx = (x - 40.5) / 14.5;
        const dz = (z - 24.5) / 11.5;
        const baseR = dx * dx + dz * dz;
        const wobble = (noise2(x * 0.14, z * 0.14, seed + 41) - 0.5) * 0.45;
        if (baseR + wobble > 1.0) continue;

        const floorY = 10 + Math.round((noise2(x * 0.16, z * 0.16, seed + 55) - 0.5) * 3);
        const ceilY = Math.min(
          this.heightMap[z * WORLD_X + x] - 3,
          19 + Math.round((noise2(x * 0.14, z * 0.14, seed + 66) - 0.5) * 3),
        );
        if (ceilY <= floorY + 3) continue;

        // Carve deep crevasse running east-west through z: 21..25
        const isCrevasse = z >= 21 && z <= 25 && x >= 31 && x <= 49;
        const actualFloor = isCrevasse ? 5 : floorY;

        for (let y = actualFloor; y <= ceilY; y++) {
          this.set(x, y, z, BlockId.Air);
        }

        // Line cave floor, ceiling & perimeter shell with Packed Ice, Calcite, and Snow patches
        const placeShell = (sx: number, sy: number, sz: number, isCeiling: boolean) => {
          if (!this.inBounds(sx, sy, sz)) return;
          if (this.get(sx, sy, sz) === BlockId.Air) return;
          const r = noise3(sx * 0.22, sy * 0.22, sz * 0.22, seed + 77);
          if (r > 0.58) this.set(sx, sy, sz, BlockId.Calcite);
          else if (r > 0.22 || isCeiling) this.set(sx, sy, sz, BlockId.PackedIce);
          else this.set(sx, sy, sz, BlockId.SnowBlock);
        };

        placeShell(x, actualFloor - 1, z, false);
        placeShell(x, ceilY + 1, z, true);

        // Crevasse bottom gets Packed Ice & a few glowing Ice Crystals
        if (isCrevasse) {
          this.set(x, 4, z, BlockId.PackedIce);
          if (hash2(x, z, seed + 123) > 0.88) {
            this.set(x, 5, z, BlockId.IceCrystal);
          }
          // Spanning Brittle Ice bridge across the crevasse (x: 37..43)!
          if (x >= 37 && x <= 43) {
            const bridgeY = 12;
            this.set(x, bridgeY, z, BlockId.BrittleIce);
          } else if (x === 33 || x === 34 || x === 46 || x === 47) {
            this.set(x, 12, z, BlockId.BrittleIce);
          }
        } else {
          // Dense delicate hanging Icicle clusters from Ice Cave ceiling (Image 2!)
          const ic = hash2(x, z, seed + 201);
          if (ic > 0.70 && ceilY - actualFloor >= 5) {
            this.set(x, ceilY, z, BlockId.IcicleDown);
            if (ic > 0.89 && ceilY - actualFloor >= 7) {
              this.set(x, ceilY - 1, z, BlockId.IcicleDown);
            }
          }
          // Place glowing Ice Crystals and floor icicle tufts on Packed Ice floors
          const crys = hash2(x, z, seed + 205);
          if (crys > 0.90 && this.get(x, actualFloor - 1, z) === BlockId.PackedIce) {
            this.set(x, actualFloor, z, BlockId.IceCrystal);
          } else if (crys < 0.08 && ceilY - actualFloor >= 5) {
            this.set(x, actualFloor, z, BlockId.IcicleUp);
          }
        }
      }
    }

    // Wrap outer wall blocks touching air inside the Ice Cave with Packed Ice & Calcite
    for (let z = 11; z <= 38; z++) {
      for (let x = 24; x <= 57; x++) {
        for (let y = 5; y <= 21; y++) {
          const id = this.get(x, y, z);
          if (id === BlockId.Stone || id === BlockId.Dirt || id === BlockId.Deepslate) {
            if (
              this.get(x + 1, y, z) === BlockId.Air ||
              this.get(x - 1, y, z) === BlockId.Air ||
              this.get(x, y, z + 1) === BlockId.Air ||
              this.get(x, y, z - 1) === BlockId.Air
            ) {
              const r = noise3(x * 0.2, y * 0.2, z * 0.2, seed + 88);
              this.set(x, y, z, r > 0.56 ? BlockId.Calcite : BlockId.PackedIce);
            }
          }
        }
      }
    }

    // === IMAGE 1: Elevated Blue Ice Boat Racing Track with Calcite Wall railings & Torches ===
    for (let x = 29; x <= 51; x++) {
      for (let z = 21; z <= 25; z++) {
        // Clear generous headroom for boats
        for (let y = 13; y <= 16; y++) {
          this.set(x, y, z, BlockId.Air);
        }
        const isRail = z === 21 || z === 25;
        if (isRail) {
          this.set(x, 12, z, BlockId.PolishedCalciteBricks);
          // Leave opening for cave stair landing at x: 39..41 on south side (z=25)
          const stairOpen = z === 25 && x >= 39 && x <= 41;
          if (!stairOpen) {
            this.set(x, 13, z, BlockId.CalciteWall);
            if (x % 4 === 1) {
              this.set(x, 14, z, BlockId.Torch);
            }
          }
        } else {
          // Center Blue Ice racing lane! Leave a small Brittle Ice hazard detour at x: 46..48, z: 23
          const isBrittleSpot = x >= 46 && x <= 48 && z === 23;
          this.set(x, 12, z, isBrittleSpot ? BlockId.BrittleIce : BlockId.BlueIce);
        }
      }
      // Tall stone/calcite bridge support pillars descending to crevasse bottom
      if (x % 6 === 0) {
        for (const pz of [21, 25]) {
          for (let y = 5; y <= 11; y++) {
            this.set(x, y, pz, y % 3 === 0 ? BlockId.PolishedCalciteBricks : BlockId.Calcite);
          }
        }
      }
    }

    // Scenic Packed Ice Brick arch framing the center of the Ice Boat Track
    for (const px of [36, 44]) {
      for (const pz of [20, 26]) {
        for (let y = 10; y <= 18; y++) {
          this.set(px, y, pz, y === 12 || y === 16 ? BlockId.ChiseledPackedIce : BlockId.PackedIceBricks);
        }
        this.set(px, 13, pz + (pz === 20 ? -1 : 1), BlockId.IceCrystal);
      }
    }

    // === IMAGE 1: Dramatic Flowing Lavafalls down the Packed Ice Cliffs! ===
    // Main tall lavafall centered on the north cliff wall visible right down the cave entrance!
    for (let y = 5; y <= 18; y++) {
      for (let lx = 41; lx <= 42; lx++) {
        this.set(lx, y, 15, BlockId.Lava);
        this.set(lx, y, 14, BlockId.Deepslate);
      }
    }
    for (let lx = 40; lx <= 43; lx++) {
      for (let lz = 15; lz <= 17; lz++) {
        this.set(lx, 4, lz, BlockId.Deepslate);
        if (lx >= 41 && lx <= 42 && lz <= 16) this.set(lx, 5, lz, BlockId.Lava);
      }
    }
    // Secondary narrow lavafall along the eastern ice cliff
    for (let y = 7; y <= 18; y++) {
      this.set(52, y, 19, BlockId.Lava);
      this.set(53, y, 19, BlockId.Deepslate);
    }
    this.set(52, 6, 19, BlockId.Deepslate);
    this.set(52, 7, 19, BlockId.Lava);

    // === IMAGE 2: Iconic Cave Jukebox + Chest Playlist Ledge with Warm Lantern & Floor Icicles ===
    for (let lx = 31; lx <= 36; lx++) {
      for (let lz = 28; lz <= 32; lz++) {
        for (let y = 13; y <= 17; y++) this.set(lx, y, lz, BlockId.Air);
        this.set(lx, 12, lz, BlockId.PackedIce);
        this.set(lx, 11, lz, BlockId.PackedIce);
      }
    }
    // Jukebox with Wooden Chest directly on top (playlist enabled!)
    this.set(34, 13, 30, BlockId.Jukebox);
    this.set(34, 14, 30, BlockId.Chest);
    // Warm iron Lantern sitting on the packed-ice step to the left (Image 2!)
    this.set(32, 13, 30, BlockId.PackedIce);
    this.set(32, 14, 30, BlockId.Lantern);
    // Dense floor icicle clusters sprouting right next to the Jukebox (Image 2!)
    this.set(35, 13, 29, BlockId.IcicleUp);
    this.set(36, 13, 29, BlockId.IcicleUp);
    this.set(35, 13, 30, BlockId.IcicleUp);
    // Warm torch accent near hanging icicle on south ledge
    this.set(37, 13, 27, BlockId.PolishedCalcite);
    this.set(37, 14, 27, BlockId.Lantern);
  }

  private buildAncientCityRuin() {
    // Deep subterranean chamber at x: 15..30, z: 17..30, y: 5..12
    for (let z = 17; z <= 30; z++) {
      for (let x = 15; x <= 30; x++) {
        for (let y = 5; y <= 12; y++) {
          this.set(x, y, z, BlockId.Air);
        }
        // Floor with Deepslate & Chiseled Soulshale grid
        const isTrim = (x === 16 || x === 29 || z === 18 || z === 29 || (x === 22 && z === 23));
        this.set(x, 4, z, isTrim ? BlockId.ChiseledSoulshale : BlockId.Deepslate);
        // Ceiling
        this.set(x, 13, z, BlockId.Deepslate);
      }
    }

    // Connecting tunnel from Ice Cave (x: 29..34, z: 22..25, y: 6..11)
    for (let x = 29; x <= 34; x++) {
      for (let z = 22; z <= 25; z++) {
        for (let y = 6; y <= 11; y++) {
          this.set(x, y, z, BlockId.Air);
        }
        this.set(x, 5, z, BlockId.Deepslate);
        // Stair step up toward cave floor
        if (x === 31) this.set(x, 6, z, BlockId.Deepslate);
        if (x === 32) this.set(x, 7, z, BlockId.Deepslate);
        if (x === 33) this.set(x, 8, z, BlockId.Deepslate);
        if (x === 34) this.set(x, 9, z, BlockId.Deepslate);
      }
    }

    // Ancient City Chiseled Soulshale portal frame & columns
    for (let y = 5; y <= 11; y++) {
      this.set(17, y, 20, BlockId.ChiseledSoulshale);
      this.set(17, y, 27, BlockId.ChiseledSoulshale);
      this.set(27, y, 20, BlockId.Deepslate);
      this.set(27, y, 27, BlockId.Deepslate);
    }
    for (let z = 20; z <= 27; z++) {
      this.set(17, 11, z, BlockId.ChiseledSoulshale);
      this.set(17, 5, z, BlockId.ChiseledSoulshale);
    }
    this.set(17, 10, 21, BlockId.SoulLantern);
    this.set(17, 10, 26, BlockId.SoulLantern);
    this.set(22, 5, 23, BlockId.ChiseledSoulshale);
    this.set(22, 6, 23, BlockId.CopperChest); // Loot chest!
    this.set(23, 5, 21, BlockId.SoulLantern);
    this.set(23, 5, 26, BlockId.SoulLantern);
  }

  private buildCaveEntranceAndShrine() {
    // 1. Flat Snow Brick & Polished Calcite plaza right around spawn (x: 36..44, z: 39..46, y: 24)
    for (let z = 39; z <= 46; z++) {
      for (let x = 36; x <= 44; x++) {
        for (let y = 25; y <= 34; y++) this.set(x, y, z, BlockId.Air);
        const border = x === 36 || x === 44 || z === 39 || z === 46;
        this.set(x, 24, z, border ? BlockId.PolishedCalciteBricks : BlockId.SnowBricks);
        this.set(x, 23, z, BlockId.Calcite);
      }
    }

    // 2. Decorative low Packed Ice Wall rim along plaza edges
    for (const x of [36, 37, 43, 44]) {
      this.set(x, 25, 46, BlockId.PackedIceWall);
    }
    // Warm torches & glowing Ice Crystals on corner posts
    for (const [px, pz] of [[36, 39], [44, 39], [36, 46], [44, 46]]) {
      this.set(px, 25, pz, BlockId.ChiseledPackedIce);
      this.set(px, 26, pz, px === 36 ? BlockId.Torch : BlockId.IceCrystal);
    }

    // 3. Jukebox + Chest stacked on top (showcasing 26.4 Jukebox Playlist automation!)
    this.set(38, 25, 41, BlockId.Jukebox);
    this.set(38, 26, 41, BlockId.Chest); // Chest on Jukebox enables automatic playlist!
    this.set(42, 25, 41, BlockId.PolishedCalcite);
    this.set(42, 26, 41, BlockId.CopperChest); // Secondary bonus chest!

    // 4. Grand Carved Ice Cave Entrance Arch directly North of spawn (z: 36..38, x: 37..43)
    for (let x = 37; x <= 43; x++) {
      for (let y = 25; y <= 31; y++) this.set(x, y, 37, BlockId.Air);
      for (let y = 25; y <= 31; y++) this.set(x, y, 38, BlockId.Air);
    }
    // Arch pillars
    for (let y = 25; y <= 29; y++) {
      this.set(37, y, 38, y === 27 ? BlockId.ChiseledPackedIce : BlockId.PackedIceBricks);
      this.set(43, y, 38, y === 27 ? BlockId.ChiseledPackedIce : BlockId.PackedIceBricks);
      this.set(37, y, 37, BlockId.CalciteWall);
      this.set(43, y, 37, BlockId.CalciteWall);
    }
    // Arch lintel & hanging icicles
    for (let x = 37; x <= 43; x++) {
      this.set(x, 30, 38, x === 40 ? BlockId.ChiseledPackedIce : BlockId.PackedIceBricks);
      this.set(x, 31, 38, BlockId.SnowBrickSlab);
      if (x >= 38 && x <= 42) {
        this.set(x, 29, 38, x % 2 === 0 ? BlockId.IcicleDown : BlockId.PackedIceSlab);
      }
    }
    // Glowing Ice Crystals flanking the arch
    this.set(38, 25, 38, BlockId.IceCrystal);
    this.set(42, 25, 38, BlockId.IceCrystal);

    // 5. Staircase descending cleanly from (x: 39..41, z: 38, y: 24) straight into Ice Cave (z: 27, y: 13)
    for (let i = 0; i <= 11; i++) {
      const sz = 37 - i;
      const sy = 23 - i;
      for (let sx = 38; sx <= 42; sx++) {
        // Headroom tunnel
        for (let ty = sy + 1; ty <= sy + 5; ty++) {
          this.set(sx, ty, sz, BlockId.Air);
        }
        // Step block
        if (sx >= 39 && sx <= 41) {
          this.set(sx, sy, sz, i % 2 === 0 ? BlockId.PackedIceStairs : BlockId.CalciteStairs);
          this.set(sx, sy - 1, sz, BlockId.PackedIce);
        } else {
          // Side walls
          for (let ty = sy; ty <= sy + 4; ty++) {
            this.set(sx, ty, sz, ty === sy + 1 ? BlockId.PolishedCalciteBricks : BlockId.PackedIce);
          }
          if (i % 3 === 1) {
            this.set(sx, sy + 2, sz, BlockId.IceCrystal);
          }
        }
        // Ceiling of tunnel with occasional hanging icicle
        this.set(sx, sy + 6, sz, BlockId.PackedIce);
        if (sx === 40 && i % 4 === 2 && sy + 5 > sy + 3) {
          this.set(sx, sy + 5, sz, BlockId.IcicleDown);
        }
      }
    }
  }

  private buildSurfaceShowcase() {
    // Small scenic Packed Ice pavilion arch on the west ridge so panorama looks epic
    const bx = 29, bz = 44;
    const by = this.heightMap[bz * WORLD_X + bx] + 1;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.set(bx + dx, by - 1, bz + dz, BlockId.SnowBricks);
      }
    }
    for (let y = 0; y <= 4; y++) {
      this.set(bx - 2, by + y, bz - 2, BlockId.PolishedCalciteBricks);
      this.set(bx + 2, by + y, bz - 2, BlockId.PolishedCalciteBricks);
      this.set(bx - 2, by + y, bz + 2, BlockId.PolishedCalciteBricks);
      this.set(bx + 2, by + y, bz + 2, BlockId.PolishedCalciteBricks);
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
          this.set(bx + dx, by + 5, bz + dz, BlockId.PackedIceBricks);
        } else {
          this.set(bx + dx, by + 5, bz + dz, BlockId.BrittleIce);
        }
      }
    }
    this.set(bx, by, bz, BlockId.ChiseledPackedIce);
    this.set(bx, by + 1, bz, BlockId.IceCrystal);
  }

  private buildSnowyVillage() {
    const g = 24; // Flat ground level

    // 1. Clear airspace and ensure solid grassy/snow foundation across village site
    for (let z = 46; z <= 68; z++) {
      for (let x = 9; x <= 33; x++) {
        this.set(x, g - 1, z, BlockId.Dirt);
        this.set(x, g, z, BlockId.SnowyGrass);
        for (let y = g + 1; y <= g + 12; y++) {
          this.set(x, y, z, BlockId.Air);
        }
      }
    }

    // 2. Classic Village Dirt Path Network (connecting Spawn Plaza -> Well Square -> every building)
    const path = (x: number, z: number) => {
      if (this.inBounds(x, g, z)) {
        this.set(x, g, z, BlockId.PathBlock);
        this.set(x, g + 1, z, BlockId.Air);
      }
    };
    // Road from Spawn Plaza (36, 44) curving west & south into Village Square
    for (let x = 21; x <= 36; x++) {
      path(x, 56);
      path(x, 55);
    }
    for (let z = 44; z <= 56; z++) {
      path(35, z);
      path(34, z);
    }
    // Central square around Well (x: 19..24, z: 53..59)
    for (let z = 53; z <= 59; z++) {
      for (let x = 19; x <= 24; x++) {
        path(x, z);
      }
    }
    // North-south street leading to farms
    for (let z = 47; z <= 66; z++) {
      path(21, z);
      path(22, z);
    }
    // West-east cross street linking Blacksmith, Cottage, Library, Church
    for (let x = 11; x <= 30; x++) {
      path(x, 56);
      path(x, 57);
    }

    // 3. Central Cobblestone Town Well + Golden Village Bell (x: 20..23, z: 55..58)
    for (let x = 20; x <= 23; x++) {
      for (let z = 55; z <= 58; z++) {
        const edge = x === 20 || x === 23 || z === 55 || z === 58;
        if (edge) {
          this.set(x, g, z, BlockId.Cobblestone);
          this.set(x, g + 1, z, (x + z) % 3 === 0 ? BlockId.MossyCobblestone : BlockId.Cobblestone);
        } else {
          this.set(x, g - 2, z, BlockId.Cobblestone);
          this.set(x, g - 1, z, BlockId.Water);
          this.set(x, g, z, BlockId.Water);
        }
      }
    }
    // Corner Fence pillars + pitched roof over well
    for (const [wx, wz] of [[20, 55], [23, 55], [20, 58], [23, 58]]) {
      this.set(wx, g + 2, wz, BlockId.Fence);
      this.set(wx, g + 3, wz, BlockId.Fence);
    }
    for (let x = 20; x <= 23; x++) {
      for (let z = 55; z <= 58; z++) {
        this.set(x, g + 4, z, BlockId.Cobblestone);
        this.set(x, g + 5, z, BlockId.SnowBlock);
      }
    }
    // Golden Village Bell mounted right by the square!
    this.set(24, g + 1, 56, BlockId.OakLog);
    this.set(24, g + 2, 56, BlockId.Bell);
    // Warm well lanterns
    this.set(20, g + 2, 54, BlockId.Lantern);
    this.set(23, g + 2, 59, BlockId.Lantern);

    // 4. Village Blacksmith / Weaponsmith (NW: x: 10..17, z: 47..53)
    const bx0 = 10, bz0 = 47;
    for (let x = bx0; x <= bx0 + 7; x++) {
      for (let z = bz0; z <= bz0 + 6; z++) {
        this.set(x, g, z, BlockId.Cobblestone);
        // Right side (x: 15..17) is the open lava forge patio
        const isPatio = x >= bx0 + 5;
        if (!isPatio) {
          const isWall = x === bx0 || x === bx0 + 4 || z === bz0 || z === bz0 + 6;
          if (isWall) {
            for (let y = 1; y <= 3; y++) {
              const corner = (x === bx0 || x === bx0 + 4) && (z === bz0 || z === bz0 + 6);
              const isWin = y === 2 && z === bz0 + 3 && x === bx0;
              this.set(x, g + y, z, corner ? BlockId.OakLog : isWin ? BlockId.Glass : y === 1 ? BlockId.Cobblestone : BlockId.OakPlanks);
            }
          }
        }
        // Flat stone rim roof over entire Blacksmith
        this.set(x, g + 4, z, (x === bx0 || x === bx0 + 7 || z === bz0 || z === bz0 + 6) ? BlockId.Cobblestone : BlockId.OakPlanks);
      }
    }
    // Blacksmith doorway facing south onto path
    this.set(bx0 + 2, g + 1, bz0 + 6, BlockId.Door);
    this.set(bx0 + 2, g + 2, bz0 + 6, BlockId.Air);
    // Support posts for forge awning
    for (let y = 1; y <= 3; y++) {
      this.set(bx0 + 7, g + y, bz0, BlockId.Fence);
      this.set(bx0 + 7, g + y, bz0 + 6, BlockId.Fence);
    }
    // Glowing Lava Forge + Furnaces + Crafting Table + Loot Chest inside!
    this.set(bx0 + 6, g + 1, bz0 + 1, BlockId.Cobblestone);
    this.set(bx0 + 6, g + 1, bz0 + 2, BlockId.Lava);
    this.set(bx0 + 6, g + 1, bz0 + 3, BlockId.Lava);
    this.set(bx0 + 5, g + 1, bz0 + 2, BlockId.Cobblestone);
    this.set(bx0 + 5, g + 1, bz0 + 3, BlockId.Cobblestone);
    this.set(bx0 + 5, g + 2, bz0 + 1, BlockId.Furnace);
    this.set(bx0 + 5, g + 1, bz0 + 1, BlockId.Furnace);
    this.set(bx0 + 1, g + 1, bz0 + 1, BlockId.Chest); // Weaponsmith Loot Chest!
    this.set(bx0 + 2, g + 1, bz0 + 1, BlockId.CraftingTable);
    this.set(bx0 + 1, g + 1, bz0 + 4, BlockId.Bed);
    this.set(bx0 + 3, g + 2, bz0 + 5, BlockId.Torch);

    // 5. Village Librarian House (NE: x: 25..31, z: 47..53)
    this.buildVillageCottage(25, 47, g, 'library');

    // 6. Village Cottage A (SW: x: 10..16, z: 60..66)
    this.buildVillageCottage(10, 60, g, 'cottage');

    // 7. Village Church / Chapel Tower (SE: x: 25..31, z: 59..66)
    const cx0 = 25, cz0 = 59;
    for (let x = cx0; x <= cx0 + 5; x++) {
      for (let z = cz0; z <= cz0 + 6; z++) {
        this.set(x, g, z, (x + z) % 2 === 0 ? BlockId.Cobblestone : BlockId.MossyCobblestone);
        const wall = x === cx0 || x === cx0 + 5 || z === cz0 || z === cz0 + 6;
        if (wall) {
          for (let y = 1; y <= 4; y++) {
            const win = y === 2 && ((z === cz0 + 3 && (x === cx0 || x === cx0 + 5)) || (x === cx0 + 2 && z === cz0 + 6));
            this.set(x, g + y, z, win ? BlockId.Glass : (x + y + z) % 4 === 0 ? BlockId.MossyCobblestone : BlockId.Cobblestone);
          }
        }
        this.set(x, g + 5, z, BlockId.Cobblestone);
      }
    }
    // Tall Bell Tower Steeple on front end (z: 59..62)
    for (let y = 5; y <= 9; y++) {
      for (let x = cx0 + 1; x <= cx0 + 4; x++) {
        for (let z = cz0; z <= cz0 + 3; z++) {
          const wall = x === cx0 + 1 || x === cx0 + 4 || z === cz0 || z === cz0 + 3;
          if (wall) {
            const archWin = y === 7 && ((x === cx0 + 2 && z === cz0) || (x === cx0 + 1 && z === cz0 + 1) || (x === cx0 + 4 && z === cz0 + 1));
            this.set(x, g + y, z, archWin ? BlockId.Air : BlockId.Cobblestone);
          } else {
            this.set(x, g + y, z, BlockId.Air);
          }
        }
      }
    }
    for (let x = cx0 + 1; x <= cx0 + 4; x++) {
      for (let z = cz0; z <= cz0 + 3; z++) {
        this.set(x, g + 10, z, BlockId.SnowBlock);
      }
    }
    this.set(cx0 + 2, g + 1, cz0, BlockId.Door);
    this.set(cx0 + 2, g + 2, cz0, BlockId.Air);
    this.set(cx0 + 2, g + 1, cz0 + 5, BlockId.CraftingTable);
    this.set(cx0 + 3, g + 1, cz0 + 5, BlockId.Chest);
    this.set(cx0 + 2, g + 3, cz0 + 3, BlockId.Lantern);
    this.set(cx0 + 2, g + 6, cz0 + 1, BlockId.IceCrystal);

    // 8. Two Irrigated Village Wheat Farms + Hay Bales
    this.buildVillageFarm(19, 47, g);
    this.buildVillageFarm(18, 61, g);
    this.set(17, g + 1, 51, BlockId.HayBale);
    this.set(17, g + 2, 51, BlockId.HayBale);
    this.set(18, g + 1, 51, BlockId.HayBale);
    this.set(17, g + 1, 64, BlockId.HayBale);
    this.set(17, g + 1, 65, BlockId.HayBale);

    // 9. Red & White Wool Market Stall beside the square (x: 11..15, z: 54..55)
    for (let x = 11; x <= 15; x++) {
      const wool = x % 2 === 0 ? BlockId.WoolRed : BlockId.WoolWhite;
      this.set(x, g + 3, 54, wool);
      this.set(x, g + 3, 55, wool);
    }
    this.set(11, g + 1, 54, BlockId.Fence);
    this.set(11, g + 2, 54, BlockId.Fence);
    this.set(15, g + 1, 54, BlockId.Fence);
    this.set(15, g + 2, 54, BlockId.Fence);
    this.set(13, g + 1, 54, BlockId.Chest);
    this.set(13, g + 2, 55, BlockId.Lantern);

    // 10. Village Lamp Posts lighting every Dirt Path intersection
    for (const [lx, lz] of [[18, 54], [25, 55], [18, 59], [24, 62], [31, 55]]) {
      this.set(lx, g + 1, lz, BlockId.Fence);
      this.set(lx, g + 2, lz, BlockId.Fence);
      this.set(lx, g + 3, lz, BlockId.Fence);
      this.set(lx, g + 4, lz, BlockId.Lantern);
    }
  }

  private buildVillageCottage(x0: number, z0: number, g: number, kind: 'library' | 'cottage') {
    for (let x = x0; x <= x0 + 6; x++) {
      for (let z = z0; z <= z0 + 6; z++) {
        this.set(x, g, z, BlockId.Cobblestone);
        const wall = x === x0 || x === x0 + 6 || z === z0 || z === z0 + 6;
        const corner = (x === x0 || x === x0 + 6) && (z === z0 || z === z0 + 6);
        if (wall) {
          for (let y = 1; y <= 3; y++) {
            const win = y === 2 && ((z === z0 + 3 && (x === x0 || x === x0 + 6)) || (x === x0 + 3 && (z === z0 || z === z0 + 6)));
            this.set(x, g + y, z, corner ? BlockId.OakLog : win ? BlockId.Glass : y === 1 ? BlockId.Cobblestone : BlockId.OakPlanks);
          }
        }
        // Pitched gable roof with crisp snowy cap
        const distFromMid = Math.abs(x - (x0 + 3));
        const roofY = g + 6 - distFromMid;
        this.set(x, roofY, z, distFromMid === 0 ? BlockId.SnowBlock : BlockId.SprucePlanks);
        if (distFromMid <= 1) {
          this.set(x, roofY + 1, z, BlockId.SnowBlock);
        }
      }
    }
    // Front door facing the Village Square
    const doorZ = kind === 'library' ? z0 + 6 : z0;
    this.set(x0 + 3, g + 1, doorZ, BlockId.Door);
    this.set(x0 + 3, g + 2, doorZ, BlockId.Air);

    // Interior furnishings
    if (kind === 'library') {
      for (let z = z0 + 1; z <= z0 + 3; z++) {
        this.set(x0 + 1, g + 1, z, BlockId.Bookshelf);
        this.set(x0 + 1, g + 2, z, BlockId.Bookshelf);
      }
      this.set(x0 + 5, g + 1, z0 + 1, BlockId.CraftingTable);
      this.set(x0 + 5, g + 1, z0 + 2, BlockId.Chest);
      this.set(x0 + 5, g + 1, z0 + 4, BlockId.Bed);
      this.set(x0 + 4, g + 2, z0 + 5, BlockId.Torch);
    } else {
      this.set(x0 + 1, g + 1, z0 + 5, BlockId.Bed);
      this.set(x0 + 2, g + 1, z0 + 5, BlockId.Chest);
      this.set(x0 + 5, g + 1, z0 + 5, BlockId.Furnace);
      this.set(x0 + 5, g + 1, z0 + 4, BlockId.CraftingTable);
      this.set(x0 + 1, g + 2, z0 + 1, BlockId.Torch);
    }
    this.set(x0 + 4, g + 2, kind === 'library' ? z0 + 7 : z0 - 1, BlockId.Torch);
  }

  private buildVillageFarm(x0: number, z0: number, g: number) {
    for (let x = x0; x <= x0 + 4; x++) {
      for (let z = z0; z <= z0 + 4; z++) {
        const edge = x === x0 || x === x0 + 4 || z === z0 || z === z0 + 4;
        if (edge) {
          this.set(x, g, z, BlockId.OakLog);
          this.set(x, g + 1, z, BlockId.Air);
        } else if (x === x0 + 2) {
          // Center irrigation water channel
          this.set(x, g, z, BlockId.Water);
          this.set(x, g + 1, z, BlockId.Air);
        } else {
          this.set(x, g, z, BlockId.Farmland);
          this.set(x, g + 1, z, BlockId.Wheat);
        }
      }
    }
  }

  private placeSpruceTrees(seed: number) {
    for (let z = 6; z < WORLD_Z - 6; z += 3) {
      for (let x = 6; x < WORLD_X - 6; x += 3) {
        const jx = x + Math.floor(hash2(x, z, seed + 31) * 2);
        const jz = z + Math.floor(hash2(x, z, seed + 32) * 2);
        if (hash2(jx, jz, seed + 33) < 0.64) continue;
        // Keep spawn plaza, cave arch, village, and river clear
        if (jx >= 34 && jx <= 46 && jz >= 35 && jz <= 49) continue;
        if (jx >= 7 && jx <= 36 && jz >= 44 && jz <= 71) continue;
        if (Math.hypot(jx - 29, jz - 44) < 6) continue;
        const groundY = this.heightMap[jz * WORLD_X + jx];
        if (groundY <= WATER_LEVEL) continue;
        const gBlock = this.get(jx, groundY, jz);
        if (gBlock !== BlockId.SnowyGrass && gBlock !== BlockId.Grass && gBlock !== BlockId.SnowBlock) continue;

        const trunkH = 5 + Math.floor(hash2(jx, jz, seed + 44) * 3);
        for (let y = 1; y <= trunkH; y++) {
          this.set(jx, groundY + y, jz, BlockId.SpruceLog);
        }
        // Tiered conifer foliage with frost-dusted Spruce Leaves
        for (let ly = 2; ly <= trunkH + 1; ly++) {
          const tier = ly - 2;
          const r = Math.max(0, 2 - Math.floor(tier / 2));
          for (let dz = -r; dz <= r; dz++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.abs(dx) === r && Math.abs(dz) === r && r >= 2) continue;
              if (dx === 0 && dz === 0 && ly <= trunkH) continue;
              const tx = jx + dx;
              const tz = jz + dz;
              if (this.inBounds(tx, groundY + ly, tz) && this.get(tx, groundY + ly, tz) === BlockId.Air) {
                this.set(tx, groundY + ly, tz, BlockId.SpruceLeaves);
              }
            }
          }
        }
      }
    }
  }
}
