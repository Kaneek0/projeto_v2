import React from 'react';
import {
  Trash2,
  Edit3,
  X,
  Search,
  ChevronDown,
  Check,
  LayoutGrid,
  List,
  Eye,
} from 'lucide-react';
import {
  UmaAvatar,
  UmaCrestIcon,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
} from '../GameVisuals';
import { Button, Input, Panel, SakuraPetals, Select } from '../ui';

export default function InventoryUmasTray({
  repo,
  ownedUmas,
  filteredOwnedUmas,
  normalizedUmaSearch,
  inventoryUmaSearch,
  setInventoryUmaSearch,
  inventoryUmaStarFilter,
  setInventoryUmaStarFilter,
  isUmasTrayOpen,
  setIsUmasTrayOpen,
  umasTrayCompact,
  setUmasTrayCompact,
  selectedDeleteUmaIds,
  setSelectedDeleteUmaIds,
  selectedUmaSet,
  toggleDeleteUmaSelection,
  handleBulkDeleteUmas,
  handleRemoveUma,
  setEditingUma,
  openBulkEditUmasModal,
  handleSelectBuildUma,
  setActiveTab,
}) {
  return (
    <Panel accent="sakura" className="overflow-hidden">
      <div className="px-3 py-3 sm:px-5 sm:py-4 flex flex-wrap justify-between items-center gap-3 bg-surface">
        <button
          type="button"
          aria-expanded={isUmasTrayOpen}
          onClick={() => setIsUmasTrayOpen((prev) => !prev)}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="p-1.5 rounded-control bg-subsurface border border-line text-sakura group-hover:border-sakura-solid transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isUmasTrayOpen ? '' : '-rotate-90'
              }`}
            />
          </span>
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2.5 text-sakura">
            <span className="w-8 h-8 rounded-control bg-stat-guts-bg border border-sakura-solid/35 flex items-center justify-center shrink-0">
              <UmaCrestIcon className="w-5 h-5 text-sakura" />
            </span>
            <span className="flex items-center gap-2">
              <span>Umas</span>
              <span className="px-2 py-0.5 rounded-pill bg-subsurface border border-line font-mono text-xs font-extrabold text-ink-secondary tabular-nums">
                {normalizedUmaSearch || inventoryUmaStarFilter !== 'ALL'
                  ? `${filteredOwnedUmas.length}/${ownedUmas.length}`
                  : ownedUmas.length}
              </span>
            </span>
          </h3>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {ownedUmas.length > 0 && openBulkEditUmasModal && (
            <button
              type="button"
              onClick={() => {
                const hasFilter =
                  Boolean(normalizedUmaSearch) || inventoryUmaStarFilter !== 'ALL';
                openBulkEditUmasModal(hasFilter ? 'filtered' : 'all');
              }}
              className="px-3 py-1.5 rounded-control bg-sakura-bg border border-sakura/60 hover:bg-sakura-solid hover:text-sakura-on hover:border-sakura-solid text-xs font-bold text-sakura flex items-center gap-1.5 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar todas ({ownedUmas.length})
            </button>
          )}
          {isUmasTrayOpen && (
            <button
              type="button"
              aria-pressed={umasTrayCompact}
              onClick={() => setUmasTrayCompact((prev) => !prev)}
              title={umasTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'}
              className={`px-3 py-1.5 rounded-control border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                umasTrayCompact
                  ? 'bg-sakura-bg border-sakura text-sakura'
                  : 'bg-surface border-line-strong text-ink-secondary hover:border-sakura hover:text-sakura'
              }`}
            >
              {umasTrayCompact ? (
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
            aria-expanded={isUmasTrayOpen}
            aria-label={`${isUmasTrayOpen ? 'Recolher' : 'Abrir'} bandeja de Umas`}
            onClick={() => setIsUmasTrayOpen((prev) => !prev)}
          >
            {isUmasTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
          </Button>
        </div>
      </div>

      {!isUmasTrayOpen ? (
        <button
          type="button"
          onClick={() => setIsUmasTrayOpen(true)}
          className="w-full px-3 pb-3 pt-2 sm:px-5 sm:pb-4 border-t border-line flex items-center justify-between gap-3 text-left hover:bg-surface-hover transition-colors"
        >
          <div className="flex items-center gap-2 overflow-hidden min-w-0 flex-1">
            {ownedUmas.slice(0, 10).map((u, idx) => {
              const m = repo.getUma(u.umaId);
              return (
                <div key={u.umaId} className={idx >= 3 ? 'hidden sm:block shrink-0' : 'shrink-0'}>
                  <UmaAvatar master={m} size="xs" starLevel={u.starUnlock} />
                </div>
              );
            })}
            {ownedUmas.length > 3 && (
              <span className="inline-flex sm:hidden px-2 py-1 rounded-control bg-sakura-bg border border-sakura text-xs font-bold text-sakura shrink-0 whitespace-nowrap">
                +{ownedUmas.length - 3}
              </span>
            )}
            {ownedUmas.length > 10 && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-control bg-sakura-bg border border-sakura text-xs font-bold text-sakura shrink-0 whitespace-nowrap">
                +{ownedUmas.length - 10}
              </span>
            )}
            {ownedUmas.length === 0 && (
              <span className="text-xs text-ink-muted">Nenhuma cavalinha cadastrada.</span>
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
                value={inventoryUmaSearch}
                onChange={(e) => setInventoryUmaSearch(e.target.value)}
                placeholder="Buscar cavalinha, título ou skill..."
                className="bg-surface pl-8 pr-7 py-1.5 text-xs focus:border-sakura"
              />
              {inventoryUmaSearch && (
                <button
                  type="button"
                  onClick={() => setInventoryUmaSearch('')}
                  aria-label="Limpar busca de Umas"
                  className="absolute right-2 top-2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <Select
              value={inventoryUmaStarFilter}
              onChange={(e) => setInventoryUmaStarFilter(e.target.value)}
              aria-label="Filtrar Umas por estrelas"
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-sakura"
            >
              <option value="ALL">Todas ★</option>
              {[1, 2, 3, 4, 5].map((s) => (
                <option key={s} value={String(s)}>
                  {s}★
                </option>
              ))}
            </Select>

            {filteredOwnedUmas.length > 0 &&
              (() => {
                const allVisibleSelected = filteredOwnedUmas.every((u) =>
                  selectedUmaSet.has(u.umaId)
                );
                return (
                  <button
                    type="button"
                    aria-pressed={allVisibleSelected}
                    onClick={() => {
                      if (allVisibleSelected) {
                        const visibleSet = new Set(filteredOwnedUmas.map((u) => u.umaId));
                        setSelectedDeleteUmaIds((prev) =>
                          prev.filter((id) => !visibleSet.has(id))
                        );
                      } else {
                        setSelectedDeleteUmaIds((prev) =>
                          Array.from(
                            new Set([...prev, ...filteredOwnedUmas.map((u) => u.umaId)])
                          )
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-control border text-xs font-bold transition-colors ${
                      allVisibleSelected
                        ? 'bg-sakura-bg border-sakura text-sakura'
                        : 'bg-subsurface border-line-strong text-ink-secondary hover:border-sakura'
                    }`}
                  >
                    {allVisibleSelected
                      ? 'Desmarcar visíveis'
                      : `Selecionar visíveis (${filteredOwnedUmas.length})`}
                  </button>
                );
              })()}
          </div>

          {selectedDeleteUmaIds.length > 0 && (
            <div className="bg-sakura-bg border border-sakura rounded-control px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-sakura">
                {selectedDeleteUmaIds.length}{' '}
                {selectedDeleteUmaIds.length === 1
                  ? 'cavalinha selecionada'
                  : 'cavalinhas selecionadas'}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setSelectedDeleteUmaIds([])}
                >
                  Limpar seleção
                </Button>
                {openBulkEditUmasModal && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => openBulkEditUmasModal('selected')}
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar {selectedDeleteUmaIds.length}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={handleBulkDeleteUmas}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteUmaIds.length}
                </Button>
              </div>
            </div>
          )}

          {filteredOwnedUmas.length === 0 ? (
            <Panel
              variant="subpanel"
              className="relative overflow-hidden py-8 px-4 text-center space-y-2"
            >
              <SakuraPetals />
              <p className="relative z-10 text-xs font-semibold text-ink-secondary">
                Nenhuma corredora encontrada para este filtro. Ajuste a busca ou cadastre uma nova Uma.
              </p>
              {(inventoryUmaSearch || inventoryUmaStarFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setInventoryUmaSearch('');
                    setInventoryUmaStarFilter('ALL');
                  }}
                  className="relative z-10 min-h-[40px] sm:min-h-0 px-3 text-xs font-bold text-sakura hover:underline"
                >
                  Limpar filtros
                </button>
              )}
            </Panel>
          ) : (
            <div>
              {umasTrayCompact ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2.5">
                  {filteredOwnedUmas.map((u) => {
                    const master = repo.getUma(u.umaId);
                    const isSelected = selectedUmaSet.has(u.umaId);
                    return (
                      <div
                        key={u.umaId}
                        className={`border p-2.5 rounded-card flex flex-col gap-2 transition-colors ${
                          isSelected
                            ? 'border-sakura ring-1 ring-sakura/30 bg-sakura-bg/40'
                            : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Selecionar ${master?.name || u.umaId}`}
                            onClick={() => toggleDeleteUmaSelection(u.umaId)}
                            title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                            className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-sakura-solid border-sakura text-sakura-on'
                                : 'bg-surface border-line-strong text-transparent hover:border-sakura'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <UmaAvatar
                            master={master}
                            size="sm"
                            starLevel={u.starUnlock}
                            potentialLevel={u.potentialLevel}
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              title={master?.name || u.umaId}
                              className="font-bold text-ink text-xs line-clamp-2 min-h-[2rem] leading-tight"
                            >
                              {master?.name || u.umaId}
                            </div>
                            {master?.title && (
                              <div className="text-2xs text-sakura font-semibold truncate">
                                [{master.title}]
                              </div>
                            )}
                            <div className="text-2xs mt-1 flex flex-wrap items-center gap-1">
                              <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text font-mono text-2xs font-extrabold">
                                {u.starUnlock}★
                              </span>
                              <span className="px-1.5 py-0.5 rounded-chip bg-surface border border-line text-ink-secondary font-mono text-2xs font-bold">
                                Lv{u.potentialLevel}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1.5 mt-auto border-t border-line">
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectBuildUma(u.umaId, 'owned');
                              setActiveTab('build');
                            }}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-surface border border-line hover:border-turf text-turf rounded-control inline-flex items-center justify-center"
                            title="Analisar Uma & Gerar Build"
                            aria-label={`Analisar ${master?.name || u.umaId}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUma({ ...u })}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-surface border border-line hover:border-line-strong rounded-control text-ink-secondary inline-flex items-center justify-center"
                            title="Editar"
                            aria-label={`Editar ${master?.name || u.umaId}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveUma(u.umaId)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 bg-surface border border-sakura/35 hover:bg-sakura-bg text-sakura rounded-control inline-flex items-center justify-center"
                            title="Remover"
                            aria-label={`Remover ${master?.name || u.umaId}`}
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
                  {filteredOwnedUmas.map((u) => {
                    const master = repo.getUma(u.umaId);
                    const isSelected = selectedUmaSet.has(u.umaId);
                    return (
                      <div
                        key={u.umaId}
                        className={`border p-4 rounded-card flex flex-col gap-3 h-full transition-colors ${
                          isSelected
                            ? 'border-sakura ring-1 ring-sakura/30 bg-sakura-bg/40'
                            : 'bg-surface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Selecionar ${master?.name || u.umaId}`}
                              onClick={() => toggleDeleteUmaSelection(u.umaId)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                              className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-sakura-solid border-sakura text-sakura-on'
                                  : 'bg-subsurface border-line-strong text-transparent hover:border-sakura'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text font-mono text-2xs font-extrabold whitespace-nowrap">
                              {u.starUnlock}★
                            </span>
                            <span className="px-2 py-0.5 rounded-chip bg-subsurface border border-line text-ink-secondary font-mono text-2xs font-bold whitespace-nowrap">
                              Awk Lv {u.potentialLevel}
                            </span>
                          </div>

                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectBuildUma(u.umaId, 'owned');
                                setActiveTab('build');
                              }}
                              title="Analisar Uma & Gerar Build"
                              aria-label={`Analisar ${master?.name || u.umaId}`}
                              className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 bg-turf-bg border border-turf/40 hover:opacity-90 text-turf rounded-control transition-colors inline-flex items-center justify-center"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUma({ ...u })}
                              title="Editar Estrelas e Potential"
                              aria-label={`Editar ${master?.name || u.umaId}`}
                              className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 bg-subsurface border border-line-strong hover:border-ink-muted rounded-control text-ink-secondary inline-flex items-center justify-center"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveUma(u.umaId)}
                              title="Remover"
                              aria-label={`Remover ${master?.name || u.umaId}`}
                              className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 bg-subsurface border border-sakura/35 hover:bg-sakura-bg text-sakura rounded-control inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 min-w-0">
                          <UmaAvatar
                            master={master}
                            size="md"
                            starLevel={u.starUnlock}
                            potentialLevel={u.potentialLevel}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <h4
                              title={master?.name || u.umaId}
                              className="font-extrabold text-ink text-sm truncate leading-snug"
                            >
                              {master?.name || u.umaId}
                            </h4>
                            <div className="text-2xs text-sakura font-semibold truncate">
                              {master?.title ? `[${master.title}]` : '\u00A0'}
                            </div>
                          </div>
                        </div>

                        <UmaStarStatsBar
                          master={master}
                          starLevel={u.starUnlock}
                          layout="rows"
                        />
                        <UmaAptitudesPanel master={master} />
                        <UmaAwakeningSkillsList
                          master={master}
                          potentialLevel={u.potentialLevel}
                          compact
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
