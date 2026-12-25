export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  SnowyGrass = 4,
  SnowBlock = 5,
  SnowBricks = 6,
  SnowBrickStairs = 7,
  SnowBrickSlab = 8,
  PackedIce = 9,
  PackedIceBricks = 10,
  PackedIceStairs = 11,
  PackedIceSlab = 12,
  PackedIceWall = 13,
  ChiseledPackedIce = 14,
  BrittleIce = 15,
  Calcite = 16,
  PolishedCalcite = 17,
  PolishedCalciteBricks = 18,
  CalciteStairs = 19,
  CalciteSlab = 20,
  CalciteWall = 21,
  ChiseledSoulshale = 22,
  IcicleDown = 23,
  IcicleUp = 24,
  IceCrystal = 25,
  SpruceLog = 26,
  SpruceLeaves = 27,
  SprucePlanks = 28,
  Cobblestone = 29,
  Deepslate = 30,
  Jukebox = 31,
  Chest = 32,
  CopperChest = 33,
  Torch = 34,
  Glass = 35,
  FrozenWater = 36,
  Bedrock = 37,
  SoulLantern = 38,
  BlueIce = 39,
  Lava = 40,
  Lantern = 41,
  PathBlock = 42,
  OakPlanks = 43,
  OakLog = 44,
  Farmland = 45,
  Wheat = 46,
  Water = 47,
  HayBale = 48,
  CraftingTable = 49,
  Furnace = 50,
  Bed = 51,
  Door = 52,
  Bell = 53,
  Bookshelf = 54,
  Fence = 55,
  MossyCobblestone = 56,
  WoolWhite = 57,
  WoolRed = 58,
}

export enum ItemKind {
  Block = 'block',
  Tool = 'tool',
  Projectile = 'projectile',
  Potion = 'potion',
  Disc = 'disc',
  Boat = 'boat',
  Food = 'food',
  Currency = 'currency',
}

export enum SpecialItemId {
  SilkTouchPickaxe = 101,
  IceBall = 102,
  PotionOfFreezing = 103,
  ArrowOfFreezing = 104,
  WarmElixir = 105,
  MusicDiscFlurry = 106,
  MusicDiscGlacier = 107,
  MusicDiscAurora = 108,
  Snowball = 109,
  DiamondSword = 110,
  AcaciaBoat = 111,
  CherryBoat = 112,
  Bread = 113,
  Emerald = 114,
  GoldenApple = 115,
  DiamondPickaxe = 116,
  DiamondAxe = 117,
  Bow = 118,
  EnderPearl = 119,
  FlintAndSteel = 120,
  WaterBucket = 121,
  LavaBucket = 122,
  Elytra = 123,
  Diamond = 124,
  IronIngot = 125,
  GoldIngot = 126,
  CookedSteak = 127,
  Cake = 128,
}

export type AnyItemId = BlockId | SpecialItemId;

export type BlockShape =
  | 'cube'
  | 'stairs'
  | 'slab'
  | 'wall'
  | 'icicle-down'
  | 'icicle-up'
  | 'crystal'
  | 'torch'
  | 'lantern'
  | 'chest'
  | 'wheat'
  | 'bed'
  | 'door'
  | 'bell'
  | 'fence';

export type SoundGroup = 'stone' | 'ice' | 'snow' | 'wood' | 'grass' | 'crystal' | 'glass';

export type CatalogCategory = 'deep-freeze' | 'building' | 'nature' | 'combat' | 'utility';

export interface BlockDef {
  id: BlockId;
  name: string;
  solid: boolean;
  transparent: boolean;
  shape: BlockShape;
  hardness: number; // seconds to break bare-handed
  sound: SoundGroup;
  lightLevel?: number;
  slippery?: boolean;
  category: CatalogCategory;
  // Atlas tile indices (0..63 in 8x8 atlas)
  texTop: number;
  texSide: number;
  texBottom: number;
  roughness: number;
  metalness?: number;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  requiresSilkTouch?: boolean;
  isHeatSource?: boolean;
  is264?: boolean;
  shortDesc: string;
}

export interface ItemDef {
  id: AnyItemId;
  name: string;
  kind: ItemKind;
  category: CatalogCategory;
  is264?: boolean;
  shortDesc: string;
  stackable: boolean;
  maxStack: number;
  blockId?: BlockId;
  discTrackId?: MusicTrackId;
  accentColor: string;
}

export interface InventorySlot {
  id: AnyItemId;
  count: number;
}

export type MusicTrackId = 'flurry' | 'glacier' | 'aurora';

export interface MusicTrack {
  id: MusicTrackId;
  title: string;
  artist: string;
  discId: SpecialItemId;
  bpm: number;
  durationSec: number;
}

export interface Recipe {
  id: string;
  name: string;
  category: 'building' | 'brewing' | 'utility';
  ingredients: { id: AnyItemId; count: number }[];
  output: { id: AnyItemId; count: number };
  is264?: boolean;
  note?: string;
}

export type GameMode = 'survival' | 'creative';
export type ShaderMode = 'off' | 'vibrant' | 'ultra';
export type WeatherMode = 'clear' | 'snow' | 'blizzard';
export type BiomeName = 'Snowy Peaks' | 'Snowy Village' | 'Ice Caves' | 'Ancient City' | 'Frozen River' | 'Taiga Border';

export interface TeleportSpot {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface GameSnapshot {
  screen: 'title' | 'playing' | 'paused';
  pointerLocked: boolean;
  mode: GameMode;
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  xp: number; // 0..100
  xpLevel: number;
  frost: number; // 0..100
  isFreezing: boolean;
  isWarming: boolean;
  crackingBrittleIce: boolean;
  biome: BiomeName;
  coords: { x: number; y: number; z: number };
  facing: 'North' | 'South' | 'East' | 'West';
  targetName: string | null;
  targetHint: string | null;
  selectedSlot: number;
  hotbar: (InventorySlot | null)[];
  inventory: Record<number, number>;
  improvedFog: boolean;
  shaderMode: ShaderMode;
  weatherMode: WeatherMode;
  timeOfDay: number; // 0..1 (0.25 noon, 0.75 midnight)
  frostbiteCount: number;
  villagerCount: number;
  jukeboxPlaying: boolean;
  jukeboxTrackTitle: string | null;
  jukeboxArtist: string | null;
  jukeboxPlaylistActive: boolean;
  jukeboxPlaylistCount: number;
  toast: string | null;
  muted: boolean;
  damageFlash: number; // 0..1
  inCave: boolean;
  ridingBoat: boolean;
  boatSpeed: number;
  gliding: boolean;
  f3Open: boolean;
}

// World constants (80x48x80 = 5x5 chunks of 16x48x16)
export const CHUNK_SIZE = 16;
export const CHUNKS_X = 5;
export const CHUNKS_Z = 5;
export const WORLD_X = CHUNK_SIZE * CHUNKS_X; // 80
export const WORLD_Z = CHUNK_SIZE * CHUNKS_Z; // 80
export const WORLD_Y = 48;
export const WATER_LEVEL = 22;

// Atlas tile indices (8x8 grid = 64 tiles of 16x16 px)
export const TEX = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  SNOW_TOP: 4,
  SNOW_GRASS_SIDE: 5,
  SNOW_BLOCK: 6,
  SNOW_BRICKS: 7,
  PACKED_ICE: 8,
  PACKED_ICE_BRICKS: 9,
  CHISELED_PACKED_ICE: 10,
  BRITTLE_ICE: 11,
  CALCITE: 12,
  POLISHED_CALCITE: 13,
  POLISHED_CALCITE_BRICKS: 14,
  CHISELED_SOULSHALE: 15,
  ICICLE: 16,
  ICE_CRYSTAL: 17,
  SPRUCE_LOG_SIDE: 18,
  SPRUCE_LOG_TOP: 19,
  SPRUCE_LEAVES: 20,
  SPRUCE_PLANKS: 21,
  COBBLESTONE: 22,
  DEEPSLATE: 23,
  JUKEBOX_SIDE: 24,
  JUKEBOX_TOP: 25,
  CHEST_SIDE: 26,
  CHEST_FRONT: 27,
  CHEST_TOP: 28,
  COPPER_CHEST_FRONT: 29,
  COPPER_CHEST_SIDE: 30,
  TORCH: 31,
  GLASS: 32,
  FROZEN_WATER: 33,
  BEDROCK: 34,
  SOUL_LANTERN: 35,
  CHISELED_SOULSHALE_TOP: 36,
  BRITTLE_ICE_CRACK1: 37,
  BRITTLE_ICE_CRACK2: 38,
  PACKED_ICE_WALL: 39,
  BLUE_ICE: 40,
  LAVA: 41,
  LANTERN: 42,
  ICICLE_CLUSTER_DOWN: 43,
  ICICLE_CLUSTER_UP: 44,
  PATH_TOP: 45,
  OAK_PLANKS: 46,
  OAK_LOG_SIDE: 47,
  OAK_LOG_TOP: 48,
  FARMLAND: 49,
  WHEAT: 50,
  WATER: 51,
  HAY_SIDE: 52,
  HAY_TOP: 53,
  CRAFTING_TOP: 54,
  CRAFTING_SIDE: 55,
  FURNACE_FRONT: 56,
  BED_TOP: 57,
  DOOR: 58,
  BOOKSHELF: 59,
  MOSSY_COBBLE: 60,
  WOOL_WHITE: 61,
  WOOL_RED: 62,
  BELL: 63,
} as const;

export const BLOCK_DEFS: Record<BlockId, BlockDef> = {
  [BlockId.Air]: {
    id: BlockId.Air, name: 'Air', solid: false, transparent: true, shape: 'cube',
    hardness: 0, sound: 'stone', category: 'nature', texTop: 0, texSide: 0, texBottom: 0,
    roughness: 1, shortDesc: '',
  },
  [BlockId.Grass]: {
    id: BlockId.Grass, name: 'Grass Block', solid: true, transparent: false, shape: 'cube',
    hardness: 0.45, sound: 'grass', category: 'nature',
    texTop: TEX.GRASS_TOP, texSide: TEX.GRASS_SIDE, texBottom: TEX.DIRT, roughness: 0.92,
    shortDesc: 'Temperate turf along the border ridge.',
  },
  [BlockId.Dirt]: {
    id: BlockId.Dirt, name: 'Dirt', solid: true, transparent: false, shape: 'cube',
    hardness: 0.4, sound: 'grass', category: 'nature',
    texTop: TEX.DIRT, texSide: TEX.DIRT, texBottom: TEX.DIRT, roughness: 0.95,
    shortDesc: 'Loose soil beneath surface meadows.',
  },
  [BlockId.Stone]: {
    id: BlockId.Stone, name: 'Stone', solid: true, transparent: false, shape: 'cube',
    hardness: 1.0, sound: 'stone', category: 'building',
    texTop: TEX.STONE, texSide: TEX.STONE, texBottom: TEX.STONE, roughness: 0.9,
    shortDesc: 'Solid subterranean rock.',
  },
  [BlockId.SnowyGrass]: {
    id: BlockId.SnowyGrass, name: 'Snowy Grass', solid: true, transparent: false, shape: 'cube',
    hardness: 0.45, sound: 'snow', category: 'nature',
    texTop: TEX.SNOW_TOP, texSide: TEX.SNOW_GRASS_SIDE, texBottom: TEX.DIRT, roughness: 0.94,
    shortDesc: 'Frost-blanketed turf above Ice Caves.',
  },
  [BlockId.SnowBlock]: {
    id: BlockId.SnowBlock, name: 'Snow Block', solid: true, transparent: false, shape: 'cube',
    hardness: 0.35, sound: 'snow', category: 'deep-freeze',
    texTop: TEX.SNOW_TOP, texSide: TEX.SNOW_TOP, texBottom: TEX.SNOW_TOP, roughness: 0.95,
    shortDesc: 'Packed snow. Craft into Snow Bricks.',
  },
  [BlockId.SnowBricks]: {
    id: BlockId.SnowBricks, name: 'Snow Bricks', solid: true, transparent: false, shape: 'cube',
    hardness: 0.55, sound: 'snow', category: 'deep-freeze', is264: true,
    texTop: TEX.SNOW_BRICKS, texSide: TEX.SNOW_BRICKS, texBottom: TEX.SNOW_BRICKS, roughness: 0.9,
    shortDesc: 'Crisp winter masonry block from 26.4.',
  },
  [BlockId.SnowBrickStairs]: {
    id: BlockId.SnowBrickStairs, name: 'Snow Brick Stairs', solid: true, transparent: true, shape: 'stairs',
    hardness: 0.55, sound: 'snow', category: 'deep-freeze', is264: true,
    texTop: TEX.SNOW_BRICKS, texSide: TEX.SNOW_BRICKS, texBottom: TEX.SNOW_BRICKS, roughness: 0.9,
    shortDesc: 'Stepped Snow Brick architecture.',
  },
  [BlockId.SnowBrickSlab]: {
    id: BlockId.SnowBrickSlab, name: 'Snow Brick Slab', solid: true, transparent: true, shape: 'slab',
    hardness: 0.55, sound: 'snow', category: 'deep-freeze', is264: true,
    texTop: TEX.SNOW_BRICKS, texSide: TEX.SNOW_BRICKS, texBottom: TEX.SNOW_BRICKS, roughness: 0.9,
    shortDesc: 'Half-height Snow Brick block.',
  },
  [BlockId.PackedIce]: {
    id: BlockId.PackedIce, name: 'Packed Ice', solid: true, transparent: false, shape: 'cube',
    hardness: 0.65, sound: 'ice', slippery: true, category: 'deep-freeze',
    texTop: TEX.PACKED_ICE, texSide: TEX.PACKED_ICE, texBottom: TEX.PACKED_ICE, roughness: 0.25,
    shortDesc: 'Dense, slippery glacial ice forming Ice Caves.',
  },
  [BlockId.PackedIceBricks]: {
    id: BlockId.PackedIceBricks, name: 'Packed Ice Bricks', solid: true, transparent: false, shape: 'cube',
    hardness: 0.75, sound: 'ice', slippery: true, category: 'deep-freeze', is264: true,
    texTop: TEX.PACKED_ICE_BRICKS, texSide: TEX.PACKED_ICE_BRICKS, texBottom: TEX.PACKED_ICE_BRICKS, roughness: 0.22,
    shortDesc: 'Cut glacial brick block for ice castles.',
  },
  [BlockId.PackedIceStairs]: {
    id: BlockId.PackedIceStairs, name: 'Packed Ice Stairs', solid: true, transparent: true, shape: 'stairs',
    hardness: 0.75, sound: 'ice', slippery: true, category: 'deep-freeze', is264: true,
    texTop: TEX.PACKED_ICE_BRICKS, texSide: TEX.PACKED_ICE_BRICKS, texBottom: TEX.PACKED_ICE_BRICKS, roughness: 0.22,
    shortDesc: 'Carved ice brick stairs.',
  },
  [BlockId.PackedIceSlab]: {
    id: BlockId.PackedIceSlab, name: 'Packed Ice Slab', solid: true, transparent: true, shape: 'slab',
    hardness: 0.75, sound: 'ice', slippery: true, category: 'deep-freeze', is264: true,
    texTop: TEX.PACKED_ICE_BRICKS, texSide: TEX.PACKED_ICE_BRICKS, texBottom: TEX.PACKED_ICE_BRICKS, roughness: 0.22,
    shortDesc: 'Half-height Packed Ice brick slab.',
  },
  [BlockId.PackedIceWall]: {
    id: BlockId.PackedIceWall, name: 'Packed Ice Wall', solid: true, transparent: true, shape: 'wall',
    hardness: 0.75, sound: 'ice', category: 'deep-freeze', is264: true,
    texTop: TEX.PACKED_ICE_WALL, texSide: TEX.PACKED_ICE_WALL, texBottom: TEX.PACKED_ICE_WALL, roughness: 0.24,
    shortDesc: 'Decorative slender ice wall pillar.',
  },
  [BlockId.ChiseledPackedIce]: {
    id: BlockId.ChiseledPackedIce, name: 'Chiseled Packed Ice', solid: true, transparent: false, shape: 'cube',
    hardness: 0.8, sound: 'ice', slippery: true, category: 'deep-freeze', is264: true,
    texTop: TEX.CHISELED_PACKED_ICE, texSide: TEX.CHISELED_PACKED_ICE, texBottom: TEX.CHISELED_PACKED_ICE, roughness: 0.2,
    shortDesc: 'Geometric frost-etched centerpiece block.',
  },
  [BlockId.BrittleIce]: {
    id: BlockId.BrittleIce, name: 'Brittle Ice', solid: true, transparent: true, shape: 'cube',
    hardness: 0.4, sound: 'glass', opacity: 0.78, slippery: true, requiresSilkTouch: true,
    category: 'deep-freeze', is264: true,
    texTop: TEX.BRITTLE_ICE, texSide: TEX.BRITTLE_ICE, texBottom: TEX.BRITTLE_ICE, roughness: 0.16,
    shortDesc: 'Shatters underfoot! Frostbites walk safely. Silk Touch to harvest.',
  },
  [BlockId.Calcite]: {
    id: BlockId.Calcite, name: 'Calcite', solid: true, transparent: false, shape: 'cube',
    hardness: 0.75, sound: 'stone', category: 'deep-freeze',
    texTop: TEX.CALCITE, texSide: TEX.CALCITE, texBottom: TEX.CALCITE, roughness: 0.82,
    shortDesc: 'Pale veined mineral lining Ice Caves.',
  },
  [BlockId.PolishedCalcite]: {
    id: BlockId.PolishedCalcite, name: 'Polished Calcite', solid: true, transparent: false, shape: 'cube',
    hardness: 0.8, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.POLISHED_CALCITE, texSide: TEX.POLISHED_CALCITE, texBottom: TEX.POLISHED_CALCITE, roughness: 0.55,
    shortDesc: 'Smooth pale marble-like Calcite.',
  },
  [BlockId.PolishedCalciteBricks]: {
    id: BlockId.PolishedCalciteBricks, name: 'Polished Calcite Bricks', solid: true, transparent: false, shape: 'cube',
    hardness: 0.85, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.POLISHED_CALCITE_BRICKS, texSide: TEX.POLISHED_CALCITE_BRICKS, texBottom: TEX.POLISHED_CALCITE_BRICKS, roughness: 0.52,
    shortDesc: 'Refined pale stone bricks from 26.4.',
  },
  [BlockId.CalciteStairs]: {
    id: BlockId.CalciteStairs, name: 'Calcite Stairs', solid: true, transparent: true, shape: 'stairs',
    hardness: 0.8, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.POLISHED_CALCITE_BRICKS, texSide: TEX.POLISHED_CALCITE_BRICKS, texBottom: TEX.POLISHED_CALCITE_BRICKS, roughness: 0.55,
    shortDesc: 'Pale Calcite staircase block.',
  },
  [BlockId.CalciteSlab]: {
    id: BlockId.CalciteSlab, name: 'Calcite Slab', solid: true, transparent: true, shape: 'slab',
    hardness: 0.8, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.POLISHED_CALCITE_BRICKS, texSide: TEX.POLISHED_CALCITE_BRICKS, texBottom: TEX.POLISHED_CALCITE_BRICKS, roughness: 0.55,
    shortDesc: 'Half-height Calcite slab.',
  },
  [BlockId.CalciteWall]: {
    id: BlockId.CalciteWall, name: 'Calcite Wall', solid: true, transparent: true, shape: 'wall',
    hardness: 0.8, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.POLISHED_CALCITE, texSide: TEX.POLISHED_CALCITE, texBottom: TEX.POLISHED_CALCITE, roughness: 0.55,
    shortDesc: 'Sleek Calcite barrier wall.',
  },
  [BlockId.ChiseledSoulshale]: {
    id: BlockId.ChiseledSoulshale, name: 'Chiseled Soulshale', solid: true, transparent: false, shape: 'cube',
    hardness: 1.4, sound: 'stone', category: 'deep-freeze', is264: true,
    texTop: TEX.CHISELED_SOULSHALE_TOP, texSide: TEX.CHISELED_SOULSHALE, texBottom: TEX.CHISELED_SOULSHALE_TOP,
    roughness: 0.65, emissive: '#1e6e7a', emissiveIntensity: 0.25,
    shortDesc: 'Rare Ancient City rune block added in 26.4.',
  },
  [BlockId.IcicleDown]: {
    id: BlockId.IcicleDown, name: 'Hanging Icicle', solid: false, transparent: true, shape: 'icicle-down',
    hardness: 0.3, sound: 'crystal', category: 'deep-freeze', is264: true,
    texTop: TEX.ICICLE, texSide: TEX.ICICLE, texBottom: TEX.ICICLE, roughness: 0.14, opacity: 0.88,
    shortDesc: 'Falls when disturbed or warmed by torches!',
  },
  [BlockId.IcicleUp]: {
    id: BlockId.IcicleUp, name: 'Icicle Stalagmite', solid: false, transparent: true, shape: 'icicle-up',
    hardness: 0.3, sound: 'crystal', category: 'deep-freeze', is264: true,
    texTop: TEX.ICICLE, texSide: TEX.ICICLE, texBottom: TEX.ICICLE, roughness: 0.14, opacity: 0.88,
    shortDesc: 'Sharp floor spike inside Ice Caves.',
  },
  [BlockId.IceCrystal]: {
    id: BlockId.IceCrystal, name: 'Ice Crystal', solid: false, transparent: true, shape: 'crystal',
    hardness: 0.35, sound: 'crystal', lightLevel: 12, category: 'deep-freeze', is264: true,
    texTop: TEX.ICE_CRYSTAL, texSide: TEX.ICE_CRYSTAL, texBottom: TEX.ICE_CRYSTAL,
    roughness: 0.12, emissive: '#5ce1ff', emissiveIntensity: 0.95, opacity: 0.92,
    shortDesc: 'Glowing cave crystal. Breaks if support is removed.',
  },
  [BlockId.SpruceLog]: {
    id: BlockId.SpruceLog, name: 'Spruce Log', solid: true, transparent: false, shape: 'cube',
    hardness: 0.85, sound: 'wood', category: 'nature',
    texTop: TEX.SPRUCE_LOG_TOP, texSide: TEX.SPRUCE_LOG_SIDE, texBottom: TEX.SPRUCE_LOG_TOP, roughness: 0.9,
    shortDesc: 'Dark alpine timber.',
  },
  [BlockId.SpruceLeaves]: {
    id: BlockId.SpruceLeaves, name: 'Spruce Leaves', solid: true, transparent: false, shape: 'cube',
    hardness: 0.25, sound: 'grass', category: 'nature',
    texTop: TEX.SPRUCE_LEAVES, texSide: TEX.SPRUCE_LEAVES, texBottom: TEX.SPRUCE_LEAVES, roughness: 0.94,
    shortDesc: 'Frost-dusted conifer needles.',
  },
  [BlockId.SprucePlanks]: {
    id: BlockId.SprucePlanks, name: 'Spruce Planks', solid: true, transparent: false, shape: 'cube',
    hardness: 0.7, sound: 'wood', category: 'building',
    texTop: TEX.SPRUCE_PLANKS, texSide: TEX.SPRUCE_PLANKS, texBottom: TEX.SPRUCE_PLANKS, roughness: 0.85,
    shortDesc: 'Warm cabin timber planks.',
  },
  [BlockId.Cobblestone]: {
    id: BlockId.Cobblestone, name: 'Cobblestone', solid: true, transparent: false, shape: 'cube',
    hardness: 1.0, sound: 'stone', category: 'building',
    texTop: TEX.COBBLESTONE, texSide: TEX.COBBLESTONE, texBottom: TEX.COBBLESTONE, roughness: 0.92,
    shortDesc: 'Rugged building stone.',
  },
  [BlockId.Deepslate]: {
    id: BlockId.Deepslate, name: 'Deepslate', solid: true, transparent: false, shape: 'cube',
    hardness: 1.5, sound: 'stone', category: 'building',
    texTop: TEX.DEEPSLATE, texSide: TEX.DEEPSLATE, texBottom: TEX.DEEPSLATE, roughness: 0.88,
    shortDesc: 'Heavy cavern rock lining the Ancient City.',
  },
  [BlockId.Jukebox]: {
    id: BlockId.Jukebox, name: 'Jukebox', solid: true, transparent: false, shape: 'cube',
    hardness: 0.9, sound: 'wood', category: 'utility', is264: true,
    texTop: TEX.JUKEBOX_TOP, texSide: TEX.JUKEBOX_SIDE, texBottom: TEX.SPRUCE_PLANKS, roughness: 0.7,
    shortDesc: 'Place a Chest on top to chain a playlist! Right-click to play.',
  },
  [BlockId.Chest]: {
    id: BlockId.Chest, name: 'Wooden Chest', solid: true, transparent: true, shape: 'chest',
    hardness: 0.8, sound: 'wood', category: 'utility', is264: true,
    texTop: TEX.CHEST_TOP, texSide: TEX.CHEST_SIDE, texBottom: TEX.CHEST_TOP, roughness: 0.78,
    shortDesc: 'Stack atop a Jukebox to enable sequential playlist playback.',
  },
  [BlockId.CopperChest]: {
    id: BlockId.CopperChest, name: 'Copper Chest', solid: true, transparent: true, shape: 'chest',
    hardness: 0.9, sound: 'stone', category: 'utility', is264: true,
    texTop: TEX.COPPER_CHEST_SIDE, texSide: TEX.COPPER_CHEST_SIDE, texBottom: TEX.COPPER_CHEST_SIDE,
    roughness: 0.32, metalness: 0.75,
    shortDesc: 'Oxidized metal chest that also drives Jukebox playlists.',
  },
  [BlockId.Torch]: {
    id: BlockId.Torch, name: 'Torch', solid: false, transparent: true, shape: 'torch',
    hardness: 0.1, sound: 'wood', lightLevel: 14, isHeatSource: true, category: 'utility',
    texTop: TEX.TORCH, texSide: TEX.TORCH, texBottom: TEX.TORCH,
    roughness: 0.7, emissive: '#ff9d3b', emissiveIntensity: 1.1,
    shortDesc: 'Warms frostbite and melts nearby hanging Icicles.',
  },
  [BlockId.Glass]: {
    id: BlockId.Glass, name: 'Glass', solid: true, transparent: true, shape: 'cube',
    hardness: 0.25, sound: 'glass', opacity: 0.35, category: 'building',
    texTop: TEX.GLASS, texSide: TEX.GLASS, texBottom: TEX.GLASS, roughness: 0.08,
    shortDesc: 'Clear framed building glass.',
  },
  [BlockId.FrozenWater]: {
    id: BlockId.FrozenWater, name: 'River Ice', solid: true, transparent: true, shape: 'cube',
    hardness: 0.4, sound: 'ice', opacity: 0.72, slippery: true, category: 'nature',
    texTop: TEX.FROZEN_WATER, texSide: TEX.FROZEN_WATER, texBottom: TEX.FROZEN_WATER, roughness: 0.18,
    shortDesc: 'Translucent frozen river surface.',
  },
  [BlockId.Bedrock]: {
    id: BlockId.Bedrock, name: 'Bedrock', solid: true, transparent: false, shape: 'cube',
    hardness: 9999, sound: 'stone', category: 'nature',
    texTop: TEX.BEDROCK, texSide: TEX.BEDROCK, texBottom: TEX.BEDROCK, roughness: 0.98,
    shortDesc: 'Unbreakable world foundation.',
  },
  [BlockId.SoulLantern]: {
    id: BlockId.SoulLantern, name: 'Soul Lantern', solid: false, transparent: true, shape: 'lantern',
    hardness: 0.4, sound: 'glass', lightLevel: 11, category: 'utility',
    texTop: TEX.SOUL_LANTERN, texSide: TEX.SOUL_LANTERN, texBottom: TEX.SOUL_LANTERN,
    roughness: 0.35, emissive: '#38e8ff', emissiveIntensity: 1.0,
    shortDesc: 'Eerie teal lantern lighting Ancient City ruins.',
  },
  [BlockId.BlueIce]: {
    id: BlockId.BlueIce, name: 'Blue Ice', solid: true, transparent: false, shape: 'cube',
    hardness: 0.9, sound: 'ice', slippery: true, category: 'deep-freeze', is264: true,
    texTop: TEX.BLUE_ICE, texSide: TEX.BLUE_ICE, texBottom: TEX.BLUE_ICE, roughness: 0.14,
    shortDesc: 'Ultra-slick sapphire ice for high-speed Ice Boat tracks!',
  },
  [BlockId.Lava]: {
    id: BlockId.Lava, name: 'Lava', solid: false, transparent: false, shape: 'cube',
    hardness: 99, sound: 'stone', lightLevel: 15, isHeatSource: true, category: 'nature',
    texTop: TEX.LAVA, texSide: TEX.LAVA, texBottom: TEX.LAVA,
    roughness: 0.25, emissive: '#ff6a00', emissiveIntensity: 1.35,
    shortDesc: 'Glowing molten cascade melting nearby frost & lighting Ice Caves.',
  },
  [BlockId.Lantern]: {
    id: BlockId.Lantern, name: 'Lantern', solid: false, transparent: true, shape: 'lantern',
    hardness: 0.4, sound: 'stone', lightLevel: 15, isHeatSource: true, category: 'utility', is264: true,
    texTop: TEX.LANTERN, texSide: TEX.LANTERN, texBottom: TEX.LANTERN,
    roughness: 0.3, metalness: 0.75, emissive: '#ffaa38', emissiveIntensity: 1.15,
    shortDesc: 'Warm iron-framed lantern casting golden light over ice ledges.',
  },
  [BlockId.PathBlock]: {
    id: BlockId.PathBlock, name: 'Dirt Path', solid: true, transparent: false, shape: 'cube',
    hardness: 0.65, sound: 'grass', category: 'nature',
    texTop: TEX.PATH_TOP, texSide: TEX.DIRT, texBottom: TEX.DIRT, roughness: 0.92,
    shortDesc: 'Packed village pathway linking houses, well, and farms.',
  },
  [BlockId.OakPlanks]: {
    id: BlockId.OakPlanks, name: 'Oak Planks', solid: true, transparent: false, shape: 'cube',
    hardness: 0.85, sound: 'wood', category: 'building',
    texTop: TEX.OAK_PLANKS, texSide: TEX.OAK_PLANKS, texBottom: TEX.OAK_PLANKS, roughness: 0.84,
    shortDesc: 'Classic warm oak timber planks used in Minecraft villages.',
  },
  [BlockId.OakLog]: {
    id: BlockId.OakLog, name: 'Oak Log', solid: true, transparent: false, shape: 'cube',
    hardness: 1.0, sound: 'wood', category: 'nature',
    texTop: TEX.OAK_LOG_TOP, texSide: TEX.OAK_LOG_SIDE, texBottom: TEX.OAK_LOG_TOP, roughness: 0.9,
    shortDesc: 'Sturdy timber frame pillar for cottages and farms.',
  },
  [BlockId.Farmland]: {
    id: BlockId.Farmland, name: 'Farmland', solid: true, transparent: false, shape: 'cube',
    hardness: 0.6, sound: 'grass', category: 'nature',
    texTop: TEX.FARMLAND, texSide: TEX.DIRT, texBottom: TEX.DIRT, roughness: 0.95,
    shortDesc: 'Moist tilled soil irrigated by village water channels.',
  },
  [BlockId.Wheat]: {
    id: BlockId.Wheat, name: 'Wheat Crops', solid: false, transparent: true, shape: 'wheat',
    hardness: 0.1, sound: 'grass', category: 'nature',
    texTop: TEX.WHEAT, texSide: TEX.WHEAT, texBottom: TEX.WHEAT, roughness: 0.9,
    shortDesc: 'Golden ripe wheat! Harvest to bake Bread.',
  },
  [BlockId.Water]: {
    id: BlockId.Water, name: 'Water', solid: false, transparent: true, shape: 'cube',
    hardness: 99, sound: 'ice', category: 'nature',
    texTop: TEX.WATER, texSide: TEX.WATER, texBottom: TEX.WATER, roughness: 0.08, opacity: 0.68,
    shortDesc: 'Clear village well & farm irrigation water.',
  },
  [BlockId.HayBale]: {
    id: BlockId.HayBale, name: 'Hay Bale', solid: true, transparent: false, shape: 'cube',
    hardness: 0.5, sound: 'grass', category: 'building',
    texTop: TEX.HAY_TOP, texSide: TEX.HAY_SIDE, texBottom: TEX.HAY_TOP, roughness: 0.92,
    shortDesc: 'Stacked golden wheat bales beside village farms.',
  },
  [BlockId.CraftingTable]: {
    id: BlockId.CraftingTable, name: 'Crafting Table', solid: true, transparent: false, shape: 'cube',
    hardness: 0.9, sound: 'wood', category: 'utility',
    texTop: TEX.CRAFTING_TOP, texSide: TEX.CRAFTING_SIDE, texBottom: TEX.OAK_PLANKS, roughness: 0.85,
    shortDesc: 'Right-click to open the Crafting Grid.',
  },
  [BlockId.Furnace]: {
    id: BlockId.Furnace, name: 'Furnace', solid: true, transparent: false, shape: 'cube',
    hardness: 1.3, sound: 'stone', isHeatSource: true, category: 'utility',
    texTop: TEX.COBBLESTONE, texSide: TEX.FURNACE_FRONT, texBottom: TEX.COBBLESTONE, roughness: 0.88,
    shortDesc: 'Blacksmith stone furnace radiating gentle warmth.',
  },
  [BlockId.Bed]: {
    id: BlockId.Bed, name: 'Red Bed', solid: true, transparent: true, shape: 'bed',
    hardness: 0.4, sound: 'wood', category: 'utility',
    texTop: TEX.BED_TOP, texSide: TEX.OAK_PLANKS, texBottom: TEX.OAK_PLANKS, roughness: 0.88,
    shortDesc: 'Right-click to sleep until bright morning!',
  },
  [BlockId.Door]: {
    id: BlockId.Door, name: 'Oak Door', solid: false, transparent: true, shape: 'door',
    hardness: 0.8, sound: 'wood', category: 'building',
    texTop: TEX.DOOR, texSide: TEX.DOOR, texBottom: TEX.DOOR, roughness: 0.85,
    shortDesc: 'Classic Minecraft wooden village cottage door.',
  },
  [BlockId.Bell]: {
    id: BlockId.Bell, name: 'Village Bell', solid: false, transparent: true, shape: 'bell',
    hardness: 1.5, sound: 'stone', category: 'utility',
    texTop: TEX.BELL, texSide: TEX.BELL, texBottom: TEX.BELL, roughness: 0.25, metalness: 0.85,
    shortDesc: 'Right-click or hit to ring the Village meeting bell!',
  },
  [BlockId.Bookshelf]: {
    id: BlockId.Bookshelf, name: 'Bookshelf', solid: true, transparent: false, shape: 'cube',
    hardness: 0.9, sound: 'wood', category: 'building',
    texTop: TEX.OAK_PLANKS, texSide: TEX.BOOKSHELF, texBottom: TEX.OAK_PLANKS, roughness: 0.86,
    shortDesc: 'Oak library shelves inside the Village Librarian house.',
  },
  [BlockId.Fence]: {
    id: BlockId.Fence, name: 'Oak Fence', solid: true, transparent: true, shape: 'fence',
    hardness: 0.85, sound: 'wood', category: 'building',
    texTop: TEX.OAK_PLANKS, texSide: TEX.OAK_PLANKS, texBottom: TEX.OAK_PLANKS, roughness: 0.85,
    shortDesc: 'Wooden village fence & lamp post pillar.',
  },
  [BlockId.MossyCobblestone]: {
    id: BlockId.MossyCobblestone, name: 'Mossy Cobblestone', solid: true, transparent: false, shape: 'cube',
    hardness: 1.4, sound: 'stone', category: 'building',
    texTop: TEX.MOSSY_COBBLE, texSide: TEX.MOSSY_COBBLE, texBottom: TEX.MOSSY_COBBLE, roughness: 0.92,
    shortDesc: 'Aged stone masonry for Village churches and wells.',
  },
  [BlockId.WoolWhite]: {
    id: BlockId.WoolWhite, name: 'White Wool', solid: true, transparent: false, shape: 'cube',
    hardness: 0.4, sound: 'snow', category: 'building',
    texTop: TEX.WOOL_WHITE, texSide: TEX.WOOL_WHITE, texBottom: TEX.WOOL_WHITE, roughness: 0.96,
    shortDesc: 'Soft woven cloth for Village market canopies.',
  },
  [BlockId.WoolRed]: {
    id: BlockId.WoolRed, name: 'Red Wool', solid: true, transparent: false, shape: 'cube',
    hardness: 0.4, sound: 'snow', category: 'building',
    texTop: TEX.WOOL_RED, texSide: TEX.WOOL_RED, texBottom: TEX.WOOL_RED, roughness: 0.96,
    shortDesc: 'Bright red striped cloth for Village market stalls.',
  },
};

export const MUSIC_TRACKS: MusicTrack[] = [
  { id: 'flurry', title: 'Flurry', artist: 'Deep Freeze OST', discId: SpecialItemId.MusicDiscFlurry, bpm: 118, durationSec: 48 },
  { id: 'glacier', title: 'Glacier', artist: 'Subzero Drift', discId: SpecialItemId.MusicDiscGlacier, bpm: 92, durationSec: 42 },
  { id: 'aurora', title: 'Aurora', artist: 'Polar Echoes', discId: SpecialItemId.MusicDiscAurora, bpm: 104, durationSec: 44 },
];

export const SPECIAL_ITEMS: Record<SpecialItemId, ItemDef> = {
  [SpecialItemId.SilkTouchPickaxe]: {
    id: SpecialItemId.SilkTouchPickaxe,
    name: 'Silk Touch Pickaxe',
    kind: ItemKind.Tool,
    category: 'combat',
    is264: true,
    shortDesc: 'Harvests Brittle Ice, Ice Crystals & Glass intact.',
    stackable: false, maxStack: 1, accentColor: '#7dd3fc',
  },
  [SpecialItemId.DiamondSword]: {
    id: SpecialItemId.DiamondSword,
    name: 'Frostblade Sword',
    kind: ItemKind.Tool,
    category: 'combat',
    shortDesc: 'Fast melee weapon for clearing Frostbites.',
    stackable: false, maxStack: 1, accentColor: '#38bdf8',
  },
  [SpecialItemId.IceBall]: {
    id: SpecialItemId.IceBall,
    name: 'Ice Ball',
    kind: ItemKind.Projectile,
    category: 'combat',
    is264: true,
    shortDesc: 'Right-click to throw. Inflicts Freezing (5x vs vulnerable).',
    stackable: true, maxStack: 64, accentColor: '#bae6fd',
  },
  [SpecialItemId.PotionOfFreezing]: {
    id: SpecialItemId.PotionOfFreezing,
    name: 'Potion of Freezing',
    kind: ItemKind.Potion,
    category: 'combat',
    is264: true,
    shortDesc: 'Splash brew! Heavy AoE freezing burst on impact.',
    stackable: true, maxStack: 16, accentColor: '#22d3ee',
  },
  [SpecialItemId.ArrowOfFreezing]: {
    id: SpecialItemId.ArrowOfFreezing,
    name: 'Arrow of Freezing',
    kind: ItemKind.Projectile,
    category: 'combat',
    is264: true,
    shortDesc: 'High-speed frost bolt dealing high freezing damage.',
    stackable: true, maxStack: 64, accentColor: '#06b6d4',
  },
  [SpecialItemId.WarmElixir]: {
    id: SpecialItemId.WarmElixir,
    name: 'Hearth Elixir',
    kind: ItemKind.Potion,
    category: 'utility',
    shortDesc: 'Right-click to drink. Clears Frost & restores 4 hearts.',
    stackable: true, maxStack: 16, accentColor: '#fb923c',
  },
  [SpecialItemId.MusicDiscFlurry]: {
    id: SpecialItemId.MusicDiscFlurry,
    name: 'Disc: Flurry',
    kind: ItemKind.Disc,
    category: 'deep-freeze',
    is264: true,
    discTrackId: 'flurry',
    shortDesc: 'New 26.4 music disc. Use on Jukebox or queue in Chest.',
    stackable: false, maxStack: 1, accentColor: '#38bdf8',
  },
  [SpecialItemId.MusicDiscGlacier]: {
    id: SpecialItemId.MusicDiscGlacier,
    name: 'Disc: Glacier',
    kind: ItemKind.Disc,
    category: 'utility',
    discTrackId: 'glacier',
    shortDesc: 'Calm crystalline track for Jukebox playlists.',
    stackable: false, maxStack: 1, accentColor: '#818cf8',
  },
  [SpecialItemId.MusicDiscAurora]: {
    id: SpecialItemId.MusicDiscAurora,
    name: 'Disc: Aurora',
    kind: ItemKind.Disc,
    category: 'utility',
    discTrackId: 'aurora',
    shortDesc: 'Shimmering night sky track for Jukebox playlists.',
    stackable: false, maxStack: 1, accentColor: '#34d399',
  },
  [SpecialItemId.Snowball]: {
    id: SpecialItemId.Snowball,
    name: 'Snowball',
    kind: ItemKind.Projectile,
    category: 'nature',
    shortDesc: 'Light knockback snowball.',
    stackable: true, maxStack: 64, accentColor: '#e2e8f0',
  },
  [SpecialItemId.AcaciaBoat]: {
    id: SpecialItemId.AcaciaBoat,
    name: 'Acacia Ice Boat',
    kind: ItemKind.Boat,
    category: 'deep-freeze',
    is264: true,
    shortDesc: 'Right-click on ice to place & ride! Blazing speed on Blue/Packed Ice.',
    stackable: true, maxStack: 8, accentColor: '#ea7034',
  },
  [SpecialItemId.CherryBoat]: {
    id: SpecialItemId.CherryBoat,
    name: 'Cherry Ice Boat',
    kind: ItemKind.Boat,
    category: 'deep-freeze',
    is264: true,
    shortDesc: 'Right-click on ice to place & race in style!',
    stackable: true, maxStack: 8, accentColor: '#f2a6bc',
  },
  [SpecialItemId.Bread]: {
    id: SpecialItemId.Bread,
    name: 'Bread',
    kind: ItemKind.Food,
    category: 'nature',
    shortDesc: 'Restores 3 Hunger drumsticks & warms you up.',
    stackable: true, maxStack: 64, accentColor: '#d99641',
  },
  [SpecialItemId.Emerald]: {
    id: SpecialItemId.Emerald,
    name: 'Emerald',
    kind: ItemKind.Currency,
    category: 'utility',
    shortDesc: 'Right-click any Villager to trade Emeralds for supplies!',
    stackable: true, maxStack: 64, accentColor: '#10b981',
  },
  [SpecialItemId.GoldenApple]: {
    id: SpecialItemId.GoldenApple,
    name: 'Golden Apple',
    kind: ItemKind.Food,
    category: 'combat',
    shortDesc: 'Restores full Hearts, Hunger & clears Freezing!',
    stackable: true, maxStack: 16, accentColor: '#facc15',
  },
  [SpecialItemId.DiamondPickaxe]: {
    id: SpecialItemId.DiamondPickaxe,
    name: 'Diamond Pickaxe',
    kind: ItemKind.Tool,
    category: 'combat',
    shortDesc: 'Fast mining pickaxe for stone, calcite & deepslate.',
    stackable: false, maxStack: 1, accentColor: '#38bdf8',
  },
  [SpecialItemId.DiamondAxe]: {
    id: SpecialItemId.DiamondAxe,
    name: 'Diamond Axe',
    kind: ItemKind.Tool,
    category: 'combat',
    shortDesc: 'Chops logs & deals heavy sweeping combat damage.',
    stackable: false, maxStack: 1, accentColor: '#38bdf8',
  },
  [SpecialItemId.Bow]: {
    id: SpecialItemId.Bow,
    name: 'Bow',
    kind: ItemKind.Tool,
    category: 'combat',
    shortDesc: 'Right-click to shoot high-velocity Freezing Arrows!',
    stackable: false, maxStack: 1, accentColor: '#a16207',
  },
  [SpecialItemId.EnderPearl]: {
    id: SpecialItemId.EnderPearl,
    name: 'Ender Pearl',
    kind: ItemKind.Projectile,
    category: 'utility',
    shortDesc: 'Right-click to throw & teleport instantly where it lands!',
    stackable: true, maxStack: 16, accentColor: '#14b8a6',
  },
  [SpecialItemId.FlintAndSteel]: {
    id: SpecialItemId.FlintAndSteel,
    name: 'Flint and Steel',
    kind: ItemKind.Tool,
    category: 'utility',
    shortDesc: 'Right-click any block to ignite a warm glowing Torch!',
    stackable: false, maxStack: 1, accentColor: '#f97316',
  },
  [SpecialItemId.WaterBucket]: {
    id: SpecialItemId.WaterBucket,
    name: 'Water Bucket',
    kind: ItemKind.Tool,
    category: 'utility',
    shortDesc: 'Right-click to place shimmering Water anywhere.',
    stackable: false, maxStack: 1, accentColor: '#3b82f6',
  },
  [SpecialItemId.LavaBucket]: {
    id: SpecialItemId.LavaBucket,
    name: 'Lava Bucket',
    kind: ItemKind.Tool,
    category: 'utility',
    shortDesc: 'Right-click to pour glowing animated molten Lava!',
    stackable: false, maxStack: 1, accentColor: '#ff6a00',
  },
  [SpecialItemId.Elytra]: {
    id: SpecialItemId.Elytra,
    name: 'Elytra Wings',
    kind: ItemKind.Tool,
    category: 'utility',
    shortDesc: 'Right-click or hold Space mid-air to glide across peaks!',
    stackable: false, maxStack: 1, accentColor: '#94a3b8',
  },
  [SpecialItemId.Diamond]: {
    id: SpecialItemId.Diamond,
    name: 'Diamond',
    kind: ItemKind.Currency,
    category: 'utility',
    shortDesc: 'Precious gem used to craft Diamond tools & blades.',
    stackable: true, maxStack: 64, accentColor: '#38e8ff',
  },
  [SpecialItemId.IronIngot]: {
    id: SpecialItemId.IronIngot,
    name: 'Iron Ingot',
    kind: ItemKind.Currency,
    category: 'utility',
    shortDesc: 'Classic smelted metal for buckets, lanterns & flint.',
    stackable: true, maxStack: 64, accentColor: '#e2e8f0',
  },
  [SpecialItemId.GoldIngot]: {
    id: SpecialItemId.GoldIngot,
    name: 'Gold Ingot',
    kind: ItemKind.Currency,
    category: 'utility',
    shortDesc: 'Gleaming ingot for Golden Apples & village bells.',
    stackable: true, maxStack: 64, accentColor: '#facc15',
  },
  [SpecialItemId.CookedSteak]: {
    id: SpecialItemId.CookedSteak,
    name: 'Cooked Steak',
    kind: ItemKind.Food,
    category: 'nature',
    shortDesc: 'Restores 4 Hunger drumsticks & 2 Hearts.',
    stackable: true, maxStack: 64, accentColor: '#92400e',
  },
  [SpecialItemId.Cake]: {
    id: SpecialItemId.Cake,
    name: 'Cake',
    kind: ItemKind.Food,
    category: 'nature',
    shortDesc: 'Sweet celebration cake restoring full Hunger!',
    stackable: true, maxStack: 16, accentColor: '#f472b6',
  },
};

export function isBlockId(id: AnyItemId): id is BlockId {
  return id > 0 && id < 100;
}

export function getItemName(id: AnyItemId): string {
  if (isBlockId(id)) return BLOCK_DEFS[id]?.name ?? 'Block';
  return SPECIAL_ITEMS[id as SpecialItemId]?.name ?? 'Item';
}

export function getItemShortDesc(id: AnyItemId): string {
  if (isBlockId(id)) return BLOCK_DEFS[id]?.shortDesc ?? '';
  return SPECIAL_ITEMS[id as SpecialItemId]?.shortDesc ?? '';
}

export function isItem264(id: AnyItemId): boolean {
  if (isBlockId(id)) return !!BLOCK_DEFS[id]?.is264;
  return !!SPECIAL_ITEMS[id as SpecialItemId]?.is264;
}

export const ALL_PLACEABLE_BLOCKS: BlockId[] = Object.values(BLOCK_DEFS)
  .filter((b) => b.id !== BlockId.Air && b.id !== BlockId.Bedrock)
  .map((b) => b.id);

export const ALL_SPECIAL_ITEMS: SpecialItemId[] = [
  SpecialItemId.SilkTouchPickaxe,
  SpecialItemId.DiamondSword,
  SpecialItemId.DiamondPickaxe,
  SpecialItemId.DiamondAxe,
  SpecialItemId.Bow,
  SpecialItemId.EnderPearl,
  SpecialItemId.Elytra,
  SpecialItemId.FlintAndSteel,
  SpecialItemId.WaterBucket,
  SpecialItemId.LavaBucket,
  SpecialItemId.IceBall,
  SpecialItemId.PotionOfFreezing,
  SpecialItemId.ArrowOfFreezing,
  SpecialItemId.WarmElixir,
  SpecialItemId.MusicDiscFlurry,
  SpecialItemId.MusicDiscGlacier,
  SpecialItemId.MusicDiscAurora,
  SpecialItemId.AcaciaBoat,
  SpecialItemId.CherryBoat,
  SpecialItemId.Bread,
  SpecialItemId.CookedSteak,
  SpecialItemId.Cake,
  SpecialItemId.GoldenApple,
  SpecialItemId.Emerald,
  SpecialItemId.Diamond,
  SpecialItemId.IronIngot,
  SpecialItemId.GoldIngot,
];

export const RECIPES: Recipe[] = [
  {
    id: 'snow-bricks',
    name: 'Snow Bricks',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.SnowBlock, count: 4 }],
    output: { id: BlockId.SnowBricks, count: 4 },
  },
  {
    id: 'snow-brick-stairs',
    name: 'Snow Brick Stairs',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.SnowBricks, count: 3 }],
    output: { id: BlockId.SnowBrickStairs, count: 4 },
  },
  {
    id: 'snow-brick-slab',
    name: 'Snow Brick Slab',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.SnowBricks, count: 3 }],
    output: { id: BlockId.SnowBrickSlab, count: 6 },
  },
  {
    id: 'packed-ice-bricks',
    name: 'Packed Ice Bricks',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIce, count: 4 }],
    output: { id: BlockId.PackedIceBricks, count: 4 },
  },
  {
    id: 'chiseled-packed-ice',
    name: 'Chiseled Packed Ice',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIceSlab, count: 2 }],
    output: { id: BlockId.ChiseledPackedIce, count: 1 },
  },
  {
    id: 'packed-ice-stairs',
    name: 'Packed Ice Stairs',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIceBricks, count: 3 }],
    output: { id: BlockId.PackedIceStairs, count: 4 },
  },
  {
    id: 'packed-ice-slab',
    name: 'Packed Ice Slab',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIceBricks, count: 3 }],
    output: { id: BlockId.PackedIceSlab, count: 6 },
  },
  {
    id: 'packed-ice-wall',
    name: 'Packed Ice Wall',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIceBricks, count: 3 }],
    output: { id: BlockId.PackedIceWall, count: 6 },
  },
  {
    id: 'polished-calcite',
    name: 'Polished Calcite',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.Calcite, count: 4 }],
    output: { id: BlockId.PolishedCalcite, count: 4 },
  },
  {
    id: 'polished-calcite-bricks',
    name: 'Polished Calcite Bricks',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PolishedCalcite, count: 4 }],
    output: { id: BlockId.PolishedCalciteBricks, count: 4 },
  },
  {
    id: 'calcite-stairs',
    name: 'Calcite Stairs',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PolishedCalciteBricks, count: 3 }],
    output: { id: BlockId.CalciteStairs, count: 4 },
  },
  {
    id: 'calcite-slab',
    name: 'Calcite Slab',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PolishedCalciteBricks, count: 3 }],
    output: { id: BlockId.CalciteSlab, count: 6 },
  },
  {
    id: 'calcite-wall',
    name: 'Calcite Wall',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PolishedCalcite, count: 3 }],
    output: { id: BlockId.CalciteWall, count: 6 },
  },
  {
    id: 'chiseled-soulshale',
    name: 'Chiseled Soulshale',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.Deepslate, count: 2 }, { id: BlockId.IceCrystal, count: 1 }],
    output: { id: BlockId.ChiseledSoulshale, count: 2 },
  },
  {
    id: 'brew-freezing',
    name: 'Potion of Freezing',
    category: 'brewing',
    is264: true,
    ingredients: [{ id: SpecialItemId.IceBall, count: 2 }, { id: BlockId.Glass, count: 1 }],
    output: { id: SpecialItemId.PotionOfFreezing, count: 2 },
    note: 'Splash AoE freezing brew.',
  },
  {
    id: 'arrow-freezing',
    name: 'Arrow of Freezing',
    category: 'brewing',
    is264: true,
    ingredients: [{ id: SpecialItemId.IceBall, count: 1 }, { id: BlockId.SprucePlanks, count: 1 }],
    output: { id: SpecialItemId.ArrowOfFreezing, count: 6 },
    note: 'High-speed frost bolt.',
  },
  {
    id: 'warm-elixir',
    name: 'Hearth Elixir',
    category: 'brewing',
    ingredients: [{ id: BlockId.Torch, count: 1 }, { id: BlockId.Glass, count: 1 }],
    output: { id: SpecialItemId.WarmElixir, count: 2 },
    note: 'Clears Freezing & heals 4 hearts.',
  },
  {
    id: 'jukebox-craft',
    name: 'Jukebox',
    category: 'utility',
    is264: true,
    ingredients: [{ id: BlockId.SprucePlanks, count: 4 }, { id: BlockId.IceCrystal, count: 1 }],
    output: { id: BlockId.Jukebox, count: 1 },
  },
  {
    id: 'chest-craft',
    name: 'Wooden Chest',
    category: 'utility',
    is264: true,
    ingredients: [{ id: BlockId.SprucePlanks, count: 4 }],
    output: { id: BlockId.Chest, count: 1 },
  },
  {
    id: 'torch-craft',
    name: 'Torches',
    category: 'utility',
    ingredients: [{ id: BlockId.SpruceLog, count: 1 }],
    output: { id: BlockId.Torch, count: 6 },
    note: 'Melts hanging icicles nearby!',
  },
  {
    id: 'lantern-craft',
    name: 'Lantern',
    category: 'utility',
    is264: true,
    ingredients: [{ id: BlockId.Torch, count: 1 }, { id: BlockId.Cobblestone, count: 1 }],
    output: { id: BlockId.Lantern, count: 2 },
    note: 'Warm iron lantern for Ice Cave ledges.',
  },
  {
    id: 'blue-ice-craft',
    name: 'Blue Ice',
    category: 'building',
    is264: true,
    ingredients: [{ id: BlockId.PackedIce, count: 3 }],
    output: { id: BlockId.BlueIce, count: 3 },
    note: 'Ultra-slick surface for Ice Boat tracks.',
  },
  {
    id: 'acacia-boat-craft',
    name: 'Acacia Ice Boat',
    category: 'utility',
    is264: true,
    ingredients: [{ id: BlockId.SprucePlanks, count: 5 }],
    output: { id: SpecialItemId.AcaciaBoat, count: 1 },
  },
  {
    id: 'cherry-boat-craft',
    name: 'Cherry Ice Boat',
    category: 'utility',
    is264: true,
    ingredients: [{ id: BlockId.SprucePlanks, count: 5 }, { id: BlockId.IceCrystal, count: 1 }],
    output: { id: SpecialItemId.CherryBoat, count: 1 },
  },
  {
    id: 'oak-planks-craft',
    name: 'Oak Planks',
    category: 'building',
    ingredients: [{ id: BlockId.OakLog, count: 1 }],
    output: { id: BlockId.OakPlanks, count: 4 },
  },
  {
    id: 'crafting-table-craft',
    name: 'Crafting Table',
    category: 'utility',
    ingredients: [{ id: BlockId.OakPlanks, count: 4 }],
    output: { id: BlockId.CraftingTable, count: 1 },
  },
  {
    id: 'furnace-craft',
    name: 'Furnace',
    category: 'utility',
    ingredients: [{ id: BlockId.Cobblestone, count: 6 }],
    output: { id: BlockId.Furnace, count: 1 },
  },
  {
    id: 'bed-craft',
    name: 'Red Bed',
    category: 'utility',
    ingredients: [{ id: BlockId.WoolRed, count: 3 }, { id: BlockId.OakPlanks, count: 3 }],
    output: { id: BlockId.Bed, count: 1 },
    note: 'Right-click to sleep until morning!',
  },
  {
    id: 'bread-craft',
    name: 'Bread',
    category: 'utility',
    ingredients: [{ id: BlockId.HayBale, count: 1 }],
    output: { id: SpecialItemId.Bread, count: 3 },
    note: 'Restores hunger in Survival mode.',
  },
  {
    id: 'bookshelf-craft',
    name: 'Bookshelf',
    category: 'building',
    ingredients: [{ id: BlockId.OakPlanks, count: 6 }],
    output: { id: BlockId.Bookshelf, count: 2 },
  },
  {
    id: 'diamond-sword-craft',
    name: 'Diamond Sword',
    category: 'utility',
    ingredients: [{ id: SpecialItemId.Diamond, count: 2 }, { id: BlockId.OakPlanks, count: 1 }],
    output: { id: SpecialItemId.DiamondSword, count: 1 },
  },
  {
    id: 'diamond-pickaxe-craft',
    name: 'Diamond Pickaxe',
    category: 'utility',
    ingredients: [{ id: SpecialItemId.Diamond, count: 3 }, { id: BlockId.OakPlanks, count: 2 }],
    output: { id: SpecialItemId.DiamondPickaxe, count: 1 },
  },
  {
    id: 'diamond-axe-craft',
    name: 'Diamond Axe',
    category: 'utility',
    ingredients: [{ id: SpecialItemId.Diamond, count: 3 }, { id: BlockId.OakPlanks, count: 2 }],
    output: { id: SpecialItemId.DiamondAxe, count: 1 },
  },
  {
    id: 'bow-craft',
    name: 'Bow',
    category: 'utility',
    ingredients: [{ id: BlockId.OakPlanks, count: 3 }, { id: BlockId.WoolWhite, count: 2 }],
    output: { id: SpecialItemId.Bow, count: 1 },
  },
  {
    id: 'ender-pearl-craft',
    name: 'Ender Pearl',
    category: 'utility',
    ingredients: [{ id: BlockId.ChiseledSoulshale, count: 1 }, { id: SpecialItemId.Emerald, count: 1 }],
    output: { id: SpecialItemId.EnderPearl, count: 2 },
    note: 'Throw to teleport across the map!',
  },
  {
    id: 'water-bucket-craft',
    name: 'Water Bucket',
    category: 'utility',
    ingredients: [{ id: SpecialItemId.IronIngot, count: 3 }],
    output: { id: SpecialItemId.WaterBucket, count: 1 },
  },
  {
    id: 'golden-apple-craft',
    name: 'Golden Apple',
    category: 'brewing',
    ingredients: [{ id: SpecialItemId.GoldIngot, count: 4 }, { id: SpecialItemId.Bread, count: 1 }],
    output: { id: SpecialItemId.GoldenApple, count: 1 },
  },
  {
    id: 'cake-craft',
    name: 'Cake',
    category: 'utility',
    ingredients: [{ id: BlockId.HayBale, count: 1 }, { id: SpecialItemId.Bread, count: 2 }],
    output: { id: SpecialItemId.Cake, count: 1 },
  },
];

export const TELEPORT_SPOTS: TeleportSpot[] = [
  { id: 'spawn', name: 'Snowy Outlook', subtitle: 'Jukebox Shrine & Cave Arch', x: 40.5, y: 26.2, z: 45.5, yaw: 0, pitch: -0.14 },
  { id: 'village', name: 'Snowy Village', subtitle: 'Blacksmith, Church, Farms & Villagers', x: 22.5, y: 26.2, z: 54.5, yaw: 0.4, pitch: -0.08 },
  { id: 'ice-track', name: 'Ice Boat Track', subtitle: 'Lavafalls & Elevated Blue Ice Race', x: 40.5, y: 15.2, z: 27.5, yaw: 0.1, pitch: -0.06 },
  { id: 'ice-cave', name: 'Jukebox Cave Ledge', subtitle: 'Chest Playlist, Lantern & Icicles', x: 35.5, y: 14.2, z: 31.5, yaw: -0.78, pitch: -0.1 },
  { id: 'ancient-city', name: 'Ancient City Ruin', subtitle: 'Chiseled Soulshale & Loot', x: 23.5, y: 7.2, z: 24.5, yaw: -0.6, pitch: -0.05 },
  { id: 'frozen-river', name: 'Frozen River', subtitle: 'Glacial Channel & Spruce Ridge', x: 58.5, y: 24.2, z: 50.5, yaw: 2.2, pitch: -0.12 },
];
