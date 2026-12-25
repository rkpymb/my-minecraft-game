import * as THREE from 'three';

export type ProjectileKind = 'ice-ball' | 'potion-freezing' | 'arrow-freezing' | 'snowball' | 'ender-pearl';

export interface FrostbiteMob {
  id: number;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Mesh;
  orbitShard: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  health: number;
  maxHealth: number;
  hurtTimer: number;
  throwCooldown: number;
  meleeCooldown: number;
  walkPhase: number;
  wanderTimer: number;
  wanderAngle: number;
  frozenTimer: number;
  bodyMaterials: THREE.MeshStandardMaterial[];
}

export interface ProjectileEntity {
  kind: ProjectileKind;
  fromPlayer: boolean;
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

export interface FallingIcicle {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vy: number;
  delay: number;
}

export interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

// Shared geometries for mobs/projectiles/particles to minimize GPU overhead
const sharedGeos = {
  unitBox: new THREE.BoxGeometry(1, 1, 1),
  smallShard: new THREE.BoxGeometry(0.11, 0.11, 0.11),
  sphereSmall: new THREE.IcosahedronGeometry(0.17, 1),
  coneIcicle: new THREE.ConeGeometry(0.22, 0.9, 4),
  arrowShaft: new THREE.BoxGeometry(0.06, 0.06, 0.65),
};

export function createFrostbiteMesh(id: number, x: number, y: number, z: number): FrostbiteMob {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Distinct PBR roughness contrast across parts for crisp silhouette
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x7aa4b8, roughness: 0.72, metalness: 0.05 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x2f5f78, roughness: 0.92, metalness: 0.0 });
  const frostMat = new THREE.MeshStandardMaterial({ color: 0xcbefff, roughness: 0.22, metalness: 0.15 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x263442, roughness: 0.85, metalness: 0.1 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x8ef2ff,
    emissive: 0x38d8ff,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  });

  // 1-2: Articulated Legs (pivot at hip y=0.72)
  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.14, 0.72, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.14, 0.72, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // 3: Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.7, 0.28), tunicMat);
  torso.position.set(0, 1.07, 0);
  torso.castShadow = true;
  group.add(torso);

  // 4: Frosted shoulder mantle accent
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.34), frostMat);
  mantle.position.set(0, 1.36, 0);
  group.add(mantle);

  // 5: Head (with glowing cyan eyes & icicle crown)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), skinMat);
  head.position.set(0, 1.66, 0);
  head.castShadow = true;
  group.add(head);

  // 6-7: Glowing eyes
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.05), eyeMat);
  eyeL.position.set(-0.11, 0.04, 0.23);
  head.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.05), eyeMat);
  eyeR.position.set(0.11, 0.04, 0.23);
  head.add(eyeR);

  // 8: Crown ice spike accent
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), frostMat);
  crown.position.set(0.08, 0.34, -0.05);
  crown.rotation.z = -0.22;
  head.add(crown);

  // 9-10: Arms raised forward (zombie stance)
  const armGeo = new THREE.BoxGeometry(0.2, 0.66, 0.2);
  armGeo.translate(0, -0.24, 0);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.36, 1.32, 0);
  leftArm.rotation.x = -Math.PI * 0.42;
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.36, 1.32, 0);
  rightArm.rotation.x = -Math.PI * 0.44;
  rightArm.castShadow = true;
  group.add(rightArm);

  // Ice Ball held in right hand
  const heldBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: 0xb8f0ff, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15 }),
  );
  heldBall.position.set(0, -0.52, 0.06);
  rightArm.add(heldBall);

  // 11: Orbiting frost crystal shard accent
  const orbitShard = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x99f6ff, emissive: 0x22d3ee, emissiveIntensity: 0.75, roughness: 0.12 }),
  );
  orbitShard.position.set(0.65, 1.5, 0);
  group.add(orbitShard);

  return {
    id,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    orbitShard,
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(),
    yaw: Math.random() * Math.PI * 2,
    health: 20,
    maxHealth: 20,
    hurtTimer: 0,
    throwCooldown: 2.2 + Math.random() * 2,
    meleeCooldown: 0,
    walkPhase: Math.random() * Math.PI * 2,
    wanderTimer: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    frozenTimer: 0,
    bodyMaterials: [skinMat, tunicMat, frostMat, bootMat],
  };
}

export function createProjectileMesh(kind: ProjectileKind): THREE.Object3D {
  if (kind === 'arrow-freezing') {
    const grp = new THREE.Group();
    const shaft = new THREE.Mesh(
      sharedGeos.arrowShaft,
      new THREE.MeshStandardMaterial({ color: 0x78502e, roughness: 0.85 }),
    );
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.22, 4),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.1 }),
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.36;
    grp.add(shaft, tip);
    return grp;
  }
  const color =
    kind === 'potion-freezing'
      ? 0x22d3ee
      : kind === 'ender-pearl'
        ? 0x14b8a6
        : kind === 'ice-ball'
          ? 0x7dd3fc
          : 0xf1f5f9;
  const emissive =
    kind === 'potion-freezing'
      ? 0x06b6d4
      : kind === 'ender-pearl'
        ? 0x2dd4bf
        : kind === 'ice-ball'
          ? 0x38bdf8
          : 0x000000;
  return new THREE.Mesh(
    sharedGeos.sphereSmall,
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: kind === 'snowball' ? 0 : kind === 'ender-pearl' ? 1.25 : 0.75,
      roughness: 0.14,
    }),
  );
}

export function createFallingIcicleMesh(x: number, y: number, z: number): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xc2efff,
    emissive: 0x38a5d8,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    transparent: true,
    opacity: 0.9,
  });
  const mesh = new THREE.Mesh(sharedGeos.coneIcicle, mat);
  mesh.rotation.x = Math.PI; // point downward
  mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
  return mesh;
}

export function createParticleMesh(colorHex: number): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
  return new THREE.Mesh(sharedGeos.smallShard, mat);
}

export function disposeFrostbite(mob: FrostbiteMob) {
  mob.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry !== sharedGeos.unitBox && obj.geometry !== sharedGeos.smallShard && obj.geometry !== sharedGeos.sphereSmall && obj.geometry !== sharedGeos.coneIcicle) {
        obj.geometry.dispose();
      }
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
}

// === IMAGE 1: Rideable Minecraft Ice Boats (Acacia Orange & Cherry Pink) ===
export type BoatVariant = 'acacia' | 'cherry';

export interface BoatEntity {
  id: number;
  variant: BoatVariant;
  group: THREE.Group;
  leftOar: THREE.Mesh;
  rightOar: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  oarPhase: number;
  isNpc: boolean;
  npcDir: number;
}

export function createIceBoat(
  id: number,
  variant: BoatVariant,
  x: number,
  y: number,
  z: number,
  withPanda = false,
): BoatEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const hullColor = variant === 'cherry' ? 0xf2a6bc : 0xe36b2c;
  const trimColor = variant === 'cherry' ? 0xc9768f : 0xa94216;
  const oarColor = variant === 'cherry' ? 0xd98fa6 : 0x8a451f;

  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.72, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.85, metalness: 0.02 });
  const oarMat = new THREE.MeshStandardMaterial({ color: oarColor, roughness: 0.8 });

  // 1: Flat hull bottom (pivoted flush at y=0)
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.56), trimMat);
  bottom.position.set(0, 0.07, 0);
  bottom.castShadow = true;
  group.add(bottom);

  // 2-3: Left & right hull side gunwales
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.56), hullMat);
  sideL.position.set(-0.56, 0.25, 0);
  sideL.castShadow = true;
  group.add(sideL);

  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.56), hullMat);
  sideR.position.set(0.56, 0.25, 0);
  sideR.castShadow = true;
  group.add(sideR);

  // 4-5: Bow & stern walls
  const bow = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.38, 0.16), hullMat);
  bow.position.set(0, 0.26, -0.74);
  group.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.38, 0.16), hullMat);
  stern.position.set(0, 0.26, 0.74);
  group.add(stern);

  // 6: Center rowing bench plank
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.32), trimMat);
  bench.position.set(0, 0.22, -0.05);
  group.add(bench);

  // 7-8: Articulated rowing oars
  const oarGeo = new THREE.BoxGeometry(0.85, 0.07, 0.14);
  const leftOar = new THREE.Mesh(oarGeo, oarMat);
  leftOar.position.set(-0.88, 0.36, 0.05);
  leftOar.rotation.z = 0.22;
  group.add(leftOar);

  const rightOar = new THREE.Mesh(oarGeo, oarMat);
  rightOar.position.set(0.88, 0.36, 0.05);
  rightOar.rotation.z = -0.22;
  group.add(rightOar);

  // Cute voxel Panda passenger for the scenic NPC boat (Image 1!)
  if (withPanda) {
    const panda = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.9 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.56), whiteMat);
    body.position.set(0, 0.5, 0.18);
    panda.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.2), blackMat);
    band.position.set(0, 0.52, -0.02);
    panda.add(band);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.44), whiteMat);
    head.position.set(0, 0.9, 0.02);
    panda.add(head);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.1), blackMat);
    earL.position.set(-0.22, 1.15, 0.02);
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.1), blackMat);
    earR.position.set(0.22, 1.15, 0.02);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), blackMat);
    eyeL.position.set(-0.12, 0.92, -0.21);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), blackMat);
    eyeR.position.set(0.12, 0.92, -0.21);
    panda.add(earL, earR, eyeL, eyeR);
    group.add(panda);
  }

  return {
    id,
    variant,
    group,
    leftOar,
    rightOar,
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(),
    yaw: Math.PI / 2,
    oarPhase: Math.random() * Math.PI * 2,
    isNpc: withPanda,
    npcDir: 1,
  };
}

export function disposeBoat(boat: BoatEntity) {
  boat.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
}

// === IMAGE 2: Bright green-lime pixel musical note sprite rising from Jukebox ===
export interface NoteParticle {
  sprite: THREE.Sprite;
  velY: number;
  life: number;
  maxLife: number;
  swayPhase: number;
}

let cachedNoteTex: THREE.CanvasTexture | null = null;
function getNoteTexture(): THREE.CanvasTexture {
  if (cachedNoteTex) return cachedNoteTex;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = '#7dff29';
  ctx.fillRect(6, 2, 2, 9);
  ctx.fillRect(8, 2, 4, 2);
  ctx.fillRect(10, 4, 2, 2);
  ctx.fillRect(3, 9, 5, 4);
  ctx.fillStyle = '#d4ff7a';
  ctx.fillRect(4, 10, 2, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedNoteTex = tex;
  return tex;
}

export function createNoteParticle(x: number, y: number, z: number): NoteParticle {
  const mat = new THREE.SpriteMaterial({
    map: getNoteTexture(),
    transparent: true,
    opacity: 1,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.55, 0.55, 1);
  sprite.position.set(x, y, z);
  return {
    sprite,
    velY: 1.05,
    life: 1.9,
    maxLife: 1.9,
    swayPhase: Math.random() * Math.PI * 2,
  };
}

// === Authentic Minecraft Villagers & Iron Golem ===
export type VillagerProfession = 'farmer' | 'blacksmith' | 'librarian' | 'cleric';

export interface VillagerMob {
  id: number;
  profession: VillagerProfession;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  home: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  wanderTimer: number;
  wanderAngle: number;
}

export function createVillagerMesh(
  id: number,
  profession: VillagerProfession,
  x: number,
  y: number,
  z: number,
): VillagerMob {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const robeColor =
    profession === 'farmer'
      ? 0x7c5c32
      : profession === 'blacksmith'
        ? 0x3b3b3d
        : profession === 'librarian'
          ? 0xd6cfc2
          : 0x6b2f8c;
  const trimColor =
    profession === 'farmer'
      ? 0xd9a741
      : profession === 'blacksmith'
        ? 0x1f1f21
        : profession === 'librarian'
          ? 0x992626
          : 0x9333ea;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98562, roughness: 0.85 });
  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.92 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1d4b2a, roughness: 0.4 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x3d2a1b, roughness: 0.9 });

  const legGeo = new THREE.BoxGeometry(0.22, 0.56, 0.22);
  legGeo.translate(0, -0.28, 0);
  const leftLeg = new THREE.Mesh(legGeo, robeMat);
  leftLeg.position.set(-0.12, 0.56, 0);
  const rightLeg = new THREE.Mesh(legGeo, robeMat);
  rightLeg.position.set(0.12, 0.56, 0);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.78, 0.34), robeMat);
  torso.position.set(0, 0.95, 0);
  torso.castShadow = true;
  group.add(torso);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.08), trimMat);
  apron.position.set(0, 0.82, 0.16);
  group.add(apron);

  // Iconic folded villager arms
  const arms = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.24), robeMat);
  arms.position.set(0, 1.02, 0.18);
  group.add(arms);

  // Big villager head + iconic long nose + unibrow
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.48), skinMat);
  head.position.set(0, 1.62, 0);
  head.castShadow = true;
  group.add(head);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.16), skinMat);
  nose.position.set(0, -0.06, 0.28);
  head.add(nose);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.05), browMat);
  brow.position.set(0, 0.12, 0.24);
  head.add(brow);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.05), eyeMat);
  eyeL.position.set(-0.12, 0.05, 0.24);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.05), eyeMat);
  eyeR.position.set(0.12, 0.05, 0.24);
  head.add(eyeL, eyeR);

  // Farmer straw hat / Librarian cap accent
  if (profession === 'farmer') {
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.76), trimMat);
    brim.position.set(0, 0.26, 0);
    head.add(brim);
  } else if (profession === 'librarian') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.52), trimMat);
    cap.position.set(0, 0.28, 0);
    head.add(cap);
  }

  return {
    id,
    profession,
    group,
    leftLeg,
    rightLeg,
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(),
    home: new THREE.Vector3(x, y, z),
    yaw: Math.random() * Math.PI * 2,
    walkPhase: Math.random() * Math.PI * 2,
    wanderTimer: Math.random() * 2,
    wanderAngle: Math.random() * Math.PI * 2,
  };
}

export interface IronGolemMob {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  home: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  attackCooldown: number;
  wanderTimer: number;
  wanderAngle: number;
}

export function createIronGolemMesh(x: number, y: number, z: number): IronGolemMob {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0xd9dce0, roughness: 0.55, metalness: 0.35 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.65, metalness: 0.4 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.92 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff4d29, emissive: 0xd92d0c, emissiveIntensity: 0.8 });

  const legGeo = new THREE.BoxGeometry(0.32, 0.88, 0.3);
  legGeo.translate(0, -0.44, 0);
  const leftLeg = new THREE.Mesh(legGeo, darkIronMat);
  leftLeg.position.set(-0.24, 0.88, 0);
  const rightLeg = new THREE.Mesh(legGeo, darkIronMat);
  rightLeg.position.set(0.24, 0.88, 0);
  group.add(leftLeg, rightLeg);

  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), darkIronMat);
  waist.position.set(0, 1.06, 0);
  group.add(waist);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.86, 0.58), ironMat);
  chest.position.set(0, 1.66, 0);
  chest.castShadow = true;
  group.add(chest);

  const vine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.6), vineMat);
  vine.position.set(0.28, 1.64, 0);
  group.add(vine);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.48), ironMat);
  head.position.set(0, 2.34, 0.08);
  group.add(head);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.14), darkIronMat);
  nose.position.set(0, -0.06, 0.28);
  head.add(nose);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.05), eyeMat);
  eyeL.position.set(-0.12, 0.08, 0.24);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.05), eyeMat);
  eyeR.position.set(0.12, 0.08, 0.24);
  head.add(eyeL, eyeR);

  const armGeo = new THREE.BoxGeometry(0.28, 1.56, 0.3);
  armGeo.translate(0, -0.68, 0);
  const leftArm = new THREE.Mesh(armGeo, ironMat);
  leftArm.position.set(-0.68, 1.98, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, ironMat);
  rightArm.position.set(0.68, 1.98, 0);
  rightArm.castShadow = true;
  group.add(leftArm, rightArm);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(),
    home: new THREE.Vector3(x, y, z),
    yaw: 0,
    walkPhase: 0,
    attackCooldown: 0,
    wanderTimer: 1,
    wanderAngle: 0,
  };
}

export function disposeGroupMeshes(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
}

// === Classic Passive Minecraft Animals (Sheep & Pig) ===
export type AnimalKind = 'sheep' | 'pig';

export interface AnimalMob {
  kind: AnimalKind;
  group: THREE.Group;
  legs: THREE.Mesh[];
  pos: THREE.Vector3;
  home: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  wanderTimer: number;
  wanderAngle: number;
}

export function createAnimalMesh(kind: AnimalKind, x: number, y: number, z: number): AnimalMob {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const isSheep = kind === 'sheep';
  const bodyColor = isSheep ? 0xf2f4f7 : 0xf29cb4;
  const skinColor = isSheep ? 0xd9c2ad : 0xe888a4;
  const noseColor = isSheep ? 0xc4a993 : 0xd66b8a;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.94 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.85 });
  const noseMat = new THREE.MeshStandardMaterial({ color: noseColor, roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });

  const body = new THREE.Mesh(
    isSheep ? new THREE.BoxGeometry(0.68, 0.56, 0.92) : new THREE.BoxGeometry(0.58, 0.46, 0.86),
    bodyMat,
  );
  body.position.set(0, isSheep ? 0.68 : 0.54, 0);
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    isSheep ? new THREE.BoxGeometry(0.42, 0.42, 0.46) : new THREE.BoxGeometry(0.44, 0.42, 0.44),
    skinMat,
  );
  head.position.set(0, isSheep ? 0.86 : 0.66, 0.54);
  group.add(head);

  if (!isSheep) {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.12), noseMat);
    snout.position.set(0, -0.05, 0.24);
    head.add(snout);
  }
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), eyeMat);
  eyeL.position.set(-0.12, 0.06, 0.22);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), eyeMat);
  eyeR.position.set(0.12, 0.06, 0.22);
  head.add(eyeL, eyeR);

  const legGeo = new THREE.BoxGeometry(0.16, isSheep ? 0.42 : 0.34, 0.16);
  legGeo.translate(0, isSheep ? -0.21 : -0.17, 0);
  const legPositions: [number, number, number][] = [
    [-0.2, isSheep ? 0.42 : 0.34, 0.3],
    [0.2, isSheep ? 0.42 : 0.34, 0.3],
    [-0.2, isSheep ? 0.42 : 0.34, -0.3],
    [0.2, isSheep ? 0.42 : 0.34, -0.3],
  ];
  const legs = legPositions.map(([lx, ly, lz]) => {
    const m = new THREE.Mesh(legGeo, skinMat);
    m.position.set(lx, ly, lz);
    group.add(m);
    return m;
  });

  return {
    kind,
    group,
    legs,
    pos: new THREE.Vector3(x, y, z),
    home: new THREE.Vector3(x, y, z),
    yaw: Math.random() * Math.PI * 2,
    walkPhase: Math.random() * Math.PI * 2,
    wanderTimer: Math.random() * 2,
    wanderAngle: Math.random() * Math.PI * 2,
  };
}



