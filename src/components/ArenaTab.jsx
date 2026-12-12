import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles, Zap } from 'lucide-react';
import { Panel, Button, ProgressTrack, Select, Tabs } from './ui';
import ArenaLineupSection from './arena/ArenaLineupSection';
import ArenaSelectedGuide from './arena/ArenaSelectedGuide';
import ArenaMetaCompareTab from './arena/ArenaMetaCompareTab';
import { ArenaBestCardsTab, ArenaBestSkillsTab } from './arena/ArenaCardsAndSkillsTabs';

const DIVISION_SECTIONS = [
  { key: 'turfShort', title: 'Turf · Sprint', surface: 'Turf', distance: 'Sprint', surfaceType: 'turf', accent: 'turf' },
  { key: 'turfMile', title: 'Turf · Mile', surface: 'Turf', distance: 'Mile', surfaceType: 'turf', accent: 'sky' },
  { key: 'turfMedium', title: 'Turf · Medium', surface: 'Turf', distance: 'Medium', surfaceType: 'turf', accent: 'gold' },
  { key: 'turfLong', title: 'Turf · Long', surface: 'Turf', distance: 'Long', surfaceType: 'turf', accent: 'sakura' },
  { key: 'dirt', title: 'Dirt · Mile', surface: 'Dirt', distance: 'Mile', surfaceType: 'dirt', accent: 'gold' },
];

const ARENA_SLOT_OVERRIDES_KEY = 'umaoptima_arena_slot_overrides';

function loadArenaSlotOverrides() {
  try {
    const raw = localStorage.getItem(ARENA_SLOT_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

const STYLE_LABEL_MAP = {
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

const STYLE_OPTIONS = [
  { id: 'FrontRunner', label: 'Front Runner' },
  { id: 'PaceChaser', label: 'Pace Chaser' },
  { id: 'LateBloomer', label: 'Late Surger' },
  { id: 'EndRunner', label: 'End Closer' },
];

export default function ArenaTab({
  repo,
  engine,
  ownedUmas,
  ownedCards,
  allScenarios,
  arenaScenarioId,
  setArenaScenarioId,
  arenaSubTab,
  setArenaSubTab,
  arenaSelectedUmaId,
  setArenaSelectedUmaId,
  arenaSkillDivFilter,
  setArenaSkillDivFilter,
  arenaMetaDivKey,
  setArenaMetaDivKey,
  arenaStyleOverrides,
  arenaTeam,
  isArenaOptimizing = false,
  arenaDetailRef,
  handleSetArenaUmaStyle,
  handleApplyAllArenaStyles,
  runArenaOptimization,
  setBuildParams,
  setSelectedDeckIndex,
  setActiveTab,
}) {
  const [slotOverrides, setSlotOverrides] = useState(loadArenaSlotOverrides);

  useEffect(() => {
    try {
      localStorage.setItem(ARENA_SLOT_OVERRIDES_KEY, JSON.stringify(slotOverrides));
    } catch {
      // ignora erro de cota
    }
  }, [slotOverrides]);

  const ownedUmaIdSet = useMemo(() => new Set((ownedUmas || []).map((u) => u.umaId)), [ownedUmas]);

  // Aplica trocas manuais de Umas por categoria/vaga sobre a escalação otimizada (sem duplicatas)
  const effectiveArenaTeam = useMemo(() => {
    if (!arenaTeam?.divisions) return arenaTeam;
    const validOverrideEntries = Object.entries(slotOverrides).filter(([, umaId]) =>
      ownedUmaIdSet.has(umaId)
    );
    if (validOverrideEntries.length === 0) return arenaTeam;

    const divisionsCopy = {};
    DIVISION_SECTIONS.forEach((sec) => {
      divisionsCopy[sec.key] = (arenaTeam.divisions[sec.key] || []).map((s) => ({ ...s }));
    });

    const buildSlot = (umaId, divisionKey, slotIndex, isManualSwap = true) => {
      const built = engine.buildArenaGuideSlotForUma(
        { ownedUmas, ownedCards },
        umaId,
        {
          divisionKey,
          styleOverride: arenaStyleOverrides[umaId],
          scenarioId: arenaScenarioId,
        }
      );
      if (!built) return null;
      return {
        ...built,
        slotIndex,
        isReservePreview: false,
        isManualSwap,
      };
    };

    validOverrideEntries.forEach(([slotKey, targetUmaId]) => {
      const [divKey, idxStr] = slotKey.split(':');
      const slotIndex = Number(idxStr);
      if (!divisionsCopy[divKey] || !Number.isFinite(slotIndex) || slotIndex < 1 || slotIndex > 3) {
        return;
      }

      const targetList = divisionsCopy[divKey];
      const existingAtTargetIdx = targetList.findIndex((s) => s.slotIndex === slotIndex);
      const currentUmaAtTarget =
        existingAtTargetIdx >= 0 ? targetList[existingAtTargetIdx].umaInstance.umaId : null;

      if (currentUmaAtTarget === targetUmaId) return;

      // Verifica se targetUmaId já está em outra vaga para fazer permuta limpa (sem duplicar)
      let otherLocation = null;
      for (const sec of DIVISION_SECTIONS) {
        const list = divisionsCopy[sec.key];
        const foundIdx = list.findIndex((s) => s.umaInstance.umaId === targetUmaId);
        if (foundIdx >= 0) {
          otherLocation = { divKey: sec.key, arrIdx: foundIdx, slotIndex: list[foundIdx].slotIndex };
          break;
        }
      }

      const newTargetSlot = buildSlot(targetUmaId, divKey, slotIndex, true);
      if (!newTargetSlot) return;

      if (otherLocation) {
        if (currentUmaAtTarget) {
          const swappedBackSlot = buildSlot(
            currentUmaAtTarget,
            otherLocation.divKey,
            otherLocation.slotIndex,
            true
          );
          if (swappedBackSlot) {
            divisionsCopy[otherLocation.divKey][otherLocation.arrIdx] = swappedBackSlot;
          } else {
            divisionsCopy[otherLocation.divKey].splice(otherLocation.arrIdx, 1);
          }
        } else {
          divisionsCopy[otherLocation.divKey].splice(otherLocation.arrIdx, 1);
        }
      }

      if (existingAtTargetIdx >= 0) {
        targetList[existingAtTargetIdx] = newTargetSlot;
      } else {
        targetList.push(newTargetSlot);
        targetList.sort((a, b) => a.slotIndex - b.slotIndex);
      }
    });

    const totalTeamScore = DIVISION_SECTIONS.reduce(
      (sum, sec) =>
        sum + divisionsCopy[sec.key].reduce((s, slot) => s + (slot.estimatedScore || 0), 0),
      0
    );

    return {
      ...arenaTeam,
      divisions: divisionsCopy,
      totalTeamScore,
    };
  }, [
    arenaTeam,
    slotOverrides,
    ownedUmaIdSet,
    engine,
    ownedUmas,
    ownedCards,
    arenaStyleOverrides,
    arenaScenarioId,
  ]);

  const handleSwapArenaSlotUma = (divisionKey, slotIndex, newUmaId) => {
    const slotKey = `${divisionKey}:${slotIndex}`;
    setSlotOverrides((prev) => ({
      ...prev,
      [slotKey]: newUmaId,
    }));
    setArenaSelectedUmaId(newUmaId);
  };

  const handleResetArenaSlotOverride = (divisionKey, slotIndex) => {
    const slotKey = `${divisionKey}:${slotIndex}`;
    setSlotOverrides((prev) => {
      if (!(slotKey in prev)) return prev;
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const handleClearAllSlotOverrides = () => {
    setSlotOverrides({});
  };

  const manualSwapCount = Object.keys(slotOverrides).filter((k) =>
    ownedUmaIdSet.has(slotOverrides[k])
  ).length;

  const allAssignedSlots = DIVISION_SECTIONS.flatMap(
    (sec) => effectiveArenaTeam?.divisions?.[sec.key] || []
  );
  const matchedAssignedSlot = allAssignedSlots.find(
    (s) => s.umaInstance.umaId === arenaSelectedUmaId
  );
  const reservePreviewSlot =
    !matchedAssignedSlot && arenaSelectedUmaId
      ? engine.buildArenaGuideSlotForUma({ ownedUmas, ownedCards }, arenaSelectedUmaId, {
          styleOverride: arenaStyleOverrides[arenaSelectedUmaId],
          scenarioId: arenaScenarioId,
        })
      : null;
  const selectedArenaSlot =
    matchedAssignedSlot || reservePreviewSlot || allAssignedSlots[0] || null;
  const selectedArenaMaster = selectedArenaSlot
    ? repo.getUma(selectedArenaSlot.umaInstance.umaId)
    : null;
  const activeArenaScenario = repo.getScenario(arenaScenarioId);

  const bestCardsRanking = arenaTeam?.bestCardsRanking || [];
  const bestSkillsRanking = arenaTeam?.bestSkillsRanking || [];
  const bestUmasRanking = arenaTeam?.bestUmasRanking || [];
  const metaBenchmark = arenaTeam?.metaBenchmark || null;
  const divisionComparisons = metaBenchmark?.divisionComparisons || [];
  const metaCardsComparison = metaBenchmark?.metaCardsComparison || [];
  const activeMetaDiv =
    (arenaMetaDivKey ? divisionComparisons.find((d) => d.key === arenaMetaDivKey) : null) ||
    divisionComparisons.find((d) => d.slotsCount > 0) ||
    divisionComparisons[0] ||
    null;

  const filteredArenaSkills =
    arenaSkillDivFilter === 'ALL'
      ? bestSkillsRanking
      : bestSkillsRanking.filter((sk) => sk.divisions.includes(arenaSkillDivFilter));

  const customStyleCount = Object.keys(arenaStyleOverrides).length;

  return (
    <div data-scenario={arenaScenarioId} className="space-y-4">
      {/* HEADER TEAM TRIALS */}
      <div className="flex flex-wrap justify-between items-center gap-3 pb-2.5 tracen-scenario-underline">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-extrabold text-ink">
            Otimizador de Team Trials (Class 5 / Class 6)
          </h2>
          <p className="text-ink-secondary text-xs sm:text-sm">
            Recomenda suas melhores cavalinhas, cartas e habilidades e compara diretamente com os
            decks e builds do Meta atual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Cenário do Team Trials"
            value={arenaScenarioId}
            onChange={(e) => setArenaScenarioId(e.target.value)}
            className="w-auto max-w-[260px] px-2.5 py-1.5 text-xs font-bold"
          >
            {allScenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>

          <Button
            variant="primary"
            size="sm"
            onClick={runArenaOptimization}
            disabled={isArenaOptimizing}
            className="flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />{' '}
            {isArenaOptimizing ? 'Otimizando...' : 'Otimizar Time'}
          </Button>

          {manualSwapCount > 0 && (
            <Button
              variant="tertiary"
              size="sm"
              onClick={handleClearAllSlotOverrides}
              className="flex items-center gap-1.5"
              title="Desfazer todas as trocas manuais e voltar à escalação automática"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Auto ({manualSwapCount})</span>
            </Button>
          )}

          <Panel accent="gold" className="px-3 py-1 text-right">
            <span className="text-2xs text-ink-muted uppercase font-bold block leading-tight">
              Score ({allAssignedSlots.length}/15)
            </span>
            <span className="text-base font-black font-mono text-gold-text tabular-nums leading-tight">
              {effectiveArenaTeam?.totalTeamScore?.toLocaleString() || 0} pts
            </span>
          </Panel>
        </div>
      </div>

      {isArenaOptimizing && !arenaTeam && (
        <Panel
          role="status"
          aria-live="polite"
          accent="turf"
          className="p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-extrabold text-ink">
              Otimizando escalação do Team Trials...
            </span>
            <span className="text-xs font-mono font-semibold text-ink-muted">
              Calculando 15 vagas em segundo plano
            </span>
          </div>
          <div className="h-16 w-full rounded-control tracen-track-skeleton border border-line" />
        </Panel>
      )}

      {/* COMPARATIVO COM REFERÊNCIA / META */}
      {metaBenchmark &&
        (() => {
          const scoreDelta =
            (Number(metaBenchmark.totalUserScore) || 0) -
            (Number(metaBenchmark.metaTotalScore) || 0);
          const pct = Number(metaBenchmark.overallMetaPercent) || 0;
          const pctBadgeClass =
            pct >= 90
              ? 'bg-turf-bg border-turf/40 text-turf'
              : pct >= 75
                ? 'bg-gold-bg border-gold-solid/40 text-gold-text'
                : 'bg-sakura-bg border-sakura/40 text-sakura';
          const scenarioName = repo.getScenario(arenaScenarioId)?.name;
          const refLabel =
            metaBenchmark.sourceMode === 'explicit_meta' ? 'Meta MLB' : 'Ref. MLB';
          const deltaLabel =
            scoreDelta === 0
              ? 'No nível da referência'
              : scoreDelta > 0
                ? `+${scoreDelta.toLocaleString()} pts acima da ref.`
                : `${scoreDelta.toLocaleString()} pts da ref.`;

          return (
            <Panel scenarioId={arenaScenarioId} accent="scenario" className="p-3 sm:p-4 space-y-2.5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs font-extrabold uppercase tracking-wider">
                    <span className="tracen-scenario-link">
                      {metaBenchmark.sourceLabel || 'Referência ideal do app'}
                    </span>
                    {scenarioName && (
                      <>
                        <span aria-hidden="true" className="text-ink-muted">
                          ·
                        </span>
                        <span className="text-ink-muted">{scenarioName}</span>
                      </>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-display font-extrabold text-ink leading-snug">
                    {metaBenchmark.tierProjection}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 shrink-0">
                  <div className="px-2.5 py-1.5 rounded-control bg-subsurface border border-line text-left sm:text-right">
                    <span className="text-2xs text-ink-muted font-bold uppercase block whitespace-nowrap leading-tight">
                      Seu Time
                    </span>
                    <span className="text-sm font-black font-mono text-ink tabular-nums whitespace-nowrap">
                      {metaBenchmark.totalUserScore.toLocaleString()}
                      <span className="text-2xs font-bold text-ink-muted ml-1">pts</span>
                    </span>
                  </div>

                  <div className="px-2.5 py-1.5 rounded-control bg-subsurface border border-line text-left sm:text-right">
                    <span className="text-2xs text-ink-muted font-bold uppercase block truncate leading-tight">
                      {refLabel}
                    </span>
                    <span className="text-sm font-black font-mono text-gold-text tabular-nums whitespace-nowrap">
                      {metaBenchmark.metaTotalScore.toLocaleString()}
                      <span className="text-2xs font-bold text-ink-muted ml-1">pts</span>
                    </span>
                  </div>

                  <div
                    className={`px-2.5 py-1.5 rounded-control border text-left sm:text-right ${pctBadgeClass}`}
                  >
                    <span className="text-2xs font-bold uppercase block opacity-90 whitespace-nowrap leading-tight">
                      Força vs Ref.
                    </span>
                    <span className="text-sm font-black font-mono tabular-nums whitespace-nowrap">
                      {pct}%
                    </span>
                  </div>
                </div>
              </div>

              <ProgressTrack
                value={pct}
                max={100}
                label={`Progresso vs ${metaBenchmark.sourceLabel || 'Referência ideal do app'}`}
                valueText={deltaLabel}
              />
            </Panel>
          );
        })()}

      {arenaTeam?.recommendations && arenaTeam.recommendations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {arenaTeam.recommendations.map((rec) => (
            <Panel
              key={rec}
              accent="sakura"
              className="px-3 py-2 flex items-start gap-2 text-xs text-ink-secondary font-medium"
            >
              <Sparkles className="w-3.5 h-3.5 text-sakura shrink-0 mt-0.5" />
              <span>{rec}</span>
            </Panel>
          ))}
        </div>
      )}

      {/* SUB-TABS TEAM TRIALS */}
      <Tabs
        ariaLabel="Seções do Team Trials"
        value={arenaSubTab}
        onChange={setArenaSubTab}
        className="w-fit max-w-full"
        items={[
          { id: 'lineup', label: 'Escalação & Decks', badge: `${allAssignedSlots.length}/15` },
          { id: 'meta', label: 'Meu Time vs Meta' },
          { id: 'cards', label: 'Ranking de Cartas', badge: bestCardsRanking.length },
          { id: 'skills', label: 'Ranking de Skills', badge: bestSkillsRanking.length },
        ]}
      />

      {/* SUB-ABA 1: LINEUP */}
      {arenaSubTab === 'lineup' && (
        <ArenaLineupSection
          repo={repo}
          engine={engine}
          ownedUmas={ownedUmas}
          divisionSections={DIVISION_SECTIONS}
          arenaTeam={effectiveArenaTeam}
          selectedArenaSlot={selectedArenaSlot}
          setArenaSelectedUmaId={setArenaSelectedUmaId}
          arenaStyleOverrides={arenaStyleOverrides}
          styleOptions={STYLE_OPTIONS}
          styleLabelMap={STYLE_LABEL_MAP}
          customStyleCount={customStyleCount}
          handleSetArenaUmaStyle={handleSetArenaUmaStyle}
          handleApplyAllArenaStyles={handleApplyAllArenaStyles}
          slotOverrides={slotOverrides}
          handleSwapArenaSlotUma={handleSwapArenaSlotUma}
          handleResetArenaSlotOverride={handleResetArenaSlotOverride}
          bestUmasRanking={bestUmasRanking}
          arenaDetailRef={arenaDetailRef}
          selectedGuideNode={
            <ArenaSelectedGuide
              repo={repo}
              arenaDetailRef={arenaDetailRef}
              arenaScenarioId={arenaScenarioId}
              activeArenaScenario={activeArenaScenario}
              selectedArenaSlot={selectedArenaSlot}
              selectedArenaMaster={selectedArenaMaster}
              arenaStyleOverrides={arenaStyleOverrides}
              styleOptions={STYLE_OPTIONS}
              styleLabelMap={STYLE_LABEL_MAP}
              handleSetArenaUmaStyle={handleSetArenaUmaStyle}
              setArenaMetaDivKey={setArenaMetaDivKey}
              setArenaSubTab={setArenaSubTab}
              setBuildParams={setBuildParams}
              setSelectedDeckIndex={setSelectedDeckIndex}
              setActiveTab={setActiveTab}
            />
          }
        />
      )}

      {/* SUB-ABA 2: COMPARAR MEU DECK VS META ATUAL */}
      {arenaSubTab === 'meta' && metaBenchmark && (
        <ArenaMetaCompareTab
          repo={repo}
          arenaScenarioId={arenaScenarioId}
          divisionComparisons={divisionComparisons}
          activeMetaDiv={activeMetaDiv}
          setArenaMetaDivKey={setArenaMetaDivKey}
          metaCardsComparison={metaCardsComparison}
          styleLabelMap={STYLE_LABEL_MAP}
        />
      )}

      {/* SUB-ABA 3: MELHORES CARTAS */}
      {arenaSubTab === 'cards' && <ArenaBestCardsTab bestCardsRanking={bestCardsRanking} />}

      {/* SUB-ABA 4: MELHORES HABILIDADES */}
      {arenaSubTab === 'skills' && (
        <ArenaBestSkillsTab
          filteredArenaSkills={filteredArenaSkills}
          arenaSkillDivFilter={arenaSkillDivFilter}
          setArenaSkillDivFilter={setArenaSkillDivFilter}
        />
      )}
    </div>
  );
}
