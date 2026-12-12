import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import { getSupportCardLevel } from '../gameVisualHelpers';
import { Button, Input, Panel, Pennant, Select } from '../ui';

const CARD_TYPE_PILLS = [
  { id: 'ALL', label: 'Todos' },
  { id: 'Speed', label: 'Speed' },
  { id: 'Stamina', label: 'Stamina' },
  { id: 'Power', label: 'Power' },
  { id: 'Guts', label: 'Guts' },
  { id: 'Wisdom', label: 'Wit' },
  { id: 'Friend', label: 'Pal' },
  { id: 'Group', label: 'Group' },
];

export default function BulkEditCardsModal({
  repo,
  ownedCards,
  filteredOwnedCards,
  selectedDeleteCardIds,
  selectedCardSet,
  setIsBulkEditCardsOpen,
  bulkEditScope,
  setBulkEditScope,
  bulkEditSearch,
  setBulkEditSearch,
  bulkEditDrafts,
  bulkApplyLb,
  setBulkApplyLb,
  bulkApplyLevelMode,
  setBulkApplyLevelMode,
  bulkApplyCustomLevel,
  setBulkApplyCustomLevel,
  applyBatchToBulkDrafts,
  updateSingleBulkDraft,
  handleSaveBulkCardEdits,
}) {
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [onlyModified, setOnlyModified] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsBulkEditCardsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setIsBulkEditCardsOpen]);

  const baseList =
    bulkEditScope === 'selected' && selectedDeleteCardIds.length > 0
      ? ownedCards.filter((c) => selectedCardSet.has(c.cardId))
      : bulkEditScope === 'filtered'
        ? filteredOwnedCards
        : ownedCards;

  const modifiedCount = useMemo(
    () =>
      ownedCards.reduce((acc, c) => {
        const draft = bulkEditDrafts[c.cardId];
        if (!draft) return acc;
        return draft.uncapLevel !== c.uncapLevel || draft.cardLevel !== c.cardLevel ? acc + 1 : acc;
      }, 0),
    [ownedCards, bulkEditDrafts]
  );

  const visibleBulkCards = useMemo(() => {
    const q = bulkEditSearch.trim().toLowerCase();
    return baseList.filter((c) => {
      const m = repo.getSupportCard(c.cardId);
      if (rarityFilter !== 'ALL' && m?.rarity !== rarityFilter) return false;
      if (typeFilter !== 'ALL' && m?.cardType !== typeFilter) return false;
      if (onlyModified) {
        const draft = bulkEditDrafts[c.cardId];
        if (!draft || (draft.uncapLevel === c.uncapLevel && draft.cardLevel === c.cardLevel)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (m?.name || c.cardId).toLowerCase().includes(q) ||
        (m?.title || '').toLowerCase().includes(q) ||
        (m?.cardType || '').toLowerCase().includes(q) ||
        (m?.rarity || '').toLowerCase().includes(q)
      );
    });
  }, [baseList, repo, rarityFilter, typeFilter, onlyModified, bulkEditDrafts, bulkEditSearch]);

  const visibleBulkIds = visibleBulkCards.map((c) => c.cardId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar Todas as Cartas de Suporte"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsBulkEditCardsOpen(false);
      }}
      className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50"
    >
      <div className="bg-raised border border-line border-t-4 border-t-sky-solid rounded-card max-w-5xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-paper">
        {/* CABEÇALHO + FILTROS + APLICAÇÃO EM MASSA FIXOS */}
        <div className="p-3.5 sm:p-4 border-b border-line space-y-2.5 shrink-0">
          <div className="flex justify-between items-start gap-2.5">
            <div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-ink">
                Editar Todas as Cartas de Suporte
              </h3>
              <p className="text-xs text-ink-secondary">
                Filtre por raridade ou tipo e ajuste Uncap (0LB–MLB) e nível individualmente ou em
                massa.
              </p>
            </div>
            <button
              type="button"
              aria-label="Fechar edição em lote"
              title="Fechar (Esc)"
              onClick={() => setIsBulkEditCardsOpen(false)}
              className="min-h-[36px] min-w-[36px] rounded-control bg-subsurface border border-line-strong hover:border-sky text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap bg-subsurface p-0.5 rounded-control border border-line gap-0.5 text-2xs font-bold">
              <button
                type="button"
                onClick={() => setBulkEditScope('all')}
                className={`px-2.5 py-1 rounded-chip transition-colors ${
                  bulkEditScope === 'all'
                    ? 'bg-sky-solid text-sky-on'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Todas ({ownedCards.length})
              </button>
              {filteredOwnedCards.length !== ownedCards.length && (
                <button
                  type="button"
                  onClick={() => setBulkEditScope('filtered')}
                  className={`px-2.5 py-1 rounded-chip transition-colors ${
                    bulkEditScope === 'filtered'
                      ? 'bg-sky-solid text-sky-on'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Filtro da Bandeja ({filteredOwnedCards.length})
                </button>
              )}
              {selectedDeleteCardIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBulkEditScope('selected')}
                  className={`px-2.5 py-1 rounded-chip transition-colors ${
                    bulkEditScope === 'selected'
                      ? 'bg-sky-solid text-sky-on'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Selecionadas ({selectedDeleteCardIds.length})
                </button>
              )}
            </div>

            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2" />
              <Input
                type="text"
                value={bulkEditSearch}
                onChange={(e) => setBulkEditSearch(e.target.value)}
                placeholder="Buscar carta nesta lista..."
                className="pl-8 pr-7 py-1.5 text-xs"
              />
              {bulkEditSearch && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => setBulkEditSearch('')}
                  className="absolute right-2 top-2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
                <button
                  key={rar}
                  type="button"
                  aria-pressed={rarityFilter === rar}
                  onClick={() => setRarityFilter(rar)}
                  className={`px-2 py-1 rounded-control text-2xs font-bold border transition-colors ${
                    rarityFilter === rar
                      ? 'bg-sky-solid text-sky-on border-sky'
                      : 'bg-subsurface text-ink-secondary border-line hover:border-sky'
                  }`}
                >
                  {rar === 'ALL' ? 'Todas' : rar}
                </button>
              ))}
              {modifiedCount > 0 && (
                <button
                  type="button"
                  aria-pressed={onlyModified}
                  onClick={() => setOnlyModified((prev) => !prev)}
                  className={`px-2 py-1 rounded-control text-2xs font-bold border transition-colors ${
                    onlyModified
                      ? 'bg-turf-solid text-turf-on border-turf'
                      : 'bg-subsurface text-ink-secondary border-line hover:border-turf'
                  }`}
                >
                  Editadas ({modifiedCount})
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {CARD_TYPE_PILLS.map((tp) => (
              <button
                key={tp.id}
                type="button"
                aria-pressed={typeFilter === tp.id}
                onClick={() => setTypeFilter(tp.id)}
                className={`px-2 py-1 rounded-control text-2xs font-bold border inline-flex items-center gap-1 transition-colors ${
                  typeFilter === tp.id
                    ? 'bg-sky-solid text-sky-on border-sky'
                    : 'bg-subsurface text-ink-secondary border-line hover:border-sky'
                }`}
              >
                {tp.id !== 'ALL' && <SupportTypeIcon type={tp.id} size="2xs" />}
                <span>{tp.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-sky-bg/80 border border-sky-solid/40 rounded-control p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-2xs font-extrabold text-sky uppercase">
                Ação em Massa ({visibleBulkIds.length}{' '}
                {visibleBulkIds.length === 1 ? 'carta visível' : 'cartas visíveis'})
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={visibleBulkIds.length === 0}
                  onClick={() => applyBatchToBulkDrafts(visibleBulkIds, 'keep', 'max')}
                  className="text-2xs font-bold px-2.5 py-1 rounded-control bg-surface border border-sky-solid/40 hover:border-sky-solid text-sky disabled:opacity-50"
                >
                  Maximizar Nível (Max do LB)
                </button>
                <button
                  type="button"
                  disabled={visibleBulkIds.length === 0}
                  onClick={() => applyBatchToBulkDrafts(visibleBulkIds, '4', 'max')}
                  className="text-2xs font-bold px-2.5 py-1 rounded-control bg-gold-bg border border-gold-solid/50 hover:border-gold-solid text-gold-text disabled:opacity-50"
                >
                  Todas MLB + Max
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
              <Select
                aria-label="Definir Uncap em lote"
                value={bulkApplyLb}
                onChange={(e) => setBulkApplyLb(e.target.value)}
                className="sm:col-span-4 px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="keep">Uncap: Manter atual</option>
                <option value="0">Uncap: 0LB</option>
                <option value="1">Uncap: 1LB</option>
                <option value="2">Uncap: 2LB</option>
                <option value="3">Uncap: 3LB</option>
                <option value="4">Uncap: MLB (4LB)</option>
              </Select>

              <Select
                aria-label="Definir modo de nível em lote"
                value={bulkApplyLevelMode}
                onChange={(e) => setBulkApplyLevelMode(e.target.value)}
                className={`${
                  bulkApplyLevelMode === 'custom' ? 'sm:col-span-3' : 'sm:col-span-5'
                } px-2.5 py-1.5 text-xs font-bold`}
              >
                <option value="keep">Nível: Manter atual</option>
                <option value="max">Nível: Maximizar pelo LB</option>
                <option value="min">Nível: Mínimo (Lv 1)</option>
                <option value="custom">Nível: Definir valor fixo</option>
              </Select>

              {bulkApplyLevelMode === 'custom' && (
                <Input
                  type="number"
                  aria-label="Nível fixo em lote"
                  min={1}
                  max={50}
                  value={bulkApplyCustomLevel}
                  onChange={(e) =>
                    setBulkApplyCustomLevel(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                  }
                  className="sm:col-span-2 px-2 py-1.5 text-xs font-black text-sky text-center tabular-nums"
                />
              )}

              <Button
                type="button"
                variant="sky"
                size="sm"
                onClick={() =>
                  applyBatchToBulkDrafts(
                    visibleBulkIds,
                    bulkApplyLb,
                    bulkApplyLevelMode,
                    bulkApplyCustomLevel
                  )
                }
                disabled={visibleBulkIds.length === 0}
                className="sm:col-span-3"
              >
                Aplicar às {visibleBulkIds.length}
              </Button>
            </div>
          </div>
        </div>

        {/* GRADE ROLÁVEL DE 2 COLUNAS */}
        <div className="p-3.5 sm:p-4 overflow-y-auto flex-1">
          {visibleBulkCards.length === 0 ? (
            <Panel variant="subpanel" className="text-xs text-ink-muted text-center py-8">
              Nenhuma carta encontrada neste filtro.
            </Panel>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {visibleBulkCards.map((c) => {
                const master = repo.getSupportCard(c.cardId);
                const rarity = master?.rarity || 'SR';
                const draft = bulkEditDrafts[c.cardId] || {
                  uncapLevel: c.uncapLevel,
                  cardLevel: c.cardLevel,
                };
                const { level: curLv, lbCap } = getSupportCardLevel(
                  rarity,
                  draft.uncapLevel,
                  draft.cardLevel
                );
                const isChanged = draft.uncapLevel !== c.uncapLevel || curLv !== c.cardLevel;

                return (
                  <div
                    key={c.cardId}
                    className={`border rounded-control p-2.5 space-y-2 transition-colors ${
                      isChanged
                        ? 'bg-sky-bg/60 border-sky-solid'
                        : 'bg-subsurface border-line hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SupportCardThumb
                        master={master}
                        size="xs"
                        uncapLevel={draft.uncapLevel}
                        cardLevel={curLv}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="text-xs font-extrabold text-ink truncate"
                            title={master?.name || c.cardId}
                          >
                            {master?.name || c.cardId}
                          </span>
                          {isChanged && (
                            <span className="px-1.5 py-0.5 rounded-chip bg-sky-solid text-sky-on text-2xs font-black shrink-0 leading-none">
                              Editada
                            </span>
                          )}
                        </div>
                        <div className="text-2xs text-ink-secondary flex items-center gap-1.5 mt-0.5">
                          <Pennant rarity={rarity} size="xs" />
                          {master?.cardType && <SupportTypeIcon type={master.cardType} size="2xs" />}
                          <span className="font-semibold">
                            {master?.cardType === 'Wisdom'
                              ? 'Wit'
                              : master?.cardType === 'Friend'
                                ? 'Pal'
                                : master?.cardType}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-line">
                      <div className="flex items-center gap-0.5 bg-surface p-0.5 rounded-control border border-line-strong">
                        {[0, 1, 2, 3, 4].map((lb) => (
                          <button
                            key={lb}
                            type="button"
                            onClick={() => {
                              const { lbCap: nextCap } = getSupportCardLevel(rarity, lb);
                              const nextLv = curLv === lbCap ? nextCap : Math.min(curLv, nextCap);
                              updateSingleBulkDraft(c.cardId, lb, nextLv);
                            }}
                            className={`px-2 py-0.5 rounded-chip text-2xs font-black font-mono transition-colors ${
                              draft.uncapLevel === lb
                                ? 'bg-sky-solid text-sky-on'
                                : 'text-ink-secondary hover:text-ink'
                            }`}
                          >
                            {lb === 4 ? 'MLB' : `${lb}LB`}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 bg-surface px-2 py-0.5 rounded-control border border-line-strong">
                        <span className="text-2xs font-bold text-ink-secondary">Lv</span>
                        <input
                          type="number"
                          min={1}
                          max={lbCap}
                          value={curLv}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSingleBulkDraft(
                              c.cardId,
                              draft.uncapLevel,
                              Number.isFinite(val) ? val : 1
                            );
                          }}
                          className="w-11 bg-subsurface border border-line rounded-chip px-1 py-0.5 text-center text-xs font-black font-mono text-sky tabular-nums focus:outline-none focus:border-sky"
                        />
                        <span className="text-2xs font-bold font-mono text-ink-muted">
                          /{lbCap}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateSingleBulkDraft(c.cardId, draft.uncapLevel, lbCap)}
                          className="ml-0.5 text-2xs font-extrabold px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky hover:opacity-90"
                        >
                          Max
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RODAPÉ FIXO */}
        <div className="p-3.5 sm:p-4 border-t border-line bg-surface/60 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <span className="text-xs font-semibold text-ink-secondary">
            {modifiedCount === 0
              ? 'Nenhuma carta modificada ainda'
              : `${modifiedCount} ${modifiedCount === 1 ? 'carta modificada' : 'cartas modificadas'}`}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={() => setIsBulkEditCardsOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="sky"
              size="sm"
              onClick={handleSaveBulkCardEdits}
            >
              Salvar Todas as Alterações
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
