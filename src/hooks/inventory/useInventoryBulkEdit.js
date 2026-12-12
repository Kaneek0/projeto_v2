import { getSupportCardLevel } from '../../components/gameVisualHelpers';

export function useInventoryBulkEdit({
  repo,
  dispatch,
  ownedUmas = [],
  selectedDeleteUmaIds = [],
  bulkEditUmas = {},
  ownedCards,
  selectedDeleteCardIds,
  bulkEdit,
  onStatus,
}) {
  const openBulkEditUmasModal = (preferredScope = 'all') => {
    const drafts = {};
    ownedUmas.forEach((u) => {
      const minStar = Math.max(1, Math.min(5, Number(repo.getUma(u.umaId)?.baseRarity) || 1));
      const starUnlock = Math.max(minStar, Math.min(5, Number(u.starUnlock) || minStar));
      const potentialLevel = Math.max(1, Math.min(5, Number(u.potentialLevel) || 1));
      drafts[u.umaId] = { starUnlock, potentialLevel };
    });
    dispatch({
      type: 'PATCH_GROUP',
      group: 'bulkEditUmas',
      payload: {
        isOpen: true,
        drafts,
        scope:
          preferredScope === 'selected' && selectedDeleteUmaIds.length === 0
            ? 'all'
            : preferredScope,
        search: '',
        applyStar: 'keep',
        applyPotential: 'keep',
      },
    });
  };

  const updateSingleBulkUmaDraft = (umaId, nextStar, nextPotential) => {
    const minStar = Math.max(1, Math.min(5, Number(repo.getUma(umaId)?.baseRarity) || 1));
    const starUnlock = Math.max(minStar, Math.min(5, Number(nextStar) || minStar));
    const potentialLevel = Math.max(1, Math.min(5, Number(nextPotential) || 1));
    dispatch({
      type: 'SET_SUB_FIELD',
      group: 'bulkEditUmas',
      field: 'drafts',
      value: (prev) => ({ ...prev, [umaId]: { starUnlock, potentialLevel } }),
    });
  };

  const applyBatchToBulkUmaDrafts = (targetIds, starMode, potentialMode) => {
    if (!targetIds || targetIds.length === 0) return;
    dispatch({
      type: 'SET_SUB_FIELD',
      group: 'bulkEditUmas',
      field: 'drafts',
      value: (prev) => {
        const next = { ...prev };
        targetIds.forEach((umaId) => {
          const minStar = Math.max(1, Math.min(5, Number(repo.getUma(umaId)?.baseRarity) || 1));
          const cur = next[umaId] || { starUnlock: minStar, potentialLevel: 1 };
          const starUnlock =
            starMode === 'keep'
              ? Math.max(minStar, Math.min(5, Number(cur.starUnlock) || minStar))
              : Math.max(minStar, Math.min(5, Number(starMode) || minStar));
          const potentialLevel =
            potentialMode === 'keep'
              ? Math.max(1, Math.min(5, Number(cur.potentialLevel) || 1))
              : Math.max(1, Math.min(5, Number(potentialMode) || 1));
          next[umaId] = { starUnlock, potentialLevel };
        });
        return next;
      },
    });
  };

  const handleSaveBulkUmaEdits = () => {
    let changedCount = 0;
    const nextUmas = ownedUmas.map((u) => {
      const draft = bulkEditUmas.drafts?.[u.umaId];
      if (!draft) return u;
      const minStar = Math.max(1, Math.min(5, Number(repo.getUma(u.umaId)?.baseRarity) || 1));
      const starUnlock = Math.max(minStar, Math.min(5, Number(draft.starUnlock) || minStar));
      const potentialLevel = Math.max(1, Math.min(5, Number(draft.potentialLevel) || 1));
      if (starUnlock !== u.starUnlock || potentialLevel !== u.potentialLevel) {
        changedCount += 1;
      }
      return { ...u, starUnlock, potentialLevel };
    });
    dispatch({
      type: 'PATCH',
      payload: {
        ownedUmas: nextUmas,
        bulkEditUmas: { ...bulkEditUmas, isOpen: false },
      },
    });
    onStatus({
      type: 'success',
      text:
        changedCount === 0
          ? 'Nenhuma alteração pendente nas Umas.'
          : `${changedCount} ${changedCount === 1 ? 'Uma atualizada' : 'Umas atualizadas'} no inventário.`,
    });
  };

  const openBulkEditCardsModal = (preferredScope = 'all') => {
    const drafts = {};
    ownedCards.forEach((c) => {
      const rarity = repo.getSupportCard(c.cardId)?.rarity || 'SR';
      const uncapLevel = Math.max(0, Math.min(4, Number(c.uncapLevel) || 0));
      const { level } = getSupportCardLevel(rarity, uncapLevel, c.cardLevel);
      drafts[c.cardId] = { uncapLevel, cardLevel: level };
    });
    dispatch({
      type: 'PATCH_GROUP',
      group: 'bulkEdit',
      payload: {
        isOpen: true,
        drafts,
        scope:
          preferredScope === 'selected' && selectedDeleteCardIds.length === 0
            ? 'all'
            : preferredScope,
        search: '',
        applyLb: 'keep',
        applyLevelMode: 'keep',
        applyCustomLevel: 50,
      },
    });
  };

  const updateSingleBulkDraft = (cardId, nextUncap, nextLevel) => {
    const rarity = repo.getSupportCard(cardId)?.rarity || 'SR';
    const lb = Math.max(0, Math.min(4, Number(nextUncap) || 0));
    const { level } = getSupportCardLevel(rarity, lb, nextLevel);
    dispatch({
      type: 'SET_SUB_FIELD',
      group: 'bulkEdit',
      field: 'drafts',
      value: (prev) => ({ ...prev, [cardId]: { uncapLevel: lb, cardLevel: level } }),
    });
  };

  const applyBatchToBulkDrafts = (targetIds, lbMode, levelMode, customLv = 50) => {
    if (!targetIds || targetIds.length === 0) return;
    dispatch({
      type: 'SET_SUB_FIELD',
      group: 'bulkEdit',
      field: 'drafts',
      value: (prev) => {
        const next = { ...prev };
        targetIds.forEach((cardId) => {
          const cur = next[cardId] || { uncapLevel: 0, cardLevel: 1 };
          const rarity = repo.getSupportCard(cardId)?.rarity || 'SR';
          const nextLb =
            lbMode === 'keep' ? cur.uncapLevel : Math.max(0, Math.min(4, Number(lbMode) || 0));
          const { lbCap } = getSupportCardLevel(rarity, nextLb);
          let targetLv = cur.cardLevel;
          if (levelMode === 'max') {
            targetLv = lbCap;
          } else if (levelMode === 'min') {
            targetLv = 1;
          } else if (levelMode === 'custom') {
            targetLv = Math.max(1, Math.min(lbCap, Math.round(Number(customLv) || 1)));
          } else {
            targetLv = Math.max(1, Math.min(lbCap, Number(cur.cardLevel) || lbCap));
          }
          next[cardId] = { uncapLevel: nextLb, cardLevel: targetLv };
        });
        return next;
      },
    });
  };

  const handleSaveBulkCardEdits = () => {
    let changedCount = 0;
    const nextCards = ownedCards.map((c) => {
      const draft = bulkEdit.drafts[c.cardId];
      if (!draft) return c;
      const rarity = repo.getSupportCard(c.cardId)?.rarity || 'SR';
      const uncapLevel = Math.max(0, Math.min(4, Number(draft.uncapLevel) || 0));
      const { level } = getSupportCardLevel(rarity, uncapLevel, draft.cardLevel);
      if (uncapLevel !== c.uncapLevel || level !== c.cardLevel) {
        changedCount += 1;
      }
      return { ...c, uncapLevel, cardLevel: level };
    });
    dispatch({
      type: 'PATCH',
      payload: {
        ownedCards: nextCards,
        bulkEdit: { ...bulkEdit, isOpen: false },
      },
    });
    onStatus({
      type: 'success',
      text:
        changedCount === 0
          ? 'Nenhuma alteração pendente nas cartas.'
          : `${changedCount} ${changedCount === 1 ? 'carta atualizada' : 'cartas atualizadas'} no inventário.`,
    });
  };

  return {
    openBulkEditUmasModal,
    updateSingleBulkUmaDraft,
    applyBatchToBulkUmaDrafts,
    handleSaveBulkUmaEdits,
    openBulkEditCardsModal,
    updateSingleBulkDraft,
    applyBatchToBulkDrafts,
    handleSaveBulkCardEdits,
  };
}
