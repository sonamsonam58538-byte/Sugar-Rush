import { useState } from 'react';
import { Check, Coins, Flame, Heart, Magnet, Shield, Trophy, X, Zap } from 'lucide-react';
import {
  BOOSTERS,
  MISSIONS,
  SKINS,
  UPGRADES,
  UPGRADE_COST,
  type BoosterId,
  type SaveData,
  type SkinId,
  type UpgradeId,
} from '../game/types';

type StoreTab = 'upgrades' | 'runners' | 'boosters' | 'goals';

interface StoreModalProps {
  save: SaveData;
  onClose: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyOrSelectSkin: (id: SkinId) => void;
  onBuyBooster: (id: BoosterId) => void;
}

function upgradeIcon(id: UpgradeId) {
  switch (id) {
    case 'magnet':
      return <Magnet className="w-4 h-4 text-rose-300" />;
    case 'shield':
      return <Shield className="w-4 h-4 text-sky-300" />;
    case 'dash':
      return <Flame className="w-4 h-4 text-amber-300" />;
    case 'multiplier':
      return <Zap className="w-4 h-4 text-purple-300" />;
    case 'doubleJump':
      return <Zap className="w-4 h-4 text-emerald-300" />;
    case 'coinValue':
      return <Coins className="w-4 h-4 text-yellow-300" />;
  }
}

export function StoreModal({
  save,
  onClose,
  onBuyUpgrade,
  onBuyOrSelectSkin,
  onBuyBooster,
}: StoreModalProps) {
  const [tab, setTab] = useState<StoreTab>('upgrades');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-end p-4 md:p-6 pointer-events-none">
      <div
        className="pointer-events-auto w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl border border-white/15 shadow-2xl overflow-hidden text-white"
        style={{ backgroundColor: 'rgba(34, 17, 32, 0.92)' }}
        role="dialog"
        aria-label="Candy Store"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight leading-none text-amber-200">
              Store
            </h2>
            <p className="mt-1 text-xs text-rose-100/75 flex items-center gap-1.5 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{save.coins.toLocaleString()} coins</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close store"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-4 pt-3 pb-2">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/25">
            {(
              [
                ['upgrades', 'Abilities'],
                ['runners', 'Runners'],
                ['boosters', 'Boosters'],
                ['goals', 'Goals'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`py-2 px-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-rose-100/80 hover:text-white hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto candy-scroll px-4 pb-5 pt-2 space-y-2.5">
          {tab === 'upgrades' &&
            UPGRADES.map((def) => {
              const lv = save.upgrades[def.id];
              const isMax = lv >= def.maxLevel;
              const cost = UPGRADE_COST(def, lv);
              const canAfford = save.coins >= cost;
              return (
                <div
                  key={def.id}
                  className="p-3.5 rounded-xl bg-white/6 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {upgradeIcon(def.id)}
                      <span className="font-display font-semibold text-base text-white truncate">
                        {def.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-rose-100/70 leading-snug">{def.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex gap-1">
                        {Array.from({ length: def.maxLevel }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 w-5 rounded-full ${
                              i < lv ? 'bg-amber-400' : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-bold text-amber-200 tabular-nums">
                        {def.statLabel(lv)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => onBuyUpgrade(def.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                      isMax
                        ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                        : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                          : 'bg-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'Maxed' : `${cost}`}
                  </button>
                </div>
              );
            })}

          {tab === 'runners' &&
            SKINS.map((skin) => {
              const owned = save.ownedSkins.includes(skin.id);
              const selected = save.selectedSkin === skin.id;
              const canAfford = save.coins >= skin.price;
              return (
                <div
                  key={skin.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    selected
                      ? 'bg-rose-500/20 border-amber-300/60'
                      : 'bg-white/6 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl shrink-0 border-2 border-white/40 shadow-inner"
                      style={{ backgroundColor: skin.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-base text-white truncate">
                        {skin.name}
                      </div>
                      <div className="text-xs text-rose-100/70">{skin.tagline}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrSelectSkin(skin.id)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-emerald-400 text-stone-950 cursor-default'
                        : owned
                          ? 'bg-white/15 hover:bg-white/25 text-white cursor-pointer'
                          : canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                            : 'bg-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {selected ? 'Equipped' : owned ? 'Equip' : `${skin.price}`}
                  </button>
                </div>
              );
            })}

          {tab === 'boosters' &&
            BOOSTERS.map((b) => {
              const stock = save.boosters[b.id];
              const isFull = stock >= b.maxStock;
              const canAfford = save.coins >= b.price;
              return (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl bg-white/6 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {b.id === 'headstart' ? (
                        <Flame className="w-4 h-4 text-amber-300" />
                      ) : (
                        <Heart className="w-4 h-4 text-rose-400" />
                      )}
                      <span className="font-display font-semibold text-base text-white truncate">
                        {b.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-rose-100/70 leading-snug">{b.description}</p>
                    <p className="mt-1.5 text-[11px] font-bold text-teal-200 tabular-nums">
                      Owned: {stock} / {b.maxStock}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isFull || !canAfford}
                    onClick={() => onBuyBooster(b.id)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                      isFull
                        ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                        : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                          : 'bg-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {isFull ? 'Full' : `${b.price}`}
                  </button>
                </div>
              );
            })}

          {tab === 'goals' &&
            MISSIONS.map((m) => {
              const done = save.completedMissionIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    done ? 'bg-emerald-500/12 border-emerald-400/35' : 'bg-white/6 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {done ? (
                      <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className={`text-sm font-semibold ${done ? 'text-emerald-200 line-through' : 'text-white'}`}>
                        {m.title}
                      </div>
                      <div className="text-xs text-amber-200/80 tabular-nums">
                        Reward: {m.reward} coins
                      </div>
                    </div>
                  </div>
                  {done && <span className="text-xs font-bold text-emerald-300">Done</span>}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
