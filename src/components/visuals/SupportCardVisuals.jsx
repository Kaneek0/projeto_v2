import React, { useState } from 'react';
import metaWeights from '../../data/meta_weights.json';
import supportUniqueEffectsData from '../../data/support_unique_effects.json';
import { ThumbFrame } from '../ui';
import { getSupportCardLevel } from '../gameVisualHelpers';
import { SupportDeckIcon } from './BrandIcons';

export function SupportCardThumb({ master, size = 'md', uncapLevel, cardLevel }) {
  const [failedSrcs, setFailedSrcs] = useState({});
  const [loadedSrc, setLoadedSrc] = useState(null);
  const rarity = master?.rarity || 'SR';
  const sizeClass =
    size === 'xs'
      ? 'w-10 aspect-[3/4] rounded-chip'
      : size === 'sm'
        ? 'w-14 aspect-[3/4] rounded-control'
        : size === 'lg'
          ? 'w-24 aspect-[3/4] rounded-card'
          : 'w-20 aspect-[3/4] rounded-control';

  const candidates = [master?.image, master?.thumb].filter(Boolean);
  const activeSrc = candidates.find((url) => !failedSrcs[url]);
  const isLoaded = Boolean(activeSrc && loadedSrc === activeSrc);
  const isThumbFallback = activeSrc && activeSrc === master?.thumb;
  const hasUncap = uncapLevel !== undefined && uncapLevel !== null;
  const showDiamonds = hasUncap && size !== 'xs';
  const showLevel = hasUncap && (size === 'md' || size === 'lg');
  const { level } = getSupportCardLevel(rarity, uncapLevel, cardLevel);

  return (
    <ThumbFrame rarity={rarity} className={sizeClass}>
      <div className="w-full h-full relative flex items-center justify-center bg-subsurface">
        {!activeSrc ? (
          <SupportDeckIcon className="w-5 h-5 text-sky" />
        ) : (
          <>
            {!isLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-0 tracen-track-skeleton opacity-60 pointer-events-none"
              />
            )}
            <img
              src={activeSrc}
              alt={master?.name || 'Support Card'}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth === 0) {
                  setFailedSrcs((prev) => ({ ...prev, [activeSrc]: true }));
                } else {
                  setLoadedSrc(activeSrc);
                }
              }}
              onError={() => setFailedSrcs((prev) => ({ ...prev, [activeSrc]: true }))}
              className={`w-full h-full relative z-10 ${isThumbFallback ? 'object-contain' : 'object-cover'}`}
            />
          </>
        )}

        {showDiamonds && (
          <div className="absolute inset-x-0 bottom-0 z-20 uma-scrim pt-3 pb-1 px-0.5 flex flex-col items-center gap-0.5">
            {showLevel && (
              <span className="text-2xs font-black text-scrim-ink leading-none tracking-tight">
                Lv{level}
              </span>
            )}
            <div className={`w-full flex items-center justify-center ${size === 'lg' ? 'gap-1' : 'gap-0.5'}`}>
              {[1, 2, 3, 4].map((lbSlot) => {
                const filled = lbSlot <= Number(uncapLevel);
                const isMlb = Number(uncapLevel) >= 4;
                return (
                  <span
                    key={`lb-${lbSlot}`}
                    className={`${size === 'lg' ? 'w-2 h-2' : 'w-1.5 h-1.5'} rotate-45 border transition-all ${
                      filled
                        ? isMlb
                          ? 'bg-gold-solid border-surface'
                          : 'bg-sky-solid border-surface'
                        : 'bg-canvas/70 border-surface/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ThumbFrame>
  );
}

export function SupportCardStatsStrip({
  master = null,
  stats = null,
  uncapLevel = 4,
  powerScore = null,
  variant = 'chips',
  className = '',
}) {
  const lbNum = Math.max(0, Math.min(4, Number(uncapLevel ?? 4) || 0));
  const lbKey = String(lbNum);
  const rawLbStats =
    stats ||
    master?.effectsByLB?.[lbKey] ||
    master?.effectsByLB?.['4'] ||
    master?.effectsByLB?.['0'] ||
    {};

  const lbStats = (() => {
    if (stats || !master?.id) return rawLbStats;
    const uniqueCfg = supportUniqueEffectsData?.cards?.[master.id];
    if (!uniqueCfg?.effects) return rawLbStats;
    const { level: effLv } = getSupportCardLevel(master.rarity || 'SR', lbNum);
    const unlockLv = Number(uniqueCfg.unlockLevel ?? master.uniqueEffect?.unlockLevel ?? 30);
    if (effLv < unlockLv) return rawLbStats;
    const uptimeMap = metaWeights.uniqueEffectUptime || {};
    const uptime = Number(uptimeMap[uniqueCfg.uptimeKey] ?? uptimeMap.default ?? 0.8);
    const round1 = (n) => Math.round(n * 10) / 10;
    const merged = {
      ...rawLbStats,
      statBonus: { ...(rawLbStats.statBonus || {}) },
    };
    for (const [k, rawVal] of Object.entries(uniqueCfg.effects)) {
      if (k === 'statBonus' && rawVal && typeof rawVal === 'object') {
        for (const [sKey, sVal] of Object.entries(rawVal)) {
          merged.statBonus[sKey] = round1(
            (Number(merged.statBonus[sKey]) || 0) + (Number(sVal) || 0) * uptime
          );
        }
      } else if (typeof rawVal === 'number') {
        merged[k] = round1((Number(merged[k]) || 0) + rawVal * uptime);
      }
    }
    return merged;
  })();

  const friend = Number(lbStats.friendshipBonus) || 0;
  const prio = Number(lbStats.specialtyRate) || 0;
  const train = Number(lbStats.trainingBonus) || 0;
  const mood = Number(lbStats.moodEffect) || 0;
  const gauge = Number(lbStats.initialStatGauge) || 0;
  const hint = Number(lbStats.hintLevelBonus) || 0;
  const race = Number(lbStats.raceBonus) || 0;
  const fan = Number(lbStats.fanBonus) || 0;
  const sp = Number(lbStats.skillPointBonus) || 0;
  const energyRed = Number(lbStats.energyCostReduction) || 0;
  const eventRec = Number(lbStats.eventRecovery) || 0;
  const failProt = Number(lbStats.failureProtection) || 0;
  const witRec = Number(lbStats.witFriendshipRecovery) || 0;
  const statBonusEntries = Object.entries(lbStats.statBonus || {}).filter(
    ([, val]) => (Number(val) || 0) > 0
  );

  if (variant === 'grid') {
    const cells = [
      { label: 'FRIEND', value: `+${friend}%`, active: friend > 0, cls: 'text-sakura' },
      { label: 'PRIO', value: `${prio}`, active: prio > 0, cls: 'text-sky' },
      { label: 'TRAIN', value: `+${train}%`, active: train > 0, cls: 'text-gold-text' },
      { label: 'MOOD', value: `+${mood}%`, active: mood > 0, cls: 'text-stat-group-text' },
      { label: 'GAUGE', value: `${gauge}`, active: gauge > 0, cls: 'text-stat-friend-text' },
      { label: 'HINT', value: `+${hint}`, active: hint > 0, cls: 'text-stat-group-text' },
      { label: 'RACE', value: `+${race}%`, active: race > 0, cls: 'text-turf' },
      { label: 'FAN', value: `+${fan}%`, active: fan > 0, cls: 'text-stat-stamina-text' },
    ];

    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="grid grid-cols-4 rounded-control border border-line bg-subsurface overflow-hidden divide-x divide-y divide-line text-center">
          {cells.map((cell) => (
            <div key={cell.label} className="py-1.5 px-1">
              <div className="text-2xs text-ink-muted font-bold">{cell.label}</div>
              <div
                className={`text-2xs font-black tabular-nums ${
                  cell.active ? cell.cls : 'text-ink-muted'
                }`}
              >
                {cell.value}
              </div>
            </div>
          ))}
        </div>

        {(statBonusEntries.length > 0 ||
          sp > 0 ||
          energyRed > 0 ||
          eventRec > 0 ||
          failProt > 0 ||
          witRec > 0 ||
          powerScore !== null) && (
          <div className="flex flex-wrap items-center gap-1 text-2xs font-bold tabular-nums">
            {powerScore !== null && (
              <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-black">
                Poder {powerScore} pts
              </span>
            )}
            {statBonusEntries.map(([st, val]) => (
              <span
                key={st}
                className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf"
              >
                +{val} {st === 'Wisdom' ? 'Wit' : st}
              </span>
            ))}
            {sp > 0 && (
              <span className="px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky border border-sky">
                +{sp} SP
              </span>
            )}
            {energyRed > 0 && (
              <span className="px-1.5 py-0.5 rounded-chip bg-stat-friend-bg text-stat-friend-text border border-stat-friend-text/40">
                Energy Cost -{energyRed}%
              </span>
            )}
            {eventRec > 0 && (
              <span className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf">
                Event Recov +{eventRec}%
              </span>
            )}
            {failProt > 0 && (
              <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid">
                Failure -{failProt}%
              </span>
            )}
            {witRec > 0 && (
              <span className="px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky border border-sky">
                Wit +{witRec}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs font-bold tabular-nums ${className}`}
      >
        <span className={friend > 0 ? 'text-sakura' : 'text-ink-muted'}>Friend {friend}%</span>
        <span className={prio > 0 ? 'text-sky' : 'text-ink-muted'}>Prio {prio}</span>
        <span className={train > 0 ? 'text-gold-text' : 'text-ink-muted'}>Train {train}%</span>
        {mood > 0 && <span className="text-stat-group-text">Mood {mood}%</span>}
        {gauge > 0 && <span className="text-stat-friend-text">Gauge {gauge}</span>}
        {hint > 0 && <span className="text-stat-group-text">Hint +{hint}</span>}
        {race > 0 && <span className="text-turf">Race {race}%</span>}
        {fan > 0 && <span className="text-stat-stamina-text">Fan {fan}%</span>}
        {sp > 0 && <span className="text-sky">SP +{sp}</span>}
        {statBonusEntries.length > 0 && (
          <span className="text-turf">
            {statBonusEntries.map(([st, v]) => `+${v} ${st === 'Wisdom' ? 'Wit' : st}`).join(' ')}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-1 text-2xs font-bold tabular-nums ${className}`}>
      <span
        className={`px-1.5 py-0.5 rounded-chip border ${
          friend > 0
            ? 'bg-sakura-bg text-sakura border-sakura'
            : 'bg-subsurface text-ink-muted border-line'
        }`}
      >
        Friend {friend}%
      </span>
      <span
        className={`px-1.5 py-0.5 rounded-chip border ${
          prio > 0 ? 'bg-sky-bg text-sky border-sky' : 'bg-subsurface text-ink-muted border-line'
        }`}
      >
        Prio {prio}
      </span>
      <span
        className={`px-1.5 py-0.5 rounded-chip border ${
          train > 0
            ? 'bg-gold-bg text-gold-text border-gold-solid'
            : 'bg-subsurface text-ink-muted border-line'
        }`}
      >
        Train {train}%
      </span>
      {mood > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-stat-group-bg text-stat-group-text border-stat-group-text/40">
          Mood {mood}%
        </span>
      )}
      {gauge > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-stat-friend-bg text-stat-friend-text border-stat-friend-text/40">
          Gauge {gauge}
        </span>
      )}
      {hint > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-stat-group-bg text-stat-group-text border-stat-group-text/40">
          Hint +{hint}
        </span>
      )}
      {race > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-turf-bg text-turf border-turf">
          Race {race}%
        </span>
      )}
      {fan > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-stat-stamina-bg text-stat-stamina-text border-stat-stamina-text/40">
          Fan {fan}%
        </span>
      )}
      {sp > 0 && (
        <span className="px-1.5 py-0.5 rounded-chip border bg-sky-bg text-sky border-sky">
          SP +{sp}
        </span>
      )}
      {statBonusEntries.map(([st, val]) => (
        <span
          key={st}
          className="px-1.5 py-0.5 rounded-chip border bg-turf-bg text-turf border-turf"
        >
          +{val} {st === 'Wisdom' ? 'Wit' : st}
        </span>
      ))}
    </div>
  );
}
