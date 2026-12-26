import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundManager } from './audio';
import {
  createCandyArch,
  createCloudCluster,
  createCoinMesh,
  createGuardianModel,
  createGumdropCluster,
  createLollipopTree,
  createMacaronTower,
  createMaterialLibrary,
  createObstacleMesh,
  createPowerUpOrb,
  createRunnerModel,
  createStarGem,
  type GuardianRig,
  type MaterialLibrary,
  type ObstacleKind,
  type RunnerRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  BOOSTERS,
  MISSIONS,
  SKINS,
  UPGRADES,
  UPGRADE_COST,
  getSkinDef,
  loadSaveData,
  persistSaveData,
  type ActivePowerUp,
  type BoosterId,
  type CameraMode,
  type GamePhase,
  type HudSnapshot,
  type MissionDef,
  type PowerUpType,
  type SaveData,
  type SkinId,
  type UpgradeId,
} from './types';

const LANE_WIDTH = 3.0;
const TRACK_WIDTH = 9.4;
const CHUNK_LENGTH = 26;
const NUM_CHUNKS = 9;
const GRAVITY = 42;
const BASE_SPEED = 22;
const MAX_SPEED = 41;
const JUMP_VELOCITY = 15.2;
const DOUBLE_JUMP_VELOCITY = 13.8;
const SLIDE_DURATION = 0.72;
const GAP_LEN = 8.4; // comfortably jumpable at base speed

interface ObstacleItem {
  kind: ObstacleKind;
  lane: number; // -1, 0, 1
  localZ: number;
  mesh: THREE.Group;
  hit: boolean;
  nearMissed: boolean;
  rollSpeed: number;
}

interface CollectibleItem {
  kind: 'coin' | 'star' | 'powerup';
  powerType?: PowerUpType;
  lane: number;
  baseY: number;
  localZ: number;
  mesh: THREE.Group;
  collected: boolean;
  magnetized: boolean;
}

interface ChunkData {
  index: number;
  group: THREE.Group;
  z: number;
  hasGap: boolean;
  obstacles: ObstacleItem[];
  collectibles: CollectibleItem[];
  scenery: THREE.Object3D[];
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale0: number;
  active: boolean;
}

// Module-level reusable math helpers (zero GC inside animation loop)
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _colorTarget = new THREE.Color();

const BIOME_FOG = [
  { dist: 0, name: 'Peppermint Courtyard', color: new THREE.Color(0xffd7e4) },
  { dist: 350, name: 'Caramel Canyon', color: new THREE.Color(0xffdfc2) },
  { dist: 750, name: 'Berry Starlight Terrace', color: new THREE.Color(0xe6c7ee) },
];

export class CandyRunnerEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;
  private mats: MaterialLibrary;
  private sound: SoundManager;
  private save: SaveData;

  private runner: RunnerRig;
  private guardian: GuardianRig;
  private contactShadow: THREE.Mesh;
  private riverMesh: THREE.Mesh;
  private groundLeft: THREE.Mesh;
  private groundRight: THREE.Mesh;
  private clouds: THREE.Group[] = [];
  private chunks: ChunkData[] = [];
  private particles: Particle[] = [];
  private particleGroup: THREE.Group;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.Fog;

  // Game state
  private phase: GamePhase = 'title';
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private speed = BASE_SPEED;
  private lane = 0; // -1, 0, 1
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private slideTimer = 0;
  private flipProgress = 0;
  private runCycle = 0;
  private worldTime = 0;
  private chunkCounter = 0;

  // Abilities & danger state
  private activePowers = new Map<PowerUpType, { remaining: number; duration: number }>();
  private abilityCharge = 35; // start partially charged so player sees the bar ready to build
  private stumbleTimer = 0; // >0 means guardian is right behind player
  private guardianZ = 10.5;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private streak = 0;
  private streakTimer = 0;
  private isNewBest = false;
  private revivedThisRun = false;
  private headstartAvailableWindow = 0;
  private deathReason = '';
  private newlyCompletedMissions: MissionDef[] = [];
  private runStats = { jumps: 0, slides: 0, powerups: 0, closeCalls: 0 };
  private invulnTimer = 0;
  private storePreviewActive = false;

  // Loop management
  private frameId = 0;
  private lastTs = 0;
  private hudEmitAccum = 0;
  private disposed = false;
  private contextLost = false;

  // Shared geometries for pooled chunks & particles
  private deckGeo: THREE.BoxGeometry;
  private curbGeo: THREE.BoxGeometry;
  private warnGeo: THREE.PlaneGeometry;
  private particleGeo: THREE.BoxGeometry;

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  // Bound event listeners
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleTouchStartBound: (e: TouchEvent) => void;
  private handleTouchEndBound: (e: TouchEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.save = loadSaveData();
    this.sound = new SoundManager(this.save.muted);

    // Detect software WebGL from GPU renderer string (never UA)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffd7e4);
    this.fog = new THREE.Fog(0xffd7e4, 48, 178);
    this.scene.fog = this.fog;

    // Procedural Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 280);
    this.camera.position.set(0, 5.8, 9.8);
    this.camera.lookAt(0, 1.8, -10);

    // Textures & PBR Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createMaterialLibrary(this.textures);

    // Shared geometries
    this.deckGeo = new THREE.BoxGeometry(TRACK_WIDTH, 1.4, CHUNK_LENGTH);
    this.curbGeo = new THREE.BoxGeometry(0.65, 0.36, CHUNK_LENGTH);
    this.warnGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 1.6);
    this.warnGeo.rotateX(-Math.PI / 2);
    this.particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);

    // Sky dome
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(220, 24, 16),
      new THREE.MeshBasicMaterial({ map: this.textures.skyDome, side: THREE.BackSide, fog: false }),
    );
    this.scene.add(sky);

    // Warm/cool 3-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xbbe7ff, 0xf8c8dc, 0.92);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.65);
    this.keyLight.position.set(18, 34, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 90;
    const d = 22;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0xf9a8d4, 0.55);
    rimLight.position.set(-16, 14, -22);
    this.scene.add(rimLight);

    // Flowing chocolate river far below the elevated wafer bridge
    this.riverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 340),
      this.mats.chocolateRiver,
    );
    this.riverMesh.rotation.x = -Math.PI / 2;
    this.riverMesh.position.set(0, -6.2, -95);
    this.scene.add(this.riverMesh);

    // Wide rolling frosting banks flanking the river
    const bankGeo = new THREE.PlaneGeometry(140, 340);
    this.groundLeft = new THREE.Mesh(bankGeo, this.mats.frostingGround);
    this.groundLeft.rotation.x = -Math.PI / 2;
    this.groundLeft.position.set(-80, -3.2, -95);
    this.groundLeft.receiveShadow = true;
    this.groundRight = new THREE.Mesh(bankGeo, this.mats.frostingGround);
    this.groundRight.rotation.x = -Math.PI / 2;
    this.groundRight.position.set(80, -3.2, -95);
    this.groundRight.receiveShadow = true;
    this.scene.add(this.groundLeft, this.groundRight);

    // Soft distant sugar mountains on horizon
    this.buildHorizonMountains();

    // Floating marshmallow clouds
    for (let i = 0; i < 10; i++) {
      const cloud = createCloudCluster(this.mats);
      const side = i % 2 === 0 ? -1 : 1;
      cloud.position.set(side * (18 + (i * 9) % 42), 20 + (i % 4) * 5.5, -20 - i * 19);
      const s = 0.8 + (i % 3) * 0.35;
      cloud.scale.setScalar(s);
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }

    // Runner & Guardian
    this.runner = createRunnerModel(getSkinDef(this.save.selectedSkin), this.mats);
    this.scene.add(this.runner.root);

    this.guardian = createGuardianModel(this.mats);
    this.guardian.root.position.set(0, 0, this.guardianZ);
    this.scene.add(this.guardian.root);

    // Soft radial contact shadow decal pinned to track surface under player
    const shadowGeo = new THREE.PlaneGeometry(2.1, 2.1);
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadow = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    this.contactShadow.position.set(0, 0.03, 0);
    this.scene.add(this.contactShadow);

    // Particle pool
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);
    for (let i = 0; i < 64; i++) {
      const mesh = new THREE.Mesh(
        this.particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      );
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale0: 1,
        active: false,
      });
    }

    // Build initial chunks
    this.initChunks();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Attach listeners
    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleTouchStartBound = this.handleTouchStart.bind(this);
    this.handleTouchEndBound = this.handleTouchEnd.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.handleContextRestoredBound = () => {
      this.contextLost = false;
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    this.renderer.domElement.addEventListener('touchstart', this.handleTouchStartBound, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.handleTouchEndBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.emitHud();
    this.lastTs = performance.now();
    this.scheduleNextFrame();
  }

  private buildHorizonMountains(): void {
    const colors = [0xf9a8d4, 0x99f6e4, 0xfde68a, 0xd8b4fe];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 24 + (i * 11) % 26;
      const r = 16 + (i * 7) % 14;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 8),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.85, metalness: 0.0 }),
      );
      cone.position.set(side * (42 + (i * 13) % 46), h * 0.5 - 3.5, -120 - (i * 9) % 50);
      this.scene.add(cone);

      // Snow/frosting cap
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.42, h * 0.34, 8),
        this.mats.frostingWhite,
      );
      cap.position.set(cone.position.x, cone.position.y + h * 0.34, cone.position.z);
      this.scene.add(cap);
    }
  }

  private initChunks(): void {
    for (const c of this.chunks) {
      this.scene.remove(c.group);
    }
    this.chunks = [];
    this.chunkCounter = 0;

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const z = -i * CHUNK_LENGTH + 8;
      const isStarter = i < 2;
      const chunk = this.buildChunk(i, z, isStarter);
      this.chunks.push(chunk);
      this.scene.add(chunk.group);
    }
  }

  private buildChunk(index: number, z: number, safeStarter: boolean): ChunkData {
    const group = new THREE.Group();
    group.position.z = z;
    const chunkId = this.chunkCounter++;

    const allowGap = !safeStarter && this.distance > 45 && chunkId > 3 && Math.random() < 0.24;
    const obstacles: ObstacleItem[] = [];
    const collectibles: CollectibleItem[] = [];
    const scenery: THREE.Object3D[] = [];

    if (allowGap) {
      // Split deck around chocolate river chasm
      const frontLen = 6;
      const backLen = CHUNK_LENGTH - frontLen - GAP_LEN;
      const frontDeck = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 1.4, frontLen),
        this.mats.waferDeck,
      );
      frontDeck.position.set(0, -0.7, CHUNK_LENGTH / 2 - frontLen / 2);
      frontDeck.receiveShadow = true;
      group.add(frontDeck);

      const backDeck = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 1.4, backLen),
        this.mats.waferDeck,
      );
      backDeck.position.set(0, -0.7, -CHUNK_LENGTH / 2 + backLen / 2);
      backDeck.receiveShadow = true;
      group.add(backDeck);

      // Clear warning chevron edge before pit
      const warn = new THREE.Mesh(this.warnGeo, this.mats.chevronWarning);
      warn.position.set(0, 0.025, CHUNK_LENGTH / 2 - frontLen + 0.8);
      group.add(warn);

      // Guiding coin arc over the gap!
      const arcLane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const gapCenterLocalZ = CHUNK_LENGTH / 2 - frontLen - GAP_LEN / 2;
      for (let k = -2; k <= 2; k++) {
        const t = k / 2;
        const cz = gapCenterLocalZ - k * 2.1;
        const cy = 1.2 + (1 - t * t) * 2.55;
        const mesh = createCoinMesh(this.mats);
        mesh.position.set(arcLane * LANE_WIDTH, cy, cz);
        group.add(mesh);
        collectibles.push({
          kind: 'coin',
          lane: arcLane,
          baseY: cy,
          localZ: cz,
          mesh,
          collected: false,
          magnetized: false,
        });
      }
    } else {
      // Full continuous wafer track deck
      const deck = new THREE.Mesh(this.deckGeo, this.mats.waferDeck);
      deck.position.set(0, -0.7, 0);
      deck.receiveShadow = true;
      group.add(deck);

      // Candy frosting side curbs
      const leftCurb = new THREE.Mesh(this.curbGeo, this.mats.frostingWhite);
      leftCurb.position.set(-TRACK_WIDTH / 2 - 0.12, 0.18, 0);
      const rightCurb = new THREE.Mesh(this.curbGeo, this.mats.frostingWhite);
      rightCurb.position.set(TRACK_WIDTH / 2 + 0.12, 0.18, 0);
      group.add(leftCurb, rightCurb);

      if (!safeStarter) {
        this.populateObstaclesAndCoins(group, obstacles, collectibles, chunkId);
      } else if (index === 1) {
        // Inviting starter coin trail dead ahead!
        for (let k = 0; k < 5; k++) {
          const cz = 8 - k * 3.8;
          const mesh = createCoinMesh(this.mats);
          mesh.position.set(0, 1.05, cz);
          group.add(mesh);
          collectibles.push({
            kind: 'coin',
            lane: 0,
            baseY: 1.05,
            localZ: cz,
            mesh,
            collected: false,
            magnetized: false,
          });
        }
      }
    }

    // Lush surrounding 3D candy scenery along both sides
    this.populateScenery(group, scenery, chunkId);

    return {
      index,
      group,
      z,
      hasGap: allowGap,
      obstacles,
      collectibles,
      scenery,
    };
  }

  private populateObstaclesAndCoins(
    group: THREE.Group,
    obstacles: ObstacleItem[],
    collectibles: CollectibleItem[],
    chunkId: number,
  ): void {
    // 1 or 2 obstacle rows per chunk
    const rowZs = chunkId % 2 === 0 ? [4, -7] : [0];
    const openLane = [-1, 0, 1][Math.floor(Math.random() * 3)];

    rowZs.forEach((rz, rowIdx) => {
      const pattern = Math.random();
      if (pattern < 0.36) {
        // Two lanes blocked with walls/hurdles/arches, one guaranteed open lane
        const lanes = [-1, 0, 1];
        for (const l of lanes) {
          if (l === openLane) continue;
          const roll = Math.random();
          const kind: ObstacleKind =
            roll < 0.42 ? 'wall' : roll < 0.72 ? 'hurdle' : 'arch';
          const mesh = createObstacleMesh(kind, this.mats);
          mesh.position.set(l * LANE_WIDTH, 0, rz);
          group.add(mesh);
          obstacles.push({
            kind,
            lane: l,
            localZ: rz,
            mesh,
            hit: false,
            nearMissed: false,
            rollSpeed: 0,
          });
        }
        // Coins guiding down the open lane
        for (let k = -1; k <= 1; k++) {
          const cz = rz + k * 2.8;
          const mesh = createCoinMesh(this.mats);
          mesh.position.set(openLane * LANE_WIDTH, 1.05, cz);
          group.add(mesh);
          collectibles.push({
            kind: 'coin',
            lane: openLane,
            baseY: 1.05,
            localZ: cz,
            mesh,
            collected: false,
            magnetized: false,
          });
        }
      } else if (pattern < 0.66) {
        // Rolling peppermint wheel OR hurdle across a lane with juicy coin arc over it
        const l = [-1, 0, 1][Math.floor(Math.random() * 3)];
        const isRoller = this.distance > 90 && Math.random() < 0.48;
        const kind: ObstacleKind = isRoller ? 'roller' : 'hurdle';
        const mesh = createObstacleMesh(kind, this.mats);
        mesh.position.set(l * LANE_WIDTH, 0, rz);
        group.add(mesh);
        obstacles.push({
          kind,
          lane: l,
          localZ: rz,
          mesh,
          hit: false,
          nearMissed: false,
          rollSpeed: isRoller ? 8.5 : 0,
        });

        // Arc of coins jumping over hurdle
        if (!isRoller) {
          for (let k = -1; k <= 1; k++) {
            const cy = k === 0 ? 2.65 : 1.75;
            const cz = rz + k * 2.6;
            const cMesh = createCoinMesh(this.mats);
            cMesh.position.set(l * LANE_WIDTH, cy, cz);
            group.add(cMesh);
            collectibles.push({
              kind: 'coin',
              lane: l,
              baseY: cy,
              localZ: cz,
              mesh: cMesh,
              collected: false,
              magnetized: false,
            });
          }
        }
      } else {
        // Overhead licorice arch to slide under, coins hugging the floor!
        const targetLane = openLane;
        const mesh = createObstacleMesh('arch', this.mats);
        mesh.position.set(targetLane * LANE_WIDTH, 0, rz);
        group.add(mesh);
        obstacles.push({
          kind: 'arch',
          lane: targetLane,
          localZ: rz,
          mesh,
          hit: false,
          nearMissed: false,
          rollSpeed: 0,
        });

        // Floor coin strip under arch
        for (let k = -1; k <= 1; k++) {
          const cMesh = createCoinMesh(this.mats);
          const cz = rz + k * 2.6;
          cMesh.position.set(targetLane * LANE_WIDTH, 0.72, cz);
          group.add(cMesh);
          collectibles.push({
            kind: 'coin',
            lane: targetLane,
            baseY: 0.72,
            localZ: cz,
            mesh: cMesh,
            collected: false,
            magnetized: false,
          });
        }

        // Occasional side wall for variety
        if (rowIdx === 0 && Math.random() < 0.5) {
          const sideLane = targetLane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0;
          const wall = createObstacleMesh('wall', this.mats);
          wall.position.set(sideLane * LANE_WIDTH, 0, rz);
          group.add(wall);
          obstacles.push({
            kind: 'wall',
            lane: sideLane,
            localZ: rz,
            mesh: wall,
            hit: false,
            nearMissed: false,
            rollSpeed: 0,
          });
        }
      }
    });

    // Chance for a shimmering Power-up Orb OR Star Gem
    const bonusRoll = Math.random();
    if (bonusRoll < 0.24) {
      const types: PowerUpType[] = ['magnet', 'shield', 'dash', 'multiplier', 'spring'];
      const pType = types[Math.floor(Math.random() * types.length)];
      const lane = openLane;
      const orb = createPowerUpOrb(pType);
      orb.position.set(lane * LANE_WIDTH, 1.55, -10.5);
      group.add(orb);
      collectibles.push({
        kind: 'powerup',
        powerType: pType,
        lane,
        baseY: 1.55,
        localZ: -10.5,
        mesh: orb,
        collected: false,
        magnetized: false,
      });
    } else if (bonusRoll < 0.48) {
      const star = createStarGem(this.mats);
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      star.position.set(lane * LANE_WIDTH, 1.75, -10.5);
      group.add(star);
      collectibles.push({
        kind: 'star',
        lane,
        baseY: 1.75,
        localZ: -10.5,
        mesh: star,
        collected: false,
        magnetized: false,
      });
    }
  }

  private populateScenery(group: THREE.Group, scenery: THREE.Object3D[], chunkId: number): void {
    // Towering Candy Cane Temple Arch every 3 chunks
    if (chunkId % 3 === 1) {
      const arch = createCandyArch(this.mats, TRACK_WIDTH);
      arch.position.set(0, -1.2, 0);
      group.add(arch);
      scenery.push(arch);
    }

    // Left & right lollipop trees seated flush on frosting banks (y = -3.2)
    ([-1, 1] as const).forEach((side) => {
      const variant = ((chunkId + (side > 0 ? 1 : 0)) % 3) as 0 | 1 | 2;
      const tree = createLollipopTree(this.mats, variant, 7.5 + (chunkId % 3) * 1.4);
      const x = side * (11.5 + (chunkId * 3) % 5);
      const zOff = (Math.random() - 0.5) * 8;
      tree.position.set(x, -3.2, zOff);
      tree.rotation.y = side * 0.25 + (Math.random() - 0.5) * 0.4;
      group.add(tree);
      scenery.push(tree);

      // Gumdrop crystal clusters closer to bank edge
      if (Math.random() < 0.85) {
        const gColors = [0xfb7185, 0x38bdf8, 0xfbbf24, 0xc084fc];
        const gum = createGumdropCluster(this.mats, gColors[chunkId % gColors.length]);
        gum.position.set(side * (16 + Math.random() * 10), -3.2, -zOff);
        gum.scale.setScalar(0.8 + Math.random() * 0.55);
        group.add(gum);
        scenery.push(gum);
      }

      // Tall distant Macaron Pagoda towers for breathtaking parallax vistas!
      if (chunkId % 2 === 0 && (side === -1 ? chunkId % 4 === 0 : chunkId % 4 === 2)) {
        const tower = createMacaronTower(this.mats, 1.15 + Math.random() * 0.45);
        tower.position.set(side * (28 + Math.random() * 14), -3.2, 0);
        group.add(tower);
        scenery.push(tower);
      }
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.worldTime += dt;

    if (!this.contextLost) {
      if (this.phase === 'playing') {
        this.updateGameplay(dt);
      } else if (this.phase === 'title') {
        this.updateTitleShowcase(dt);
      } else if (this.phase === 'gameover') {
        this.updateIdleAnimations(dt);
      }

      this.updateParticles(dt);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08 && this.phase === 'playing') {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateTitleShowcase(dt: number): void {
    // Gentle scenic jog along the candy promenade
    this.runCycle += dt * 7.5;
    this.playerX = THREE.MathUtils.damp(this.playerX, 0, 6, dt);
    this.runner.root.position.set(this.playerX, 0, 0);
    this.animateRunner(dt, 14, true);

    // Subtle river shimmer & cloud drift
    this.textures.chocolateRiver.offset.y -= dt * 0.25;
    for (const c of this.clouds) {
      c.position.z += dt * 1.4;
      if (c.position.z > 35) c.position.z = -175;
    }

    // Gentle guardian sway in background
    this.guardian.root.visible = false;
    this.contactShadow.position.set(0, 0.03, 0);
    this.contactShadow.scale.setScalar(1);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.68;
  }

  private updateIdleAnimations(dt: number): void {
    this.textures.chocolateRiver.offset.y -= dt * 0.1;
  }

  private updateGameplay(dt: number): void {
    const dashActive = this.activePowers.has('dash');
    const magnetActive = this.activePowers.has('magnet') || dashActive;
    const shieldActive = this.activePowers.has('shield');
    const multActive = this.activePowers.has('multiplier');
    const springActive = this.activePowers.has('spring');

    // Speed ramp + dash surge
    const targetBaseSpeed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.017);
    const targetSpeed = dashActive ? targetBaseSpeed + 18 : targetBaseSpeed;
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 5, dt);

    const stepZ = this.speed * dt;
    this.distance += stepZ * 0.45; // crisp readable meter scale

    // Score ticks up steadily with distance + multiplier
    const mult = (multActive ? 2 : 1) * (dashActive ? 2 : 1);
    this.score += stepZ * 0.85 * mult;

    // Power-up timers
    for (const [type, state] of this.activePowers.entries()) {
      state.remaining -= dt;
      if (state.remaining <= 0) {
        this.activePowers.delete(type);
      }
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.headstartAvailableWindow > 0) this.headstartAvailableWindow -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.streak = 0;
    }

    // Visual power-up states on runner
    this.runner.shieldMesh.visible = shieldActive || this.invulnTimer > 0;
    this.runner.magnetRingGroup.visible = magnetActive;
    this.runner.magnetRingGroup.rotation.y += dt * 4.5;
    this.runner.dashFlames.visible = dashActive;

    // Update guardian chase distance
    this.guardian.root.visible = true;
    const targetGuardianZ = this.stumbleTimer > 0 ? 4.4 : 11.2;
    this.guardianZ = THREE.MathUtils.damp(this.guardianZ, targetGuardianZ, 4, dt);
    this.guardian.root.position.set(
      THREE.MathUtils.damp(this.guardian.root.position.x, this.playerX * 0.85, 5, dt),
      Math.abs(Math.sin(this.worldTime * 9)) * 0.38,
      this.guardianZ,
    );
    this.guardian.leftArm.rotation.x = Math.sin(this.worldTime * 11) * 0.65;
    this.guardian.rightArm.rotation.x = -Math.sin(this.worldTime * 11) * 0.65;

    // Horizontal lane glide with banking
    const targetX = this.lane * LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 14, dt);
    const lateralVel = (this.playerX - prevX) / dt;

    // Jump & gravity + coyote + jump buffer
    if (this.isGrounded) {
      this.coyoteTimer = 0.12;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0 || this.jumpsUsed < 1) {
        this.performJump(springActive);
        this.jumpBufferTimer = 0;
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    if (!this.isGrounded || this.velY > 0) {
      this.velY -= GRAVITY * dt;
      this.playerY += this.velY * dt;
    }

    // Check whether ground exists beneath player at z=0
    const overGap = this.isPlayerOverGap();
    if (!overGap && this.playerY <= 0) {
      if (!this.isGrounded && this.velY < -8) {
        this.spawnBurst(this.playerX, 0.15, 0, 0xfff8f4, 6, 3.2);
      }
      this.playerY = 0;
      this.velY = 0;
      this.isGrounded = true;
      this.flipProgress = 0;
    } else if (overGap && !dashActive && this.playerY <= 0.05 && this.velY <= 0) {
      // Falling into the chocolate river!
      if (this.playerY < -2.6) {
        this.handleFatalHit('Fell into the chocolate river', true);
        return;
      }
      this.isGrounded = false;
    } else if (overGap && dashActive && this.playerY < 0.25) {
      // Dash flies heroically straight over river gaps!
      this.playerY = THREE.MathUtils.damp(this.playerY, 0.45, 10, dt);
      this.velY = 0;
    }

    this.runner.root.position.set(this.playerX, this.playerY, 0);
    this.runner.root.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.032, -0.34, 0.34);

    // Contact shadow tracks ground directly below player
    const shadowScale = THREE.MathUtils.clamp(1 - this.playerY * 0.12, 0.32, 1.0);
    this.contactShadow.visible = !overGap;
    this.contactShadow.position.set(this.playerX, 0.03, 0);
    this.contactShadow.scale.setScalar(shadowScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.68 * shadowScale;

    this.animateRunner(dt, this.speed, false);

    // Advance chunks & recycle passed ones
    for (const chunk of this.chunks) {
      chunk.z += stepZ;
      chunk.group.position.z = chunk.z;

      // Update collectibles & magnet attraction
      for (const item of chunk.collectibles) {
        if (item.collected) continue;
        item.mesh.rotation.y += dt * (item.kind === 'coin' ? 3.2 : 2.6);
        item.mesh.position.y = item.baseY + Math.sin(this.worldTime * 4 + item.localZ) * 0.18;

        const worldZ = chunk.z + item.localZ;
        const dx = this.playerX - item.mesh.position.x;
        const dy = this.playerY + 1.0 - item.mesh.position.y;
        const dz = -worldZ;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (magnetActive && item.kind === 'coin' && distSq < 185) {
          item.magnetized = true;
        }
        if (item.magnetized) {
          const pull = Math.min(1, dt * 16);
          item.mesh.position.x += dx * pull;
          item.mesh.position.y += dy * pull;
          item.localZ += dz * pull;
          item.mesh.position.z = item.localZ;
        }

        const hitRadiusSq = item.kind === 'powerup' ? 2.4 : 1.95;
        if (distSq < hitRadiusSq) {
          this.collectItem(item);
        }
      }

      // Update & check obstacles
      for (const obs of chunk.obstacles) {
        if (obs.hit) continue;
        if (obs.kind === 'roller' && obs.rollSpeed > 0) {
          const worldZ = chunk.z + obs.localZ;
          if (worldZ > -58 && worldZ < 14) {
            obs.localZ += obs.rollSpeed * dt;
            obs.mesh.position.z = obs.localZ;
            obs.mesh.rotation.x += dt * 7.5;
          }
        }

        const worldZ = chunk.z + obs.localZ;
        const dz = Math.abs(worldZ);
        if (dz < 1.15) {
          const dx = Math.abs(this.playerX - obs.lane * LANE_WIDTH);
          if (dx < 1.12) {
            const collided = this.checkObstacleCollision(obs);
            if (collided) {
              obs.hit = true;
              if (dashActive) {
                // Smash through candy obstacle with joyful burst!
                obs.mesh.visible = false;
                this.spawnBurst(this.playerX, 1.3, 0, 0xfbbf24, 14, 7.5);
                this.score += 120;
                this.triggerShake(0.14, 0.25);
              } else if (this.invulnTimer > 0) {
                // Ignore during post-revive / post-shield grace
              } else if (shieldActive) {
                this.activePowers.delete('shield');
                this.invulnTimer = 1.2;
                obs.mesh.visible = false;
                this.sound.playShieldBreak();
                this.spawnBurst(this.playerX, 1.2, 0, 0x38bdf8, 16, 8);
                this.triggerShake(0.22, 0.35);
                this.emitHud();
              } else if (obs.kind === 'hurdle' || obs.kind === 'arch') {
                // Temple Run stumble rule!
                if (this.stumbleTimer <= 0) {
                  this.stumbleTimer = 8.5;
                  this.invulnTimer = 1.1;
                  obs.mesh.visible = false;
                  this.sound.playStumble();
                  this.spawnBurst(this.playerX, 1.0, 0, 0xf43f5e, 10, 5.5);
                  this.triggerShake(0.25, 0.45);
                  this.emitHud();
                } else {
                  this.handleFatalHit(
                    obs.kind === 'hurdle' ? 'Tripped on a candy hurdle' : 'Caught on a licorice arch',
                    false,
                  );
                  return;
                }
              } else {
                this.handleFatalHit(
                  obs.kind === 'roller' ? 'Hit a rolling peppermint' : 'Crashed into a truffle wall',
                  false,
                );
                return;
              }
            } else if (!obs.nearMissed && worldZ > -0.35 && dx > 0.72) {
              obs.nearMissed = true;
              this.runStats.closeCalls++;
              this.abilityCharge = Math.min(100, this.abilityCharge + 6);
              this.score += 45;
              this.sound.playCloseCall();
            }
          }
        }
      }
    }

    // Recycle furthest-passed chunk to the front
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (c.z > CHUNK_LENGTH + 12) {
        let minZ = Infinity;
        for (const other of this.chunks) {
          if (other.z < minZ) minZ = other.z;
        }
        this.scene.remove(c.group);
        const recycled = this.buildChunk(c.index, minZ - CHUNK_LENGTH, false);
        this.chunks[i] = recycled;
        this.scene.add(recycled.group);
      }
    }

    // Scroll river & clouds
    this.textures.chocolateRiver.offset.y -= dt * (this.speed * 0.04);
    for (const c of this.clouds) {
      c.position.z += dt * (2.2 + this.speed * 0.05);
      if (c.position.z > 35) c.position.z = -175;
    }

    // Smooth biome atmosphere progression
    this.updateBiomeMood(dt);
  }

  private updateBiomeMood(dt: number): void {
    let idx = 0;
    for (let i = BIOME_FOG.length - 1; i >= 0; i--) {
      if (this.distance >= BIOME_FOG[i].dist) {
        idx = i;
        break;
      }
    }
    _colorTarget.copy(BIOME_FOG[idx].color);
    this.fog.color.lerp(_colorTarget, Math.min(1, dt * 1.2));
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_colorTarget, Math.min(1, dt * 1.2));
    }
  }

  private getBiomeName(): string {
    let name = BIOME_FOG[0].name;
    for (const b of BIOME_FOG) {
      if (this.distance >= b.dist) name = b.name;
    }
    return name;
  }

  private isPlayerOverGap(): boolean {
    for (const chunk of this.chunks) {
      if (!chunk.hasGap) continue;
      // In chunk local coordinates, gap runs from localZ = GAP_START_Z to GAP_START_Z - GAP_LEN?
      // Exact math matches buildChunk: frontLen=6 from +CHUNK_LENGTH/2
      const frontEndLocalZ = CHUNK_LENGTH / 2 - 6;
      const backStartLocalZ = frontEndLocalZ - GAP_LEN;
      const localPlayerZ = -chunk.z;
      if (localPlayerZ < frontEndLocalZ - 0.35 && localPlayerZ > backStartLocalZ + 0.35) {
        return true;
      }
    }
    return false;
  }

  private checkObstacleCollision(obs: ObstacleItem): boolean {
    const isSliding = this.slideTimer > 0;
    if (obs.kind === 'hurdle') {
      // Jumpable if feet clear 1.05m
      return this.playerY < 1.05;
    }
    if (obs.kind === 'arch') {
      // Slide under cleanly OR jump way over top!
      if (isSliding && this.playerY < 0.2) return false;
      if (this.playerY > 2.65) return false;
      return true;
    }
    if (obs.kind === 'roller') {
      return this.playerY < 1.75;
    }
    // Full height wall
    return this.playerY < 2.95;
  }

  private collectItem(item: CollectibleItem): void {
    item.collected = true;
    item.mesh.visible = false;

    const coinValueMult = 1 + (this.save.upgrades.coinValue - 1) * 0.25;
    const scoreMult = (this.activePowers.has('multiplier') ? 2 : 1) * (this.activePowers.has('dash') ? 2 : 1);

    if (item.kind === 'coin') {
      const gained = Math.max(1, Math.round(1 * coinValueMult));
      this.runCoins += gained;
      this.save.coins += gained;
      this.score += 25 * scoreMult;
      this.streak += 1;
      this.streakTimer = 1.8;
      this.abilityCharge = Math.min(100, this.abilityCharge + 3.2);
      this.sound.playCoin();
      this.spawnBurst(item.mesh.position.x, item.mesh.position.y, 0, 0xfbbf24, 5, 3.8);
    } else if (item.kind === 'star') {
      const gained = Math.round(10 * coinValueMult);
      this.runCoins += gained;
      this.save.coins += gained;
      this.score += 350 * scoreMult;
      this.abilityCharge = Math.min(100, this.abilityCharge + 18);
      this.sound.playStar();
      this.spawnBurst(item.mesh.position.x, item.mesh.position.y, 0, 0xf472b6, 12, 6);
    } else if (item.kind === 'powerup' && item.powerType) {
      this.runStats.powerups++;
      this.activatePowerUp(item.powerType);
      this.spawnBurst(item.mesh.position.x, item.mesh.position.y, 0, 0x38bdf8, 14, 6.5);
    }
  }

  private activatePowerUp(type: PowerUpType): void {
    const up = this.save.upgrades;
    let duration = 7;
    if (type === 'magnet') duration = 6 + (up.magnet - 1) * 2.5;
    if (type === 'shield') duration = 7 + (up.shield - 1) * 2.5;
    if (type === 'dash') duration = 4 + (up.dash - 1) * 1.1;
    if (type === 'multiplier') duration = 8 + (up.multiplier - 1) * 3;
    if (type === 'spring') duration = 9;

    this.activePowers.set(type, { remaining: duration, duration });
    if (type === 'dash') {
      this.sound.playDash();
      this.triggerShake(0.18, 0.25);
    } else {
      this.sound.playPowerUp();
    }
    this.emitHud();
  }

  private performJump(springActive: boolean): void {
    const isDouble = !this.isGrounded && this.coyoteTimer <= 0;
    const liftBonus = 1 + (this.save.upgrades.doubleJump - 1) * 0.08;
    const springBoost = springActive ? 1.24 : 1.0;

    this.velY = (isDouble ? DOUBLE_JUMP_VELOCITY : JUMP_VELOCITY) * liftBonus * springBoost;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.slideTimer = 0;
    this.jumpsUsed = isDouble ? 2 : 1;
    this.runStats.jumps++;
    if (isDouble) {
      this.flipProgress = 0.01;
      this.spawnBurst(this.playerX, this.playerY + 0.3, 0, 0xfef08a, 8, 4.5);
    }
    this.sound.playJump(isDouble);
  }

  private animateRunner(dt: number, speed: number, isTitle: boolean): void {
    const cadence = isTitle ? 8.5 : 10 + (speed - BASE_SPEED) * 0.35;
    this.runCycle += dt * cadence;

    const isSliding = !isTitle && this.slideTimer > 0 && this.isGrounded;
    const targetPivotY = isSliding ? 0.56 : 0.95;
    this.runner.bodyPivot.position.y = THREE.MathUtils.damp(
      this.runner.bodyPivot.position.y,
      targetPivotY,
      16,
      dt,
    );

    if (isSliding) {
      this.runner.bodyPivot.rotation.x = THREE.MathUtils.damp(this.runner.bodyPivot.rotation.x, 1.15, 16, dt);
      this.runner.leftLeg.rotation.x = -0.3;
      this.runner.rightLeg.rotation.x = -0.15;
      this.runner.leftArm.rotation.x = -0.8;
      this.runner.rightArm.rotation.x = -0.8;
    } else if (!this.isGrounded && !isTitle) {
      if (this.flipProgress > 0 && this.flipProgress < 1) {
        this.flipProgress = Math.min(1, this.flipProgress + dt * 3.1);
        this.runner.bodyPivot.rotation.x = -this.flipProgress * Math.PI * 2;
      } else {
        this.runner.bodyPivot.rotation.x = THREE.MathUtils.damp(this.runner.bodyPivot.rotation.x, -0.22, 10, dt);
      }
      this.runner.leftLeg.rotation.x = 0.55;
      this.runner.rightLeg.rotation.x = -0.5;
      this.runner.leftArm.rotation.x = -1.2;
      this.runner.rightArm.rotation.x = -0.9;
    } else {
      const swing = Math.sin(this.runCycle);
      this.runner.bodyPivot.rotation.x = THREE.MathUtils.damp(this.runner.bodyPivot.rotation.x, -0.16, 10, dt);
      this.runner.bodyPivot.position.y += Math.abs(swing) * 0.085;
      this.runner.leftLeg.rotation.x = swing * 0.85;
      this.runner.rightLeg.rotation.x = -swing * 0.85;
      this.runner.leftArm.rotation.x = -swing * 0.78;
      this.runner.rightArm.rotation.x = swing * 0.78;
    }

    // Dynamic scarf fluttering
    this.runner.scarfSeg1.rotation.x = Math.sin(this.worldTime * 15) * 0.14;
    this.runner.scarfSeg2.rotation.x = Math.sin(this.worldTime * 15 - 1.2) * 0.24;
    this.runner.scarfSeg2.rotation.y = Math.cos(this.worldTime * 11) * 0.18;
  }

  private handleFatalHit(reason: string, fellInRiver: boolean): void {
    this.phase = 'gameover';
    this.deathReason = reason;
    this.sound.playGameOver();
    this.triggerShake(0.35, 0.55);
    this.spawnBurst(this.playerX, Math.max(0.5, this.playerY + 1), 0, fellInRiver ? 0x7c3f1d : 0xfb7185, 22, 9);

    const finalScore = Math.floor(this.score);
    this.isNewBest = finalScore > this.save.bestScore;
    if (this.isNewBest) {
      this.save.bestScore = finalScore;
    }

    // Check newly completed run missions
    this.newlyCompletedMissions = [];
    for (const m of MISSIONS) {
      if (this.save.completedMissionIds.includes(m.id)) continue;
      const val =
        m.metric === 'coins'
          ? this.runCoins
          : m.metric === 'distance'
            ? this.distance
            : m.metric === 'jumps'
              ? this.runStats.jumps
              : m.metric === 'slides'
                ? this.runStats.slides
                : m.metric === 'powerups'
                  ? this.runStats.powerups
                  : finalScore;
      if (val >= m.target) {
        this.save.completedMissionIds.push(m.id);
        this.save.coins += m.reward;
        this.newlyCompletedMissions.push(m);
      }
    }

    persistSaveData(this.save);
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.maxLife = 0.35 + Math.random() * 0.3;
      p.life = p.maxLife;
      p.scale0 = 0.7 + Math.random() * 0.75;
      p.mesh.position.set(x, y, z);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.vel.set(
        (Math.random() - 0.5) * speed * 1.6,
        Math.random() * speed + 2.2,
        (Math.random() - 0.5) * speed * 1.4,
      );
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale0 * ratio);
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTime = duration;
    this.shakeIntensity = intensity;
  }

  private updateCamera(dt: number): void {
    const mode = this.save.cameraMode;
    const isDash = this.activePowers.has('dash');

    if (this.phase === 'title') {
      if (this.storePreviewActive) {
        // Clear hero front-quarter angle framing the runner cleanly left of the Store drawer
        _camTarget.set(2.4, 2.25, -5.1);
        _lookTarget.set(-1.1, 1.25, 0);
      } else {
        // Scenic gently swaying view revealing candy kingdom & runner
        const sway = Math.sin(this.worldTime * 0.45) * 1.8;
        _camTarget.set(sway, 4.9, 9.2);
        _lookTarget.set(0, 2.0, -14);
      }
    } else {
      if (mode === 'hero') {
        _camTarget.set(this.playerX * 0.7, this.playerY + 3.85, 6.8);
        _lookTarget.set(this.playerX * 0.45, this.playerY + 1.55, -10);
      } else if (mode === 'scenic') {
        _camTarget.set(this.playerX * 0.45, this.playerY + 9.2, 13.8);
        _lookTarget.set(this.playerX * 0.25, 1.2, -18);
      } else {
        // Classic Temple Run chase camera
        _camTarget.set(this.playerX * 0.62, this.playerY + 5.75, 9.6);
        _lookTarget.set(this.playerX * 0.38, this.playerY + 1.7, -11);
      }
    }

    this.camera.position.lerp(_camTarget, Math.min(1, dt * 6.5));

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
    }

    // Dynamic FOV punch during Sugar Rush Dash
    const targetFov = isDash ? 70 : mode === 'scenic' ? 62 : 59;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(_lookTarget);
  }

  // ---------------- Public Control API ----------------

  public startRun(): void {
    this.sound.unlock();
    this.phase = 'playing';
    this.storePreviewActive = false;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.speed = BASE_SPEED;
    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsUsed = 0;
    this.slideTimer = 0;
    this.flipProgress = 0;
    this.stumbleTimer = 0;
    this.guardianZ = 11.2;
    this.streak = 0;
    this.streakTimer = 0;
    this.abilityCharge = 40;
    this.isNewBest = false;
    this.revivedThisRun = false;
    this.invulnTimer = 0;
    this.deathReason = '';
    this.newlyCompletedMissions = [];
    this.runStats = { jumps: 0, slides: 0, powerups: 0, closeCalls: 0 };
    this.activePowers.clear();
    this.headstartAvailableWindow = this.save.boosters.headstart > 0 ? 5.5 : 0;
    this.initChunks();
    this.emitHud();
  }

  public triggerHeadstart(): void {
    if (this.phase !== 'playing' || this.save.boosters.headstart <= 0 || this.headstartAvailableWindow <= 0) return;
    this.save.boosters.headstart -= 1;
    this.headstartAvailableWindow = 0;
    persistSaveData(this.save);
    this.activatePowerUp('dash');
    this.spawnBurst(this.playerX, 1.2, 0, 0xfbbf24, 18, 9);
    this.emitHud();
  }

  public reviveRun(): void {
    if (this.phase !== 'gameover' || this.revivedThisRun) return;
    const useHeart = this.save.boosters.reviveHeart > 0;
    if (useHeart) {
      this.save.boosters.reviveHeart -= 1;
    } else if (this.save.coins >= 75) {
      this.save.coins -= 75;
    } else {
      return;
    }
    this.revivedThisRun = true;
    persistSaveData(this.save);

    this.phase = 'playing';
    this.playerY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.lane = 0;
    this.playerX = 0;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 3.0;
    this.deathReason = '';

    // Clear nearby obstacles and grant a brief rescue dash over any river gap
    for (const chunk of this.chunks) {
      if (chunk.z > -40 && chunk.z < 15) {
        for (const obs of chunk.obstacles) {
          obs.hit = true;
          obs.mesh.visible = false;
        }
      }
    }
    this.activePowers.set('dash', { remaining: 2.0, duration: 2.0 });
    this.sound.playRevive();
    this.spawnBurst(this.playerX, 1.4, 0, 0x2dd4bf, 18, 8);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.playerY = 0;
    this.playerX = 0;
    this.lane = 0;
    this.initChunks();
    this.emitHud();
  }

  public setStorePreview(active: boolean): void {
    this.storePreviewActive = active;
  }

  public moveLeft(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.lane > -1) {
      this.lane -= 1;
      this.sound.playLane();
    }
  }

  public moveRight(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.lane < 1) {
      this.lane += 1;
      this.sound.playLane();
    }
  }

  public jump(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.jumpBufferTimer = 0.14;
  }

  public slide(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (!this.isGrounded) {
      this.velY = -28; // snappy fast-drop!
    }
    this.slideTimer = SLIDE_DURATION;
    this.runStats.slides++;
    this.sound.playSlide();
  }

  public activateAbility(): void {
    if (this.phase !== 'playing' || this.abilityCharge < 100) return;
    this.sound.unlock();
    this.abilityCharge = 0;
    this.activatePowerUp('dash');
    this.spawnBurst(this.playerX, 1.3, 0, 0xfbbf24, 18, 9);
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['chase', 'hero', 'scenic'];
    const idx = order.indexOf(this.save.cameraMode);
    this.save.cameraMode = order[(idx + 1) % order.length];
    persistSaveData(this.save);
    this.emitHud();
  }

  public toggleMute(): void {
    this.save.muted = !this.save.muted;
    this.sound.setMuted(this.save.muted);
    persistSaveData(this.save);
    this.emitHud();
  }

  public getSaveData(): SaveData {
    return {
      ...this.save,
      ownedSkins: [...this.save.ownedSkins],
      upgrades: { ...this.save.upgrades },
      boosters: { ...this.save.boosters },
      completedMissionIds: [...this.save.completedMissionIds],
    };
  }

  public buyOrSelectSkin(skinId: SkinId): boolean {
    const def = SKINS.find((s) => s.id === skinId);
    if (!def) return false;
    if (this.save.ownedSkins.includes(skinId)) {
      this.save.selectedSkin = skinId;
    } else {
      if (this.save.coins < def.price) return false;
      this.save.coins -= def.price;
      this.save.ownedSkins.push(skinId);
      this.save.selectedSkin = skinId;
      this.sound.playPurchase();
    }
    this.runner.applySkin(def);
    persistSaveData(this.save);
    this.emitHud();
    return true;
  }

  public buyUpgrade(id: UpgradeId): boolean {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    const current = this.save.upgrades[id];
    if (current >= def.maxLevel) return false;
    const cost = UPGRADE_COST(def, current);
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.save.upgrades[id] = current + 1;
    this.sound.playPurchase();
    persistSaveData(this.save);
    this.emitHud();
    return true;
  }

  public buyBooster(id: BoosterId): boolean {
    const def = BOOSTERS.find((b) => b.id === id);
    if (!def) return false;
    if (this.save.boosters[id] >= def.maxStock) return false;
    if (this.save.coins < def.price) return false;
    this.save.coins -= def.price;
    this.save.boosters[id] += 1;
    this.sound.playPurchase();
    persistSaveData(this.save);
    this.emitHud();
    return true;
  }

  // ---------------- Input Handlers ----------------

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (code === 'KeyC') {
      this.cycleCameraMode();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (this.phase === 'title' && (code === 'Space' || code === 'Enter')) {
      this.startRun();
      return;
    }
    if (this.phase === 'gameover' && (code === 'Space' || code === 'Enter')) {
      this.startRun();
      return;
    }
    if (this.phase !== 'playing') return;

    if (code === 'ArrowLeft' || code === 'KeyA') this.moveLeft();
    else if (code === 'ArrowRight' || code === 'KeyD') this.moveRight();
    else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') this.jump();
    else if (code === 'ArrowDown' || code === 'KeyS') this.slide();
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
      if (this.abilityCharge >= 100) this.activateAbility();
      else if (this.headstartAvailableWindow > 0) this.triggerHeadstart();
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (e.touches.length === 0) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchActive = true;
  }

  private handleTouchEnd(e: TouchEvent): void {
    if (!this.touchActive || e.changedTouches.length === 0) return;
    this.touchActive = false;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    const dy = e.changedTouches[0].clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 28) return;
    if (absX > absY) {
      if (dx < 0) this.moveLeft();
      else this.moveRight();
    } else {
      if (dy < 0) this.jump();
      else this.slide();
    }
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  }

  private emitHud(): void {
    const activePowerUps: ActivePowerUp[] = [];
    for (const [type, state] of this.activePowers.entries()) {
      activePowerUps.push({ type, remaining: state.remaining, duration: state.duration });
    }
    const mult = (this.activePowers.has('multiplier') ? 2 : 1) * (this.activePowers.has('dash') ? 2 : 1);

    this.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: this.save.bestScore,
      isNewBest: this.isNewBest,
      distance: Math.floor(this.distance),
      runCoins: this.runCoins,
      totalCoins: this.save.coins,
      multiplier: mult,
      streak: this.streak,
      speed: Math.round(this.speed),
      biome: this.getBiomeName(),
      abilityCharge: Math.floor(this.abilityCharge),
      activePowerUps,
      hasReviveHeart: this.save.boosters.reviveHeart > 0,
      revivedThisRun: this.revivedThisRun,
      headstartsAvailable: this.save.boosters.headstart,
      canHeadstart: this.phase === 'playing' && this.headstartAvailableWindow > 0 && this.save.boosters.headstart > 0,
      cameraMode: this.save.cameraMode,
      muted: this.save.muted,
      deathReason: this.deathReason,
      runStats: { ...this.runStats },
      newlyCompletedMissions: [...this.newlyCompletedMissions],
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    this.renderer.domElement.removeEventListener('touchstart', this.handleTouchStartBound);
    this.renderer.domElement.removeEventListener('touchend', this.handleTouchEndBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.deckGeo.dispose();
    this.curbGeo.dispose();
    this.warnGeo.dispose();
    this.particleGeo.dispose();
    this.textures.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
