import metaWeights from '../data/meta_weights.json';
import { formatDeckRatio } from '../data/deckRatios';
import {
  buildBuildParentRecommendations,
  evaluateCardGoldSkillsForBuild,
  evaluateSkillFit,
  getEvolvedSkillsForUma,
  getSkillTier,
  recommendSkillsForBuild,
} from './SkillRecommender';
import {
  cardConflictsWithUsedChars,
  getCardCharacterKeys,
  getUmaCharacterKey,
  markCardCharsUsed,
} from './cardScoring';

export function assembleDeckFromStrategy({
  id,
  title,
  badge,
  description,
  scoredUserCards,
  ratio,
  scenario,
  uma,
  umaInstance,
  distance,
  style,
  surface,
  rentalMode = 'auto',
  prioritizeSkills = false,
  inventory,
  goalMode = 'career',
  scoredCatalogCards = null,
}) {
  const skillSynergyWeight = metaWeights.deckStrategy?.prioritizeSkillsSynergyWeight ?? 1.7;
  const sortCards = (a, b) => {
    if (prioritizeSkills) {
      const aVal = a.synergyScore * skillSynergyWeight + a.trainingScore;
      const bVal = b.synergyScore * skillSynergyWeight + b.trainingScore;
      return bVal - aVal;
    }
    return b.score - a.score;
  };

  const ownedCardsById = new Map((inventory?.ownedCards || []).map((c) => [c.cardId, c]));
  const ownedCardIds = new Set(ownedCardsById.keys());
  const selectedDeck = [];
  const usedCardIds = new Set();
  const usedCharKeys = new Set();
  const trainedUmaCharKey = getUmaCharacterKey(uma);
  if (trainedUmaCharKey) {
    usedCharKeys.add(trainedUmaCharKey);
  }

  const catalogScoredPool =
    scoredCatalogCards ||
    this.repo
      .getAllSupportCards()
      .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
      .map((c) =>
        this.scoreCardForBuild(
          { cardId: c.id, uncapLevel: 4 },
          c,
          { distance, style, surface, uma, goalMode, scenarioId: scenario.id }
        )
      );

  const wantsLinkCard =
    rentalMode === 'link' ||
    (rentalMode === 'auto' && ((ratio.Group || 0) > 0 || (ratio.Friend || 0) > 0));
  const linkMaster = scenario.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
  const linkEligible = Boolean(
    linkMaster && !cardConflictsWithUsedChars(linkMaster, usedCharKeys)
  );
  const linkCardOwned = linkEligible ? ownedCardsById.get(scenario.linkCardId) : null;
  const overrideRentalId = inventory.rentalCardOverride?.cardId || null;
  const reserveRentalForLink = Boolean(
    wantsLinkCard &&
      linkEligible &&
      !linkCardOwned &&
      (!overrideRentalId || overrideRentalId === scenario.linkCardId)
  );
  const reservedLinkCharKeys = reserveRentalForLink
    ? new Set(getCardCharacterKeys(linkMaster))
    : new Set();

  // Process Friend/Group first if the user owns one matching the ratio, so it uses an owned slot instead of being crowded out into Rental
  const orderedRatioEntries = Object.entries(ratio).sort(([typeA], [typeB]) => {
    const isSupportA = typeA === 'Friend' || typeA === 'Group';
    const isSupportB = typeB === 'Friend' || typeB === 'Group';
    if (isSupportA !== isSupportB) return isSupportA ? -1 : 1;
    return 0;
  });

  const isEnduranceDist = distance === 'Medium' || distance === 'Long';
  const umaPotential = Number(umaInstance?.potentialLevel) || 5;
  const umaHasRecoveryGold = Boolean(
    isEnduranceDist &&
      (uma?.awakeningSkills || []).some((sk) => {
        if (!sk.isGold || umaPotential < sk.potentialLevel) return false;
        const fit = evaluateSkillFit(sk.skillName, {
          distance,
          style,
          surface,
          isGoldHint: true,
          goalMode,
        });
        return fit?.role === 'Recuperação';
      })
  );
  const deckHasRecoveryGold = () =>
    umaHasRecoveryGold ||
    selectedDeck.some((d) => d.goldSummary?.bestCompatibleGold?.role === 'Recuperação');

  orderedRatioEntries.forEach(([cardType, targetCount]) => {
    // If Slot 6 is reserved to borrow the scenario's Friend/Group Link SSR, don't fill that slot with an R copy or another Friend/Group card
    if (reserveRentalForLink && cardType === linkMaster.cardType) {
      return;
    }

    let countNeeded = targetCount;
    if ((cardType === 'Friend' || cardType === 'Group') && countNeeded > 0) countNeeded = 1;

    const needsRecoveryBoost = isEnduranceDist && cardType === 'Stamina' && !deckHasRecoveryGold();

    const bestAvailable = scoredUserCards
      .filter(
        (c) =>
          c.master.cardType === cardType &&
          !usedCardIds.has(c.instance.cardId) &&
          !cardConflictsWithUsedChars(c.master, usedCharKeys) &&
          !cardConflictsWithUsedChars(c.master, reservedLinkCharKeys)
      )
      .sort((a, b) => {
        if (scenario.linkCardId) {
          const aLink = a.instance.cardId === scenario.linkCardId ? 1 : 0;
          const bLink = b.instance.cardId === scenario.linkCardId ? 1 : 0;
          if (aLink !== bLink) return bLink - aLink;
        }
        if (needsRecoveryBoost) {
          const aRec = a.goldSummary?.bestCompatibleGold?.role === 'Recuperação' ? 1 : 0;
          const bRec = b.goldSummary?.bestCompatibleGold?.role === 'Recuperação' ? 1 : 0;
          if (aRec !== bRec) return bRec - aRec;
        }
        return sortCards(a, b);
      });

    for (let i = 0; i < countNeeded && i < bestAvailable.length; i += 1) {
      if (selectedDeck.length < 5) {
        const picked = bestAvailable[i];
        if (cardConflictsWithUsedChars(picked.master, usedCharKeys)) continue;
        const hintPreview = picked.matchedHints.slice(0, 2).map((h) => h.skillName);
        selectedDeck.push({
          cardId: picked.instance.cardId,
          uncapLevel: picked.instance.uncapLevel,
          cardLevel: picked.instance.cardLevel,
          isRental: false,
          master: picked.master,
          trainingScore: picked.trainingScore,
          cardStats: picked.cardStats,
          synergyScore: picked.synergyScore,
          goldTradeoff: picked.goldTradeoff,
          goldSummary: picked.goldSummary,
          matchedHints: picked.matchedHints.map((h) => h.skillName),
          reason:
            hintPreview.length > 0
              ? `${cardType} (${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`}) • Hints: ${hintPreview.join(', ')}`
              : `Alta performance de ${cardType} no ${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`} (Score: ${picked.score})`,
        });
        usedCardIds.add(picked.instance.cardId);
        markCardCharsUsed(picked.master, usedCharKeys);
      }
    }
  });

  if (selectedDeck.length < 5) {
    const hasSupportInDeck =
      reserveRentalForLink ||
      selectedDeck.some(
        (d) => d.master?.cardType === 'Friend' || d.master?.cardType === 'Group'
      );

    const remainingBest = scoredUserCards
      .filter(
        (c) =>
          !usedCardIds.has(c.instance.cardId) &&
          !cardConflictsWithUsedChars(c.master, usedCharKeys) &&
          !cardConflictsWithUsedChars(c.master, reservedLinkCharKeys)
      )
      .sort((a, b) => {
        if (hasSupportInDeck) {
          const aSup =
            a.master.cardType === 'Friend' || a.master.cardType === 'Group' ? 1 : 0;
          const bSup =
            b.master.cardType === 'Friend' || b.master.cardType === 'Group' ? 1 : 0;
          if (aSup !== bSup) return aSup - bSup;
        }
        return sortCards(a, b);
      });

    while (selectedDeck.length < 5 && remainingBest.length > 0) {
      const topCard = remainingBest.shift();
      if (cardConflictsWithUsedChars(topCard.master, usedCharKeys)) continue;
      const hintPreview = topCard.matchedHints.slice(0, 2).map((h) => h.skillName);
      selectedDeck.push({
        cardId: topCard.instance.cardId,
        uncapLevel: topCard.instance.uncapLevel,
        cardLevel: topCard.instance.cardLevel,
        isRental: false,
        master: topCard.master,
        trainingScore: topCard.trainingScore,
        cardStats: topCard.cardStats,
        synergyScore: topCard.synergyScore,
        goldTradeoff: topCard.goldTradeoff,
        goldSummary: topCard.goldSummary,
        matchedHints: topCard.matchedHints.map((h) => h.skillName),
        reason:
          hintPreview.length > 0
            ? `Preenchimento de deck (${topCard.master.cardType}) • Hints: ${hintPreview.join(', ')}`
            : `Melhor opção disponível do inventário (Score: ${topCard.score})`,
      });
      usedCardIds.add(topCard.instance.cardId);
      markCardCharsUsed(topCard.master, usedCharKeys);
    }
  }

  // Choose optimal Rental card (Slot 6):
  // Owned cards are NOT banned completely (e.g. borrowing MLB when user has 0LB and 5 slots are full),
  // but if an owned card fits into Slots 1-5 it's placed there first, and unowned SSRs are preferred for Slot 6.
  let rentalCardId = inventory.rentalCardOverride?.cardId || null;
  if (rentalCardId) {
    const overrideMaster = this.repo.getSupportCard(rentalCardId);
    if (
      !overrideMaster ||
      usedCardIds.has(rentalCardId) ||
      cardConflictsWithUsedChars(overrideMaster, usedCharKeys)
    ) {
      rentalCardId = null;
    }
  }

  const shouldSkipOwnedLinkRental = Boolean(
    linkCardOwned && (usedCardIds.has(scenario.linkCardId) || Number(linkCardOwned.uncapLevel) >= 2)
  );

  if (
    !rentalCardId &&
    wantsLinkCard &&
    linkEligible &&
    !usedCardIds.has(scenario.linkCardId) &&
    !shouldSkipOwnedLinkRental
  ) {
    if (linkMaster && !cardConflictsWithUsedChars(linkMaster, usedCharKeys)) {
      rentalCardId = linkMaster.id;
    }
  }

  const missingRatioTypes = Object.entries(ratio)
    .filter(([cardType, targetCount]) => {
      const effectiveTarget =
        (cardType === 'Friend' || cardType === 'Group') && targetCount > 0 ? 1 : targetCount;
      const currentCount = selectedDeck.filter((d) => d.master?.cardType === cardType).length;
      return effectiveTarget > currentCount;
    })
    .map(([cardType]) => cardType);

  const getRentalEffectiveScore = (item) => {
    const base =
      rentalMode === 'skill_ssr'
        ? item.synergyScore * 1.6 + item.trainingScore
        : item.score;
    const owned = ownedCardsById.get(item.instance.cardId);
    if (!owned) return base;
    // Owned cards can still be recommended at MLB if low-LB & slots 1-5 are full,
    // but unowned options take precedence when comparable or when user already has >= 2LB.
    const ownedLb = Number(owned.uncapLevel) || 0;
    return ownedLb >= 2 ? base - 85 : base - 25;
  };

  const sortRentalCandidates = (a, b) => getRentalEffectiveScore(b) - getRentalEffectiveScore(a);

  const deckAlreadyHasSupport = selectedDeck.some(
    (d) => d.master?.cardType === 'Friend' || d.master?.cardType === 'Group'
  );
  const eligibleSsrRentals = catalogScoredPool.filter(
    (item) =>
      item.master.rarity === 'SSR' &&
      !usedCardIds.has(item.instance.cardId) &&
      !cardConflictsWithUsedChars(item.master, usedCharKeys)
  );
  const nonDuplicateSupportSsr = deckAlreadyHasSupport
    ? eligibleSsrRentals.filter(
        (item) => item.master.cardType !== 'Friend' && item.master.cardType !== 'Group'
      )
    : eligibleSsrRentals;
  const rentalCandidatePool = (
    nonDuplicateSupportSsr.length > 0
      ? nonDuplicateSupportSsr
      : eligibleSsrRentals.length > 0
        ? eligibleSsrRentals
        : catalogScoredPool.filter(
            (item) =>
              !usedCardIds.has(item.instance.cardId) &&
              !cardConflictsWithUsedChars(item.master, usedCharKeys)
          )
  )
    .slice()
    .sort(sortRentalCandidates);

  if (!rentalCardId) {
    const needsStamina = distance === 'Medium' || distance === 'Long';
    const hasStaminaInDeck = selectedDeck.some((d) => d.master?.cardType === 'Stamina');
    const unownedFirst = rentalCandidatePool.filter(
      (item) => !ownedCardIds.has(item.instance.cardId)
    );
    const searchPool = unownedFirst.length > 0 ? unownedFirst : rentalCandidatePool;

    let chosen = null;
    if (missingRatioTypes.length > 0) {
      if (isEnduranceDist && missingRatioTypes.includes('Stamina') && !deckHasRecoveryGold()) {
        chosen = searchPool.find(
          (item) =>
            item.master.cardType === 'Stamina' &&
            item.goldSummary?.bestCompatibleGold?.role === 'Recuperação'
        );
      }
      if (!chosen) {
        chosen = searchPool.find((item) => missingRatioTypes.includes(item.master.cardType));
      }
    }
    if (!chosen && needsStamina && !hasStaminaInDeck && !deckHasRecoveryGold()) {
      chosen =
        searchPool.find(
          (item) =>
            item.master.cardType === 'Stamina' &&
            item.goldSummary?.bestCompatibleGold?.role === 'Recuperação'
        ) || searchPool.find((item) => item.master.cardType === 'Stamina');
    }
    if (!chosen && rentalMode === 'skill_ssr') {
      chosen =
        searchPool.find(
          (item) => item.master.cardType === 'Speed' || item.master.cardType === 'Wisdom'
        ) || searchPool[0];
    }
    if (!chosen) {
      chosen =
        searchPool.find((item) => item.master.cardType === 'Speed') ||
        searchPool[0] ||
        rentalCandidatePool[0];
    }
    rentalCardId = chosen?.master?.id || null;
  }

  const rentalMaster = rentalCardId ? this.repo.getSupportCard(rentalCardId) : null;
  if (rentalMaster) {
    const rentalScored =
      catalogScoredPool.find((item) => item.instance.cardId === rentalCardId) ||
      this.scoreCardForBuild(
        { cardId: rentalCardId, uncapLevel: 4 },
        rentalMaster,
        { distance, style, surface, uma, goalMode, scenarioId: scenario.id }
      );

    const rentalHints = rentalScored?.matchedHints?.slice(0, 2).map((h) => h.skillName) || [];
    const ownedCopyOfRental = ownedCardsById.get(rentalCardId);
    selectedDeck.push({
      cardId: rentalCardId,
      uncapLevel: 4,
      isRental: true,
      master: rentalMaster,
      trainingScore: rentalScored?.trainingScore || 0,
      cardStats: rentalScored?.cardStats,
      synergyScore: rentalScored?.synergyScore || 0,
      goldTradeoff: rentalScored?.goldTradeoff,
      goldSummary: rentalScored?.goldSummary,
      matchedHints: rentalScored?.matchedHints?.map((h) => h.skillName) || [],
      reason:
        rentalCardId === scenario.linkCardId
          ? ownedCopyOfRental
            ? `Carta Link de ${scenario.name} emprestada no MLB (sua cópia está em ${ownedCopyOfRental.uncapLevel}LB)`
            : `Carta Link essencial de ${scenario.name} (MLB / 4LB)`
          : shouldSkipOwnedLinkRental && !usedCardIds.has(scenario.linkCardId)
            ? `Empréstimo MLB alternativo${rentalHints.length > 0 ? ` • Hints: ${rentalHints.join(', ')}` : ''}`
            : rentalHints.length > 0
              ? `Empréstimo MLB recomendado • Hints: ${rentalHints.join(', ')}`
              : 'Carta de Empréstimo recomendada (MLB / 4LB)',
    });
  }

  const formatAlternative = (scoredItem, inInventory, sameType) => ({
    cardId: scoredItem.instance.cardId,
    uncapLevel: scoredItem.instance.uncapLevel,
    cardLevel: scoredItem.instance.cardLevel,
    inInventory,
    sameType,
    trainingScore: scoredItem.trainingScore || 0,
    cardStats: scoredItem.cardStats,
    synergyScore: scoredItem.synergyScore || 0,
    score: scoredItem.score || 0,
    goldTradeoff: scoredItem.goldTradeoff,
    goldSummary: scoredItem.goldSummary,
    matchedHints: (scoredItem.matchedHints || []).map((h) => h.skillName),
  });

  selectedDeck.forEach((slotItem) => {
    const otherUsedCardIds = new Set(
      selectedDeck.filter((d) => d.cardId !== slotItem.cardId).map((d) => d.cardId)
    );
    const otherUsedCharKeys = new Set();
    if (trainedUmaCharKey) {
      otherUsedCharKeys.add(trainedUmaCharKey);
    }
    selectedDeck.forEach((d) => {
      if (d.cardId !== slotItem.cardId) {
        markCardCharsUsed(d.master, otherUsedCharKeys);
      }
    });

    const slotType = slotItem.master?.cardType;
    const alternatives = [];
    const addedAltIds = new Set([slotItem.cardId]);

    if (slotItem.isRental) {
      const eligibleRentals = catalogScoredPool.filter(
        (item) =>
          !addedAltIds.has(item.instance.cardId) &&
          !otherUsedCardIds.has(item.instance.cardId) &&
          !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
      );
      const ssrRentals = eligibleRentals.filter((item) => item.master.rarity === 'SSR');
      const pool = ssrRentals.length >= 3 ? ssrRentals : eligibleRentals;

      const sameTypeRentals = pool
        .filter((item) => item.master.cardType === slotType)
        .sort(sortRentalCandidates);
      const otherTypeRentals = pool
        .filter((item) => item.master.cardType !== slotType)
        .sort(sortRentalCandidates);

      sameTypeRentals.slice(0, 2).forEach((item) => {
        addedAltIds.add(item.instance.cardId);
        alternatives.push(
          formatAlternative(item, ownedCardIds.has(item.instance.cardId), true)
        );
      });
      otherTypeRentals.forEach((item) => {
        if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
          addedAltIds.add(item.instance.cardId);
          alternatives.push(
            formatAlternative(item, ownedCardIds.has(item.instance.cardId), false)
          );
        }
      });
      sameTypeRentals.slice(2).forEach((item) => {
        if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
          addedAltIds.add(item.instance.cardId);
          alternatives.push(
            formatAlternative(item, ownedCardIds.has(item.instance.cardId), true)
          );
        }
      });
    } else {
      const ownedSameType = scoredUserCards
        .filter(
          (item) =>
            item.master.cardType === slotType &&
            !addedAltIds.has(item.instance.cardId) &&
            !otherUsedCardIds.has(item.instance.cardId) &&
            !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
        )
        .sort(sortCards);

      ownedSameType.slice(0, 3).forEach((item) => {
        addedAltIds.add(item.instance.cardId);
        alternatives.push(formatAlternative(item, true, true));
      });

      if (alternatives.length < 3) {
        const ownedOtherType = scoredUserCards
          .filter(
            (item) =>
              item.master.cardType !== slotType &&
              !addedAltIds.has(item.instance.cardId) &&
              !otherUsedCardIds.has(item.instance.cardId) &&
              !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
          )
          .sort(sortCards);

        ownedOtherType.forEach((item) => {
          if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
            addedAltIds.add(item.instance.cardId);
            alternatives.push(formatAlternative(item, true, false));
          }
        });
      }
    }

    slotItem.alternatives = alternatives;
  });

  const totalTrainingScore = selectedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const totalSynergyScore = selectedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const totalDeckScore = Math.round(totalTrainingScore + totalSynergyScore * 0.9);

  const cap = scenario.statCap || {};
  const clampStat = (stat, value) => (cap[stat] ? Math.min(value, cap[stat]) : value);

  const baseStamina = distance === 'Long' ? 1000 : distance === 'Medium' ? 800 : 600;
  const styleStaminaAdj =
    style === 'PaceChaser'
      ? distance === 'Long' || distance === 'Medium'
        ? 60
        : 30
      : style === 'EndRunner' && distance === 'Long'
        ? -40
        : 0;
  const stylePowerAdj =
    style === 'EndRunner'
      ? 150
      : style === 'LateBloomer'
        ? 100
        : style === 'FrontRunner'
          ? -50
          : 0;
  const styleWisdomAdj =
    (style === 'FrontRunner' ? 100 : 0) + (goalMode === 'team_trials' ? 150 : 0);
  const careerStaminaBuffer = goalMode === 'career' && (distance === 'Medium' || distance === 'Long') ? 50 : 0;
  const arenaGutsAdj = goalMode === 'team_trials' ? 100 : 0;

  const targetStats = {
    Speed: clampStat('Speed', distance === 'Sprint' || distance === 'Mile' ? 1500 : 1400),
    Stamina: clampStat('Stamina', baseStamina + styleStaminaAdj + careerStaminaBuffer),
    Power: clampStat('Power', 1200 + stylePowerAdj),
    Guts: clampStat('Guts', 1000 + arenaGutsAdj),
    Wisdom: clampStat('Wisdom', (goalMode === 'team_trials' ? 1150 : 1000) + styleWisdomAdj),
  };

  const { prioritySkills, inheritanceTips } = recommendSkillsForBuild({
    uma,
    umaInstance,
    deckCards: selectedDeck,
    distance,
    style,
    surface,
    goalMode,
  });

  const parentRecommendations = buildBuildParentRecommendations({
    uma,
    umaInstance,
    scenario,
    surface,
    distance,
    style,
    recommendedDeck: selectedDeck,
    prioritySkills,
    allUmas: this.repo.getAllUmas(),
    ownedUmas: inventory?.ownedUmas || [],
    ownedParents: inventory?.ownedParents || [],
    allCards: this.repo.getAllSupportCards(),
    goalMode,
  });

  const ratioSummary = formatDeckRatio(ratio);

  const harmonySummary = this.analyzeDeckHarmony({
    uma,
    umaInstance,
    scenario,
    deckCards: selectedDeck,
    distance,
    style,
    surface,
    goalMode,
  });

  return {
    id,
    title,
    badge,
    description,
    ratioSummary,
    targetUmaId: uma.id,
    scenarioId: scenario.id,
    goalMode,
    targetDistance: distance,
    targetStyle: style,
    ownedCardsUsed: selectedDeck.filter((c) => !c.isRental).length,
    deckScore: totalDeckScore,
    trainingScore: Math.round(totalTrainingScore),
    skillSynergyScore: Math.round(totalSynergyScore),
    recommendedDeck: selectedDeck.map(({ master: _m, ...rest }) => rest),
    targetStats,
    prioritySkills,
    inheritanceTips,
    parentRecommendations,
    harmonySummary,
  };
}

export function analyzeDeckHarmony({
  uma,
  umaInstance,
  scenario,
  deckCards = [],
  distance = 'Mile',
  style = 'FrontRunner',
  surface = 'Turf',
  goalMode = 'career',
}) {
  const potentialLevel = Number(umaInstance?.potentialLevel) || 5;
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  const compatibleGoldMap = new Map();

  // Uma Awakening / Evolution Golds
  (uma?.awakeningSkills || []).forEach((sk) => {
    if (!sk.isGold || potentialLevel < sk.potentialLevel) return;
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvo = matchedEvos[0] || null;
    const fit =
      (primaryEvo &&
        evaluateSkillFit(primaryEvo.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
          goalMode,
        })) ||
      evaluateSkillFit(sk.skillName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
      });
    if (!fit) return;
    compatibleGoldMap.set(sk.skillName, {
      skillName: primaryEvo ? primaryEvo.name : sk.skillName,
      baseSkillName: primaryEvo ? sk.skillName : null,
      role: fit.role,
      fitScore: fit.fitScore,
      tier: getSkillTier(fit.fitScore),
      sourceType: 'uma',
      sourceLabel: `${uma?.name || 'Uma'} (Lv${sk.potentialLevel})`,
      isGuaranteed: true,
      isRng: false,
      isEvolved: Boolean(primaryEvo),
    });
  });

  const offStrategyCards = [];
  let totalRaceBonus = 0;

  (deckCards || []).forEach((item) => {
    const card = item.master || this.repo.getSupportCard(item.cardId);
    if (!card) return;
    const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
    const rb =
      Number(
        item.cardStats?.raceBonus ??
          card.effectsByLB?.[lbKey]?.raceBonus ??
          card.effectsByLB?.['4']?.raceBonus
      ) || 0;
    totalRaceBonus += rb;

    const goldSum =
      item.goldSummary ||
      evaluateCardGoldSkillsForBuild(card, { distance, style, surface, goalMode });
    const bestGold = goldSum?.bestCompatibleGold;
    if (bestGold) {
      const existing = compatibleGoldMap.get(bestGold.skillName);
      if (!existing) {
        compatibleGoldMap.set(bestGold.skillName, {
          skillName: bestGold.skillName,
          role: bestGold.role,
          fitScore: bestGold.fitScore,
          tier: bestGold.tier,
          sourceType: 'card',
          sourceLabel: card.name,
          cardId: card.id,
          isGuaranteed: goldSum.isGuaranteed,
          isRng: goldSum.isRng,
          isEvolved: false,
        });
      } else if (!existing.sourceLabel.includes(card.name)) {
        existing.sourceLabel = `${existing.sourceLabel} · ${card.name}`;
      }
    } else if (goldSum?.primaryGold) {
      offStrategyCards.push({
        cardId: card.id,
        cardName: card.name,
        goldSkillName: goldSum.primaryGold.skillName,
        expectedContext:
          goldSum.primaryGold.stylesLabel !== 'Todas'
            ? goldSum.primaryGold.stylesLabel
            : goldSum.primaryGold.distancesLabel,
      });
    }
  });

  const compatibleGolds = Array.from(compatibleGoldMap.values()).sort(
    (a, b) => b.fitScore - a.fitScore
  );
  const cardGolds = compatibleGolds.filter((g) => g.sourceType === 'card');
  const guaranteedCardGolds = cardGolds.filter((g) => g.isGuaranteed);
  const rngCardGolds = cardGolds.filter((g) => g.isRng);

  const roleCounts = { speed: 0, accel: 0, recovery: 0, positioning: 0 };
  compatibleGolds.forEach((g) => {
    if (g.role === 'Velocidade') roleCounts.speed += 1;
    else if (g.role === 'Aceleração') roleCounts.accel += 1;
    else if (g.role === 'Recuperação') roleCounts.recovery += 1;
    else if (g.role === 'Largada / Posição') roleCounts.positioning += 1;
  });

  const linkMaster = scenario?.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
  const linkEntry = linkMaster
    ? (deckCards || []).find((c) => c.cardId === linkMaster.id) || null
    : null;

  const allMatchedHints = new Set();
  (deckCards || []).forEach((c) => {
    (c.matchedHints || []).forEach((h) => allMatchedHints.add(h));
  });

  const warnings = [];
  const needsRecovery = distance === 'Medium' || distance === 'Long';
  if (needsRecovery && roleCounts.recovery === 0) {
    warnings.push(
      distance === 'Long'
        ? 'Prova Long sem Gold de Recuperação (ex: Swinging Maestro / Cooldown). Priorize Stamina alta ou inclua Super Creek.'
        : 'Prova Medium sem Gold de Recuperação. Garanta Stamina suficiente ou uma skill de cura.'
    );
  }
  if (
    style === 'FrontRunner' &&
    !allMatchedHints.has('Groundwork') &&
    !compatibleGoldMap.has('Taking the Lead') &&
    !allMatchedHints.has('Early Lead')
  ) {
    warnings.push(
      'Front Runner sem Groundwork / Taking the Lead nos hints: busque Spark de Groundwork nos Parents.'
    );
  }
  if (scenario?.id === 'scenario_mnt' && totalRaceBonus < 35) {
    warnings.push(
      `Race Bonus em ${totalRaceBonus}% (meta Trackblazer: 35%+ para maximizar ganhos de corrida).`
    );
  }
  if (linkMaster && !linkEntry) {
    warnings.push(
      `Sem a carta Link do cenário (${linkMaster.name}) — mecânicas exclusivas de ${scenario.name} ficam reduzidas.`
    );
  }

  return {
    compatibleGolds,
    cardGoldsCount: cardGolds.length,
    guaranteedCardGoldsCount: guaranteedCardGolds.length,
    rngCardGoldsCount: rngCardGolds.length,
    umaGoldsCount: compatibleGolds.filter((g) => g.sourceType === 'uma').length,
    offStrategyCards,
    roleCounts,
    totalRaceBonus,
    linkStatus: {
      hasLinkRequirement: Boolean(linkMaster),
      linkCardId: linkMaster?.id || null,
      linkCardName: linkMaster?.name || null,
      present: Boolean(linkEntry),
      inRental: Boolean(linkEntry?.isRental),
    },
    warnings,
  };
}

export function generateBestDecks(
  inventory,
  umaId,
  scenarioId,
  distance,
  style,
  surfaceOverride = null,
  goalMode = 'career'
) {
  const scenario = this.repo.getScenario(scenarioId);
  const uma = this.repo.getUma(umaId);
  if (!scenario || !uma) throw new Error('Cenário ou Uma não encontrados.');

  const umaInstance = (inventory.ownedUmas || []).find((u) => u.umaId === umaId) || null;
  const surface =
    surfaceOverride ||
    (uma.surfaceAptitude?.Dirt === 'A' && uma.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');

  const isEndurance = distance === 'Medium' || distance === 'Long';
  const primaryRatioEntry =
    (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
  const primaryRatio = primaryRatioEntry.ratios;

  const trainedUmaCharKey = getUmaCharacterKey(uma);
  const excludedOwnCharCards = [];
  const scoredUserCards = (inventory.ownedCards || [])
    .map((c) => {
      const master = this.repo.getSupportCard(c.cardId);
      if (!master) return null;
      if (trainedUmaCharKey && getCardCharacterKeys(master).includes(trainedUmaCharKey)) {
        excludedOwnCharCards.push(master.name);
        return null;
      }
      return this.scoreCardForBuild(c, master, {
        distance,
        style,
        surface,
        uma,
        goalMode,
        scenarioId,
      });
    })
    .filter(Boolean);

  const scoredCatalogCards = this.repo
    .getAllSupportCards()
    .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
    .map((c) =>
      this.scoreCardForBuild(
        { cardId: c.id, uncapLevel: 4 },
        c,
        { distance, style, surface, uma, goalMode, scenarioId }
      )
    );

  const skillFocusRatio =
    goalMode === 'team_trials'
      ? distance === 'Sprint' || distance === 'Mile'
        ? { Speed: 2, Wisdom: 3, Power: 1 }
        : { Speed: 2, Stamina: 1, Wisdom: 3 }
      : distance === 'Sprint'
        ? { Speed: 3, Power: 1, Wisdom: 2 }
        : distance === 'Mile'
          ? { Speed: 2, Power: 1, Wisdom: 3 }
          : distance === 'Medium'
            ? { Speed: 2, Stamina: 1, Wisdom: 2, Power: 1 }
            : { Speed: 2, Stamina: 2, Wisdom: 2 };

  const altAttributeRatio =
    goalMode === 'team_trials'
      ? distance === 'Sprint' || distance === 'Mile'
        ? { Speed: 3, Guts: 1, Wisdom: 2 }
        : { Speed: 2, Stamina: 2, Wisdom: 2 }
      : distance === 'Sprint' || distance === 'Mile'
        ? { Speed: 3, Guts: 1, Wisdom: 2 }
        : { Speed: 3, Stamina: 2, Wisdom: 1 };

  const styleShortLabel =
    style === 'FrontRunner'
      ? 'Front'
      : style === 'PaceChaser'
        ? 'Pace'
        : style === 'LateBloomer'
          ? 'Late'
          : 'End';

  const candidates = [
    this.assembleDeckFromStrategy({
      id: 'meta_primary',
      title: goalMode === 'team_trials' ? 'Deck Arena Meta (Base)' : 'Deck Meta do Cenário',
      badge: 'RECOMENDADO',
      description:
        goalMode === 'team_trials'
          ? `Base sólida em ${scenario.name} (${primaryRatioEntry.strategy}) priorizando ativação de Gold Skills e pontuação no Team Trials.`
          : `Segue o formato ideal de ${scenario.name} (${primaryRatioEntry.strategy}) para fechar o Modo Carreira com consistência.`,
      scoredUserCards,
      scoredCatalogCards,
      ratio: primaryRatio,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      rentalMode: 'auto',
      prioritizeSkills: goalMode === 'team_trials',
      inventory,
      goalMode,
    }),
    this.assembleDeckFromStrategy({
      id: 'skill_synergy',
      title:
        goalMode === 'team_trials'
          ? `Foco Arena: Wit & Gold Skills (${distance})`
          : `Foco em Skills (${distance} / ${styleShortLabel})`,
      badge: goalMode === 'team_trials' ? 'SCORE ARENA' : 'SINERGIA',
      description:
        goalMode === 'team_trials'
          ? `Maximiza Wisdom e cartas com mais hints ativos/Gold para ${distance} e ${styleShortLabel} no Team Trials.`
          : `Prioriza suas cartas com mais hints úteis para ${distance} e ${style}, com empréstimo focado em habilidades.`,
      scoredUserCards,
      scoredCatalogCards,
      ratio: skillFocusRatio,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      rentalMode: 'skill_ssr',
      prioritizeSkills: true,
      inventory,
      goalMode,
    }),
    this.assembleDeckFromStrategy({
      id: 'alt_balance',
      title: isEndurance ? 'Alternativo Stamina & Power' : 'Alternativo Speed & Power',
      badge: 'ALTERNATIVO',
      description: isEndurance
        ? 'Distribuição alternativa para garantir Stamina e aceleração sem depender de carta Link.'
        : 'Distribuição alternativa focada em atingir o teto de Speed e Power/Guts.',
      scoredUserCards,
      scoredCatalogCards,
      ratio: altAttributeRatio,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      rentalMode: 'skill_ssr',
      prioritizeSkills: false,
      inventory,
      goalMode,
    }),
  ];

  const seenSignatures = new Set();
  const uniqueDecks = [];
  candidates.forEach((deck) => {
    const sig = deck.recommendedDeck
      .map((c) => `${c.cardId}:${c.isRental ? 'R' : 'O'}`)
      .sort()
      .join('|');
    if (!seenSignatures.has(sig)) {
      seenSignatures.add(sig);
      uniqueDecks.push({
        ...deck,
        strategyBadge: deck.badge,
        excludedOwnCharCards,
      });
    }
  });

  // Sort monotonically by deckScore descending so #1 RECOMENDADO is always the highest-scoring deck.
  // Ties keep meta_primary first to honor scenario structure.
  uniqueDecks.sort((a, b) => {
    if (b.deckScore !== a.deckScore) return b.deckScore - a.deckScore;
    if (a.id === 'meta_primary') return -1;
    if (b.id === 'meta_primary') return 1;
    return 0;
  });

  const rankedDecks = uniqueDecks.map((deck, idx) => ({
    ...deck,
    rank: idx + 1,
    badge: idx === 0 ? 'RECOMENDADO' : deck.strategyBadge === 'RECOMENDADO' ? 'META CENÁRIO' : deck.strategyBadge,
  }));

  return {
    targetUmaId: umaId,
    scenarioId,
    goalMode,
    targetDistance: distance,
    targetStyle: style,
    rankingMetric: 'deckScore',
    rankingRule: 'Ordenado pelo Score Total do Deck (Treino + Sinergia ×0,9)',
    umaAptitudes: {
      surface,
      surfaceRank: uma.surfaceAptitude?.[surface] || 'G',
      distanceRank: uma.distanceAptitude?.[distance] || 'G',
      styleRank: uma.styleAptitude?.[style] || 'G',
    },
    decks: rankedDecks,
    primaryDeck: rankedDecks[0],
  };
}

export function generateBestDeck(
  inventory,
  umaId,
  scenarioId,
  distance,
  style,
  surfaceOverride = null,
  goalMode = 'career'
) {
  const bundle = this.generateBestDecks(
    inventory,
    umaId,
    scenarioId,
    distance,
    style,
    surfaceOverride,
    goalMode
  );
  return {
    ...bundle.primaryDeck,
    umaAptitudes: bundle.umaAptitudes,
    decks: bundle.decks,
  };
}

export function generateMetaReferenceDeck(
  umaId,
  scenarioId,
  distance,
  style,
  surfaceOverride = null,
  goalMode = 'career',
  ownedCards = []
) {
  const scenario = this.repo.getScenario(scenarioId);
  const uma = this.repo.getUma(umaId);
  if (!scenario || !uma) return null;

  const surface =
    surfaceOverride ||
    (uma.surfaceAptitude?.Dirt === 'A' && uma.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');
  const trainedUmaCharKey = getUmaCharacterKey(uma);
  const ownedCardsById = new Map();
  (ownedCards || []).forEach((c) => {
    if (!c?.cardId) return;
    const key = String(c.cardId);
    const prev = ownedCardsById.get(key);
    if (!prev || (Number(c.uncapLevel) || 0) > (Number(prev.uncapLevel) || 0)) {
      ownedCardsById.set(key, c);
    }
  });

  const allCards = this.repo.getAllSupportCards();
  const eligibleCards = allCards.filter(
    (c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey))
  );
  const ssrPool = eligibleCards.filter((c) => c.rarity === 'SSR');
  const sourcePool = ssrPool.length >= 6 ? ssrPool : eligibleCards;

  const scoredPool = sourcePool.map((c) =>
    this.scoreCardForBuild(
      { cardId: c.id, uncapLevel: 4 },
      c,
      { distance, style, surface, uma, goalMode, scenarioId }
    )
  );

  const isEndurance = distance === 'Medium' || distance === 'Long';
  const primaryRatioEntry =
    (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
  const primaryRatio = primaryRatioEntry?.ratios || { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 };

  const skillFocusRatio =
    goalMode === 'team_trials'
      ? distance === 'Sprint' || distance === 'Mile'
        ? { Speed: 2, Wisdom: 3, Power: 1 }
        : { Speed: 2, Stamina: 1, Wisdom: 3 }
      : distance === 'Sprint'
        ? { Speed: 3, Power: 1, Wisdom: 2 }
        : distance === 'Mile'
          ? { Speed: 2, Power: 1, Wisdom: 3 }
          : distance === 'Medium'
            ? { Speed: 2, Stamina: 1, Wisdom: 2, Power: 1 }
            : { Speed: 2, Stamina: 2, Wisdom: 2 };

  const linkMaster = scenario.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
  const umaCharSet = trainedUmaCharKey ? new Set([trainedUmaCharKey]) : new Set();
  const linkEligible = Boolean(linkMaster && !cardConflictsWithUsedChars(linkMaster, umaCharSet));

  const buildRatioWithLink = (baseRatio, linkCardType) => {
    const next = { ...baseRatio };
    if ((next[linkCardType] || 0) >= 1) return next;
    const trimOrder = ['Power', 'Guts', 'Wisdom', 'Speed', 'Stamina'];
    for (const t of trimOrder) {
      if ((next[t] || 0) > 1 || (t !== 'Speed' && t !== 'Stamina' && (next[t] || 0) >= 1)) {
        next[t] -= 1;
        next[linkCardType] = 1;
        return next;
      }
    }
    return { ...primaryRatio };
  };

  const pickMetaDeck = ({ id, title, ratio, prioritizeSkills, prioritizeLink }) => {
    const sortCards = (a, b) => {
      if (prioritizeSkills) {
        return b.synergyScore * 1.7 + b.trainingScore - (a.synergyScore * 1.7 + a.trainingScore);
      }
      return b.score - a.score;
    };

    const selected = [];
    const usedCardIds = new Set();
    const usedCharKeys = new Set();
    if (trainedUmaCharKey) usedCharKeys.add(trainedUmaCharKey);

    const orderedRatioEntries = Object.entries(ratio).sort(([typeA], [typeB]) => {
      const isSupA = typeA === 'Friend' || typeA === 'Group';
      const isSupB = typeB === 'Friend' || typeB === 'Group';
      if (isSupA !== isSupB) return isSupA ? -1 : 1;
      return 0;
    });

    orderedRatioEntries.forEach(([cardType, targetCount]) => {
      const limit = (cardType === 'Friend' || cardType === 'Group') && targetCount > 0 ? 1 : targetCount;
      const candidates = scoredPool
        .filter(
          (c) =>
            c.master.cardType === cardType &&
            !usedCardIds.has(c.instance.cardId) &&
            !cardConflictsWithUsedChars(c.master, usedCharKeys)
        )
        .sort((a, b) => {
          if (prioritizeLink && scenario.linkCardId) {
            const aLink = a.instance.cardId === scenario.linkCardId ? 1 : 0;
            const bLink = b.instance.cardId === scenario.linkCardId ? 1 : 0;
            if (aLink !== bLink) return bLink - aLink;
          }
          return sortCards(a, b);
        });

      for (let i = 0; i < limit && i < candidates.length && selected.length < 6; i += 1) {
        const picked = candidates[i];
        if (cardConflictsWithUsedChars(picked.master, usedCharKeys)) continue;
        selected.push(picked);
        usedCardIds.add(picked.instance.cardId);
        markCardCharsUsed(picked.master, usedCharKeys);
      }
    });

    if (selected.length < 6) {
      const hasSupportType = selected.some(
        (s) => s.master.cardType === 'Friend' || s.master.cardType === 'Group'
      );
      const fallback = scoredPool
        .filter((c) => {
          if (usedCardIds.has(c.instance.cardId)) return false;
          if (cardConflictsWithUsedChars(c.master, usedCharKeys)) return false;
          if (hasSupportType && (c.master.cardType === 'Friend' || c.master.cardType === 'Group')) {
            return false;
          }
          return true;
        })
        .sort(sortCards);

      while (selected.length < 6 && fallback.length > 0) {
        const next = fallback.shift();
        if (cardConflictsWithUsedChars(next.master, usedCharKeys)) continue;
        selected.push(next);
        usedCardIds.add(next.instance.cardId);
        markCardCharsUsed(next.master, usedCharKeys);
      }
    }

    const cards = selected.map((picked) => {
      const ownedInstance = ownedCardsById.get(picked.instance.cardId) || null;
      return {
        cardId: picked.instance.cardId,
        uncapLevel: 4,
        master: picked.master,
        trainingScore: picked.trainingScore,
        cardStats: picked.cardStats,
        synergyScore: picked.synergyScore,
        goldTradeoff: picked.goldTradeoff,
        goldSummary: picked.goldSummary,
        matchedHints: (picked.matchedHints || []).map((h) => h.skillName),
        ownedInstance,
        isScenarioLink: scenario.linkCardId === picked.instance.cardId,
      };
    });

    const trainingScore = cards.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
    const synergyScore = cards.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
    const deckScore = Math.round(trainingScore + synergyScore * 0.9);
    const actualRatioCounts = {};
    cards.forEach((c) => {
      const t = c.master?.cardType;
      if (t) actualRatioCounts[t] = (actualRatioCounts[t] || 0) + 1;
    });
    const ratioSummary = formatDeckRatio(actualRatioCounts);

    return {
      id,
      title,
      ratioSummary,
      deckScore,
      trainingScore: Math.round(trainingScore),
      skillSynergyScore: Math.round(synergyScore),
      ownedCount: cards.filter((c) => Boolean(c.ownedInstance)).length,
      hasScenarioLink: Boolean(
        scenario.linkCardId && cards.some((c) => c.cardId === scenario.linkCardId)
      ),
      harmonySummary: this.analyzeDeckHarmony({
        uma,
        umaInstance: null,
        scenario,
        deckCards: cards,
        distance,
        style,
        surface,
        goalMode,
      }),
      cards,
    };
  };

  const candidates = linkEligible
    ? [
        pickMetaDeck({
          id: 'meta_scenario',
          title: `${scenario.name} (${primaryRatioEntry?.strategy || 'Meta'})`,
          ratio: primaryRatio,
          prioritizeSkills: goalMode === 'team_trials',
          prioritizeLink: true,
        }),
        pickMetaDeck({
          id: 'meta_skill_link',
          title: `${scenario.name} · Foco em Skills + Link (${distance})`,
          ratio: buildRatioWithLink(skillFocusRatio, linkMaster.cardType),
          prioritizeSkills: true,
          prioritizeLink: true,
        }),
      ]
    : [
        pickMetaDeck({
          id: 'meta_scenario',
          title: `${scenario.name} (${primaryRatioEntry?.strategy || 'Meta'})`,
          ratio: primaryRatio,
          prioritizeSkills: goalMode === 'team_trials',
          prioritizeLink: false,
        }),
        pickMetaDeck({
          id: 'meta_skill_focus',
          title: `Foco Meta em Skills (${distance})`,
          ratio: skillFocusRatio,
          prioritizeSkills: true,
          prioritizeLink: false,
        }),
      ];

  candidates.sort((a, b) => {
    if (linkEligible) {
      const aLink = a.hasScenarioLink ? 1 : 0;
      const bLink = b.hasScenarioLink ? 1 : 0;
      if (aLink !== bLink) return bLink - aLink;
    }
    return b.deckScore - a.deckScore;
  });
  return candidates[0];
}
