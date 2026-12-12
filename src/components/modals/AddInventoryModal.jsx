import React, { useEffect, useState } from 'react';
import { Search, X, Check } from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
  SupportCardStatsStrip,
} from '../GameVisuals';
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

const UNCAP_OPTIONS = [
  { lb: 0, label: '0LB' },
  { lb: 1, label: '1LB' },
  { lb: 2, label: '2LB' },
  { lb: 3, label: '3LB' },
  { lb: 4, label: 'MLB' },
];

export default function AddInventoryModal({
  repo,
  ownedUmaIdSet,
  ownedCardIdSet,
  allMasterUmas,
  allMasterCards,
  setIsAddModalOpen,
  modalType,
  modalError,
  modalSearch,
  setModalSearch,
  setFocusedAddId,
  modalUmaStarFilter,
  setModalUmaStarFilter,
  modalCardRarityFilter,
  setModalCardRarityFilter,
  modalCardTypeFilter,
  setModalCardTypeFilter,
  selectedAddIds,
  clearModalSelection,
  addBatchConfigs,
  addStar,
  addPotential,
  addUncap,
  cycleSelectedItemConfig,
  toggleUmaSelectionInModal,
  toggleCardSelectionInModal,
  filteredMasterUmas,
  filteredMasterCards,
  selectAllFilteredInModal,
  selectedAddUmaMinStars,
  updateBatchUmaStar,
  updateBatchUmaPotential,
  updateBatchCardUncap,
  selectedModalUma,
  previewUmaStar,
  previewUmaPotential,
  handleAddItem,
}) {
  const [hideOwnedCards, setHideOwnedCards] = useState(true);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsAddModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setIsAddModalOpen]);

  const isCardModal = modalType === 'card';
  const displayedMasterCards =
    isCardModal && hideOwnedCards
      ? filteredMasterCards.filter((c) => !ownedCardIdSet.has(c.id))
      : filteredMasterCards;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cadastrar ${modalType === 'uma' ? 'Cavalinhas' : 'Cartas de Suporte'}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsAddModalOpen(false);
      }}
      className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50"
    >
      <div
        className={`bg-raised border border-line border-t-4 ${
          isCardModal ? 'border-t-sky-solid max-w-4xl' : 'border-t-sakura-solid max-w-lg'
        } rounded-card w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-paper`}
      >
        <div className="p-3.5 sm:p-4 border-b border-line space-y-2.5 shrink-0">
          <div className="flex justify-between items-start gap-2.5">
            <div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-ink">
                Cadastrar {modalType === 'uma' ? 'Cavalinhas (Umas)' : 'Cartas de Suporte'}
              </h3>
              <p className="text-xs text-ink-secondary">
                {isCardModal
                  ? 'Clique nas cartas para selecionar em lote e ajuste o Uncap (0LB–MLB) com um clique.'
                  : 'Clique nos itens para selecionar vários de uma vez.'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Fechar modal de cadastro"
              title="Fechar (Esc)"
              onClick={() => setIsAddModalOpen(false)}
              className="min-h-[36px] min-w-[36px] rounded-control bg-subsurface border border-line-strong hover:border-sky text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {modalError && (
            <div className="bg-sakura-bg border border-sakura text-sakura text-xs font-semibold px-3 py-2 rounded-control">
              {modalError}
            </div>
          )}

          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
              <Input
                type="text"
                value={modalSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setModalSearch(val);
                  const q = val.trim().toLowerCase();
                  if (modalType === 'uma') {
                    const match = allMasterUmas.find(
                      (u) =>
                        (modalUmaStarFilter === 'ALL' ||
                          (u.baseRarity || 1) === Number(modalUmaStarFilter)) &&
                        (u.name.toLowerCase().includes(q) ||
                          (u.title || '').toLowerCase().includes(q))
                    );
                    if (match) setFocusedAddId(match.id);
                  } else {
                    const match = allMasterCards.find(
                      (c) =>
                        (modalCardRarityFilter === 'ALL' || c.rarity === modalCardRarityFilter) &&
                        (modalCardTypeFilter === 'ALL' || c.cardType === modalCardTypeFilter) &&
                        (c.name.toLowerCase().includes(q) ||
                          (c.title || '').toLowerCase().includes(q) ||
                          (c.cardType || '').toLowerCase().includes(q) ||
                          (c.rarity || '').toLowerCase().includes(q))
                    );
                    if (match) setFocusedAddId(match.id);
                  }
                }}
                placeholder={
                  modalType === 'uma'
                    ? 'Buscar entre Umas (ex: Kitasan, Oguri...)'
                    : 'Buscar por nome, título, tipo ou raridade...'
                }
                className="pl-8 pr-8 py-1.5 text-xs"
              />
              {modalSearch && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => setModalSearch('')}
                  className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {modalType === 'uma' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', '1', '2', '3'].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setModalUmaStarFilter(star)}
                    className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                      modalUmaStarFilter === star
                        ? 'bg-sakura-solid text-sakura-on border-sakura'
                        : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
                    }`}
                  >
                    {star === 'ALL' ? 'Todas ★' : `${star}★`}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
                      <button
                        key={rar}
                        type="button"
                        aria-pressed={modalCardRarityFilter === rar}
                        onClick={() => setModalCardRarityFilter(rar)}
                        className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                          modalCardRarityFilter === rar
                            ? 'bg-sky-solid text-sky-on border-sky'
                            : 'bg-subsurface text-ink-secondary border-line hover:border-sky'
                        }`}
                      >
                        {rar === 'ALL' ? 'Todas' : rar}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-pressed={hideOwnedCards}
                    onClick={() => setHideOwnedCards((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                      hideOwnedCards
                        ? 'bg-turf-bg text-turf border-turf/50'
                        : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
                    }`}
                  >
                    {hideOwnedCards ? 'Ocultando já cadastradas' : 'Mostrar já cadastradas'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {CARD_TYPE_PILLS.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      aria-pressed={modalCardTypeFilter === tp.id}
                      onClick={() => setModalCardTypeFilter(tp.id)}
                      className={`px-2 py-1 rounded-control text-2xs font-bold border inline-flex items-center gap-1 transition-colors ${
                        modalCardTypeFilter === tp.id
                          ? 'bg-sky-solid text-sky-on border-sky'
                          : 'bg-subsurface text-ink-secondary border-line hover:border-sky'
                      }`}
                    >
                      {tp.id !== 'ALL' && <SupportTypeIcon type={tp.id} size="2xs" />}
                      <span>{tp.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-3">

        {selectedAddIds.length > 0 && (
          <Panel variant="subpanel" className="p-2.5 space-y-2">
            <div className="flex items-center justify-between text-2xs">
              <span
                className={`font-bold ${
                  modalType === 'uma' ? 'text-sakura' : 'text-sky'
                }`}
              >
                Selecionadas ({selectedAddIds.length}) — toque no nível para alternar
              </span>
              <button
                type="button"
                onClick={clearModalSelection}
                className="text-ink-secondary hover:text-ink font-bold"
              >
                Limpar
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
              {selectedAddIds.map((id) => {
                const item = modalType === 'uma' ? repo.getUma(id) : repo.getSupportCard(id);
                const badgeLabel =
                  modalType === 'uma'
                    ? `${addBatchConfigs[id]?.starUnlock ?? Math.max(addStar, item?.baseRarity || 1)}★`
                    : `${addBatchConfigs[id]?.uncapLevel ?? addUncap}LB`;
                return (
                  <div
                    key={id}
                    className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-chip border text-2xs ${
                      modalType === 'uma'
                        ? 'bg-stat-guts-bg border-sakura-solid/40 text-stat-guts-text'
                        : 'bg-stat-speed-bg border-sky-solid/40 text-stat-speed-text'
                    }`}
                  >
                    <span className="truncate max-w-[125px] font-semibold">
                      {item?.name || id}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleSelectedItemConfig(id)}
                      title="Clique para alternar nível"
                      className="px-1.5 py-0.2 rounded-chip bg-surface border border-gold-solid/50 text-gold-text font-black text-2xs hover:bg-stat-power-bg"
                    >
                      {badgeLabel}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remover ${item?.name || id} da seleção`}
                      onClick={() =>
                        modalType === 'uma'
                          ? toggleUmaSelectionInModal(id)
                          : toggleCardSelectionInModal(id)
                      }
                      className="text-ink-muted hover:text-ink p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </Panel>
        )}

        {modalType === 'uma' ? (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-2xs font-bold text-ink-secondary uppercase">
                  Selecionar Cavalinhas ({filteredMasterUmas.length})
                </label>
                <button
                  type="button"
                  onClick={selectAllFilteredInModal}
                  className="text-2xs font-bold text-sakura hover:text-sakura"
                >
                  Selecionar visíveis
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {filteredMasterUmas.length === 0 ? (
                  <Panel variant="subpanel" className="text-xs text-ink-muted text-center py-5">
                    Nenhuma cavalinha encontrada.
                  </Panel>
                ) : (
                  filteredMasterUmas.map((u) => {
                    const isSelected = selectedAddIds.includes(u.id);
                    const alreadyOwned = ownedUmaIdSet.has(u.id);
                    const cfgStar = addBatchConfigs[u.id]?.starUnlock;
                    const cfgPot = addBatchConfigs[u.id]?.potentialLevel;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => toggleUmaSelectionInModal(u.id)}
                        className={`w-full px-2.5 py-2 rounded-control border flex items-center gap-2.5 text-left transition-all ${
                          alreadyOwned
                            ? 'bg-subsurface border-line opacity-65 cursor-default'
                            : isSelected
                              ? 'bg-sakura-bg border-sakura'
                              : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                            alreadyOwned
                              ? 'bg-turf-bg border-turf text-turf'
                              : isSelected
                                ? 'bg-sakura-solid border-sakura-solid text-sakura-on'
                                : 'bg-subsurface border border-line-strong text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <UmaAvatar
                          master={u}
                          size="xs"
                          starLevel={
                            isSelected
                              ? Math.max(cfgStar ?? addStar, u.baseRarity || 1)
                              : u.baseRarity || 1
                          }
                          potentialLevel={isSelected ? (cfgPot ?? addPotential) : undefined}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-ink truncate">
                            {u.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-2xs">
                            <span className="text-gold-text font-bold shrink-0">
                              {u.baseRarity || 1}★
                            </span>
                            {u.title && (
                              <span className="text-sakura font-semibold truncate">
                                [{u.title}]
                              </span>
                            )}
                            {alreadyOwned && (
                              <span className="text-turf font-semibold shrink-0">
                                · No inventário
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="add-batch-uma-star"
                  className="text-2xs font-bold text-ink-secondary uppercase block mb-1"
                >
                  Star Unlock (Lote)
                </label>
                <Select
                  id="add-batch-uma-star"
                  aria-label="Star Unlock em lote"
                  value={Math.max(addStar, selectedAddUmaMinStars)}
                  onChange={(e) =>
                    updateBatchUmaStar(Math.max(Number(e.target.value), selectedAddUmaMinStars))
                  }
                  className="p-2 text-xs font-bold"
                >
                  {[1, 2, 3, 4, 5]
                    .filter((s) => s >= selectedAddUmaMinStars)
                    .map((s) => (
                      <option key={s} value={s}>
                        {s}★
                      </option>
                    ))}
                </Select>
              </div>

              <div>
                <label
                  htmlFor="add-batch-uma-potential"
                  className="text-2xs font-bold text-ink-secondary uppercase block mb-1"
                >
                  Awakening Potential (Lote)
                </label>
                <Select
                  id="add-batch-uma-potential"
                  aria-label="Awakening Potential em lote"
                  value={addPotential}
                  onChange={(e) => updateBatchUmaPotential(Number(e.target.value))}
                  className="p-2 text-xs font-bold"
                >
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>
                      Level {p}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {selectedModalUma && (
              <div className="space-y-2 pt-1">
                <div className="text-2xs font-bold text-ink-secondary uppercase">
                  Prévia: {selectedModalUma.name}
                </div>
                <UmaStarStatsBar
                  master={selectedModalUma}
                  starLevel={previewUmaStar}
                  layout="rows"
                />
                <UmaAptitudesPanel master={selectedModalUma} />
                <UmaAwakeningSkillsList
                  master={selectedModalUma}
                  potentialLevel={previewUmaPotential}
                  compact
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {(() => {
              const selectableCards = displayedMasterCards.filter(
                (c) => !ownedCardIdSet.has(c.id)
              );
              const allSelectableChosen =
                selectableCards.length > 0 &&
                selectableCards.every((c) => selectedAddIds.includes(c.id));
              return (
                <div className="flex items-center justify-between gap-2">
                  <label className="text-2xs font-bold text-ink-secondary uppercase">
                    Catálogo ({displayedMasterCards.length}{' '}
                    {displayedMasterCards.length === 1 ? 'carta' : 'cartas'})
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectableCards.length === 0 || allSelectableChosen}
                      onClick={selectAllFilteredInModal}
                      className={`text-2xs font-bold transition-colors ${
                        selectableCards.length === 0 || allSelectableChosen
                          ? 'text-ink-muted opacity-50 cursor-not-allowed'
                          : 'text-sky hover:opacity-80'
                      }`}
                    >
                      Selecionar visíveis
                    </button>
                    <span className="text-line-strong text-2xs">·</span>
                    <button
                      type="button"
                      disabled={selectedAddIds.length === 0}
                      onClick={clearModalSelection}
                      className={`text-2xs font-bold transition-colors ${
                        selectedAddIds.length === 0
                          ? 'text-ink-muted opacity-50 cursor-not-allowed'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      Limpar seleção
                    </button>
                  </div>
                </div>
              );
            })()}

            {displayedMasterCards.length === 0 ? (
              <Panel variant="subpanel" className="text-xs text-ink-muted text-center py-8">
                {hideOwnedCards && filteredMasterCards.length > 0
                  ? 'Todas as cartas deste filtro já estão no seu inventário.'
                  : 'Nenhuma carta encontrada.'}
              </Panel>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {displayedMasterCards.map((c) => {
                  const isSelected = selectedAddIds.includes(c.id);
                  const alreadyOwned = ownedCardIdSet.has(c.id);
                  const cfgUncap = addBatchConfigs[c.id]?.uncapLevel ?? addUncap;
                  return (
                    <div
                      key={c.id}
                      className={`px-2.5 py-2 rounded-control border flex items-center gap-2.5 transition-all ${
                        alreadyOwned
                          ? 'bg-subsurface border-line opacity-60'
                          : isSelected
                            ? 'bg-sky-bg border-sky shadow-paper'
                            : 'bg-subsurface border-line hover:border-line-strong'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCardSelectionInModal(c.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                            alreadyOwned
                              ? 'bg-turf-bg border-turf text-turf'
                              : isSelected
                                ? 'bg-sky-solid border-sky-solid text-sky-on'
                                : 'bg-surface border-line-strong text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <SupportCardThumb
                          master={c}
                          size="xs"
                          uncapLevel={isSelected ? cfgUncap : undefined}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-ink truncate" title={c.name}>
                            {c.name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-2xs text-ink-secondary">
                            <Pennant rarity={c.rarity} size="xs" />
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <SupportTypeIcon type={c.cardType} size="2xs" />
                              {c.cardType === 'Wisdom'
                                ? 'Wit'
                                : c.cardType === 'Friend'
                                  ? 'Pal'
                                  : c.cardType}
                            </span>
                            {alreadyOwned && (
                              <span className="text-turf font-semibold">· No inventário</span>
                            )}
                          </div>
                          <SupportCardStatsStrip
                            master={c}
                            uncapLevel={isSelected ? cfgUncap : addUncap}
                            variant="inline"
                            className="mt-1"
                          />
                        </div>
                      </button>

                      {isSelected && !alreadyOwned && (
                        <button
                          type="button"
                          onClick={() => cycleSelectedItemConfig(c.id)}
                          title="Clique para alternar o Uncap (0LB–MLB)"
                          className="px-2 py-1 rounded-control bg-surface border border-gold-solid/60 text-gold-text font-mono font-black text-2xs hover:bg-gold-bg shrink-0"
                        >
                          {cfgUncap === 4 ? 'MLB' : `${cfgUncap}LB`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        </div>

        <div className="p-3.5 sm:p-4 border-t border-line bg-surface/60 space-y-2.5 shrink-0">
          {isCardModal && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-2xs font-extrabold text-ink-secondary uppercase">
                Uncap Padrão (Lote):
              </span>
              <div className="inline-flex items-center gap-1 bg-subsurface p-0.5 rounded-control border border-line">
                {UNCAP_OPTIONS.map((opt) => (
                  <button
                    key={opt.lb}
                    type="button"
                    aria-pressed={addUncap === opt.lb}
                    onClick={() => updateBatchCardUncap(opt.lb)}
                    className={`px-2.5 py-1 rounded-chip text-2xs font-black font-mono transition-colors ${
                      addUncap === opt.lb
                        ? 'bg-sky-solid text-sky-on'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            type="button"
            variant={modalType === 'uma' ? 'primary' : 'sky'}
            size="md"
            onClick={handleAddItem}
            disabled={selectedAddIds.length === 0}
            className="w-full"
          >
            {selectedAddIds.length === 0
              ? `Selecione ${modalType === 'uma' ? 'uma ou mais cavalinhas' : 'uma ou mais cartas'}`
              : `Adicionar ${selectedAddIds.length} ${
                  modalType === 'uma'
                    ? selectedAddIds.length === 1
                      ? 'Cavalinha'
                      : 'Cavalinhas'
                    : selectedAddIds.length === 1
                      ? 'Carta'
                      : 'Cartas'
                } ao Inventário`}
          </Button>
        </div>
      </div>
    </div>
  );
}
