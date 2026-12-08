import React from 'react';
import { Plus, Trash2, Download, Upload } from 'lucide-react';
import { Button } from './ui';
import InventoryUmasTray from './inventory/InventoryUmasTray';
import InventoryCardsTray from './inventory/InventoryCardsTray';
import InventoryParentsTray from './inventory/InventoryParentsTray';

export default function InventoryTab({
  repo,
  engine,
  ownedUmas,
  ownedCards,
  ownedParents = [],
  filteredOwnedUmas,
  filteredOwnedCards,
  filteredOwnedParents = [],
  normalizedUmaSearch,
  inventoryUmaSearch,
  setInventoryUmaSearch,
  inventoryUmaStarFilter,
  setInventoryUmaStarFilter,
  normalizedCardSearch,
  inventoryCardSearch,
  setInventoryCardSearch,
  inventoryCardRarityFilter,
  setInventoryCardRarityFilter,
  inventoryCardTypeFilter,
  setInventoryCardTypeFilter,
  normalizedParentSearch = '',
  inventoryParentSearch = '',
  setInventoryParentSearch,
  inventoryParentBlueFilter = 'ALL',
  setInventoryParentBlueFilter,
  inventoryParentSourceFilter = 'ALL',
  setInventoryParentSourceFilter,
  isUmasTrayOpen,
  setIsUmasTrayOpen,
  isCardsTrayOpen,
  setIsCardsTrayOpen,
  isParentsTrayOpen = true,
  setIsParentsTrayOpen,
  umasTrayCompact,
  setUmasTrayCompact,
  cardsTrayCompact,
  setCardsTrayCompact,
  parentsTrayCompact = false,
  setParentsTrayCompact,
  selectedDeleteUmaIds,
  setSelectedDeleteUmaIds,
  selectedDeleteCardIds,
  setSelectedDeleteCardIds,
  selectedDeleteParentIds = [],
  setSelectedDeleteParentIds,
  selectedUmaSet,
  selectedCardSet,
  selectedParentSet = new Set(),
  toggleDeleteUmaSelection,
  toggleDeleteCardSelection,
  toggleDeleteParentSelection,
  handleBulkDeleteUmas,
  handleBulkDeleteCards,
  handleBulkDeleteParents,
  handleRemoveUma,
  handleRemoveCard,
  handleRemoveParent,
  setEditingUma,
  openEditCardModal,
  openBulkEditCardsModal,
  openAddModal,
  openAddParentModal,
  openEditParentModal,
  openTransferModal,
  openClearInventoryModal,
  handleSelectBuildUma,
  setActiveTab,
  onOpenScenarioGuide,
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-ink">Meu Inventário (Global)</h2>
          <p className="text-ink-secondary text-sm">
            Gerencie as Umas, Cartas e Parentes (Legados) cadastrados no seu perfil de Treinador.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={() => openTransferModal('export')}
            >
              <Download className="w-4 h-4 text-turf" /> Exportar
            </Button>
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={() => openTransferModal('import')}
            >
              <Upload className="w-4 h-4 text-sky" /> Importar
            </Button>
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              disabled={ownedUmas.length === 0 && ownedCards.length === 0 && ownedParents.length === 0}
              onClick={openClearInventoryModal}
              className="hover:border-sakura-solid hover:text-sakura"
            >
              <Trash2 className="w-4 h-4 text-sakura" /> Limpar Inventário
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Button
              type="button"
              variant="primary"
              size="md"
              aria-label="Adicionar Umas"
              onClick={() => openAddModal('uma')}
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              <span>Umas</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="md"
              aria-label="Adicionar Cartas"
              onClick={() => openAddModal('card')}
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              <span>Cartas</span>
            </Button>

            <Button
              type="button"
              variant="tertiary"
              size="md"
              aria-label="Adicionar Parentes"
              onClick={openAddParentModal}
            >
              <Plus className="w-4 h-4 stroke-[2.75] text-sakura" />
              <span>Parentes</span>
            </Button>
          </div>
        </div>
      </div>

      <InventoryUmasTray
        repo={repo}
        ownedUmas={ownedUmas}
        filteredOwnedUmas={filteredOwnedUmas}
        normalizedUmaSearch={normalizedUmaSearch}
        inventoryUmaSearch={inventoryUmaSearch}
        setInventoryUmaSearch={setInventoryUmaSearch}
        inventoryUmaStarFilter={inventoryUmaStarFilter}
        setInventoryUmaStarFilter={setInventoryUmaStarFilter}
        isUmasTrayOpen={isUmasTrayOpen}
        setIsUmasTrayOpen={setIsUmasTrayOpen}
        umasTrayCompact={umasTrayCompact}
        setUmasTrayCompact={setUmasTrayCompact}
        selectedDeleteUmaIds={selectedDeleteUmaIds}
        setSelectedDeleteUmaIds={setSelectedDeleteUmaIds}
        selectedUmaSet={selectedUmaSet}
        toggleDeleteUmaSelection={toggleDeleteUmaSelection}
        handleBulkDeleteUmas={handleBulkDeleteUmas}
        handleRemoveUma={handleRemoveUma}
        setEditingUma={setEditingUma}
        handleSelectBuildUma={handleSelectBuildUma}
        setActiveTab={setActiveTab}
      />

      <InventoryCardsTray
        repo={repo}
        engine={engine}
        ownedCards={ownedCards}
        filteredOwnedCards={filteredOwnedCards}
        normalizedCardSearch={normalizedCardSearch}
        inventoryCardSearch={inventoryCardSearch}
        setInventoryCardSearch={setInventoryCardSearch}
        inventoryCardRarityFilter={inventoryCardRarityFilter}
        setInventoryCardRarityFilter={setInventoryCardRarityFilter}
        inventoryCardTypeFilter={inventoryCardTypeFilter}
        setInventoryCardTypeFilter={setInventoryCardTypeFilter}
        isCardsTrayOpen={isCardsTrayOpen}
        setIsCardsTrayOpen={setIsCardsTrayOpen}
        cardsTrayCompact={cardsTrayCompact}
        setCardsTrayCompact={setCardsTrayCompact}
        selectedDeleteCardIds={selectedDeleteCardIds}
        setSelectedDeleteCardIds={setSelectedDeleteCardIds}
        selectedCardSet={selectedCardSet}
        toggleDeleteCardSelection={toggleDeleteCardSelection}
        handleBulkDeleteCards={handleBulkDeleteCards}
        handleRemoveCard={handleRemoveCard}
        openEditCardModal={openEditCardModal}
        openBulkEditCardsModal={openBulkEditCardsModal}
        onOpenScenarioGuide={onOpenScenarioGuide}
      />

      <InventoryParentsTray
        repo={repo}
        ownedParents={ownedParents}
        filteredOwnedParents={filteredOwnedParents}
        normalizedParentSearch={normalizedParentSearch}
        inventoryParentSearch={inventoryParentSearch}
        setInventoryParentSearch={setInventoryParentSearch}
        inventoryParentBlueFilter={inventoryParentBlueFilter}
        setInventoryParentBlueFilter={setInventoryParentBlueFilter}
        inventoryParentSourceFilter={inventoryParentSourceFilter}
        setInventoryParentSourceFilter={setInventoryParentSourceFilter}
        isParentsTrayOpen={isParentsTrayOpen}
        setIsParentsTrayOpen={setIsParentsTrayOpen}
        parentsTrayCompact={parentsTrayCompact}
        setParentsTrayCompact={setParentsTrayCompact}
        selectedDeleteParentIds={selectedDeleteParentIds}
        setSelectedDeleteParentIds={setSelectedDeleteParentIds}
        selectedParentSet={selectedParentSet}
        toggleDeleteParentSelection={toggleDeleteParentSelection}
        handleBulkDeleteParents={handleBulkDeleteParents}
        handleRemoveParent={handleRemoveParent}
        openAddParentModal={openAddParentModal}
        openEditParentModal={openEditParentModal}
      />
    </div>
  );
}
