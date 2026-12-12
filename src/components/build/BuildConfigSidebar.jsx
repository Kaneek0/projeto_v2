import React from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { UmaDropdown, UmaStarStatsBar, UmaAptitudesPanel } from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { Panel, Button, ChoiceGroup, Select } from '../ui';

export default function BuildConfigSidebar({
  repo,
  ownedUmas,
  allMasterUmas,
  allScenarios,
  buildParams,
  setBuildParams,
  dropdownPool,
  activeUmaId,
  targetMaster,
  targetOwned,
  effectiveInstance,
  scenarioLinkMaster,
  strategyDefs,
  activeAnalysis,
  isAlreadyBestFit,
  handleSelectBuildUma,
  setSelectedDeckIndex,
  setExpandedSwapSlot,
}) {
  return (
    <Panel accent="scenario" className="p-3 sm:p-5 space-y-4 h-fit min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 tracen-scenario-underline pb-3">
        <div>
          <h3 className="font-display font-extrabold text-lg text-ink">
            Configuração da Build
          </h3>
        </div>
        <div className="flex gap-1 bg-subsurface p-1 rounded-control border border-line text-2xs font-bold shrink-0">
          <button
            type="button"
            aria-pressed={buildParams.sourceMode === 'owned'}
            onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'owned' }))}
            className={`px-2.5 py-1 rounded-control transition-colors ${
              buildParams.sourceMode === 'owned'
                ? 'bg-sakura-solid text-sakura-on shadow-paper'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Minhas ({ownedUmas.length})
          </button>
          <button
            type="button"
            aria-pressed={buildParams.sourceMode === 'all'}
            onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'all' }))}
            className={`px-2.5 py-1 rounded-control transition-colors ${
              buildParams.sourceMode === 'all'
                ? 'bg-sakura-solid text-sakura-on shadow-paper'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Catálogo ({allMasterUmas.length})
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <label className="text-2xs font-bold text-ink-secondary uppercase block">
          Uma em Treino
        </label>
        <UmaDropdown
          value={activeUmaId}
          onChange={(umaId) => {
            setExpandedSwapSlot(null);
            handleSelectBuildUma(umaId);
          }}
          ownedUmas={dropdownPool}
          repoInstance={repo}
        />
        {!targetOwned && targetMaster && (
          <div className="text-xs text-gold-text bg-gold-bg border border-gold-solid rounded-control px-3 py-2 font-medium">
            Simulação de catálogo ({effectiveInstance.starUnlock}★ · Awakening Lv{' '}
            {effectiveInstance.potentialLevel}).
          </div>
        )}
        {targetMaster && (
          <SectionDrawer
            variant="subpanel"
            defaultOpen={false}
            title="Status Base & Aptidões"
            summary={`${buildParams.surface} ${targetMaster.surfaceAptitude?.[buildParams.surface] || 'G'} · ${buildParams.distance} ${targetMaster.distanceAptitude?.[buildParams.distance] || 'G'}`}
            accentClass="text-sakura"
          >
            <div className="space-y-3">
              <UmaStarStatsBar
                master={targetMaster}
                starLevel={effectiveInstance.starUnlock}
                layout="rows"
              />
              <UmaAptitudesPanel
                master={targetMaster}
                highlightDistance={buildParams.distance}
                highlightStyle={buildParams.style}
              />
            </div>
          </SectionDrawer>
        )}
      </div>

      <div className="space-y-3 pt-3 border-t border-line">
        <div className="space-y-1.5">
          <label className="text-2xs font-bold text-ink-secondary uppercase block">
            Objetivo
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={buildParams.goalMode !== 'team_trials'}
              onClick={() => {
                setBuildParams((prev) => ({ ...prev, goalMode: 'career' }));
                setSelectedDeckIndex(0);
                setExpandedSwapSlot(null);
              }}
              className={`p-2.5 rounded-control border text-left transition-all space-y-0.5 ${
                buildParams.goalMode !== 'team_trials'
                  ? 'bg-sakura-bg border-sakura text-ink shadow-paper'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Sparkles className="w-3.5 h-3.5 text-sakura shrink-0" />
                <span>Modo Carreira</span>
              </div>
              <div className="text-2xs text-ink-secondary leading-tight">
                Consistência e finais
              </div>
            </button>

            <button
              type="button"
              aria-pressed={buildParams.goalMode === 'team_trials'}
              onClick={() => {
                setBuildParams((prev) => ({ ...prev, goalMode: 'team_trials' }));
                setSelectedDeckIndex(0);
                setExpandedSwapSlot(null);
              }}
              className={`p-2.5 rounded-control border text-left transition-all space-y-0.5 ${
                buildParams.goalMode === 'team_trials'
                  ? 'bg-gold-bg border-gold-solid text-ink shadow-paper'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Trophy className="w-3.5 h-3.5 text-gold-text shrink-0" />
                <span>Team Trials</span>
              </div>
              <div className="text-2xs text-ink-secondary leading-tight">
                Wit alto &amp; Gold Skills
              </div>
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="build-scenario-select"
            className="text-2xs font-bold text-ink-secondary uppercase"
          >
            Cenário de Treino
          </label>
          <Select
            id="build-scenario-select"
            aria-label="Cenário de Treino"
            value={buildParams.scenarioId}
            onChange={(e) => {
              setBuildParams({ ...buildParams, scenarioId: e.target.value });
              setSelectedDeckIndex(0);
              setExpandedSwapSlot(null);
            }}
            className="p-2.5 text-sm font-bold"
          >
            {allScenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          {scenarioLinkMaster && (
            <div className="text-2xs text-ink-secondary px-0.5">
              Carta Link do cenário:{' '}
              <span className="font-bold text-gold-text">
                {scenarioLinkMaster.name}
              </span>
            </div>
          )}
        </div>

        <ChoiceGroup
          label="Pista"
          columns={2}
          value={buildParams.surface}
          onChange={(surf) => {
            setBuildParams((prev) => ({ ...prev, surface: surf }));
            setSelectedDeckIndex(0);
            setExpandedSwapSlot(null);
          }}
          options={['Turf', 'Dirt'].map((surf) => ({
            value: surf,
            label: surf,
            grade: targetMaster?.surfaceAptitude?.[surf] || 'G',
            recommended: activeAnalysis?.verdict?.bestFit?.surface === surf,
          }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <ChoiceGroup
            label="Distância Alvo"
            columns={2}
            value={buildParams.distance}
            onChange={(d) => {
              setBuildParams({ ...buildParams, distance: d });
              setSelectedDeckIndex(0);
              setExpandedSwapSlot(null);
            }}
            options={['Sprint', 'Mile', 'Medium', 'Long'].map((d) => ({
              value: d,
              label: d,
              grade: targetMaster?.distanceAptitude?.[d] || 'G',
              recommended: activeAnalysis?.verdict?.bestFit?.distance === d,
            }))}
          />

          <ChoiceGroup
            label="Estratégia / Posição"
            columns={2}
            value={buildParams.style}
            onChange={(styleId) => {
              setBuildParams({ ...buildParams, style: styleId });
              setSelectedDeckIndex(0);
              setExpandedSwapSlot(null);
            }}
            options={strategyDefs.map((st) => ({
              value: st.id,
              label: st.label,
              grade: targetMaster?.styleAptitude?.[st.id] || 'G',
              recommended: activeAnalysis?.verdict?.bestFit?.style === st.id,
            }))}
          />
        </div>
      </div>

      {activeAnalysis && !isAlreadyBestFit && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setBuildParams((prev) => ({
              ...prev,
              surface: activeAnalysis.verdict.bestFit.surface,
              distance: activeAnalysis.verdict.bestFit.distance,
              style: activeAnalysis.verdict.bestFit.style,
            }));
            setSelectedDeckIndex(0);
            setExpandedSwapSlot(null);
          }}
          className="w-full"
        >
          Aplicar Melhor Afinidade ({activeAnalysis.verdict.bestFit.surface} ·{' '}
          {activeAnalysis.verdict.bestFit.distance} ·{' '}
          {activeAnalysis.verdict.bestFit.styleLabel})
        </Button>
      )}
    </Panel>
  );
}
