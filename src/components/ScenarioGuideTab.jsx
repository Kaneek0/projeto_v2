import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Award,
  Layers,
  Compass,
  ArrowRight,
  ExternalLink,
  Trophy,
  Gauge,
  Link2,
} from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
} from './GameVisuals';
import { getSupportCardLevel } from './gameVisualHelpers';
import SectionDrawer from './SectionDrawer';
import { Button, Panel, Pennant } from './ui';
import {
  SCENARIO_GUIDES_BY_ID,
  SCENARIO_GUIDE_ORDER,
  getLinkedCardsForScenario,
} from '../data/scenarioGuidesData';
import scenarioGrandmastersBanner from '../assets/images/scenario-grandmasters-banner.webp';
import scenarioGrandLiveBanner from '../assets/images/scenario-grand-live-banner.webp';
import scenarioTrackblazerBanner from '../assets/images/scenario-trackblazer-banner.webp';
import scenarioUnityCupBanner from '../assets/images/scenario-unity-cup-banner.webp';
import scenarioUraFinaleBanner from '../assets/images/scenario-ura-finale-banner.webp';

const SCENARIO_ILLUSTRATIONS = {
  scenario_grandmasters: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/5.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/5.png',
    fallback: scenarioGrandmastersBanner,
  },
  scenario_grand_live: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/3.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/3.png',
    fallback: scenarioGrandLiveBanner,
  },
  scenario_mnt: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/4.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/4.png',
    fallback: scenarioTrackblazerBanner,
  },
  scenario_unity_cup: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/2.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/2.png',
    fallback: scenarioUnityCupBanner,
  },
  scenario_ura: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/1.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/1.png',
    fallback: scenarioUraFinaleBanner,
  },
};

const STAT_META = [
  {
    key: 'Speed',
    label: 'Speed',
    text: 'text-stat-speed-text',
    bg: 'bg-stat-speed-bg border-stat-speed-text/30',
  },
  {
    key: 'Stamina',
    label: 'Stamina',
    text: 'text-stat-stamina-text',
    bg: 'bg-stat-stamina-bg border-stat-stamina-text/30',
  },
  {
    key: 'Power',
    label: 'Power',
    text: 'text-stat-power-text',
    bg: 'bg-stat-power-bg border-stat-power-text/30',
  },
  {
    key: 'Guts',
    label: 'Guts',
    text: 'text-stat-guts-text',
    bg: 'bg-stat-guts-bg border-stat-guts-text/30',
  },
  {
    key: 'Wisdom',
    label: 'Wit',
    text: 'text-stat-wit-text',
    bg: 'bg-stat-wit-bg border-stat-wit-text/30',
  },
];

function getToneBoxClass(tone) {
  switch (tone) {
    case 'red':
      return 'bg-sakura-bg border-sakura/30';
    case 'blue':
      return 'bg-sky-bg border-sky/30';
    case 'amber':
      return 'bg-gold-bg border-gold-solid/35';
    default:
      return 'bg-turf-bg border-turf/30';
  }
}

function getToneTitleClass(tone) {
  switch (tone) {
    case 'red':
      return 'text-sakura';
    case 'blue':
      return 'text-sky';
    case 'amber':
      return 'text-gold-text';
    default:
      return 'text-turf';
  }
}

export default function ScenarioGuideTab({
  repo,
  allScenarios,
  allMasterCards,
  ownedCards,
  selectedScenarioId,
  setSelectedScenarioId,
  setBuildParams,
  setSelectedDeckIndex,
  setActiveTab,
  onInspectCardInCompare,
}) {
  const [linkFilter, setLinkFilter] = useState('ALL');
  const [mntRbFilter, setMntRbFilter] = useState('ALL');
  const [failedImgSrcs, setFailedImgSrcs] = useState({});

  const resolveScenarioImage = (scenarioId, preferThumb = false) => {
    const entry = SCENARIO_ILLUSTRATIONS[scenarioId];
    if (!entry) return null;
    const candidates = preferThumb
      ? [entry.thumb, entry.hero, entry.fallback]
      : [entry.hero, entry.thumb, entry.fallback];
    return candidates.find((url) => url && !failedImgSrcs[url]) || entry.fallback;
  };

  const orderedScenarios = useMemo(() => {
    const map = new Map((allScenarios || []).map((s) => [s.id, s]));
    const list = SCENARIO_GUIDE_ORDER.map((id) => map.get(id)).filter(Boolean);
    for (const s of allScenarios || []) {
      if (!list.some((item) => item.id === s.id)) {
        list.push(s);
      }
    }
    return list;
  }, [allScenarios]);

  const activeScenario =
    orderedScenarios.find((s) => s.id === selectedScenarioId) || orderedScenarios[0];
  const guide =
    SCENARIO_GUIDES_BY_ID[activeScenario?.id] || SCENARIO_GUIDES_BY_ID.scenario_grandmasters;

  const ownedCardMap = useMemo(() => {
    const map = new Map();
    (ownedCards || []).forEach((c) => map.set(c.cardId, c));
    return map;
  }, [ownedCards]);

  const masterCardsList = useMemo(() => {
    if (allMasterCards?.length) return allMasterCards;
    return repo?.getAllSupportCards ? repo.getAllSupportCards() : [];
  }, [allMasterCards, repo]);

  const linkedGroups = useMemo(() => {
    return getLinkedCardsForScenario(activeScenario?.id, masterCardsList);
  }, [activeScenario?.id, masterCardsList]);

  const linkStats = useMemo(() => {
    let total = 0;
    let ownedCount = 0;
    for (const grp of linkedGroups) {
      for (const c of grp.cards) {
        total += 1;
        if (ownedCardMap.has(c.id)) ownedCount += 1;
      }
    }
    return { total, ownedCount };
  }, [linkedGroups, ownedCardMap]);

  const filteredLinkedGroups = useMemo(() => {
    return linkedGroups
      .map((grp) => {
        const cards = grp.cards.filter((c) => {
          if (linkFilter === 'OWNED') return ownedCardMap.has(c.id);
          if (linkFilter === 'SSR' || linkFilter === 'SR' || linkFilter === 'R') {
            return c.rarity === linkFilter;
          }
          return true;
        });
        return { ...grp, cards };
      })
      .filter((grp) => grp.cards.length > 0);
  }, [linkedGroups, linkFilter, ownedCardMap]);

  const topRaceBonusInventory = useMemo(() => {
    const scored = (ownedCards || [])
      .map((entry) => {
        const master = repo.getSupportCard(entry.cardId);
        if (!master) return null;
        const lbKey = String(Math.max(0, Math.min(4, Number(entry.uncapLevel) || 0)));
        const effects = master.effectsByLB?.[lbKey] || master.effectsByLB?.['0'] || {};
        const raceBonus = Number(effects.raceBonus) || 0;
        return {
          entry,
          master,
          raceBonus,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.raceBonus - a.raceBonus);

    const top6 = scored.slice(0, 6);
    const totalTop5PlusFriend10 =
      scored.slice(0, 5).reduce((acc, item) => acc + item.raceBonus, 0) + 10;
    const totalTop6 = top6.reduce((acc, item) => acc + item.raceBonus, 0);

    return {
      top6,
      totalTop6,
      totalTop5PlusFriend10,
    };
  }, [ownedCards, repo]);

  const mntHighRaceBonusCards = useMemo(() => {
    if (activeScenario?.id !== 'scenario_mnt') return [];
    return masterCardsList
      .map((master) => {
        const owned = ownedCardMap.get(master.id) || null;
        const lbKey = owned ? String(Math.max(0, Math.min(4, Number(owned.uncapLevel) || 0))) : '4';
        const rbMlb = Number(master.effectsByLB?.['4']?.raceBonus) || 0;
        const rbCurrent = Number(master.effectsByLB?.[lbKey]?.raceBonus) || rbMlb;
        return {
          master,
          owned,
          rbMlb,
          rbCurrent,
        };
      })
      .filter((item) => {
        if (item.rbMlb < 10) return false;
        if (mntRbFilter === '15') return item.rbMlb >= 15;
        if (mntRbFilter === 'OWNED') return Boolean(item.owned);
        return true;
      })
      .sort((a, b) => b.rbMlb - a.rbMlb || (a.master.rarity === 'SSR' ? -1 : 1));
  }, [activeScenario?.id, masterCardsList, ownedCardMap, mntRbFilter]);

  const scenarioLinkCountsMap = useMemo(() => {
    const out = {};
    orderedScenarios.forEach((sc) => {
      const groups = getLinkedCardsForScenario(sc.id, masterCardsList);
      let total = 0;
      let owned = 0;
      groups.forEach((g) => {
        g.cards.forEach((c) => {
          total += 1;
          if (ownedCardMap.has(c.id)) owned += 1;
        });
      });
      out[sc.id] = { total, owned, chars: groups.length };
    });
    return out;
  }, [orderedScenarios, masterCardsList, ownedCardMap]);

  const handleUseInBuild = (scenarioId) => {
    if (!scenarioId) return;
    setBuildParams((prev) => ({
      ...prev,
      scenarioId,
    }));
    setSelectedDeckIndex(0);
    setActiveTab('build');
  };

  return (
    <div data-scenario={activeScenario?.id} className="space-y-5">
      {/* CABEÇALHO E SELETOR DOS 5 CENÁRIOS GLOBAIS */}
      <Panel as="section" accent="scenario" className="p-3 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 tracen-scenario-underline">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 h-8 rounded-control bg-scn-accent-bg border border-line flex items-center justify-center text-scn-accent">
                <BookOpen className="w-4 h-4" />
              </span>
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-ink">
                Guia Completo de Cenários · Servidor Global
              </h2>
              <span className="text-2xs font-extrabold px-2 py-0.5 rounded-chip bg-subsurface border border-line text-ink-secondary">
                Versão Global · 5 Cenários
              </span>
            </div>
            <p className="text-xs text-ink-secondary max-w-3xl leading-relaxed">
              Referência estratégica de todos os 5 cenários disponíveis na versão Global: mecânicas únicas, tetos de atributos, todas as cartas de suporte ligadas a cada cenário, metas anuais, decks recomendados e skills exclusivas.
            </p>
          </div>
        </div>

        {/* BOTÕES DE SELEÇÃO DE CENÁRIO */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {orderedScenarios.map((sc) => {
            const g = SCENARIO_GUIDES_BY_ID[sc.id];
            const isSelected = sc.id === activeScenario?.id;
            const bannerImg = resolveScenarioImage(sc.id, true);
            const maxCap = Math.max(
              sc.statCap?.Speed || 1200,
              sc.statCap?.Stamina || 1200,
              sc.statCap?.Power || 1200,
              sc.statCap?.Guts || 1200,
              sc.statCap?.Wisdom || 1200
            );
            const counts = scenarioLinkCountsMap[sc.id] || { total: 0, owned: 0, chars: 0 };
            return (
              <button
                key={sc.id}
                type="button"
                aria-pressed={isSelected}
                data-scenario={sc.id}
                onClick={() => setSelectedScenarioId(sc.id)}
                className={`group text-left rounded-card border border-b-[3px] overflow-hidden transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-surface border-scn-accent shadow-paper-pressed'
                    : 'bg-subsurface border-line hover:border-line-strong hover:bg-surface'
                }`}
              >
                {bannerImg && (
                  <div className="relative isolate w-full aspect-[4/3] overflow-hidden bg-subsurface">
                    <img
                      src={bannerImg}
                      alt={g?.shortName || sc.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImgSrcs((prev) => ({ ...prev, [bannerImg]: true }))
                      }
                      className={`relative z-0 w-full h-full object-cover object-top transition-transform duration-200 ${
                        isSelected ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    />
                    <div
                      className="absolute inset-0 z-10 uma-scrim pointer-events-none"
                      aria-hidden="true"
                    />
                    {g?.badge && (
                      <span className="absolute left-2 bottom-2 z-20 pointer-events-none text-2xs font-black px-2 py-0.5 rounded-chip bg-scrim-pill text-scrim-ink border border-scrim-ink/25">
                        {g.badge}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                  <div className="space-y-0.5">
                    <span className="text-2xs font-bold text-ink-muted block truncate">
                      {g?.orderLabel || 'Cenário'}
                    </span>
                    <div className="text-sm font-display font-extrabold text-ink leading-tight">
                      {g?.shortName || sc.name}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line flex items-center justify-between text-2xs font-bold text-ink-secondary">
                    <span className="font-mono">Cap máx: {maxCap}</span>
                    <span className="tracen-scenario-link">
                      {counts.total > 0
                        ? `${counts.total} ${counts.total === 1 ? 'carta Link' : 'cartas Link'}`
                        : 'Foco Race Bonus'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* VISÃO GERAL DO CENÁRIO SELECIONADO */}
      <Panel
        as="section"
        scenarioId={activeScenario?.id}
        accent="scenario"
        className="overflow-hidden"
      >
        {/* CABEÇALHO DE CENÁRIO COM BANNER + UMA-SCRIM + FLÂMULA */}
        {(() => {
          const heroImg = resolveScenarioImage(activeScenario?.id, false);
          return (
            <div className="relative isolate w-full min-h-[210px] sm:min-h-[250px] bg-subsurface overflow-hidden flex items-end border-b border-line">
              {heroImg && (
                <img
                  src={heroImg}
                  alt={`Banner do cenário ${activeScenario?.name || guide.shortName}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImgSrcs((prev) => ({ ...prev, [heroImg]: true }))
                  }
                  className="absolute inset-0 z-0 w-full h-full object-cover object-center"
                />
              )}
              <div
                className="absolute inset-0 z-10 uma-scrim pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative z-20 w-full p-5 sm:p-6 flex flex-col justify-end gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Pennant tone="scenario" size="md">
                    {guide.shortName || activeScenario?.name}
                  </Pennant>
                  <span className="text-2xs font-bold px-2.5 py-0.5 rounded-chip bg-scrim-pill text-scrim-ink border border-scrim-ink/25">
                    {guide.orderLabel} · {guide.turns}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display font-extrabold text-scrim-ink leading-tight max-w-3xl">
                  {activeScenario?.name || guide.shortName}
                </h3>
                <div aria-hidden="true" className="h-[3px] w-28 rounded-pill bg-scn-accent" />
              </div>
            </div>
          );
        })()}

        <div className="p-3 sm:p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 tracen-scenario-underline">
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed max-w-3xl">
              {guide.summary}
            </p>
            <div className="shrink-0">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => handleUseInBuild(activeScenario?.id)}
              >
                <Sparkles className="w-4 h-4" />
                <span>Montar Deck neste Cenário</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

        {/* METADADOS RÁPIDOS + CAPS DE STATUS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Panel variant="subpanel" className="lg:col-span-5 p-3.5 space-y-2.5">
            <div className="text-2xs font-extrabold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-turf" />
              Ficha Rápida do Cenário
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-start justify-between gap-2 py-1 border-b border-line">
                <span className="text-ink-muted font-semibold">Melhor para:</span>
                <span className="font-extrabold text-ink text-right">
                  {guide.bestFor}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 py-1 border-b border-line">
                <span className="text-ink-muted font-semibold">Complexidade:</span>
                <span className="font-bold text-ink text-right">
                  {guide.difficulty}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 py-1">
                <span className="text-ink-muted font-semibold">Race Bonus alvo:</span>
                <span className="font-extrabold text-gold-text text-right">
                  {guide.raceBonusTarget}
                </span>
              </div>
            </div>
          </Panel>

          <Panel variant="subpanel" className="lg:col-span-7 p-3.5 space-y-2.5">
            <div className="text-2xs font-extrabold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-sky" />
              Teto Máximo de Atributos (Stat Caps)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STAT_META.map((st) => {
                const capVal = activeScenario?.statCap?.[st.key] ?? 1200;
                return (
                  <div
                    key={st.key}
                    className={`rounded-control border p-2 text-center space-y-1 ${st.bg}`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <SupportTypeIcon type={st.key} size="2xs" />
                      <span className="text-2xs font-extrabold text-ink-secondary">
                        {st.label}
                      </span>
                    </div>
                    <div className={`text-sm sm:text-base font-black tabular-nums ${st.text}`}>
                      {capVal}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-2xs text-ink-secondary">
              Status acima de 1200 no servidor Global escalam pela metade na corrida efetiva, mas continuam contando para notas, Arena (Team Trials) e consistência contra debuffs.
            </p>
          </Panel>
        </div>

        {/* TODAS AS CARTAS LIGADAS AO CENÁRIO */}
        <Panel variant="subpanel" className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink flex items-center gap-2">
                <Link2 className="w-4 h-4 text-turf" />
                {activeScenario?.id === 'scenario_mnt'
                  ? 'Cartas Chave por Race Bonus (Sem Scenario Link Oficial)'
                  : `Todas as Cartas Ligadas a este Cenário (${linkStats.ownedCount}/${linkStats.total} no seu inventário)`}
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {guide.linkCardNote}
              </p>
            </div>
          </div>

          {linkedGroups.length > 0 && (
            <div className="space-y-3">
              {/* FILTROS DAS CARTAS LINKADAS */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `Todas (${linkStats.total})` },
                  { id: 'OWNED', label: `Minhas (${linkStats.ownedCount})` },
                  { id: 'SSR', label: 'SSR' },
                  { id: 'SR', label: 'SR' },
                  { id: 'R', label: 'R' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLinkFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                      linkFilter === tab.id
                        ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                        : 'bg-surface border-line text-ink-secondary hover:border-turf'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredLinkedGroups.length === 0 ? (
                <div className="p-4 rounded-control bg-surface border border-line text-xs text-ink-secondary text-center">
                  Nenhuma carta ligada encontrada para este filtro.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLinkedGroups.map((group) => (
                    <div
                      key={group.character}
                      className="p-3.5 rounded-card bg-surface border border-line space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-ink">
                            {group.character}
                          </span>
                          <span className="text-2xs font-extrabold px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/30">
                            {group.roleLabel}
                          </span>
                        </div>
                        <span className="text-2xs font-bold text-ink-muted">
                          {group.cards.length}{' '}
                          {group.cards.length === 1 ? 'versão de carta' : 'versões de carta'}
                        </span>
                      </div>

                      <p className="text-2xs text-ink-secondary leading-snug">
                        {group.effect}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {group.cards.map((master) => {
                          const owned = ownedCardMap.get(master.id) || null;
                          const isPrimaryLink = activeScenario?.linkCardId === master.id;
                          const lbLevelInfo = owned
                            ? getSupportCardLevel(
                                master.rarity,
                                owned.uncapLevel,
                                owned.cardLevel
                              )
                            : null;
                          return (
                            <div
                              key={master.id}
                              className={`p-2.5 rounded-control border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 transition-colors ${
                                owned
                                  ? 'bg-turf-bg border-turf/40'
                                  : 'bg-subsurface border-line'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 w-full sm:flex-1">
                                <SupportCardThumb
                                  master={master}
                                  size="sm"
                                  uncapLevel={owned?.uncapLevel}
                                  cardLevel={owned?.cardLevel}
                                />
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <SupportTypeIcon type={master.cardType} size="2xs" />
                                    <Pennant rarity={master.rarity} size="xs" />
                                    {isPrimaryLink && (
                                      <span className="text-2xs px-1.5 py-0.5 rounded-chip font-black bg-gold-solid text-gold-on">
                                        LINK PRINCIPAL
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs font-extrabold text-ink truncate">
                                    {master.name}
                                  </div>
                                  {master.title && (
                                    <div className="text-2xs text-sakura font-semibold truncate">
                                      [{master.title}]
                                    </div>
                                  )}
                                  <div className="text-2xs font-bold">
                                    {owned ? (
                                      <span className="text-turf">
                                        No inventário ·{' '}
                                        {owned.uncapLevel === 4 ? 'MLB' : `${owned.uncapLevel}LB`} (Lv
                                        {lbLevelInfo?.level})
                                      </span>
                                    ) : (
                                      <span className="text-ink-muted">
                                        {isPrimaryLink
                                          ? 'Faltando (use no Empréstimo)'
                                          : 'Não está no inventário'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {onInspectCardInCompare && (
                                <Button
                                  type="button"
                                  variant="tertiary"
                                  size="xs"
                                  onClick={() => onInspectCardInCompare(master.id)}
                                  title="Abrir na aba Cartas, Meta & Upgrades"
                                  aria-label={`Ver carta ${master.name} no comparador`}
                                  className="self-end sm:self-center shrink-0"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Ver</span>
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SCANNER + CATÁLOGO DE RACE BONUS PARA TRACKBLAZER (MANT) */}
          {activeScenario?.id === 'scenario_mnt' && (
            <div className="space-y-3">
              <div className="p-3 rounded-control bg-surface border border-gold-solid space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-gold-text">
                    Potencial de Race Bonus do Seu Inventário (Top 6 Cartas):
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-2xs font-extrabold">
                    <span className="px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid/35">
                      Top 6 próprias: {topRaceBonusInventory.totalTop6}%
                    </span>
                    <span className="px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/30">
                      5 suas + Empréstimo 10%: {topRaceBonusInventory.totalTop5PlusFriend10}%
                    </span>
                  </div>
                </div>
                {topRaceBonusInventory.top6.length === 0 ? (
                  <div className="text-xs text-ink-secondary">
                    Cadastre suas cartas na aba Meu Inventário para calcular o Race Bonus disponível.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {topRaceBonusInventory.top6.map(({ entry, master, raceBonus }) => (
                      <div
                        key={entry.cardId}
                        className="p-2 rounded-control bg-subsurface border border-line flex items-center gap-2 min-w-0"
                      >
                        <SupportCardThumb
                          master={master}
                          size="xs"
                          uncapLevel={entry.uncapLevel}
                          cardLevel={entry.cardLevel}
                        />
                        <div className="min-w-0">
                          <div className="text-2xs font-bold text-ink truncate">
                            {master.name}
                          </div>
                          <div className="text-2xs font-black text-gold-text">
                            +{raceBonus}% RB
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* CATÁLOGO DE CARTAS COM 10%–15% RACE BONUS DO GLOBAL */}
              <div className="p-3.5 rounded-card bg-surface border border-line space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-gold-text" />
                    Cartas do Banco com 10% a 15% de Race Bonus (Recomendadas no Meta)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'ALL', label: '10%+ RB' },
                      { id: '15', label: 'Elite 15% RB' },
                      { id: 'OWNED', label: 'Somente Minhas' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMntRbFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                          mntRbFilter === tab.id
                            ? 'bg-gold-solid text-gold-on border-gold-solid'
                            : 'bg-subsurface border-line text-ink-secondary'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {mntHighRaceBonusCards.map(({ master, owned, rbMlb, rbCurrent }) => (
                    <div
                      key={master.id}
                      className={`p-2 rounded-control border flex items-center justify-between gap-2 ${
                        owned
                          ? 'bg-turf-bg border-turf/40'
                          : 'bg-subsurface border-line'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <SupportCardThumb
                          master={master}
                          size="xs"
                          uncapLevel={owned?.uncapLevel}
                          cardLevel={owned?.cardLevel}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <SupportTypeIcon type={master.cardType} size="2xs" />
                            <span className="text-2xs font-extrabold text-ink truncate">
                              {master.name}
                            </span>
                          </div>
                          <div className="text-2xs font-bold text-gold-text">
                            {owned
                              ? `Seu LB: +${rbCurrent}% RB (MLB: +${rbMlb}%)`
                              : `MLB: +${rbMlb}% Race Bonus`}
                          </div>
                        </div>
                      </div>
                      {onInspectCardInCompare && (
                        <Button
                          type="button"
                          variant="tertiary"
                          size="xs"
                          onClick={() => onInspectCardInCompare(master.id)}
                          className="shrink-0"
                        >
                          Ver
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Panel>

        {/* MECÂNICAS PRINCIPAIS */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <Layers className="w-4 h-4 text-turf" />
            Como Funciona a Mecânica do Cenário
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {guide.mechanics.map((mech) => (
              <div
                key={mech.title}
                className={`p-4 rounded-card border space-y-2 ${getToneBoxClass(mech.tone)}`}
              >
                <div className={`text-xs sm:text-sm font-extrabold ${getToneTitleClass(mech.tone)}`}>
                  {mech.title}
                </div>
                <ul className="space-y-1.5 text-xs text-ink leading-relaxed">
                  {mech.bullets.map((bullet) => (
                    <li key={`${mech.title}-${bullet}`} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-pill bg-current opacity-70 shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* LINHA DO TEMPO POR ANO */}
        <SectionDrawer
          title="Linha do Tempo por Ano (Junior · Classic · Senior · Final)"
          subtitle="Metas, prazos e ações recomendadas em cada etapa da carreira"
          icon={<Calendar className="w-4 h-4 text-turf" />}
          defaultOpen={true}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {guide.timeline.map((step, idx) => (
              <div
                key={step.phase}
                className="p-3.5 rounded-control bg-surface border border-line space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-black px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/30">
                    Etapa {idx + 1}
                  </span>
                  <span className="text-2xs font-extrabold text-ink text-right break-words">
                    {step.phase}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-turf">
                  {step.goal}
                </div>
                <ul className="space-y-1.5 text-2xs text-ink-secondary leading-relaxed">
                  {step.details.map((line) => (
                    <li key={`${step.phase}-${line}`} className="flex items-start gap-1.5">
                      <span className="mt-1.5 w-1 h-1 rounded-pill bg-turf-solid shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </SectionDrawer>

        {/* DECKS RECOMENDADOS + SKILLS DO CENÁRIO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <Panel variant="subpanel" className="p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-ink flex items-center gap-2">
              <Trophy className="w-4 h-4 text-sky" />
              Proporções de Deck Recomendadas
            </div>
            <div className="space-y-2.5">
              {guide.deckAdvice.map((deck) => (
                <div
                  key={deck.label}
                  className="p-3 rounded-control bg-surface border border-line space-y-1"
                >
                  <div className="text-xs font-extrabold text-ink">{deck.label}</div>
                  <div className="text-xs font-black text-sky">{deck.ratio}</div>
                  <p className="text-2xs text-ink-secondary leading-relaxed">{deck.note}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel variant="subpanel" className="p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-ink flex items-center gap-2">
              <Award className="w-4 h-4 text-gold-text" />
              Skills Exclusivas &amp; Recompensas do Cenário
            </div>
            <div className="space-y-2">
              {guide.exclusiveSkills.map((sk) => (
                <div
                  key={sk.name}
                  className={`p-3 rounded-control border space-y-1 ${
                    sk.type === 'gold' ? 'uma-skill-gold' : 'uma-skill-normal'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">{sk.name}</span>
                    <span
                      className={`text-2xs font-black px-1.5 py-0.5 rounded-chip ${
                        sk.type === 'gold'
                          ? 'bg-gold-solid text-gold-on'
                          : 'bg-subsurface border border-line-strong text-ink-secondary'
                      }`}
                    >
                      {sk.type === 'gold' ? 'GOLD SKILL' : 'WHITE / SPARK'}
                    </span>
                  </div>
                  <p className="text-2xs leading-snug opacity-90">{sk.desc}</p>
                  <div className="text-2xs font-bold opacity-85">
                    Como desbloquear: {sk.condition}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* DICAS PRO VS ERROS COMUNS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="p-4 rounded-card border border-turf/30 bg-turf-bg space-y-2.5">
            <div className="text-xs font-extrabold text-turf flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Dicas de Meta &amp; Estratégia
            </div>
            <ul className="space-y-1.5 text-xs text-ink leading-relaxed">
              {guide.proTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-pill bg-turf-solid shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-card border border-sakura/30 bg-sakura-bg space-y-2.5">
            <div className="text-xs font-extrabold text-sakura flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Erros Comuns a Evitar
            </div>
            <ul className="space-y-1.5 text-xs text-ink leading-relaxed">
              {guide.commonMistakes.map((mistake) => (
                <li key={mistake} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-pill bg-sakura-solid shrink-0" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        </div>
      </Panel>

      {/* TABELA COMPARATIVA RÁPIDA ENTRE TODOS OS CENÁRIOS */}
      <SectionDrawer
        title="Comparação Rápida dos 5 Cenários Globais"
        subtitle="Clique em qualquer linha para abrir o guia detalhado daquele cenário"
        icon={<Layers className="w-4 h-4 text-turf" />}
        variant="panel"
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-line text-2xs text-ink-secondary uppercase">
                <th className="py-2 pr-3 font-extrabold">Cenário</th>
                <th className="py-2 px-3 font-extrabold">Caps (SPD / STA / POW / GUT / WIS)</th>
                <th className="py-2 px-3 font-extrabold">Cartas Ligadas</th>
                <th className="py-2 px-3 font-extrabold">Race Bonus</th>
                <th className="py-2 pl-3 font-extrabold">Foco Principal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orderedScenarios.map((sc) => {
                const g = SCENARIO_GUIDES_BY_ID[sc.id];
                const counts = scenarioLinkCountsMap[sc.id] || { total: 0, owned: 0, chars: 0 };
                const isSelected = sc.id === activeScenario?.id;
                return (
                  <tr
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-turf-bg'
                        : 'hover:bg-surface-hover'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-extrabold text-ink whitespace-nowrap">
                      {g?.shortName || sc.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-2xs text-ink-secondary whitespace-nowrap">
                      {sc.statCap?.Speed} / {sc.statCap?.Stamina} / {sc.statCap?.Power} /{' '}
                      {sc.statCap?.Guts} / {sc.statCap?.Wisdom}
                    </td>
                    <td className="py-2.5 px-3 text-ink-secondary whitespace-nowrap">
                      {counts.total > 0 ? (
                        <span className="font-bold text-turf">
                          {counts.total} cartas ({counts.chars} pers.) · {counts.owned} suas
                        </span>
                      ) : (
                        'Foco Race Bonus (10%+)'
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-gold-text whitespace-nowrap">
                      {g?.raceBonusTarget || '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-ink-secondary">
                      {g?.bestFor || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionDrawer>
    </div>
  );
}
