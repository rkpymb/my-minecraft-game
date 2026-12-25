import * as THREE from 'three';
import {
  BLOCK_DEFS,
  BlockId,
  CHUNK_SIZE,
  TEX,
  WORLD_Y,
} from './types';
import { getTileUV } from './textures';
import { VoxelWorld } from './worldGen';

interface GeoBuf {
  pos: number[];
  norm: number[];
  uv: number[];
  col: number[];
  idx: number[];
  vertCount: number;
}

function makeBuf(): GeoBuf {
  return { pos: [], norm: [], uv: [], col: [], idx: [], vertCount: 0 };
}

function isOpaque(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const id = world.get(x, y, z);
  if (id === BlockId.Air) return false;
  return !BLOCK_DEFS[id].transparent;
}

function isAoOccluder(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const id = world.get(x, y, z);
  if (id === BlockId.Air) return false;
  return !BLOCK_DEFS[id].transparent;
}

// Compute Minecraft-style 4-level ambient occlusion at a vertex
function vertexAO(side1: boolean, side2: boolean, corner: boolean): number {
  if (side1 && side2) return 0.56;
  const occ = (side1 ? 1 : 0) + (side2 ? 1 : 0) + (corner ? 1 : 0);
  if (occ === 2) return 0.72;
  if (occ === 1) return 0.86;
  return 1.0;
}

function pushQuad(
  buf: GeoBuf,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  nx: number,
  ny: number,
  nz: number,
  tileIndex: number,
  shades: [number, number, number, number],
  uvScale?: [number, number, number, number],
) {
  const [u0, v0, u1, v1] = getTileUV(tileIndex);
  const su0 = uvScale ? u0 + (u1 - u0) * uvScale[0] : u0;
  const sv0 = uvScale ? v0 + (v1 - v0) * uvScale[1] : v0;
  const su1 = uvScale ? u0 + (u1 - u0) * uvScale[2] : u1;
  const sv1 = uvScale ? v0 + (v1 - v0) * uvScale[3] : v1;

  const base = buf.vertCount;
  buf.pos.push(...p0, ...p1, ...p2, ...p3);
  buf.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
  buf.uv.push(su0, sv0, su1, sv0, su1, sv1, su0, sv1);
  buf.col.push(
    shades[0], shades[0], shades[0],
    shades[1], shades[1], shades[1],
    shades[2], shades[2], shades[2],
    shades[3], shades[3], shades[3],
  );
  // Flip quad diagonal based on AO to avoid shading artifacts
  if (shades[0] + shades[2] > shades[1] + shades[3]) {
    buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  } else {
    buf.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
  }
  buf.vertCount += 4;
}

function pushTri(
  buf: GeoBuf,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  nx: number,
  ny: number,
  nz: number,
  tileIndex: number,
  shade: number,
) {
  const [u0, v0, u1, v1] = getTileUV(tileIndex);
  const base = buf.vertCount;
  buf.pos.push(...p0, ...p1, ...p2);
  buf.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  buf.uv.push(u0, v0, u1, v0, (u0 + u1) * 0.5, v1);
  buf.col.push(shade, shade, shade, shade, shade, shade, shade, shade, shade);
  buf.idx.push(base, base + 1, base + 2);
  buf.vertCount += 3;
}

function pushBox(
  buf: GeoBuf,
  x: number, y: number, z: number,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  texTop: number, texSide: number, texBottom: number,
  frontTex?: number,
  bright = 1.0,
) {
  const ax = x + x0, bx = x + x1;
  const ay = y + y0, by = y + y1;
  const az = z + z0, bz = z + z1;
  const tS = 1.0 * bright;
  const xS = 0.84 * bright;
  const zS = 0.90 * bright;
  const bS = 0.65 * bright;

  // +Y
  pushQuad(buf, [ax, by, bz], [bx, by, bz], [bx, by, az], [ax, by, az], 0, 1, 0, texTop, [tS, tS, tS, tS]);
  // -Y
  pushQuad(buf, [ax, ay, az], [bx, ay, az], [bx, ay, bz], [ax, ay, bz], 0, -1, 0, texBottom, [bS, bS, bS, bS]);
  // +Z (front)
  pushQuad(buf, [ax, ay, bz], [bx, ay, bz], [bx, by, bz], [ax, by, bz], 0, 0, 1, frontTex ?? texSide, [zS, zS, zS, zS]);
  // -Z
  pushQuad(buf, [bx, ay, az], [ax, ay, az], [ax, by, az], [bx, by, az], 0, 0, -1, texSide, [zS, zS, zS, zS]);
  // +X
  pushQuad(buf, [bx, ay, bz], [bx, ay, az], [bx, by, az], [bx, by, bz], 1, 0, 0, texSide, [xS, xS, xS, xS]);
  // -X
  pushQuad(buf, [ax, ay, az], [ax, ay, bz], [ax, by, bz], [ax, by, az], -1, 0, 0, texSide, [xS, xS, xS, xS]);
}

function pushPyramidSpike(
  buf: GeoBuf,
  cx: number, cz: number,
  baseY: number, tipY: number,
  halfW: number,
  tileIndex: number,
  invert: boolean,
  bright = 1.0,
) {
  const c0: [number, number, number] = [cx - halfW, baseY, cz - halfW];
  const c1: [number, number, number] = [cx + halfW, baseY, cz - halfW];
  const c2: [number, number, number] = [cx + halfW, baseY, cz + halfW];
  const c3: [number, number, number] = [cx - halfW, baseY, cz + halfW];
  const tip: [number, number, number] = [cx, tipY, cz];
  const ny = invert ? -0.35 : 0.35;

  if (!invert) {
    pushTri(buf, c3, c2, tip, 0, ny, 0.94, tileIndex, 1.0 * bright);
    pushTri(buf, c2, c1, tip, 0.94, ny, 0, tileIndex, 0.85 * bright);
    pushTri(buf, c1, c0, tip, 0, ny, -0.94, tileIndex, 0.9 * bright);
    pushTri(buf, c0, c3, tip, -0.94, ny, 0, tileIndex, 0.78 * bright);
  } else {
    pushTri(buf, c2, c3, tip, 0, ny, 0.94, tileIndex, 1.0 * bright);
    pushTri(buf, c1, c2, tip, 0.94, ny, 0, tileIndex, 0.85 * bright);
    pushTri(buf, c0, c1, tip, 0, ny, -0.94, tileIndex, 0.9 * bright);
    pushTri(buf, c3, c0, tip, -0.94, ny, 0, tileIndex, 0.78 * bright);
  }
}

function finalizeBuf(buf: GeoBuf): THREE.BufferGeometry | null {
  if (buf.vertCount === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  geo.setIndex(buf.idx);
  geo.computeBoundingSphere();
  return geo;
}

export interface ChunkGeometries {
  opaque: THREE.BufferGeometry | null;
  transparent: THREE.BufferGeometry | null;
  emissive: THREE.BufferGeometry | null;
  warmEmissive: THREE.BufferGeometry | null;
  lava: THREE.BufferGeometry | null;
}

function pushLavaCube(buf: GeoBuf, world: VoxelWorld, x: number, y: number, z: number) {
  const pushFace = (
    p0: [number, number, number], p1: [number, number, number],
    p2: [number, number, number], p3: [number, number, number],
    nx: number, ny: number, nz: number,
  ) => {
    const base = buf.vertCount;
    buf.pos.push(...p0, ...p1, ...p2, ...p3);
    buf.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
    buf.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    buf.col.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    buf.vertCount += 4;
  };
  const show = (dx: number, dy: number, dz: number) => world.get(x + dx, y + dy, z + dz) !== BlockId.Lava;
  if (show(0, 1, 0)) pushFace([x, y + 0.94, z + 1], [x + 1, y + 0.94, z + 1], [x + 1, y + 0.94, z], [x, y + 0.94, z], 0, 1, 0);
  if (show(0, -1, 0)) pushFace([x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1], 0, -1, 0);
  if (show(0, 0, 1)) pushFace([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1], 0, 0, 1);
  if (show(0, 0, -1)) pushFace([x + 1, y, z], [x, y, z], [x, y + 1, z], [x + 1, y + 1, z], 0, 0, -1);
  if (show(1, 0, 0)) pushFace([x + 1, y, z + 1], [x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], 1, 0, 0);
  if (show(-1, 0, 0)) pushFace([x, y, z], [x, y, z + 1], [x, y + 1, z + 1], [x, y + 1, z], -1, 0, 0);
}

export function buildChunkGeometry(world: VoxelWorld, cx: number, cz: number): ChunkGeometries {
  const op = makeBuf();
  const tr = makeBuf();
  const em = makeBuf();
  const we = makeBuf();
  const lv = makeBuf();

  const xStart = cx * CHUNK_SIZE;
  const zStart = cz * CHUNK_SIZE;
  const xEnd = xStart + CHUNK_SIZE;
  const zEnd = zStart + CHUNK_SIZE;

  for (let y = 0; y < WORLD_Y; y++) {
    for (let z = zStart; z < zEnd; z++) {
      for (let x = xStart; x < xEnd; x++) {
        const id = world.get(x, y, z);
        if (id === BlockId.Air) continue;
        const def = BLOCK_DEFS[id];

        // Flowing animated Lava pass
        if (id === BlockId.Lava) {
          pushLavaCube(lv, world, x, y, z);
          continue;
        }

        // Custom shapes
        if (def.shape === 'slab') {
          pushBox(op, x, y, z, 0, 0, 0, 1, 0.5, 1, def.texTop, def.texSide, def.texBottom);
          continue;
        }
        if (def.shape === 'stairs') {
          pushBox(op, x, y, z, 0, 0, 0, 1, 0.5, 1, def.texTop, def.texSide, def.texBottom);
          pushBox(op, x, y, z, 0, 0.5, 0, 1, 1, 0.5, def.texTop, def.texSide, def.texBottom);
          continue;
        }
        if (def.shape === 'wall') {
          // Connecting architectural bridge railing wall (matches Image 1!)
          const connects = (nx: number, nz: number) => {
            const nid = world.get(x + nx, y, z + nz);
            if (nid === BlockId.Air) return false;
            return BLOCK_DEFS[nid].solid;
          };
          const cn = connects(0, -1), cs = connects(0, 1), cw = connects(-1, 0), ce = connects(1, 0);
          pushBox(op, x, y, z, 0.28, 0, 0.28, 0.72, 1.0, 0.72, def.texTop, def.texSide, def.texBottom);
          if (cn) pushBox(op, x, y, z, 0.34, 0, 0, 0.66, 0.86, 0.32, def.texTop, def.texSide, def.texBottom);
          if (cs) pushBox(op, x, y, z, 0.34, 0, 0.68, 0.66, 0.86, 1.0, def.texTop, def.texSide, def.texBottom);
          if (cw) pushBox(op, x, y, z, 0, 0, 0.34, 0.32, 0.86, 0.66, def.texTop, def.texSide, def.texBottom);
          if (ce) pushBox(op, x, y, z, 0.68, 0, 0.34, 1.0, 0.86, 0.66, def.texTop, def.texSide, def.texBottom);
          continue;
        }
        if (def.shape === 'chest') {
          const frontTex = id === BlockId.CopperChest ? TEX.COPPER_CHEST_FRONT : TEX.CHEST_FRONT;
          pushBox(op, x, y, z, 0.06, 0, 0.06, 0.94, 0.88, 0.94, def.texTop, def.texSide, def.texBottom, frontTex);
          continue;
        }
        if (def.shape === 'icicle-down') {
          // Dense delicate multi-spike hanging icicle cluster (matches Image 2!)
          pushPyramidSpike(tr, x + 0.50, z + 0.50, y + 1.0, y + 0.04, 0.14, TEX.ICICLE, true, 1.12);
          pushPyramidSpike(tr, x + 0.24, z + 0.30, y + 1.0, y + 0.34, 0.09, TEX.ICICLE, true, 1.04);
          pushPyramidSpike(tr, x + 0.76, z + 0.32, y + 1.0, y + 0.44, 0.08, TEX.ICICLE, true, 1.08);
          pushPyramidSpike(tr, x + 0.32, z + 0.74, y + 1.0, y + 0.26, 0.10, TEX.ICICLE, true, 1.06);
          pushPyramidSpike(tr, x + 0.72, z + 0.72, y + 1.0, y + 0.50, 0.08, TEX.ICICLE, true, 1.02);
          continue;
        }
        if (def.shape === 'icicle-up') {
          // Dense multi-needle floor icicle cluster (matches Image 2!)
          pushPyramidSpike(tr, x + 0.50, z + 0.50, y, y + 0.94, 0.13, TEX.ICICLE, false, 1.12);
          pushPyramidSpike(tr, x + 0.22, z + 0.28, y, y + 0.62, 0.09, TEX.ICICLE, false, 1.04);
          pushPyramidSpike(tr, x + 0.76, z + 0.30, y, y + 0.52, 0.09, TEX.ICICLE, false, 1.02);
          pushPyramidSpike(tr, x + 0.30, z + 0.76, y, y + 0.70, 0.09, TEX.ICICLE, false, 1.08);
          pushPyramidSpike(tr, x + 0.74, z + 0.74, y, y + 0.46, 0.08, TEX.ICICLE, false, 1.0);
          continue;
        }
        if (def.shape === 'crystal') {
          // Tall gleaming 5-shard Ice Crystal cluster
          pushPyramidSpike(em, x + 0.50, z + 0.50, y, y + 0.96, 0.16, TEX.ICE_CRYSTAL, false, 1.2);
          pushPyramidSpike(em, x + 0.26, z + 0.36, y, y + 0.64, 0.11, TEX.ICE_CRYSTAL, false, 1.08);
          pushPyramidSpike(em, x + 0.74, z + 0.42, y, y + 0.72, 0.11, TEX.ICE_CRYSTAL, false, 1.12);
          pushPyramidSpike(em, x + 0.38, z + 0.74, y, y + 0.52, 0.09, TEX.ICE_CRYSTAL, false, 1.05);
          pushPyramidSpike(em, x + 0.68, z + 0.72, y, y + 0.48, 0.09, TEX.ICE_CRYSTAL, false, 1.02);
          continue;
        }
        if (def.shape === 'lantern') {
          // Iron-framed glowing lantern matching Image 2!
          const targetBuf = id === BlockId.SoulLantern ? em : we;
          const tile = id === BlockId.SoulLantern ? TEX.SOUL_LANTERN : TEX.LANTERN;
          pushBox(targetBuf, x, y, z, 0.31, 0, 0.31, 0.69, 0.52, 0.69, tile, tile, tile, undefined, 1.2);
          pushBox(op, x, y, z, 0.36, 0.52, 0.36, 0.64, 0.62, 0.64, TEX.DEEPSLATE, TEX.DEEPSLATE, TEX.DEEPSLATE, undefined, 0.85);
          pushBox(op, x, y, z, 0.45, 0.62, 0.45, 0.55, 0.72, 0.55, TEX.DEEPSLATE, TEX.DEEPSLATE, TEX.DEEPSLATE, undefined, 0.85);
          continue;
        }
        if (def.shape === 'torch') {
          pushBox(op, x, y, z, 0.43, 0, 0.43, 0.57, 0.52, 0.57, TEX.SPRUCE_LOG_TOP, TEX.SPRUCE_LOG_SIDE, TEX.SPRUCE_LOG_TOP);
          pushBox(we, x, y, z, 0.40, 0.52, 0.40, 0.60, 0.72, 0.60, TEX.TORCH, TEX.TORCH, TEX.TORCH, undefined, 1.35);
          continue;
        }
        if (def.shape === 'wheat') {
          // Crossed golden wheat stalk billboards inside farmland rows
          const s = 1.02;
          pushQuad(tr, [x + 0.12, y, z + 0.12], [x + 0.88, y, z + 0.88], [x + 0.88, y + 0.86, z + 0.88], [x + 0.12, y + 0.86, z + 0.12], 0.7, 0, -0.7, TEX.WHEAT, [s, s, s, s]);
          pushQuad(tr, [x + 0.88, y, z + 0.12], [x + 0.12, y, z + 0.88], [x + 0.12, y + 0.86, z + 0.88], [x + 0.88, y + 0.86, z + 0.12], -0.7, 0, -0.7, TEX.WHEAT, [s, s, s, s]);
          continue;
        }
        if (def.shape === 'bed') {
          // Classic Minecraft red bed with white pillow & oak legs
          pushBox(op, x, y, z, 0.04, 0.18, 0.04, 0.96, 0.56, 0.96, TEX.BED_TOP, TEX.WOOL_RED, TEX.OAK_PLANKS);
          pushBox(op, x, y, z, 0.05, 0, 0.05, 0.2, 0.18, 0.2, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          pushBox(op, x, y, z, 0.8, 0, 0.05, 0.95, 0.18, 0.2, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          pushBox(op, x, y, z, 0.05, 0, 0.8, 0.2, 0.18, 0.95, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          pushBox(op, x, y, z, 0.8, 0, 0.8, 0.95, 0.18, 0.95, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          continue;
        }
        if (def.shape === 'door') {
          pushBox(op, x, y, z, 0.02, 0, 0.41, 0.98, 1.0, 0.59, TEX.DOOR, TEX.DOOR, TEX.DOOR);
          continue;
        }
        if (def.shape === 'bell') {
          // Golden village bell suspended from oak bar
          pushBox(op, x, y, z, 0.08, 0.78, 0.44, 0.92, 0.92, 0.56, TEX.OAK_LOG_SIDE, TEX.OAK_LOG_SIDE, TEX.OAK_LOG_SIDE);
          pushBox(we, x, y, z, 0.24, 0.26, 0.24, 0.76, 0.78, 0.76, TEX.BELL, TEX.BELL, TEX.BELL, undefined, 0.65);
          pushBox(op, x, y, z, 0.20, 0.16, 0.20, 0.80, 0.26, 0.80, TEX.BELL, TEX.BELL, TEX.BELL);
          continue;
        }
        if (def.shape === 'fence') {
          const connects = (nx: number, nz: number) => {
            const nid = world.get(x + nx, y, z + nz);
            if (nid === BlockId.Air) return false;
            return BLOCK_DEFS[nid].shape === 'fence' || BLOCK_DEFS[nid].solid;
          };
          pushBox(op, x, y, z, 0.37, 0, 0.37, 0.63, 1.0, 0.63, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          if (connects(0, -1)) {
            pushBox(op, x, y, z, 0.44, 0.7, 0, 0.56, 0.86, 0.38, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
            pushBox(op, x, y, z, 0.44, 0.32, 0, 0.56, 0.48, 0.38, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          }
          if (connects(0, 1)) {
            pushBox(op, x, y, z, 0.44, 0.7, 0.62, 0.56, 0.86, 1.0, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
            pushBox(op, x, y, z, 0.44, 0.32, 0.62, 0.56, 0.48, 1.0, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          }
          if (connects(-1, 0)) {
            pushBox(op, x, y, z, 0, 0.7, 0.44, 0.38, 0.86, 0.56, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
            pushBox(op, x, y, z, 0, 0.32, 0.44, 0.38, 0.48, 0.56, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          }
          if (connects(1, 0)) {
            pushBox(op, x, y, z, 0.62, 0.7, 0.44, 1.0, 0.86, 0.56, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
            pushBox(op, x, y, z, 0.62, 0.32, 0.44, 1.0, 0.48, 0.56, TEX.OAK_PLANKS, TEX.OAK_PLANKS, TEX.OAK_PLANKS);
          }
          continue;
        }

        // Standard full cube with face culling + 4-corner AO
        const buf = def.transparent ? tr : op;
        const cULL = (nx: number, ny: number, nz: number) => {
          const nid = world.get(x + nx, y + ny, z + nz);
          if (nid === BlockId.Air) return true;
          if (!def.transparent) return BLOCK_DEFS[nid].transparent;
          // Transparent vs transparent: cull only same block type
          return nid !== id && BLOCK_DEFS[nid].transparent;
        };

        // Slight underground shade darkening so caves feel atmospheric
        const depthMul = y < 20 ? 0.78 + (y / 20) * 0.22 : 1.0;

        // +Y (top)
        if (cULL(0, 1, 0)) {
          const a0 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y + 1, z), isAoOccluder(world, x, y + 1, z + 1), isAoOccluder(world, x - 1, y + 1, z + 1));
          const a1 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y + 1, z), isAoOccluder(world, x, y + 1, z + 1), isAoOccluder(world, x + 1, y + 1, z + 1));
          const a2 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y + 1, z), isAoOccluder(world, x, y + 1, z - 1), isAoOccluder(world, x + 1, y + 1, z - 1));
          const a3 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y + 1, z), isAoOccluder(world, x, y + 1, z - 1), isAoOccluder(world, x - 1, y + 1, z - 1));
          const s = depthMul * 1.0;
          pushQuad(buf, [x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z], 0, 1, 0, def.texTop, [a0 * s, a1 * s, a2 * s, a3 * s]);
        }
        // -Y (bottom)
        if (cULL(0, -1, 0)) {
          const s = depthMul * 0.62;
          pushQuad(buf, [x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1], 0, -1, 0, def.texBottom, [s, s, s, s]);
        }
        // +Z
        if (cULL(0, 0, 1)) {
          const a0 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z + 1), isAoOccluder(world, x, y - 1, z + 1), isAoOccluder(world, x - 1, y - 1, z + 1));
          const a1 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z + 1), isAoOccluder(world, x, y - 1, z + 1), isAoOccluder(world, x + 1, y - 1, z + 1));
          const a2 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z + 1), isAoOccluder(world, x, y + 1, z + 1), isAoOccluder(world, x + 1, y + 1, z + 1));
          const a3 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z + 1), isAoOccluder(world, x, y + 1, z + 1), isAoOccluder(world, x - 1, y + 1, z + 1));
          const s = depthMul * 0.88;
          pushQuad(buf, [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1], 0, 0, 1, def.texSide, [a0 * s, a1 * s, a2 * s, a3 * s]);
        }
        // -Z
        if (cULL(0, 0, -1)) {
          const a0 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z - 1), isAoOccluder(world, x, y - 1, z - 1), isAoOccluder(world, x + 1, y - 1, z - 1));
          const a1 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z - 1), isAoOccluder(world, x, y - 1, z - 1), isAoOccluder(world, x - 1, y - 1, z - 1));
          const a2 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z - 1), isAoOccluder(world, x, y + 1, z - 1), isAoOccluder(world, x - 1, y + 1, z - 1));
          const a3 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z - 1), isAoOccluder(world, x, y + 1, z - 1), isAoOccluder(world, x + 1, y + 1, z - 1));
          const s = depthMul * 0.84;
          pushQuad(buf, [x + 1, y, z], [x, y, z], [x, y + 1, z], [x + 1, y + 1, z], 0, 0, -1, def.texSide, [a0 * s, a1 * s, a2 * s, a3 * s]);
        }
        // +X
        if (cULL(1, 0, 0)) {
          const a0 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z + 1), isAoOccluder(world, x + 1, y - 1, z), isAoOccluder(world, x + 1, y - 1, z + 1));
          const a1 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z - 1), isAoOccluder(world, x + 1, y - 1, z), isAoOccluder(world, x + 1, y - 1, z - 1));
          const a2 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z - 1), isAoOccluder(world, x + 1, y + 1, z), isAoOccluder(world, x + 1, y + 1, z - 1));
          const a3 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x + 1, y, z + 1), isAoOccluder(world, x + 1, y + 1, z), isAoOccluder(world, x + 1, y + 1, z + 1));
          const s = depthMul * 0.78;
          pushQuad(buf, [x + 1, y, z + 1], [x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], 1, 0, 0, def.texSide, [a0 * s, a1 * s, a2 * s, a3 * s]);
        }
        // -X
        if (cULL(-1, 0, 0)) {
          const a0 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z - 1), isAoOccluder(world, x - 1, y - 1, z), isAoOccluder(world, x - 1, y - 1, z - 1));
          const a1 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z + 1), isAoOccluder(world, x - 1, y - 1, z), isAoOccluder(world, x - 1, y - 1, z + 1));
          const a2 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z + 1), isAoOccluder(world, x - 1, y + 1, z), isAoOccluder(world, x - 1, y + 1, z + 1));
          const a3 = def.transparent ? 1 : vertexAO(isAoOccluder(world, x - 1, y, z - 1), isAoOccluder(world, x - 1, y + 1, z), isAoOccluder(world, x - 1, y + 1, z - 1));
          const s = depthMul * 0.75;
          pushQuad(buf, [x, y, z], [x, y, z + 1], [x, y + 1, z + 1], [x, y + 1, z], -1, 0, 0, def.texSide, [a0 * s, a1 * s, a2 * s, a3 * s]);
        }
      }
    }
  }

  // Silence unused helper warning if optimized
  void isOpaque;

  return {
    opaque: finalizeBuf(op),
    transparent: finalizeBuf(tr),
    emissive: finalizeBuf(em),
    warmEmissive: finalizeBuf(we),
    lava: finalizeBuf(lv),
  };
}
