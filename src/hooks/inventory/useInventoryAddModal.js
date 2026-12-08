import { getSupportCardLevel } from '../../components/gameVisualHelpers';
import { getMinStars } from './inventoryStorage';

export function useInventoryAddModal({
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
}) {
  const openAddModal = (type) => {
    const firstAvailable =
      type === 'uma'
        ? allMasterUmas.find((u) => !ownedUmaIdSet.has(u.id)) || allMasterUmas[0]
        : allMasterCards.find((c) => !ownedCardIdSet.has(c.id)) || allMasterCards[0];
    const firstId = firstAvailable?.id || '';
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: {
        isOpen: true,
        type,
        search: '',
        umaStarFilter: 'ALL',
        cardRarityFilter: 'ALL',
        cardTypeFilter: 'ALL',
        error: '',
        selectedIds: [],
        batchConfigs: {},
        focusedId: firstId,
        star: type === 'uma' ? getMinStars(repo, firstId) : addModal.star,
      },
    });
  };

  const toggleUmaSelectionInModal = (umaId) => {
    const minStars = getMinStars(repo, umaId);
    const nextStar = Math.max(addModal.star, minStars);
    if (ownedUmaIdSet.has(umaId)) {
      dispatch({
        type: 'PATCH_GROUP',
        group: 'addModal',
        payload: { focusedId: umaId, error: '', star: nextStar },
      });
      return;
    }
    const already = addModal.selectedIds.includes(umaId);
    const nextIds = already
      ? addModal.selectedIds.filter((id) => id !== umaId)
      : [...addModal.selectedIds, umaId];
    const nextConfigs = { ...addModal.batchConfigs };
    if (already) {
      delete nextConfigs[umaId];
    } else {
      nextConfigs[umaId] = { starUnlock: nextStar, potentialLevel: addModal.potential };
    }
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: {
        focusedId: umaId,
        error: '',
        star: nextStar,
        selectedIds: nextIds,
        batchConfigs: nextConfigs,
      },
    });
  };

  const toggleCardSelectionInModal = (cardId) => {
    if (ownedCardIdSet.has(cardId)) {
      dispatch({
        type: 'PATCH_GROUP',
        group: 'addModal',
        payload: { focusedId: cardId, error: '' },
      });
      return;
    }
    const already = addModal.selectedIds.includes(cardId);
    const nextIds = already
      ? addModal.selectedIds.filter((id) => id !== cardId)
      : [...addModal.selectedIds, cardId];
    const nextConfigs = { ...addModal.batchConfigs };
    if (already) {
      delete nextConfigs[cardId];
    } else {
      nextConfigs[cardId] = { uncapLevel: addModal.uncap };
    }
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: {
        focusedId: cardId,
        error: '',
        selectedIds: nextIds,
        batchConfigs: nextConfigs,
      },
    });
  };

  const selectAllFilteredInModal = () => {
    if (addModal.type === 'uma') {
      const available = filteredMasterUmas.filter((u) => !ownedUmaIdSet.has(u.id));
      if (available.length === 0) {
        dispatch({ type: 'SET_SUB_FIELD', group: 'addModal', field: 'error', value: '' });
        return;
      }
      const nextSet = new Set(addModal.selectedIds);
      const nextConfigs = { ...addModal.batchConfigs };
      available.forEach((u) => {
        nextSet.add(u.id);
        if (!nextConfigs[u.id]) {
          nextConfigs[u.id] = {
            starUnlock: Math.max(addModal.star, u.baseRarity || 1),
            potentialLevel: addModal.potential,
          };
        }
      });
      dispatch({
        type: 'PATCH_GROUP',
        group: 'addModal',
        payload: {
          error: '',
          selectedIds: Array.from(nextSet),
          batchConfigs: nextConfigs,
          focusedId: available[0].id,
        },
      });
    } else {
      const available = filteredMasterCards.filter((c) => !ownedCardIdSet.has(c.id));
      if (available.length === 0) {
        dispatch({ type: 'SET_SUB_FIELD', group: 'addModal', field: 'error', value: '' });
        return;
      }
      const nextSet = new Set(addModal.selectedIds);
      const nextConfigs = { ...addModal.batchConfigs };
      available.forEach((c) => {
        nextSet.add(c.id);
        if (!nextConfigs[c.id]) {
          nextConfigs[c.id] = { uncapLevel: addModal.uncap };
        }
      });
      dispatch({
        type: 'PATCH_GROUP',
        group: 'addModal',
        payload: {
          error: '',
          selectedIds: Array.from(nextSet),
          batchConfigs: nextConfigs,
          focusedId: available[0].id,
        },
      });
    }
  };

  const clearModalSelection = () => {
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: { selectedIds: [], batchConfigs: {}, error: '' },
    });
  };

  const updateBatchUmaStar = (newStar) => {
    const nextConfigs = { ...addModal.batchConfigs };
    addModal.selectedIds.forEach((id) => {
      const minStars = getMinStars(repo, id);
      nextConfigs[id] = {
        ...(nextConfigs[id] || { potentialLevel: addModal.potential }),
        starUnlock: Math.max(newStar, minStars),
      };
    });
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: { star: newStar, batchConfigs: nextConfigs },
    });
  };

  const updateBatchUmaPotential = (newPot) => {
    const nextConfigs = { ...addModal.batchConfigs };
    addModal.selectedIds.forEach((id) => {
      const minStars = getMinStars(repo, id);
      nextConfigs[id] = {
        ...(nextConfigs[id] || { starUnlock: Math.max(addModal.star, minStars) }),
        potentialLevel: newPot,
      };
    });
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: { potential: newPot, batchConfigs: nextConfigs },
    });
  };

  const updateBatchCardUncap = (newUncap) => {
    const nextConfigs = { ...addModal.batchConfigs };
    addModal.selectedIds.forEach((id) => {
      nextConfigs[id] = {
        ...(nextConfigs[id] || {}),
        uncapLevel: newUncap,
      };
    });
    dispatch({
      type: 'PATCH_GROUP',
      group: 'addModal',
      payload: { uncap: newUncap, batchConfigs: nextConfigs },
    });
  };

  const cycleSelectedItemConfig = (id) => {
    if (addModal.type === 'uma') {
      const minStars = getMinStars(repo, id);
      const current = addModal.batchConfigs[id]?.starUnlock ?? Math.max(addModal.star, minStars);
      const nextStar = current >= 5 ? minStars : current + 1;
      dispatch({
        type: 'SET_SUB_FIELD',
        group: 'addModal',
        field: 'batchConfigs',
        value: {
          ...addModal.batchConfigs,
          [id]: {
            ...(addModal.batchConfigs[id] || { potentialLevel: addModal.potential }),
            starUnlock: nextStar,
          },
        },
      });
    } else {
      const current = addModal.batchConfigs[id]?.uncapLevel ?? addModal.uncap;
      const nextUncap = current >= 4 ? 0 : current + 1;
      dispatch({
        type: 'SET_SUB_FIELD',
        group: 'addModal',
        field: 'batchConfigs',
        value: {
          ...addModal.batchConfigs,
          [id]: {
            ...(addModal.batchConfigs[id] || {}),
            uncapLevel: nextUncap,
          },
        },
      });
    }
  };

  const handleAddItem = () => {
    if (addModal.type === 'uma') {
      const validIds = Array.from(new Set(addModal.selectedIds)).filter(
        (id) => !ownedUmaIdSet.has(id)
      );
      if (validIds.length === 0) {
        dispatch({
          type: 'SET_SUB_FIELD',
          group: 'addModal',
          field: 'error',
          value: 'Selecione pelo menos uma cavalinha que ainda não esteja no inventário.',
        });
        return;
      }
      const newUmas = validIds.map((id) => {
        const minStars = getMinStars(repo, id);
        const cfg = addModal.batchConfigs[id];
        const starVal = Number(cfg?.starUnlock ?? addModal.star) || minStars;
        const potVal = Number(cfg?.potentialLevel ?? addModal.potential) || 1;
        return {
          umaId: id,
          starUnlock: Math.max(starVal, minStars),
          potentialLevel: potVal,
        };
      });
      dispatch({
        type: 'PATCH',
        payload: {
          ownedUmas: [...ownedUmas, ...newUmas],
          addModal: { ...addModal, isOpen: false, error: '' },
        },
      });
      onStatus({
        type: 'success',
        text:
          newUmas.length === 1
            ? `${repo.getUma(newUmas[0].umaId)?.name || 'Cavalinha'} adicionada ao inventário.`
            : `${newUmas.length} cavalinhas adicionadas ao inventário.`,
      });
    } else {
      const validIds = Array.from(new Set(addModal.selectedIds)).filter(
        (id) => !ownedCardIdSet.has(id)
      );
      if (validIds.length === 0) {
        dispatch({
          type: 'SET_SUB_FIELD',
          group: 'addModal',
          field: 'error',
          value: 'Selecione pelo menos uma carta que ainda não esteja no inventário.',
        });
        return;
      }
      const newCards = validIds.map((id) => {
        const lb = Number(addModal.batchConfigs[id]?.uncapLevel ?? addModal.uncap) || 0;
        const rarity = repo.getSupportCard(id)?.rarity || 'SR';
        const { lbCap } = getSupportCardLevel(rarity, lb);
        return {
          cardId: id,
          uncapLevel: lb,
          cardLevel: lbCap,
        };
      });
      dispatch({
        type: 'PATCH',
        payload: {
          ownedCards: [...ownedCards, ...newCards],
          addModal: { ...addModal, isOpen: false, error: '' },
        },
      });
      onStatus({
        type: 'success',
        text:
          newCards.length === 1
            ? `${repo.getSupportCard(newCards[0].cardId)?.name || 'Carta'} adicionada ao inventário.`
            : `${newCards.length} cartas adicionadas ao inventário.`,
      });
    }
  };

  return {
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
  };
}
