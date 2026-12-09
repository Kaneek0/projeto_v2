import React, {
  Suspense,
  lazy,
  useState,
  useReducer,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import { X, Sun, Moon, Monitor, Info } from 'lucide-react';

import {
  analyzeUmaForRace,
  analyzeCardBestSkills,
  compareMetaSkills,
  compareTwoSkills,
} from '../engine/SkillRecommender';
import { useRepository } from '../hooks/useRepository';
import { useTheme } from '../hooks/useTheme';
import { useArenaOverrides } from '../hooks/useArenaOverrides';
import { useInventory } from '../hooks/useInventory';
import { useTeamTrialsOptimizer } from '../hooks/useTeamTrialsOptimizer';

import {
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
  CarotLabsLogo,
} from './GameVisuals';
import { SakuraPetals } from './ui';

const InventoryTab = lazy(() => import('./InventoryTab'));
const BuildTab = lazy(() => import('./BuildTab'));
const ArenaTab = lazy(() => import('./ArenaTab'));
const CompareTab = lazy(() =>
  import('./ComparePriorityTabs').then((m) => ({ default: m.CompareTab }))
);
const ScenarioGuideTab = lazy(() => import('./ScenarioGuideTab'));
const InfoTab = lazy(() => import('./InfoTab'));
const InventoryModals = lazy(() => import('./InventoryModals'));

function TabLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-surface border border-line border-t-4 border-t-turf-solid rounded-card shadow-paper p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-48 rounded-chip tracen-track-skeleton border border-line" />
        <span className="text-xs font-mono font-semibold text-ink-muted">
          Preparando pista...
        </span>
      </div>
      <div className="h-24 w-full rounded-control tracen-track-skeleton border border-line" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
        <div className="h-16 rounded-control tracen-track-skeleton border border-line" />
      </div>
    </div>
  );
}

function resolveUpdater(current, updater) {
  return typeof updater === 'function' ? updater(current) : updater;
}

function resolveBestFitTarget(repo, umaId, ownedUmas = []) {
  const fallback = { surface: 'Turf', distance: 'Mile', style: 'FrontRunner' };
  if (!repo || !umaId) return fallback;
  const master = repo.getUma(umaId);
  if (!master) return fallback;
  const ownedInstance = (ownedUmas || []).find((u) => u.umaId === umaId);
  const fit = analyzeUmaForRace({
    uma: master,
    umaInstance: ownedInstance || {
      umaId,
      starUnlock: master.baseRarity || 3,
      potentialLevel: 5,
    },
    surface: fallback.surface,
    distance: fallback.distance,
    style: fallback.style,
  });
  return fit?.verdict?.bestFit || fallback;
}

function createInitialUiState({ repo, ownedUmas, defaultUmaId, defaultCard1, defaultCard2 }) {
  const initialUmaId = defaultUmaId || 'uma_100201';
  const bestFit = resolveBestFitTarget(repo, initialUmaId, ownedUmas);
  return {
    activeTab: 'inventory',
    guideScenarioId: 'scenario_grandmasters',
    build: {
      params: {
        umaId: initialUmaId,
        scenarioId: 'scenario_grandmasters',
        surface: bestFit.surface,
        distance: bestFit.distance,
        style: bestFit.style,
        sourceMode: 'owned',
        goalMode: 'career',
      },
      detailTab: 'deck',
      selectedDeckIndex: 0,
      skillRoleFilter: 'ALL',
    },
    compare: {
      card1: defaultCard1 || 'card_30028',
      card2: defaultCard2 || 'card_20013',
      mode: 'cards',
      distance: 'ALL',
      style: 'ALL',
      metaRarityFilter: 'ALL',
      metaRoleFilter: 'ALL',
      metaSkillSearch: '',
      skillA: 'Professor of Curvature',
      skillB: 'Tail Held High',
    },
    arena: {
      scenarioId: 'scenario_grandmasters',
      subTab: 'lineup',
      selectedUmaId: null,
      skillDivFilter: 'ALL',
      metaDivKey: null,
    },
  };
}

function uiReducer(state, action) {
  switch (action.type) {
    case 'SET_ROOT':
      return { ...state, [action.field]: resolveUpdater(state[action.field], action.value) };
    case 'SET_GROUP_FIELD':
      return {
        ...state,
        [action.group]: {
          ...state[action.group],
          [action.field]: resolveUpdater(state[action.group][action.field], action.value),
        },
      };
    case 'PATCH_GROUP':
      return {
        ...state,
        [action.group]: { ...state[action.group], ...action.payload },
      };
    default:
      return state;
  }
}

const NAV_ITEMS = [
  { id: 'inventory', label: 'Inventário', icon: InventoryTabIcon },
  { id: 'build', label: 'Simulador', icon: BuildSimTabIcon },
  { id: 'arena', label: 'Team Trials', icon: TeamTrialsTabIcon },
  { id: 'compare', label: 'Cartas & Meta', icon: CompareMetaTabIcon },
  { id: 'scenarios', label: 'Cenários', icon: ScenarioGuideTabIcon },
];

export default function AppUI() {
  const [statusBanner, setStatusBanner] = useState(null);
  const { themeMode, cycleTheme, isDarkMode } = useTheme();
  const { repo, engine, isRepoReady, isSyncing, dbMeta, refreshMeta, handleSyncRemote } =
    useRepository({ onStatus: setStatusBanner });
  const {
    arenaStyleOverrides,
    setArenaStyleOverrides,
    handleSetArenaUmaStyle,
    handleApplyAllArenaStyles,
  } = useArenaOverrides({ onStatus: setStatusBanner });

  const uiDispatchRef = useRef(null);
  const handleAfterImport = useCallback(
    (nextUmas) => {
      if (!nextUmas.length || !uiDispatchRef.current) return;
      uiDispatchRef.current({
        type: 'SET_GROUP_FIELD',
        group: 'build',
        field: 'params',
        value: (prev) => {
          if (nextUmas.some((u) => u.umaId === prev.umaId)) return prev;
          const nextId = nextUmas[0].umaId;
          const nextFit = resolveBestFitTarget(repo, nextId, nextUmas);
          return {
            ...prev,
            umaId: nextId,
            surface: nextFit.surface,
            distance: nextFit.distance,
            style: nextFit.style,
          };
        },
      });
    },
    [repo]
  );

  const inventory = useInventory({
    repo,
    arenaStyleOverrides,
    setArenaStyleOverrides,
    refreshMeta,
    onStatus: setStatusBanner,
    onAfterImport: handleAfterImport,
  });

  const [ui, dispatchUi] = useReducer(
    uiReducer,
    {
      repo,
      ownedUmas: inventory.ownedUmas,
      defaultUmaId: inventory.ownedUmas[0]?.umaId,
      defaultCard1: inventory.ownedCards[0]?.cardId,
      defaultCard2: inventory.ownedCards[2]?.cardId,
    },
    createInitialUiState
  );
  useEffect(() => {
    uiDispatchRef.current = dispatchUi;
  }, []);

  const lastMainTabRef = useRef('inventory');
  const arenaDetailRef = useRef(null);
  const mobileNavRef = useRef(null);
  const [mobileNavFade, setMobileNavFade] = useState({ left: false, right: false });
  const syncedInitialFitRef = useRef(false);

  const updateMobileNavFade = useCallback(() => {
    const el = mobileNavRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setMobileNavFade({
      left: el.scrollLeft > 4,
      right: maxScroll > 4 && el.scrollLeft < maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    if (!isRepoReady) return undefined;
    updateMobileNavFade();
    const el = mobileNavRef.current;
    if (!el) return undefined;

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMobileNavFade) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', updateMobileNavFade);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateMobileNavFade);
    };
  }, [isRepoReady, updateMobileNavFade]);

  useEffect(() => {
    if (!isRepoReady) return undefined;
    const el = mobileNavRef.current;
    if (!el) return undefined;
    const activeEl = el.querySelector('[aria-current="page"]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      activeEl.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
    const frameId =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(updateMobileNavFade)
        : null;
    updateMobileNavFade();
    return () => {
      if (frameId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameId);
      }
    };
  }, [isRepoReady, ui.activeTab, updateMobileNavFade]);

  useEffect(() => {
    if (!isRepoReady || syncedInitialFitRef.current) return;
    syncedInitialFitRef.current = true;
    dispatchUi({
      type: 'SET_GROUP_FIELD',
      group: 'build',
      field: 'params',
      value: (prev) => {
        const fit = resolveBestFitTarget(repo, prev.umaId, inventory.ownedUmas);
        if (
          fit.surface === prev.surface &&
          fit.distance === prev.distance &&
          fit.style === prev.style
        ) {
          return prev;
        }
        return {
          ...prev,
          surface: fit.surface,
          distance: fit.distance,
          style: fit.style,
        };
      },
    });
  }, [isRepoReady, repo, inventory.ownedUmas]);

  useEffect(() => {
    if (ui.activeTab !== 'info') {
      lastMainTabRef.current = ui.activeTab;
    }
  }, [ui.activeTab]);

  const setActiveTab = (value) => dispatchUi({ type: 'SET_ROOT', field: 'activeTab', value });
  const setGuideScenarioId = (value) =>
    dispatchUi({ type: 'SET_ROOT', field: 'guideScenarioId', value });
  const setBuildField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'build', field, value });
  const setCompareField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'compare', field, value });
  const setArenaField = (field) => (value) =>
    dispatchUi({ type: 'SET_GROUP_FIELD', group: 'arena', field, value });

  const allMasterUmas = repo.getAllUmas();
  const allMasterCards = repo.getAllSupportCards();
  const allScenarios = repo.getAllScenarios();

  // Only compute heavy Team Trials / Upgrade Guide analyses when their tabs are active (B1)
  const needsArenaData =
    ui.activeTab === 'arena' || (ui.activeTab === 'compare' && ui.compare.mode === 'priority');
  const needsUpgradeGuide = ui.activeTab === 'compare' && ui.compare.mode === 'priority';

  const handleArenaOptimized = useCallback(
    (result) => {
      const score = result?.totalTeamScore || 0;
      setStatusBanner({
        type: 'success',
        text: `Time do Team Trials otimizado: ${score.toLocaleString()} pts estimados com suas ${inventory.ownedUmas.length} cavalinhas e ${inventory.ownedCards.length} cartas.`,
      });
    },
    [inventory.ownedUmas.length, inventory.ownedCards.length]
  );

  const { arenaTeam, isArenaOptimizing, optimizeNow: runArenaOptimization } =
    useTeamTrialsOptimizer({
      enabled: needsArenaData,
      isRepoReady,
      repo,
      engine,
      ownedUmas: inventory.ownedUmas,
      ownedCards: inventory.ownedCards,
      ownedParents: inventory.ownedParents,
      scenarioId: ui.arena.scenarioId,
      styleOverrides: arenaStyleOverrides,
      onOptimized: handleArenaOptimized,
    });

  const upgradeGuide = useMemo(() => {
    if (!needsUpgradeGuide || !arenaTeam) return null;
    return engine.generateUpgradeGuide(
      { ownedUmas: inventory.ownedUmas, ownedCards: inventory.ownedCards },
      arenaTeam,
      ui.arena.scenarioId
    );
  }, [
    needsUpgradeGuide,
    engine,
    inventory.ownedUmas,
    inventory.ownedCards,
    arenaTeam,
    ui.arena.scenarioId,
  ]);

  const handleSelectBuildUma = (umaId, sourceModeOverride = null) => {
    const master = repo.getUma(umaId);
    const ownedInstance = inventory.ownedUmas.find((u) => u.umaId === umaId);
    let nextSurface = ui.build.params.surface;
    let nextDistance = ui.build.params.distance;
    let nextStyle = ui.build.params.style;

    if (master) {
      const quickFit = analyzeUmaForRace({
        uma: master,
        umaInstance: ownedInstance || {
          umaId,
          starUnlock: master.baseRarity || 3,
          potentialLevel: 5,
        },
        surface: ui.build.params.surface,
        distance: ui.build.params.distance,
        style: ui.build.params.style,
      });
      if (quickFit?.verdict?.bestFit) {
        nextSurface = quickFit.verdict.bestFit.surface;
        nextDistance = quickFit.verdict.bestFit.distance;
        nextStyle = quickFit.verdict.bestFit.style;
      }
    }

    dispatchUi({
      type: 'PATCH_GROUP',
      group: 'build',
      payload: {
        params: {
          ...ui.build.params,
          umaId,
          surface: nextSurface,
          distance: nextDistance,
          style: nextStyle,
          sourceMode: sourceModeOverride || ui.build.params.sourceMode,
        },
        selectedDeckIndex: 0,
        skillRoleFilter: 'ALL',
      },
    });
  };

  if (!isRepoReady) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans">
        <h1 className="sr-only">CarotLabs — Otimizador de Builds para Uma Musume</h1>
        <header className="sticky top-0 z-40 tracen-track-header">
          <div aria-hidden="true" className="h-1 w-full bg-turf-solid" />
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
            <CarotLabsLogo size="md" />
            <div className="hidden lg:flex items-center gap-2">
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-7 w-24 rounded-control tracen-track-skeleton border border-line" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-20 rounded-pill tracen-track-skeleton border border-line" />
              <div className="h-9 w-9 rounded-pill tracen-track-skeleton border border-line" />
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
          <div
            role="status"
            aria-live="polite"
            className="bg-surface border border-line border-t-4 border-t-turf-solid rounded-card shadow-paper p-3 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="h-6 w-56 rounded-chip tracen-track-skeleton border border-line" />
              <span className="text-xs font-mono font-bold text-turf">
                Preparando pista...
              </span>
            </div>
            <p className="text-xs font-semibold text-ink-secondary">
              Preparando a base de dados do CarotLabs na pista...
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
              <div className="h-24 rounded-control tracen-track-skeleton border border-line" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans">
      <header className="sticky top-0 z-40 tracen-track-header">
        <div aria-hidden="true" className="h-1 w-full bg-turf-solid" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className="min-h-[40px] flex items-center shrink-0 text-left group rounded-control"
          >
            <CarotLabsLogo size="md" />
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-1.5 h-full"
          >
            {NAV_ITEMS.map((tab) => {
              const Icon = tab.icon;
              const active = ui.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-full px-3.5 flex items-center gap-2 text-ui font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-surface text-turf'
                      : 'text-ink-secondary hover:text-ink hover:bg-subsurface'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-turf' : 'text-ink-muted'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] bg-turf-solid" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={
                themeMode === 'system'
                  ? `Tema: Sistema (${isDarkMode ? 'Noite' : 'Dia'} no Tracen). Clique para mudar para Dia`
                  : themeMode === 'light'
                    ? 'Tema: Dia no Tracen (Claro). Clique para mudar para Noite'
                    : 'Tema: Noite no Tracen (Escuro). Clique para voltar ao Sistema'
              }
              title={
                themeMode === 'system'
                  ? `Sistema (${isDarkMode ? 'Escuro' : 'Claro'}) — clique para Dia`
                  : themeMode === 'light'
                    ? 'Dia no Tracen (Claro) — clique para Noite'
                    : 'Noite no Tracen (Escuro) — clique para Sistema'
              }
              className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:h-9 px-3 rounded-pill bg-surface border border-line-strong border-b-[3px] text-ink hover:bg-subsurface active:translate-y-[1px] active:border-b flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-transform"
            >
              {themeMode === 'system' ? (
                <>
                  <Monitor className="w-4 h-4 text-turf shrink-0" />
                  <span className="hidden sm:inline">Sistema</span>
                </>
              ) : themeMode === 'light' ? (
                <>
                  <Sun className="w-4 h-4 text-gold shrink-0" />
                  <span className="hidden sm:inline">Dia</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-sky shrink-0" />
                  <span className="hidden sm:inline">Noite</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) =>
                  prev === 'info' ? lastMainTabRef.current || 'inventory' : 'info'
                )
              }
              aria-label="Informações, Banco e Fontes"
              aria-pressed={ui.activeTab === 'info'}
              title="Informações, Banco e Fontes"
              className={`min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:w-9 sm:h-9 rounded-pill border border-b-[3px] flex items-center justify-center shrink-0 active:translate-y-[1px] active:border-b transition-transform ${
                ui.activeTab === 'info'
                  ? 'bg-turf-solid border-turf-solid text-turf-on'
                  : 'bg-surface border-line-strong text-ink-secondary hover:bg-subsurface hover:text-ink'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative lg:hidden border-t border-line bg-subsurface">
          <nav
            ref={mobileNavRef}
            aria-label="Navegação mobile"
            onScroll={updateMobileNavFade}
            className="tracen-no-scrollbar px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto snap-x snap-proximity scroll-px-3"
          >
            {NAV_ITEMS.map((tab) => {
              const Icon = tab.icon;
              const active = ui.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`snap-start min-h-[40px] px-3 py-2 rounded-control text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors shrink-0 border-b-[3px] ${
                    active
                      ? 'bg-surface text-turf border-turf-solid'
                      : 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-surface'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
          {mobileNavFade.left && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-8 tracen-scroll-fade-left"
            />
          )}
          {mobileNavFade.right && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 tracen-scroll-fade-right"
            />
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 py-4 sm:p-6 space-y-5">
        <h1 className="sr-only">CarotLabs — Otimizador de Builds para Uma Musume</h1>
        {statusBanner && (
          <div
            role="status"
            className={`relative overflow-hidden px-4 py-3 rounded-card border border-b-[3px] flex items-center justify-between text-xs font-semibold ${
              statusBanner.type === 'success'
                ? 'bg-turf-bg border-turf text-turf'
                : 'bg-gold-bg border-gold text-gold-text'
            }`}
          >
            {statusBanner.type === 'success' && <SakuraPetals />}
            <span className="relative z-10">{statusBanner.text}</span>
            <div className="relative z-10 flex items-center gap-2 ml-4 shrink-0">
              {statusBanner.canUndo && inventory.deletedBackup && (
                <button
                  type="button"
                  onClick={inventory.handleUndoDelete}
                  className="min-h-[40px] sm:min-h-0 px-3 py-1 rounded-pill bg-surface border border-line-strong text-ink hover:bg-subsurface font-bold"
                >
                  Desfazer
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => setStatusBanner(null)}
                className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-1 rounded-chip hover:bg-surface text-ink-secondary hover:text-ink inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <Suspense fallback={<TabLoadingFallback />}>
          <div key={ui.activeTab} className="tracen-tab-panel">
          {ui.activeTab === 'inventory' && (
          <InventoryTab
            repo={repo}
            engine={engine}
            {...inventory}
            handleSelectBuildUma={handleSelectBuildUma}
            setActiveTab={setActiveTab}
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              setActiveTab('scenarios');
            }}
          />
        )}

        {ui.activeTab === 'build' && (
          <BuildTab
            repo={repo}
            engine={engine}
            analyzeUmaForRace={analyzeUmaForRace}
            ownedUmas={inventory.ownedUmas}
            ownedCards={inventory.ownedCards}
            ownedParents={inventory.ownedParents}
            allMasterUmas={allMasterUmas}
            allScenarios={allScenarios}
            buildParams={ui.build.params}
            setBuildParams={setBuildField('params')}
            buildDetailTab={ui.build.detailTab}
            setBuildDetailTab={setBuildField('detailTab')}
            selectedDeckIndex={ui.build.selectedDeckIndex}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            skillRoleFilter={ui.build.skillRoleFilter}
            setSkillRoleFilter={setBuildField('skillRoleFilter')}
            handleSelectBuildUma={handleSelectBuildUma}
          />
        )}

        {ui.activeTab === 'arena' && (
          <ArenaTab
            repo={repo}
            engine={engine}
            ownedUmas={inventory.ownedUmas}
            ownedCards={inventory.ownedCards}
            allScenarios={allScenarios}
            arenaScenarioId={ui.arena.scenarioId}
            setArenaScenarioId={setArenaField('scenarioId')}
            arenaSubTab={ui.arena.subTab}
            setArenaSubTab={setArenaField('subTab')}
            arenaSelectedUmaId={ui.arena.selectedUmaId}
            setArenaSelectedUmaId={setArenaField('selectedUmaId')}
            arenaSkillDivFilter={ui.arena.skillDivFilter}
            setArenaSkillDivFilter={setArenaField('skillDivFilter')}
            arenaMetaDivKey={ui.arena.metaDivKey}
            setArenaMetaDivKey={setArenaField('metaDivKey')}
            arenaStyleOverrides={arenaStyleOverrides}
            arenaTeam={arenaTeam}
            isArenaOptimizing={isArenaOptimizing}
            arenaDetailRef={arenaDetailRef}
            handleSetArenaUmaStyle={handleSetArenaUmaStyle}
            handleApplyAllArenaStyles={(style) =>
              handleApplyAllArenaStyles(style, inventory.ownedUmas)
            }
            runArenaOptimization={runArenaOptimization}
            setBuildParams={setBuildField('params')}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            setActiveTab={setActiveTab}
          />
        )}

        {ui.activeTab === 'compare' && (
          <CompareTab
            repo={repo}
            engine={engine}
            analyzeCardBestSkills={analyzeCardBestSkills}
            compareMetaSkills={compareMetaSkills}
            compareTwoSkills={compareTwoSkills}
            ownedCards={inventory.ownedCards}
            ownedCardIdSet={inventory.ownedCardIdSet}
            allMasterCards={allMasterCards}
            compareCard1={ui.compare.card1}
            setCompareCard1={setCompareField('card1')}
            compareCard2={ui.compare.card2}
            setCompareCard2={setCompareField('card2')}
            compareMode={ui.compare.mode}
            setCompareMode={setCompareField('mode')}
            compareDistance={ui.compare.distance}
            setCompareDistance={setCompareField('distance')}
            compareStyle={ui.compare.style}
            setCompareStyle={setCompareField('style')}
            metaRarityFilter={ui.compare.metaRarityFilter}
            setMetaRarityFilter={setCompareField('metaRarityFilter')}
            metaRoleFilter={ui.compare.metaRoleFilter}
            setMetaRoleFilter={setCompareField('metaRoleFilter')}
            metaSkillSearch={ui.compare.metaSkillSearch}
            setMetaSkillSearch={setCompareField('metaSkillSearch')}
            compareSkillA={ui.compare.skillA}
            setCompareSkillA={setCompareField('skillA')}
            compareSkillB={ui.compare.skillB}
            setCompareSkillB={setCompareField('skillB')}
            upgradeGuide={upgradeGuide}
            onInspectUma={(umaId) => {
              handleSelectBuildUma(umaId, 'owned');
              setActiveTab('build');
            }}
            onEditCard={(cardInstance) => inventory.openEditCardModal(cardInstance)}
            onOpenAddModal={(type) => inventory.openAddModal(type)}
            onInspectCardInCompare={(cardId) => {
              dispatchUi({
                type: 'PATCH_GROUP',
                group: 'compare',
                payload: { card1: cardId, mode: 'cards' },
              });
              setActiveTab('compare');
            }}
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              setActiveTab('scenarios');
            }}
          />
        )}

        {ui.activeTab === 'scenarios' && (
          <ScenarioGuideTab
            repo={repo}
            allScenarios={allScenarios}
            allMasterCards={allMasterCards}
            ownedCards={inventory.ownedCards}
            selectedScenarioId={ui.guideScenarioId}
            setSelectedScenarioId={setGuideScenarioId}
            setBuildParams={setBuildField('params')}
            setSelectedDeckIndex={setBuildField('selectedDeckIndex')}
            setActiveTab={setActiveTab}
            onInspectCardInCompare={(cardId) => {
              dispatchUi({
                type: 'PATCH_GROUP',
                group: 'compare',
                payload: { card1: cardId, mode: 'cards' },
              });
              setActiveTab('compare');
            }}
          />
        )}

          {ui.activeTab === 'info' && (
            <InfoTab
              dbMeta={dbMeta}
              allMasterUmas={allMasterUmas}
              allMasterCards={allMasterCards}
              allScenarios={allScenarios}
              ownedUmas={inventory.ownedUmas}
              ownedCards={inventory.ownedCards}
              ownedParents={inventory.ownedParents}
              isSyncing={isSyncing}
              handleSyncRemote={handleSyncRemote}
              setActiveTab={setActiveTab}
            />
          )}
          </div>
        </Suspense>
      </main>

      <footer className="mt-auto border-t border-line bg-surface">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CarotLabsLogo size="sm" />
            <span>· Academia Tracen · Otimizador Global</span>
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Inventário
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('build')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Simulador
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scenarios')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Cenários
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className="min-h-[40px] sm:min-h-0 px-1 inline-flex items-center hover:text-ink transition-colors whitespace-nowrap"
            >
              Fontes &amp; Banco
            </button>
          </div>
        </div>
      </footer>

      {(inventory.isAddModalOpen ||
        inventory.editingUma ||
        (inventory.editingCard && inventory.editingCardMaster) ||
        inventory.isBulkEditCardsOpen ||
        inventory.isTransferModalOpen ||
        inventory.isClearInventoryModalOpen ||
        inventory.parentModalState) && (
        <Suspense fallback={null}>
          <InventoryModals
            repo={repo}
            engine={engine}
            allMasterUmas={allMasterUmas}
            allMasterCards={allMasterCards}
            {...inventory}
          />
        </Suspense>
      )}
    </div>
  );
}