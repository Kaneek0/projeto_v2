import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Trophy,
  AlertCircle,
  ArrowLeftRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
  Sparkles,
  Plus,
  Search,
  Trash2,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon, SupportCardStatsStrip } from '../GameVisuals';
import { formatUncapLabel, getSupportCardLevel } from '../gameVisualHelpers';
import { evaluateCardGoldSkillsForBuild } from '../../engine/SkillRecommender';
import { cardConflictsWithUsedChars, markCardCharsUsed } from '../../engine/cardScoring';
import SectionDrawer from '../SectionDrawer';
import { Button, Panel, Pennant, formatStatLabel } from '../ui';

const SWAP_TYPE_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'Speed', label: 'Speed' },
  { id: 'Stamina', label: 'Stamina' },
  { id: 'Power', label: 'Power' },
  { id: 'Guts', label: 'Guts' },
  { id: 'Wisdom', label: 'Wit' },
  { id: 'Friend', label: 'Pal' },
  { id: 'Group', label: 'Group' },
];

export default function BuildDeckWorkspace({
  repo,
  buildParams,
  targetMaster,
  activeScenario,
  decks,
  activeDeck,
  sixDeckSlots,
  displayedTotalTraining,
  displayedTotalSynergy,
  displayedLinkBonus = 0,
  displayedMetaBonus = 0,
  displayedDeckScore,
  displayedPortfolio,
  hasSlotOverrides,
  activeDeckCardIdSet,
  expandedSwapSlot,
  setExpandedSwapSlot,
  handleSwapSlotCard,
  handleResetSlotCard,
  handleResetAllSlots,
  metaReferenceDeck,
  metaComparison,
  isManualMode = false,
  onAutoRecommend = null,
  onClearDeckToEmpty = null,
  allUsableOwnedCards = null,
  allUsableRentalCards = null,
  ratioPresets = null,
  selectedPresetId = null,
  onSelectRatioPreset = null,
}) {
  const [swapSearch, setSwapSearch] = useState('');
  const [swapTypeFilter, setSwapTypeFilter] = useState('ALL');
  const [isRatioPanelOpen, setIsRatioPanelOpen] = useState(false);
  const swapTitleRef = useRef(null);
  const swapTriggerRefs = useRef({});
  const prevOpenSlotRef = useRef(null);
  const returnFocusSlotRef = useRef(null);

  const hasFullPools = Array.isArray(allUsableOwnedCards) || Array.isArray(allUsableRentalCards);
  const hasAnyCardInDeck = sixDeckSlots.some((s) => !s.isEmpty);

  const getAllAlternativesForSlot = (slot) => {
    if (!slot) return [];
    const basePool = hasFullPools
      ? slot.isRental
        ? allUsableRentalCards || []
        : allUsableOwnedCards || []
      : slot.alternatives || [];

    if (!hasFullPools) return basePool;

    const otherCharKeys = new Set();
    sixDeckSlots.forEach((other) => {
      if (other.isEmpty || other.bayNumber === slot.bayNumber) return;
      const m = repo.getSupportCard(other.cardId);
      if (m) markCardCharsUsed(m, otherCharKeys);
    });

    return basePool.filter((cand) => {
      if (!slot.isEmpty && cand.cardId === slot.cardId) return true;
      const candMaster = repo.getSupportCard(cand.cardId);
      if (!candMaster) return false;
      const inOtherBay = sixDeckSlots.some(
        (other) => !other.isEmpty && other.bayNumber !== slot.bayNumber && other.cardId === cand.cardId
      );
      if (inOtherBay) return true;
      return !cardConflictsWithUsedChars(candMaster, otherCharKeys);
    });
  };

  const openSwapSlot = useMemo(
    () =>
      expandedSwapSlot !== null
        ? sixDeckSlots.find((s) => {
            const slotIdx = s.sourceIndex ?? s.bayNumber - 1;
            if (slotIdx !== expandedSwapSlot) return false;
            if (hasFullPools) {
              const pool = s.isRental ? allUsableRentalCards || [] : allUsableOwnedCards || [];
              return pool.length > 0;
            }
            return !s.isEmpty && (s.alternatives?.length || 0) > 0;
          }) || null
        : null,
    [expandedSwapSlot, sixDeckSlots, hasFullPools, allUsableOwnedCards, allUsableRentalCards]
  );
  const activeSwapSlotIndex = openSwapSlot
    ? (openSwapSlot.sourceIndex ?? openSwapSlot.bayNumber - 1)
    : null;

  useEffect(() => {
    if (activeSwapSlotIndex === null) return undefined;
    const handleDocumentKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      returnFocusSlotRef.current = activeSwapSlotIndex;
      setExpandedSwapSlot(null);
    };
    document.addEventListener('keydown', handleDocumentKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [activeSwapSlotIndex, setExpandedSwapSlot]);

  useEffect(() => {
    const prevSlot = prevOpenSlotRef.current;
    prevOpenSlotRef.current = activeSwapSlotIndex;

    if (activeSwapSlotIndex !== null && prevSlot !== activeSwapSlotIndex) {
      returnFocusSlotRef.current = null;
      setSwapSearch('');
      setSwapTypeFilter('ALL');
      swapTitleRef.current?.focus();
      return;
    }

    if (
      activeSwapSlotIndex === null &&
      prevSlot !== null &&
      returnFocusSlotRef.current !== null
    ) {
      const targetSlot = returnFocusSlotRef.current;
      returnFocusSlotRef.current = null;
      swapTriggerRefs.current[targetSlot]?.focus();
    }
  }, [activeSwapSlotIndex]);

  const handleCloseSwapPanel = (slotIdx) => {
    returnFocusSlotRef.current = slotIdx;
    setExpandedSwapSlot(null);
  };

  const handleUseAlternative = (slotIdx, alt) => {
    returnFocusSlotRef.current = slotIdx;
    handleSwapSlotCard(slotIdx, alt);
  };

  const renderCardGoldLine = (cardMaster, itemGoldSummary) => {
    const goldSummary =
      itemGoldSummary ||
      evaluateCardGoldSkillsForBuild(cardMaster, {
        distance: buildParams.distance,
        style: buildParams.style,
        surface: buildParams.surface,
        goalMode: buildParams.goalMode || 'career',
      });

    if (goldSummary?.bestCompatibleGold) {
      const g = goldSummary.bestCompatibleGold;
      return (
        <div
          title={g.reason}
          className={`rounded-control px-2.5 py-1.5 border text-2xs flex items-center justify-between gap-2 ${
            goldSummary.isGuaranteed
              ? 'bg-gold-bg border-gold-solid text-gold-text'
              : 'bg-stat-stamina-bg border-stat-stamina-text/40 text-stat-stamina-text'
          }`}
        >
          <span className="font-extrabold truncate">★ {g.skillName}</span>
          <span className="text-2xs font-bold shrink-0 opacity-90">
            {g.tier} · {goldSummary.isGuaranteed ? 'Garantida' : 'RNG'}
          </span>
        </div>
      );
    }

    if (goldSummary?.primaryGold) {
      const p = goldSummary.primaryGold;
      const scopeHint = p.stylesLabel !== 'Todas' ? p.stylesLabel : p.distancesLabel;
      return (
        <div className="rounded-control px-2.5 py-1.5 border border-line bg-surface text-2xs text-ink-muted flex items-center justify-between gap-2">
          <span className="font-semibold truncate">★ {p.skillName}</span>
          <span className="shrink-0 font-bold">Foco: {scopeHint}</span>
        </div>
      );
    }

    return (
      <div className="text-2xs text-ink-muted px-1">
        Sem Gold Skill de evento (foco em atributos/hints)
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {decks.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xs font-extrabold uppercase tracking-wide text-ink-muted">
                  Estrutura Recomendada
                </span>
                {activeDeck?.ratioSummary && (
                  <span className="text-2xs font-mono font-extrabold px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/40">
                    {activeDeck.ratioSummary}
                  </span>
                )}
              </div>
              <span className="text-2xs text-ink-secondary block">
                {isManualMode && !hasAnyCardInDeck
                  ? 'As 6 baias começam vazias: monte carta por carta ou clique em Recomendar Melhor Build.'
                  : isManualMode
                    ? `Montagem manual (${sixDeckSlots.filter((s) => !s.isEmpty).length}/6 baias · ${displayedDeckScore} pts)`
                    : activeDeck?.description || 'Melhor build calculada com base nas cartas do seu inventário.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {Array.isArray(ratioPresets) && ratioPresets.length > 0 && onSelectRatioPreset && (
                <Button
                  type="button"
                  variant={isRatioPanelOpen ? 'secondary' : 'tertiary'}
                  size="sm"
                  aria-expanded={isRatioPanelOpen}
                  onClick={() => setIsRatioPanelOpen((prev) => !prev)}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Estruturas ({ratioPresets.length})</span>
                </Button>
              )}
              {onAutoRecommend && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  data-testid="btn-auto-recommend-deck"
                  onClick={onAutoRecommend}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Recomendar Melhor Build</span>
                </Button>
              )}
              {onClearDeckToEmpty && (hasAnyCardInDeck || !isManualMode) && (
                <Button
                  type="button"
                  variant="tertiary"
                  size="sm"
                  data-testid="btn-clear-deck-slots"
                  onClick={onClearDeckToEmpty}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar Deck</span>
                </Button>
              )}
            </div>
          </div>

          {isRatioPanelOpen &&
            Array.isArray(ratioPresets) &&
            ratioPresets.length > 0 &&
            onSelectRatioPreset && (
              <div className="rounded-card border border-turf bg-surface p-3 sm:p-4 space-y-3 shadow-paper">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="text-sm font-extrabold text-ink flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-turf shrink-0" />
                      <span>Estruturas do Cenário — {activeScenario?.name || 'Global'}</span>
                    </h4>
                    <p className="text-xs text-ink-secondary">
                      {ratioPresets.length} proporções prontas · clique em Usar para montar o melhor
                      deck com as suas cartas nessa estrutura
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsRatioPanelOpen(false)}
                    aria-label="Fechar painel de estruturas"
                    title="Fechar painel de estruturas"
                    className="min-h-[40px] min-w-[40px] rounded-control bg-subsurface border border-line-strong hover:border-turf text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ratioPresets.map((preset) => {
                    const isActive = !isManualMode && selectedPresetId === preset.id;
                    const ratioEntries = Object.entries(preset.ratio || {}).filter(
                      ([, qty]) => Number(qty) > 0
                    );

                    return (
                      <div
                        key={preset.id}
                        className={`rounded-card border px-3 py-2 space-y-1.5 transition-colors ${
                          isActive
                            ? 'border-sky bg-surface'
                            : 'border-line bg-subsurface hover:border-line-strong'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0">
                          <span className="text-xs font-extrabold font-mono text-ink leading-snug">
                            {preset.label}
                          </span>
                          <span className="text-2xs font-bold text-ink-muted whitespace-nowrap shrink-0">
                            {preset.tag}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            {ratioEntries.map(([cardType, qty]) => (
                              <span
                                key={cardType}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-chip bg-surface border border-line text-2xs font-bold text-ink-secondary"
                              >
                                <SupportTypeIcon type={cardType} size="xs" />
                                <span className="font-mono tabular-nums">{qty}</span>
                              </span>
                            ))}
                          </div>

                          <div className="shrink-0">
                            {isActive ? (
                              <span className="px-2.5 py-1 rounded-pill border border-sky bg-sky-bg text-2xs font-extrabold text-sky whitespace-nowrap">
                                Atual
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectRatioPreset(preset.id);
                                  setIsRatioPanelOpen(false);
                                }}
                                className="px-3 py-1 rounded-pill bg-turf-solid text-turf-on hover:opacity-90 text-2xs font-extrabold transition-opacity whitespace-nowrap"
                              >
                                Usar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {!isManualMode && activeDeck && (
            <Panel
              variant="subpanel"
              className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-3 py-2"
            >
              <span className="font-bold text-ink min-w-0">{activeDeck.title}</span>
              <span className="font-bold text-turf font-mono tabular-nums break-words min-w-0">
                {activeDeck.ratioSummary} · {displayedDeckScore} pts (Treino{' '}
                {Math.round(displayedTotalTraining)} + Sinergia{' '}
                {Math.round(displayedTotalSynergy)}×0,9{' '}
                {(displayedPortfolio?.netAdjustment || 0) >= 0
                  ? `+ ${displayedPortfolio?.netAdjustment || 0}`
                  : `− ${Math.abs(displayedPortfolio?.netAdjustment || 0)}`}
                {displayedLinkBonus + displayedMetaBonus > 0
                  ? ` + Link/Meta ${displayedLinkBonus + displayedMetaBonus}`
                  : ''}
                )
              </span>
            </Panel>
          )}
        </div>
      )}

      {!isManualMode && hasSlotOverrides && (
        <div className="text-xs text-sky bg-sky-bg border border-sky rounded-control px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-medium">
          <span className="flex items-center gap-2">
            <ArrowLeftRight className="w-3.5 h-3.5 text-sky shrink-0" />
            <span>
              Deck personalizado ({displayedDeckScore} pts · auditoria e skills atualizadas).
            </span>
          </span>
          <button
            type="button"
            onClick={handleResetAllSlots}
            className="px-2.5 py-1 rounded-control bg-surface border border-sky text-sky text-2xs font-extrabold flex items-center gap-1 hover:bg-sky-bg"
          >
            <RotateCcw className="w-3 h-3" /> Restaurar deck
          </button>
        </div>
      )}

      {!isManualMode && activeDeck && activeDeck.ownedCardsUsed < 5 && (
        <div className="text-xs text-gold-text bg-gold-bg border border-gold-solid rounded-control px-3.5 py-2.5 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 text-gold-text shrink-0" />
          <span>
            Você possui {activeDeck.ownedCardsUsed} carta(s) elegível(is) para os 5 slots
            próprios.
            {activeDeck.excludedOwnCharCards?.length > 0 && (
              <>
                {' '}
                ({activeDeck.excludedOwnCharCards.join(', ')} ignorada por ser a própria{' '}
                {targetMaster.name}.)
              </>
            )}
          </span>
        </div>
      )}

      {/* DECK RECOMENDADO (SEMPRE 6 BAIAS: 5 PRÓPRIAS + 1 EMPRÉSTIMO) */}
      <div
        data-testid="build-deck-bays-grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 grid-flow-row-dense gap-3"
      >
        {sixDeckSlots.map((item) => {
          const bayNum = item.bayNumber;
          const srcIdx = item.sourceIndex ?? bayNum - 1;
          const alternatives = getAllAlternativesForSlot(item);
          const isSwapOpen = expandedSwapSlot === srcIdx;
          const mdColStartClass = (bayNum - 1) % 2 === 0 ? 'md:col-start-1' : 'md:col-start-2';
          const xlColStartClass =
            (bayNum - 1) % 3 === 0
              ? 'xl:col-start-1'
              : (bayNum - 1) % 3 === 1
                ? 'xl:col-start-2'
                : 'xl:col-start-3';

          const renderSwapDrawer = (baseSlotScore) => {
            if (!isSwapOpen || alternatives.length === 0) return null;
            const normQuery = swapSearch.trim().toLowerCase();
            const filteredAlts = alternatives.filter((alt) => {
              const altMaster = repo.getSupportCard(alt.cardId);
              if (!altMaster) return false;
              if (swapTypeFilter !== 'ALL' && altMaster.cardType !== swapTypeFilter) {
                return false;
              }
              if (normQuery) {
                const nameMatch = String(altMaster.name || '').toLowerCase().includes(normQuery);
                const titleMatch = String(altMaster.title || '').toLowerCase().includes(normQuery);
                const goldName = String(
                  alt.goldSummary?.bestCompatibleGold?.skillName || ''
                ).toLowerCase();
                if (!nameMatch && !titleMatch && !goldName.includes(normQuery)) return false;
              }
              return true;
            });

            return (
              <div
                id="swap-panel"
                data-testid={`deck-swap-drawer-${bayNum}`}
                className="col-span-full min-w-0"
              >
                <div
                  aria-hidden="true"
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pointer-events-none -mb-[1px]"
                >
                  <div className={`${mdColStartClass} ${xlColStartClass} flex pl-9`}>
                    <svg
                      width="18"
                      height="9"
                      viewBox="0 0 18 9"
                      className="text-turf-solid fill-current"
                    >
                      <path d="M9 0L18 9H0L9 0Z" />
                    </svg>
                  </div>
                </div>

                <div className="rounded-card border border-turf bg-surface p-3 sm:p-4 space-y-3 shadow-paper">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h4
                        ref={swapTitleRef}
                        tabIndex={-1}
                        className="text-sm font-extrabold text-ink focus:outline-none"
                      >
                        {item.isEmpty
                          ? `Escolher carta para a Baia ${bayNum}`
                          : `Trocar carta da Baia ${bayNum}`}
                      </h4>
                      <p className="text-xs text-ink-secondary">
                        {item.isRental
                          ? `Todas as cartas de empréstimo utilizáveis (MLB · ${filteredAlts.length})`
                          : `Todas as cartas utilizáveis do inventário (${filteredAlts.length})`}
                        {!item.isEmpty && ' · diferença em relação à carta atual'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCloseSwapPanel(srcIdx)}
                      aria-label="Fechar painel de troca"
                      title="Fechar painel de troca"
                      className="min-h-[40px] min-w-[40px] rounded-control bg-subsurface border border-line-strong hover:border-turf text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {alternatives.length > 4 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={swapSearch}
                          onChange={(e) => setSwapSearch(e.target.value)}
                          placeholder="Buscar carta ou Gold Skill..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-control bg-subsurface border border-line text-xs text-ink placeholder:text-ink-muted focus:border-turf focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {SWAP_TYPE_FILTERS.map((tf) => (
                          <button
                            key={tf.id}
                            type="button"
                            onClick={() => setSwapTypeFilter(tf.id)}
                            className={`px-2 py-1 rounded-control text-2xs font-bold border transition-colors ${
                              swapTypeFilter === tf.id
                                ? 'bg-turf-solid text-turf-on border-turf'
                                : 'bg-subsurface border-line text-ink-secondary hover:border-turf'
                            }`}
                          >
                            {tf.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredAlts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-ink-muted">
                      Nenhuma carta encontrada com este filtro.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {filteredAlts.map((alt) => {
                        const altMaster = repo.getSupportCard(alt.cardId);
                        if (!altMaster) return null;
                        const isCurrentInSlot = !item.isEmpty && item.cardId === alt.cardId;
                        const otherSlot = !isCurrentInSlot
                          ? sixDeckSlots.find(
                              (s) =>
                                !s.isEmpty &&
                                s.cardId === alt.cardId &&
                                s.bayNumber !== bayNum
                            )
                          : null;
                        const isUsedInOtherSlot =
                          Boolean(otherSlot) ||
                          (!isCurrentInSlot && activeDeckCardIdSet.has(alt.cardId));
                        const delta = (alt.trainingScore || 0) - baseSlotScore;
                        const deltaText = item.isEmpty
                          ? `${alt.trainingScore || 0} pts treino`
                          : delta > 0
                            ? `+${delta} pts vs atual`
                            : delta < 0
                              ? `−${Math.abs(delta)} pts vs atual`
                              : '0 pts vs atual';
                        const lbLabel = formatUncapLabel(alt.uncapLevel);
                        const { level: altLevel } = getSupportCardLevel(
                          altMaster.rarity || 'SR',
                          alt.uncapLevel,
                          alt.cardLevel
                        );
                        const altGold = alt.goldSummary?.bestCompatibleGold?.skillName || null;

                        return (
                          <div
                            key={alt.cardId}
                            className="rounded-card border border-line bg-subsurface p-2.5 sm:p-3 flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center min-[360px]:justify-between min-[360px]:gap-2.5"
                          >
                            <div className="flex items-start gap-2.5 min-w-0 w-full min-[360px]:flex-1">
                              <SupportCardThumb
                                master={altMaster}
                                size="xs"
                                uncapLevel={alt.uncapLevel}
                                cardLevel={alt.cardLevel}
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div
                                  className="text-xs font-extrabold text-ink leading-snug line-clamp-2 break-words"
                                  title={altMaster.name}
                                >
                                  {altMaster.name}
                                  {activeScenario?.linkCardId === alt.cardId && (
                                    <span className="ml-1.5 text-2xs text-gold-text font-black">
                                      LINK
                                    </span>
                                  )}
                                </div>
                                <div className="text-2xs text-ink-secondary break-words">
                                  {altMaster.rarity} {lbLabel} Lv{altLevel} ·{' '}
                                  {formatStatLabel(altMaster.cardType)}
                                  {otherSlot
                                    ? ` · já na baia ${otherSlot.bayNumber}`
                                    : altGold
                                      ? ` · ★ ${altGold}`
                                      : ''}
                                </div>
                                <div
                                  className={`text-2xs font-semibold font-mono tabular-nums ${
                                    item.isEmpty || delta > 0 ? 'text-turf' : 'text-ink-secondary'
                                  }`}
                                >
                                  {deltaText}
                                </div>
                              </div>
                            </div>

                            <div className="w-full min-[360px]:w-auto min-[360px]:shrink-0 flex justify-end border-t border-line pt-2 min-[360px]:border-t-0 min-[360px]:pt-0">
                              {isCurrentInSlot ? (
                                <span className="px-2.5 py-1 rounded-pill border border-sky bg-sky-bg text-2xs font-extrabold text-sky whitespace-nowrap">
                                  Atual
                                </span>
                              ) : isUsedInOtherSlot ? (
                                <span className="px-2.5 py-1 rounded-pill border border-line-strong bg-surface text-2xs font-bold text-ink-muted text-center leading-tight whitespace-nowrap">
                                  {otherSlot ? `Na baia ${otherSlot.bayNumber}` : 'Em uso'}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleUseAlternative(srcIdx, alt)}
                                  className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-pill bg-turf-solid text-turf-on hover:opacity-90 text-xs font-extrabold transition-opacity whitespace-nowrap"
                                >
                                  Usar
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          };

          if (item.isEmpty) {
            const canPickManual = isManualMode && alternatives.length > 0;
            return (
              <React.Fragment key={`slot-empty-${bayNum}`}>
                <div
                  data-testid={`deck-slot-empty-${bayNum}`}
                  className={`relative p-3.5 rounded-card border flex flex-col gap-2.5 justify-between min-h-[168px] transition-colors ${
                    isSwapOpen
                      ? 'border-2 border-turf bg-surface shadow-paper'
                      : 'border-dashed border-line-strong bg-subsurface/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-2xs font-bold border-b border-line pb-2">
                    <span className="text-ink-muted flex items-center gap-1.5">
                      <span
                        aria-label={`Baia ${bayNum}`}
                        className={`w-7 h-7 rounded-pill border-2 flex items-center justify-center font-mono text-xs font-extrabold leading-none shrink-0 ${
                          item.isRental
                            ? 'border-sakura/60 bg-sakura-bg/40 text-sakura'
                            : 'border-dashed border-line-strong bg-surface text-ink-muted'
                        }`}
                      >
                        {bayNum}
                      </span>
                      <span className="font-mono uppercase tracking-wider text-ink-muted whitespace-nowrap">
                        BAIA {bayNum}
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-chip font-mono font-extrabold whitespace-nowrap ${
                        item.isRental
                          ? 'bg-sakura-bg text-sakura'
                          : 'bg-surface border border-line text-ink-muted'
                      }`}
                    >
                      {item.isRental ? 'EMPRÉSTIMO' : 'VAZIO'}
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-3 px-2 gap-2">
                    <span className="text-xs font-bold text-ink-secondary">
                      {canPickManual
                        ? item.isRental
                          ? 'Escolha a carta de empréstimo (MLB)'
                          : 'Slot próprio vazio'
                        : item.isRental
                          ? 'Nenhuma carta de empréstimo disponível'
                          : 'Slot próprio sem carta elegível'}
                    </span>
                    {canPickManual ? (
                      <button
                        ref={(el) => {
                          if (el) {
                            swapTriggerRefs.current[srcIdx] = el;
                          } else {
                            delete swapTriggerRefs.current[srcIdx];
                          }
                        }}
                        type="button"
                        aria-expanded={isSwapOpen}
                        aria-controls={isSwapOpen ? 'swap-panel' : undefined}
                        aria-label={`Escolher carta para a Baia ${bayNum}`}
                        onClick={() => {
                          if (isSwapOpen) {
                            handleCloseSwapPanel(srcIdx);
                          } else {
                            setExpandedSwapSlot(srcIdx);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-pill border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                          isSwapOpen
                            ? 'bg-turf-solid text-turf-on border-turf'
                            : 'bg-surface border-line-strong text-ink hover:border-turf hover:text-turf'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{item.isRental ? 'Escolher Empréstimo' : 'Escolher Carta'}</span>
                      </button>
                    ) : (
                      <span className="text-2xs text-ink-muted">
                        {item.isRental
                          ? 'Verifique o catálogo de cartas de suporte.'
                          : 'Adicione mais cartas no Inventário para completar as 5 baias próprias.'}
                      </span>
                    )}
                  </div>
                </div>
                {renderSwapDrawer(0)}
              </React.Fragment>
            );
          }

          const cardMaster = repo.getSupportCard(item.cardId);
          const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
          const cardStats =
            item.cardStats ||
            cardMaster?.effectsByLB?.[lbKey] ||
            cardMaster?.effectsByLB?.['4'] ||
            {};
          const baseSlotScore = item.originalTrainingScore ?? item.trainingScore ?? 0;

          return (
            <React.Fragment key={`slot-${bayNum}`}>
              <div
                className={`relative p-3.5 rounded-card flex flex-col gap-2.5 transition-colors ${
                  isSwapOpen
                    ? 'bg-surface border-2 border-turf shadow-paper'
                    : item.isRental
                      ? 'bg-surface border border-b-[3px] border-sakura/60 shadow-paper-pressed'
                      : item.isSwapped
                        ? 'bg-sky-bg/35 border border-b-[3px] border-sky'
                        : 'bg-subsurface border border-b-[3px] border-line hover:border-line-strong'
                }`}
              >
                {/* Cabeçalho de Baia de Largada com número de peito circular */}
                <div className="flex items-center justify-between gap-1.5 min-h-[28px] text-2xs font-bold border-b border-line pb-2">
                  <span className="text-ink-secondary flex items-center gap-1.5 shrink-0">
                    <span
                      aria-label={`Baia ${bayNum}`}
                      className={`w-6 h-6 rounded-pill border-2 flex items-center justify-center font-mono text-2xs font-extrabold leading-none shrink-0 ${
                        isSwapOpen
                          ? 'bg-turf-bg text-turf border-turf'
                          : item.isRental
                            ? 'bg-sakura-solid text-sakura-on border-sakura-solid'
                            : activeScenario?.linkCardId === item.cardId
                              ? 'bg-scn-accent text-scn-accent-on border-scn-accent'
                              : 'bg-surface text-ink border-line-strong'
                      }`}
                    >
                      {bayNum}
                    </span>
                    <span className="font-mono uppercase tracking-normal text-ink-muted whitespace-nowrap">
                      BAIA {bayNum}
                    </span>
                  </span>

                  <div className="flex items-center gap-1 shrink-0 ml-auto">
                    {item.isRental ? (
                      <span
                        title={`Carta de Empréstimo · MLB Lv${getSupportCardLevel(cardMaster?.rarity || 'SSR', 4, null).level}`}
                        className="px-1.5 py-0.5 rounded-chip bg-sakura-bg text-sakura font-mono font-extrabold whitespace-nowrap"
                      >
                        EMPRÉSTIMO
                      </span>
                    ) : (
                      <span
                        title="Limit Break e Nível do seu inventário"
                        className={`px-1.5 py-0.5 rounded-chip font-mono font-extrabold whitespace-nowrap ${
                          item.uncapLevel === 4
                            ? 'bg-gold-bg text-gold-text'
                            : 'bg-sky-bg text-sky'
                        }`}
                      >
                        {(() => {
                          const { level } = getSupportCardLevel(
                            cardMaster?.rarity || 'SR',
                            item.uncapLevel,
                            item.cardLevel
                          );
                          return `${formatUncapLabel(item.uncapLevel)} Lv${level}`;
                        })()}
                      </span>
                    )}
                    {(item.isSwapped || isManualMode) && (
                      <button
                        type="button"
                        onClick={() => handleResetSlotCard(srcIdx)}
                        title={isManualMode ? 'Remover carta desta baia' : 'Voltar para a carta original'}
                        aria-label={
                          isManualMode
                            ? `Remover carta da Baia ${bayNum}`
                            : `Voltar carta original na Baia ${bayNum}`
                        }
                        className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 sm:p-1 rounded-chip bg-surface border border-line text-sky hover:border-sky inline-flex items-center justify-center"
                      >
                        {isManualMode ? <X className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                      </button>
                    )}
                    {alternatives.length > 0 && (
                      <button
                        ref={(el) => {
                          if (el) {
                            swapTriggerRefs.current[srcIdx] = el;
                          } else {
                            delete swapTriggerRefs.current[srcIdx];
                          }
                        }}
                        type="button"
                        aria-expanded={isSwapOpen}
                        aria-controls={isSwapOpen ? 'swap-panel' : undefined}
                        aria-label={`${isSwapOpen ? 'Fechar' : 'Abrir'} troca de carta na Baia ${bayNum}`}
                        onClick={() => {
                          if (isSwapOpen) {
                            handleCloseSwapPanel(srcIdx);
                          } else {
                            setExpandedSwapSlot(srcIdx);
                          }
                        }}
                        className={`min-h-[40px] sm:min-h-0 px-2.5 sm:px-2.5 py-1.5 sm:py-0.5 rounded-pill border flex items-center gap-1 transition-colors ${
                          isSwapOpen
                            ? 'bg-turf-bg border-turf text-turf font-extrabold'
                            : 'bg-surface border-line-strong text-ink hover:border-turf'
                        }`}
                      >
                        <span>Trocar</span>
                        {isSwapOpen ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 items-center">
                  <SupportCardThumb
                    master={cardMaster}
                    size="sm"
                    uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                    cardLevel={item.cardLevel}
                  />
                  <div className="min-w-0 flex-1">
                    {cardMaster?.title && (
                      <div className="text-2xs text-sakura font-semibold truncate">
                        [{cardMaster.title}]
                      </div>
                    )}
                    <div
                      className="font-extrabold text-sm text-ink truncate"
                      title={cardMaster?.name || item.cardId}
                    >
                      {cardMaster?.name || item.cardId}
                    </div>
                    <div className="text-2xs text-ink-secondary mt-1 flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 min-w-0 flex-wrap">
                        {cardMaster?.rarity && <Pennant rarity={cardMaster.rarity} size="xs" />}
                        {item.isRental && (
                          <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text font-mono font-extrabold whitespace-nowrap">
                            Lv{getSupportCardLevel(cardMaster?.rarity || 'SSR', 4, null).level}
                          </span>
                        )}
                        {activeScenario?.linkCardId === item.cardId && (
                          <span className="px-1.5 py-0.5 rounded-chip bg-scn-accent-bg tracen-scenario-link font-black whitespace-nowrap">
                            LINK
                          </span>
                        )}
                        {item.isSwapped && (
                          <span className="px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky font-black whitespace-nowrap">
                            ALT
                          </span>
                        )}
                        {cardMaster?.cardType && (
                          <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                        )}
                        <span className="truncate font-semibold">
                          {formatStatLabel(cardMaster?.cardType)}
                        </span>
                      </span>
                      {item.trainingScore > 0 && (
                        <span className="text-2xs font-mono font-extrabold text-gold-text tabular-nums shrink-0">
                          {item.trainingScore} pts
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* GOLD SKILL DA CARTA EM DESTAQUE */}
                {renderCardGoldLine(cardMaster, item.goldSummary)}

                {/* HINTS COMPATÍVEIS */}
                {(() => {
                  const goldName = item.goldSummary?.bestCompatibleGold?.skillName;
                  const hintDetails =
                    item.matchedHintDetails && item.matchedHintDetails.length > 0
                      ? item.matchedHintDetails.filter((d) => d.skillName !== goldName)
                      : (item.matchedHints || [])
                          .filter((h) => h !== goldName)
                          .map((h) => ({ skillName: h, isDebuff: false }));
                  return hintDetails.length > 0 ? (
                    <div className="text-2xs text-ink-secondary line-clamp-2 break-words flex flex-wrap items-center gap-1">
                      <span className="font-bold text-ink-muted">Hints:</span>
                      {hintDetails.slice(0, 3).map((d, hIdx) => (
                        <span key={`${d.skillName}-${hIdx}`} className="inline-flex items-center gap-1">
                          {hIdx > 0 && <span aria-hidden="true">·</span>}
                          <span>{d.skillName}</span>
                          {d.isDebuff && (
                            <span className="px-1 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura font-black">
                              Debuff
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  ) : null;
                })()}

                <SupportCardStatsStrip
                  master={cardMaster}
                  stats={cardStats}
                  uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : 0)}
                  variant="chips"
                  className="pt-1.5 border-t border-line mt-auto"
                />
              </div>

              {/* GAVETA DE TROCA EM LARGURA TOTAL ABAIXO DA FILEIRA */}
              {renderSwapDrawer(baseSlotScore)}
            </React.Fragment>
          );
        })}
      </div>

      {/* ANÁLISE DO DECK (EXIBIDA QUANDO HÁ CARTAS MONTADAS) */}
      {hasAnyCardInDeck && activeDeck?.explanation && (() => {
        const filledCards = sixDeckSlots.filter((s) => !s.isEmpty);
        const totalRaceBonus = filledCards.reduce(
          (acc, c) => acc + (Number(c.cardStats?.raceBonus) || 0),
          0
        );
        const mlbCount = filledCards.filter(
          (c) => c.isRental || Number(c.uncapLevel) >= 4
        ).length;
        const hasLinkCard = Boolean(
          activeScenario?.linkCardId &&
            filledCards.some((c) => c.cardId === activeScenario.linkCardId)
        );
        const linkCardName = activeScenario?.linkCardId
          ? repo.getSupportCard(activeScenario.linkCardId)?.name
          : null;

        const compatibleGolds = [];
        const seenGolds = new Set();
        filledCards.forEach((c) => {
          const g = c.goldSummary?.bestCompatibleGold;
          if (g?.skillName && !seenGolds.has(g.skillName)) {
            seenGolds.add(g.skillName);
            compatibleGolds.push({
              name: g.skillName,
              guaranteed: Boolean(c.goldSummary?.isGuaranteed),
              tier: g.tier,
            });
          }
        });

        const statCounts = {};
        filledCards.forEach((c) => {
          const t = repo.getSupportCard(c.cardId)?.cardType;
          if (t) statCounts[t] = (statCounts[t] || 0) + 1;
        });

        const matchedGrowths = Object.entries(targetMaster?.statGains || {})
          .filter(([stat, gain]) => Number(gain) >= 10 && (statCounts[stat] || 0) > 0)
          .map(([stat, gain]) => `+${gain}% ${formatStatLabel(stat)}`);

        const metaPct =
          metaReferenceDeck?.deckScore > 0
            ? Math.round((displayedDeckScore / metaReferenceDeck.deckScore) * 100)
            : null;

        const strengths = [];
        if (hasLinkCard && linkCardName) {
          strengths.push(
            `Inclui a carta Link ${linkCardName}, potencializando a mecânica exclusiva de ${activeScenario?.name || 'cenário'} e a economia de energia.`
          );
        }
        if (displayedTotalTraining > 0) {
          const avgTrain = Math.round(displayedTotalTraining / Math.max(1, filledCards.length));
          strengths.push(
            `Rendimento sólido de treino (${Math.round(displayedTotalTraining)} pts totais · média de ${avgTrain} pts/carta, com ${mlbCount}/${filledCards.length} no MLB).`
          );
        }
        if (compatibleGolds.length > 0) {
          const guaranteedCount = compatibleGolds.filter((g) => g.guaranteed).length;
          const preview = compatibleGolds
            .slice(0, 3)
            .map((g) => g.name)
            .join(', ');
          strengths.push(
            `Entrega ${compatibleGolds.length} Gold Skill${compatibleGolds.length === 1 ? '' : 's'} compatível${compatibleGolds.length === 1 ? '' : 'is'} com ${buildParams.distance} (${guaranteedCount} garantida${guaranteedCount === 1 ? '' : 's'}): ${preview}${compatibleGolds.length > 3 ? ` e +${compatibleGolds.length - 3}` : ''}.`
          );
        }
        if (matchedGrowths.length > 0 && targetMaster?.name) {
          strengths.push(
            `Aproveita diretamente os bônus nativos de crescimento de ${targetMaster.name} (${matchedGrowths.join(', ')}).`
          );
        }
        if (totalRaceBonus >= 35) {
          strengths.push(
            `Soma ${totalRaceBonus}% de Race Bonus no deck${activeScenario?.id === 'scenario_mnt' && totalRaceBonus >= 50 ? ' (atinge a meta de 50%+ no MNT!)' : ', garantindo ótimo retorno de status e Skill Points após corridas'}.`
          );
        }
        const coveredRoles = displayedPortfolio?.covered || [];
        if (coveredRoles.length > 0) {
          strengths.push(
            `Cobre os papéis essenciais da corrida: ${coveredRoles.join(', ')}.`
          );
        }
        if (metaPct !== null && metaPct >= 85) {
          strengths.push(
            `Forte aderência ao meta Global: atinge ${metaPct}% da pontuação do deck de referência MLB.`
          );
        }

        const cautions = [];
        const missingRoles = displayedPortfolio?.missing || [];
        if (missingRoles.length > 0) {
          cautions.push(
            `Papel(is) em falta para este perfil de corrida: ${missingRoles.join(', ')}.`
          );
        }
        if (
          !hasLinkCard &&
          linkCardName &&
          ['scenario_grandmasters', 'scenario_grand_live', 'scenario_unity_cup'].includes(
            activeScenario?.id
          )
        ) {
          cautions.push(
            `Sem a carta Link ${linkCardName} — você perde parte do bônus mecânico de ${activeScenario?.name}.`
          );
        }
        if (activeScenario?.id === 'scenario_mnt' && totalRaceBonus < 50) {
          cautions.push(
            `Race Bonus atual em ${totalRaceBonus}% (no Make a New Track o ideal é alcançar 50%+).`
          );
        }
        const dupPenalty =
          displayedPortfolio?.duplicatePenalty ?? activeDeck.explanation.breakdown.duplicatePenalty;
        if (dupPenalty < 0) {
          cautions.push(
            `Há sobreposição de skills entre cartas (${dupPenalty} pts); vale conferir se alguma troca amplia o leque de hints.`
          );
        }

        return (
          <SectionDrawer
            variant="inline"
            defaultOpen={false}
            title="Análise do Deck — Por que este deck é bom"
            subtitle="Pontos fortes, sinergia com a corredora, Gold Skills, Race Bonus e pontos de atenção"
            summary={`${displayedDeckScore} pts · ${compatibleGolds.length} Golds · ${totalRaceBonus}% Race Bonus`}
            accentClass="text-sky"
          >
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-2xs">
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Treino</div>
                  <div className="font-black text-ink tabular-nums">
                    {Math.round(displayedTotalTraining)}
                  </div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Sinergia (×0,9)</div>
                  <div className="font-black text-turf tabular-nums">
                    {Math.round(displayedTotalSynergy * 0.9)}
                  </div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Cobertura</div>
                  <div className="font-black text-turf tabular-nums">
                    +{displayedPortfolio?.coverageScore ?? activeDeck.explanation.breakdown.coverage}
                  </div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Race Bonus</div>
                  <div className="font-black text-sky tabular-nums">{totalRaceBonus}%</div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Bônus Link / Meta</div>
                  <div className="font-black text-gold-text tabular-nums">
                    +{displayedLinkBonus + displayedMetaBonus}
                  </div>
                </Panel>
                <Panel variant="subpanel" className="p-2.5">
                  <div className="text-ink-muted font-bold">Recovery / Debuff</div>
                  <div className="font-black text-gold-text tabular-nums">
                    {displayedPortfolio?.roleCounts?.['Recuperação'] ??
                      activeDeck.explanation.breakdown.recovery}{' '}
                    /{' '}
                    {displayedPortfolio?.roleCounts?.['Tática / Debuff'] ??
                      activeDeck.explanation.breakdown.debuff}
                  </div>
                </Panel>
              </div>

              <div
                className={`grid grid-cols-1 ${cautions.length > 0 ? 'lg:grid-cols-2' : ''} gap-3`}
              >
                <div className="rounded-control border border-turf/40 bg-turf-bg/50 p-3 space-y-2">
                  <div className="text-2xs font-extrabold uppercase tracking-wide text-turf flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Por que este deck funciona bem</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                    {strengths.map((reason, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2">
                        <span className="text-turf font-black mt-0.5 shrink-0">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {cautions.length > 0 && (
                  <div className="rounded-control border border-gold-solid/40 bg-gold-bg/50 p-3 space-y-2">
                    <div className="text-2xs font-extrabold uppercase tracking-wide text-gold-text flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pontos de atenção</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                      {cautions.map((note, nIdx) => (
                        <li key={nIdx} className="flex items-start gap-2">
                          <span className="text-gold-text font-black mt-0.5 shrink-0">•</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </SectionDrawer>
        );
      })()}

      {/* BANDEJA UNIFICADA: REFERÊNCIA DO META & LACUNAS (6 SLOTS MLB) */}
      {metaReferenceDeck && (
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          icon={<Trophy className="w-4 h-4 text-gold-text" />}
          title={`Referência do Meta & Lacunas (${metaComparison?.sourceLabel || metaReferenceDeck.sourceLabel || 'Referência ideal do app'})`}
          subtitle="6 slots MLB de referência, o que você já possui no inventário e papéis/skills em falta"
          summary={`${metaReferenceDeck.ratioSummary} · ${metaReferenceDeck.deckScore} pts · ${metaReferenceDeck.ownedCount}/6 no inventário`}
          accentClass="text-gold-text"
        >
          <div className="space-y-3">
            <Panel
              variant="subpanel"
              className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-gold-text">
                  {(metaComparison?.sourceLabel || metaReferenceDeck.sourceLabel || 'REFERÊNCIA IDEAL DO APP').toUpperCase()}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-ink">{metaReferenceDeck.title}</span>
                <span className="text-ink-secondary">({metaReferenceDeck.ratioSummary})</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-bold font-mono tabular-nums">
                <span className="text-gold-text">Meta: {metaReferenceDeck.deckScore} pts</span>
                {hasAnyCardInDeck && (
                  <span className="text-turf">
                    Seu Deck: {displayedDeckScore} pts (
                    {metaReferenceDeck.deckScore > 0
                      ? Math.round((displayedDeckScore / metaReferenceDeck.deckScore) * 100)
                      : 100}
                    % da ref.)
                  </span>
                )}
              </div>
            </Panel>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {metaReferenceDeck.cards.map((metaItem, idx) => {
                const cardMaster = metaItem.master || repo.getSupportCard(metaItem.cardId);
                const owned = metaItem.ownedInstance;
                const ownedLbLabel = owned
                  ? owned.uncapLevel === 4
                    ? 'MLB'
                    : `${owned.uncapLevel}LB`
                  : null;
                const cardStats = metaItem.cardStats || cardMaster?.effectsByLB?.['4'] || {};

                return (
                  <div
                    key={`meta-${idx}-${metaItem.cardId}`}
                    className={`p-3 rounded-card border flex flex-col gap-2 ${
                      owned ? 'bg-turf-bg border-turf' : 'bg-gold-bg border-gold-solid'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-2xs font-bold">
                      <span className="text-ink-muted flex items-center gap-1">
                        <span>META {idx + 1}</span>
                        {metaItem.isScenarioLink && (
                          <span className="text-gold-text font-black">· LINK</span>
                        )}
                      </span>
                      {owned ? (
                        <span className="text-turf font-black">
                          Você possui ({ownedLbLabel})
                        </span>
                      ) : (
                        <span className="text-gold-text font-black">
                          Não possui · Empréstimo
                        </span>
                      )}
                    </div>

                    <div className="flex gap-3 items-center">
                      <SupportCardThumb master={cardMaster} size="sm" uncapLevel={4} />
                      <div className="min-w-0 flex-1">
                        {cardMaster?.title && (
                          <div className="text-2xs text-sakura font-semibold truncate">
                            [{cardMaster.title}]
                          </div>
                        )}
                        <div className="font-extrabold text-sm text-ink truncate">
                          {cardMaster?.name || metaItem.cardId}
                        </div>
                        <div className="text-2xs text-ink-secondary mt-0.5 flex items-center justify-between gap-1.5">
                          <span className="flex items-center gap-1.5 min-w-0">
                            {cardMaster?.cardType && (
                              <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                            )}
                            <span className="break-words">
                              {formatStatLabel(cardMaster?.cardType)} · {cardMaster?.rarity} MLB
                            </span>
                          </span>
                          {metaItem.trainingScore > 0 && (
                            <span className="text-2xs font-black text-gold-text tabular-nums shrink-0">
                              {metaItem.trainingScore} pts
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {renderCardGoldLine(cardMaster, metaItem.goldSummary)}

                    <SupportCardStatsStrip
                      master={cardMaster}
                      stats={cardStats}
                      uncapLevel={4}
                      variant="chips"
                      className="pt-1.5 border-t border-line mt-auto"
                    />
                  </div>
                );
              })}
            </div>

            {hasAnyCardInDeck &&
              (metaComparison?.missingRoles?.length > 0 ||
                metaComparison?.missingKeySkills?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-2xs">
                  {metaComparison.missingRoles?.length > 0 && (
                    <div className="bg-sakura-bg border border-sakura rounded-control p-2.5 space-y-1">
                      <div className="font-extrabold text-sakura uppercase">Papéis em falta</div>
                      <div className="flex flex-wrap gap-1">
                        {metaComparison.missingRoles.map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded-chip bg-surface border border-sakura text-sakura font-bold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {metaComparison.missingKeySkills?.length > 0 && (
                    <div className="bg-gold-bg border border-gold-solid rounded-control p-2.5 space-y-1">
                      <div className="font-extrabold text-gold-text uppercase">
                        Skills de referência ausentes
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {metaComparison.missingKeySkills.slice(0, 6).map((sk) => (
                          <span
                            key={sk.skillName}
                            className="px-2 py-0.5 rounded-chip bg-surface border border-gold-solid text-gold-text font-bold"
                          >
                            {sk.skillName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>
        </SectionDrawer>
      )}
    </div>
  );
}
