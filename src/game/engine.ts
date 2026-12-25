import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  AnyItemId,
  BLOCK_DEFS,
  BlockId,
  CHUNKS_X,
  CHUNKS_Z,
  CHUNK_SIZE,
  GameMode,
  GameSnapshot,
  InventorySlot,
  MUSIC_TRACKS,
  MusicTrackId,
  RECIPES,
  SPECIAL_ITEMS,
  ShaderMode,
  SpecialItemId,
  TELEPORT_SPOTS,
  WORLD_X,
  WORLD_Y,
  WORLD_Z,
  WeatherMode,
  getItemName,
  isBlockId,
} from './types';
import { getAtlasBundle, getLavaTexture } from './textures';
import { VoxelWorld } from './worldGen';
import { buildChunkGeometry } from './mesher';
import { DeepFreezeAudio } from './audio';
import {
  AnimalKind,
  AnimalMob,
  BoatEntity,
  BoatVariant,
  FallingIcicle,
  FrostbiteMob,
  IronGolemMob,
  NoteParticle,
  Particle,
  ProjectileEntity,
  ProjectileKind,
  VillagerMob,
  VillagerProfession,
  createAnimalMesh,
  createFallingIcicleMesh,
  createFrostbiteMesh,
  createIceBoat,
  createIronGolemMesh,
  createNoteParticle,
  createParticleMesh,
  createProjectileMesh,
  createVillagerMesh,
  disposeBoat,
  disposeFrostbite,
  disposeGroupMeshes,
} from './entities';

const SAVE_KEY = 'deep-freeze-26-4-save-v1';

const DEFAULT_HOTBAR: (InventorySlot | null)[] = [
  { id: SpecialItemId.SilkTouchPickaxe, count: 1 },
  { id: SpecialItemId.DiamondSword, count: 1 },
  { id: SpecialItemId.IceBall, count: 16 },
  { id: SpecialItemId.PotionOfFreezing, count: 6 },
  { id: SpecialItemId.AcaciaBoat, count: 2 },
  { id: BlockId.Lantern, count: 8 },
  { id: BlockId.PackedIceBricks, count: 32 },
  { id: BlockId.Torch, count: 16 },
  { id: SpecialItemId.WarmElixir, count: 4 },
];

function createDefaultInventory(): Record<number, number> {
  return {
    [SpecialItemId.SilkTouchPickaxe]: 1,
    [SpecialItemId.DiamondSword]: 1,
    [SpecialItemId.DiamondPickaxe]: 1,
    [SpecialItemId.DiamondAxe]: 1,
    [SpecialItemId.Bow]: 1,
    [SpecialItemId.EnderPearl]: 6,
    [SpecialItemId.FlintAndSteel]: 1,
    [SpecialItemId.WaterBucket]: 1,
    [SpecialItemId.LavaBucket]: 1,
    [SpecialItemId.Elytra]: 1,
    [SpecialItemId.Diamond]: 8,
    [SpecialItemId.IronIngot]: 12,
    [SpecialItemId.GoldIngot]: 8,
    [SpecialItemId.CookedSteak]: 6,
    [SpecialItemId.Cake]: 2,
    [SpecialItemId.IceBall]: 16,
    [SpecialItemId.PotionOfFreezing]: 6,
    [SpecialItemId.ArrowOfFreezing]: 12,
    [SpecialItemId.WarmElixir]: 4,
    [SpecialItemId.MusicDiscFlurry]: 1,
    [SpecialItemId.MusicDiscGlacier]: 1,
    [SpecialItemId.MusicDiscAurora]: 1,
    [SpecialItemId.AcaciaBoat]: 2,
    [SpecialItemId.CherryBoat]: 2,
    [SpecialItemId.Bread]: 6,
    [SpecialItemId.Emerald]: 8,
    [SpecialItemId.GoldenApple]: 2,
    [BlockId.BlueIce]: 16,
    [BlockId.Lantern]: 8,
    [BlockId.OakPlanks]: 24,
    [BlockId.OakLog]: 12,
    [BlockId.CraftingTable]: 2,
    [BlockId.Furnace]: 2,
    [BlockId.Bed]: 1,
    [BlockId.HayBale]: 6,
    [BlockId.Bookshelf]: 4,
    [BlockId.Fence]: 16,
    [BlockId.MossyCobblestone]: 12,
    [BlockId.WoolRed]: 8,
    [BlockId.WoolWhite]: 8,
    [BlockId.PackedIceBricks]: 32,
    [BlockId.SnowBricks]: 32,
    [BlockId.PolishedCalciteBricks]: 32,
    [BlockId.ChiseledPackedIce]: 8,
    [BlockId.ChiseledSoulshale]: 4,
    [BlockId.PackedIceStairs]: 16,
    [BlockId.SnowBrickSlab]: 16,
    [BlockId.CalciteWall]: 16,
    [BlockId.BrittleIce]: 12,
    [BlockId.IceCrystal]: 8,
    [BlockId.IcicleDown]: 8,
    [BlockId.Jukebox]: 2,
    [BlockId.Chest]: 2,
    [BlockId.CopperChest]: 1,
    [BlockId.Torch]: 16,
    [BlockId.Glass]: 16,
    [BlockId.SnowBlock]: 16,
    [BlockId.PackedIce]: 16,
    [BlockId.Calcite]: 16,
  };
}

interface ChunkMeshGroup {
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
  emissive: THREE.Mesh | null;
  warmEmissive: THREE.Mesh | null;
  lava: THREE.Mesh | null;
}

const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _daySkyColor = new THREE.Color('#a6d4f2');
const _nightSkyColor = new THREE.Color('#0c1729');
const _caveFogColor = new THREE.Color('#0e2a3b');

export class DeepFreezeEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: GameSnapshot) => void;
  public onOpenCrafting?: () => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private caveLight: THREE.PointLight;
  private lavaLightMain: THREE.PointLight;
  private lavaLightEast: THREE.PointLight;
  private lanternLight: THREE.PointLight;
  private forgeLight: THREE.PointLight;
  private fog: THREE.FogExp2;

  private skyDome: THREE.Mesh;
  private skyUniforms: {
    uSunDir: { value: THREE.Vector3 };
    uDayFactor: { value: number };
    uSunsetFactor: { value: number };
    uTime: { value: number };
  };
  private cloudsGroup: THREE.Group;
  private cloudMat: THREE.MeshStandardMaterial;
  private skySun: THREE.Mesh;
  private skyMoon: THREE.Mesh;
  private snowPoints: THREE.Points;
  private crystalMotes: THREE.Points;
  private highlightMesh: THREE.LineSegments;
  private handGroup: THREE.Group;

  private opaqueMat: THREE.MeshStandardMaterial;
  private transparentMat: THREE.MeshStandardMaterial;
  private emissiveMat: THREE.MeshStandardMaterial;
  private warmEmissiveMat: THREE.MeshStandardMaterial;
  private lavaMat: THREE.MeshStandardMaterial;
  private lavaTex: THREE.CanvasTexture;

  private world = new VoxelWorld();
  private chunkMeshes: Map<string, ChunkMeshGroup> = new Map();
  private dirtyChunks: Set<string> = new Set();
  private worldDeltas: Map<string, BlockId> = new Map();

  private audio = new DeepFreezeAudio();

  private screen: 'title' | 'playing' | 'paused' = 'title';
  private mode: GameMode = 'survival';
  private pointerLocked = false;
  private improvedFog = true;
  private shaderMode: ShaderMode = 'vibrant';
  private weatherMode: WeatherMode = 'snow';
  private timeOfDay = 0.22; // crisp morning light

  // Player state
  private playerPos = new THREE.Vector3(40.5, 25.0, 45.2);
  private playerVel = new THREE.Vector3();
  private yaw = 0; // 0 looks toward -Z
  private pitch = -0.14;
  private onGround = false;
  private flying = false;
  private gliding = false;
  private bobPhase = 0;
  private lastSpaceTime = 0;
  private health = 20;
  private readonly maxHealth = 20;
  private hunger = 20;
  private readonly maxHunger = 20;
  private hungerDrainTimer = 0;
  private regenTimer = 0;
  private xp = 0;
  private xpLevel = 1;
  private f3Open = false;
  private frost = 0; // 0..100
  private damageFlash = 0;
  private stepTimer = 0;
  private handSwing = 0;
  private invulnTimer = 0;

  // Brittle ice tracking
  private brittleTimers: Map<string, number> = new Map();
  private standingOnBrittle = false;

  // Entities
  private mobs: FrostbiteMob[] = [];
  private nextMobId = 1;
  private villagers: VillagerMob[] = [];
  private ironGolem: IronGolemMob | null = null;
  private animals: AnimalMob[] = [];
  private boats: BoatEntity[] = [];
  private nextBoatId = 1;
  private ridingBoat: BoatEntity | null = null;
  private projectiles: ProjectileEntity[] = [];
  private fallingIcicles: FallingIcicle[] = [];
  private particles: Particle[] = [];
  private noteParticles: NoteParticle[] = [];
  private noteSpawnTimer = 0;

  // Inventory
  private selectedSlot = 0;
  private hotbar: (InventorySlot | null)[] = DEFAULT_HOTBAR.map((s) => (s ? { ...s } : null));
  private inventory: Record<number, number> = createDefaultInventory();

  // Jukebox Playlist state (26.4 mechanic)
  private playlistTracks: MusicTrackId[] = ['flurry', 'glacier', 'aurora'];
  private playlistIndex = 0;
  private jukeboxPos: THREE.Vector3 | null = null;
  private jukeboxPlaylistActive = false;

  // Loot chests already opened
  private openedChests: Set<string> = new Set();

  // Input
  private keys: Record<string, boolean> = {};
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;

  // Targeted voxel
  private targetHit: { x: number; y: number; z: number; nx: number; ny: number; nz: number; dist: number } | null = null;

  // Loop & UI throttle
  private frameId = 0;
  private lastFrameTime = performance.now();
  private disposed = false;
  private lastSnapTime = 0;
  private panoramaAngle = 0;
  private toastMsg: string | null = null;
  private toastTimer = 0;
  private autoSaveTimer = 0;

  constructor(container: HTMLElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;

    // 1. Detect software WebGL strictly from renderer string (never UA)
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer setup (ACESFilmic + SRGB + PCFSoftShadowMap on GPU)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Environment Map (RoomEnvironment), Fog & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9ecdf0');
    this.fog = new THREE.FogExp2('#a8d4f2', 0.0085);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.1, 280);
    this.camera.rotation.order = 'YXZ';
    this.camera.up.set(0, 1, 0);

    // 4. Lighting Rig (warm directional sun key + cool sky hemisphere fill + dynamic flickering lights)
    this.hemiLight = new THREE.HemisphereLight(0xd9efff, 0x3b4f66, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d6, 1.95);
    this.sunLight.position.set(58, 74, 42);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.left = -48;
      this.sunLight.shadow.camera.right = 48;
      this.sunLight.shadow.camera.top = 48;
      this.sunLight.shadow.camera.bottom = -48;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 165;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);

    // Subtle cool cyan fill inside the Ice Cave chamber
    const caveFill = new THREE.PointLight(0x52e0ff, 2.3, 36, 1.2);
    caveFill.position.set(40, 14.5, 24);
    this.scene.add(caveFill);

    // Warm orange lavafall lights (dramatic fire-on-ice contrast from Image 1!)
    this.lavaLightMain = new THREE.PointLight(0xff6b1a, 3.8, 28, 1.3);
    this.lavaLightMain.position.set(41.5, 12.0, 17.0);
    this.scene.add(this.lavaLightMain);

    this.lavaLightEast = new THREE.PointLight(0xff6b1a, 2.8, 22, 1.3);
    this.lavaLightEast.position.set(50.8, 12.0, 19.5);
    this.scene.add(this.lavaLightEast);

    // Warm amber lantern glow by the Jukebox + Chest ledge (Image 2!)
    this.lanternLight = new THREE.PointLight(0xffaa38, 2.6, 18, 1.3);
    this.lanternLight.position.set(32.5, 14.5, 30.0);
    this.scene.add(this.lanternLight);

    // Warm Village square & Blacksmith lava forge lights
    const villageLight = new THREE.PointLight(0xffbe66, 2.4, 24, 1.2);
    villageLight.position.set(22.0, 27.5, 56.0);
    this.scene.add(villageLight);

    this.forgeLight = new THREE.PointLight(0xff7722, 2.8, 14, 1.3);
    this.forgeLight.position.set(16.0, 26.2, 49.5);
    this.scene.add(this.forgeLight);

    // Subtle teal glow inside the Ancient City ruin
    const cityFill = new THREE.PointLight(0x2cd8eb, 1.8, 24, 1.2);
    cityFill.position.set(22, 8.5, 23.5);
    this.scene.add(cityFill);

    // Player lantern/torch dynamic light
    this.caveLight = new THREE.PointLight(0xffb45c, 0, 11, 1.4);
    this.scene.add(this.caveLight);

    // 5. Atlas & Enhanced Shader-Grade PBR Materials
    const atlas = getAtlasBundle(this.renderer);
    this.lavaTex = getLavaTexture(this.renderer);
    this.opaqueMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.05,
      envMapIntensity: 1.2,
    });
    this.transparentMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      roughness: 0.08,
      metalness: 0.12,
      envMapIntensity: 1.55,
      side: THREE.DoubleSide,
    });
    this.emissiveMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      emissive: new THREE.Color('#47dcff'),
      emissiveIntensity: 0.82,
      roughness: 0.14,
      side: THREE.DoubleSide,
    });
    this.warmEmissiveMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      emissive: new THREE.Color('#ffaa33'),
      emissiveIntensity: 1.22,
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    this.lavaMat = new THREE.MeshStandardMaterial({
      map: this.lavaTex,
      vertexColors: true,
      emissive: new THREE.Color('#ff5e00'),
      emissiveMap: this.lavaTex,
      emissiveIntensity: 1.32,
      roughness: 0.28,
      side: THREE.DoubleSide,
    });

    // 5b. Post-Processing Bloom Shader Pipeline (bypassed on software WebGL)
    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.28, 0.45, 0.86);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // 5c. Custom GLSL Atmospheric Sky Dome (gradient scattering + sunset glow + starfield)
    this.skyUniforms = {
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
      uDayFactor: { value: 1.0 },
      uSunsetFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    };
    this.skyDome = this.buildSkyDome();
    this.scene.add(this.skyDome);

    // 5d. Volumetric drifting Minecraft blocky clouds layer
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      roughness: 0.95,
      metalness: 0.0,
      fog: true,
    });
    this.cloudsGroup = this.buildBlockyClouds();
    this.scene.add(this.cloudsGroup);

    // 6. Distant Mountain Horizon Ring (natural outdoor perimeter, never void!)
    this.buildHorizonMountains();

    // 7. Celestial Sun & Moon (properly occluded below horizon, matching 26.4 skybox tweaks)
    this.skySun = new THREE.Mesh(
      new THREE.BoxGeometry(6, 6, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0, fog: false }),
    );
    this.skyMoon = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 4.5, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xd9ecff, fog: false }),
    );
    this.scene.add(this.skySun, this.skyMoon);

    // 8. Snowfall & Cave Crystal Mote particles
    this.snowPoints = this.createSnowSystem();
    this.crystalMotes = this.createCrystalMotes();
    this.scene.add(this.snowPoints, this.crystalMotes);

    // 9. Block selection wireframe highlight
    const hlEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
    this.highlightMesh = new THREE.LineSegments(
      hlEdges,
      new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.78 }),
    );
    this.highlightMesh.visible = false;
    this.scene.add(this.highlightMesh);

    // 10. Subtle first-person right-hand item anchor
    this.handGroup = this.createFirstPersonHand();
    this.camera.add(this.handGroup);
    this.scene.add(this.camera);

    // 11. Generate World & load saved deltas
    this.world.generate();
    this.loadSave();
    this.rebuildAllChunks();
    this.spawnInitialMobs();
    this.spawnInitialBoats();
    this.spawnVillageNpcs();
    this.spawnAnimals();

    // Pre-hook Jukebox auto-playlist callback
    this.audio.onTrackEnd = () => {
      if (this.jukeboxPlaylistActive) {
        this.playlistIndex = (this.playlistIndex + 1) % this.playlistTracks.length;
        const nextId = this.playlistTracks[this.playlistIndex];
        this.audio.startTrack(nextId);
        const track = MUSIC_TRACKS.find((t) => t.id === nextId);
        this.showToast(`Playlist: Now playing "${track?.title ?? nextId}"`);
      } else {
        this.audio.stopMusic();
      }
      this.emitSnapshot(true);
    };

    // 12. Warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 13. Bind events & start loop
    this.bindEvents();
    this.updateSkyAndFog();
    this.emitSnapshot(true);
    this.scheduleNextFrame();
  }

  private buildHorizonMountains() {
    const grp = new THREE.Group();
    const peakCount = 24;
    const peakGeo = new THREE.ConeGeometry(20, 38, 6);
    const matSnow = new THREE.MeshStandardMaterial({ color: 0xdcebf7, roughness: 0.92 });
    const matRock = new THREE.MeshStandardMaterial({ color: 0x6b829c, roughness: 0.95 });

    for (let i = 0; i < peakCount; i++) {
      const a = (i / peakCount) * Math.PI * 2;
      const dist = 74 + (i % 3) * 14;
      const hScale = 0.7 + ((i * 37) % 10) * 0.1;
      const mesh = new THREE.Mesh(peakGeo, i % 2 === 0 ? matSnow : matRock);
      mesh.position.set(
        WORLD_X * 0.5 + Math.cos(a) * dist,
        14 + hScale * 10,
        WORLD_Z * 0.5 + Math.sin(a) * dist,
      );
      mesh.scale.set(1.15, hScale, 1.15);
      mesh.rotation.y = a;
      grp.add(mesh);
    }
    // Outer glacial snow skirt plane so there is never an edge drop-off
    const skirt = new THREE.Mesh(
      new THREE.RingGeometry(46, 150, 32),
      new THREE.MeshStandardMaterial({ color: 0xb7d0e6, roughness: 0.95 }),
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.set(WORLD_X * 0.5, 21.6, WORLD_Z * 0.5);
    grp.add(skirt);

    this.scene.add(grp);
  }

  private buildSkyDome(): THREE.Mesh {
    const geo = new THREE.SphereGeometry(175, 32, 24);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform float uDayFactor;
        uniform float uSunsetFactor;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 dayZenith = vec3(0.20, 0.49, 0.89);
          vec3 dayHorizon = vec3(0.76, 0.89, 0.98);
          vec3 sunsetHorizon = vec3(1.00, 0.56, 0.28);
          vec3 nightZenith = vec3(0.02, 0.04, 0.11);
          vec3 nightHorizon = vec3(0.07, 0.12, 0.23);

          vec3 zenith = mix(nightZenith, dayZenith, uDayFactor);
          vec3 horizon = mix(nightHorizon, dayHorizon, uDayFactor);
          horizon = mix(horizon, sunsetHorizon, uSunsetFactor * 0.78);

          vec3 col = mix(horizon, zenith, pow(h, 0.55));

          // Solar scattering halo
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          vec3 sunTint = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.62, 0.25), uSunsetFactor);
          float halo = pow(sunDot, 16.0) * (0.28 + uSunsetFactor * 0.32) * (0.25 + uDayFactor * 0.75);
          float disc = smoothstep(0.9965, 0.9985, sunDot) * smoothstep(-0.02, 0.06, dir.y) * step(-0.02, uSunDir.y);
          col += sunTint * (halo + disc * 1.4);

          // Procedural twinkling night stars
          if (uDayFactor < 0.75 && dir.y > 0.05) {
            vec2 starUv = floor(dir.xz / (dir.y + 0.15) * 95.0);
            float n = hash21(starUv);
            if (n > 0.992) {
              float twinkle = 0.6 + 0.4 * sin(uTime * 2.8 + n * 180.0);
              float starAlpha = (1.0 - smoothstep(0.15, 0.75, uDayFactor)) * smoothstep(0.05, 0.28, dir.y);
              col += vec3(0.86, 0.93, 1.0) * starAlpha * twinkle;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(WORLD_X * 0.5, 22, WORLD_Z * 0.5);
    mesh.renderOrder = -10;
    return mesh;
  }

  private buildBlockyClouds(): THREE.Group {
    const grp = new THREE.Group();
    const shapes: [number, number, number, number, number][] = [
      [14, 44.5, 16, 12, 6],
      [34, 45.2, 24, 15, 7],
      [58, 44.8, 12, 11, 5],
      [18, 45.5, 48, 14, 8],
      [48, 44.6, 52, 16, 6],
      [68, 45.4, 44, 10, 9],
      [26, 44.8, 70, 13, 6],
      [62, 45.0, 68, 14, 7],
    ];
    for (const [cx, cy, cz, w, d] of shapes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d), this.cloudMat);
      m.position.set(cx, cy, cz);
      grp.add(m);
    }
    return grp;
  }

  private createSnowSystem(): THREE.Points {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random() * WORLD_X;
      pos[i * 3 + 1] = 22 + Math.random() * 24;
      pos[i * 3 + 2] = Math.random() * WORLD_Z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xf4faff, size: 0.24, transparent: true, opacity: 0.78 }),
    );
  }

  private createCrystalMotes(): THREE.Points {
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = 24 + Math.random() * 32;
      pos[i * 3 + 1] = 6 + Math.random() * 14;
      pos[i * 3 + 2] = 14 + Math.random() * 22;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.22, transparent: true, opacity: 0.85 }),
    );
  }

  private createFirstPersonHand(): THREE.Group {
    const g = new THREE.Group();
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.26, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x7ec5f2, roughness: 0.28, metalness: 0.1 }),
    );
    block.position.set(0.42, -0.34, -0.62);
    block.rotation.set(0.22, 0.65, 0.1);
    g.add(block);
    return g;
  }

  private updateHandVisual() {
    const slot = this.hotbar[this.selectedSlot];
    const mesh = this.handGroup.children[0] as THREE.Mesh;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!slot) {
      mesh.visible = true;
      mat.color.set('#d9b193'); // bare hand
      mesh.scale.set(0.65, 0.65, 1.4);
      return;
    }
    mesh.visible = true;
    if (isBlockId(slot.id)) {
      const def = BLOCK_DEFS[slot.id];
      mat.color.set(def.emissive ?? (def.id === BlockId.SnowBricks || def.id === BlockId.Calcite || def.id === BlockId.PolishedCalciteBricks ? '#e5ecf2' : def.id === BlockId.ChiseledSoulshale ? '#2e6f7b' : def.id === BlockId.Torch ? '#ffaa3b' : '#7ec5f2'));
      mesh.scale.set(1, 1, 1);
    } else {
      const item = SPECIAL_ITEMS[slot.id as SpecialItemId];
      mat.color.set(item?.accentColor ?? '#38bdf8');
      mesh.scale.set(0.48, 1.25, 0.48);
    }
  }

  private spawnInitialMobs() {
    this.mobs.forEach((m) => {
      this.scene.remove(m.group);
      disposeFrostbite(m);
    });
    this.mobs = [];

    // Spawn 2 Frostbites patrolling inside the Ice Cave near the Brittle Ice bridge!
    this.spawnFrostbite(40.5, 13.0, 23.5); // Safely standing on Brittle Ice!
    this.spawnFrostbite(46.5, 11.0, 27.5);
    // Spawn 1 in the Ancient City ruin
    this.spawnFrostbite(24.5, 5.0, 21.5);
    // Spawn 2 patrolling snowy surface ridge
    const sy1 = this.world.heightMap[49 * WORLD_X + 51] + 1;
    const sy2 = this.world.heightMap[32 * WORLD_X + 27] + 1;
    this.spawnFrostbite(51.5, sy1, 49.5);
    this.spawnFrostbite(27.5, sy2, 32.5);
  }

  private spawnFrostbite(x: number, y: number, z: number) {
    const mob = createFrostbiteMesh(this.nextMobId++, x, y, z);
    this.scene.add(mob.group);
    this.mobs.push(mob);
  }

  private spawnInitialBoats() {
    this.ridingBoat = null;
    this.boats.forEach((b) => {
      this.scene.remove(b.group);
      disposeBoat(b);
    });
    this.boats = [];

    // Rideable Acacia (orange) Ice Boat parked on the Blue Ice Racing Track
    this.spawnBoat('acacia', 38.5, 13.0, 23.0, false);
    // Scenic Cherry (pink) Ice Boat with cute Panda passenger cruising the track (Image 1!)
    this.spawnBoat('cherry', 46.5, 13.0, 23.0, true);
  }

  private spawnVillageNpcs() {
    this.villagers.forEach((v) => {
      this.scene.remove(v.group);
      disposeGroupMeshes(v.group);
    });
    this.villagers = [];
    if (this.ironGolem) {
      this.scene.remove(this.ironGolem.group);
      disposeGroupMeshes(this.ironGolem.group);
      this.ironGolem = null;
    }

    const specs: [VillagerProfession, number, number][] = [
      ['farmer', 21.5, 52.5],
      ['blacksmith', 15.5, 51.5],
      ['librarian', 27.5, 54.5],
      ['cleric', 26.5, 58.0],
    ];
    specs.forEach(([prof, vx, vz], idx) => {
      const v = createVillagerMesh(idx + 1, prof, vx, 25.0, vz);
      this.scene.add(v.group);
      this.villagers.push(v);
    });

    // Iron Golem guardian patrolling the Village Well!
    this.ironGolem = createIronGolemMesh(22.5, 25.0, 56.5);
    this.scene.add(this.ironGolem.group);
  }

  private spawnAnimals() {
    this.animals.forEach((a) => {
      this.scene.remove(a.group);
      disposeGroupMeshes(a.group);
    });
    this.animals = [];

    const specs: [AnimalKind, number, number][] = [
      ['sheep', 19.5, 59.5],
      ['sheep', 24.5, 62.5],
      ['sheep', 12.5, 55.5],
      ['pig', 29.5, 61.5],
      ['pig', 18.5, 48.0],
    ];
    for (const [kind, ax, az] of specs) {
      const animal = createAnimalMesh(kind, ax, 25.0, az);
      this.scene.add(animal.group);
      this.animals.push(animal);
    }
  }

  private awardXp(amount: number) {
    this.xp += amount;
    let leveled = false;
    while (this.xp >= 100) {
      this.xp -= 100;
      this.xpLevel += 1;
      leveled = true;
    }
    if (leveled) {
      this.audio.playXp();
      this.showToast(`Level Up! Experience Level ${this.xpLevel}`);
    }
  }

  private spawnBoat(variant: BoatVariant, x: number, y: number, z: number, withPanda = false): BoatEntity {
    const boat = createIceBoat(this.nextBoatId++, variant, x, y, z, withPanda);
    boat.yaw = withPanda ? Math.PI / 2 : -Math.PI / 2;
    boat.group.rotation.y = boat.yaw;
    this.scene.add(boat.group);
    this.boats.push(boat);
    return boat;
  }

  public exitBoat() {
    if (!this.ridingBoat) return;
    const boat = this.ridingBoat;
    this.ridingBoat = null;
    this.playerPos.set(boat.pos.x, boat.pos.y + 0.55, boat.pos.z);
    this.playerVel.set(0, 3.2, 0);
    this.showToast('Exited Ice Boat');
    this.emitSnapshot(true);
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private markChunkDirtyAt(wx: number, wz: number) {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const lx = wx - cx * CHUNK_SIZE;
    const lz = wz - cz * CHUNK_SIZE;
    const add = (ax: number, az: number) => {
      if (ax >= 0 && ax < CHUNKS_X && az >= 0 && az < CHUNKS_Z) {
        this.dirtyChunks.add(this.chunkKey(ax, az));
      }
    };
    add(cx, cz);
    if (lx === 0) add(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) add(cx + 1, cz);
    if (lz === 0) add(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) add(cx, cz + 1);
  }

  private rebuildChunk(cx: number, cz: number) {
    const key = this.chunkKey(cx, cz);
    const prev = this.chunkMeshes.get(key);
    if (prev) {
      if (prev.opaque) { this.scene.remove(prev.opaque); prev.opaque.geometry.dispose(); }
      if (prev.transparent) { this.scene.remove(prev.transparent); prev.transparent.geometry.dispose(); }
      if (prev.emissive) { this.scene.remove(prev.emissive); prev.emissive.geometry.dispose(); }
      if (prev.warmEmissive) { this.scene.remove(prev.warmEmissive); prev.warmEmissive.geometry.dispose(); }
      if (prev.lava) { this.scene.remove(prev.lava); prev.lava.geometry.dispose(); }
    }

    const built = buildChunkGeometry(this.world, cx, cz);
    const group: ChunkMeshGroup = {
      opaque: null,
      transparent: null,
      emissive: null,
      warmEmissive: null,
      lava: null,
    };

    if (built.opaque) {
      const m = new THREE.Mesh(built.opaque, this.opaqueMat);
      m.castShadow = !this.isSoftwareGl;
      m.receiveShadow = !this.isSoftwareGl;
      this.scene.add(m);
      group.opaque = m;
    }
    if (built.transparent) {
      const m = new THREE.Mesh(built.transparent, this.transparentMat);
      m.renderOrder = 2;
      this.scene.add(m);
      group.transparent = m;
    }
    if (built.emissive) {
      const m = new THREE.Mesh(built.emissive, this.emissiveMat);
      m.renderOrder = 3;
      this.scene.add(m);
      group.emissive = m;
    }
    if (built.warmEmissive) {
      const m = new THREE.Mesh(built.warmEmissive, this.warmEmissiveMat);
      m.renderOrder = 3;
      this.scene.add(m);
      group.warmEmissive = m;
    }
    if (built.lava) {
      const m = new THREE.Mesh(built.lava, this.lavaMat);
      m.renderOrder = 2;
      this.scene.add(m);
      group.lava = m;
    }
    this.chunkMeshes.set(key, group);
  }

  private rebuildAllChunks() {
    for (let cz = 0; cz < CHUNKS_Z; cz++) {
      for (let cx = 0; cx < CHUNKS_X; cx++) {
        this.rebuildChunk(cx, cz);
      }
    }
    this.dirtyChunks.clear();
  }

  // --- Public UI Controls ---
  public startGame(mode?: GameMode) {
    this.audio.unlock();
    if (mode) this.mode = mode;
    this.screen = 'playing';
    this.flying = this.mode === 'creative' && this.flying;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.updateHandVisual();
    this.requestLock();
    this.emitSnapshot(true);
  }

  public resumeGame() {
    this.audio.unlock();
    this.screen = 'playing';
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.requestLock();
    this.emitSnapshot(true);
  }

  public pauseGame() {
    this.screen = 'paused';
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.saveState();
    this.emitSnapshot(true);
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'survival') this.flying = false;
    this.showToast(`Switched to ${mode === 'creative' ? 'Creative' : 'Survival'} Mode`);
    this.emitSnapshot(true);
  }

  public selectSlot(idx: number) {
    this.selectedSlot = Math.max(0, Math.min(8, idx));
    this.updateHandVisual();
    this.emitSnapshot(true);
  }

  public toggleMute() {
    this.audio.setMuted(!this.audio.isMuted());
    this.emitSnapshot(true);
  }

  public toggleImprovedFog() {
    this.improvedFog = !this.improvedFog;
    this.updateSkyAndFog();
    this.showToast(this.improvedFog ? 'Improved Sky-Blended Fog: On' : 'Classic Fog: On');
    this.emitSnapshot(true);
  }

  public cycleShaderMode() {
    const order: ShaderMode[] = ['off', 'vibrant', 'ultra'];
    const idx = order.indexOf(this.shaderMode);
    this.shaderMode = order[(idx + 1) % order.length];
    if (this.bloomPass) {
      this.bloomPass.strength = this.shaderMode === 'ultra' ? 0.44 : this.shaderMode === 'vibrant' ? 0.28 : 0.0;
    }
    this.renderer.toneMappingExposure = this.shaderMode === 'ultra' ? 1.24 : this.shaderMode === 'vibrant' ? 1.16 : 1.02;
    this.updateSkyAndFog();
    const label = this.shaderMode === 'off' ? 'Off' : this.shaderMode === 'vibrant' ? 'Vibrant' : 'Ultra';
    this.showToast(`Shaders: ${label}`);
    this.emitSnapshot(true);
  }

  public cycleWeatherMode() {
    const order: WeatherMode[] = ['clear', 'snow', 'blizzard'];
    const idx = order.indexOf(this.weatherMode);
    this.weatherMode = order[(idx + 1) % order.length];
    this.snowPoints.visible = this.weatherMode !== 'clear';
    const mat = this.snowPoints.material as THREE.PointsMaterial;
    mat.opacity = this.weatherMode === 'blizzard' ? 0.96 : 0.78;
    mat.size = this.weatherMode === 'blizzard' ? 0.34 : 0.24;
    this.updateSkyAndFog();
    const label = this.weatherMode === 'clear' ? 'Clear' : this.weatherMode === 'snow' ? 'Snow' : 'Blizzard';
    this.showToast(`Weather: ${label}`);
    this.emitSnapshot(true);
  }

  public setTimeOfDay(t: number) {
    this.timeOfDay = ((t % 1) + 1) % 1;
    this.updateSkyAndFog();
    this.emitSnapshot(true);
  }

  public teleportTo(spotId: string) {
    const spot = TELEPORT_SPOTS.find((s) => s.id === spotId);
    if (!spot) return;
    this.ridingBoat = null;
    this.playerPos.set(spot.x, spot.y, spot.z);
    this.playerVel.set(0, 0, 0);
    this.yaw = spot.yaw;
    this.pitch = spot.pitch;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.frost = spot.id === 'ice-cave' ? 14 : 0;
    this.screen = 'playing';
    this.showToast(`Teleported to ${spot.name}`);
    this.updateSkyAndFog();
    this.requestLock();
    this.emitSnapshot(true);
  }

  public resetWorld() {
    localStorage.removeItem(SAVE_KEY);
    this.worldDeltas.clear();
    this.openedChests.clear();
    this.brittleTimers.clear();
    this.world.generate();
    this.rebuildAllChunks();
    this.spawnInitialMobs();
    this.spawnInitialBoats();
    this.spawnVillageNpcs();
    this.spawnAnimals();
    this.hotbar = DEFAULT_HOTBAR.map((s) => (s ? { ...s } : null));
    this.inventory = createDefaultInventory();
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.xp = 0;
    this.xpLevel = 1;
    this.frost = 0;
    this.playerPos.set(40.5, 25.0, 45.2);
    this.yaw = 0;
    this.pitch = -0.14;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.audio.stopMusic();
    this.jukeboxPlaylistActive = false;
    this.showToast('World reset to fresh Deep Freeze seed');
    this.emitSnapshot(true);
  }

  public equipItemToHotbar(id: AnyItemId, slotIndex?: number) {
    const target = slotIndex ?? this.selectedSlot;
    // In creative ensure item exists
    if (this.mode === 'creative') {
      this.inventory[id] = Math.max(this.inventory[id] ?? 0, isBlockId(id) ? 64 : 16);
    }
    const count = this.inventory[id] ?? 0;
    if (count <= 0) return;
    this.hotbar[target] = { id, count };
    this.selectedSlot = target;
    this.updateHandVisual();
    this.emitSnapshot(true);
  }

  public craftRecipe(recipeId: string): boolean {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    if (this.mode !== 'creative') {
      for (const ing of recipe.ingredients) {
        if ((this.inventory[ing.id] ?? 0) < ing.count) {
          this.showToast(`Missing ${getItemName(ing.id)}`);
          return false;
        }
      }
      for (const ing of recipe.ingredients) {
        this.inventory[ing.id] = Math.max(0, (this.inventory[ing.id] ?? 0) - ing.count);
      }
    }
    this.addItemToInventory(recipe.output.id, recipe.output.count);
    this.audio.playCraft();
    this.showToast(`Crafted ${recipe.output.count}x ${getItemName(recipe.output.id)}`);
    this.emitSnapshot(true);
    return true;
  }

  public toggleJukebox(trackId?: MusicTrackId) {
    this.audio.unlock();
    if (trackId) {
      const idx = this.playlistTracks.indexOf(trackId);
      if (idx >= 0) this.playlistIndex = idx;
      this.audio.startTrack(trackId);
      const t = MUSIC_TRACKS.find((m) => m.id === trackId);
      this.showToast(`Playing "${t?.title ?? trackId}"`);
    } else if (this.audio.isPlaying) {
      if (this.jukeboxPlaylistActive) {
        this.playlistIndex = (this.playlistIndex + 1) % this.playlistTracks.length;
        const nextId = this.playlistTracks[this.playlistIndex];
        this.audio.startTrack(nextId);
        const t = MUSIC_TRACKS.find((m) => m.id === nextId);
        this.showToast(`Next in playlist: "${t?.title ?? nextId}"`);
      } else {
        this.audio.stopMusic();
        this.showToast('Jukebox stopped');
      }
    } else {
      const nextId = this.playlistTracks[this.playlistIndex];
      this.audio.startTrack(nextId);
      const t = MUSIC_TRACKS.find((m) => m.id === nextId);
      this.showToast(
        this.jukeboxPlaylistActive
          ? `Jukebox Playlist: "${t?.title ?? nextId}" (${this.playlistTracks.length} discs)`
          : `Now playing: "${t?.title ?? nextId}"`,
      );
    }
    this.emitSnapshot(true);
  }

  public stopJukebox() {
    this.audio.stopMusic();
    this.showToast('Jukebox stopped');
    this.emitSnapshot(true);
  }

  public requestLock() {
    try {
      const canvas = this.renderer.domElement;
      if (canvas.requestPointerLock) {
        const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag-to-look stays active seamlessly
    }
  }

  private showToast(msg: string) {
    this.toastMsg = msg;
    this.toastTimer = 2.8;
  }

  private addItemToInventory(id: AnyItemId, count: number) {
    this.inventory[id] = (this.inventory[id] ?? 0) + count;
    // Sync count in existing hotbar slot
    for (let i = 0; i < this.hotbar.length; i++) {
      if (this.hotbar[i]?.id === id) {
        this.hotbar[i] = { id, count: this.inventory[id] };
        return;
      }
    }
    // Otherwise fill first empty slot
    const emptyIdx = this.hotbar.findIndex((s) => s === null);
    if (emptyIdx >= 0) {
      this.hotbar[emptyIdx] = { id, count: this.inventory[id] };
    }
  }

  private consumeSelectedItem() {
    if (this.mode === 'creative') return;
    const slot = this.hotbar[this.selectedSlot];
    if (!slot) return;
    const next = Math.max(0, (this.inventory[slot.id] ?? 1) - 1);
    this.inventory[slot.id] = next;
    if (next <= 0) {
      this.hotbar[this.selectedSlot] = null;
      this.updateHandVisual();
    } else {
      this.hotbar[this.selectedSlot] = { id: slot.id, count: next };
    }
  }

  // --- World Block Editing with 26.4 Mechanics ---
  private setWorldBlock(x: number, y: number, z: number, id: BlockId) {
    if (!this.world.inBounds(x, y, z)) return;
    this.world.set(x, y, z, id);
    this.worldDeltas.set(`${x},${y},${z}`, id);
    this.markChunkDirtyAt(x, z);
  }

  private handleBlockBreak(x: number, y: number, z: number) {
    const id = this.world.get(x, y, z);
    if (id === BlockId.Air || id === BlockId.Bedrock) return;
    const def = BLOCK_DEFS[id];
    const activeTool = this.hotbar[this.selectedSlot]?.id;
    const hasSilkTouch = activeTool === SpecialItemId.SilkTouchPickaxe || this.mode === 'creative';

    this.audio.playBlock(def.sound, 'break');
    this.spawnBlockParticles(x + 0.5, y + 0.5, z + 0.5, id, 10);

    // Clear block
    this.setWorldBlock(x, y, z, BlockId.Air);

    // Harvest drop rules (Silk Touch for Brittle Ice!)
    if (this.mode === 'survival') {
      if (id === BlockId.BrittleIce) {
        if (hasSilkTouch) {
          this.addItemToInventory(BlockId.BrittleIce, 1);
          this.showToast('Harvested Brittle Ice with Silk Touch');
        } else {
          this.showToast('Brittle Ice shattered! Use Silk Touch Pickaxe');
        }
      } else if (id === BlockId.IceCrystal) {
        this.addItemToInventory(BlockId.IceCrystal, 1);
      } else if (id === BlockId.Wheat) {
        this.addItemToInventory(SpecialItemId.Bread, 1);
        this.awardXp(8);
        this.showToast('Harvested Wheat -> +1 Bread!');
      } else {
        this.addItemToInventory(id, 1);
      }
      this.awardXp(id === BlockId.IceCrystal || id === BlockId.BrittleIce ? 12 : 4);
    }

    // Check if an Ice Crystal above loses support -> breaks!
    const above = this.world.get(x, y + 1, z);
    if (above === BlockId.IceCrystal || above === BlockId.IcicleUp || above === BlockId.Torch) {
      this.audio.playBlock(BLOCK_DEFS[above].sound, 'break');
      this.spawnBlockParticles(x + 0.5, y + 1.5, z + 0.5, above, 8);
      this.setWorldBlock(x, y + 1, z, BlockId.Air);
      if (this.mode === 'survival') this.addItemToInventory(above, 1);
    }

    // Check if a hanging Icicle below loses ceiling support -> falls!
    const below = this.world.get(x, y - 1, z);
    if (below === BlockId.IcicleDown) {
      this.triggerIcicleFall(x, y - 1, z, 0.05);
    }

    this.emitSnapshot(true);
  }

  private handleBlockPlaceOrUse(hx: number, hy: number, hz: number, nx: number, ny: number, nz: number) {
    const targetId = this.world.get(hx, hy, hz);
    const activeSlot = this.hotbar[this.selectedSlot];

    // 1. Interact with Jukebox (26.4 Jukebox + Chest Playlist!)
    if (targetId === BlockId.Jukebox) {
      const aboveId = this.world.get(hx, hy + 1, hz);
      this.jukeboxPos = new THREE.Vector3(hx, hy, hz);
      this.jukeboxPlaylistActive = aboveId === BlockId.Chest || aboveId === BlockId.CopperChest;
      const heldDisc =
        activeSlot && !isBlockId(activeSlot.id)
          ? SPECIAL_ITEMS[activeSlot.id as SpecialItemId]?.discTrackId
          : undefined;
      this.toggleJukebox(heldDisc);
      return;
    }

    // 1b. Interact with Village Bell
    if (targetId === BlockId.Bell) {
      this.audio.playBell();
      this.showToast('Dong! Village Bell rang across the valley');
      this.emitSnapshot(true);
      return;
    }

    // 1c. Interact with Red Bed (sleep to morning!)
    if (targetId === BlockId.Bed) {
      this.timeOfDay = 0.22;
      this.health = this.maxHealth;
      this.hunger = this.maxHunger;
      this.frost = 0;
      this.audio.playHealWarm();
      this.updateSkyAndFog();
      this.showToast('Slept through the night! Hearts & Hunger restored');
      this.emitSnapshot(true);
      return;
    }

    // 1d. Interact with Crafting Table
    if (targetId === BlockId.CraftingTable) {
      this.onOpenCrafting?.();
      return;
    }

    // 2. Interact with Loot Chests (claim Ancient City / Village / Shrine treasures!)
    if (targetId === BlockId.Chest || targetId === BlockId.CopperChest) {
      const key = `${hx},${hy},${hz}`;
      if (!this.openedChests.has(key)) {
        this.openedChests.add(key);
        this.audio.playCraft();
        this.awardXp(25);
        if (hy <= 12) {
          // Ancient City Loot Chest!
          this.addItemToInventory(BlockId.ChiseledSoulshale, 6);
          this.addItemToInventory(SpecialItemId.PotionOfFreezing, 3);
          this.addItemToInventory(SpecialItemId.ArrowOfFreezing, 12);
          this.addItemToInventory(SpecialItemId.MusicDiscAurora, 1);
          this.addItemToInventory(SpecialItemId.Emerald, 4);
          this.showToast('Looted Ancient City Chest: Chiseled Soulshale + Emeralds!');
        } else if (hx >= 8 && hx <= 34 && hz >= 45 && hz <= 69) {
          // Authentic Village Chest!
          this.addItemToInventory(SpecialItemId.Emerald, 5);
          this.addItemToInventory(SpecialItemId.Bread, 6);
          this.addItemToInventory(SpecialItemId.GoldenApple, 1);
          this.addItemToInventory(BlockId.Lantern, 4);
          this.showToast('Looted Village Chest: 5 Emeralds, 6 Bread & Golden Apple!');
        } else {
          this.addItemToInventory(SpecialItemId.IceBall, 8);
          this.addItemToInventory(SpecialItemId.Emerald, 2);
          this.addItemToInventory(SpecialItemId.MusicDiscFlurry, 1);
          this.addItemToInventory(SpecialItemId.MusicDiscGlacier, 1);
          this.showToast('Looted Chest: Discs, Emeralds & Ice Balls!');
        }
        this.emitSnapshot(true);
        return;
      }
    }

    // 3. Special Item Actions (Ice Boat placement, Ice Ball, Potion of Freezing, Arrow of Freezing, Hearth Elixir)
    if (activeSlot && !isBlockId(activeSlot.id)) {
      if (activeSlot.id === SpecialItemId.AcaciaBoat || activeSlot.id === SpecialItemId.CherryBoat) {
        const variant: BoatVariant = activeSlot.id === SpecialItemId.CherryBoat ? 'cherry' : 'acacia';
        const px = hx + nx + 0.5;
        const py = hy + ny;
        const pz = hz + nz + 0.5;
        if (this.world.inBounds(Math.floor(px), Math.floor(py), Math.floor(pz))) {
          const placed = this.spawnBoat(variant, px, py, pz, false);
          placed.yaw = this.yaw;
          placed.group.rotation.y = this.yaw;
          this.audio.playBlock('wood', 'place');
          this.consumeSelectedItem();
          this.handSwing = 1.0;
          this.showToast(`Placed ${variant === 'cherry' ? 'Cherry' : 'Acacia'} Ice Boat! Right-click to ride.`);
          this.emitSnapshot(true);
        }
        return;
      }
      this.useSpecialItem(activeSlot.id as SpecialItemId);
      return;
    }

    // 4. Place Block
    if (!activeSlot || !isBlockId(activeSlot.id)) return;
    const px = hx + nx;
    const py = hy + ny;
    const pz = hz + nz;
    if (!this.world.inBounds(px, py, pz)) return;
    if (this.world.get(px, py, pz) !== BlockId.Air) return;

    const placeId = activeSlot.id;
    const placeDef = BLOCK_DEFS[placeId];

    // Prevent trapping player inside solid placed block
    if (placeDef.solid) {
      const minX = this.playerPos.x - 0.3;
      const maxX = this.playerPos.x + 0.3;
      const minY = this.playerPos.y;
      const maxY = this.playerPos.y + 1.75;
      const minZ = this.playerPos.z - 0.3;
      const maxZ = this.playerPos.z + 0.3;
      if (px + 1 > minX && px < maxX && py + 1 > minY && py < maxY && pz + 1 > minZ && pz < maxZ) {
        return;
      }
    }

    this.setWorldBlock(px, py, pz, placeId);
    this.audio.playBlock(placeDef.sound, 'place');
    this.consumeSelectedItem();
    this.handSwing = 1.0;

    // 26.4 Mechanic: Placing a Chest on top of a Jukebox enables automatic playlist!
    if ((placeId === BlockId.Chest || placeId === BlockId.CopperChest) && this.world.get(px, py - 1, pz) === BlockId.Jukebox) {
      this.jukeboxPlaylistActive = true;
      this.jukeboxPos = new THREE.Vector3(px, py - 1, pz);
      this.showToast('Jukebox Playlist enabled! Right-click Jukebox to play.');
    }

    // 26.4 Mechanic: Placing a Torch (heat source) near hanging icicles melts & drops them!
    if (placeDef.isHeatSource) {
      let dropped = 0;
      for (let dz = -3; dz <= 3; dz++) {
        for (let dy = -1; dy <= 5; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (this.world.get(px + dx, py + dy, pz + dz) === BlockId.IcicleDown) {
              this.triggerIcicleFall(px + dx, py + dy, pz + dz, 0.25 + dropped * 0.12);
              dropped++;
            }
          }
        }
      }
      if (dropped > 0) this.showToast(`Torch heat triggered ${dropped} falling icicle${dropped > 1 ? 's' : ''}!`);
    }

    this.emitSnapshot(true);
  }

  private useSpecialItem(id: SpecialItemId) {
    this.handSwing = 1.0;
    if (id === SpecialItemId.Bread) {
      this.hunger = Math.min(this.maxHunger, this.hunger + 6);
      this.health = Math.min(this.maxHealth, this.health + 2);
      this.frost = Math.max(0, this.frost - 15);
      this.audio.playEat();
      this.consumeSelectedItem();
      this.showToast('Ate Bread! +3 Hunger & +1 Heart');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.GoldenApple) {
      this.hunger = this.maxHunger;
      this.health = this.maxHealth;
      this.frost = 0;
      this.audio.playEat();
      this.audio.playXp();
      this.consumeSelectedItem();
      this.showToast('Golden Apple! Full Hearts, Hunger & Frost Cleared');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.WarmElixir) {
      this.frost = 0;
      this.health = Math.min(this.maxHealth, this.health + 8);
      this.audio.playHealWarm();
      this.consumeSelectedItem();
      this.showToast('Warmed up! Frost cleared & +4 Hearts');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.CookedSteak) {
      this.hunger = Math.min(this.maxHunger, this.hunger + 8);
      this.health = Math.min(this.maxHealth, this.health + 4);
      this.frost = Math.max(0, this.frost - 20);
      this.audio.playEat();
      this.consumeSelectedItem();
      this.showToast('Ate Cooked Steak! +4 Hunger & +2 Hearts');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.Cake) {
      this.hunger = this.maxHunger;
      this.health = Math.min(this.maxHealth, this.health + 2);
      this.audio.playEat();
      this.audio.playXp();
      this.consumeSelectedItem();
      this.showToast('Ate Cake! Full Hunger Restored');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.Elytra) {
      if (this.onGround && !this.flying) {
        this.playerVel.y = 9.5;
        this.onGround = false;
      }
      this.gliding = !this.gliding;
      this.audio.playThrow();
      this.showToast(this.gliding ? 'Elytra gliding active! Aim to soar' : 'Elytra folded');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.Bow) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
      this.spawnProjectile('arrow-freezing', true, this.camera.position.clone().addScaledVector(dir, 0.7), dir.multiplyScalar(32));
      this.audio.playThrow();
      this.showToast('Fired Arrow of Freezing!');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.EnderPearl) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
      this.spawnProjectile('ender-pearl', true, this.camera.position.clone().addScaledVector(dir, 0.7), dir.multiplyScalar(22));
      this.audio.playThrow();
      this.consumeSelectedItem();
      this.showToast('Threw Ender Pearl!');
      this.emitSnapshot(true);
      return;
    }
    if (id === SpecialItemId.FlintAndSteel && this.targetHit) {
      const px = this.targetHit.x + this.targetHit.nx;
      const py = this.targetHit.y + this.targetHit.ny;
      const pz = this.targetHit.z + this.targetHit.nz;
      if (this.world.inBounds(px, py, pz) && this.world.get(px, py, pz) === BlockId.Air) {
        this.setWorldBlock(px, py, pz, BlockId.Torch);
        this.audio.playBlock('wood', 'place');
        this.spawnColorParticles(px + 0.5, py + 0.6, pz + 0.5, 0xffaa33, 8);
        this.showToast('Ignited Torch with Flint and Steel!');
        this.emitSnapshot(true);
      }
      return;
    }
    if ((id === SpecialItemId.WaterBucket || id === SpecialItemId.LavaBucket) && this.targetHit) {
      const px = this.targetHit.x + this.targetHit.nx;
      const py = this.targetHit.y + this.targetHit.ny;
      const pz = this.targetHit.z + this.targetHit.nz;
      if (this.world.inBounds(px, py, pz) && this.world.get(px, py, pz) === BlockId.Air) {
        const isLava = id === SpecialItemId.LavaBucket;
        this.setWorldBlock(px, py, pz, isLava ? BlockId.Lava : BlockId.Water);
        this.audio.playBlock(isLava ? 'stone' : 'ice', 'place');
        this.showToast(isLava ? 'Poured Lava!' : 'Placed Water!');
        this.emitSnapshot(true);
      }
      return;
    }
    if (id === SpecialItemId.IceBall || id === SpecialItemId.PotionOfFreezing || id === SpecialItemId.ArrowOfFreezing || id === SpecialItemId.Snowball) {
      const kind: ProjectileKind =
        id === SpecialItemId.PotionOfFreezing
          ? 'potion-freezing'
          : id === SpecialItemId.ArrowOfFreezing
            ? 'arrow-freezing'
            : id === SpecialItemId.IceBall
              ? 'ice-ball'
              : 'snowball';
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
      const speed = kind === 'arrow-freezing' ? 28 : 18;
      this.spawnProjectile(kind, true, this.camera.position.clone().addScaledVector(dir, 0.6), dir.multiplyScalar(speed));
      this.audio.playThrow();
      this.consumeSelectedItem();
      this.emitSnapshot(true);
    }
  }

  private triggerIcicleFall(x: number, y: number, z: number, delay = 0.08) {
    if (this.world.get(x, y, z) !== BlockId.IcicleDown) return;
    this.setWorldBlock(x, y, z, BlockId.Air);
    const mesh = createFallingIcicleMesh(x, y, z);
    this.scene.add(mesh);
    this.fallingIcicles.push({
      mesh,
      pos: new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5),
      vy: 0,
      delay,
    });
    // Chain any connected icicle above
    if (this.world.get(x, y + 1, z) === BlockId.IcicleDown) {
      this.triggerIcicleFall(x, y + 1, z, delay + 0.14);
    }
  }

  private spawnProjectile(kind: ProjectileKind, fromPlayer: boolean, pos: THREE.Vector3, vel: THREE.Vector3) {
    const mesh = createProjectileMesh(kind);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.projectiles.push({ kind, fromPlayer, mesh, pos: pos.clone(), vel: vel.clone(), life: 4.0 });
  }

  private spawnBlockParticles(x: number, y: number, z: number, id: BlockId, count: number) {
    const colorMap: Partial<Record<BlockId, number>> = {
      [BlockId.BrittleIce]: 0xb8ecff,
      [BlockId.PackedIce]: 0x7bc2f0,
      [BlockId.PackedIceBricks]: 0x7bc2f0,
      [BlockId.IcicleDown]: 0xc9f2ff,
      [BlockId.IceCrystal]: 0x4de6ff,
      [BlockId.SnowBlock]: 0xf2f7fc,
      [BlockId.SnowBricks]: 0xeef5fb,
      [BlockId.Calcite]: 0xe0e3de,
      [BlockId.ChiseledSoulshale]: 0x2f7b87,
      [BlockId.Torch]: 0xffb347,
      [BlockId.SpruceLog]: 0x5c3e26,
      [BlockId.SpruceLeaves]: 0x2c5238,
    };
    const hex = colorMap[id] ?? 0x9bb2c9;
    this.spawnColorParticles(x, y, z, hex, count);
  }

  private spawnColorParticles(x: number, y: number, z: number, colorHex: number, count: number) {
    // Hard cap particle count for buttery smoothness
    if (this.particles.length > 90) return;
    for (let i = 0; i < count; i++) {
      const mesh = createParticleMesh(colorHex);
      mesh.position.set(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, z + (Math.random() - 0.5) * 0.6);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.2, 1.8 + Math.random() * 3.0, (Math.random() - 0.5) * 4.2),
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        gravity: 13.5,
      });
    }
  }

  // --- DDA Voxel Raycast (exact & super fast!) ---
  private raycastVoxel(maxDist = 6.2) {
    const ox = this.camera.position.x;
    const oy = this.camera.position.y;
    const oz = this.camera.position.z;
    const dir = _tmpV1.set(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    const dx = dir.x, dy = dir.y, dz = dir.z;

    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const stepX = dx >= 0 ? 1 : -1;
    const stepY = dy >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;
    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;
    let tMaxX = dx !== 0 ? ((dx >= 0 ? x + 1 - ox : ox - x) * tDeltaX) : 1e9;
    let tMaxY = dy !== 0 ? ((dy >= 0 ? y + 1 - oy : oy - y) * tDeltaY) : 1e9;
    let tMaxZ = dz !== 0 ? ((dz >= 0 ? z + 1 - oz : oz - z) * tDeltaZ) : 1e9;

    let nx = 0, ny = 0, nz = 0;
    let dist = 0;

    while (dist <= maxDist) {
      const id = this.world.get(x, y, z);
      if (id !== BlockId.Air) {
        this.targetHit = { x, y, z, nx, ny, nz, dist };
        return;
      }
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX; dist = tMaxX; tMaxX += tDeltaX; nx = -stepX; ny = 0; nz = 0;
        } else {
          z += stepZ; dist = tMaxZ; tMaxZ += tDeltaZ; nx = 0; ny = 0; nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          y += stepY; dist = tMaxY; tMaxY += tDeltaY; nx = 0; ny = -stepY; nz = 0;
        } else {
          z += stepZ; dist = tMaxZ; tMaxZ += tDeltaZ; nx = 0; ny = 0; nz = -stepZ;
        }
      }
    }
    this.targetHit = null;
  }

  private findNearbyRideableBoat(): BoatEntity | null {
    const origin = this.camera.position;
    const dir = _tmpV1.set(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    let best: BoatEntity | null = null;
    let bestDist = 4.2;
    for (const boat of this.boats) {
      if (boat.isNpc) continue;
      _tmpV2.set(boat.pos.x, boat.pos.y + 0.35, boat.pos.z).sub(origin);
      const dist = _tmpV2.length();
      if (dist > 4.2) continue;
      const proj = _tmpV2.dot(dir);
      if (proj < 0) continue;
      const perpSq = _tmpV2.lengthSq() - proj * proj;
      if (perpSq < 1.2 && proj < bestDist) {
        best = boat;
        bestDist = proj;
      }
    }
    return best;
  }

  private findNearbyVillager(): VillagerMob | null {
    const origin = this.camera.position;
    const dir = _tmpV1.set(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    let best: VillagerMob | null = null;
    let bestDist = 4.2;
    for (const v of this.villagers) {
      _tmpV2.set(v.pos.x, v.pos.y + 1.1, v.pos.z).sub(origin);
      const dist = _tmpV2.length();
      if (dist > 4.2) continue;
      const proj = _tmpV2.dot(dir);
      if (proj < 0) continue;
      const perpSq = _tmpV2.lengthSq() - proj * proj;
      if (perpSq < 0.9 && proj < bestDist) {
        best = v;
        bestDist = proj;
      }
    }
    return best;
  }

  private tradeWithVillager(v: VillagerMob) {
    const have = this.inventory[SpecialItemId.Emerald] ?? 0;
    if (have <= 0 && this.mode !== 'creative') {
      this.audio.playVillagerHrmm(false);
      this.showToast(`${v.profession[0].toUpperCase() + v.profession.slice(1)}: "Hrmm! Need 1 Emerald to trade."`);
      this.emitSnapshot(true);
      return;
    }
    if (this.mode !== 'creative') {
      this.inventory[SpecialItemId.Emerald] = have - 1;
      for (let i = 0; i < this.hotbar.length; i++) {
        if (this.hotbar[i]?.id === SpecialItemId.Emerald) {
          this.hotbar[i] = this.inventory[SpecialItemId.Emerald] > 0
            ? { id: SpecialItemId.Emerald, count: this.inventory[SpecialItemId.Emerald] }
            : null;
        }
      }
    }
    this.audio.playVillagerHrmm(true);
    this.audio.playXp();
    this.awardXp(30);
    if (v.profession === 'farmer') {
      this.addItemToInventory(SpecialItemId.Bread, 4);
      this.showToast('Farmer trade: -1 Emerald -> +4 Bread');
    } else if (v.profession === 'blacksmith') {
      this.addItemToInventory(BlockId.BlueIce, 6);
      this.addItemToInventory(BlockId.Lantern, 2);
      this.showToast('Blacksmith trade: -1 Emerald -> +6 Blue Ice & 2 Lanterns');
    } else if (v.profession === 'librarian') {
      this.addItemToInventory(BlockId.Bookshelf, 2);
      this.addItemToInventory(SpecialItemId.ArrowOfFreezing, 6);
      this.showToast('Librarian trade: -1 Emerald -> +2 Bookshelves & 6 Arrows');
    } else {
      this.addItemToInventory(SpecialItemId.GoldenApple, 1);
      this.showToast('Cleric trade: -1 Emerald -> +1 Golden Apple');
    }
    this.emitSnapshot(true);
  }

  private tryHitFrostbite(): boolean {
    const origin = this.camera.position;
    const dir = _tmpV1.set(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    let best: FrostbiteMob | null = null;
    let bestDist = 4.2;

    for (const mob of this.mobs) {
      _tmpV2.set(mob.pos.x, mob.pos.y + 1.0, mob.pos.z).sub(origin);
      const proj = _tmpV2.dot(dir);
      if (proj < 0 || proj > bestDist) continue;
      const perpSq = _tmpV2.lengthSq() - proj * proj;
      if (perpSq < 0.72) {
        best = mob;
        bestDist = proj;
      }
    }

    if (!best) return false;
    const held = this.hotbar[this.selectedSlot]?.id;
    const dmg =
      held === SpecialItemId.DiamondAxe
        ? 11
        : held === SpecialItemId.DiamondSword
          ? 9
          : held === SpecialItemId.DiamondPickaxe
            ? 6
            : held === SpecialItemId.SilkTouchPickaxe
              ? 5
              : 4;
    this.damageMob(best, dmg, dir.x * 5.2, dir.z * 5.2, false);
    this.handSwing = 1.0;
    return true;
  }

  private damageMob(mob: FrostbiteMob, dmg: number, knockX: number, knockZ: number, isFreezing: boolean) {
    mob.health -= dmg;
    mob.hurtTimer = 0.25;
    if (isFreezing) mob.frozenTimer = 2.5;
    mob.vel.x += knockX;
    mob.vel.z += knockZ;
    mob.vel.y = Math.max(mob.vel.y, 4.2);
    this.audio.playFrostbiteHurt();
    this.spawnColorParticles(mob.pos.x, mob.pos.y + 1.1, mob.pos.z, isFreezing ? 0x38e8ff : 0x7bc2f0, 7);

    if (mob.health <= 0) {
      this.scene.remove(mob.group);
      disposeFrostbite(mob);
      this.mobs = this.mobs.filter((m) => m !== mob);
      this.addItemToInventory(SpecialItemId.IceBall, 2);
      this.awardXp(35);
      this.showToast('Frostbite defeated! +35 XP & 2x Ice Balls');
      this.emitSnapshot(true);
    }
  }

  // --- Player Physics & Collision ---
  private isSolidAt(x: number, y: number, z: number): boolean {
    const id = this.world.get(Math.floor(x), Math.floor(y), Math.floor(z));
    if (id === BlockId.Air) return false;
    return BLOCK_DEFS[id].solid;
  }

  private checkBodyCollision(px: number, py: number, pz: number): boolean {
    const r = 0.28;
    const h = 1.72;
    const xs = [px - r, px + r];
    const ys = [py + 0.05, py + 0.9, py + h];
    const zs = [pz - r, pz + r];
    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          if (this.isSolidAt(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  private updatePlayer(dt: number) {
    const forward = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const strafe = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const sprinting = !!this.keys['ShiftLeft'] || !!this.keys['ShiftRight'];

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const wishX = -sinY * forward + cosY * strafe;
    const wishZ = -cosY * forward - sinY * strafe;
    const wishLen = Math.hypot(wishX, wishZ);
    const moveSpeed = this.flying ? 10.5 : sprinting && !this.flying ? 6.8 : 4.8;

    // Check block directly underfoot for slipperiness & Brittle Ice cracking
    const underX = Math.floor(this.playerPos.x);
    const underY = Math.floor(this.playerPos.y - 0.12);
    const underZ = Math.floor(this.playerPos.z);
    const underId = this.world.get(underX, underY, underZ);
    const slippery = this.onGround && !!BLOCK_DEFS[underId]?.slippery;

    const accel = this.flying ? 12 : slippery ? 4.2 : this.onGround ? 14 : 6;
    const targetVx = wishLen > 0 ? (wishX / wishLen) * moveSpeed : 0;
    const targetVz = wishLen > 0 ? (wishZ / wishLen) * moveSpeed : 0;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);

    if (this.flying) {
      this.gliding = false;
      let vy = 0;
      if (this.keys['Space']) vy += 6.5;
      if (this.keys['ShiftLeft'] || this.keys['KeyC']) vy -= 6.5;
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, vy, 10, dt);
    } else if (this.gliding && !this.onGround) {
      this.playerVel.y = Math.max(-3.6, this.playerVel.y - 2.6 * dt);
      const glideFwd = new THREE.Vector3(-sinY, 0, -cosY);
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, glideFwd.x * 11.5, 2.2, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, glideFwd.z * 11.5, 2.2, dt);
    } else {
      this.playerVel.y -= 21.5 * dt;
      if (this.keys['Space'] && this.onGround) {
        this.playerVel.y = 7.7;
        this.onGround = false;
        // Jumping on Brittle Ice cracks it immediately faster!
        if (underId === BlockId.BrittleIce) {
          const bkey = `${underX},${underY},${underZ}`;
          this.brittleTimers.set(bkey, (this.brittleTimers.get(bkey) ?? 0) + 0.6);
          this.audio.playBrittleCrack();
        }
      }
    }

    // Move & resolve collisions per axis
    const nx = this.playerPos.x + this.playerVel.x * dt;
    if (nx > 1 && nx < WORLD_X - 1 && !this.checkBodyCollision(nx, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nx;
    } else {
      this.playerVel.x = 0;
    }

    const nz = this.playerPos.z + this.playerVel.z * dt;
    if (nz > 1 && nz < WORLD_Z - 1 && !this.checkBodyCollision(this.playerPos.x, this.playerPos.y, nz)) {
      this.playerPos.z = nz;
    } else {
      this.playerVel.z = 0;
    }

    const ny = this.playerPos.y + this.playerVel.y * dt;
    if (!this.checkBodyCollision(this.playerPos.x, ny, this.playerPos.z)) {
      this.playerPos.y = ny;
      this.onGround = false;
    } else {
      if (this.playerVel.y < 0) {
        this.onGround = true;
        if (this.gliding) {
          this.gliding = false;
        }
      }
      this.playerVel.y = 0;
    }

    // Keep player above void
    if (this.playerPos.y < 1) {
      this.playerPos.set(40.5, 25.5, 45.2);
      this.playerVel.set(0, 0, 0);
    }

    // 26.4 Mechanic: Brittle Ice breaks after player stands on it!
    this.standingOnBrittle = false;
    if (this.onGround && underId === BlockId.BrittleIce && !this.flying) {
      this.standingOnBrittle = true;
      const bkey = `${underX},${underY},${underZ}`;
      const next = (this.brittleTimers.get(bkey) ?? 0) + dt;
      if (Math.floor(next * 3) > Math.floor((next - dt) * 3)) {
        this.audio.playBrittleCrack();
      }
      if (next >= 1.15) {
        this.brittleTimers.delete(bkey);
        this.audio.playBlock('glass', 'break');
        this.spawnBlockParticles(underX + 0.5, underY + 0.5, underZ + 0.5, BlockId.BrittleIce, 12);
        this.setWorldBlock(underX, underY, underZ, BlockId.Air);
      } else {
        this.brittleTimers.set(bkey, next);
      }
    }

    // Footstep audio
    if (this.onGround && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.2) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = sprinting ? 0.28 : 0.4;
        if (underId !== BlockId.Air) this.audio.playBlock(BLOCK_DEFS[underId].sound, 'step');
      }
    }

    // Check warmth near torches (reduces Freezing frost meter!)
    let nearHeat = false;
    const bx = Math.floor(this.playerPos.x);
    const by = Math.floor(this.playerPos.y + 0.8);
    const bz = Math.floor(this.playerPos.z);
    for (let dz = -4; dz <= 4 && !nearHeat; dz++) {
      for (let dy = -2; dy <= 2 && !nearHeat; dy++) {
        for (let dx = -4; dx <= 4 && !nearHeat; dx++) {
          const cid = this.world.get(bx + dx, by + dy, bz + dz);
          if (cid !== BlockId.Air && BLOCK_DEFS[cid].isHeatSource) nearHeat = true;
        }
      }
    }

    if (nearHeat) {
      this.frost = Math.max(0, this.frost - dt * 24);
    } else if (this.playerPos.y < 18 && this.mode === 'survival') {
      // Subtle chill deep inside Ice Caves
      this.frost = Math.min(100, this.frost + dt * 1.4);
    } else {
      this.frost = Math.max(0, this.frost - dt * 6);
    }

    // Survival Hunger drain & natural heart regeneration (authentic Minecraft!)
    if (this.mode === 'survival') {
      const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
      if (horizSpeed > 0.8) {
        this.hungerDrainTimer += dt * (sprinting ? 1.85 : 0.7);
        if (this.hungerDrainTimer >= 18) {
          this.hungerDrainTimer = 0;
          this.hunger = Math.max(0, this.hunger - 1);
        }
      }
      if (this.hunger >= 18 && this.health < this.maxHealth) {
        this.regenTimer += dt;
        if (this.regenTimer >= 3.0) {
          this.regenTimer = 0;
          this.health = Math.min(this.maxHealth, this.health + 1);
        }
      } else {
        this.regenTimer = 0;
      }
    }

    // Freezing progressive damage when frost >= 70%
    if (this.frost >= 70 && this.mode === 'survival') {
      this.invulnTimer -= dt;
      if (this.invulnTimer <= 0) {
        this.invulnTimer = 1.4;
        this.damagePlayer(1, 0, true);
      }
    } else if (this.invulnTimer > 0) {
      this.invulnTimer -= dt;
    }

    // Sync player dynamic cave torch light if holding Torch or deep in cave
    const holdingTorch = this.hotbar[this.selectedSlot]?.id === BlockId.Torch;
    this.caveLight.position.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
    this.caveLight.intensity = holdingTorch ? 2.4 : this.playerPos.y < 20 ? 0.95 : 0;

    // Subtle shiver + smooth walking head-bob + dynamic sprint/glide FOV
    const horizSpd = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.onGround && horizSpd > 0.6) {
      this.bobPhase += dt * (sprinting ? 13 : 9.2);
    } else {
      this.bobPhase *= Math.max(0, 1 - dt * 5);
    }
    const bobY = this.onGround && horizSpd > 0.6 ? Math.sin(this.bobPhase) * 0.045 : 0;
    const shiver = this.frost > 50 ? ((Math.random() - 0.5) * 0.014 * (this.frost / 100)) : 0;
    this.camera.position.set(this.playerPos.x + shiver, this.playerPos.y + 1.62 + bobY + shiver, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    const targetFov = this.gliding ? 80 : sprinting && horizSpd > 5.0 ? 78 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Animate first-person hand swing
    this.handSwing = Math.max(0, this.handSwing - dt * 4.5);
    this.handGroup.rotation.x = -Math.sin(this.handSwing * Math.PI) * 0.55;
    this.handGroup.position.z = -Math.sin(this.handSwing * Math.PI) * 0.14;
  }

  private damagePlayer(dmg: number, addFrost: number, fromFreeze = false) {
    if (this.mode === 'creative') return;
    this.health = Math.max(0, this.health - dmg);
    this.frost = Math.min(100, this.frost + addFrost);
    this.damageFlash = 0.85;
    if (fromFreeze) this.audio.playFreezeHit();
    else this.audio.playFrostbiteHurt();

    if (this.health <= 0) {
      this.health = this.maxHealth;
      this.frost = 0;
      this.playerPos.set(40.5, 25.5, 45.2);
      this.playerVel.set(0, 0, 0);
      this.showToast('Respawned at Snowy Outlook');
    }
    this.emitSnapshot(true);
  }

  private updateMobs(dt: number, elapsed: number) {
    for (const mob of this.mobs) {
      if (mob.hurtTimer > 0) {
        mob.hurtTimer -= dt;
        mob.bodyMaterials.forEach((m) => m.emissive.setHex(mob.hurtTimer > 0 ? 0x661111 : 0x000000));
      } else if (mob.frozenTimer > 0) {
        mob.frozenTimer -= dt;
        mob.bodyMaterials.forEach((m) => m.emissive.setHex(0x0c4a6e));
      } else {
        mob.bodyMaterials.forEach((m) => m.emissive.setHex(0x000000));
      }

      const toP = _tmpV1.set(this.playerPos.x - mob.pos.x, 0, this.playerPos.z - mob.pos.z);
      const dist = toP.length();
      const canChase = this.screen === 'playing' && dist < 17 && Math.abs(this.playerPos.y - mob.pos.y) < 7;

      const speed = mob.frozenTimer > 0 ? 1.1 : 2.15;
      let moveX = 0, moveZ = 0;

      if (canChase) {
        mob.yaw = Math.atan2(toP.x, toP.z);
        if (dist > 2.0) {
          moveX = (toP.x / dist) * speed;
          moveZ = (toP.z / dist) * speed;
        }
        // Ranged Ice Ball throw (Frostbite 26.4 signature attack!)
        mob.throwCooldown -= dt;
        if (this.mode === 'survival' && dist > 4.2 && dist < 14 && mob.throwCooldown <= 0) {
          mob.throwCooldown = 3.2 + Math.random() * 1.6;
          const start = new THREE.Vector3(mob.pos.x, mob.pos.y + 1.45, mob.pos.z);
          const aim = new THREE.Vector3(this.playerPos.x - start.x, this.playerPos.y + 1.2 - start.y, this.playerPos.z - start.z);
          const d = aim.length();
          aim.normalize().multiplyScalar(13.5);
          aim.y += d * 0.12;
          this.spawnProjectile('ice-ball', false, start, aim);
          this.audio.playFrostbiteGroan();
        }
        // Melee attack
        mob.meleeCooldown -= dt;
        if (this.mode === 'survival' && dist < 1.9 && mob.meleeCooldown <= 0) {
          mob.meleeCooldown = 1.25;
          this.damagePlayer(2, 18);
        }
      } else {
        mob.wanderTimer -= dt;
        if (mob.wanderTimer <= 0) {
          mob.wanderTimer = 2.0 + Math.random() * 2.5;
          mob.wanderAngle = Math.random() * Math.PI * 2;
        }
        mob.yaw = mob.wanderAngle;
        moveX = Math.sin(mob.yaw) * speed * 0.45;
        moveZ = Math.cos(mob.yaw) * speed * 0.45;
      }

      // Apply movement (Frostbites walk safely on Brittle Ice — it does NOT crack!)
      mob.vel.x = THREE.MathUtils.damp(mob.vel.x, moveX, 6, dt);
      mob.vel.z = THREE.MathUtils.damp(mob.vel.z, moveZ, 6, dt);
      mob.vel.y -= 18 * dt;

      const nx = mob.pos.x + mob.vel.x * dt;
      const nz = mob.pos.z + mob.vel.z * dt;
      if (nx > 3 && nx < WORLD_X - 3 && !this.isSolidAt(nx, mob.pos.y + 0.5, mob.pos.z)) {
        mob.pos.x = nx;
      }
      if (nz > 3 && nz < WORLD_Z - 3 && !this.isSolidAt(mob.pos.x, mob.pos.y + 0.5, nz)) {
        mob.pos.z = nz;
      }

      // Ground check
      const ny = mob.pos.y + mob.vel.y * dt;
      if (this.isSolidAt(mob.pos.x, ny, mob.pos.z)) {
        mob.pos.y = Math.floor(ny) + 1;
        mob.vel.y = 0;
      } else {
        mob.pos.y = Math.max(4, ny);
      }

      mob.group.position.copy(mob.pos);
      mob.group.rotation.y = mob.yaw;

      // Animate walk cycle + orbiting ice shard
      const moving = Math.hypot(mob.vel.x, mob.vel.z) > 0.2;
      mob.walkPhase += dt * (moving ? 6.5 : 1.5);
      const swing = moving ? Math.sin(mob.walkPhase) * 0.55 : 0;
      mob.leftLeg.rotation.x = swing;
      mob.rightLeg.rotation.x = -swing;
      mob.orbitShard.position.set(
        Math.cos(elapsed * 2.2 + mob.id) * 0.62,
        1.5 + Math.sin(elapsed * 3.1 + mob.id) * 0.14,
        Math.sin(elapsed * 2.2 + mob.id) * 0.62,
      );
      mob.orbitShard.rotation.y = elapsed * 3;
    }

    // Keep at least 3 Frostbites active in the world
    if (this.mobs.length < 3 && Math.random() < dt * 0.25) {
      this.spawnFrostbite(40.5 + (Math.random() - 0.5) * 8, 12.0, 23.5 + (Math.random() - 0.5) * 3);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vel.y -= (p.kind === 'arrow-freezing' ? 7.5 : 11.5) * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      if (p.kind === 'arrow-freezing') {
        p.mesh.lookAt(p.pos.clone().add(p.vel));
      }

      let hit = p.life <= 0 || this.isSolidAt(p.pos.x, p.pos.y, p.pos.z);

      // Check Frostbite hit from player projectiles
      if (p.fromPlayer && !hit) {
        for (const mob of this.mobs) {
          if (Math.hypot(p.pos.x - mob.pos.x, p.pos.y - (mob.pos.y + 1.0), p.pos.z - mob.pos.z) < 0.9) {
            // 26.4 Freezing rule: vulnerable targets take 5x damage on freezing procs!
            const baseDmg = p.kind === 'arrow-freezing' ? 10 : p.kind === 'potion-freezing' ? 8 : p.kind === 'ice-ball' ? 6 : 2;
            const isFreezing = p.kind !== 'snowball';
            this.damageMob(mob, baseDmg, p.vel.x * 0.25, p.vel.z * 0.25, isFreezing);
            this.audio.playFreezeHit();
            hit = true;
            break;
          }
        }
      }

      // Check player hit from Frostbite Ice Balls
      if (!p.fromPlayer && !hit && this.screen === 'playing') {
        if (Math.hypot(p.pos.x - this.playerPos.x, p.pos.y - (this.playerPos.y + 1.0), p.pos.z - this.playerPos.z) < 0.78) {
          this.damagePlayer(2, 30, true);
          hit = true;
        }
      }

      if (hit) {
        if (p.kind === 'ender-pearl') {
          const tx = THREE.MathUtils.clamp(p.pos.x, 3, WORLD_X - 3);
          const tz = THREE.MathUtils.clamp(p.pos.z, 3, WORLD_Z - 3);
          const ty = THREE.MathUtils.clamp(Math.floor(p.pos.y) + 1.05, 4, WORLD_Y - 3);
          this.playerPos.set(tx, ty, tz);
          this.playerVel.set(0, 0, 0);
          this.ridingBoat = null;
          this.gliding = false;
          this.spawnColorParticles(tx, ty + 0.8, tz, 0x2dd4bf, 18);
          this.audio.playXp();
          this.showToast('Teleported via Ender Pearl!');
          this.emitSnapshot(true);
        } else if (p.kind === 'potion-freezing') {
          this.spawnColorParticles(p.pos.x, p.pos.y, p.pos.z, 0x22d3ee, 16);
          this.audio.playFreezeHit();
          // AoE splash damage to nearby Frostbites
          for (const mob of [...this.mobs]) {
            if (mob.pos.distanceTo(p.pos) < 4.2) {
              this.damageMob(mob, 10, 0, 0, true);
            }
          }
        } else {
          this.spawnColorParticles(p.pos.x, p.pos.y, p.pos.z, p.kind === 'snowball' ? 0xe2e8f0 : 0x7dd3fc, 6);
        }
        // Impacting a hanging icicle triggers it to fall!
        const hx = Math.floor(p.pos.x), hy = Math.floor(p.pos.y), hz = Math.floor(p.pos.z);
        if (this.world.get(hx, hy, hz) === BlockId.IcicleDown) {
          this.triggerIcicleFall(hx, hy, hz, 0.04);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateFallingIcicles(dt: number) {
    for (let i = this.fallingIcicles.length - 1; i >= 0; i--) {
      const ic = this.fallingIcicles[i];
      if (ic.delay > 0) {
        ic.delay -= dt;
        ic.mesh.position.x = ic.pos.x + (Math.random() - 0.5) * 0.07;
        continue;
      }
      ic.vy -= 18 * dt;
      ic.pos.y += ic.vy * dt;
      ic.mesh.position.copy(ic.pos);

      // Damage player or Frostbites if struck by falling icicle!
      if (Math.hypot(ic.pos.x - this.playerPos.x, ic.pos.y - (this.playerPos.y + 1.0), ic.pos.z - this.playerPos.z) < 0.8) {
        this.damagePlayer(4, 12, true);
        ic.vy = 0;
        ic.pos.y = -99;
      }
      for (const mob of [...this.mobs]) {
        if (Math.hypot(ic.pos.x - mob.pos.x, ic.pos.y - (mob.pos.y + 1.0), ic.pos.z - mob.pos.z) < 0.9) {
          this.damageMob(mob, 12, 0, 0, true);
        }
      }

      if (ic.pos.y < 1 || this.isSolidAt(ic.pos.x, ic.pos.y - 0.4, ic.pos.z)) {
        this.audio.playIcicleShatter();
        this.spawnColorParticles(ic.pos.x, Math.max(2, ic.pos.y), ic.pos.z, 0xc2efff, 10);
        this.scene.remove(ic.mesh);
        ic.mesh.material instanceof THREE.Material && ic.mesh.material.dispose();
        this.fallingIcicles.splice(i, 1);
      }
    }
  }

  private updateBoats(dt: number, elapsed: number) {
    for (const boat of this.boats) {
      if (boat.isNpc) {
        // Scenic Panda boat patrols smoothly along the elevated Blue Ice Track (x: 31..49, z: 23.0)
        const speed = 4.4;
        boat.pos.x += boat.npcDir * speed * dt;
        boat.pos.z = 23.0;
        boat.pos.y = 13.0;
        if (boat.pos.x > 49.0) {
          boat.pos.x = 49.0;
          boat.npcDir = -1;
        } else if (boat.pos.x < 31.0) {
          boat.pos.x = 31.0;
          boat.npcDir = 1;
        }
        boat.yaw = boat.npcDir > 0 ? -Math.PI / 2 : Math.PI / 2;
        boat.oarPhase += dt * 5.2;
      } else if (this.ridingBoat === boat) {
        const accelInput =
          (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
        const turnInput =
          (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
          (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);

        const dYaw = turnInput * 2.15 * dt;
        boat.yaw += dYaw;
        this.yaw += dYaw;

        const underId = this.world.get(
          Math.floor(boat.pos.x),
          Math.floor(boat.pos.y - 0.15),
          Math.floor(boat.pos.z),
        );
        const maxSpeed =
          underId === BlockId.BlueIce
            ? 17.5
            : underId === BlockId.PackedIce || underId === BlockId.FrozenWater || underId === BlockId.BrittleIce
              ? 11.5
              : 4.5;
        const grip =
          underId === BlockId.BlueIce
            ? 1.15
            : underId === BlockId.PackedIce || underId === BlockId.FrozenWater
              ? 2.1
              : 6.5;

        const fwdX = -Math.sin(boat.yaw);
        const fwdZ = -Math.cos(boat.yaw);
        const targetVx = fwdX * accelInput * maxSpeed;
        const targetVz = fwdZ * accelInput * maxSpeed;
        boat.vel.x = THREE.MathUtils.damp(boat.vel.x, targetVx, accelInput !== 0 ? 3.2 : grip, dt);
        boat.vel.z = THREE.MathUtils.damp(boat.vel.z, targetVz, accelInput !== 0 ? 3.2 : grip, dt);

        // Axis-separated solid collision so boats slide cleanly along Calcite railings
        const nextX = boat.pos.x + boat.vel.x * dt;
        if (nextX > 2 && nextX < WORLD_X - 2 && !this.isSolidAt(nextX + Math.sign(boat.vel.x) * 0.65, boat.pos.y + 0.3, boat.pos.z)) {
          boat.pos.x = nextX;
        } else {
          boat.vel.x *= -0.25;
        }
        const nextZ = boat.pos.z + boat.vel.z * dt;
        if (nextZ > 2 && nextZ < WORLD_Z - 2 && !this.isSolidAt(boat.pos.x, boat.pos.y + 0.3, nextZ + Math.sign(boat.vel.z) * 0.65)) {
          boat.pos.z = nextZ;
        } else {
          boat.vel.z *= -0.25;
        }

        // Gravity / keep seated on track surface
        if (!this.isSolidAt(boat.pos.x, boat.pos.y - 0.08, boat.pos.z)) {
          boat.vel.y -= 18 * dt;
          boat.pos.y = Math.max(2, boat.pos.y + boat.vel.y * dt);
        } else {
          boat.vel.y = 0;
          boat.pos.y = Math.floor(boat.pos.y - 0.08) + 1;
        }

        const speed = Math.hypot(boat.vel.x, boat.vel.z);
        boat.oarPhase += dt * (accelInput !== 0 ? 6.5 : speed * 0.35);
        if (speed > 7.0 && Math.random() < dt * 16) {
          this.spawnColorParticles(boat.pos.x, boat.pos.y + 0.1, boat.pos.z, 0xc9f0ff, 1);
        }

        this.playerPos.set(boat.pos.x, boat.pos.y + 0.05, boat.pos.z);
        this.camera.position.set(boat.pos.x, boat.pos.y + 1.48, boat.pos.z);
        this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      } else {
        // Idle parked boat rests cleanly on surface
        if (!this.isSolidAt(boat.pos.x, boat.pos.y - 0.08, boat.pos.z)) {
          boat.vel.y -= 18 * dt;
          boat.pos.y = Math.max(2, boat.pos.y + boat.vel.y * dt);
        } else {
          boat.vel.y = 0;
          boat.pos.y = Math.floor(boat.pos.y - 0.08) + 1;
        }
      }

      boat.group.position.copy(boat.pos);
      boat.group.rotation.y = boat.yaw;
      const stroke = Math.sin(boat.oarPhase) * 0.38;
      boat.leftOar.rotation.y = stroke;
      boat.rightOar.rotation.y = -stroke;
      boat.leftOar.rotation.z = 0.22 + Math.cos(boat.oarPhase) * 0.12;
      boat.rightOar.rotation.z = -0.22 - Math.cos(boat.oarPhase) * 0.12;
      void elapsed;
    }
  }

  private updateVillageNpcs(dt: number, elapsed: number) {
    // 1. Update friendly wandering Villagers around their homes
    for (const v of this.villagers) {
      v.wanderTimer -= dt;
      if (v.wanderTimer <= 0) {
        v.wanderTimer = 2.0 + Math.random() * 2.8;
        const dx = v.home.x - v.pos.x;
        const dz = v.home.z - v.pos.z;
        if (Math.hypot(dx, dz) > 6.5) {
          v.wanderAngle = Math.atan2(dx, dz);
        } else {
          v.wanderAngle = Math.random() * Math.PI * 2;
        }
      }
      const speed = 1.15;
      v.yaw = v.wanderAngle;
      const nx = v.pos.x + Math.sin(v.yaw) * speed * dt;
      const nz = v.pos.z + Math.cos(v.yaw) * speed * dt;
      if (nx > 10 && nx < 33 && !this.isSolidAt(nx, v.pos.y + 0.5, v.pos.z)) {
        v.pos.x = nx;
      }
      if (nz > 47 && nz < 66 && !this.isSolidAt(v.pos.x, v.pos.y + 0.5, nz)) {
        v.pos.z = nz;
      }
      v.pos.y = 25.0;
      v.group.position.copy(v.pos);
      v.group.rotation.y = v.yaw;
      v.walkPhase += dt * 4.5;
      const swing = Math.sin(v.walkPhase) * 0.4;
      v.leftLeg.rotation.x = swing;
      v.rightLeg.rotation.x = -swing;
    }

    // 2. Update Iron Golem Village Guardian
    const g = this.ironGolem;
    if (!g) return;
    g.attackCooldown = Math.max(0, g.attackCooldown - dt);

    let targetMob: FrostbiteMob | null = null;
    let bestD = 16;
    for (const m of this.mobs) {
      const d = m.pos.distanceTo(g.pos);
      if (d < bestD && Math.abs(m.pos.y - g.pos.y) < 5) {
        bestD = d;
        targetMob = m;
      }
    }

    if (targetMob) {
      const dx = targetMob.pos.x - g.pos.x;
      const dz = targetMob.pos.z - g.pos.z;
      g.yaw = Math.atan2(dx, dz);
      if (bestD > 2.1) {
        const spd = 2.4;
        const nx = g.pos.x + (dx / bestD) * spd * dt;
        const nz = g.pos.z + (dz / bestD) * spd * dt;
        if (!this.isSolidAt(nx, g.pos.y + 0.6, g.pos.z)) g.pos.x = nx;
        if (!this.isSolidAt(g.pos.x, g.pos.y + 0.6, nz)) g.pos.z = nz;
      } else if (g.attackCooldown <= 0) {
        g.attackCooldown = 1.2;
        this.damageMob(targetMob, 10, (dx / bestD) * 7, (dz / bestD) * 7, false);
      }
    } else {
      g.wanderTimer -= dt;
      if (g.wanderTimer <= 0) {
        g.wanderTimer = 2.8 + Math.random() * 2.5;
        const dx = g.home.x - g.pos.x;
        const dz = g.home.z - g.pos.z;
        g.wanderAngle = Math.hypot(dx, dz) > 8 ? Math.atan2(dx, dz) : Math.random() * Math.PI * 2;
      }
      g.yaw = g.wanderAngle;
      const nx = g.pos.x + Math.sin(g.yaw) * 0.9 * dt;
      const nz = g.pos.z + Math.cos(g.yaw) * 0.9 * dt;
      if (nx > 10 && nx < 33 && !this.isSolidAt(nx, g.pos.y + 0.6, g.pos.z)) g.pos.x = nx;
      if (nz > 47 && nz < 66 && !this.isSolidAt(g.pos.x, g.pos.y + 0.6, nz)) g.pos.z = nz;
    }

    g.pos.y = 25.0;
    g.group.position.copy(g.pos);
    g.group.rotation.y = g.yaw;
    g.walkPhase += dt * 3.2;
    const sw = Math.sin(g.walkPhase) * 0.45;
    g.leftLeg.rotation.x = sw;
    g.rightLeg.rotation.x = -sw;
    g.leftArm.rotation.x = -sw * 0.85;
    g.rightArm.rotation.x = sw * 0.85;
    void elapsed;
  }

  private updateAnimals(dt: number) {
    for (const a of this.animals) {
      a.wanderTimer -= dt;
      if (a.wanderTimer <= 0) {
        a.wanderTimer = 2.2 + Math.random() * 3.0;
        const dx = a.home.x - a.pos.x;
        const dz = a.home.z - a.pos.z;
        a.wanderAngle = Math.hypot(dx, dz) > 7 ? Math.atan2(dx, dz) : Math.random() * Math.PI * 2;
      }
      a.yaw = a.wanderAngle;
      const spd = 0.72;
      const nx = a.pos.x + Math.sin(a.yaw) * spd * dt;
      const nz = a.pos.z + Math.cos(a.yaw) * spd * dt;
      if (nx > 9 && nx < 34 && !this.isSolidAt(nx, a.pos.y + 0.4, a.pos.z)) a.pos.x = nx;
      if (nz > 46 && nz < 68 && !this.isSolidAt(a.pos.x, a.pos.y + 0.4, nz)) a.pos.z = nz;
      a.pos.y = 25.0;
      a.group.position.copy(a.pos);
      a.group.rotation.y = a.yaw;
      a.walkPhase += dt * 4.2;
      const sw = Math.sin(a.walkPhase) * 0.35;
      a.legs[0].rotation.x = sw;
      a.legs[1].rotation.x = -sw;
      a.legs[2].rotation.x = -sw;
      a.legs[3].rotation.x = sw;
    }
  }

  private updateNoteParticles(dt: number, elapsed: number) {
    if (this.audio.isPlaying) {
      this.noteSpawnTimer -= dt;
      if (this.noteSpawnTimer <= 0) {
        this.noteSpawnTimer = 0.48;
        const jp = this.jukeboxPos ?? _tmpV1.set(34, 13, 30);
        const note = createNoteParticle(
          jp.x + 0.5 + (Math.random() - 0.5) * 0.35,
          jp.y + 1.25,
          jp.z + 0.5 + (Math.random() - 0.5) * 0.35,
        );
        this.scene.add(note.sprite);
        this.noteParticles.push(note);
      }
    }

    for (let i = this.noteParticles.length - 1; i >= 0; i--) {
      const n = this.noteParticles[i];
      n.life -= dt;
      n.sprite.position.y += n.velY * dt;
      n.sprite.position.x += Math.sin(elapsed * 3.4 + n.swayPhase) * dt * 0.32;
      const mat = n.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, n.life / n.maxLife);
      if (n.life <= 0) {
        this.scene.remove(n.sprite);
        mat.dispose();
        this.noteParticles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material instanceof THREE.Material && p.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private updateSkyAndFog(elapsed = 0) {
    const angle = this.timeOfDay * Math.PI * 2;
    const sunElev = Math.sin(angle); // > 0 is daytime, < 0 is night
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.18) / 0.55, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1.0 - Math.abs(sunElev) / 0.28, 0, 1);
    const inCave = this.screen === 'playing' && this.playerPos.y < 20.5;

    // Position Sun & Moon orbiting around world center
    const cx = WORLD_X * 0.5;
    const cz = WORLD_Z * 0.5;
    this.skySun.position.set(cx + Math.cos(angle) * 90, 22 + Math.sin(angle) * 72, cz - 35);
    this.skySun.lookAt(cx, 22, cz);
    // 26.4 Skybox tweak: lower half occludes celestial bodies cleanly below horizon!
    this.skySun.visible = sunElev > -0.04;

    this.skyMoon.position.set(cx - Math.cos(angle) * 90, 22 - Math.sin(angle) * 72, cz + 35);
    this.skyMoon.lookAt(cx, 22, cz);
    this.skyMoon.visible = sunElev < 0.04;

    const sunDir = _tmpV1.set(Math.cos(angle) * 90, Math.sin(angle) * 72, -35).normalize();
    this.skyUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uDayFactor.value = dayFactor;
    this.skyUniforms.uSunsetFactor.value = sunsetFactor;
    this.skyUniforms.uTime.value = elapsed;
    this.skyDome.visible = !inCave;
    this.cloudsGroup.visible = !inCave;

    // Tint sunlight & clouds smoothly across day, golden sunset & crisp blue night
    if (sunsetFactor > 0.1) {
      this.sunLight.color.set('#ffb46b').lerp(new THREE.Color('#fff5e0'), 1 - sunsetFactor * 0.85);
    } else if (dayFactor > 0.35) {
      this.sunLight.color.set('#fff5e0');
    } else {
      this.sunLight.color.set('#6aa4f8');
    }
    this.cloudMat.color.set('#334155').lerp(new THREE.Color(sunsetFactor > 0.2 ? '#ffd2ad' : '#f8fafc'), dayFactor);

    this.sunLight.position.set(cx + Math.cos(angle) * 55, Math.max(12, 22 + Math.sin(angle) * 65), cz + 25);
    this.sunLight.intensity = inCave ? 0.25 : 0.4 + dayFactor * 1.65;
    this.hemiLight.intensity = inCave ? 0.42 : 0.38 + dayFactor * 0.56;

    // Smooth sky-blended Improved Fog + weather density
    const weatherFogAdd = this.weatherMode === 'blizzard' ? 0.012 : this.weatherMode === 'clear' ? -0.002 : 0;
    if (inCave) {
      _tmpColor.copy(_caveFogColor);
      this.fog.density = Math.max(0.006, (this.improvedFog ? 0.022 : 0.034));
    } else {
      _tmpColor.copy(_nightSkyColor).lerp(_daySkyColor, dayFactor);
      if (sunsetFactor > 0.15) _tmpColor.lerp(new THREE.Color('#f4a672'), sunsetFactor * 0.42);
      this.fog.density = Math.max(0.004, (this.improvedFog ? 0.0078 : 0.0145) + weatherFogAdd);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_tmpColor);
    }
    this.fog.color.copy(_tmpColor);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const elapsed = now * 0.001;

    // Rebuild any dirty chunks from block edits (batched max 2 per frame for silky smoothness)
    if (this.dirtyChunks.size > 0) {
      let built = 0;
      for (const key of Array.from(this.dirtyChunks)) {
        const [cx, cz] = key.split(',').map(Number);
        this.rebuildChunk(cx, cz);
        this.dirtyChunks.delete(key);
        if (++built >= 2) break;
      }
    }

    // Scroll molten lava texture downward along the waterfalls (Image 1!)
    this.lavaTex.offset.y -= dt * 0.42;

    // Gentle day/night cycle + shader sky dome & clouds drift
    this.timeOfDay = (this.timeOfDay + dt * 0.0022) % 1;
    this.updateSkyAndFog(elapsed);

    for (const child of this.cloudsGroup.children) {
      child.position.x += dt * 0.85;
      if (child.position.x > WORLD_X + 26) child.position.x = -26;
    }

    // Subtle sinusoidal flicker on lavafalls, lantern & blacksmith forge lights
    this.lavaLightMain.intensity = 3.6 + Math.sin(elapsed * 5.2) * 0.45 + Math.cos(elapsed * 8.1) * 0.2;
    this.lavaLightEast.intensity = 2.6 + Math.sin(elapsed * 4.6 + 1.2) * 0.35;
    this.lanternLight.intensity = 2.5 + Math.sin(elapsed * 6.4 + 0.5) * 0.25;
    this.forgeLight.intensity = 2.7 + Math.sin(elapsed * 7.1 + 2.0) * 0.32;

    // Update drifting snowfall (scales with weatherMode) & cave crystal motes
    if (this.snowPoints.visible) {
      const snowSpd = this.weatherMode === 'blizzard' ? 4.2 : 1.45;
      const windX = this.weatherMode === 'blizzard' ? 2.4 : 0.4;
      const sp = this.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) {
        let y = sp.getY(i) - dt * snowSpd;
        let x = sp.getX(i) + Math.sin(elapsed * 0.7 + i) * dt * windX;
        if (y < 22) y = 46;
        if (x < 0) x += WORLD_X;
        if (x > WORLD_X) x -= WORLD_X;
        sp.setXY(i, x, y);
      }
      sp.needsUpdate = true;
    }

    const mp = this.crystalMotes.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < mp.count; i++) {
      let y = mp.getY(i) + Math.sin(elapsed * 1.1 + i) * dt * 0.35;
      mp.setY(i, y);
    }
    mp.needsUpdate = true;

    // Title screen live Deep Freeze panorama orbit!
    if (this.screen === 'title') {
      this.panoramaAngle += dt * 0.11;
      const r = 18;
      this.camera.position.set(
        40.5 + Math.sin(this.panoramaAngle) * r,
        30.5 + Math.sin(this.panoramaAngle * 0.6) * 2.0,
        42 + Math.cos(this.panoramaAngle) * r * 0.72,
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(40.5, 25.5, 38);
      this.handGroup.visible = false;
      this.highlightMesh.visible = false;
    } else if (this.screen === 'playing') {
      this.handGroup.visible = !this.ridingBoat;
      if (!this.ridingBoat) {
        this.updatePlayer(dt);
      }
      this.raycastVoxel(6.2);
      if (this.targetHit && !this.ridingBoat) {
        this.highlightMesh.visible = true;
        this.highlightMesh.position.set(this.targetHit.x + 0.5, this.targetHit.y + 0.5, this.targetHit.z + 0.5);
      } else {
        this.highlightMesh.visible = false;
      }
    }

    this.updateBoats(dt, elapsed);
    this.updateVillageNpcs(dt, elapsed);
    this.updateAnimals(dt);
    this.updateNoteParticles(dt, elapsed);
    this.updateMobs(dt, elapsed);
    this.updateProjectiles(dt);
    this.updateFallingIcicles(dt);
    this.updateParticles(dt);

    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMsg = null;
    }

    // Periodic save
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer > 12) {
      this.autoSaveTimer = 0;
      this.saveState();
    }

    if (this.composer && !this.isSoftwareGl && this.shaderMode !== 'off') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (now - this.lastSnapTime > 120) {
      this.emitSnapshot(false);
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private emitSnapshot(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastSnapTime < 100) return;
    this.lastSnapTime = now;

    const targetId = this.targetHit ? this.world.get(this.targetHit.x, this.targetHit.y, this.targetHit.z) : BlockId.Air;
    let targetHint: string | null = null;
    if (targetId === BlockId.Jukebox) {
      const hasChest = [BlockId.Chest, BlockId.CopperChest].includes(
        this.world.get(this.targetHit!.x, this.targetHit!.y + 1, this.targetHit!.z),
      );
      targetHint = hasChest ? 'Right-click to play / next in playlist' : 'Stack a Chest on top for Playlist mode';
    } else if (targetId === BlockId.BrittleIce) {
      targetHint = 'Cracks underfoot · Use Silk Touch Pickaxe to keep';
    } else if (targetId === BlockId.IcicleDown) {
      targetHint = 'Hit or place a Torch nearby to drop';
    } else if (targetId === BlockId.BlueIce) {
      targetHint = 'Ultra-slick ice · Ride an Ice Boat for max speed!';
    } else if (targetId === BlockId.Lantern) {
      targetHint = 'Warm golden light · Melts nearby frost';
    } else if (targetId === BlockId.Lava) {
      targetHint = 'Molten cascade · Warmth source';
    } else if (targetId === BlockId.Bell) {
      targetHint = 'Right-click or hit to ring!';
    } else if (targetId === BlockId.Bed) {
      targetHint = 'Right-click to sleep until morning';
    } else if (targetId === BlockId.CraftingTable) {
      targetHint = 'Right-click to open Crafting Grid';
    } else if (targetId === BlockId.Wheat) {
      targetHint = 'Harvest for fresh Bread (+XP)';
    } else if (targetId === BlockId.Chest || targetId === BlockId.CopperChest) {
      targetHint = this.openedChests.has(`${this.targetHit!.x},${this.targetHit!.y},${this.targetHit!.z}`)
        ? 'Empty Chest'
        : 'Right-click to loot';
    }

    const boatSpeed = this.ridingBoat
      ? Math.round(Math.hypot(this.ridingBoat.vel.x, this.ridingBoat.vel.z) * 10) / 10
      : 0;

    // Facing cardinal direction for F3 debug screen
    const normYaw = (((this.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    const facing: 'North' | 'South' | 'East' | 'West' =
      normYaw < Math.PI * 0.25 || normYaw >= Math.PI * 1.75
        ? 'North'
        : normYaw < Math.PI * 0.75
          ? 'West'
          : normYaw < Math.PI * 1.25
            ? 'South'
            : 'East';

    this.onSnapshot({
      screen: this.screen,
      pointerLocked: this.pointerLocked,
      mode: this.mode,
      health: this.health,
      maxHealth: this.maxHealth,
      hunger: this.hunger,
      maxHunger: this.maxHunger,
      xp: Math.round(this.xp),
      xpLevel: this.xpLevel,
      frost: Math.round(this.frost),
      isFreezing: this.frost >= 60,
      isWarming: false,
      crackingBrittleIce: this.standingOnBrittle,
      biome: this.world.getBiomeAt(Math.floor(this.playerPos.x), Math.floor(this.playerPos.y), Math.floor(this.playerPos.z)),
      coords: { x: Math.floor(this.playerPos.x - 40), y: Math.floor(this.playerPos.y), z: Math.floor(this.playerPos.z - 40) },
      facing,
      targetName: targetId !== BlockId.Air ? BLOCK_DEFS[targetId].name : null,
      targetHint,
      selectedSlot: this.selectedSlot,
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      inventory: { ...this.inventory },
      improvedFog: this.improvedFog,
      shaderMode: this.shaderMode,
      weatherMode: this.weatherMode,
      timeOfDay: this.timeOfDay,
      frostbiteCount: this.mobs.length,
      villagerCount: this.villagers.length,
      jukeboxPlaying: this.audio.isPlaying,
      jukeboxTrackTitle: this.audio.currentTrack?.title ?? null,
      jukeboxArtist: this.audio.currentTrack?.artist ?? null,
      jukeboxPlaylistActive: this.jukeboxPlaylistActive,
      jukeboxPlaylistCount: this.playlistTracks.length,
      toast: this.toastMsg,
      muted: this.audio.isMuted(),
      damageFlash: this.damageFlash,
      inCave: this.playerPos.y < 20.5,
      ridingBoat: !!this.ridingBoat,
      boatSpeed,
      gliding: this.gliding,
      f3Open: this.f3Open,
    });
  }

  // --- Persistence (localStorage) ---
  private saveState() {
    try {
      const deltas: [string, number][] = Array.from(this.worldDeltas.entries());
      const payload = {
        deltas,
        pos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
        yaw: this.yaw,
        pitch: this.pitch,
        mode: this.mode,
        hotbar: this.hotbar,
        inventory: this.inventory,
        openedChests: Array.from(this.openedChests),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.deltas)) {
        for (const [k, v] of data.deltas) {
          const [x, y, z] = String(k).split(',').map(Number);
          if (this.world.inBounds(x, y, z)) {
            this.world.set(x, y, z, v as BlockId);
            this.worldDeltas.set(k, v as BlockId);
          }
        }
      }
      if (Array.isArray(data.pos) && data.pos.length === 3) {
        this.playerPos.set(data.pos[0], data.pos[1], data.pos[2]);
      }
      if (typeof data.yaw === 'number') this.yaw = data.yaw;
      if (typeof data.pitch === 'number') this.pitch = data.pitch;
      if (data.mode === 'creative' || data.mode === 'survival') this.mode = data.mode;
      if (Array.isArray(data.hotbar) && data.hotbar.length === 9) this.hotbar = data.hotbar;
      if (data.inventory && typeof data.inventory === 'object') {
        this.inventory = { ...createDefaultInventory(), ...data.inventory };
      }
      if (Array.isArray(data.openedChests)) this.openedChests = new Set(data.openedChests);
    } catch {
      // Ignore corrupted save
    }
  }

  // --- Event Listeners ---
  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) this.bloomPass.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    this.keys[e.code] = true;

    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.replace('Digit', ''));
      if (n >= 1 && n <= 9) this.selectSlot(n - 1);
    }

    if (e.code === 'Space' && this.screen === 'playing') {
      if (this.mode === 'creative') {
        const now = performance.now();
        if (now - this.lastSpaceTime < 280) {
          this.flying = !this.flying;
          this.showToast(this.flying ? 'Creative Flight: On' : 'Creative Flight: Off');
        }
        this.lastSpaceTime = now;
      } else if (!this.onGround && (this.inventory[SpecialItemId.Elytra] ?? 0) > 0 && !this.ridingBoat) {
        this.gliding = !this.gliding;
        this.showToast(this.gliding ? 'Elytra gliding!' : 'Elytra folded');
      }
    }

    if (e.code === 'F3') {
      e.preventDefault();
      this.f3Open = !this.f3Open;
      this.emitSnapshot(true);
      return;
    }

    if (this.screen === 'playing') {
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') && this.ridingBoat) {
        this.exitBoat();
        return;
      }
      if (e.code === 'KeyF') {
        this.performSecondaryAction();
      }
      if (e.code === 'KeyG') this.setMode(this.mode === 'survival' ? 'creative' : 'survival');
      if (e.code === 'KeyT') this.toggleImprovedFog();
      if (e.code === 'KeyJ') this.toggleJukebox();
      if (e.code === 'KeyP') this.pauseGame();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * 0.0024;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0024, -1.48, 1.48);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.pointerMovedDist += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0042, -1.48, 1.48);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();

    if (!this.pointerLocked && e.button === 0) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerMovedDist = 0;
    }

    if (e.button === 0 && this.pointerLocked) {
      this.performPrimaryAction();
    } else if (e.button === 2) {
      this.performSecondaryAction();
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (this.isDraggingLook && e.button === 0) {
      this.isDraggingLook = false;
      if (this.pointerMovedDist < 6) {
        this.performPrimaryAction();
      }
    }
  };

  private performPrimaryAction() {
    this.handSwing = 1.0;
    if (this.tryHitFrostbite()) return;
    if (this.targetHit) {
      const tid = this.world.get(this.targetHit.x, this.targetHit.y, this.targetHit.z);
      if (tid === BlockId.Bell) {
        this.audio.playBell();
        this.showToast('Dong! Village Bell rang across the valley');
      } else if (tid === BlockId.IcicleDown) {
        this.triggerIcicleFall(this.targetHit.x, this.targetHit.y, this.targetHit.z, 0.02);
        this.showToast('Icicle detached!');
      } else {
        this.handleBlockBreak(this.targetHit.x, this.targetHit.y, this.targetHit.z);
      }
    }
  }

  private performSecondaryAction() {
    if (this.ridingBoat) {
      this.exitBoat();
      return;
    }
    const villager = this.findNearbyVillager();
    if (villager) {
      this.tradeWithVillager(villager);
      return;
    }
    const boat = this.findNearbyRideableBoat();
    if (boat) {
      this.ridingBoat = boat;
      this.yaw = boat.yaw;
      this.pitch = -0.08;
      this.showToast(`Riding ${boat.variant === 'cherry' ? 'Cherry' : 'Acacia'} Ice Boat · WASD to race, Shift to exit`);
      this.emitSnapshot(true);
      return;
    }
    if (this.targetHit) {
      this.handleBlockPlaceOrUse(
        this.targetHit.x, this.targetHit.y, this.targetHit.z,
        this.targetHit.nx, this.targetHit.ny, this.targetHit.nz,
      );
    } else {
      const slot = this.hotbar[this.selectedSlot];
      if (slot && !isBlockId(slot.id)) this.useSpecialItem(slot.id as SpecialItemId);
    }
  }

  private onWheel = (e: WheelEvent) => {
    if (this.screen !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.selectSlot((this.selectedSlot + dir + 9) % 9);
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.screen === 'playing') e.preventDefault();
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitSnapshot(true);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.saveState();
    this.audio.dispose();

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    this.mobs.forEach(disposeFrostbite);
    this.villagers.forEach((v) => disposeGroupMeshes(v.group));
    this.animals.forEach((a) => disposeGroupMeshes(a.group));
    if (this.ironGolem) disposeGroupMeshes(this.ironGolem.group);
    this.boats.forEach(disposeBoat);
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    disposeGroupMeshes(this.cloudsGroup);
    this.cloudMat.dispose();
    this.noteParticles.forEach((n) => {
      this.scene.remove(n.sprite);
      (n.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.chunkMeshes.forEach((g) => {
      g.opaque?.geometry.dispose();
      g.transparent?.geometry.dispose();
      g.emissive?.geometry.dispose();
      g.warmEmissive?.geometry.dispose();
      g.lava?.geometry.dispose();
    });
    this.opaqueMat.dispose();
    this.transparentMat.dispose();
    this.emissiveMat.dispose();
    this.warmEmissiveMat.dispose();
    this.lavaMat.dispose();
    this.lavaTex.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
