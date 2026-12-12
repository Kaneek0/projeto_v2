import React from 'react';
import CompareCardsPanel from './compare/CompareCardsPanel';
import MetaSkillsPanel from './compare/MetaSkillsPanel';
import DeckBuildingGuidePanel from './compare/DeckBuildingGuidePanel';
import PriorityTab from './compare/PriorityTab';
import { Panel } from './ui';

export { PriorityTab };

const DISTANCE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'Sprint', label: 'Sprint' },
  { id: 'Mile', label: 'Mile' },
  { id: 'Medium', label: 'Medium' },
  { id: 'Long', label: 'Long' },
];

const STYLE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'FrontRunner', label: 'Front Runner' },
  { id: 'PaceChaser', label: 'Pace Chaser' },
  { id: 'LateBloomer', label: 'Late Surger' },
  { id: 'EndRunner', label: 'End Closer' },
];

const GUIDE_CARDS = [
  {
    id: 'cards',
    orderLabel: 'Guia 1',
    title: 'Analisar & Comparar Cartas',
    badge: 'Análise Técnica',
    footerLeft: 'Duelo A vs B',
    footerRight: 'Skills & Eventos',
    scenarioAccent: 'scenario_unity_cup',
    stickerSrc: './assets/stickers/guide-cards.png?v=2',
  },
  {
    id: 'meta',
    orderLabel: 'Guia 2',
    title: 'Skills & Comparar Skills',
    badge: 'Ficha PT-BR',
    footerLeft: 'Duração & Efeitos',
    footerRight: 'Duelo Direto',
    scenarioAccent: 'scenario_grand_live',
    stickerSrc: './assets/stickers/guide-skills.png?v=2',
  },
  {
    id: 'tierlist',
    orderLabel: 'Guia 3',
    title: 'Tier List do Meta',
    badge: 'Ranking SS–B',
    footerLeft: 'Por Tier',
    footerRight: 'Filtro Corrida',
    scenarioAccent: 'scenario_grandmasters',
    stickerSrc: './assets/stickers/guide-tierlist.png?v=2',
  },
  {
    id: 'deck_guide',
    orderLabel: 'Guia 4',
    title: 'Como Montar Decks',
    badge: 'Estratégia Global',
    footerLeft: '6 Slots',
    footerRight: 'Proporções',
    scenarioAccent: 'scenario_mnt',
    stickerSrc: './assets/stickers/guide-decks.png?v=2',
  },
  {
    id: 'upgrades',
    orderLabel: 'Guia 5',
    title: 'Guia de Upgrades',
    badge: 'Inventário',
    footerLeft: 'Prioridades',
    footerRight: 'Umas & Cartas',
    scenarioAccent: 'scenario_ura',
    stickerSrc: './assets/stickers/guide-upgrades.png?v=2',
  },
];

export function CompareTab(props) {
  const {
    compareMode,
    setCompareMode,
    compareDistance,
    setCompareDistance,
    compareStyle,
    setCompareStyle,
    upgradeGuide,
    onInspectUma,
    onEditCard,
    onOpenAddModal,
    onInspectCardInCompare,
    onOpenSimulator,
  } = props;

  const pendingUpgradesCount =
    (upgradeGuide?.summary?.pendingUmaUpgradesCount || 0) +
    (upgradeGuide?.summary?.pendingCardLevelCount || 0);

  const showRaceFilters =
    compareMode === 'cards' || compareMode === 'meta' || compareMode === 'tierlist';

  return (
    <div className="space-y-6 min-w-0">
      {/* SELETOR VISUAL DE GUIAS COM STICKERS OFICIAIS */}
      <Panel accent="turf" className="p-3.5 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-extrabold text-ink">Guias</h2>
          <p className="text-ink-secondary text-sm">
            Analise e compare cartas com detalhes completos, consulte todas as skills em PT-BR,
            explore a Tier List do meta, aprenda como montar decks e priorize seus upgrades.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Seções de Guias"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
        >
          {GUIDE_CARDS.map((card) => {
            const isSelected = compareMode === card.id;
            const badgeText =
              card.id === 'upgrades' && pendingUpgradesCount > 0
                ? `${pendingUpgradesCount} pendentes`
                : card.badge;

            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-scenario={card.scenarioAccent}
                onClick={() => setCompareMode(card.id)}
                className={`group text-left rounded-card border border-b-[3px] overflow-hidden transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-surface border-scn-accent shadow-paper-pressed'
                    : 'bg-subsurface border-line hover:border-line-strong hover:bg-surface'
                }`}
              >
                <div className="relative isolate w-full aspect-[4/3] overflow-hidden bg-subsurface flex items-center justify-center p-2.5">
                  <img
                    src={card.stickerSrc}
                    alt={card.title}
                    loading="lazy"
                    decoding="async"
                    className={`relative z-0 w-full h-full object-contain transition-transform duration-200 ${
                      isSelected ? 'scale-105' : 'group-hover:scale-105'
                    }`}
                  />
                  <div
                    className="absolute inset-0 z-10 uma-scrim pointer-events-none"
                    aria-hidden="true"
                  />
                  <span className="absolute left-2 bottom-2 z-20 pointer-events-none text-2xs font-black px-2 py-0.5 rounded-chip bg-scrim-pill text-scrim-ink border border-scrim-ink/25">
                    {badgeText}
                  </span>
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                  <div className="space-y-0.5">
                    <span className="text-2xs font-bold text-ink-muted block truncate">
                      {card.orderLabel}
                    </span>
                    <div className="text-sm font-display font-extrabold text-ink leading-tight">
                      {card.title}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line flex items-center justify-between text-2xs font-bold text-ink-secondary">
                    <span>{card.footerLeft}</span>
                    <span className="tracen-scenario-link">{card.footerRight}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {showRaceFilters && (
        <Panel accent="none" className="p-3 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-2xs font-extrabold text-ink-muted uppercase tracking-wider mr-1">
                Distância:
              </span>
              {DISTANCE_FILTERS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={compareDistance === opt.id}
                  onClick={() => setCompareDistance(opt.id)}
                  className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                    compareDistance === opt.id
                      ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                      : 'bg-surface border-line text-ink-secondary hover:border-turf'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(compareDistance !== 'ALL' || compareStyle !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setCompareDistance('ALL');
                  setCompareStyle('ALL');
                }}
                className="text-2xs font-bold text-sakura hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-2xs font-extrabold text-ink-muted uppercase tracking-wider mr-1">
              Estratégia:
            </span>
            {STYLE_FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={compareStyle === opt.id}
                onClick={() => setCompareStyle(opt.id)}
                className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                  compareStyle === opt.id
                    ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
                    : 'bg-surface border-line text-ink-secondary hover:border-turf'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Panel>
      )}

      {compareMode === 'upgrades' ? (
        <PriorityTab
          embedded
          upgradeGuide={upgradeGuide}
          onInspectUma={onInspectUma}
          onEditCard={onEditCard}
          onOpenAddModal={onOpenAddModal}
          onInspectCardInCompare={onInspectCardInCompare}
        />
      ) : compareMode === 'deck_guide' ? (
        <DeckBuildingGuidePanel onOpenSimulator={onOpenSimulator} />
      ) : compareMode === 'tierlist' ? (
        <MetaSkillsPanel {...props} viewMode="tierlist" />
      ) : compareMode === 'cards' ? (
        <CompareCardsPanel {...props} />
      ) : (
        <MetaSkillsPanel {...props} viewMode="skills" />
      )}
    </div>
  );
}

export default CompareTab;
