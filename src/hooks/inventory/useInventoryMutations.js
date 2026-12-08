import { normalizeWhiteSparksList } from '../../engine/UmaMoeParentHelper';
import { getSupportCardLevel } from '../../components/gameVisualHelpers';
import { getMinStars, sanitizeParentItem } from './inventoryStorage';

export function useInventoryMutations({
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
}) {
  const handleRemoveUma = (umaId) => {
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'uma', items: ownedUmas },
        ownedUmas: ownedUmas.filter((u) => u.umaId !== umaId),
        selectedDeleteUmaIds: selectedDeleteUmaIds.filter((id) => id !== umaId),
      },
    });
  };

  const handleRemoveCard = (cardId) => {
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'card', items: ownedCards },
        ownedCards: ownedCards.filter((c) => c.cardId !== cardId),
        selectedDeleteCardIds: selectedDeleteCardIds.filter((id) => id !== cardId),
      },
    });
  };

  const handleRemoveParent = (parentId) => {
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'parent', items: ownedParents },
        ownedParents: ownedParents.filter((p) => p.id !== parentId),
        selectedDeleteParentIds: selectedDeleteParentIds.filter((id) => id !== parentId),
      },
    });
  };

  const toggleDeleteUmaSelection = (umaId) => {
    dispatch({
      type: 'SET_FIELD',
      field: 'selectedDeleteUmaIds',
      value: (prev) => (prev.includes(umaId) ? prev.filter((id) => id !== umaId) : [...prev, umaId]),
    });
  };

  const toggleDeleteCardSelection = (cardId) => {
    dispatch({
      type: 'SET_FIELD',
      field: 'selectedDeleteCardIds',
      value: (prev) =>
        prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId],
    });
  };

  const toggleDeleteParentSelection = (parentId) => {
    dispatch({
      type: 'SET_FIELD',
      field: 'selectedDeleteParentIds',
      value: (prev) =>
        prev.includes(parentId) ? prev.filter((id) => id !== parentId) : [...prev, parentId],
    });
  };

  const handleBulkDeleteUmas = () => {
    if (selectedDeleteUmaIds.length === 0) return;
    const removeSet = new Set(selectedDeleteUmaIds);
    const removedCount = ownedUmas.filter((u) => removeSet.has(u.umaId)).length;
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'uma', items: ownedUmas },
        ownedUmas: ownedUmas.filter((u) => !removeSet.has(u.umaId)),
        selectedDeleteUmaIds: [],
      },
    });
    onStatus({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'cavalinha removida' : 'cavalinhas removidas'} do inventário.`,
    });
  };

  const handleBulkDeleteCards = () => {
    if (selectedDeleteCardIds.length === 0) return;
    const removeSet = new Set(selectedDeleteCardIds);
    const removedCount = ownedCards.filter((c) => removeSet.has(c.cardId)).length;
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'card', items: ownedCards },
        ownedCards: ownedCards.filter((c) => !removeSet.has(c.cardId)),
        selectedDeleteCardIds: [],
      },
    });
    onStatus({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'carta removida' : 'cartas removidas'} do inventário.`,
    });
  };

  const handleBulkDeleteParents = () => {
    if (selectedDeleteParentIds.length === 0) return;
    const removeSet = new Set(selectedDeleteParentIds);
    const removedCount = ownedParents.filter((p) => removeSet.has(p.id)).length;
    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: { type: 'parent', items: ownedParents },
        ownedParents: ownedParents.filter((p) => !removeSet.has(p.id)),
        selectedDeleteParentIds: [],
      },
    });
    onStatus({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'parente removido' : 'parentes removidos'} do inventário.`,
    });
  };

  const openAddParentModal = () => {
    const defaultUmaId = ownedUmas[0]?.umaId || allMasterUmas[0]?.id || '';
    dispatch({
      type: 'SET_FIELD',
      field: 'parentModalState',
      value: {
        mode: 'add',
        search: '',
        draft: {
          id: '',
          umaId: defaultUmaId,
          source: 'owned',
          ownBlueStat: 'Power',
          ownBlueStars: 3,
          ownPinkAptitude: 'Mile',
          ownPinkStars: 3,
          blueStat: 'Power',
          blueStars: 3,
          pinkAptitude: 'Mile',
          pinkStars: 3,
          uniqueStars: 3,
          legacyOrigin: [null, null],
          ownWhiteSparks: [],
          whiteSparks: [],
          note: '',
        },
      },
    });
  };

  const openEditParentModal = (parentItem) => {
    const rawLegacy = Array.isArray(parentItem.legacyOrigin) ? parentItem.legacyOrigin : [];
    const gp0 = rawLegacy[0]
      ? {
          ...rawLegacy[0],
          whiteSparks: normalizeWhiteSparksList(rawLegacy[0].whiteSparks, 24, 3),
        }
      : null;
    const gp1 = rawLegacy[1]
      ? {
          ...rawLegacy[1],
          whiteSparks: normalizeWhiteSparksList(rawLegacy[1].whiteSparks, 24, 3),
        }
      : null;
    const hasGpWhite = Boolean(gp0?.whiteSparks?.length || gp1?.whiteSparks?.length);
    const ownWhite = Array.isArray(parentItem.ownWhiteSparks)
      ? normalizeWhiteSparksList(parentItem.ownWhiteSparks, 24, 3)
      : !hasGpWhite
        ? normalizeWhiteSparksList(parentItem.whiteSparks, 24, 3)
        : [];
    dispatch({
      type: 'SET_FIELD',
      field: 'parentModalState',
      value: {
        mode: 'edit',
        search: '',
        draft: {
          ...parentItem,
          ownBlueStat: parentItem.ownBlueStat || parentItem.blueStat || 'Power',
          ownBlueStars: parentItem.ownBlueStars ?? parentItem.blueStars ?? 3,
          ownPinkAptitude: parentItem.ownPinkAptitude || parentItem.pinkAptitude || 'Mile',
          ownPinkStars: parentItem.ownPinkStars ?? parentItem.pinkStars ?? 3,
          legacyOrigin: [gp0, gp1],
          ownWhiteSparks: ownWhite,
          whiteSparks: normalizeWhiteSparksList(parentItem.whiteSparks, 36, 9),
        },
      },
    });
  };

  const handleSaveParent = () => {
    if (!parentModalState?.draft?.umaId) return;
    const d = parentModalState.draft;
    const isEdit = parentModalState.mode === 'edit' && d.id;
    const nextId = isEdit
      ? d.id
      : `par_${d.umaId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const sanitized = sanitizeParentItem(repo, { ...d, id: nextId }, ownedParents.length);
    if (!sanitized) return;

    const umaName = repo.getUma(sanitized.umaId)?.name || 'Parente';
    const nextParents = isEdit
      ? ownedParents.map((p) => (p.id === sanitized.id ? sanitized : p))
      : [sanitized, ...ownedParents];
    dispatch({
      type: 'PATCH',
      payload: { ownedParents: nextParents, parentModalState: null },
    });
    onStatus({
      type: 'success',
      text: isEdit
        ? `Parente ${umaName} (${sanitized.blueStars}★ ${sanitized.blueStat}) atualizado.`
        : `Parente ${umaName} (${sanitized.blueStars}★ ${sanitized.blueStat} · ${sanitized.pinkStars}★ ${sanitized.pinkAptitude}) adicionado ao inventário.`,
    });
  };

  const handleUndoDelete = () => {
    if (!deletedBackup) return;
    if (deletedBackup.type === 'uma') {
      dispatch({ type: 'PATCH', payload: { ownedUmas: deletedBackup.items, deletedBackup: null } });
      onStatus({ type: 'success', text: 'Cavalinhas restauradas ao inventário.' });
    } else if (deletedBackup.type === 'card') {
      dispatch({ type: 'PATCH', payload: { ownedCards: deletedBackup.items, deletedBackup: null } });
      onStatus({ type: 'success', text: 'Cartas restauradas ao inventário.' });
    } else if (deletedBackup.type === 'parent') {
      dispatch({
        type: 'PATCH',
        payload: { ownedParents: deletedBackup.items, deletedBackup: null },
      });
      onStatus({ type: 'success', text: 'Cavalinhas de parentes restauradas ao inventário.' });
    } else if (deletedBackup.type === 'inventory') {
      dispatch({
        type: 'PATCH',
        payload: {
          ownedUmas: deletedBackup.umas,
          ownedCards: deletedBackup.cards,
          ownedParents: Array.isArray(deletedBackup.parents) ? deletedBackup.parents : ownedParents,
          deletedBackup: null,
        },
      });
      if (deletedBackup.arenaStyleOverrides) {
        setArenaStyleOverrides(deletedBackup.arenaStyleOverrides);
      }
      onStatus({ type: 'success', text: 'Inventário anterior restaurado com sucesso.' });
    }
  };

  const openClearInventoryModal = () => {
    if (ownedUmas.length === 0 && ownedCards.length === 0 && ownedParents.length === 0) return;
    const nonEmptyCount =
      (ownedUmas.length > 0 ? 1 : 0) +
      (ownedCards.length > 0 ? 1 : 0) +
      (ownedParents.length > 0 ? 1 : 0);
    const scope =
      nonEmptyCount > 1
        ? 'all'
        : ownedUmas.length > 0
          ? 'umas'
          : ownedCards.length > 0
            ? 'cards'
            : 'parents';
    dispatch({ type: 'PATCH_GROUP', group: 'clearModal', payload: { isOpen: true, scope } });
  };

  const handleConfirmClearInventory = () => {
    const scope = clearModal.scope;
    const clearUmas = scope === 'all' || scope === 'umas';
    const clearCards = scope === 'all' || scope === 'cards';
    const clearParents = scope === 'all' || scope === 'parents';
    const prevUmaCount = ownedUmas.length;
    const prevCardCount = ownedCards.length;
    const prevParentCount = ownedParents.length;

    if (clearUmas && clearCards && clearParents) {
      dispatch({
        type: 'PATCH',
        payload: {
          deletedBackup: {
            type: 'inventory',
            umas: ownedUmas,
            cards: ownedCards,
            parents: ownedParents,
          },
          ownedUmas: [],
          ownedCards: [],
          ownedParents: [],
          selectedDeleteUmaIds: [],
          selectedDeleteCardIds: [],
          selectedDeleteParentIds: [],
          editingUma: null,
          editingCard: null,
          parentModalState: null,
          clearModal: { ...clearModal, isOpen: false },
        },
      });
      onStatus({
        type: 'success',
        canUndo: true,
        text: `Inventário limpo: ${prevUmaCount} cavalinhas, ${prevCardCount} cartas e ${prevParentCount} parentes removidos.`,
      });
    } else if (clearUmas) {
      dispatch({
        type: 'PATCH',
        payload: {
          deletedBackup: { type: 'uma', items: ownedUmas },
          ownedUmas: [],
          selectedDeleteUmaIds: [],
          editingUma: null,
          clearModal: { ...clearModal, isOpen: false },
        },
      });
      onStatus({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevUmaCount} cavalinhas foram removidas do inventário.`,
      });
    } else if (clearCards) {
      dispatch({
        type: 'PATCH',
        payload: {
          deletedBackup: { type: 'card', items: ownedCards },
          ownedCards: [],
          selectedDeleteCardIds: [],
          editingCard: null,
          clearModal: { ...clearModal, isOpen: false },
        },
      });
      onStatus({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevCardCount} cartas de suporte foram removidas do inventário.`,
      });
    } else if (clearParents) {
      dispatch({
        type: 'PATCH',
        payload: {
          deletedBackup: { type: 'parent', items: ownedParents },
          ownedParents: [],
          selectedDeleteParentIds: [],
          parentModalState: null,
          clearModal: { ...clearModal, isOpen: false },
        },
      });
      onStatus({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevParentCount} cavalinhas de parentes foram removidas do inventário.`,
      });
    } else {
      dispatch({ type: 'SET_SUB_FIELD', group: 'clearModal', field: 'isOpen', value: false });
    }
  };

  const handleSaveUmaEdit = () => {
    if (!editingUma) return;
    const minStars = getMinStars(repo, editingUma.umaId);
    const sanitized = {
      ...editingUma,
      starUnlock: Math.max(Number(editingUma.starUnlock) || minStars, minStars),
    };
    dispatch({
      type: 'PATCH',
      payload: {
        ownedUmas: ownedUmas.map((u) => (u.umaId === sanitized.umaId ? sanitized : u)),
        editingUma: null,
      },
    });
  };

  const openEditCardModal = (cardInstance) => {
    const master = repo.getSupportCard(cardInstance.cardId);
    const rarity = master?.rarity || 'SR';
    const uncapLevel = Math.max(0, Math.min(4, Number(cardInstance.uncapLevel) || 0));
    const { level } = getSupportCardLevel(rarity, uncapLevel, cardInstance.cardLevel);
    dispatch({
      type: 'SET_FIELD',
      field: 'editingCard',
      value: { ...cardInstance, uncapLevel, cardLevel: level },
    });
  };

  const handleSaveCardEdit = () => {
    if (!editingCard) return;
    const master = repo.getSupportCard(editingCard.cardId);
    const rarity = master?.rarity || 'SR';
    const uncapLevel = Math.max(0, Math.min(4, Number(editingCard.uncapLevel) || 0));
    const { level } = getSupportCardLevel(rarity, uncapLevel, editingCard.cardLevel);
    const sanitized = { ...editingCard, uncapLevel, cardLevel: level };
    dispatch({
      type: 'PATCH',
      payload: {
        ownedCards: ownedCards.map((c) => (c.cardId === sanitized.cardId ? sanitized : c)),
        editingCard: null,
      },
    });
    onStatus({
      type: 'success',
      text: `${master?.name || 'Carta'} atualizada: ${uncapLevel === 4 ? 'MLB' : `${uncapLevel}LB`} · Nível ${level}.`,
    });
  };

  return {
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
  };
}
