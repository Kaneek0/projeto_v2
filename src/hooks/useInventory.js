import { useReducer, useEffect, useMemo, useDeferredValue } from 'react';
import {
  createInitialInventoryState,
  inventoryReducer,
} from './inventory/inventoryStorage';
import {
  selectFilteredInventory,
  selectModalDerivedValues,
} from './inventory/inventorySelectors';
import { useInventoryAddModal } from './inventory/useInventoryAddModal';
import { useInventoryMutations } from './inventory/useInventoryMutations';
import { useInventoryBulkEdit } from './inventory/useInventoryBulkEdit';
import { useInventoryTransfer } from './inventory/useInventoryTransfer';

export function useInventory({
  repo,
  isRepoReady = true,
  arenaStyleOverrides,
  setArenaStyleOverrides,
  refreshMeta,
  onStatus,
  onAfterImport,
}) {
  const [state, dispatch] = useReducer(inventoryReducer, repo, createInitialInventoryState);

  const {
    ownedUmas,
    ownedCards,
    ownedParents,
    selectedDeleteUmaIds,
    selectedDeleteCardIds,
    selectedDeleteParentIds,
    deletedBackup,
    filters,
    trays,
    addModal,
    editingUma,
    editingCard,
    parentModalState,
    bulkEdit,
    bulkEditUmas,
    transfer,
    clearModal,
  } = state;

  useEffect(() => {
    if (!isRepoReady) return;
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify(ownedUmas));
  }, [ownedUmas, isRepoReady]);

  useEffect(() => {
    if (!isRepoReady) return;
    localStorage.setItem('umaoptima_owned_cards', JSON.stringify(ownedCards));
  }, [ownedCards, isRepoReady]);

  useEffect(() => {
    if (!isRepoReady) return;
    localStorage.setItem('umaoptima_owned_parents', JSON.stringify(ownedParents));
  }, [ownedParents, isRepoReady]);

  const setField = (field) => (value) => dispatch({ type: 'SET_FIELD', field, value });
  const setSubField = (group, field) => (value) =>
    dispatch({ type: 'SET_SUB_FIELD', group, field, value });

  const allMasterUmas = useMemo(() => (isRepoReady ? repo.getAllUmas() : repo.getAllUmas()), [repo, isRepoReady]);
  const allMasterCards = useMemo(
    () => (isRepoReady ? repo.getAllSupportCards() : repo.getAllSupportCards()),
    [repo, isRepoReady]
  );

  const ownedUmaIdSet = useMemo(() => new Set(ownedUmas.map((u) => u.umaId)), [ownedUmas]);
  const ownedCardIdSet = useMemo(() => new Set(ownedCards.map((c) => c.cardId)), [ownedCards]);
  const selectedUmaSet = useMemo(() => new Set(selectedDeleteUmaIds), [selectedDeleteUmaIds]);
  const selectedCardSet = useMemo(() => new Set(selectedDeleteCardIds), [selectedDeleteCardIds]);
  const selectedParentSet = useMemo(
    () => new Set(selectedDeleteParentIds),
    [selectedDeleteParentIds]
  );

  const deferredUmaSearch = useDeferredValue(filters.umaSearch);
  const deferredCardSearch = useDeferredValue(filters.cardSearch);
  const deferredParentSearch = useDeferredValue(filters.parentSearch);
  const deferredModalSearch = useDeferredValue(addModal.search);

  const deferredFilters = useMemo(
    () => ({
      ...filters,
      umaSearch: deferredUmaSearch,
      cardSearch: deferredCardSearch,
      parentSearch: deferredParentSearch,
    }),
    [filters, deferredUmaSearch, deferredCardSearch, deferredParentSearch]
  );

  const deferredAddModal = useMemo(
    () => ({
      ...addModal,
      search: deferredModalSearch,
    }),
    [addModal, deferredModalSearch]
  );

  const {
    normalizedUmaSearch,
    normalizedCardSearch,
    normalizedParentSearch,
    filteredOwnedUmas,
    filteredOwnedCards,
    filteredOwnedParents,
    filteredMasterUmas,
    filteredMasterCards,
  } = useMemo(
    () =>
      selectFilteredInventory({
        repo,
        ownedUmas,
        ownedCards,
        ownedParents,
        filters: deferredFilters,
        addModal: deferredAddModal,
        allMasterUmas,
        allMasterCards,
      }),
    [
      repo,
      ownedUmas,
      ownedCards,
      ownedParents,
      deferredFilters,
      deferredAddModal,
      allMasterUmas,
      allMasterCards,
    ]
  );

  const {
    selectedModalUma,
    selectedAddUmaMinStars,
    previewUmaStar,
    previewUmaPotential,
    editingUmaMinStars,
    editingUmaMaster,
    editingCardMaster,
    editingCardLevelInfo,
  } = useMemo(
    () =>
      selectModalDerivedValues({
        repo,
        addModal,
        filteredMasterUmas,
        editingUma,
        editingCard,
      }),
    [repo, addModal, filteredMasterUmas, editingUma, editingCard]
  );

  const {
    openAddModal,
    toggleUmaSelectionInModal,
    toggleCardSelectionInModal,
    selectAllFilteredInModal,
    clearModalSelection,
    updateBatchUmaStar,
    updateBatchUmaPotential,
    updateBatchCardUncap,
    cycleSelectedItemConfig,
    handleAddItem,
  } = useInventoryAddModal({
    repo,
    dispatch,
    addModal,
    ownedUmas,
    ownedCards,
    ownedUmaIdSet,
    ownedCardIdSet,
    allMasterUmas,
    allMasterCards,
    filteredMasterUmas,
    filteredMasterCards,
    onStatus,
  });

  const {
    handleRemoveUma,
    handleRemoveCard,
    handleRemoveParent,
    toggleDeleteUmaSelection,
    toggleDeleteCardSelection,
    toggleDeleteParentSelection,
    handleBulkDeleteUmas,
    handleBulkDeleteCards,
    handleBulkDeleteParents,
    openAddParentModal,
    openEditParentModal,
    handleSaveParent,
    handleUndoDelete,
    openClearInventoryModal,
    handleConfirmClearInventory,
    handleSaveUmaEdit,
    openEditCardModal,
    handleSaveCardEdit,
  } = useInventoryMutations({
    repo,
    dispatch,
    ownedUmas,
    ownedCards,
    ownedParents,
    allMasterUmas,
    selectedDeleteUmaIds,
    selectedDeleteCardIds,
    selectedDeleteParentIds,
    deletedBackup,
    editingUma,
    editingCard,
    parentModalState,
    clearModal,
    setArenaStyleOverrides,
    onStatus,
  });

  const {
    openBulkEditUmasModal,
    updateSingleBulkUmaDraft,
    applyBatchToBulkUmaDrafts,
    handleSaveBulkUmaEdits,
    openBulkEditCardsModal,
    updateSingleBulkDraft,
    applyBatchToBulkDrafts,
    handleSaveBulkCardEdits,
  } = useInventoryBulkEdit({
    repo,
    dispatch,
    ownedUmas,
    selectedDeleteUmaIds,
    bulkEditUmas,
    ownedCards,
    selectedDeleteCardIds,
    bulkEdit,
    onStatus,
  });

  const {
    importFileInputRef,
    inventoryExportJson,
    parsedImportPreview,
    openTransferModal,
    handleDownloadInventory,
    handleCopyInventoryJson,
    handleImportFileChange,
    handleConfirmImport,
  } = useInventoryTransfer({
    repo,
    dispatch,
    ownedUmas,
    ownedCards,
    ownedParents,
    arenaStyleOverrides,
    setArenaStyleOverrides,
    transfer,
    refreshMeta,
    onStatus,
    onAfterImport,
  });

  return {
    ownedUmas,
    ownedCards,
    ownedParents,
    ownedUmaIdSet,
    ownedCardIdSet,
    filteredOwnedUmas,
    filteredOwnedCards,
    filteredOwnedParents,
    normalizedUmaSearch,
    normalizedCardSearch,
    normalizedParentSearch,
    inventoryUmaSearch: filters.umaSearch,
    setInventoryUmaSearch: setSubField('filters', 'umaSearch'),
    inventoryUmaStarFilter: filters.umaStar,
    setInventoryUmaStarFilter: setSubField('filters', 'umaStar'),
    inventoryCardSearch: filters.cardSearch,
    setInventoryCardSearch: setSubField('filters', 'cardSearch'),
    inventoryCardRarityFilter: filters.cardRarity,
    setInventoryCardRarityFilter: setSubField('filters', 'cardRarity'),
    inventoryCardTypeFilter: filters.cardType,
    setInventoryCardTypeFilter: setSubField('filters', 'cardType'),
    inventoryParentSearch: filters.parentSearch,
    setInventoryParentSearch: setSubField('filters', 'parentSearch'),
    inventoryParentBlueFilter: filters.parentBlue,
    setInventoryParentBlueFilter: setSubField('filters', 'parentBlue'),
    inventoryParentSourceFilter: filters.parentSource,
    setInventoryParentSourceFilter: setSubField('filters', 'parentSource'),
    isUmasTrayOpen: trays.umasOpen,
    setIsUmasTrayOpen: setSubField('trays', 'umasOpen'),
    isCardsTrayOpen: trays.cardsOpen,
    setIsCardsTrayOpen: setSubField('trays', 'cardsOpen'),
    isParentsTrayOpen: trays.parentsOpen,
    setIsParentsTrayOpen: setSubField('trays', 'parentsOpen'),
    umasTrayCompact: trays.umasCompact,
    setUmasTrayCompact: setSubField('trays', 'umasCompact'),
    cardsTrayCompact: trays.cardsCompact,
    setCardsTrayCompact: setSubField('trays', 'cardsCompact'),
    parentsTrayCompact: trays.parentsCompact,
    setParentsTrayCompact: setSubField('trays', 'parentsCompact'),
    selectedDeleteUmaIds,
    setSelectedDeleteUmaIds: setField('selectedDeleteUmaIds'),
    selectedDeleteCardIds,
    setSelectedDeleteCardIds: setField('selectedDeleteCardIds'),
    selectedDeleteParentIds,
    setSelectedDeleteParentIds: setField('selectedDeleteParentIds'),
    selectedUmaSet,
    selectedCardSet,
    selectedParentSet,
    deletedBackup,
    toggleDeleteUmaSelection,
    toggleDeleteCardSelection,
    toggleDeleteParentSelection,
    handleBulkDeleteUmas,
    handleBulkDeleteCards,
    handleBulkDeleteParents,
    handleRemoveUma,
    handleRemoveCard,
    handleRemoveParent,
    handleUndoDelete,
    isAddModalOpen: addModal.isOpen,
    setIsAddModalOpen: setSubField('addModal', 'isOpen'),
    modalType: addModal.type,
    modalError: addModal.error,
    modalSearch: addModal.search,
    setModalSearch: setSubField('addModal', 'search'),
    setFocusedAddId: setSubField('addModal', 'focusedId'),
    modalUmaStarFilter: addModal.umaStarFilter,
    setModalUmaStarFilter: setSubField('addModal', 'umaStarFilter'),
    modalCardRarityFilter: addModal.cardRarityFilter,
    setModalCardRarityFilter: setSubField('addModal', 'cardRarityFilter'),
    modalCardTypeFilter: addModal.cardTypeFilter,
    setModalCardTypeFilter: setSubField('addModal', 'cardTypeFilter'),
    selectedAddIds: addModal.selectedIds,
    clearModalSelection,
    addBatchConfigs: addModal.batchConfigs,
    addStar: addModal.star,
    addPotential: addModal.potential,
    addUncap: addModal.uncap,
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
    openAddModal,
    handleAddItem,
    editingUma,
    setEditingUma: setField('editingUma'),
    editingUmaMaster,
    editingUmaMinStars,
    handleSaveUmaEdit,
    editingCard,
    setEditingCard: setField('editingCard'),
    editingCardMaster,
    editingCardLevelInfo,
    openEditCardModal,
    handleSaveCardEdit,
    parentModalState,
    setParentModalState: setField('parentModalState'),
    openAddParentModal,
    openEditParentModal,
    handleSaveParent,
    isBulkEditCardsOpen: bulkEdit.isOpen,
    setIsBulkEditCardsOpen: setSubField('bulkEdit', 'isOpen'),
    bulkEditScope: bulkEdit.scope,
    setBulkEditScope: setSubField('bulkEdit', 'scope'),
    bulkEditSearch: bulkEdit.search,
    setBulkEditSearch: setSubField('bulkEdit', 'search'),
    bulkEditDrafts: bulkEdit.drafts,
    bulkApplyLb: bulkEdit.applyLb,
    setBulkApplyLb: setSubField('bulkEdit', 'applyLb'),
    bulkApplyLevelMode: bulkEdit.applyLevelMode,
    setBulkApplyLevelMode: setSubField('bulkEdit', 'applyLevelMode'),
    bulkApplyCustomLevel: bulkEdit.applyCustomLevel,
    setBulkApplyCustomLevel: setSubField('bulkEdit', 'applyCustomLevel'),
    openBulkEditCardsModal,
    applyBatchToBulkDrafts,
    updateSingleBulkDraft,
    handleSaveBulkCardEdits,
    isBulkEditUmasOpen: bulkEditUmas.isOpen,
    setIsBulkEditUmasOpen: setSubField('bulkEditUmas', 'isOpen'),
    bulkEditUmasScope: bulkEditUmas.scope,
    setBulkEditUmasScope: setSubField('bulkEditUmas', 'scope'),
    bulkEditUmasSearch: bulkEditUmas.search,
    setBulkEditUmasSearch: setSubField('bulkEditUmas', 'search'),
    bulkEditUmasDrafts: bulkEditUmas.drafts,
    bulkApplyUmaStar: bulkEditUmas.applyStar,
    setBulkApplyUmaStar: setSubField('bulkEditUmas', 'applyStar'),
    bulkApplyUmaPotential: bulkEditUmas.applyPotential,
    setBulkApplyUmaPotential: setSubField('bulkEditUmas', 'applyPotential'),
    openBulkEditUmasModal,
    applyBatchToBulkUmaDrafts,
    updateSingleBulkUmaDraft,
    handleSaveBulkUmaEdits,
    isTransferModalOpen: transfer.isOpen,
    setIsTransferModalOpen: setSubField('transfer', 'isOpen'),
    transferTab: transfer.tab,
    setTransferTab: setSubField('transfer', 'tab'),
    openTransferModal,
    handleDownloadInventory,
    handleCopyInventoryJson,
    exportCopied: transfer.exportCopied,
    inventoryExportJson,
    importFileInputRef,
    handleImportFileChange,
    importFileName: transfer.importFileName,
    setImportFileName: setSubField('transfer', 'importFileName'),
    importText: transfer.importText,
    setImportText: setSubField('transfer', 'importText'),
    parsedImportPreview,
    importMode: transfer.importMode,
    setImportMode: setSubField('transfer', 'importMode'),
    handleConfirmImport,
    isClearInventoryModalOpen: clearModal.isOpen,
    setIsClearInventoryModalOpen: setSubField('clearModal', 'isOpen'),
    clearInventoryScope: clearModal.scope,
    setClearInventoryScope: setSubField('clearModal', 'scope'),
    openClearInventoryModal,
    handleConfirmClearInventory,
  };
}
