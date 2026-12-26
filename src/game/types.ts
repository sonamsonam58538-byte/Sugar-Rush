export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type CameraMode = 'chase' | 'hero' | 'scenic';

export type PowerUpType = 'magnet' | 'shield' | 'dash' | 'multiplier' | 'spring';

export type UpgradeId = 'magnet' | 'shield' | 'dash' | 'multiplier' | 'doubleJump' | 'coinValue';

export type SkinId = 'pip' | 'minty' | 'cocoa' | 'berry';

export type BoosterId = 'headstart' | 'reviveHeart';

export interface SkinDef {
  id: SkinId;
  name: string;
  tagline: string;
  price: number;
  body: number;
  accent: number;
  scarf: number;
  shoes: number;
  hair: number;
  skin: number;
  swatch: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  statLabel: (level: number) => string;
}

export interface BoosterDef {
  id: BoosterId;
  name: string;
  description: string;
  price: number;
  maxStock: number;
}

export interface MissionDef {
  id: string;
  title: string;
  target: number;
  reward: number;
  metric: 'coins' | 'distance' | 'jumps' | 'slides' | 'powerups' | 'score';
}

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  runCoins: number;
  totalCoins: number;
  multiplier: number;
  streak: number;
  speed: number;
  biome: string;
  abilityCharge: number; // 0..100
  activePowerUps: ActivePowerUp[];
  hasReviveHeart: boolean;
  revivedThisRun: boolean;
  headstartsAvailable: number;
  canHeadstart: boolean;
  cameraMode: CameraMode;
  muted: boolean;
  deathReason: string;
  runStats: {
    jumps: number;
    slides: number;
    powerups: number;
    closeCalls: number;
  };
  newlyCompletedMissions: MissionDef[];
}

export interface SaveData {
  coins: number;
  bestScore: number;
  selectedSkin: SkinId;
  ownedSkins: SkinId[];
  upgrades: Record<UpgradeId, number>;
  boosters: Record<BoosterId, number>;
  completedMissionIds: string[];
  muted: boolean;
  cameraMode: CameraMode;
}

export const SKINS: SkinDef[] = [
  {
    id: 'pip',
    name: 'Pip',
    tagline: 'Strawberry Cream',
    price: 0,
    body: 0xf43f5e,
    accent: 0xfef3c7,
    scarf: 0xfbbf24,
    shoes: 0x2dd4bf,
    hair: 0x5c2d1e,
    skin: 0xfcd5b5,
    swatch: '#f43f5e',
  },
  {
    id: 'minty',
    name: 'Minty',
    tagline: 'Peppermint Rush',
    price: 220,
    body: 0x14b8a6,
    accent: 0xf0fdfa,
    scarf: 0xfb7185,
    shoes: 0xfbbf24,
    hair: 0x0f766e,
    skin: 0xf5cba7,
    swatch: '#14b8a6',
  },
  {
    id: 'cocoa',
    name: 'Cocoa',
    tagline: 'Caramel Explorer',
    price: 450,
    body: 0x7c3f1d,
    accent: 0xfde68a,
    scarf: 0xf59e0b,
    shoes: 0xfb7185,
    hair: 0x2d1810,
    skin: 0xc68652,
    swatch: '#b45309',
  },
  {
    id: 'berry',
    name: 'Berry',
    tagline: 'Velvet Starlight',
    price: 800,
    body: 0x9d174d,
    accent: 0xfce7f3,
    scarf: 0x38bdf8,
    shoes: 0xfef08a,
    hair: 0x3b0764,
    skin: 0xf1c27d,
    swatch: '#db2777',
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'magnet',
    name: 'Sugar Magnet',
    description: 'Pulls nearby candy coins from all three lanes.',
    maxLevel: 5,
    baseCost: 60,
    costStep: 75,
    statLabel: (lv) => `${6 + (lv - 1) * 2.5}s`,
  },
  {
    id: 'shield',
    name: 'Caramel Shield',
    description: 'Extends your protective bubble shield duration.',
    maxLevel: 5,
    baseCost: 70,
    costStep: 80,
    statLabel: (lv) => `${7 + (lv - 1) * 2.5}s`,
  },
  {
    id: 'dash',
    name: 'Fizz Rush',
    description: 'Longer invincible rocket sprint and ability burst.',
    maxLevel: 5,
    baseCost: 90,
    costStep: 95,
    statLabel: (lv) => `${4 + (lv - 1) * 1.1}s`,
  },
  {
    id: 'multiplier',
    name: 'Sweet Multiplier',
    description: 'Keeps the 2× score multiplier active longer.',
    maxLevel: 5,
    baseCost: 80,
    costStep: 90,
    statLabel: (lv) => `${8 + (lv - 1) * 3}s`,
  },
  {
    id: 'doubleJump',
    name: 'Marshmallow Hop',
    description: 'Unlocks mid-air double jump and extra jump lift.',
    maxLevel: 5,
    baseCost: 100,
    costStep: 110,
    statLabel: (lv) => (lv === 0 ? 'Locked' : lv === 1 ? 'Double Jump' : `+${(lv - 1) * 8}% Lift`),
  },
  {
    id: 'coinValue',
    name: 'Golden Glaze',
    description: 'Increases score and coin bonus value per pickup.',
    maxLevel: 5,
    baseCost: 120,
    costStep: 130,
    statLabel: (lv) => `+${(lv - 1) * 25}% Value`,
  },
];

export const BOOSTERS: BoosterDef[] = [
  {
    id: 'headstart',
    name: 'Sugar Headstart',
    description: 'Launch your run with an invincible 140m rocket dash.',
    price: 50,
    maxStock: 9,
  },
  {
    id: 'reviveHeart',
    name: 'Extra Heart',
    description: 'Revive immediately after a stumble and keep your run going.',
    price: 75,
    maxStock: 5,
  },
];

export const MISSIONS: MissionDef[] = [
  { id: 'coins-40', title: 'Collect 40 coins in one run', target: 40, reward: 60, metric: 'coins' },
  { id: 'dist-300', title: 'Sprint 300m in a single run', target: 300, reward: 75, metric: 'distance' },
  { id: 'slides-6', title: 'Slide under 6 barriers in one run', target: 6, reward: 65, metric: 'slides' },
  { id: 'power-3', title: 'Grab 3 power-ups in one run', target: 3, reward: 90, metric: 'powerups' },
  { id: 'score-5000', title: 'Reach 5,000 points in one run', target: 5000, reward: 120, metric: 'score' },
  { id: 'dist-750', title: 'Reach 750m across the candy bridges', target: 750, reward: 150, metric: 'distance' },
];

export const UPGRADE_COST = (def: UpgradeDef, currentLevel: number): number => {
  return def.baseCost + currentLevel * def.costStep;
};

const SAVE_KEY = 'sugar_rush_run_save_v1';

export function createDefaultSave(): SaveData {
  return {
    coins: 120, // starter coins so players can try the store quickly
    bestScore: 0,
    selectedSkin: 'pip',
    ownedSkins: ['pip'],
    upgrades: {
      magnet: 1,
      shield: 1,
      dash: 1,
      multiplier: 1,
      doubleJump: 1, // start with double jump unlocked for snappy Temple Run + candy joy!
      coinValue: 1,
    },
    boosters: {
      headstart: 1,
      reviveHeart: 1,
    },
    completedMissionIds: [],
    muted: false,
    cameraMode: 'chase',
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      selectedSkin: SKINS.some((s) => s.id === parsed.selectedSkin) ? (parsed.selectedSkin as SkinId) : 'pip',
      ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0
        ? Array.from(new Set(['pip', ...parsed.ownedSkins.filter((id): id is SkinId => SKINS.some((s) => s.id === id))]))
        : ['pip'],
      upgrades: {
        magnet: clampLv(parsed.upgrades?.magnet, 1, 5),
        shield: clampLv(parsed.upgrades?.shield, 1, 5),
        dash: clampLv(parsed.upgrades?.dash, 1, 5),
        multiplier: clampLv(parsed.upgrades?.multiplier, 1, 5),
        doubleJump: clampLv(parsed.upgrades?.doubleJump, 1, 5),
        coinValue: clampLv(parsed.upgrades?.coinValue, 1, 5),
      },
      boosters: {
        headstart: clampLv(parsed.boosters?.headstart, 0, 9),
        reviveHeart: clampLv(parsed.boosters?.reviveHeart, 0, 5),
      },
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds.filter((id): id is string => typeof id === 'string')
        : [],
      muted: Boolean(parsed.muted),
      cameraMode: parsed.cameraMode === 'hero' || parsed.cameraMode === 'scenic' ? parsed.cameraMode : 'chase',
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function clampLv(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

export function getSkinDef(id: SkinId): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
