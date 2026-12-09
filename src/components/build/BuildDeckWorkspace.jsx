import React, { useEffect, useMemo, useRef } from 'react';
import {
  Trophy,
  AlertCircle,
  ArrowLeftRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon, SupportCardStatsStrip } from '../GameVisuals';
import { formatUncapLabel } from '../gameVisualHelpers';
import { evaluateCardGoldSkillsForBuild } from '../../engine/SkillRecommender';
import SectionDrawer from '../SectionDrawer';
import { Panel, Pennant, formatStatLabel } from '../ui';

export default function BuildDeckWorkspace({
  repo,
  buildParams,
  targetMaster,
  activeScenario,
  activeBuildBundle,
  decks,
  activeDeck,
  selectedDeckIndex,
  setSelectedDeckIndex,
  sixDeckSlots,
  displayedTotalTraining,
  displayedTotalSynergy,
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
}) {
  const swapTitleRef = useRef(null);
  const swapTriggerRefs = useRef({});
  const prevOpenSlotRef = useRef(null);
  const returnFocusSlotRef = useRef(null);

  const openSwapSlot = useMemo(
    () =>
      expandedSwapSlot !== null
        ? sixDeckSlots.find(
            (s) =>
              !s.isEmpty &&
              s.sourceIndex === expandedSwapSlot &&
              (s.alternatives?.length || 0) > 0
          ) || null
        : null,
    [expandedSwapSlot, sixDeckSlots]
  );
  const activeSwapSlotIndex = openSwapSlot ? openSwapSlot.sourceIndex : null;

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
      {decks.length > 1 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-2xs text-ink-muted">
            <span className="font-bold uppercase tracking-wide">
              Opções de Deck ({decks.length})
            </span>
            <span title="Fórmula do score do deck: soma de Treino + Sinergia de Skills × 0,9 + Cobertura de papéis">
              {activeBuildBundle?.rankingRule ||
                'Ordenado pelo Score Total (Treino + Sinergia ×0,9 + Cobertura)'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {decks.map((deckOpt, idx) => {
              const isSelected = idx === selectedDeckIndex;
              const optCoverage = deckOpt.portfolio?.netAdjustment || 0;
              return (
                <button
                  key={deckOpt.id || deckOpt.title}
                  type="button"
                  title={`Score Total ${deckOpt.deckScore} = Treino ${deckOpt.trainingScore || 0} + Sinergia ${deckOpt.skillSynergyScore || 0} × 0,9 + Cobertura ${optCoverage}`}
                  onClick={() => {
                    setSelectedDeckIndex(idx);
                    setExpandedSwapSlot(null);
                  }}
                  className={`p-3 rounded-control border text-left transition-all space-y-1 min-w-0 ${
                    isSelected
                      ? 'bg-turf-bg border-turf shadow-paper'
                      : 'bg-subsurface border-line hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-2xs font-black px-2 py-0.5 rounded-chip ${
                        isSelected
                          ? 'bg-turf-solid text-turf-on'
                          : 'bg-surface border border-line text-ink-secondary'
                      }`}
                    >
                      #{idx + 1} {deckOpt.badge}
                    </span>
                    <span className="text-2xs font-black text-turf tabular-nums">
                      {deckOpt.deckScore} pts
                    </span>
                  </div>
                  <div
                    className="text-xs font-bold text-ink line-clamp-2 break-words"
                    title={deckOpt.title}
                  >
                    {deckOpt.title}
                  </div>
                  <div className="text-2xs text-ink-secondary break-words">
                    {deckOpt.ratioSummary}
                  </div>
                  <div className="text-2xs font-semibold text-ink-muted tabular-nums">
                    Treino {deckOpt.trainingScore || 0} · Sinergia{' '}
                    {deckOpt.skillSynergyScore || 0} · Cob.{' '}
                    {optCoverage >= 0 ? `+${optCoverage}` : optCoverage}
                  </div>
                </button>
              );
            })}
          </div>
          <Panel
            variant="subpanel"
            className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-3 py-2"
          >
            <span className="min-w-0">{activeDeck.description}</span>
            <span className="font-bold text-turf font-mono tabular-nums break-words min-w-0">
              {activeDeck.ratioSummary} · {displayedDeckScore} pts (Treino{' '}
              {Math.round(displayedTotalTraining)} + Sinergia{' '}
              {Math.round(displayedTotalSynergy)}×0,9{' '}
              {(displayedPortfolio?.netAdjustment || 0) >= 0
                ? `+ ${displayedPortfolio?.netAdjustment || 0}`
                : `− ${Math.abs(displayedPortfolio?.netAdjustment || 0)}`})
            </span>
          </Panel>
        </div>
      )}

      {hasSlotOverrides && (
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

      {activeDeck.ownedCardsUsed < 5 && (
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
          if (item.isEmpty) {
            return (
              <div
                key={`slot-empty-${bayNum}`}
                data-testid={`deck-slot-empty-${bayNum}`}
                className="relative p-3.5 rounded-card border border-dashed border-line-strong bg-subsurface/60 flex flex-col gap-2.5 justify-between min-h-[168px]"
              >
                <div className="flex items-center justify-between gap-1.5 text-2xs font-bold border-b border-line pb-2">
                  <span className="text-ink-muted flex items-center gap-1.5">
                    <span
                      aria-label={`Baia ${bayNum}`}
                      className="w-7 h-7 rounded-pill border-2 border-dashed border-line-strong bg-surface text-ink-muted flex items-center justify-center font-mono text-xs font-extrabold leading-none shrink-0"
                    >
                      {bayNum}
                    </span>
                    <span className="font-mono uppercase tracking-wider text-ink-muted whitespace-nowrap">
                      BAIA {bayNum}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-chip bg-surface border border-line text-ink-muted font-mono font-extrabold whitespace-nowrap">
                    {item.isRental ? 'SEM EMPRÉSTIMO' : 'VAZIO'}
                  </span>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center text-center py-3 px-2 gap-1">
                  <span className="text-xs font-bold text-ink-secondary">
                    {item.isRental
                      ? 'Nenhuma carta de empréstimo disponível'
                      : 'Slot próprio sem carta elegível'}
                  </span>
                  <span className="text-2xs text-ink-muted">
                    {item.isRental
                      ? 'Verifique o catálogo de cartas de suporte.'
                      : 'Adicione mais cartas no Inventário para completar as 5 baias próprias.'}
                  </span>
                </div>
              </div>
            );
          }

          const srcIdx = item.sourceIndex;
          const cardMaster = repo.getSupportCard(item.cardId);
          const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
          const cardStats =
            item.cardStats ||
            cardMaster?.effectsByLB?.[lbKey] ||
            cardMaster?.effectsByLB?.['4'] ||
            {};
          const alternatives = item.alternatives || [];
          const baseSlotScore = item.originalTrainingScore ?? item.trainingScore ?? 0;
          const isSwapOpen = expandedSwapSlot === srcIdx;
          const mdColStartClass = (bayNum - 1) % 2 === 0 ? 'md:col-start-1' : 'md:col-start-2';
          const xlColStartClass =
            (bayNum - 1) % 3 === 0
              ? 'xl:col-start-1'
              : (bayNum - 1) % 3 === 1
                ? 'xl:col-start-2'
                : 'xl:col-start-3';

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
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-2xs font-bold border-b border-line pb-2">
                  <span className="text-ink-secondary flex items-center gap-1.5 min-w-0">
                    <span
                      aria-label={`Baia ${bayNum}`}
                      className={`w-7 h-7 rounded-pill border-2 flex items-center justify-center font-mono text-xs font-extrabold leading-none shrink-0 ${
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
                    <span className="font-mono uppercase tracking-wider text-ink-muted whitespace-nowrap">
                      BAIA {bayNum}
                    </span>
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
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {item.isRental ? (
                      <span className="px-2 py-0.5 rounded-chip bg-sakura-bg text-sakura font-mono font-extrabold whitespace-nowrap">
                        EMPRÉSTIMO
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-chip font-mono font-extrabold whitespace-nowrap ${
                          item.uncapLevel === 4
                            ? 'bg-gold-bg text-gold-text'
                            : 'bg-sky-bg text-sky'
                        }`}
                      >
                        {formatUncapLabel(item.uncapLevel)}
                      </span>
                    )}
                    {item.isSwapped && (
                      <button
                        type="button"
                        onClick={() => handleResetSlotCard(srcIdx)}
                        title="Voltar para a carta original"
                        aria-label={`Voltar carta original na Baia ${bayNum}`}
                        className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 sm:p-1 rounded-chip bg-surface border border-line text-sky hover:border-sky inline-flex items-center justify-center"
                      >
                        <RotateCcw className="w-3 h-3" />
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
                    <div className="text-2xs text-ink-secondary mt-1 flex items-center justify-between gap-1.5 flex-wrap">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {cardMaster?.rarity && <Pennant rarity={cardMaster.rarity} size="xs" />}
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
              {isSwapOpen && alternatives.length > 0 && (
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
                          Trocar carta da Baia {bayNum}
                        </h4>
                        <p className="text-xs text-ink-secondary">
                          {item.isRental
                            ? 'Alternativas de empréstimo (MLB)'
                            : 'Alternativas do inventário'}{' '}
                          · diferença em relação à carta atual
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

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                      {alternatives.map((alt) => {
                        const altMaster = repo.getSupportCard(alt.cardId);
                        if (!altMaster) return null;
                        const isCurrentInSlot = item.cardId === alt.cardId;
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
                        const deltaText =
                          delta > 0
                            ? `+${delta} pts vs atual`
                            : delta < 0
                              ? `−${Math.abs(delta)} pts vs atual`
                              : '0 pts vs atual';
                        const lbLabel = formatUncapLabel(alt.uncapLevel);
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
                                  {altMaster.rarity} {lbLabel}
                                  {otherSlot
                                    ? ` · já na baia ${otherSlot.bayNumber}`
                                    : altGold
                                      ? ` · ★ ${altGold}`
                                      : ''}
                                </div>
                                <div
                                  className={`text-2xs font-semibold font-mono tabular-nums ${
                                    delta > 0 ? 'text-turf' : 'text-ink-secondary'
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
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* EXPLICAÇÃO DO DECK & TOP 3 TROCAS */}
      {activeDeck.explanation && (
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          title="Por que este Deck & Top 3 Trocas"
          subtitle="Decomposição transparente do score do deck e maiores ganhos de troca"
          summary={`${displayedDeckScore} pts · ${(activeDeck.explanation.topSwaps || []).length} troca(s)`}
          accentClass="text-sky"
        >
          <div className="space-y-3">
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
                <div className="text-ink-muted font-bold">Lacunas / Duplic.</div>
                <div className="font-black text-sakura tabular-nums">
                  {(displayedPortfolio?.missingPenalty ?? activeDeck.explanation.breakdown.missingPenalty) +
                    (displayedPortfolio?.duplicatePenalty ?? activeDeck.explanation.breakdown.duplicatePenalty)}
                </div>
              </Panel>
              <Panel variant="subpanel" className="p-2.5">
                <div className="text-ink-muted font-bold">Aptidão Uma</div>
                <div className="font-black text-sky tabular-nums">
                  {activeDeck.explanation.breakdown.aptitude}
                </div>
              </Panel>
              <Panel variant="subpanel" className="p-2.5">
                <div className="text-ink-muted font-bold">Recovery / Debuff</div>
                <div className="font-black text-gold-text tabular-nums">
                  {displayedPortfolio?.roleCounts?.['Recuperação'] ?? activeDeck.explanation.breakdown.recovery} /{' '}
                  {displayedPortfolio?.roleCounts?.['Tática / Debuff'] ?? activeDeck.explanation.breakdown.debuff}
                </div>
              </Panel>
            </div>

            {activeDeck.explanation.topSwaps?.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-2xs font-extrabold uppercase text-ink-muted">
                  Top 3 Trocas que Mais Alteram o Score do Deck
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {activeDeck.explanation.topSwaps.slice(0, 3).map((sw, swIdx) => (
                    <Panel key={`${sw.slotIndex}-${sw.candidateCardId}-${swIdx}`} variant="subpanel" className="p-2.5 space-y-1 text-2xs">
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="text-ink-muted">Baia {sw.slotIndex}</span>
                        <span
                          className={`font-mono font-black tabular-nums ${
                            sw.deltaPoints >= 0 ? 'text-turf' : 'text-sakura'
                          }`}
                        >
                          {sw.deltaPoints >= 0 ? `+${sw.deltaPoints}` : sw.deltaPoints} pts
                        </span>
                      </div>
                      <div className="font-extrabold text-ink truncate">
                        {sw.currentCardName} → {sw.candidateCardName}
                      </div>
                      <div className="text-ink-secondary leading-snug">{sw.reason}</div>
                    </Panel>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionDrawer>
      )}

      {/* LACUNAS VS META */}
      {metaComparison && (() => {
        const distancePts = Math.max(
          0,
          (metaComparison.referenceDeckScore || 0) - (metaComparison.userDeckScore || 0)
        );
        const isExplicitAbove =
          metaComparison.sourceMode === 'explicit_meta' && metaComparison.scoreDelta > 0;
        const deltaSummaryText = isExplicitAbove
          ? `+${metaComparison.scoreDelta} pts acima da ref. · ${metaComparison.metaPercent}% da ref.`
          : distancePts === 0 && (metaComparison.missingKeyCards?.length || 0) === 0
            ? `0 pts da ref. · ${metaComparison.metaPercent}% da ref.`
            : `-${distancePts} pts da ref. · ${metaComparison.metaPercent}% da ref.`;
        return (
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          title={`Lacunas vs meta (${metaComparison.sourceLabel})`}
          subtitle={metaComparison.summaryText}
          summary={deltaSummaryText}
          accentClass="text-sakura"
        >
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-subsurface border border-line rounded-control px-3 py-2">
              <span className="font-bold text-ink">
                Fonte: <span className="text-gold-text">{metaComparison.sourceLabel}</span> ·{' '}
                {metaComparison.sourceMeta?.title}
              </span>
              <span className="font-mono font-bold tabular-nums text-ink-secondary">
                Seu Deck {metaComparison.userDeckScore} vs {metaComparison.referenceDeckScore} pts (
                {isExplicitAbove
                  ? `+${metaComparison.scoreDelta} pts acima da ref.`
                  : `-${distancePts} pts até a ref. · ${metaComparison.metaPercent}% da ref.`}
                )
              </span>
            </div>

            {metaComparison.missingKeyCards?.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-2xs font-extrabold uppercase text-ink-muted">
                  Cartas-chave ausentes &amp; alternativas no inventário
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {metaComparison.missingKeyCards.map((mc) => (
                    <Panel key={mc.cardId} variant="subpanel" className="p-2.5 space-y-1 text-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-ink truncate">{mc.name}</span>
                        <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-bold shrink-0">
                          {formatStatLabel(mc.cardType)}
                        </span>
                      </div>
                      <div className="text-ink-secondary">{mc.suggestionText}</div>
                    </Panel>
                  ))}
                </div>
              </div>
            )}

            {(metaComparison.missingRoles?.length > 0 ||
              metaComparison.missingKeySkills?.length > 0) && (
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
        );
      })()}

      {/* BANDEJA: MELHOR DECK COM BASE NO META (6 SLOTS MLB) */}
      {metaReferenceDeck && (
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          icon={<Trophy className="w-4 h-4 text-gold-text" />}
          title={`Melhor Deck (${metaComparison?.sourceLabel || metaReferenceDeck.sourceLabel || 'Referência ideal do app'} · 6 Slots MLB)`}
          subtitle={`${metaComparison?.sourceLabel || metaReferenceDeck.sourceLabel || 'Referência ideal do app'} no MLB com carta Link do cenário`}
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
                <span className="text-turf">
                  Seu Deck: {displayedDeckScore} pts (
                  {metaComparison?.metaPercent ??
                    (metaReferenceDeck.deckScore > 0
                      ? Math.round((displayedDeckScore / metaReferenceDeck.deckScore) * 100)
                      : 100)}
                  % da ref.)
                </span>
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
          </div>
        </SectionDrawer>
      )}
    </div>
  );
}
