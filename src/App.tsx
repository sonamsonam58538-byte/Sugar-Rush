import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StoreModal } from './components/StoreModal';
import { CandyRunnerEngine } from './game/engine';
import {
  loadSaveData,
  type BoosterId,
  type CameraMode,
  type HudSnapshot,
  type PowerUpType,
  type SaveData,
  type SkinId,
  type UpgradeId,
} from './game/types';

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Chase',
  hero: 'Close',
  scenic: 'Wide',
};

const POWER_META: Record<PowerUpType, { label: string; bar: string }> = {
  magnet: { label: 'Magnet', bar: '#fb7185' },
  shield: { label: 'Shield', bar: '#38bdf8' },
  dash: { label: 'Fizz Rush', bar: '#fbbf24' },
  multiplier: { label: '2× Score', bar: '#c084fc' },
  spring: { label: 'High Jump', bar: '#34d399' },
};

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  isNewBest: false,
  distance: 0,
  runCoins: 0,
  totalCoins: 120,
  multiplier: 1,
  streak: 0,
  speed: 22,
  biome: 'Peppermint Courtyard',
  abilityCharge: 35,
  activePowerUps: [],
  hasReviveHeart: true,
  revivedThisRun: false,
  headstartsAvailable: 1,
  canHeadstart: false,
  cameraMode: 'chase',
  muted: false,
  deathReason: '',
  runStats: { jumps: 0, slides: 0, powerups: 0, closeCalls: 0 },
  newlyCompletedMissions: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CandyRunnerEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [storeOpen, setStoreOpen] = useState(false);
  const [saveSnapshot, setSaveSnapshot] = useState<SaveData>(() => loadSaveData());

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new CandyRunnerEngine(el, (nextHud) => {
      setHud(nextHud);
    });
    engineRef.current = engine;
    setSaveSnapshot(engine.getSaveData());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const syncSave = () => {
    if (engineRef.current) {
      setSaveSnapshot(engineRef.current.getSaveData());
    }
  };

  const openStore = () => {
    syncSave();
    setStoreOpen(true);
    engineRef.current?.setStorePreview(true);
  };

  const closeStore = () => {
    setStoreOpen(false);
    engineRef.current?.setStorePreview(false);
    syncSave();
  };

  const handlePlay = () => {
    if (storeOpen) closeStore();
    engineRef.current?.startRun();
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    engineRef.current?.buyUpgrade(id);
    syncSave();
  };

  const handleBuyOrSelectSkin = (id: SkinId) => {
    engineRef.current?.buyOrSelectSkin(id);
    syncSave();
  };

  const handleBuyBooster = (id: BoosterId) => {
    engineRef.current?.buyBooster(id);
    syncSave();
  };

  const canRevive = !hud.revivedThisRun && (hud.hasReviveHeart || hud.totalCoins >= 75);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#3a1f36]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* TITLE OVERLAY (Unobstructed 3D Center Viewport) */}
      {hud.phase === 'title' && !storeOpen && (
        <>
          <div className="pointer-events-none absolute top-6 left-6 right-6 flex items-start justify-between gap-4 z-10">
            <div>
              <h1
                className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-none"
                style={{ textShadow: '0 4px 20px rgba(68, 18, 48, 0.55)' }}
              >
                Sugar Rush Run
              </h1>
              <div
                className="mt-2 flex items-center gap-2.5 text-sm font-bold text-amber-100 tabular-nums"
                style={{ textShadow: '0 2px 8px rgba(45, 14, 34, 0.65)' }}
              >
                <span>Best {hud.bestScore.toLocaleString()}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Coins className="w-4 h-4 text-amber-300" />
                  {hud.totalCoins.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-3 w-[94vw] max-w-xl">
            <div
              className="flex items-center justify-center gap-2.5 p-2 rounded-2xl border border-white/20 shadow-2xl"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.82)' }}
            >
              <button
                type="button"
                onClick={handlePlay}
                className="px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-stone-950 font-display font-bold text-lg flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <Play className="w-5 h-5 fill-current" />
                Play
              </button>
              <button
                type="button"
                onClick={openStore}
                className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 active:scale-[0.98] text-white font-display font-bold text-base flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Store
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.cycleCameraMode()}
                className="px-3.5 py-3 rounded-xl bg-white/12 hover:bg-white/22 text-white text-sm font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Switch camera view (C)"
              >
                <Camera className="w-4 h-4" />
                {CAMERA_LABEL[hud.cameraMode]}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="w-11 h-11 rounded-xl bg-white/12 hover:bg-white/22 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <p
              className="text-xs font-bold text-white/90 text-center"
              style={{ textShadow: '0 1px 6px rgba(40, 14, 30, 0.85)' }}
            >
              A/D or ← → Lanes · W/Space Jump · S Slide · Shift Dash · C Camera
            </p>
          </div>
        </>
      )}

      {/* GAMEPLAY HUD */}
      {hud.phase === 'playing' && (
        <>
          {/* Top-Left Score & Distance */}
          <div className="pointer-events-none fixed top-4 left-4 z-10 flex flex-col gap-1">
            <div
              className="px-4 py-2 rounded-2xl border border-white/15 text-white"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.72)' }}
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-bold tabular-nums leading-none">
                  {hud.score.toLocaleString()}
                </span>
                {hud.multiplier > 1 && (
                  <span className="text-sm font-bold text-amber-300 tabular-nums">
                    {hud.multiplier}×
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs font-bold text-rose-100/85 tabular-nums">
                <span>{hud.distance}m</span>
                <span aria-hidden="true">·</span>
                <span>{hud.biome}</span>
              </div>
            </div>
          </div>

          {/* Top-Right Coins & Controls */}
          <div className="fixed top-4 right-4 z-10 flex items-center gap-2">
            <div
              className="px-3.5 py-2 rounded-xl border border-white/15 flex items-center gap-1.5 text-amber-200 font-display font-bold text-base tabular-nums"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.72)' }}
            >
              <Coins className="w-4 h-4 text-amber-400" />
              {hud.runCoins}
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.cycleCameraMode()}
              className="h-10 px-3 rounded-xl border border-white/15 text-white hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.72)' }}
              aria-label="Switch camera view"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{CAMERA_LABEL[hud.cameraMode]}</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              className="w-10 h-10 rounded-xl border border-white/15 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.72)' }}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="w-10 h-10 rounded-xl border border-white/15 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(34, 17, 32, 0.72)' }}
              aria-label="Pause game"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom-Center Power-Ups & Ability Dock */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 w-[94vw] max-w-lg pointer-events-none">
            {hud.activePowerUps.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {hud.activePowerUps.map((p) => {
                  const meta = POWER_META[p.type];
                  const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
                  return (
                    <div
                      key={p.type}
                      className="px-3 py-1.5 rounded-xl border border-white/15 text-white min-w-[112px]"
                      style={{ backgroundColor: 'rgba(34, 17, 32, 0.78)' }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span>{meta.label}</span>
                        <span className="tabular-nums text-white/80">{p.remaining.toFixed(1)}s</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-75"
                          style={{ width: `${pct}%`, backgroundColor: meta.bar }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 pointer-events-auto">
              {hud.canHeadstart && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerHeadstart()}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-sm flex items-center gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-4 h-4" />
                  Headstart ({hud.headstartsAvailable})
                </button>
              )}

              <button
                type="button"
                disabled={hud.abilityCharge < 100}
                onClick={() => engineRef.current?.activateAbility()}
                className={`px-4 py-2 rounded-xl border font-bold text-xs flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                  hud.abilityCharge >= 100
                    ? 'bg-amber-400 border-amber-200 text-stone-950 cursor-pointer shadow-lg'
                    : 'border-white/15 text-white/85 cursor-default'
                }`}
                style={hud.abilityCharge >= 100 ? undefined : { backgroundColor: 'rgba(34, 17, 32, 0.78)' }}
              >
                <Flame className="w-4 h-4" />
                <span>{hud.abilityCharge >= 100 ? 'Sugar Rush (Shift)' : 'Dash Charge'}</span>
                <div className="w-16 h-2 rounded-full bg-black/30 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${hud.abilityCharge}%`,
                      backgroundColor: hud.abilityCharge >= 100 ? '#78350f' : '#fbbf24',
                    }}
                  />
                </div>
              </button>
            </div>

            {/* Compact Touch Controls (Mobile Only) */}
            <div className="flex md:hidden items-center gap-3 pointer-events-auto mt-1">
              <button
                type="button"
                onClick={() => engineRef.current?.moveLeft()}
                className="w-12 h-12 rounded-xl border border-white/20 text-white flex items-center justify-center active:bg-white/25"
                style={{ backgroundColor: 'rgba(34, 17, 32, 0.65)' }}
                aria-label="Move left"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.slide()}
                className="w-12 h-12 rounded-xl border border-white/20 text-white flex items-center justify-center active:bg-white/25"
                style={{ backgroundColor: 'rgba(34, 17, 32, 0.65)' }}
                aria-label="Slide"
              >
                <ChevronDown className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.jump()}
                className="w-12 h-12 rounded-xl border border-white/20 text-white flex items-center justify-center active:bg-white/25"
                style={{ backgroundColor: 'rgba(34, 17, 32, 0.65)' }}
                aria-label="Jump"
              >
                <ChevronUp className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.moveRight()}
                className="w-12 h-12 rounded-xl border border-white/20 text-white flex items-center justify-center active:bg-white/25"
                style={{ backgroundColor: 'rgba(34, 17, 32, 0.65)' }}
                aria-label="Move right"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* PAUSE OVERLAY */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/45">
          <div
            className="w-full max-w-xs rounded-2xl border border-white/15 p-6 text-center text-white shadow-2xl"
            style={{ backgroundColor: 'rgba(34, 17, 32, 0.94)' }}
          >
            <h2 className="font-display text-3xl font-bold text-amber-200">Paused</h2>
            <p className="mt-2 text-sm text-rose-100/80 tabular-nums">
              {hud.score.toLocaleString()} pts · {hud.distance}m
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-base cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handlePlay}
                className="w-full py-3 rounded-xl bg-white/12 hover:bg-white/22 text-white font-bold text-sm cursor-pointer"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full py-2.5 rounded-xl text-rose-200/85 hover:text-white text-sm font-semibold cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {hud.phase === 'gameover' && !storeOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/40">
          <div
            className="w-full max-w-sm rounded-2xl border border-white/15 p-6 text-white shadow-2xl"
            style={{ backgroundColor: 'rgba(34, 17, 32, 0.94)' }}
          >
            <div className="text-center">
              <h2 className="font-display text-3xl font-bold text-white leading-tight">
                {hud.isNewBest ? 'New High Score!' : 'Run Complete'}
              </h2>
              <p className="mt-1 text-xs font-semibold text-rose-200/80">{hud.deathReason}</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-white/8 border border-white/10">
                <div className="text-[11px] font-bold text-rose-100/70">Score</div>
                <div className="mt-0.5 font-display text-2xl font-bold text-amber-300 tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/8 border border-white/10">
                <div className="text-[11px] font-bold text-rose-100/70">Best</div>
                <div className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                  {hud.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/8 border border-white/10">
                <div className="text-[11px] font-bold text-rose-100/70">Distance</div>
                <div className="mt-0.5 font-display text-xl font-bold text-teal-200 tabular-nums">
                  {hud.distance}m
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/8 border border-white/10">
                <div className="text-[11px] font-bold text-rose-100/70">Coins</div>
                <div className="mt-0.5 font-display text-xl font-bold text-amber-200 tabular-nums">
                  +{hud.runCoins}
                </div>
              </div>
            </div>

            {hud.newlyCompletedMissions.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs">
                <div className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  Goals Completed
                </div>
                {hud.newlyCompletedMissions.map((m) => (
                  <div key={m.id} className="mt-1 flex justify-between text-emerald-100/90">
                    <span className="truncate pr-2">{m.title}</span>
                    <span className="font-bold tabular-nums shrink-0">+{m.reward}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              {canRevive && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.reviveRun()}
                  className="w-full py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-current" />
                  {hud.hasReviveHeart ? 'Revive (Use Extra Heart)' : 'Revive (75 Coins)'}
                </button>
              )}
              <button
                type="button"
                onClick={handlePlay}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={openStore}
                  className="py-2.5 rounded-xl bg-white/12 hover:bg-white/22 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Store
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="py-2.5 rounded-xl bg-white/12 hover:bg-white/22 text-white font-bold text-sm cursor-pointer"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE-PREVIEW STORE OVERLAY */}
      {storeOpen && (
        <StoreModal
          save={saveSnapshot}
          onClose={closeStore}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyOrSelectSkin={handleBuyOrSelectSkin}
          onBuyBooster={handleBuyBooster}
        />
      )}
    </div>
  );
}
