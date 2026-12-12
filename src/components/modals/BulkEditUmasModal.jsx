import React from 'react';
import { Search, X } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { Button, Input, Select } from '../ui';

export default function BulkEditUmasModal({
  repo,
  ownedUmas,
  filteredOwnedUmas,
  selectedDeleteUmaIds,
  selectedUmaSet,
  setIsBulkEditUmasOpen,
  bulkEditUmasScope,
  setBulkEditUmasScope,
  bulkEditUmasSearch,
  setBulkEditUmasSearch,
  bulkEditUmasDrafts,
  bulkApplyUmaStar,
  setBulkApplyUmaStar,
  bulkApplyUmaPotential,
  setBulkApplyUmaPotential,
  applyBatchToBulkUmaDrafts,
  updateSingleBulkUmaDraft,
  handleSaveBulkUmaEdits,
}) {
  const baseList =
    bulkEditUmasScope === 'selected' && selectedDeleteUmaIds.length > 0
      ? ownedUmas.filter((u) => selectedUmaSet.has(u.umaId))
      : bulkEditUmasScope === 'filtered'
        ? filteredOwnedUmas
        : ownedUmas;

  const q = bulkEditUmasSearch.trim().toLowerCase();
  const visibleBulkUmas = q
    ? baseList.filter((u) => {
        const m = repo.getUma(u.umaId);
        return (
          (m?.name || u.umaId).toLowerCase().includes(q) ||
          (m?.title || '').toLowerCase().includes(q)
        );
      })
    : baseList;

  const visibleBulkIds = visibleBulkUmas.map((u) => u.umaId);
  const modifiedCount = ownedUmas.reduce((acc, u) => {
    const draft = bulkEditUmasDrafts[u.umaId];
    if (!draft) return acc;
    return draft.starUnlock !== u.starUnlock || draft.potentialLevel !== u.potentialLevel
      ? acc + 1
      : acc;
  }, 0);

  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-sakura-solid rounded-card max-w-3xl w-full max-h-[90dvh] overflow-y-auto flex flex-col p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-paper">
        <div className="flex justify-between items-start gap-3 border-b border-line pb-3">
          <div>
            <h3 className="font-display font-extrabold text-lg text-ink">
              Editar Todas as Umas
            </h3>
            <p className="text-xs text-ink-secondary">
              Ajuste Estrelas (1★–5★) e Awakening Potential (Lv 1–5) individualmente ou em massa.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar edição em lote de Umas"
            onClick={() => setIsBulkEditUmasOpen(false)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap bg-subsurface p-1 rounded-control border border-line gap-1 text-xs font-bold w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setBulkEditUmasScope('all')}
              className={`px-3 py-1.5 rounded-control transition-colors ${
                bulkEditUmasScope === 'all'
                  ? 'bg-sakura-solid text-sakura-on'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Todas ({ownedUmas.length})
            </button>
            <button
              type="button"
              onClick={() => setBulkEditUmasScope('filtered')}
              className={`px-3 py-1.5 rounded-control transition-colors ${
                bulkEditUmasScope === 'filtered'
                  ? 'bg-sakura-solid text-sakura-on'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Filtradas ({filteredOwnedUmas.length})
            </button>
            {selectedDeleteUmaIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkEditUmasScope('selected')}
                className={`px-3 py-1.5 rounded-control transition-colors ${
                  bulkEditUmasScope === 'selected'
                    ? 'bg-sakura-solid text-sakura-on'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Selecionadas ({selectedDeleteUmaIds.length})
              </button>
            )}
          </div>

          <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
            <Input
              type="text"
              value={bulkEditUmasSearch}
              onChange={(e) => setBulkEditUmasSearch(e.target.value)}
              placeholder="Filtrar Umas nesta lista..."
              className="pl-8 pr-7 py-2 text-xs focus:border-sakura"
            />
            {bulkEditUmasSearch && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setBulkEditUmasSearch('')}
                className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="bg-sakura-bg border border-sakura/40 rounded-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-2xs font-bold text-sakura uppercase">
              Aplicação Rápida em Massa ({visibleBulkIds.length}{' '}
              {visibleBulkIds.length === 1 ? 'Uma' : 'Umas'})
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyBatchToBulkUmaDrafts(visibleBulkIds, 'keep', '5')}
                className="text-2xs font-bold px-2.5 py-1 rounded-control bg-surface border border-sakura/40 hover:border-sakura text-sakura"
              >
                Maximizar Potential (Lv 5)
              </button>
              <button
                type="button"
                onClick={() => applyBatchToBulkUmaDrafts(visibleBulkIds, '5', '5')}
                className="text-2xs font-bold px-2.5 py-1 rounded-control bg-gold-bg border border-gold-solid/50 hover:border-gold-solid text-gold-text"
              >
                Todas 5★ + Lv 5
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Definir estrelas em massa"
              value={bulkApplyUmaStar}
              onChange={(e) => setBulkApplyUmaStar(e.target.value)}
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-sakura"
            >
              <option value="keep">Manter Estrelas</option>
              {[1, 2, 3, 4, 5].map((s) => (
                <option key={s} value={String(s)}>
                  Definir {s}★ (mín. base)
                </option>
              ))}
            </Select>

            <Select
              aria-label="Definir Awakening Potential em massa"
              value={bulkApplyUmaPotential}
              onChange={(e) => setBulkApplyUmaPotential(e.target.value)}
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-sakura"
            >
              <option value="keep">Manter Potential</option>
              {[1, 2, 3, 4, 5].map((lv) => (
                <option key={lv} value={String(lv)}>
                  Awakening Lv {lv}
                </option>
              ))}
            </Select>

            <Button
              type="button"
              variant="danger"
              size="xs"
              disabled={
                visibleBulkIds.length === 0 ||
                (bulkApplyUmaStar === 'keep' && bulkApplyUmaPotential === 'keep')
              }
              onClick={() =>
                applyBatchToBulkUmaDrafts(visibleBulkIds, bulkApplyUmaStar, bulkApplyUmaPotential)
              }
            >
              Aplicar a {visibleBulkIds.length}
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
          {visibleBulkUmas.length === 0 ? (
            <div className="text-center py-8 text-xs text-ink-muted">
              Nenhuma Uma corresponde a este filtro.
            </div>
          ) : (
            visibleBulkUmas.map((u) => {
              const master = repo.getUma(u.umaId);
              const minStar = Math.max(1, Math.min(5, Number(master?.baseRarity) || 1));
              const draft = bulkEditUmasDrafts[u.umaId] || {
                starUnlock: u.starUnlock,
                potentialLevel: u.potentialLevel,
              };
              const isModified =
                draft.starUnlock !== u.starUnlock || draft.potentialLevel !== u.potentialLevel;

              return (
                <div
                  key={u.umaId}
                  className={`flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-control border transition-colors ${
                    isModified
                      ? 'bg-sakura-bg/50 border-sakura'
                      : 'bg-subsurface border-line'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <UmaAvatar
                      master={master}
                      size="xs"
                      starLevel={draft.starUnlock}
                      potentialLevel={draft.potentialLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-ink truncate">
                        {master?.name || u.umaId}
                      </div>
                      {master?.title && (
                        <div className="text-2xs text-sakura font-semibold truncate">
                          [{master.title}]
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      aria-label={`Estrelas de ${master?.name || u.umaId}`}
                      value={String(draft.starUnlock)}
                      onChange={(e) =>
                        updateSingleBulkUmaDraft(
                          u.umaId,
                          Number(e.target.value),
                          draft.potentialLevel
                        )
                      }
                      className="w-auto bg-surface px-2 py-1 text-xs font-mono font-extrabold text-gold-text focus:border-sakura"
                    >
                      {[1, 2, 3, 4, 5]
                        .filter((s) => s >= minStar)
                        .map((s) => (
                          <option key={s} value={String(s)}>
                            {s}★
                          </option>
                        ))}
                    </Select>

                    <Select
                      aria-label={`Potential de ${master?.name || u.umaId}`}
                      value={String(draft.potentialLevel)}
                      onChange={(e) =>
                        updateSingleBulkUmaDraft(u.umaId, draft.starUnlock, Number(e.target.value))
                      }
                      className="w-auto bg-surface px-2 py-1 text-xs font-mono font-bold text-ink focus:border-sakura"
                    >
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <option key={lv} value={String(lv)}>
                          Awk Lv {lv}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
          <span className="text-xs font-bold text-ink-secondary">
            {modifiedCount === 0
              ? 'Nenhuma alteração pendente'
              : `${modifiedCount} ${modifiedCount === 1 ? 'Uma modificada' : 'Umas modificadas'}`}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={() => setIsBulkEditUmasOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleSaveBulkUmaEdits}
            >
              Salvar alterações
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
