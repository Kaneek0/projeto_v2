import React from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { Panel, Button, ProgressTrack, Select, Tabs } from './ui';
import ArenaLineupSection from './arena/ArenaLineupSection';
import ArenaSelectedGuide from './arena/ArenaSelectedGuide';
import ArenaMetaCompareTab from './arena/ArenaMetaCompareTab';
import { ArenaBestCardsTab, ArenaBestSkillsTab } from './arena/ArenaCardsAndSkillsTabs';

const DIVISION_SECTIONS = [
  { key: 'turfShort', title: 'Turf · Sprint', surfaceType: 'turf', accent: 'turf' },
  { key: 'turfMile', title: 'Turf · Mile', surfaceType: 'turf', accent: 'sky' },
  { key: 'turfMedium', title: 'Turf · Medium', surfaceType: 'turf', accent: 'gold' },
  { key: 'turfLong', title: 'Turf · Long', surfaceType: 'turf', accent: 'sakura' },
  { key: 'dirt', title: 'Dirt · Mile', surfaceType: 'dirt', accent: 'gold' },
];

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
  const allAssignedSlots = DIVISION_SECTIONS.flatMap(
    (sec) => arenaTeam?.divisions?.[sec.key] || []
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
    <div data-scenario={arenaScenarioId} className="space-y-6">
      {/* HEADER TEAM TRIALS */}
      <div className="flex flex-wrap justify-between items-start gap-4 pb-3 tracen-scenario-underline">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-ink">
            Otimizador de Team Trials (Class 5 / Class 6)
          </h2>
          <p className="text-ink-secondary text-sm">
            Recomenda suas melhores cavalinhas, cartas e habilidades e compara diretamente com os
            decks e builds do Meta atual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Cenário do Team Trials"
            value={arenaScenarioId}
            onChange={(e) => setArenaScenarioId(e.target.value)}
            className="w-auto max-w-[290px] px-3 py-2 text-xs font-bold"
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
            className="flex items-center gap-2"
          >
            <Zap className="w-4 h-4 fill-current" />{' '}
            {isArenaOptimizing ? 'Otimizando...' : 'Otimizar Time'}
          </Button>

          <Panel accent="gold" className="px-4 py-1.5 text-right">
            <span className="text-2xs text-ink-muted uppercase font-bold block">
              Seu Score ({allAssignedSlots.length}/15)
            </span>
            <span className="text-lg font-black font-mono text-gold-text tabular-nums">
              {arenaTeam?.totalTeamScore?.toLocaleString() || 0} pts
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
      {metaBenchmark && (
        <Panel scenarioId={arenaScenarioId} accent="scenario" className="p-3 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold tracen-scenario-link uppercase tracking-wide">
                Comparativo com {metaBenchmark.sourceLabel || 'Referência ideal do app'} do Team Trials (
                {repo.getScenario(arenaScenarioId)?.name})
              </div>
              <div className="text-base font-extrabold text-ink">
                {metaBenchmark.tierProjection}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-left sm:text-right">
              <div>
                <span className="text-2xs text-ink-muted font-bold uppercase block">Seu Time</span>
                <span className="text-base font-black font-mono text-ink tabular-nums">
                  {metaBenchmark.totalUserScore.toLocaleString()} pts
                </span>
              </div>
              <div className="text-ink-muted font-bold">vs</div>
              <div>
                <span className="text-2xs text-ink-muted font-bold uppercase block">
                  {metaBenchmark.sourceMode === 'explicit_meta'
                    ? 'Meta Class 6 (MLB)'
                    : 'Referência ideal do app (MLB)'}
                </span>
                <span className="text-base font-black font-mono text-gold-text tabular-nums">
                  {metaBenchmark.metaTotalScore.toLocaleString()} pts
                </span>
              </div>
              <div className="px-3.5 py-1.5 rounded-control bg-subsurface border border-sakura/40">
                <span className="text-2xs text-ink-secondary font-bold block">Força vs Ref.</span>
                <span className="text-lg font-black font-mono text-sakura tabular-nums">
                  {metaBenchmark.overallMetaPercent}%
                </span>
              </div>
            </div>
          </div>

          <ProgressTrack
            value={metaBenchmark.overallMetaPercent}
            max={100}
            label={`Força do time vs ${metaBenchmark.sourceLabel || 'Referência ideal do app'}`}
            valueText={`${metaBenchmark.overallMetaPercent}%`}
          />
        </Panel>
      )}

      {arenaTeam?.recommendations && arenaTeam.recommendations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {arenaTeam.recommendations.map((rec) => (
            <Panel
              key={rec}
              accent="sakura"
              className="px-4 py-3 flex items-start gap-2.5 text-xs text-ink-secondary font-medium"
            >
              <Sparkles className="w-4 h-4 text-sakura shrink-0 mt-0.5" />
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
          ownedUmas={ownedUmas}
          divisionSections={DIVISION_SECTIONS}
          arenaTeam={arenaTeam}
          selectedArenaSlot={selectedArenaSlot}
          setArenaSelectedUmaId={setArenaSelectedUmaId}
          arenaStyleOverrides={arenaStyleOverrides}
          styleOptions={STYLE_OPTIONS}
          styleLabelMap={STYLE_LABEL_MAP}
          customStyleCount={customStyleCount}
          handleSetArenaUmaStyle={handleSetArenaUmaStyle}
          handleApplyAllArenaStyles={handleApplyAllArenaStyles}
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
