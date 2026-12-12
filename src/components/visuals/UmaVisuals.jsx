import React, { useState } from 'react';
import { SupportTypeIcon } from '../ui/SupportTypeIcon';
import { AptitudeCell, ThumbFrame } from '../ui';
import { getUmaStatsAtStar } from '../gameVisualHelpers';
import { UmaCrestIcon } from './BrandIcons';

const STAT_ROWS_CONFIG = [
  { label: 'SPD', ariaName: 'Velocidade', type: 'Speed', text: 'text-stat-speed-text', bar: 'bg-stat-speed-text' },
  { label: 'STA', ariaName: 'Stamina', type: 'Stamina', text: 'text-stat-stamina-text', bar: 'bg-stat-stamina-text' },
  { label: 'PWR', ariaName: 'Força', type: 'Power', text: 'text-stat-power-text', bar: 'bg-stat-power-text' },
  { label: 'GUTS', ariaName: 'Garra', type: 'Guts', text: 'text-stat-guts-text', bar: 'bg-stat-guts-text' },
  { label: 'WIT', ariaName: 'Inteligência', type: 'Wisdom', text: 'text-stat-wit-text', bar: 'bg-stat-wit-text' },
];

export function UmaStarStatsBar({ master, starLevel, layout = 'rows' }) {
  const stats = getUmaStatsAtStar(master, starLevel);
  if (!stats) return null;
  const gains = master?.statGains || {};

  const rows = STAT_ROWS_CONFIG.map((cfg) => ({
    ...cfg,
    val: stats[cfg.type],
  }));

  if (layout === 'tiles') {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-center pt-2.5 border-t border-line">
        {rows.map((st) => {
          const gain = Number(gains[st.type]) || 0;
          const pct = Math.min(100, Math.max(12, Math.round(((Number(st.val) || 80) / 140) * 100)));
          return (
            <div
              key={st.label}
              className="bg-subsurface border border-line rounded-control py-1.5 px-1 space-y-1 min-w-0"
            >
              <div className="flex flex-col items-center justify-center gap-0.5">
                <SupportTypeIcon type={st.type} size="2xs" />
                <span className="text-2xs font-extrabold text-ink-secondary">{st.label}</span>
              </div>
              <div className={`text-xs font-black tabular-nums ${st.text}`}>{st.val}</div>
              <div className="w-full h-1 bg-line rounded-pill overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full rounded-pill ${st.bar} motion-safe:transition-[width] motion-safe:duration-200`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {gain > 0 ? (
                <div className="text-2xs font-extrabold text-gold-text leading-none">+{gain}%</div>
              ) : (
                <div className="text-2xs text-ink-muted leading-none">—</div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div role="list" className="border-t border-line pt-2.5 space-y-0.5">
      {rows.map((st) => {
        const gain = Number(gains[st.type]) || 0;
        const pct = Math.min(100, Math.max(12, Math.round(((Number(st.val) || 80) / 140) * 100)));
        const ariaLabel =
          gain > 0
            ? `${st.ariaName} ${st.val}, bônus +${gain}%`
            : `${st.ariaName} ${st.val}, sem bônus`;
        return (
          <div
            key={st.label}
            role="listitem"
            aria-label={ariaLabel}
            className="grid grid-cols-[4.5rem_1fr_2.25rem_2.75rem] items-center gap-2.5 py-1"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <SupportTypeIcon type={st.type} size="xs" />
              <span className="text-2xs font-extrabold text-ink-secondary">{st.label}</span>
            </div>
            <div className="h-1.5 rounded-pill bg-line overflow-hidden" aria-hidden="true">
              <div
                className={`h-full rounded-pill ${st.bar} motion-safe:transition-[width] motion-safe:duration-200`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className={`font-mono text-sm font-black tabular-nums text-right ${st.text}`}>
              {st.val}
            </span>
            <span
              className={`text-2xs font-extrabold text-right tabular-nums ${
                gain > 0 ? 'text-gold-text' : 'text-ink-muted'
              }`}
            >
              {gain > 0 ? `+${gain}%` : '—'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function TargetStatsBar({
  targetStats,
  statCap = null,
  fallbackValue = 0,
  title = null,
  className = '',
}) {
  if (!targetStats) return null;

  return (
    <div className={`space-y-1 ${className}`.trim()}>
      {title && (
        <div className="text-2xs font-extrabold text-ink-muted uppercase tracking-wider mb-1">
          {title}
        </div>
      )}
      <div role="list" className="space-y-0.5">
        {STAT_ROWS_CONFIG.map((st) => {
          const rawVal = Number(targetStats[st.type]);
          const numericVal =
            Number.isFinite(rawVal) && rawVal > 0 ? Math.round(rawVal) : fallbackValue;
          const rawCap = Number(statCap?.[st.type]);
          const safeCap = Number.isFinite(rawCap) && rawCap > 0 ? Math.round(rawCap) : 1500;
          const isAtCap = numericVal >= safeCap;
          const pct = Math.min(100, Math.max(8, Math.round((numericVal / safeCap) * 100)));
          const ariaLabel = `Meta de ${st.ariaName}: ${numericVal} de ${safeCap}`;

          return (
            <div
              key={st.label}
              role="listitem"
              aria-label={ariaLabel}
              className="grid grid-cols-[4rem_1fr_auto_auto] items-center gap-2 py-1"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <SupportTypeIcon type={st.type} size="xs" />
                <span className="text-2xs font-extrabold text-ink-secondary">{st.label}</span>
              </div>
              <div
                role="meter"
                aria-valuenow={numericVal}
                aria-valuemin={0}
                aria-valuemax={safeCap}
                aria-label={ariaLabel}
                className="h-1.5 rounded-pill bg-line overflow-hidden"
              >
                <div
                  className={`h-full rounded-pill ${st.bar} motion-safe:transition-[width] motion-safe:duration-200`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={`font-mono text-sm font-black tabular-nums text-right min-w-[2.5rem] ${st.text}`}>
                {numericVal}
              </span>
              <div className="text-right min-w-[3.75rem]">
                {isAtCap ? (
                  <span className="inline-block px-1.5 py-0.5 rounded-chip bg-gold-bg border border-gold-solid text-gold-text text-2xs font-extrabold leading-none whitespace-nowrap">
                    no limite
                  </span>
                ) : (
                  <span className="text-2xs font-mono font-bold text-ink-muted tabular-nums whitespace-nowrap">
                    / {safeCap}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


export function UmaAptitudesPanel({ master, highlightDistance, highlightStyle }) {
  if (!master?.surfaceAptitude && !master?.distanceAptitude && !master?.styleAptitude) {
    return null;
  }

  const surface = master.surfaceAptitude || {};
  const distance = master.distanceAptitude || {};
  const style = master.styleAptitude || {};

  const renderGroup = (title, items, activeKey) => (
    <div className="space-y-1">
      {title && (
        <div className="text-2xs font-bold text-ink-muted uppercase tracking-wider">{title}</div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        {items.map((item) => {
          const rank = item.rank || 'G';
          const isHighlighted = activeKey && activeKey === item.key;
          return (
            <AptitudeCell
              key={item.key}
              compact
              label={item.label}
              rank={rank}
              className={`w-full py-1 ${
                isHighlighted ? 'ring-2 ring-sakura ring-offset-1 ring-offset-surface' : ''
              }`.trim()}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-2.5 pt-2.5 border-t border-line">
      <div className="flex items-center justify-between gap-2">
        <span className="text-2xs font-extrabold text-ink-secondary uppercase tracking-wider">
          Aptidões de Corrida
        </span>
      </div>
      <div className="space-y-2">
        {renderGroup(
          'Pista',
          [
            { key: 'Turf', label: 'Turf', rank: surface.Turf },
            { key: 'Dirt', label: 'Dirt', rank: surface.Dirt },
          ],
          null
        )}
        {renderGroup(
          'Distância',
          [
            { key: 'Sprint', label: 'Sprint', rank: distance.Sprint },
            { key: 'Mile', label: 'Mile', rank: distance.Mile },
            { key: 'Medium', label: 'Medium', rank: distance.Medium },
            { key: 'Long', label: 'Long', rank: distance.Long },
          ],
          highlightDistance
        )}
        {renderGroup(
          'Posição / Estilo',
          [
            { key: 'FrontRunner', label: 'Front', rank: style.FrontRunner },
            { key: 'PaceChaser', label: 'Pace', rank: style.PaceChaser },
            { key: 'LateBloomer', label: 'Late', rank: style.LateBloomer },
            { key: 'EndRunner', label: 'End', rank: style.EndRunner },
          ],
          highlightStyle
        )}
      </div>
    </div>
  );
}

export function UmaAwakeningSkillsList({ master, potentialLevel, compact = false }) {
  const skills = master?.awakeningSkills || [];
  if (skills.length === 0) return null;
  const currentLv = Number(potentialLevel) || 1;

  return (
    <div className="space-y-1.5 pt-2.5 border-t border-line">
      <div className="text-2xs font-bold text-ink-muted uppercase tracking-wider">
        Potential &amp; Evolved Skills
      </div>
      <div className="grid grid-cols-2 gap-1.5 items-stretch">
        {skills.map((sk) => {
          const unlocked = currentLv >= sk.potentialLevel;
          const evo = sk.primaryEvolution || sk.evolvedSkills?.[0] || null;
          return (
            <div
              key={sk.potentialLevel}
              title={
                evo
                  ? `${sk.skillName} → Evolved: ${evo.name} (${evo.desc}) · Requisito: ${evo.conditionsText}`
                  : sk.skillName
              }
              className={`px-2 py-1.5 rounded-control border text-2xs flex flex-col justify-start gap-0.5 min-w-0 transition-colors ${
                unlocked
                  ? evo
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal'
                  : 'bg-subsurface border-line text-ink-muted opacity-75'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`text-2xs font-mono font-bold px-1.5 py-0.5 rounded-chip shrink-0 ${
                    unlocked
                      ? evo
                        ? 'bg-sakura-solid text-sakura-on'
                        : sk.isGold
                          ? 'bg-gold-solid text-gold-on'
                          : 'bg-sky-solid text-sky-on'
                      : 'bg-subsurface text-ink-muted border border-line'
                  }`}
                >
                  Lv{sk.potentialLevel}
                </span>
                <span className="truncate font-semibold">{sk.skillName}</span>
              </div>
              {evo && (
                <div className="text-2xs font-extrabold uma-skill-evo-label line-clamp-2 break-words pl-0.5">
                  → {evo.name}
                </div>
              )}
              {!compact && evo && (
                <div className="text-2xs opacity-80 leading-tight pl-0.5 line-clamp-2">
                  {evo.conditionsText}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UmaAvatar({ master, size = 'md', starLevel, potentialLevel }) {
  const [failedSrcs, setFailedSrcs] = useState({});
  const [loadedSrc, setLoadedSrc] = useState(null);
  const effectiveStar = starLevel ?? master?.baseRarity ?? 1;
  const sizeClass =
    size === 'xs'
      ? 'w-10 h-10 rounded-chip'
      : size === 'sm'
        ? 'w-12 h-12 rounded-control'
        : size === 'lg'
          ? 'w-20 h-20 rounded-card'
          : 'w-16 h-16 rounded-control';

  const candidates = [master?.image, master?.thumb].filter(Boolean);
  const activeSrc = candidates.find((url) => !failedSrcs[url]);
  const isLoaded = Boolean(activeSrc && loadedSrc === activeSrc);

  const showStars = starLevel !== undefined && starLevel !== null && size !== 'xs';
  const showPotential =
    potentialLevel !== undefined && potentialLevel !== null && (size === 'md' || size === 'lg');

  return (
    <ThumbFrame
      rarity={effectiveStar >= 4 ? 'SSR' : null}
      className={`${sizeClass} ${effectiveStar === 3 ? 'border-sakura' : ''}`.trim()}
    >
      <div className="w-full h-full relative flex items-center justify-center bg-subsurface">
        {!activeSrc ? (
          <UmaCrestIcon className="w-6 h-6 text-sakura" />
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
              alt={master?.name || 'Uma'}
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
              className="w-full h-full object-contain relative z-10"
            />
          </>
        )}

        {showPotential && (
          <div
            className={`absolute top-1 right-1 z-20 px-1 py-0.2 rounded-chip text-2xs font-black leading-tight border shadow-paper ${
              Number(potentialLevel) >= 5
                ? 'bg-gold-solid text-gold-on border-gold-solid'
                : 'bg-stat-group-text text-surface border-stat-group-text/40'
            }`}
          >
            Lv{potentialLevel}
          </div>
        )}

        {showStars && (
          <div className="absolute inset-x-0 bottom-0 z-20 uma-scrim pt-2 pb-0.5 flex items-center justify-center gap-[1px]">
            {[1, 2, 3, 4, 5].map((s) => (
              <svg
                key={s}
                viewBox="0 0 20 20"
                className={`${size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5'} ${
                  s <= effectiveStar ? 'text-gold-solid' : 'text-surface/40'
                }`}
                fill="currentColor"
              >
                <path d="M10 1.6l2.45 4.96 5.47.8-3.96 3.86.93 5.45L10 14.1l-4.89 2.57.93-5.45L2.08 7.36l5.47-.8L10 1.6z" />
              </svg>
            ))}
          </div>
        )}
      </div>
    </ThumbFrame>
  );
}
