import React, { useState } from 'react';
import {
  Star,
  ShieldCheck,
  BatteryCharging,
  Heart,
  AlertTriangle,
  Scale,
  Link2,
} from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardDropdown,
  SupportCardStatsStrip,
} from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { Panel, Pennant, Select, formatSkillRoleLabel } from '../ui';
import { getScenarioLinksForCard } from '../../data/scenarioGuidesData';
import { formatUncapLabel } from '../gameVisualHelpers';
import {
  tierStyle,
  eventToneClass,
  goldBadgeFor,
  computeCardVerdictBreakdown,
} from './compareStyles';
import GametoraSkillDetails from './GametoraSkillDetails';

export default function CompareCardsPanel({
  repo,
  engine,
  analyzeCardBestSkills,
  ownedCards,
  allMasterCards,
  compareCard1,
  setCompareCard1,
  compareCard2,
  setCompareCard2,
  compareDistance,
  compareStyle,
  setCompareSkillA,
  setCompareMode,
  onOpenScenarioGuide,
}) {
  const [eventConditionFilter, setEventConditionFilter] = useState('no_loss');
  const [eventRarityFilter, setEventRarityFilter] = useState('ALL');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [uncapOverrideA, setUncapOverrideA] = useState(null);
  const [uncapOverrideB, setUncapOverrideB] = useState(null);

  const distanceForPower = compareDistance === 'ALL' ? 'Mile' : compareDistance;
  const distanceLabel = compareDistance === 'ALL' ? 'Geral' : compareDistance;
  const cardA = repo.getSupportCard(compareCard1);
  const cardB = repo.getSupportCard(compareCard2);
  const analysisA = analyzeCardBestSkills(cardA, {
    distance: compareDistance,
    style: compareStyle,
  });
  const analysisB = analyzeCardBestSkills(cardB, {
    distance: compareDistance,
    style: compareStyle,
  });

  const evalA = engine.evaluateCardComplete(compareCard1, {
    distance: compareDistance,
    style: compareStyle,
    ownedCards,
    uncapOverride: uncapOverrideA,
  });
  const evalB = engine.evaluateCardComplete(compareCard2, {
    distance: compareDistance,
    style: compareStyle,
    ownedCards,
    uncapOverride: uncapOverrideB,
  });

  const bestSkillScoreA = analysisA?.bestSkill?.metaScore || 0;
  const bestSkillScoreB = analysisB?.bestSkill?.metaScore || 0;

  const verdictA = computeCardVerdictBreakdown({
    card: cardA,
    evalData: evalA,
    skillAnalysis: analysisA,
  });
  const verdictB = computeCardVerdictBreakdown({
    card: cardB,
    evalData: evalB,
    skillAnalysis: analysisB,
  });
  const overallCompareA = verdictA.totalScore;
  const overallCompareB = verdictB.totalScore;
  const winnerSign = overallCompareA >= overallCompareB ? 1 : -1;
  const deltaPowerWeighted = (verdictA.powerWeighted - verdictB.powerWeighted) * winnerSign;
  const deltaSkillsWeighted = (verdictA.skillsWeighted - verdictB.skillsWeighted) * winnerSign;
  const deltaEventsWeighted = (verdictA.eventsWeighted - verdictB.eventsWeighted) * winnerSign;
  const formatSigned = (n) => (n > 0 ? `+${n}` : String(n));

  const conditionRankedCards = engine.rankCardsByEventsAndCondition({
    distance: compareDistance,
    style: compareStyle,
    conditionFilter: eventConditionFilter,
    rarityFilter: eventRarityFilter,
    typeFilter: eventTypeFilter,
    ownedCards,
  });

  const effectiveStyleForMeta = compareStyle === 'ALL' ? 'PaceChaser' : compareStyle;
  const compareMetaSummary = React.useMemo(() => {
    const firstUmaId = repo.getAllUmas?.()?.[0]?.id || null;
    if (!firstUmaId || !cardA || !cardB) return null;
    const comp = engine.compareToMeta(
      {
        targetUmaId: firstUmaId,
        targetDistance: distanceForPower,
        targetStyle: effectiveStyleForMeta,
        deckScore: overallCompareA + overallCompareB,
        recommendedDeck: [
          {
            cardId: compareCard1,
            uncapLevel: evalA?.effectiveUncap ?? 4,
            trainingScore: evalA?.powerScore || 0,
            master: cardA,
            matchedHints: (analysisA?.rankedSkills || []).slice(0, 6).map((s) => s.skillName),
          },
          {
            cardId: compareCard2,
            uncapLevel: evalB?.effectiveUncap ?? 4,
            trainingScore: evalB?.powerScore || 0,
            master: cardB,
            matchedHints: (analysisB?.rankedSkills || []).slice(0, 6).map((s) => s.skillName),
          },
        ],
      },
      null,
      {
        umaId: firstUmaId,
        distance: distanceForPower,
        style: effectiveStyleForMeta,
        ownedCards,
      }
    );

    const findBestTypeBenchmark = (targetCard, targetEval) => {
      if (!targetCard || !targetEval) return null;
      const sameTypeCards = (allMasterCards || [])
        .filter((c) => c.cardType === targetCard.cardType && c.rarity === 'SSR')
        .map((c) => {
          const pow = engine.calculateCardPowerScore(
            { cardId: c.id, uncapLevel: 4 },
            distanceForPower,
            null,
            { style: effectiveStyleForMeta }
          );
          return { card: c, powerScore: pow };
        })
        .sort((a, b) => b.powerScore - a.powerScore);
      const topBench = sameTypeCards[0] || null;
      if (!topBench) return null;
      const rawGap = Math.round(targetEval.powerScore - topBench.powerScore);
      const isTopRef = topBench.card.id === targetCard.id && targetEval.effectiveUncap === 4;
      const powerGap = Math.min(0, rawGap);
      const powerPercent =
        topBench.powerScore > 0
          ? isTopRef
            ? 100
            : Math.min(99, Math.round((targetEval.powerScore / topBench.powerScore) * 100))
          : 100;
      return {
        benchName: topBench.card.name,
        benchPower: topBench.powerScore,
        powerGap,
        powerPercent,
        isTopRef,
      };
    };

    return {
      sourceLabel: comp.sourceLabel,
      hasExplicitMeta: comp.hasExplicitMeta,
      missingKeyCards: comp.missingKeyCards.slice(0, 4),
      missingRoles: comp.missingRoles,
      benchA: findBestTypeBenchmark(cardA, evalA),
      benchB: findBestTypeBenchmark(cardB, evalB),
    };
  }, [
    repo,
    engine,
    cardA,
    cardB,
    compareCard1,
    compareCard2,
    distanceForPower,
    effectiveStyleForMeta,
    ownedCards,
    allMasterCards,
    evalA,
    evalB,
    analysisA,
    analysisB,
    overallCompareA,
    overallCompareB,
  ]);

  return (
    <div className="space-y-6">
      {evalA && evalB && (
        <Panel accent="sky" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-ink uppercase">
              <Scale className="w-4 h-4 text-sky" />
              <span>Veredito Completo: Atributos + Skills + Eventos &amp; Energia</span>
            </div>
            <span
              className={`text-xs font-black px-3.5 py-1 rounded-control border ${
                overallCompareA === overallCompareB
                  ? 'bg-sky-bg text-sky border-sky/40'
                  : overallCompareA > overallCompareB
                    ? 'bg-sakura-bg text-sakura border-sakura/40'
                    : 'bg-sky-bg text-sky border-sky/40'
              }`}
            >
              {overallCompareA === overallCompareB
                ? `Empate Geral (${overallCompareA} pts)`
                : overallCompareA > overallCompareB
                  ? `Melhor no Geral: ${cardA?.name} (+${overallCompareA - overallCompareB} pts)`
                  : `Melhor no Geral: ${cardB?.name} (+${overallCompareB - overallCompareA} pts)`}
            </span>
          </div>

          <div
            data-testid="verdict-weights-breakdown"
            className="text-2xs text-ink-secondary bg-subsurface border border-line rounded-control px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums"
          >
            <span className="font-sans font-semibold text-ink-muted">
              Pesos do Veredito ({overallCompareA} vs {overallCompareB}):
            </span>
            <span>
              Treino ×0,55 ({formatSigned(deltaPowerWeighted)}) + Skills ×1,35/0,45 (
              {formatSigned(deltaSkillsWeighted)}) + Eventos ×1,25 (
              {formatSigned(deltaEventsWeighted)}) ={' '}
              <strong className="text-ink">
                {formatSigned(Math.abs(overallCompareA - overallCompareB))} pts
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <Panel variant="subpanel" className="p-3 space-y-1">
              <div className="text-2xs font-bold uppercase text-ink-secondary">
                Treino / Atributos ({distanceLabel})
              </div>
              <div className="font-extrabold text-ink tabular-nums">
                <span className="text-sakura">{evalA.powerScore}</span>
                {' vs '}
                <span className="text-sky">{evalB.powerScore}</span>
              </div>
              <div className="text-2xs font-bold text-gold-text">
                {evalA.powerScore === evalB.powerScore
                  ? 'Empate em atributos'
                  : evalA.powerScore > evalB.powerScore
                    ? `Carta A +${evalA.powerScore - evalB.powerScore} pts`
                    : `Carta B +${evalB.powerScore - evalA.powerScore} pts`}
              </div>
            </Panel>

            <Panel variant="subpanel" className="p-3 space-y-1">
              <div className="text-2xs font-bold uppercase text-ink-secondary">
                Melhor Skill
              </div>
              <div className="font-extrabold text-ink tabular-nums">
                <span className="text-sakura">{bestSkillScoreA}</span>
                {' vs '}
                <span className="text-sky">{bestSkillScoreB}</span>
              </div>
              <div className="text-2xs font-bold text-turf break-words">
                {bestSkillScoreA === bestSkillScoreB
                  ? 'Empate em skills'
                  : bestSkillScoreA > bestSkillScoreB
                    ? `Carta A (${analysisA?.bestSkill?.skillName || '—'})`
                    : `Carta B (${analysisB?.bestSkill?.skillName || '—'})`}
              </div>
            </Panel>

            <Panel variant="subpanel" className="p-3 space-y-1">
              <div className="text-2xs font-bold uppercase text-ink-secondary">
                Eventos &amp; Energia
              </div>
              <div className="font-extrabold text-ink tabular-nums">
                <span className="text-sakura">
                  {evalA.eventEval.eventEnergyScore}
                </span>
                {' vs '}
                <span className="text-sky">
                  {evalB.eventEval.eventEnergyScore}
                </span>
              </div>
              <div className="text-2xs font-bold text-turf">
                {evalA.eventEval.eventEnergyScore === evalB.eventEval.eventEnergyScore
                  ? 'Mesma nota em energia/eventos'
                  : evalA.eventEval.eventEnergyScore > evalB.eventEval.eventEnergyScore
                    ? `Carta A +${evalA.eventEval.eventEnergyScore - evalB.eventEval.eventEnergyScore} pts (Mais segura/energia)`
                    : `Carta B +${evalB.eventEval.eventEnergyScore - evalA.eventEval.eventEnergyScore} pts (Mais segura/energia)`}
              </div>
            </Panel>

            <Panel variant="subpanel" className="p-3 space-y-1">
              <div className="text-2xs font-bold uppercase text-ink-secondary">
                Energia &amp; RNG da Gold Skill
              </div>
              <div className="text-2xs font-bold text-ink">
                A:{' '}
                <span
                  className={
                    evalA.eventEval.hasGuaranteedLoss
                      ? 'text-sakura'
                      : evalA.eventEval.hasOptionalLoss
                        ? 'text-gold-text'
                        : 'text-turf'
                  }
                >
                  {evalA.eventEval.hasGuaranteedLoss
                    ? `Perde (${evalA.eventEval.summary.worstEnergyLoss})`
                    : evalA.eventEval.hasOptionalLoss
                      ? `Evitável (${evalA.eventEval.summary.worstEnergyLoss})`
                      : 'Não perde'}
                </span>
                {goldBadgeFor(evalA.eventEval) && (
                  <span className={`ml-1.5 ${goldBadgeFor(evalA.eventEval).textCls}`}>
                    · {goldBadgeFor(evalA.eventEval).short}
                  </span>
                )}
              </div>
              <div className="text-2xs font-bold text-ink">
                B:{' '}
                <span
                  className={
                    evalB.eventEval.hasGuaranteedLoss
                      ? 'text-sakura'
                      : evalB.eventEval.hasOptionalLoss
                        ? 'text-gold-text'
                        : 'text-turf'
                  }
                >
                  {evalB.eventEval.hasGuaranteedLoss
                    ? `Perde (${evalB.eventEval.summary.worstEnergyLoss})`
                    : evalB.eventEval.hasOptionalLoss
                      ? `Evitável (${evalB.eventEval.summary.worstEnergyLoss})`
                      : 'Não perde'}
                </span>
                {goldBadgeFor(evalB.eventEval) && (
                  <span className={`ml-1.5 ${goldBadgeFor(evalB.eventEval).textCls}`}>
                    · {goldBadgeFor(evalB.eventEval).short}
                  </span>
                )}
              </div>
            </Panel>
          </div>

          {(() => {
            const sA = evalA.powerBreakdown?.stats || {};
            const sB = evalB.powerBreakdown?.stats || {};
            const statBonusCount = (s) =>
              (s.statBonusEntries || []).reduce((acc, [, v]) => acc + (Number(v) || 0), 0);
            const formatStatBonus = (s) =>
              (s.statBonusEntries || []).length > 0
                ? s.statBonusEntries
                    .map(([st, v]) => `+${v} ${st === 'Wisdom' ? 'Wit' : st}`)
                    .join(' ')
                : '—';
            const rows = [
              {
                label: 'Friendship',
                a: sA.friendshipBonus || 0,
                b: sB.friendshipBonus || 0,
                unit: '%',
              },
              {
                label: 'Special Prio',
                a: sA.specialtyRate || 0,
                b: sB.specialtyRate || 0,
                unit: '',
              },
              {
                label: 'Training Eff',
                a: sA.trainingBonus || 0,
                b: sB.trainingBonus || 0,
                unit: '%',
              },
              { label: 'Mood Effect', a: sA.moodEffect || 0, b: sB.moodEffect || 0, unit: '%' },
              {
                label: 'Initial Gauge',
                a: sA.initialStatGauge || 0,
                b: sB.initialStatGauge || 0,
                unit: '',
              },
              {
                label: 'Hint Lv',
                a: sA.hintLevelBonus || 0,
                b: sB.hintLevelBonus || 0,
                prefix: '+',
              },
              { label: 'Race Bonus', a: sA.raceBonus || 0, b: sB.raceBonus || 0, unit: '%' },
              { label: 'Fan Bonus', a: sA.fanBonus || 0, b: sB.fanBonus || 0, unit: '%' },
              {
                label: 'SP Bonus',
                a: sA.skillPointBonus || 0,
                b: sB.skillPointBonus || 0,
                prefix: '+',
              },
              {
                label: 'Stat Bonus',
                a: statBonusCount(sA),
                b: statBonusCount(sB),
                displayA: formatStatBonus(sA),
                displayB: formatStatBonus(sB),
              },
            ];

            return (
              <div className="pt-2.5 border-t border-line space-y-2">
                <div className="text-2xs font-extrabold uppercase text-ink-secondary">
                  Comparativo Direto de Status da Carta (A vs B)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-2xs">
                  {rows.map((row) => {
                    const aWins = row.a > row.b;
                    const bWins = row.b > row.a;
                    const valA = row.displayA ?? `${row.prefix || ''}${row.a}${row.unit || ''}`;
                    const valB = row.displayB ?? `${row.prefix || ''}${row.b}${row.unit || ''}`;
                    return (
                      <Panel
                        key={row.label}
                        variant="subpanel"
                        className="px-2.5 py-2 flex flex-col gap-0.5"
                      >
                        <span className="text-2xs font-bold text-ink-muted break-words">
                          {row.label}
                        </span>
                        <div className="font-extrabold font-mono tabular-nums flex items-center gap-1 flex-wrap">
                          <span
                            className={
                              aWins
                                ? 'text-sakura underline decoration-sakura-solid/60'
                                : 'text-ink-secondary'
                            }
                          >
                            {valA}
                          </span>
                          <span className="text-ink-muted text-2xs">vs</span>
                          <span
                            className={
                              bWins
                                ? 'text-sky underline decoration-sky-solid/60'
                                : 'text-ink-secondary'
                            }
                          >
                            {valB}
                          </span>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </Panel>
      )}

      {compareMetaSummary && (
        <SectionDrawer
          variant="panel"
          defaultOpen={false}
          title={`Lacunas vs meta (${compareMetaSummary.sourceLabel})`}
          subtitle="Distância das cartas selecionadas até a referência do mesmo tipo e lacunas de build"
          summary={`${compareMetaSummary.missingRoles?.length || 0} papel(is) em falta · ${compareMetaSummary.missingKeyCards?.length || 0} carta(s) da ref.`}
          accentClass="text-gold-text"
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { label: 'Carta A', card: cardA, bench: compareMetaSummary.benchA, accent: 'text-sakura' },
                { label: 'Carta B', card: cardB, bench: compareMetaSummary.benchB, accent: 'text-sky' },
              ].map((entry) => (
                <Panel key={entry.label} variant="subpanel" className="p-3 space-y-1 text-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-black uppercase ${entry.accent}`}>
                      {entry.label}: {entry.card?.name}
                    </span>
                    {entry.bench && (
                      <span
                        className={`font-mono font-black tabular-nums ${
                          entry.bench.isTopRef ? 'text-turf' : 'text-gold-text'
                        }`}
                      >
                        {entry.bench.isTopRef || entry.bench.powerGap === 0
                          ? `0 pts da ref. (${entry.bench.powerPercent}% do topo ${entry.card?.cardType})`
                          : `-${Math.abs(entry.bench.powerGap)} pts da ref. · ${entry.bench.powerPercent}%`}
                      </span>
                    )}
                  </div>
                  {entry.bench && (
                    <div className="text-ink-secondary">
                      {entry.bench.isTopRef
                        ? `Já é a principal referência MLB de ${entry.card?.cardType} (${entry.bench.benchPower} pts).`
                        : `Referência ${entry.card?.cardType} MLB: ${entry.bench.benchName} (${entry.bench.benchPower} pts).`}
                    </div>
                  )}
                </Panel>
              ))}
            </div>

            {compareMetaSummary.missingKeyCards?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-2xs">
                <span className="font-bold text-ink-muted mr-1">
                  Cartas de referência ({distanceLabel}):
                </span>
                {compareMetaSummary.missingKeyCards.map((mc) => (
                  <span
                    key={mc.cardId}
                    className="px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-bold"
                  >
                    {mc.name} ({mc.cardType})
                  </span>
                ))}
              </div>
            )}
          </div>
        </SectionDrawer>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            label: 'Carta A (SSR / SR / R)',
            value: compareCard1,
            onChange: (nextId) => {
              setCompareCard1(nextId);
              setUncapOverrideA(null);
            },
            accent: 'text-sakura',
            pillActiveClass: 'bg-sakura-solid text-sakura-on border-sakura',
            uncapOverride: uncapOverrideA,
            setUncapOverride: setUncapOverrideA,
            skillAnalysis: analysisA,
            cardEval: evalA,
            overallScore: overallCompareA,
          },
          {
            label: 'Carta B (SSR / SR / R)',
            value: compareCard2,
            onChange: (nextId) => {
              setCompareCard2(nextId);
              setUncapOverrideB(null);
            },
            accent: 'text-sky',
            pillActiveClass: 'bg-sky-solid text-sky-on border-sky',
            uncapOverride: uncapOverrideB,
            setUncapOverride: setUncapOverrideB,
            skillAnalysis: analysisB,
            cardEval: evalB,
            overallScore: overallCompareB,
          },
        ].map((slot) => {
          const owned = ownedCards.find((c) => c.cardId === slot.value);
          const master = repo.getSupportCard(slot.value);
          const hasOverride = slot.uncapOverride !== null && slot.uncapOverride !== undefined;
          const effectiveUncap = hasOverride
            ? slot.uncapOverride
            : owned
              ? owned.uncapLevel
              : 4;
          const effectiveLevel = hasOverride ? undefined : owned?.cardLevel;
          const score = master
            ? engine.calculateCardPowerScore(
                {
                  cardId: slot.value,
                  uncapLevel: effectiveUncap,
                  cardLevel: effectiveLevel,
                },
                distanceForPower
              )
            : 0;
          const score0LB = master
            ? engine.calculateCardPowerScore(
                { cardId: slot.value, uncapLevel: 0 },
                distanceForPower
              )
            : 0;
          const scoreMLB = master
            ? engine.calculateCardPowerScore(
                { cardId: slot.value, uncapLevel: 4 },
                distanceForPower
              )
            : 0;
          const stats0LB = master?.effectsByLB?.['0'] || {};
          const statsMLB = master?.effectsByLB?.['4'] || {};
          const lbStats =
            master?.effectsByLB?.[String(effectiveUncap)] || master?.effectsByLB?.['4'] || {};
          const sa = slot.skillAnalysis;

          return (
            <Panel
              key={slot.label}
              accent={slot.label.includes('Carta A') ? 'sakura' : 'sky'}
              className="p-3 sm:p-5 space-y-4 min-w-0"
            >
              <label className="text-xs font-bold text-ink-secondary uppercase block">
                {slot.label}
              </label>
              <SupportCardDropdown
                value={slot.value}
                onChange={slot.onChange}
                ownedCards={ownedCards}
                allCards={allMasterCards}
              />

              <Panel variant="subpanel" className="p-4 space-y-3">
                <div className="flex items-center gap-3.5">
                  <SupportCardThumb
                    master={master}
                    size="lg"
                    uncapLevel={effectiveUncap}
                    cardLevel={effectiveLevel}
                  />
                  <div className="min-w-0 flex-1">
                    {master?.title && (
                      <div className="text-xs text-sakura font-semibold truncate">
                        [{master.title}]
                      </div>
                    )}
                    <div className={`text-lg font-display font-extrabold truncate ${slot.accent}`}>
                      {master?.name}
                    </div>
                    <div className="text-xs text-ink-secondary flex items-center gap-1.5 flex-wrap mt-0.5">
                      {master?.cardType && <SupportTypeIcon type={master.cardType} size="xs" />}
                      <Pennant rarity={master?.rarity || 'SR'} size="xs" />
                      <span>
                        {master?.cardType} ·{' '}
                        {hasOverride
                          ? `Simulando ${formatUncapLabel(effectiveUncap)}`
                          : owned
                            ? `Seu LB: ${formatUncapLabel(effectiveUncap)}`
                            : 'Simulação MLB'}
                      </span>
                    </div>
                    {(() => {
                      const sLinks = getScenarioLinksForCard(master);
                      if (!sLinks.length) return null;
                      return (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {sLinks.map((lnk) => (
                            <button
                              key={lnk.scenarioId}
                              type="button"
                              onClick={() => onOpenScenarioGuide?.(lnk.scenarioId)}
                              title={`${lnk.scenarioName} (${lnk.roleLabel}): ${lnk.effect}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip border text-2xs font-extrabold transition-colors ${lnk.badgeClass}`}
                            >
                              <Link2 className="w-3 h-3" />
                              <span>Link: {lnk.scenarioName}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* SELETOR DE VERSÃO (0LB / SEM MLB ATÉ MLB) + COMPARATIVO 0LB vs MLB */}
                <div className="pt-2.5 border-t border-line space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-2xs font-extrabold uppercase text-ink-muted">
                      Versão Analisada:
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {owned && (
                        <button
                          type="button"
                          aria-pressed={!hasOverride}
                          onClick={() => slot.setUncapOverride(null)}
                          className={`px-2 py-0.5 rounded-chip border text-2xs font-extrabold transition-colors ${
                            !hasOverride
                              ? slot.pillActiveClass
                              : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                          }`}
                        >
                          Meu ({formatUncapLabel(owned.uncapLevel)})
                        </button>
                      )}
                      {[0, 1, 2, 3, 4].map((lb) => {
                        const isSelectedLb = hasOverride
                          ? slot.uncapOverride === lb
                          : !owned && lb === 4;
                        return (
                          <button
                            key={lb}
                            type="button"
                            aria-pressed={isSelectedLb}
                            onClick={() => slot.setUncapOverride(lb)}
                            className={`px-2 py-0.5 rounded-chip border text-2xs font-mono font-extrabold transition-colors ${
                              isSelectedLb
                                ? slot.pillActiveClass
                                : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                            }`}
                          >
                            {lb === 4 ? 'MLB' : `${lb}LB`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-2xs">
                    <button
                      type="button"
                      onClick={() => slot.setUncapOverride(0)}
                      className={`p-2 rounded-control border text-left transition-colors ${
                        effectiveUncap === 0
                          ? 'bg-surface border-turf shadow-paper'
                          : 'bg-surface/60 border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-ink">0LB (Sem MLB)</span>
                        <span className="font-mono font-black text-ink-secondary tabular-nums">
                          {score0LB} pts
                        </span>
                      </div>
                      <div className="text-ink-muted font-mono tabular-nums mt-0.5 truncate">
                        Fr {stats0LB.friendshipBonus || 0}% · SP {stats0LB.specialtyRate || 0} · TE{' '}
                        {stats0LB.trainingBonus || 0}% · RB {stats0LB.raceBonus || 0}%
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => slot.setUncapOverride(4)}
                      className={`p-2 rounded-control border text-left transition-colors ${
                        effectiveUncap === 4
                          ? 'bg-surface border-gold-solid shadow-paper'
                          : 'bg-surface/60 border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-gold-text">MLB (4LB)</span>
                        <span className="font-mono font-black text-turf tabular-nums">
                          {scoreMLB} pts{' '}
                          {scoreMLB > score0LB ? `(+${scoreMLB - score0LB})` : ''}
                        </span>
                      </div>
                      <div className="text-ink-muted font-mono tabular-nums mt-0.5 truncate">
                        Fr {statsMLB.friendshipBonus || 0}% · SP {statsMLB.specialtyRate || 0} · TE{' '}
                        {statsMLB.trainingBonus || 0}% · RB {statsMLB.raceBonus || 0}%
                      </div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-2.5 border-t border-line">
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Friendship
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.friendshipBonus || 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Special Prio
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.specialtyRate || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Training Eff
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.trainingBonus || 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Mood Effect
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.moodEffect || 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Gauge Inicial
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.initialStatGauge || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Hint Lv
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      +{lbStats.hintLevelBonus || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Race Bonus
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.raceBonus || 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Fan Bonus
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {lbStats.fanBonus || 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Stat / SP Bonus
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">
                      {(() => {
                        const entries = Object.entries(lbStats.statBonus || {}).filter(
                          ([, val]) => (Number(val) || 0) > 0
                        );
                        const sp = Number(lbStats.skillPointBonus) || 0;
                        const parts = entries.map(
                          ([st, val]) => `+${val} ${st === 'Wisdom' ? 'Wit' : st}`
                        );
                        if (sp > 0) parts.push(`+${sp} SP`);
                        return parts.length > 0 ? parts.join(' · ') : '—';
                      })()}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Power ({distanceLabel})
                    </span>
                    <span className="font-black text-gold-text tabular-nums">
                      {score} pts
                    </span>
                  </div>
                </div>
              </Panel>

              {slot.cardEval?.eventEval && (
                <Panel variant="subpanel" className="p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                      <BatteryCharging className="w-4 h-4 text-turf shrink-0" />
                      <span>Eventos, Energia &amp; RNG da Gold</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-2xs font-black px-2 py-0.5 rounded-chip border ${eventToneClass(
                          slot.cardEval.eventEval.tone
                        )}`}
                      >
                        {slot.cardEval.eventEval.statusLabel}
                      </span>
                      {goldBadgeFor(slot.cardEval.eventEval) && (
                        <span
                          className={`text-2xs font-black px-2 py-0.5 rounded-chip border ${
                            goldBadgeFor(slot.cardEval.eventEval).cls
                          }`}
                        >
                          {goldBadgeFor(slot.cardEval.eventEval).label} (
                          {slot.cardEval.eventEval.goldSkillScoreDelta > 0
                            ? `+${slot.cardEval.eventEval.goldSkillScoreDelta}`
                            : slot.cardEval.eventEval.goldSkillScoreDelta}{' '}
                          pts)
                        </span>
                      )}
                      <span className="text-2xs font-black text-turf tabular-nums">
                        {slot.cardEval.eventEval.eventEnergyScore} pts
                      </span>
                    </div>
                  </div>

                  {slot.cardEval.goldTradeoff?.worthDespiteRng && (
                    <div className="px-2.5 py-2 rounded-control bg-gold-bg border border-gold-solid text-2xs font-bold text-gold-text flex items-start gap-2">
                      <Scale className="w-3.5 h-3.5 text-gold-text shrink-0 mt-0.5" />
                      <span>
                        Vale colocar na balança: {slot.cardEval.goldTradeoff.verdictNote}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs pt-2 border-t border-line">
                    <div>
                      <span className="text-ink-muted font-bold block">
                        Pior Perda
                      </span>
                      <span
                        className={`font-extrabold tabular-nums ${
                          slot.cardEval.eventEval.summary.worstEnergyLoss < 0
                            ? slot.cardEval.eventEval.hasGuaranteedLoss
                              ? 'text-sakura'
                              : 'text-gold-text'
                            : 'text-turf'
                        }`}
                      >
                        {slot.cardEval.eventEval.summary.worstEnergyLoss < 0
                          ? `${slot.cardEval.eventEval.summary.worstEnergyLoss} Energia`
                          : '0 (Sem perda)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted font-bold block">
                        Ganho em Eventos
                      </span>
                      <span className="font-extrabold text-turf tabular-nums">
                        +{slot.cardEval.eventEval.summary.totalBestEnergy} Energia
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted font-bold block">
                        Humor / Max
                      </span>
                      <span className="font-extrabold text-ink tabular-nums">
                        {slot.cardEval.eventEval.summary.moodBoostEvents} Humor ·{' '}
                        {slot.cardEval.eventEval.summary.maxEnergyEvents} Max
                      </span>
                    </div>
                  </div>

                  {(slot.cardEval.eventEval.passives.energyCostReduction > 0 ||
                    slot.cardEval.eventEval.passives.eventRecovery > 0 ||
                    slot.cardEval.eventEval.passives.failureProtection > 0 ||
                    slot.cardEval.eventEval.passives.witFriendshipRecovery > 0 ||
                    slot.cardEval.eventEval.passives.eventEffectiveness > 0) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {slot.cardEval.eventEval.passives.energyCostReduction > 0 && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/30">
                          Custo Energia -{slot.cardEval.eventEval.passives.energyCostReduction}%
                        </span>
                      )}
                      {slot.cardEval.eventEval.passives.eventRecovery > 0 && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-sky-bg text-sky border border-sky/30">
                          Recup. Evento +{slot.cardEval.eventEval.passives.eventRecovery}%
                        </span>
                      )}
                      {slot.cardEval.eventEval.passives.failureProtection > 0 && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid/40">
                          Prot. Falha {slot.cardEval.eventEval.passives.failureProtection}%
                        </span>
                      )}
                      {slot.cardEval.eventEval.passives.witFriendshipRecovery > 0 && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-stat-wit-bg text-stat-wit-text border border-stat-wit-text/30">
                          Wit Recup. +{slot.cardEval.eventEval.passives.witFriendshipRecovery}
                        </span>
                      )}
                      {slot.cardEval.eventEval.passives.eventEffectiveness > 0 && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura/30">
                          Eficácia Evento +{slot.cardEval.eventEval.passives.eventEffectiveness}%
                        </span>
                      )}
                    </div>
                  )}

                  {slot.cardEval.eventEval.highlights.length > 0 && (
                    <ul className="space-y-0.5 text-2xs text-ink-secondary">
                      {slot.cardEval.eventEval.highlights.slice(0, 3).map((hl) => (
                        <li key={hl} className="flex items-start gap-1.5">
                          <span className="text-turf font-bold">
                            •
                          </span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {sa && (
                <div className="space-y-3">
                  {sa.bestSkill ? (
                    <div className="uma-skill-gold rounded-card p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-2xs font-black uppercase tracking-wider px-2 py-0.5 rounded-chip bg-surface text-turf border border-turf">
                          Melhor Skill desta Carta ({master?.rarity})
                        </span>
                        <span
                          className={`text-2xs font-black px-2 py-0.5 rounded-chip border ${tierStyle(
                            sa.bestSkill.tier
                          )}`}
                        >
                          Tier {sa.bestSkill.tier} · {sa.bestSkill.metaScore} pts
                        </span>
                      </div>
                      <div className="text-base font-black flex items-center gap-2">
                        <Star className="w-4 h-4 text-gold-text fill-gold-solid shrink-0" />
                        <span className="truncate">{sa.bestSkill.skillName}</span>
                      </div>
                      <div className="text-2xs opacity-90 leading-snug">
                        {sa.bestSkill.reason}
                      </div>
                      <GametoraSkillDetails
                        skillName={sa.bestSkill.skillName}
                        fallback={sa.bestSkill}
                        compact
                      />
                      <div className="flex items-center gap-2 text-2xs opacity-85 pt-0.5">
                        <span className="text-sky font-bold">
                          {formatSkillRoleLabel(sa.bestSkill.role)}
                        </span>
                        <span>·</span>
                        <span>Distâncias: {sa.bestSkill.distancesLabel}</span>
                        <span>·</span>
                        <span>Estilos: {sa.bestSkill.stylesLabel}</span>
                      </div>
                    </div>
                  ) : (
                    <Panel variant="subpanel" className="p-3 text-xs text-ink-secondary">
                      Esta carta (Friend/Group) não possui hints de skills de corrida — seu valor
                      vem dos eventos de cenário, energia e bônus de treino.
                    </Panel>
                  )}

                  {sa.rankedSkills.length > 0 && (
                    <SectionDrawer
                      variant="subpanel"
                      defaultOpen={false}
                      title="Todas as skills da carta"
                      summary={`${sa.compatibleCount}/${sa.totalSkills} compatíveis`}
                      accentClass="text-sky"
                    >
                      <div className="space-y-1.5">
                        {sa.rankedSkills.map((sk) => (
                          <div
                            key={sk.skillName}
                            className={`p-2.5 rounded-control border text-xs space-y-1 ${
                              sk.rank === 1
                                ? 'bg-turf-bg border-turf'
                                : sk.compatible
                                  ? 'bg-subsurface border-line'
                                  : 'bg-subsurface border-line opacity-65'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-2xs font-black text-ink-muted w-5 shrink-0">
                                  #{sk.rank}
                                </span>
                                <span
                                  className={`font-bold truncate ${
                                    sk.isGold
                                      ? 'text-gold-text'
                                      : 'text-ink'
                                  }`}
                                >
                                  {sk.skillName}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border ${tierStyle(
                                    sk.tier
                                  )}`}
                                >
                                  {sk.tier}
                                </span>
                                <span className="text-2xs font-black text-ink w-12 text-right tabular-nums">
                                  {sk.metaScore} pts
                                </span>
                              </div>
                            </div>
                            <GametoraSkillDetails
                              skillName={sk.skillName}
                              fallback={sk}
                              compact
                            />

                            <div className="w-full h-1.5 bg-line rounded-pill overflow-hidden">
                              <div
                                className={`h-full rounded-pill ${
                                  sk.rank === 1
                                    ? 'bg-turf-solid'
                                    : sk.compatible
                                      ? 'bg-sakura-solid'
                                      : 'bg-line-strong'
                                }`}
                                style={{ width: `${Math.min(100, sk.metaScore)}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2 text-2xs text-ink-secondary">
                              <span>
                                {formatSkillRoleLabel(sk.role)} ·{' '}
                                {sk.compatible
                                  ? sk.deltaFromBest === 0
                                    ? 'Melhor escolha da carta'
                                    : `${sk.deltaFromBest} pts vs #1`
                                  : `Fora do filtro (${sk.distancesLabel} / ${sk.stylesLabel})`}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompareSkillA(sk.skillName);
                                  setCompareMode('meta');
                                }}
                                className="text-sky hover:underline font-bold shrink-0"
                              >
                                Comparar no Meta →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </SectionDrawer>
                  )}
                </div>
              )}

              {slot.cardEval?.eventEval?.events?.length > 0 && (
                <SectionDrawer
                  variant="subpanel"
                  defaultOpen={false}
                  title="Eventos e escolhas da carta"
                  summary={`${slot.cardEval.eventEval.events.length} evento(s)`}
                  accentClass="text-turf"
                >
                  <div className="space-y-2">
                    {slot.cardEval.eventEval.events.map((ev, evIdx) => (
                      <div
                        key={`${ev.title}_${evIdx}`}
                        className="p-2.5 rounded-control bg-subsurface border border-line space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-ink truncate">
                            {ev.title.replace(/\\n/g, ' ')}
                          </span>
                          <span
                            className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border shrink-0 ${
                              ev.kind === 'chain'
                                ? 'bg-gold-bg text-gold-text border-gold-solid/40'
                                : 'bg-surface text-ink-secondary border-line'
                            }`}
                          >
                            {ev.kind === 'chain' ? 'Chain' : 'Comum'}
                          </span>
                        </div>

                        <div className="space-y-1">
                          {(ev.choices || []).map((ch, chIdx) => (
                            <div
                              key={`${ev.title}_${chIdx}`}
                              className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded-control bg-surface border border-line text-2xs"
                            >
                              <span className="font-semibold text-ink-secondary">
                                <span className="font-bold text-ink">
                                  {ch.option}
                                </span>
                                {ch.endsChain && (
                                  <span className="ml-1.5 text-2xs font-black text-sakura">
                                    [Encerra Chain]
                                  </span>
                                )}
                                {ch.goldSkills?.length > 0 && (
                                  <span className="ml-1.5 text-2xs font-black text-gold-text">
                                    ★ {ch.goldSkills.join(', ')}
                                  </span>
                                )}
                                {ch.statsSummary ? ` · ${ch.statsSummary}` : ''}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0 font-black tabular-nums">
                                {ch.energy !== 0 && (
                                  <span
                                    className={
                                      ch.energy > 0
                                        ? 'text-turf'
                                        : 'text-sakura'
                                    }
                                  >
                                    {ch.energy > 0 ? `+${ch.energy}` : ch.energy} Energia
                                  </span>
                                )}
                                {ch.maxEnergy > 0 && (
                                  <span className="text-sky">
                                    +{ch.maxEnergy} Max
                                  </span>
                                )}
                                {ch.mood !== 0 && (
                                  <span
                                    className={
                                      ch.mood > 0
                                        ? 'text-gold-text'
                                        : 'text-sakura'
                                    }
                                  >
                                    {ch.mood > 0 ? `+${ch.mood}` : ch.mood} Humor
                                  </span>
                                )}
                                {ch.energy === 0 && ch.maxEnergy === 0 && ch.mood === 0 && (
                                  <span className="text-ink-muted">
                                    Energia neutra
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionDrawer>
              )}
            </Panel>
          );
        })}
      </div>

      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<ShieldCheck className="w-4 h-4 text-turf" />}
        title="Melhores Cartas por Eventos, Energia & Custo-Benefício"
        summary={`${conditionRankedCards.length} ${conditionRankedCards.length === 1 ? 'carta' : 'cartas'} na condição`}
        accentClass="text-turf"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'no_loss', label: 'Sem Perder Energia' },
                { id: 'guaranteed_gold', label: 'Gold Garantida (Sem RNG)' },
                { id: 'no_guaranteed_loss', label: 'Sem Perda Obrigatória' },
                { id: 'recovery', label: 'Recuperam Energia' },
                { id: 'safe_cost', label: 'Menor Custo & Proteção' },
                { id: 'overall', label: 'Melhor Conjunto Geral' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={eventConditionFilter === tab.id}
                  onClick={() => setEventConditionFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-all ${
                    eventConditionFilter === tab.id
                      ? 'bg-turf-solid text-turf-on border-turf-solid shadow-paper'
                      : 'bg-subsurface text-ink-secondary border-line hover:border-turf-solid'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filtrar eventos por raridade"
                value={eventRarityFilter}
                onChange={(e) => setEventRarityFilter(e.target.value)}
                className="w-auto px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="ALL">Todas Raridades</option>
                <option value="SSR">Apenas SSR</option>
                <option value="SR">Apenas SR</option>
                <option value="R">Apenas R</option>
              </Select>
              <Select
                aria-label="Filtrar eventos por tipo"
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="w-auto px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="ALL">Todos Tipos</option>
                <option value="Speed">Speed</option>
                <option value="Stamina">Stamina</option>
                <option value="Power">Power</option>
                <option value="Guts">Guts</option>
                <option value="Wisdom">Wit</option>
                <option value="Friend">Pal</option>
                <option value="Group">Group</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            {conditionRankedCards.slice(0, 30).map((item, idx) => {
              const ev = item.eventEval;
              return (
                <Panel
                  key={item.cardId}
                  variant="subpanel"
                  className="p-2.5 sm:p-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0"
                >
                  <div className="flex items-start gap-3 min-w-0 w-full sm:flex-1">
                    <span className="text-xs font-black font-mono text-ink-muted w-7 shrink-0 tabular-nums pt-0.5">
                      #{idx + 1}
                    </span>
                    <SupportCardThumb
                      master={item.master}
                      size="sm"
                      uncapLevel={item.effectiveUncap}
                      cardLevel={item.effectiveLevel}
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span
                          title={item.master.name}
                          className="font-extrabold text-sm text-ink line-clamp-2 break-words"
                        >
                          {item.master.name}
                        </span>
                        <Pennant rarity={item.master.rarity} size="xs" />
                        <span className="text-2xs font-bold text-ink-secondary flex items-center gap-1 shrink-0">
                          <SupportTypeIcon type={item.master.cardType} size="xs" />
                          {item.master.cardType}
                        </span>
                        <span
                          className={`text-2xs font-bold px-1.5 py-0.5 rounded-chip border ${
                            item.owned
                              ? 'bg-turf-bg text-turf border-turf/30'
                              : 'bg-surface text-ink-secondary border-line'
                          }`}
                        >
                          {item.owned ? `No Inventário (${item.effectiveUncap}LB)` : 'Simulação MLB'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-2xs min-w-0">
                        <span
                          className={`text-2xs font-black px-2 py-0.5 rounded-chip border ${eventToneClass(
                            ev.tone
                          )}`}
                        >
                          {ev.statusLabel}
                        </span>
                        {goldBadgeFor(ev) && (
                          <span
                            className={`text-2xs font-black px-2 py-0.5 rounded-chip border ${
                              goldBadgeFor(ev).cls
                            }`}
                          >
                            {goldBadgeFor(ev).label}
                          </span>
                        )}
                        {ev.summary.totalBestEnergy > 0 && (
                          <span className="text-2xs font-bold text-turf flex items-center gap-0.5">
                            <BatteryCharging className="w-3 h-3" />+{ev.summary.totalBestEnergy}{' '}
                            Energia
                          </span>
                        )}
                        {ev.summary.moodBoostEvents > 0 && (
                          <span className="text-2xs font-bold text-gold-text flex items-center gap-0.5">
                            <Heart className="w-3 h-3" />
                            {ev.summary.moodBoostEvents} Humor
                          </span>
                        )}
                        {ev.summary.worstEnergyLoss < 0 && (
                          <span className="text-2xs font-bold text-sakura flex items-center gap-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            Pior: {ev.summary.worstEnergyLoss}
                          </span>
                        )}
                        {ev.passives.energyCostReduction > 0 && (
                          <span className="text-2xs font-bold text-turf">
                            · Custo -{ev.passives.energyCostReduction}%
                          </span>
                        )}
                        {ev.passives.witFriendshipRecovery > 0 && (
                          <span className="text-2xs font-bold text-stat-friend-text">
                            · Wit +{ev.passives.witFriendshipRecovery}
                          </span>
                        )}
                        {item.skillAnalysis?.bestSkill && (
                          <span className="text-2xs text-ink-secondary break-words">
                            · Skill: {item.skillAnalysis.bestSkill.skillName} (
                            {item.skillAnalysis.bestSkill.tier})
                          </span>
                        )}
                      </div>

                      {ev.goldTradeoff?.worthDespiteRng && (
                        <div className="w-full text-2xs font-bold text-gold-text bg-gold-bg border border-gold-solid rounded-control px-2.5 py-1.5 break-words">
                          Balança: {ev.goldTradeoff.verdictNote}
                        </div>
                      )}

                      {item.powerBreakdown?.stats && (
                        <SupportCardStatsStrip
                          master={item.master}
                          stats={item.powerBreakdown.stats}
                          uncapLevel={item.effectiveUncap}
                          variant="chips"
                          className="w-full pt-0.5"
                        />
                      )}
                    </div>
                  </div>

                  <div className="w-full sm:w-auto sm:shrink-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-t border-line pt-2 sm:border-t-0 sm:pt-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 text-center text-2xs tabular-nums">
                      <div>
                        <div className="text-ink-muted font-bold">Treino</div>
                        <div className="font-black text-gold-text">
                          {item.powerScore}
                        </div>
                      </div>
                      <div>
                        <div className="text-ink-muted font-bold">Eventos</div>
                        <div className="font-black text-turf">
                          {ev.eventEnergyScore}
                        </div>
                      </div>
                      <div>
                        <div className="text-ink-muted font-bold">Geral</div>
                        <div className="font-black text-ink">
                          {item.overallScore}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-row sm:flex-col gap-1.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCompareCard1(item.cardId)}
                        className="min-h-[40px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-control text-2xs font-extrabold bg-sakura-bg text-sakura border border-sakura/30 hover:border-sakura whitespace-nowrap"
                      >
                        Pôr em A
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareCard2(item.cardId)}
                        className="min-h-[40px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-control text-2xs font-extrabold bg-sky-bg text-sky border border-sky/30 hover:border-sky whitespace-nowrap"
                      >
                        Pôr em B
                      </button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        </div>
      </SectionDrawer>
    </div>
  );
}
