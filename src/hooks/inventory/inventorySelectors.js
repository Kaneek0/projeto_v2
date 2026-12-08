import { getWhiteSparkName } from '../../engine/UmaMoeParentHelper';
import { getSupportCardLevel } from '../../components/gameVisualHelpers';
import { getMinStars } from './inventoryStorage';

export function selectFilteredInventory({
  repo,
  ownedUmas,
  ownedCards,
  ownedParents,
  filters,
  addModal,
  allMasterUmas,
  allMasterCards,
}) {
  const normalizedUmaSearch = filters.umaSearch.trim().toLowerCase();
  const filteredOwnedUmas = ownedUmas.filter((u) => {
    const master = repo.getUma(u.umaId);
    if (filters.umaStar !== 'ALL' && Number(u.starUnlock) !== Number(filters.umaStar)) {
      return false;
    }
    if (!normalizedUmaSearch) return true;
    const nameMatch = (master?.name || u.umaId).toLowerCase().includes(normalizedUmaSearch);
    const titleMatch = (master?.title || '').toLowerCase().includes(normalizedUmaSearch);
    const skillMatch = (master?.awakeningSkills || []).some((sk) =>
      sk.skillName.toLowerCase().includes(normalizedUmaSearch)
    );
    return nameMatch || titleMatch || skillMatch;
  });

  const normalizedCardSearch = filters.cardSearch.trim().toLowerCase();
  const filteredOwnedCards = ownedCards.filter((c) => {
    const master = repo.getSupportCard(c.cardId);
    if (filters.cardRarity !== 'ALL' && master?.rarity !== filters.cardRarity) return false;
    if (filters.cardType !== 'ALL' && master?.cardType !== filters.cardType) return false;
    if (!normalizedCardSearch) return true;
    return (
      (master?.name || c.cardId).toLowerCase().includes(normalizedCardSearch) ||
      (master?.title || '').toLowerCase().includes(normalizedCardSearch) ||
      (master?.cardType || '').toLowerCase().includes(normalizedCardSearch) ||
      (master?.rarity || '').toLowerCase().includes(normalizedCardSearch)
    );
  });

  const normalizedParentSearch = filters.parentSearch.trim().toLowerCase();
  const filteredOwnedParents = ownedParents.filter((p) => {
    const master = repo.getUma(p.umaId);
    const blueBreakdown = p.blueBreakdown || { [p.blueStat]: p.blueStars };
    if (
      filters.parentBlue !== 'ALL' &&
      p.blueStat !== filters.parentBlue &&
      !(blueBreakdown[filters.parentBlue] > 0)
    ) {
      return false;
    }
    if (filters.parentSource !== 'ALL' && p.source !== filters.parentSource) return false;
    if (!normalizedParentSearch) return true;
    const nameMatch = (master?.name || p.umaId).toLowerCase().includes(normalizedParentSearch);
    const titleMatch = (master?.title || '').toLowerCase().includes(normalizedParentSearch);
    const uniqueMatch = (master?.uniqueSkillName || '')
      .toLowerCase()
      .includes(normalizedParentSearch);
    const gpMatch = (p.legacyOrigin || []).some((gp) => {
      if (!gp?.umaId) return false;
      const gpMaster = repo.getUma(gp.umaId);
      return (
        (gpMaster?.name || gp.umaId).toLowerCase().includes(normalizedParentSearch) ||
        (gp.blueStat || '').toLowerCase().includes(normalizedParentSearch) ||
        (gp.pinkAptitude || '').toLowerCase().includes(normalizedParentSearch) ||
        (gp.whiteSparks || []).some((w) =>
          getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
        )
      );
    });
    const sparkMatch =
      (p.blueStat || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.pinkAptitude || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.note || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.ownWhiteSparks || []).some((w) =>
        getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
      ) ||
      (p.whiteSparks || []).some((w) =>
        getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
      );
    return nameMatch || titleMatch || uniqueMatch || gpMatch || sparkMatch;
  });

  const normalizedModalSearch = addModal.search.trim().toLowerCase();
  const filteredMasterUmas = allMasterUmas.filter((u) => {
    if (addModal.umaStarFilter !== 'ALL' && (u.baseRarity || 1) !== Number(addModal.umaStarFilter)) {
      return false;
    }
    if (!normalizedModalSearch) return true;
    return (
      u.name.toLowerCase().includes(normalizedModalSearch) ||
      (u.title || '').toLowerCase().includes(normalizedModalSearch)
    );
  });

  const filteredMasterCards = allMasterCards.filter((c) => {
    if (addModal.cardRarityFilter !== 'ALL' && c.rarity !== addModal.cardRarityFilter) return false;
    if (addModal.cardTypeFilter !== 'ALL' && c.cardType !== addModal.cardTypeFilter) return false;
    if (!normalizedModalSearch) return true;
    return (
      c.name.toLowerCase().includes(normalizedModalSearch) ||
      (c.title || '').toLowerCase().includes(normalizedModalSearch) ||
      (c.cardType || '').toLowerCase().includes(normalizedModalSearch) ||
      (c.rarity || '').toLowerCase().includes(normalizedModalSearch)
    );
  });

  return {
    normalizedUmaSearch,
    normalizedCardSearch,
    normalizedParentSearch,
    filteredOwnedUmas,
    filteredOwnedCards,
    filteredOwnedParents,
    filteredMasterUmas,
    filteredMasterCards,
  };
}

export function selectModalDerivedValues({
  repo,
  addModal,
  filteredMasterUmas,
  editingUma,
  editingCard,
}) {
  const previewUmaId =
    addModal.focusedId ||
    addModal.selectedIds[addModal.selectedIds.length - 1] ||
    filteredMasterUmas[0]?.id ||
    '';
  const selectedModalUma = addModal.type === 'uma' ? repo.getUma(previewUmaId) : null;
  const selectedAddUmaMinStars = selectedModalUma?.baseRarity || 1;
  const previewUmaStar =
    addModal.batchConfigs[previewUmaId]?.starUnlock ??
    Math.max(addModal.star, selectedAddUmaMinStars);
  const previewUmaPotential =
    addModal.batchConfigs[previewUmaId]?.potentialLevel ?? addModal.potential;
  const editingUmaMinStars = editingUma ? getMinStars(repo, editingUma.umaId) : 1;
  const editingUmaMaster = editingUma ? repo.getUma(editingUma.umaId) : null;
  const editingCardMaster = editingCard ? repo.getSupportCard(editingCard.cardId) : null;
  const editingCardLevelInfo = editingCard
    ? getSupportCardLevel(
        editingCardMaster?.rarity || 'SR',
        editingCard.uncapLevel,
        editingCard.cardLevel
      )
    : { level: 1, lbCap: 50, maxLevel: 50 };

  return {
    selectedModalUma,
    selectedAddUmaMinStars,
    previewUmaStar,
    previewUmaPotential,
    editingUmaMinStars,
    editingUmaMaster,
    editingCardMaster,
    editingCardLevelInfo,
  };
}
