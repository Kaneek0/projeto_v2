import React from 'react';
import { AlertCircle } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { Panel, StatMeter } from '../ui';

export default function BuildHeroSummary({
  buildParams,
  targetMaster,
  effectiveInstance,
  activeAnalysis,
  activeReport,
  activeDeck,
  activeScenario,
  activeHarmony,
  displayedPortfolio,
  vStyle,
}) {
  const portfolio = displayedPortfolio || activeHarmony?.portfolio || activeDeck?.portfolio || null;
  const staminaMarginPct =
    portfolio?.staminaMargin != null ? Math.round(portfolio.staminaMargin.marginRatio * 100) : null;

  return (
    <Panel scenarioId={buildParams.scenarioId} accent="scenario" className="p-3 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <UmaAvatar
            master={targetMaster}
            size="md"
            starLevel={effectiveInstance.starUnlock}
            potentialLevel={effectiveInstance.potentialLevel}
          />
          <div className="min-w-0 space-y-0.5">
            {targetMaster?.title && (
              <div className="text-xs font-bold text-sakura truncate">
                [{targetMaster.title}]
              </div>
            )}
            <h2 className="text-xl font-extrabold text-ink truncate">
              {targetMaster?.name}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-secondary">
              <span className="text-gold-text font-extrabold">
                {effectiveInstance.starUnlock}★
              </span>
              <span aria-hidden="true">·</span>
              <span>Awakening Lv {effectiveInstance.potentialLevel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-sakura font-bold truncate">
                {activeAnalysis.uniqueSkill.name}
              </span>
            </div>
          </div>
        </div>

        <div className={`px-3.5 py-2 rounded-control border text-right ${vStyle.box}`}>
          <div className="flex items-center justify-end gap-2">
            <span className={`text-2xs font-black px-2 py-0.5 rounded-chip ${vStyle.badge}`}>
              {vStyle.label}
            </span>
            <span className={`text-xl font-black tabular-nums ${vStyle.text}`}>
              {activeAnalysis.verdict.score}%
            </span>
          </div>
          <div className="text-2xs text-ink-secondary font-semibold mt-0.5">
            {buildParams.surface} · {buildParams.distance} · {activeReport.label}
          </div>
        </div>
      </div>

      {/* TARGET STATS DIRETO NO TOPO (GAME8 / GAMETORA) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-3 border-t border-line">
        {[
          { label: 'SPD', type: 'Speed', val: activeDeck.targetStats.Speed },
          { label: 'STA', type: 'Stamina', val: activeDeck.targetStats.Stamina },
          { label: 'PWR', type: 'Power', val: activeDeck.targetStats.Power },
          { label: 'GUTS', type: 'Guts', val: activeDeck.targetStats.Guts },
          { label: 'WIT', type: 'Wisdom', val: activeDeck.targetStats.Wisdom },
        ].map((stat) => (
          <StatMeter
            key={stat.label}
            label={stat.label}
            type={stat.type}
            value={Number(stat.val) || 600}
            cap={activeScenario?.statCap?.[stat.type] ?? 1500}
          />
        ))}
      </div>

      {/* AUDITORIA HARMÔNICA DO DECK (SKILLS, GOLDS, RACE BONUS & LINK) */}
      {activeHarmony && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-line text-xs">
          <div className="space-y-0.5">
            <div className="text-2xs font-bold text-ink-muted uppercase">
              Golds Compatíveis
            </div>
            <div className="font-extrabold text-ink tabular-nums">
              {activeHarmony.compatibleGolds.length} total
              <span className="text-2xs font-semibold text-gold-text ml-1">
                ({activeHarmony.guaranteedCardGoldsCount + activeHarmony.umaGoldsCount} garant.)
              </span>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="text-2xs font-bold text-ink-muted uppercase">
              Cobertura de Golds
            </div>
            <div className="font-bold text-ink tabular-nums text-2xs">
              Speed {activeHarmony.roleCounts.speed} · Accel {activeHarmony.roleCounts.accel} ·{' '}
              Recovery{' '}
              <span
                className={
                  (buildParams.distance === 'Medium' || buildParams.distance === 'Long') &&
                  activeHarmony.roleCounts.recovery === 0
                    ? 'text-sakura font-black'
                    : 'text-turf font-black'
                }
              >
                {activeHarmony.roleCounts.recovery}
              </span>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="text-2xs font-bold text-ink-muted uppercase">
              Race Bonus (Deck)
            </div>
            <div className="font-extrabold text-ink tabular-nums">
              +{activeHarmony.totalRaceBonus}%
              {buildParams.scenarioId === 'scenario_mnt' && (
                <span
                  className={`text-2xs ml-1 ${
                    activeHarmony.totalRaceBonus >= 35 ? 'text-turf' : 'text-gold-text'
                  }`}
                >
                  (Meta 35%+)
                </span>
              )}
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="text-2xs font-bold text-ink-muted uppercase">
              Carta Link do Cenário
            </div>
            <div className="font-bold truncate">
              {!activeHarmony.linkStatus.hasLinkRequirement ? (
                <span className="text-ink-secondary">Opcional neste cenário</span>
              ) : activeHarmony.linkStatus.present ? (
                <span className="text-turf">
                  Ativa ({activeHarmony.linkStatus.inRental ? 'Empréstimo' : 'Inventário'})
                </span>
              ) : (
                <span className="text-gold-text">Ausente neste deck</span>
              )}
            </div>
          </div>
        </div>
      )}

      {portfolio && (
        <div
          data-testid="deck-portfolio-summary"
          className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-2xs"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold uppercase text-ink-muted mr-1">Papéis no Deck:</span>
            {(portfolio.covered || []).map((role) => (
              <span
                key={`cov-${role}`}
                className="px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf font-bold"
              >
                ✓ {role}
              </span>
            ))}
            {(portfolio.missing || []).map((role) => (
              <span
                key={`miss-${role}`}
                className="px-2 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura font-bold"
              >
                Falta: {role}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono font-bold tabular-nums">
            {staminaMarginPct !== null && (
              <span
                className={
                  staminaMarginPct < 0
                    ? 'text-sakura'
                    : staminaMarginPct < 8
                      ? 'text-gold-text'
                      : 'text-turf'
                }
              >
                Margem STA: {staminaMarginPct >= 0 ? `+${staminaMarginPct}%` : `${staminaMarginPct}%`}
              </span>
            )}
            {portfolio.duplicates?.length > 0 && (
              <span className="text-gold-text">
                {portfolio.duplicates.length} sobreposição(ões)
              </span>
            )}
          </div>
        </div>
      )}

      {activeHarmony?.warnings?.length > 0 && (
        <div className="space-y-1.5">
          {activeHarmony.warnings.slice(0, 2).map((warn) => (
            <div
              key={warn}
              className="text-xs text-gold-text bg-gold-bg border border-gold-solid rounded-control px-3 py-2 flex items-center gap-2 font-medium"
            >
              <AlertCircle className="w-4 h-4 text-gold-text shrink-0" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
