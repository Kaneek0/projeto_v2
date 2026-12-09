import React from 'react';
import { Search, X } from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import { getSupportCardLevel } from '../gameVisualHelpers';
import { Button, Input, Panel, Select } from '../ui';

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
  const baseList =
    bulkEditScope === 'selected' && selectedDeleteCardIds.length > 0
      ? ownedCards.filter((c) => selectedCardSet.has(c.cardId))
      : bulkEditScope === 'filtered'
        ? filteredOwnedCards
        : ownedCards;

  const q = bulkEditSearch.trim().toLowerCase();
  const visibleBulkCards = q
    ? baseList.filter((c) => {
        const m = repo.getSupportCard(c.cardId);
        return (
          (m?.name || c.cardId).toLowerCase().includes(q) ||
          (m?.title || '').toLowerCase().includes(q) ||
          (m?.cardType || '').toLowerCase().includes(q) ||
          (m?.rarity || '').toLowerCase().includes(q)
        );
      })
    : baseList;

  const visibleBulkIds = visibleBulkCards.map((c) => c.cardId);
  const modifiedCount = ownedCards.reduce((acc, c) => {
    const draft = bulkEditDrafts[c.cardId];
    if (!draft) return acc;
    return draft.uncapLevel !== c.uncapLevel || draft.cardLevel !== c.cardLevel ? acc + 1 : acc;
  }, 0);

  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-sky-solid rounded-card max-w-3xl w-full max-h-[90dvh] overflow-y-auto flex flex-col p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-paper">
        <div className="flex justify-between items-start gap-3 border-b border-line pb-3">
          <div>
            <h3 className="font-display font-extrabold text-lg text-ink">
              Editar Todas as Cartas de Suporte
            </h3>
            <p className="text-xs text-ink-secondary">
              Ajuste Uncap (0LB–MLB) e nível individualmente ou em massa.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar edição em lote"
            onClick={() => setIsBulkEditCardsOpen(false)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap bg-subsurface p-1 rounded-control border border-line gap-1 text-xs font-bold w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setBulkEditScope('all')}
              className={`px-3 py-1.5 rounded-control transition-colors ${
                bulkEditScope === 'all'
                  ? 'bg-sky-solid text-sky-on'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Todas ({ownedCards.length})
            </button>
            <button
              type="button"
              onClick={() => setBulkEditScope('filtered')}
              className={`px-3 py-1.5 rounded-control transition-colors ${
                bulkEditScope === 'filtered'
                  ? 'bg-sky-solid text-sky-on'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Filtradas ({filteredOwnedCards.length})
            </button>
            {selectedDeleteCardIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkEditScope('selected')}
                className={`px-3 py-1.5 rounded-control transition-colors ${
                  bulkEditScope === 'selected'
                    ? 'bg-sky-solid text-sky-on'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Selecionadas ({selectedDeleteCardIds.length})
              </button>
            )}
          </div>

          <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
            <Input
              type="text"
              value={bulkEditSearch}
              onChange={(e) => setBulkEditSearch(e.target.value)}
              placeholder="Filtrar cartas nesta lista..."
              className="pl-8 pr-7 py-2 text-xs"
            />
            {bulkEditSearch && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setBulkEditSearch('')}
                className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="bg-sky-bg border border-sky-solid/40 rounded-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-2xs font-bold text-sky uppercase">
              Aplicação Rápida em Massa ({visibleBulkIds.length}{' '}
              {visibleBulkIds.length === 1 ? 'carta' : 'cartas'})
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyBatchToBulkDrafts(visibleBulkIds, 'keep', 'max')}
                className="text-2xs font-bold px-2.5 py-1 rounded-control bg-surface border border-sky-solid/40 hover:border-sky-solid text-sky"
              >
                Maximizar Nível (Max do LB)
              </button>
              <button
                type="button"
                onClick={() => applyBatchToBulkDrafts(visibleBulkIds, '4', 'max')}
                className="text-2xs font-bold px-2.5 py-1 rounded-control bg-gold-bg border border-gold-solid/50 hover:border-gold-solid text-gold-text"
              >
                Todas MLB + Max
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <Select
              aria-label="Definir Uncap em lote"
              value={bulkApplyLb}
              onChange={(e) => setBulkApplyLb(e.target.value)}
              className="sm:col-span-4 px-2.5 py-2 text-xs font-bold"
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
              } px-2.5 py-2 text-xs font-bold`}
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
                className="sm:col-span-2 px-2 py-2 text-xs font-black text-sky text-center tabular-nums"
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

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[200px]">
          {visibleBulkCards.length === 0 ? (
            <Panel variant="subpanel" className="text-xs text-ink-muted text-center py-8">
              Nenhuma carta encontrada neste filtro.
            </Panel>
          ) : (
            visibleBulkCards.map((c) => {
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
                  className={`border rounded-control p-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between ${
                    isChanged
                      ? 'bg-sky-bg border-sky-solid'
                      : 'bg-subsurface border-line'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 w-full sm:flex-1">
                    <SupportCardThumb
                      master={master}
                      size="xs"
                      uncapLevel={draft.uncapLevel}
                      cardLevel={curLv}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-ink line-clamp-2 break-words sm:truncate">
                          {master?.name || c.cardId}
                        </span>
                        {isChanged && (
                          <span className="text-2xs font-black text-sky shrink-0">
                            · Editada
                          </span>
                        )}
                      </div>
                      <div className="text-2xs text-ink-secondary flex items-center gap-1">
                        {master?.cardType && <SupportTypeIcon type={master.cardType} size="2xs" />}
                        <span>
                          {rarity} · {master?.cardType}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full sm:w-auto sm:shrink-0 flex flex-wrap items-center justify-between sm:justify-end gap-2 border-t border-line pt-2 sm:border-t-0 sm:pt-0">
                    <div className="flex items-center gap-1 bg-surface p-0.5 rounded-control border border-line-strong">
                      {[0, 1, 2, 3, 4].map((lb) => (
                        <button
                          key={lb}
                          type="button"
                          onClick={() => updateSingleBulkDraft(c.cardId, lb, curLv)}
                          className={`px-2 py-1 rounded-chip text-2xs font-black transition-colors ${
                            draft.uncapLevel === lb
                              ? 'bg-sky-solid text-sky-on'
                              : 'text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {lb === 4 ? 'MLB' : `${lb}LB`}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 bg-surface px-2 py-1 rounded-control border border-line-strong">
                      <span className="text-2xs font-bold text-ink-secondary">
                        Lv
                      </span>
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
                        className="w-11 bg-subsurface border border-line rounded-chip px-1 py-0.5 text-center text-xs font-black text-sky tabular-nums focus:outline-none focus:border-sky"
                      />
                      <span className="text-2xs font-bold text-ink-muted">
                        /{lbCap}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSingleBulkDraft(c.cardId, draft.uncapLevel, lbCap)}
                        className="ml-1 text-2xs font-bold px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky hover:opacity-90"
                      >
                        Max
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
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
              variant="primary"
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
