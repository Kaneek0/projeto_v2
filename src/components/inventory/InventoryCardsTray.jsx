import React, { useState } from 'react';
import {
  Trash2,
  Edit3,
  X,
  Search,
  ChevronDown,
  Check,
  LayoutGrid,
  List,
  Link2,
} from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
  SupportDeckIcon,
  SupportCardStatsStrip,
} from '../GameVisuals';
import { getSupportCardLevel } from '../gameVisualHelpers';
import {
  Button,
  Input,
  Panel,
  Pennant,
  SakuraPetals,
  Select,
  StatChip,
  formatStatLabel,
} from '../ui';
import { getScenarioLinksForCard } from '../../data/scenarioGuidesData';

const CARDS_PAGE_SIZE = 48;

export default function InventoryCardsTray({
  repo,
  engine,
  ownedCards,
  filteredOwnedCards,
  normalizedCardSearch,
  inventoryCardSearch,
  setInventoryCardSearch,
  inventoryCardRarityFilter,
  setInventoryCardRarityFilter,
  inventoryCardTypeFilter,
  setInventoryCardTypeFilter,
  isCardsTrayOpen,
  setIsCardsTrayOpen,
  cardsTrayCompact,
  setCardsTrayCompact,
  selectedDeleteCardIds,
  setSelectedDeleteCardIds,
  selectedCardSet,
  toggleDeleteCardSelection,
  handleBulkDeleteCards,
  handleRemoveCard,
  openEditCardModal,
  openBulkEditCardsModal,
  onOpenScenarioGuide,
}) {
  const cardFilterKey = `${normalizedCardSearch}|${inventoryCardRarityFilter}|${inventoryCardTypeFilter}`;
  const [cardsPagination, setCardsPagination] = useState({ key: '', limit: CARDS_PAGE_SIZE });
  const visibleCardsLimit =
    cardsPagination.key === cardFilterKey ? cardsPagination.limit : CARDS_PAGE_SIZE;
  const displayedOwnedCards =
    filteredOwnedCards.length > visibleCardsLimit
      ? filteredOwnedCards.slice(0, visibleCardsLimit)
      : filteredOwnedCards;
  const remainingCardsCount = Math.max(0, filteredOwnedCards.length - displayedOwnedCards.length);

  return (
    <Panel accent="sky" className="overflow-hidden">
      <div className="px-3 py-3 sm:px-5 sm:py-4 flex flex-wrap justify-between items-center gap-3 bg-surface">
        <button
          type="button"
          aria-expanded={isCardsTrayOpen}
          onClick={() => setIsCardsTrayOpen((prev) => !prev)}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="p-1.5 rounded-control bg-subsurface border border-line text-sky group-hover:border-sky-solid transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isCardsTrayOpen ? '' : '-rotate-90'
              }`}
            />
          </span>
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2.5 text-sky">
            <span className="w-8 h-8 rounded-control bg-stat-speed-bg border border-sky-solid/35 flex items-center justify-center shrink-0">
              <SupportDeckIcon className="w-5 h-5 text-sky" />
            </span>
            <span className="flex items-center gap-2">
              <span>Cartas</span>
              <span className="px-2 py-0.5 rounded-pill bg-subsurface border border-line font-mono text-xs font-extrabold text-ink-secondary tabular-nums">
                {normalizedCardSearch ||
                inventoryCardRarityFilter !== 'ALL' ||
                inventoryCardTypeFilter !== 'ALL'
                  ? `${filteredOwnedCards.length}/${ownedCards.length}`
                  : ownedCards.length}
              </span>
            </span>
          </h3>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {ownedCards.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const hasFilter =
                  Boolean(normalizedCardSearch) ||
                  inventoryCardRarityFilter !== 'ALL' ||
                  inventoryCardTypeFilter !== 'ALL';
                openBulkEditCardsModal(hasFilter ? 'filtered' : 'all');
              }}
              className="px-3 py-1.5 rounded-control bg-sky-bg border border-sky/60 hover:bg-sky-solid hover:text-sky-on hover:border-sky-solid text-xs font-bold text-sky flex items-center gap-1.5 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar todas ({ownedCards.length})
            </button>
          )}
          {isCardsTrayOpen && (
            <button
              type="button"
              aria-pressed={cardsTrayCompact}
              onClick={() => setCardsTrayCompact((prev) => !prev)}
              title={cardsTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'}
              className={`px-3 py-1.5 rounded-control border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                cardsTrayCompact
                  ? 'bg-sky-bg border-sky text-sky'
                  : 'bg-surface border-line-strong text-ink-secondary hover:border-sky hover:text-sky'
              }`}
            >
              {cardsTrayCompact ? (
                <>
                  <List className="w-3.5 h-3.5" /> Detalhada
                </>
              ) : (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" /> Compacta
                </>
              )}
            </button>
          )}
          <Button
            type="button"
            variant="tertiary"
            size="xs"
            aria-expanded={isCardsTrayOpen}
            aria-label={`${isCardsTrayOpen ? 'Recolher' : 'Abrir'} bandeja de Cartas`}
            onClick={() => setIsCardsTrayOpen((prev) => !prev)}
          >
            {isCardsTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
          </Button>
        </div>
      </div>

      {!isCardsTrayOpen ? (
        <button
          type="button"
          onClick={() => setIsCardsTrayOpen(true)}
          className="w-full px-3 pb-3 pt-2 sm:px-5 sm:pb-4 border-t border-line flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 text-left hover:bg-surface-hover transition-colors"
        >
          <div className="flex items-center gap-2 overflow-hidden min-w-0 flex-1">
            {ownedCards.slice(0, 10).map((c, idx) => {
              const m = repo.getSupportCard(c.cardId);
              return (
                <div key={c.cardId} className={idx >= 3 ? 'hidden sm:block shrink-0' : 'shrink-0'}>
                  <SupportCardThumb
                    master={m}
                    size="xs"
                    uncapLevel={c.uncapLevel}
                    cardLevel={c.cardLevel}
                  />
                </div>
              );
            })}
            {ownedCards.length > 3 && (
              <span className="inline-flex sm:hidden px-2 py-1 rounded-control bg-sky-bg border border-sky text-xs font-bold text-sky shrink-0 whitespace-nowrap">
                +{ownedCards.length - 3}
              </span>
            )}
            {ownedCards.length > 10 && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-control bg-sky-bg border border-sky text-xs font-bold text-sky shrink-0 whitespace-nowrap">
                +{ownedCards.length - 10}
              </span>
            )}
            {ownedCards.length === 0 && (
              <span className="text-xs text-ink-muted">Nenhuma carta cadastrada.</span>
            )}
          </div>
          <span className="text-xs font-semibold text-ink-secondary shrink-0">
            Clique para expandir
          </span>
        </button>
      ) : (
        <div className="px-3 pb-3 pt-3 sm:px-5 sm:pb-5 border-t border-line space-y-4">
          <div className="flex flex-wrap items-center gap-2 p-2 rounded-control bg-subsurface/60 border border-line">
            <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5 pointer-events-none" />
              <Input
                type="text"
                value={inventoryCardSearch}
                onChange={(e) => setInventoryCardSearch(e.target.value)}
                placeholder="Buscar carta ou título..."
                className="bg-surface pl-8 pr-7 py-1.5 text-xs focus:border-sky"
              />
              {inventoryCardSearch && (
                <button
                  type="button"
                  onClick={() => setInventoryCardSearch('')}
                  aria-label="Limpar busca de cartas"
                  className="absolute right-2 top-2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <Select
              value={inventoryCardRarityFilter}
              onChange={(e) => setInventoryCardRarityFilter(e.target.value)}
              aria-label="Filtrar cartas por raridade"
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-sky"
            >
              <option value="ALL">Raridade</option>
              <option value="SSR">SSR</option>
              <option value="SR">SR</option>
              <option value="R">R</option>
            </Select>

            <Select
              value={inventoryCardTypeFilter}
              onChange={(e) => setInventoryCardTypeFilter(e.target.value)}
              aria-label="Filtrar cartas por tipo"
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-sky"
            >
              <option value="ALL">Todos Tipos</option>
              {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map((t) => (
                <option key={t} value={t}>
                  {formatStatLabel(t)}
                </option>
              ))}
            </Select>

            {filteredOwnedCards.length > 0 &&
              (() => {
                const allVisibleSelected = filteredOwnedCards.every((c) =>
                  selectedCardSet.has(c.cardId)
                );
                return (
                  <button
                    type="button"
                    aria-pressed={allVisibleSelected}
                    onClick={() => {
                      if (allVisibleSelected) {
                        const visibleSet = new Set(filteredOwnedCards.map((c) => c.cardId));
                        setSelectedDeleteCardIds((prev) =>
                          prev.filter((id) => !visibleSet.has(id))
                        );
                      } else {
                        setSelectedDeleteCardIds((prev) =>
                          Array.from(
                            new Set([...prev, ...filteredOwnedCards.map((c) => c.cardId)])
                          )
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-control border text-xs font-bold transition-colors ${
                      allVisibleSelected
                        ? 'bg-sky-bg border-sky text-sky'
                        : 'bg-subsurface border-line-strong text-ink-secondary hover:border-sky'
                    }`}
                  >
                    {allVisibleSelected
                      ? 'Desmarcar visíveis'
                      : `Selecionar visíveis (${filteredOwnedCards.length})`}
                  </button>
                );
              })()}
          </div>

          {selectedDeleteCardIds.length > 0 && (
            <div className="bg-sky-bg border border-sky rounded-control px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky">
                {selectedDeleteCardIds.length}{' '}
                {selectedDeleteCardIds.length === 1
                  ? 'carta selecionada'
                  : 'cartas selecionadas'}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setSelectedDeleteCardIds([])}
                >
                  Limpar seleção
                </Button>
                <Button
                  type="button"
                  variant="sky"
                  size="xs"
                  onClick={() => openBulkEditCardsModal('selected')}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Editar {selectedDeleteCardIds.length}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={handleBulkDeleteCards}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteCardIds.length}
                </Button>
              </div>
            </div>
          )}

          {filteredOwnedCards.length === 0 ? (
            <Panel
              variant="subpanel"
              className="relative overflow-hidden py-8 px-4 text-center space-y-2"
            >
              <SakuraPetals />
              <p className="relative z-10 text-xs font-semibold text-ink-secondary">
                Nenhuma carta de suporte encontrada para este filtro. Experimente limpar os filtros ou cadastrar novas cartas.
              </p>
              {(inventoryCardSearch ||
                inventoryCardRarityFilter !== 'ALL' ||
                inventoryCardTypeFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setInventoryCardSearch('');
                    setInventoryCardRarityFilter('ALL');
                    setInventoryCardTypeFilter('ALL');
                  }}
                  className="relative z-10 min-h-[40px] sm:min-h-0 px-3 text-xs font-bold text-sky hover:underline"
                >
                  Limpar filtros
                </button>
              )}
            </Panel>
          ) : (
            <div className="space-y-4">
              {cardsTrayCompact ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(165px,1fr))] gap-2.5">
                  {displayedOwnedCards.map((c) => {
                    const master = repo.getSupportCard(c.cardId);
                    const { level, lbCap } = getSupportCardLevel(
                      master?.rarity || 'SR',
                      c.uncapLevel,
                      c.cardLevel
                    );
                    const isSelected = selectedCardSet.has(c.cardId);
                    return (
                      <div
                        key={c.cardId}
                        className={`border p-2.5 rounded-card flex flex-col gap-2 transition-colors ${
                          isSelected
                            ? 'border-sky ring-1 ring-sky/30 bg-sky-bg/40'
                            : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Selecionar carta ${master?.name || c.cardId}`}
                            onClick={() => toggleDeleteCardSelection(c.cardId)}
                            title={isSelected ? 'Desmarcar' : 'Selecionar para editar ou excluir'}
                            className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-sky-solid border-sky-solid text-sky-on'
                                : 'bg-surface border-line-strong text-transparent hover:border-sky'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <SupportCardThumb
                            master={master}
                            size="sm"
                            uncapLevel={c.uncapLevel}
                            cardLevel={level}
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Pennant rarity={master?.rarity || 'SR'} size="xs" />
                              {master?.cardType && (
                                <SupportTypeIcon type={master.cardType} size="2xs" />
                              )}
                            </div>
                            <div
                              title={master?.name || c.cardId}
                              className="font-bold text-ink text-xs line-clamp-2 min-h-[2rem] leading-tight"
                            >
                              {master?.name || c.cardId}
                            </div>
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded-chip font-mono text-2xs font-extrabold tabular-nums whitespace-nowrap ${
                                c.uncapLevel === 4
                                  ? 'bg-gold-bg text-gold-text'
                                  : 'bg-sky-bg text-sky'
                              }`}
                            >
                              Lv{level}/{lbCap} · {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                            </span>
                          </div>
                        </div>
                        <SupportCardStatsStrip
                          master={master}
                          uncapLevel={c.uncapLevel}
                          variant="inline"
                        />
                        {(() => {
                          const sLinks = getScenarioLinksForCard(master);
                          if (!sLinks.length) return null;
                          return (
                            <div className="flex flex-wrap gap-1">
                              {sLinks.map((lnk) => (
                                <button
                                  key={lnk.scenarioId}
                                  type="button"
                                  onClick={() => onOpenScenarioGuide?.(lnk.scenarioId)}
                                  title={`${lnk.scenarioName}: ${lnk.effect}`}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-chip border text-2xs font-extrabold transition-colors ${lnk.badgeClass}`}
                                >
                                  <Link2 className="w-2.5 h-2.5" />
                                  <span>Link: {lnk.scenarioName}</span>
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                        <div className="flex justify-end gap-1.5 pt-1.5 mt-auto border-t border-line">
                          <button
                            type="button"
                            onClick={() => openEditCardModal(c)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-surface border border-line hover:border-sky rounded-control text-ink-secondary inline-flex items-center justify-center"
                            title="Editar Uncap e Nível"
                            aria-label={`Editar carta ${master?.name || c.cardId}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCard(c.cardId)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-surface border border-sakura/35 hover:bg-sakura-bg text-sakura rounded-control inline-flex items-center justify-center"
                            title="Remover"
                            aria-label={`Remover carta ${master?.name || c.cardId}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4">
                  {displayedOwnedCards.map((c) => {
                    const master = repo.getSupportCard(c.cardId);
                    const { level, lbCap } = getSupportCardLevel(
                      master?.rarity || 'SR',
                      c.uncapLevel,
                      c.cardLevel
                    );
                    const lbStats =
                      master?.effectsByLB?.[String(c.uncapLevel)] ||
                      master?.effectsByLB?.['0'] ||
                      {};
                    const isSelected = selectedCardSet.has(c.cardId);
                    return (
                      <div
                        key={c.cardId}
                        className={`border p-3.5 sm:p-4 rounded-card flex flex-col gap-3 h-full transition-colors ${
                          isSelected
                            ? 'border-sky ring-1 ring-sky-solid/40 bg-sky-bg'
                            : 'bg-surface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Selecionar carta ${master?.name || c.cardId}`}
                              onClick={() => toggleDeleteCardSelection(c.cardId)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para editar ou excluir'}
                              className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-sky-solid border-sky-solid text-sky-on'
                                  : 'bg-subsurface border-line-strong text-transparent hover:border-sky'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <Pennant rarity={master?.rarity || 'SR'} size="xs" />
                          </div>
                          {master?.cardType && <StatChip stat={master.cardType} compact />}
                        </div>

                        <div className="flex gap-3 items-start">
                          <SupportCardThumb
                            master={master}
                            size="md"
                            uncapLevel={c.uncapLevel}
                            cardLevel={level}
                          />

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="min-w-0">
                              <div className="text-2xs text-sakura font-semibold truncate">
                                {master?.title ? `[${master.title}]` : '\u00A0'}
                              </div>
                              <h4
                                title={master?.name || c.cardId}
                                className="font-extrabold text-ink text-sm line-clamp-2 break-words leading-snug"
                              >
                                {master?.name || c.cardId}
                              </h4>
                            </div>

                            {(() => {
                              const sLinks = getScenarioLinksForCard(master);
                              if (!sLinks.length) return null;
                              return (
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {sLinks.map((lnk) => (
                                    <button
                                      key={lnk.scenarioId}
                                      type="button"
                                      onClick={() => onOpenScenarioGuide?.(lnk.scenarioId)}
                                      title={`${lnk.scenarioName}: ${lnk.effect}`}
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

                        {(() => {
                          const cardPower = engine
                            ? engine.calculateCardPowerScore(
                                {
                                  cardId: c.cardId,
                                  uncapLevel: c.uncapLevel,
                                  cardLevel: level,
                                },
                                'Medium'
                              )
                            : null;
                          return (
                            <SupportCardStatsStrip
                              master={master}
                              stats={lbStats}
                              uncapLevel={c.uncapLevel}
                              powerScore={cardPower}
                              variant="grid"
                            />
                          );
                        })()}

                        <div className="flex flex-wrap justify-between items-center pt-2.5 mt-auto border-t border-line gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-chip font-mono text-xs font-extrabold whitespace-nowrap tabular-nums ${
                              c.uncapLevel === 4
                                ? 'bg-gold-bg text-gold-text'
                                : 'bg-sky-bg text-sky'
                            }`}
                          >
                            Lv {level}/{lbCap} ·{' '}
                            {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditCardModal(c)}
                              title="Editar Uncap e Nível da Carta"
                              aria-label={`Editar carta ${master?.name || c.cardId}`}
                              className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-subsurface border border-line-strong hover:border-sky text-ink-secondary hover:text-sky rounded-control inline-flex items-center justify-center"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCard(c.cardId)}
                              title="Remover"
                              aria-label={`Remover carta ${master?.name || c.cardId}`}
                              className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-subsurface border border-sakura/35 hover:bg-sakura-bg text-sakura rounded-control inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {remainingCardsCount > 0 && (
                <div
                  data-testid="inventory-cards-pagination"
                  className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line"
                >
                  <span className="text-xs font-semibold text-ink-secondary tabular-nums">
                    Exibindo {displayedOwnedCards.length} de {filteredOwnedCards.length} cartas
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() =>
                        setCardsPagination({
                          key: cardFilterKey,
                          limit: visibleCardsLimit + CARDS_PAGE_SIZE,
                        })
                      }
                    >
                      Mostrar +{Math.min(CARDS_PAGE_SIZE, remainingCardsCount)} cartas
                    </Button>
                    <Button
                      type="button"
                      variant="tertiary"
                      size="xs"
                      onClick={() =>
                        setCardsPagination({
                          key: cardFilterKey,
                          limit: filteredOwnedCards.length,
                        })
                      }
                    >
                      Mostrar todas ({filteredOwnedCards.length})
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
