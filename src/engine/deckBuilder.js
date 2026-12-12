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
import {
  analyzeDeckPortfolio,
  buildCardPortfolioProfile,
  buildUmaPortfolioProfile,
} from './deckPortfolio';
import { calculateUmaSuitabilityBreakdown } from './umaSuitability';
import { findExplicitMetaEntry } from './metaCompare';

const FLEX_TYPES_STAT = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'];

function getEngineMemoCache(engineCtx, explicitCache = null) {
  if (explicitCache) return explicitCache;
  if (!engineCtx || typeof engineCtx !== 'object') return null;
  if (!engineCtx._memoCache) {
    engineCtx._memoCache = {
      scoreCard: new Map(),
      synergy: new Map(),
      events: new Map(),
      cardProfilesByCtx: new Map(),
    };
  }
  return engineCtx._memoCache;
}

function computeTargetStatsForBuild({ scenario, distance, style, goalMode }) {
  const cap = scenario?.statCap || {};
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
  const careerStaminaBuffer =
    goalMode === 'career' && (distance === 'Medium' || distance === 'Long') ? 50 : 0;
  const arenaGutsAdj = goalMode === 'team_trials' ? 100 : 0;

  return {
    Speed: clampStat('Speed', distance === 'Sprint' || distance === 'Mile' ? 1500 : 1400),
    Stamina: clampStat('Stamina', baseStamina + styleStaminaAdj + careerStaminaBuffer),
    Power: clampStat('Power', 1200 + stylePowerAdj),
    Guts: clampStat('Guts', 1000 + arenaGutsAdj),
    Wisdom: clampStat('Wisdom', (goalMode === 'team_trials' ? 1150 : 1000) + styleWisdomAdj),
  };
}

function normalizeRatio(ratioObj) {
  const next = {};
  Object.entries(ratioObj || {}).forEach(([k, v]) => {
    const n = Number(v) || 0;
    if (n > 0) next[k] = n;
  });
  return next;
}

function ratioSignature(ratioObj) {
  return Object.entries(ratioObj)
    .filter(([, v]) => v > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join('|');
}

function generateFlexibleRatios(
  baseRatio,
  { maxDelta = 1, maxSupport = 1, linkCardType = null, preserveLinkType = false } = {}
) {
  const normalizedBase = normalizeRatio(baseRatio);
  const seen = new Map();
  seen.set(ratioSignature(normalizedBase), { ratio: normalizedBase, isBase: true });

  if (maxDelta <= 0) {
    return Array.from(seen.values());
  }

  const candidateAddTypes = [...FLEX_TYPES_STAT];
  if (linkCardType && !candidateAddTypes.includes(linkCardType)) {
    candidateAddTypes.push(linkCardType);
  }

  Object.keys(normalizedBase).forEach((decType) => {
    if ((normalizedBase[decType] || 0) <= 0) return;
    // Evita zerar o último card de Speed ou a carta Link (Group/Friend) quando preservada pelo cenário
    if (decType === 'Speed' && normalizedBase[decType] <= 1) return;
    if (preserveLinkType && linkCardType && decType === linkCardType && normalizedBase[decType] <= 1) {
      return;
    }

    candidateAddTypes.forEach((incType) => {
      if (incType === decType) return;
      const isIncSupport = incType === 'Friend' || incType === 'Group';
      const currentSupportCount =
        (normalizedBase.Friend || 0) + (normalizedBase.Group || 0) - (decType === 'Friend' || decType === 'Group' ? 1 : 0);
      if (isIncSupport && currentSupportCount >= maxSupport) return;

      const variant = { ...normalizedBase };
      variant[decType] = (variant[decType] || 0) - 1;
      if (variant[decType] <= 0) delete variant[decType];
      variant[incType] = (variant[incType] || 0) + 1;

      const sig = ratioSignature(variant);
      if (!seen.has(sig)) {
        seen.set(sig, { ratio: variant, isBase: false });
      }
    });
  });

  return Array.from(seen.values()).slice(0, 10);
}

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
  targetStamina = null,
  opponentContext = null,
  umaSuitabilityScore = null,
  searchContext = null,
  referenceMode = false,
  searchOverrides = null,
  skipAlternatives = false,
  skipParents = false,
  metaGuideEntry = null,
}) {
  const searchCfg = metaWeights.deckSearch || {};
  const metaGuidanceCfg = searchCfg.metaGuidance || {};
  const metaKeyCardBonus = Number(metaGuidanceCfg.keyCardBonus ?? 28);
  const metaAltCardBonus = Number(metaGuidanceCfg.alternativeCardBonus ?? 14);
  const metaKeyCardSet = new Set(metaGuideEntry?.keyCardIds || []);
  const metaAltCardSet = new Set(metaGuideEntry?.alternativeCardIds || []);
  const getMetaCardBonus = (cardId) =>
    metaKeyCardSet.has(cardId)
      ? metaKeyCardBonus
      : metaAltCardSet.has(cardId)
        ? metaAltCardBonus
        : 0;
  const synergyDeckWeight = searchCfg.synergyDeckWeight ?? 0.9;
  const topNPerType = searchOverrides?.topNPerType ?? searchCfg.topNPerType ?? 8;
  const beamWidth = searchOverrides?.beamWidth ?? searchCfg.beamWidth ?? 14;
  const maxRatioFlexDelta = searchOverrides?.maxRatioFlexDelta ?? searchCfg.maxRatioFlexDelta ?? 1;
  const maxSupportCards = searchCfg.maxSupportCards ?? 1;
  const strategyProfiles = searchCfg.strategyProfiles || {};
  const profileKey = id in strategyProfiles ? id : prioritizeSkills ? 'skill_synergy' : 'meta_primary';
  const profileWeights = strategyProfiles[profileKey] || {
    trainingWeight: 1.0,
    synergyWeight: 0.9,
    coverageWeight: 0.85,
    suitabilityWeight: 0.25,
    ratioAdherenceBonus: 20,
  };

  const skillSynergyWeight = metaWeights.deckStrategy?.prioritizeSkillsSynergyWeight ?? 1.7;
  const sortCards = (a, b) => {
    if (prioritizeSkills) {
      const aVal = a.synergyScore * skillSynergyWeight + a.trainingScore;
      const bVal = b.synergyScore * skillSynergyWeight + b.trainingScore;
      return bVal - aVal;
    }
    return b.score - a.score;
  };

  const resolvedTargetStats =
    searchContext?.targetStats ||
    computeTargetStatsForBuild({ scenario, distance, style, goalMode });
  const effectiveTargetStamina = targetStamina ?? resolvedTargetStats.Stamina;

  const ownedCardsById = new Map((inventory?.ownedCards || []).map((c) => [c.cardId, c]));
  const ownedCardIds = new Set(ownedCardsById.keys());
  const trainedUmaCharKey = getUmaCharacterKey(uma);
  const umaCharSet = new Set(trainedUmaCharKey ? [trainedUmaCharKey] : []);

  const catalogScoredPool =
    scoredCatalogCards ||
    this.repo
      .getAllSupportCards()
      .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
      .map((c) =>
        this.scoreCardForBuild(
          { cardId: c.id, uncapLevel: 4 },
          c,
          {
            distance,
            style,
            surface,
            uma,
            goalMode,
            scenarioId: scenario.id,
            targetStamina: effectiveTargetStamina,
            opponentContext,
          }
        )
      );

  const linkMaster = scenario.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
  const linkEligible = Boolean(
    linkMaster && !cardConflictsWithUsedChars(linkMaster, umaCharSet)
  );
  const linkCardOwned = linkEligible ? ownedCardsById.get(scenario.linkCardId) : null;
  const overrideRentalId = inventory.rentalCardOverride?.cardId || null;

  const wantsLinkCard =
    rentalMode === 'link' ||
    (rentalMode === 'auto' && ((ratio.Group || 0) > 0 || (ratio.Friend || 0) > 0));

  const cardProfilesById =
    searchContext?.cardProfilesById ||
    new Map(
      [...scoredUserCards, ...catalogScoredPool].map((sc) => [
        sc.instance.cardId,
        buildCardPortfolioProfile(sc.master, {
          distance,
          style,
          surface,
          goalMode,
          targetStamina: effectiveTargetStamina,
          opponentContext,
        }),
      ])
    );

  const umaProfile =
    searchContext?.umaProfile ||
    buildUmaPortfolioProfile(uma, umaInstance, {
      distance,
      style,
      surface,
      goalMode,
      targetStamina: effectiveTargetStamina,
      opponentContext,
    });

  const effectiveSuitability =
    umaSuitabilityScore ??
    calculateUmaSuitabilityBreakdown.call(
      this,
      umaInstance || { umaId: uma.id, starUnlock: uma.baseRarity || 3, potentialLevel: 5 },
      surface,
      distance,
      style
    ).totalScore;

  // 1. Poda do pool por tipo (top-N por tipo + carta Link + melhor Recovery em Long/Medium)
  const prunedByType = new Map();
  const isEnduranceDist = distance === 'Medium' || distance === 'Long';
  const eligibleOwned = scoredUserCards.filter(
    (c) => !cardConflictsWithUsedChars(c.master, umaCharSet)
  );

  const allCardTypes = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'];
  allCardTypes.forEach((cardType) => {
    const typeCards = eligibleOwned
      .filter((c) => c.master.cardType === cardType)
      .slice()
      .sort(sortCards);

    const keep = [];
    const keepIds = new Set();
    const addKeep = (item) => {
      if (!item || keepIds.has(item.instance.cardId)) return;
      keepIds.add(item.instance.cardId);
      keep.push(item);
    };

    if (scenario.linkCardId) {
      const ownedLink = typeCards.find((c) => c.instance.cardId === scenario.linkCardId);
      if (ownedLink) addKeep(ownedLink);
    }
    if (metaKeyCardSet.size > 0 || metaAltCardSet.size > 0) {
      typeCards.forEach((c) => {
        if (metaKeyCardSet.has(c.instance.cardId) || metaAltCardSet.has(c.instance.cardId)) {
          addKeep(c);
        }
      });
    }
    if (isEnduranceDist && cardType === 'Stamina') {
      const topRec = typeCards.find((c) => c.goldSummary?.bestCompatibleGold?.role === 'Recuperação');
      if (topRec) addKeep(topRec);
    }
    typeCards.slice(0, topNPerType).forEach(addKeep);
    prunedByType.set(cardType, keep);
  });

  const flatPrunedOwned = Array.from(prunedByType.values())
    .flat()
    .sort(sortCards);

  // 2. Pool de candidatos para Empréstimo (Baia 6)
  const getRentalEffectiveScore = (item) => {
    const base =
      rentalMode === 'skill_ssr'
        ? item.synergyScore * 1.6 + item.trainingScore
        : item.score;
    if (referenceMode) return base;
    const owned = ownedCardsById.get(item.instance.cardId);
    if (!owned) return base;
    const ownedLb = Number(owned.uncapLevel) || 0;
    return ownedLb >= 2 ? base - 85 : base - 25;
  };
  const sortRentalCandidates = (a, b) => getRentalEffectiveScore(b) - getRentalEffectiveScore(a);

  const rentalCandidates = [];
  const seenRentalIds = new Set();
  const pushRental = (scoredItem) => {
    if (!scoredItem) return;
    if (seenRentalIds.has(scoredItem.instance.cardId)) return;
    if (cardConflictsWithUsedChars(scoredItem.master, umaCharSet)) return;
    seenRentalIds.add(scoredItem.instance.cardId);
    rentalCandidates.push(scoredItem);
  };

  if (overrideRentalId && !referenceMode) {
    const overrideScored = catalogScoredPool.find((c) => c.instance.cardId === overrideRentalId);
    if (overrideScored) pushRental(overrideScored);
  }
  if (rentalCandidates.length === 0) {
    const shouldSkipOwnedLinkRental = Boolean(
      !referenceMode && linkCardOwned && Number(linkCardOwned.uncapLevel) >= 2
    );
    if (wantsLinkCard && linkEligible && !shouldSkipOwnedLinkRental) {
      const linkScored = catalogScoredPool.find((c) => c.instance.cardId === scenario.linkCardId);
      if (linkScored) pushRental(linkScored);
    }
    if (metaKeyCardSet.size > 0) {
      catalogScoredPool
        .filter(
          (c) =>
            metaKeyCardSet.has(c.instance.cardId) &&
            (referenceMode || !ownedCardIds.has(c.instance.cardId))
        )
        .slice(0, 3)
        .forEach(pushRental);
    }
    const sortedCatalogRentals = catalogScoredPool
      .filter((item) => item.master.rarity === 'SSR')
      .slice()
      .sort(sortRentalCandidates);

    const unownedRentals = referenceMode
      ? sortedCatalogRentals
      : sortedCatalogRentals.filter((c) => !ownedCardIds.has(c.instance.cardId));
    const rentalSource = unownedRentals.length > 0 ? unownedRentals : sortedCatalogRentals;
    // Garante diversidade entre tipos no empréstimo (Link/Friend, Speed, Stamina/Recovery, Wisdom)
    allCardTypes.forEach((t) => {
      const bestOfType = rentalSource.find((c) => c.master.cardType === t);
      if (bestOfType) pushRental(bestOfType);
    });
    rentalSource.slice(0, 6).forEach(pushRental);
    if (rentalCandidates.length === 0) {
      catalogScoredPool.slice().sort(sortRentalCandidates).slice(0, 4).forEach(pushRental);
    }
  }

  const maxOwnedSlots = Math.min(5, eligibleOwned.length);

  // 3. Gera proporções flexíveis (±1 ao redor da proporção base) e busca com beam search
  const flexibleRatios = generateFlexibleRatios(ratio, {
    maxDelta: maxRatioFlexDelta,
    maxSupport: maxSupportCards,
    linkCardType: linkEligible ? linkMaster?.cardType : null,
    preserveLinkType: Boolean(
      wantsLinkCard &&
        linkEligible &&
        linkMaster?.cardType &&
        (ratio?.[linkMaster.cardType] || 0) > 0
    ),
  });

  const expandBeamForRatio = (targetOwnedCounts, reserveLinkCharKeys) => {
    // Constrói lista ordenada de tipos para preencher os `maxOwnedSlots`
    const desiredTypes = [];
    const sortedEntries = Object.entries(targetOwnedCounts).sort(([a], [b]) => {
      const aSup = a === 'Friend' || a === 'Group' ? 1 : 0;
      const bSup = b === 'Friend' || b === 'Group' ? 1 : 0;
      return bSup - aSup;
    });
    sortedEntries.forEach(([cardType, count]) => {
      const capped =
        (cardType === 'Friend' || cardType === 'Group') && count > maxSupportCards
          ? maxSupportCards
          : count;
      for (let i = 0; i < capped && desiredTypes.length < maxOwnedSlots; i += 1) {
        desiredTypes.push(cardType);
      }
    });
    while (desiredTypes.length < maxOwnedSlots) {
      desiredTypes.push(null);
    }

    let beam = [
      {
        cards: [],
        usedIds: new Set(),
        usedChars: new Set([...umaCharSet, ...reserveLinkCharKeys]),
        ownedUsedChars: new Set(umaCharSet),
        hasSupport: reserveLinkCharKeys.size > 0 && linkMaster && (linkMaster.cardType === 'Friend' || linkMaster.cardType === 'Group'),
        ownedHasSupport: false,
        scoreApprox: 0,
      },
    ];

    for (let step = 0; step < maxOwnedSlots; step += 1) {
      const targetType = desiredTypes[step];
      const nextStatesMap = new Map();

      for (const state of beam) {
        const pool =
          targetType && (prunedByType.get(targetType) || []).length > 0
            ? prunedByType.get(targetType)
            : flatPrunedOwned;

        let validOpts = pool.filter(
          (c) =>
            !state.usedIds.has(c.instance.cardId) &&
            !cardConflictsWithUsedChars(c.master, state.usedChars) &&
            !(
              state.hasSupport &&
              (c.master.cardType === 'Friend' || c.master.cardType === 'Group')
            )
        );
        if (validOpts.length === 0 && targetType) {
          validOpts = flatPrunedOwned.filter(
            (c) =>
              !state.usedIds.has(c.instance.cardId) &&
              !cardConflictsWithUsedChars(c.master, state.usedChars) &&
              !(
                state.hasSupport &&
                (c.master.cardType === 'Friend' || c.master.cardType === 'Group')
              )
          );
        }

        const branchLimit = Math.min(validOpts.length, 4);
        for (let b = 0; b < branchLimit; b += 1) {
          const cand = validOpts[b];
          const nextCards = [...state.cards, cand];
          const sig = nextCards
            .map((x) => x.instance.cardId)
            .sort()
            .join(',');
          const stepVal =
            (prioritizeSkills
              ? cand.synergyScore * skillSynergyWeight + cand.trainingScore
              : cand.trainingScore * profileWeights.trainingWeight +
                cand.synergyScore * profileWeights.synergyWeight) +
            getMetaCardBonus(cand.instance.cardId);
          const prevExisting = nextStatesMap.get(sig);
          const totalApprox = state.scoreApprox + stepVal;
          if (!prevExisting || totalApprox > prevExisting.scoreApprox) {
            const nextUsedIds = new Set(state.usedIds);
            nextUsedIds.add(cand.instance.cardId);
            const nextUsedChars = new Set(state.usedChars);
            markCardCharsUsed(cand.master, nextUsedChars);
            const nextOwnedUsedChars = new Set(state.ownedUsedChars);
            markCardCharsUsed(cand.master, nextOwnedUsedChars);
            const isCandSupport =
              cand.master.cardType === 'Friend' || cand.master.cardType === 'Group';
            const nextHasSupport = state.hasSupport || isCandSupport;
            const nextOwnedHasSupport = state.ownedHasSupport || isCandSupport;
            nextStatesMap.set(sig, {
              cards: nextCards,
              usedIds: nextUsedIds,
              usedChars: nextUsedChars,
              ownedUsedChars: nextOwnedUsedChars,
              hasSupport: nextHasSupport,
              ownedHasSupport: nextOwnedHasSupport,
              scoreApprox: totalApprox,
            });
          }
        }
      }

      const sortedNext = Array.from(nextStatesMap.values()).sort(
        (a, b) => b.scoreApprox - a.scoreApprox
      );
      if (sortedNext.length > 0) {
        beam = sortedNext.slice(0, beamWidth);
      }
    }

    return beam;
  };

  // Coleta combinações candidatas de 5 cartas próprias + 1 empréstimo
  const candidateDecks = [];
  const evaluatedDeckSignatures = new Set();

  const topRentalsToTry =
    overrideRentalId && !referenceMode
      ? rentalCandidates.slice(0, 1)
      : rentalCandidates.slice(0, referenceMode ? 6 : 4);

  const beamCache = new Map();

  flexibleRatios.forEach(({ ratio: flexRatio, isBase }) => {
    const tryWithRental = (rentalCand) => {
      const ownedTarget = { ...flexRatio };
      if (rentalCand && (ownedTarget[rentalCand.master.cardType] || 0) > 0) {
        ownedTarget[rentalCand.master.cardType] -= 1;
        if (ownedTarget[rentalCand.master.cardType] <= 0) {
          delete ownedTarget[rentalCand.master.cardType];
        }
      }
      const reserveChars =
        rentalCand && rentalCand.instance.cardId === scenario.linkCardId
          ? new Set(getCardCharacterKeys(rentalCand.master))
          : new Set();

      const beamCacheKey = `${ratioSignature(ownedTarget)}|${Array.from(reserveChars).sort().join(',')}`;
      let ownedBeams = beamCache.get(beamCacheKey);
      if (!ownedBeams) {
        ownedBeams = expandBeamForRatio(ownedTarget, reserveChars);
        beamCache.set(beamCacheKey, ownedBeams);
      }
      ownedBeams.slice(0, 3).forEach((beamState) => {
        // Verifica se rentalCand conflita com beamState (usando apenas cartas próprias + Uma, sem rejeitar a própria reserva do Link)
        let chosenRental = rentalCand;
        const rentalUsedChars = beamState.ownedUsedChars || beamState.usedChars;
        const rentalHasSupport = Boolean(beamState.ownedHasSupport);
        if (
          !chosenRental ||
          beamState.usedIds.has(chosenRental.instance.cardId) ||
          cardConflictsWithUsedChars(chosenRental.master, rentalUsedChars) ||
          (rentalHasSupport &&
            (chosenRental.master.cardType === 'Friend' ||
              chosenRental.master.cardType === 'Group'))
        ) {
          chosenRental =
            (rentalCand &&
              (rentalCandidates.find(
                (rc) =>
                  rc.master.cardType === rentalCand.master.cardType &&
                  !beamState.usedIds.has(rc.instance.cardId) &&
                  !cardConflictsWithUsedChars(rc.master, rentalUsedChars) &&
                  !(
                    rentalHasSupport &&
                    (rc.master.cardType === 'Friend' || rc.master.cardType === 'Group')
                  )
              ) ||
                catalogScoredPool.find(
                  (rc) =>
                    rc.master.cardType === rentalCand.master.cardType &&
                    !beamState.usedIds.has(rc.instance.cardId) &&
                    !cardConflictsWithUsedChars(rc.master, rentalUsedChars)
                ))) ||
            rentalCandidates.find(
              (rc) =>
                !beamState.usedIds.has(rc.instance.cardId) &&
                !cardConflictsWithUsedChars(rc.master, rentalUsedChars) &&
                !(
                  rentalHasSupport &&
                  (rc.master.cardType === 'Friend' || rc.master.cardType === 'Group')
                )
            ) ||
            catalogScoredPool.find(
              (rc) =>
                !beamState.usedIds.has(rc.instance.cardId) &&
                !cardConflictsWithUsedChars(rc.master, rentalUsedChars)
            ) ||
            null;
        }

        const sig = `${beamState.cards
          .map((c) => c.instance.cardId)
          .sort()
          .join(',')}|R:${chosenRental?.instance?.cardId || 'NONE'}`;
        if (evaluatedDeckSignatures.has(sig)) return;
        evaluatedDeckSignatures.add(sig);

        const allItems = chosenRental ? [...beamState.cards, chosenRental] : [...beamState.cards];
        const portfolio = analyzeDeckPortfolio({
          uma,
          umaInstance,
          deckCards: allItems.map((c) => ({ cardId: c.instance.cardId, master: c.master })),
          distance,
          style,
          surface,
          goalMode,
          targetStamina: effectiveTargetStamina,
          opponentContext,
          umaProfile,
          cardProfilesById,
        });

        const trainingSum = allItems.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
        const synergySum = allItems.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
        const hasScenarioLinkInDeck = Boolean(
          scenario.linkCardId && allItems.some((c) => c.instance.cardId === scenario.linkCardId)
        );
        const linkBonusMap = searchCfg.scenarioLinkDeckBonusByScenario || {};
        const scenarioLinkBonus = hasScenarioLinkInDeck
          ? Number(linkBonusMap[scenario.id] ?? linkBonusMap.default ?? 120)
          : 0;
        const metaGuidanceBonus = allItems.reduce(
          (acc, c) => acc + getMetaCardBonus(c.instance.cardId),
          0
        );
        const linkPresentBonus = wantsLinkCard && hasScenarioLinkInDeck ? 22 : 0;
        const rentalPenaltyIfOwnedHighLb =
          !referenceMode &&
          chosenRental &&
          ownedCardsById.has(chosenRental.instance.cardId) &&
          Number(ownedCardsById.get(chosenRental.instance.cardId).uncapLevel || 0) >= 2 &&
          chosenRental.instance.cardId !== overrideRentalId
            ? -30
            : 0;

        const objectiveScore =
          trainingSum * (profileWeights.trainingWeight ?? 1.0) +
          synergySum * (profileWeights.synergyWeight ?? 0.9) +
          portfolio.netAdjustment * (profileWeights.coverageWeight ?? 0.85) +
          effectiveSuitability * (profileWeights.suitabilityWeight ?? 0.25) +
          (isBase ? profileWeights.ratioAdherenceBonus ?? 20 : 0) +
          scenarioLinkBonus +
          metaGuidanceBonus +
          linkPresentBonus +
          rentalPenaltyIfOwnedHighLb;

        const deckScore = Math.round(
          trainingSum +
            synergySum * synergyDeckWeight +
            portfolio.netAdjustment +
            scenarioLinkBonus +
            metaGuidanceBonus
        );

        candidateDecks.push({
          ownedCards: beamState.cards,
          rentalCard: chosenRental,
          portfolio,
          trainingSum,
          synergySum,
          deckScore,
          objectiveScore,
        });
      });
    };

    if (topRentalsToTry.length > 0) {
      topRentalsToTry.forEach(tryWithRental);
    } else {
      tryWithRental(null);
    }
  });

  candidateDecks.sort((a, b) => {
    if (referenceMode) {
      if (b.deckScore !== a.deckScore) return b.deckScore - a.deckScore;
      return b.objectiveScore - a.objectiveScore;
    }
    if (b.objectiveScore !== a.objectiveScore) return b.objectiveScore - a.objectiveScore;
    return b.deckScore - a.deckScore;
  });

  const bestCandidate = candidateDecks[0] || {
    ownedCards: [],
    rentalCard: rentalCandidates[0] || null,
    portfolio: analyzeDeckPortfolio({
      uma,
      umaInstance,
      deckCards: [],
      distance,
      style,
      surface,
      goalMode,
      targetStamina: effectiveTargetStamina,
      opponentContext,
      umaProfile,
      cardProfilesById,
    }),
    trainingSum: 0,
    synergySum: 0,
    deckScore: 0,
    objectiveScore: 0,
  };

  // Monta array final (5 próprias + 1 empréstimo) mantendo ordem legível por tipo/baia
  const selectedDeck = [];
  const usedCardIds = new Set();
  const usedCharKeys = new Set(umaCharSet);

  bestCandidate.ownedCards.forEach((picked) => {
    const cardType = picked.master.cardType;
    const hintPreview = (picked.matchedHints || []).slice(0, 2).map((h) => h.skillName);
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
      matchedHints: (picked.matchedHints || []).map((h) => h.skillName),
      matchedHintDetails: picked.matchedHintDetails || [],
      debuffHints: (picked.debuffHints || []).map((h) => h.skillName),
      explanation: picked.explanation,
      reason:
        hintPreview.length > 0
          ? `${cardType} (${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`}) • Hints: ${hintPreview.join(', ')}`
          : `Alta performance de ${cardType} no ${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`} (Score: ${picked.score})`,
    });
    usedCardIds.add(picked.instance.cardId);
    markCardCharsUsed(picked.master, usedCharKeys);
  });

  if (bestCandidate.rentalCard) {
    const rentalScored = bestCandidate.rentalCard;
    const rentalMaster = rentalScored.master;
    const rentalCardId = rentalMaster.id;
    const rentalHints = (rentalScored.matchedHints || []).slice(0, 2).map((h) => h.skillName);
    const ownedCopyOfRental = ownedCardsById.get(rentalCardId);

    selectedDeck.push({
      cardId: rentalCardId,
      uncapLevel: 4,
      isRental: true,
      master: rentalMaster,
      trainingScore: rentalScored.trainingScore || 0,
      cardStats: rentalScored.cardStats,
      synergyScore: rentalScored.synergyScore || 0,
      goldTradeoff: rentalScored.goldTradeoff,
      goldSummary: rentalScored.goldSummary,
      matchedHints: (rentalScored.matchedHints || []).map((h) => h.skillName),
      matchedHintDetails: rentalScored.matchedHintDetails || [],
      debuffHints: (rentalScored.debuffHints || []).map((h) => h.skillName),
      explanation: rentalScored.explanation,
      reason:
        rentalCardId === scenario.linkCardId
          ? ownedCopyOfRental
            ? `Carta Link de ${scenario.name} emprestada no MLB (sua cópia está em ${ownedCopyOfRental.uncapLevel}LB)`
            : `Carta Link essencial de ${scenario.name} (MLB / 4LB)`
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
    matchedHintDetails: scoredItem.matchedHintDetails || [],
  });

  const deckSwapCandidates = [];

  if (!skipAlternatives) {
    selectedDeck.forEach((slotItem, slotIdx) => {
    const otherUsedCardIds = new Set(
      selectedDeck.filter((d) => d.cardId !== slotItem.cardId).map((d) => d.cardId)
    );
    const otherUsedCharKeys = new Set(umaCharSet);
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

    // Calcula impacto real no deckScore para cada alternativa e alimenta topSwaps
    const cardTopSwaps = alternatives.map((alt) => {
      const altMaster = this.repo.getSupportCard(alt.cardId);
      const swappedDeck = selectedDeck.map((d, idx) =>
        idx === slotIdx ? { ...alt, master: altMaster } : d
      );
      const swappedPortfolio = analyzeDeckPortfolio({
        uma,
        umaInstance,
        deckCards: swappedDeck,
        distance,
        style,
        surface,
        goalMode,
        targetStamina: effectiveTargetStamina,
        opponentContext,
        umaProfile,
        cardProfilesById,
      });
      const swappedTraining = swappedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
      const swappedSynergy = swappedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
      const swappedScore = Math.round(
        swappedTraining + swappedSynergy * synergyDeckWeight + swappedPortfolio.netAdjustment
      );
      const deltaPoints = swappedScore - bestCandidate.deckScore;
      alt.deckScoreDelta = deltaPoints;

      const swapObj = {
        slotIndex: slotIdx + 1,
        currentCardId: slotItem.cardId,
        currentCardName: slotItem.master?.name || slotItem.cardId,
        candidateCardId: alt.cardId,
        candidateCardName: altMaster?.name || alt.cardId,
        isRental: Boolean(slotItem.isRental),
        deltaPoints,
        reason:
          deltaPoints >= 0
            ? `Ganha ${deltaPoints} pts no deck (treino + cobertura)`
            : `Alternativa ${alt.sameType ? 'do mesmo tipo' : 'de outro tipo'} (${deltaPoints} pts no deck)`,
      };
      deckSwapCandidates.push(swapObj);
      return swapObj;
    });

    if (slotItem.explanation) {
      slotItem.explanation = {
        ...slotItem.explanation,
        topSwaps: cardTopSwaps.slice(0, 3),
      };
    }

      slotItem.alternatives = alternatives;
    });
  }

  const totalTrainingScore = selectedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const totalSynergyScore = selectedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const portfolio = bestCandidate.portfolio;
  const linkBonusMapFinal = searchCfg.scenarioLinkDeckBonusByScenario || {};
  const finalScenarioLinkBonus =
    scenario.linkCardId && selectedDeck.some((c) => c.cardId === scenario.linkCardId)
      ? Number(linkBonusMapFinal[scenario.id] ?? linkBonusMapFinal.default ?? 120)
      : 0;
  const finalMetaGuidanceBonus = selectedDeck.reduce(
    (acc, c) => acc + getMetaCardBonus(c.cardId),
    0
  );
  const totalDeckScore = Math.round(
    totalTrainingScore +
      totalSynergyScore * synergyDeckWeight +
      portfolio.netAdjustment +
      finalScenarioLinkBonus +
      finalMetaGuidanceBonus
  );

  const actualRatioCounts = {};
  selectedDeck.forEach((c) => {
    const t = c.master?.cardType;
    if (t) actualRatioCounts[t] = (actualRatioCounts[t] || 0) + 1;
  });
  const effectiveRatioCounts =
    Object.keys(actualRatioCounts).length > 0 ? actualRatioCounts : ratio;
  const ratioSummary = formatDeckRatio(effectiveRatioCounts);
  const plannedRatioLabel = formatDeckRatio(ratio, { separator: ' · ' });
  const actualRatioLabel = formatDeckRatio(effectiveRatioCounts, { separator: ' · ' });
  const resolvedTitle =
    plannedRatioLabel && actualRatioLabel && title.includes(`(${plannedRatioLabel})`)
      ? title.replace(`(${plannedRatioLabel})`, `(${actualRatioLabel})`)
      : title;

  const { prioritySkills, inheritanceTips } = recommendSkillsForBuild({
    uma,
    umaInstance,
    deckCards: selectedDeck,
    distance,
    style,
    surface,
    goalMode,
    targetStamina: effectiveTargetStamina,
    opponentContext,
  });

  const parentRecommendations = skipParents
    ? []
    : buildBuildParentRecommendations({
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

  const harmonySummary = this.analyzeDeckHarmony({
    uma,
    umaInstance,
    scenario,
    deckCards: selectedDeck,
    distance,
    style,
    surface,
    goalMode,
    targetStamina: effectiveTargetStamina,
    opponentContext,
    portfolioOverride: portfolio,
  });

  const topDeckSwaps = deckSwapCandidates
    .slice()
    .sort((a, b) => b.deltaPoints - a.deltaPoints)
    .slice(0, 3);

  const explanation = {
    breakdown: {
      training: Math.round(totalTrainingScore),
      synergy: Math.round(totalSynergyScore * synergyDeckWeight),
      coverage: portfolio.coverageScore,
      missingPenalty: portfolio.missingPenalty,
      duplicatePenalty: portfolio.duplicatePenalty,
      portfolioNet: portfolio.netAdjustment,
      scenarioLinkBonus: finalScenarioLinkBonus,
      metaGuidanceBonus: finalMetaGuidanceBonus,
      goldExpected: harmonySummary.compatibleGolds.length,
      recovery: portfolio.roleCounts['Recuperação'] || 0,
      debuff: portfolio.roleCounts['Tática / Debuff'] || 0,
      aptitude: Math.round(
        effectiveSuitability * (profileWeights.suitabilityWeight ?? 0.25)
      ),
      staminaMargin: portfolio.staminaMargin,
    },
    topSwaps: topDeckSwaps,
  };

  return {
    id,
    title: resolvedTitle,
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
    scenarioLinkBonus: finalScenarioLinkBonus,
    metaGuidanceBonus: finalMetaGuidanceBonus,
    metaGuideKeyCardIds: Array.from(metaKeyCardSet),
    metaGuideAltCardIds: Array.from(metaAltCardSet),
    recommendedDeck: selectedDeck.map(({ master: _m, ...rest }) => rest),
    targetStats: resolvedTargetStats,
    prioritySkills,
    inheritanceTips,
    parentRecommendations,
    harmonySummary,
    portfolio: {
      covered: portfolio.covered,
      missing: portfolio.missing,
      duplicates: portfolio.duplicates,
      roleCounts: portfolio.roleCounts,
      coverageScore: portfolio.coverageScore,
      missingPenalty: portfolio.missingPenalty,
      duplicatePenalty: portfolio.duplicatePenalty,
      netAdjustment: portfolio.netAdjustment,
      staminaMargin: portfolio.staminaMargin,
    },
    explanation,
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
  targetStamina = null,
  opponentContext = null,
  portfolioOverride = null,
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
          targetStamina,
          opponentContext,
          strictDistance: true,
        })) ||
      evaluateSkillFit(sk.skillName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
        targetStamina,
        opponentContext,
        strictDistance: true,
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
      evaluateCardGoldSkillsForBuild(card, {
        distance,
        style,
        surface,
        goalMode,
        targetStamina,
        opponentContext,
      });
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

  const roleCounts = { speed: 0, accel: 0, recovery: 0, positioning: 0, debuff: 0 };
  compatibleGolds.forEach((g) => {
    if (g.role === 'Velocidade') roleCounts.speed += 1;
    else if (g.role === 'Aceleração') roleCounts.accel += 1;
    else if (g.role === 'Recuperação') roleCounts.recovery += 1;
    else if (g.role === 'Largada / Posição') roleCounts.positioning += 1;
    else if (g.role === 'Tática / Debuff') roleCounts.debuff += 1;
  });

  const portfolio =
    portfolioOverride ||
    analyzeDeckPortfolio({
      uma,
      umaInstance,
      deckCards: (deckCards || []).map((item) => ({
        ...item,
        master: item.master || this.repo.getSupportCard(item.cardId),
      })),
      distance,
      style,
      surface,
      goalMode,
      targetStamina,
      opponentContext,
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
  if (portfolio.missing.includes('Recuperação') && roleCounts.recovery === 0) {
    warnings.push(
      distance === 'Long'
        ? 'Prova Long com margem de estamina curta e sem Gold de Recuperação (ex: Swinging Maestro / Cooldown).'
        : 'Margem de estamina ajustada sem cobertura de Recuperação. Garanta Stamina extra ou uma skill de cura.'
    );
  }
  if (
    style === 'FrontRunner' &&
    portfolio.missing.includes('Largada / Posição') &&
    !allMatchedHints.has('Groundwork') &&
    !compatibleGoldMap.has('Taking the Lead')
  ) {
    warnings.push(
      'Front Runner sem Groundwork / Taking the Lead nos hints: busque Spark de Groundwork nos Parents.'
    );
  }
  if (portfolio.duplicates.length > 0) {
    const topDup = portfolio.duplicates[0];
    if (topDup.isGoldCollision) {
      warnings.push(
        `Sobreposição de skill/grupo (${topDup.skillNames.join(' / ')}) entre ${topDup.sources.join(' e ')}.`
      );
    }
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
    portfolio,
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

function buildGame8DeckArchetypes({
  scenario,
  distance,
  goalMode = 'career',
  primaryRatio,
  linkType = null,
}) {
  const hasLink = linkType === 'Group' || linkType === 'Friend';
  const isShortMile = distance === 'Sprint' || distance === 'Mile';
  const isLong = distance === 'Long';
  const primaryIsGuts = (primaryRatio?.Guts || 0) >= 2;
  const primarySig = ratioSignature(normalizeRatio(primaryRatio));

  const primaryLabel = formatDeckRatio(primaryRatio, { separator: ' · ' });

  // Opção 2: arquétipo Game8 complementar (Speed + Guts em Sprint/Mile/Medium; Speed + Wit em Long)
  let secondRatio;
  let secondBadge;
  let secondName;
  let secondDesc;
  if (hasLink) {
    if (isLong) {
      if ((primaryRatio?.Stamina || 0) >= 2) {
        secondRatio = { Speed: 2, Stamina: 1, Wisdom: 2, [linkType]: 1 };
        secondBadge = 'SPEED + WIT';
        secondName = 'Speed + Wit';
        secondDesc = `Estrutura alternativa estilo Game8 com 2 Wit + 1 Stamina e carta Link de ${scenario.name}.`;
      } else {
        secondRatio = { Speed: 2, Stamina: 2, Wisdom: 1, [linkType]: 1 };
        secondBadge = 'STAMINA';
        secondName = 'Speed + Stamina';
        secondDesc = `Estrutura focada em garantir estamina de Long com 2 Stamina e carta Link de ${scenario.name}.`;
      }
    } else if (primaryIsGuts) {
      secondRatio = isShortMile
        ? { Speed: 2, Power: 1, Wisdom: 2, [linkType]: 1 }
        : { Speed: 2, Stamina: 1, Wisdom: 2, [linkType]: 1 };
      secondBadge = 'SPEED + WIT';
      secondName = 'Speed + Wit';
      secondDesc = `Estrutura clássica 2 Speed + 2 Wit + 1 Flex com carta Link de ${scenario.name}.`;
    } else {
      secondRatio = { Speed: 2, Guts: 2, Wisdom: 1, [linkType]: 1 };
      secondBadge = 'SPEED + GUTS';
      secondName = 'Speed + Guts';
      secondDesc = `Estrutura popular no Global (Game8) com 2 Speed + 2 Guts para maximizar Speed/Power/Guts em ${distance}.`;
    }
  } else if (isShortMile) {
    secondRatio = { Speed: 2, Guts: 2, Wisdom: 2 };
    secondBadge = 'SPEED + GUTS';
    secondName = 'Speed + Guts';
    secondDesc = `Estrutura estilo Game8 com 2 Speed + 2 Guts + 2 Wit para explosão de status em ${distance}.`;
  } else {
    secondRatio =
      primarySig === ratioSignature(normalizeRatio({ Speed: 3, Stamina: 2, Wisdom: 1 }))
        ? { Speed: 2, Stamina: 2, Wisdom: 2 }
        : { Speed: 3, Stamina: 2, Wisdom: 1 };
    secondBadge = 'SPEED + STA';
    secondName = 'Speed + Stamina';
    secondDesc = `Estrutura estilo Game8 priorizando teto de Speed e reserva de Stamina em ${distance}.`;
  }

  // Opção 3: estrutura alternativa sem depender da carta Link (ou Power/Stamina)
  let thirdRatio;
  let thirdBadge;
  let thirdName;
  let thirdDesc;
  if (isShortMile) {
    thirdRatio = { Speed: 3, Power: 1, Wisdom: 2 };
    thirdBadge = hasLink ? 'SEM LINK' : 'SPEED + WIT';
    thirdName = hasLink ? 'Speed + Wit (Sem Link)' : 'Speed + Power + Wit';
    thirdDesc = hasLink
      ? `Alternativa estilo Game8 (3 Speed + 2 Wit + 1 Power) sem depender da carta Link.`
      : `Estrutura equilibrada de 3 Speed + 2 Wit + 1 Power para ${distance}.`;
  } else if (distance === 'Medium') {
    thirdRatio = { Speed: 2, Stamina: 2, Wisdom: 2 };
    thirdBadge = hasLink ? 'SEM LINK' : 'EQUILIBRADO';
    thirdName = hasLink ? 'Equilibrado (Sem Link)' : 'Speed + Stamina + Wit';
    thirdDesc = hasLink
      ? `Alternativa equilibrada 2 Speed + 2 Stamina + 2 Wit sem depender da carta Link.`
      : `Distribuição equilibrada 2 Speed + 2 Stamina + 2 Wit para Medium.`;
  } else {
    thirdRatio = { Speed: 3, Stamina: 2, Wisdom: 1 };
    thirdBadge = hasLink ? 'SEM LINK' : 'STAMINA';
    thirdName = hasLink ? 'Speed + Stamina (Sem Link)' : 'Speed + Stamina';
    thirdDesc = hasLink
      ? `Alternativa clássica 3 Speed + 2 Stamina + 1 Wit sem depender da carta Link.`
      : `Estrutura clássica 3 Speed + 2 Stamina + 1 Wit para Long.`;
  }

  const secondLabel = formatDeckRatio(secondRatio, { separator: ' · ' });
  const thirdLabel = formatDeckRatio(thirdRatio, { separator: ' · ' });

  return {
    primary: {
      id: 'meta_primary',
      title: goalMode === 'team_trials' ? `Arena Meta (${primaryLabel})` : `Meta (${primaryLabel})`,
      badge: 'RECOMENDADO',
      description:
        goalMode === 'team_trials'
          ? `Estrutura recomendada estilo Game8 (${primaryLabel}) em ${scenario.name} focada em consistência e Gold Skills no Team Trials.`
          : `Estrutura recomendada estilo Game8 (${primaryLabel}) em ${scenario.name}, adaptada às melhores cartas do seu inventário.`,
      ratio: primaryRatio,
      rentalMode: 'auto',
      prioritizeSkills: goalMode === 'team_trials',
    },
    second: {
      id: 'skill_synergy',
      title: `${secondName} (${secondLabel})`,
      badge: secondBadge,
      description: secondDesc,
      ratio: secondRatio,
      rentalMode: hasLink ? 'auto' : 'skill_ssr',
      prioritizeSkills: goalMode === 'team_trials',
    },
    third: {
      id: 'alt_balance',
      title: `${thirdName} (${thirdLabel})`,
      badge: thirdBadge,
      description: thirdDesc,
      ratio: thirdRatio,
      rentalMode: 'skill_ssr',
      prioritizeSkills: false,
    },
  };
}

export function generateBestDecks(
  inventory,
  umaId,
  scenarioId,
  distance,
  style,
  surfaceOverride = null,
  goalMode = 'career',
  options = {}
) {
  const scenario = this.repo.getScenario(scenarioId);
  const uma = this.repo.getUma(umaId);
  if (!scenario || !uma) throw new Error('Cenário ou Uma não encontrados.');

  const umaInstance = (inventory.ownedUmas || []).find((u) => u.umaId === umaId) || {
    umaId: uma.id,
    starUnlock: uma.baseRarity || 3,
    potentialLevel: 5,
  };
  const surface =
    surfaceOverride ||
    (uma.surfaceAptitude?.Dirt === 'A' && uma.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');

  const opponentContext = options?.opponentContext || null;
  const targetStats = computeTargetStatsForBuild({ scenario, distance, style, goalMode });
  const targetStamina = options?.targetStamina ?? targetStats.Stamina;

  const isEndurance = distance === 'Medium' || distance === 'Long';
  const primaryRatioEntry =
    (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
  const metaGuideEntry = findExplicitMetaEntry({
    scenarioId,
    distance,
    style,
    goalMode,
    umaId,
  });
  const useCuratedRatioInPrimary =
    metaWeights.deckSearch?.metaGuidance?.useCuratedRatioInPrimary ?? true;
  const primaryRatio =
    useCuratedRatioInPrimary && metaGuideEntry?.ratio
      ? metaGuideEntry.ratio
      : primaryRatioEntry.ratios;

  const memoCache = getEngineMemoCache(this, options?.memoCache);
  const searchOverrides = options?.searchOverrides || null;
  const skipAlternatives = Boolean(options?.skipAlternatives);
  const skipParents = Boolean(options?.skipParents);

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
        targetStamina,
        opponentContext,
        memoCache,
      });
    })
    .filter(Boolean);

  const mlbScoredUserById = new Map();
  scoredUserCards.forEach((sc) => {
    if (sc.instance?.uncapLevel === 4 && sc.instance?.cardLevel == null) {
      mlbScoredUserById.set(sc.cardId, sc);
    }
  });

  const scoredCatalogCards = this.repo
    .getAllSupportCards()
    .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
    .map(
      (c) =>
        mlbScoredUserById.get(c.id) ||
        this.scoreCardForBuild(
          { cardId: c.id, uncapLevel: 4 },
          c,
          {
            distance,
            style,
            surface,
            uma,
            goalMode,
            scenarioId,
            targetStamina,
            opponentContext,
            memoCache,
          }
        )
    );

  // Cache sob demanda de perfis de skills das cartas avaliadas durante a busca
  const oppKey = opponentContext
    ? `${opponentContext.distance || ''}:${Array.isArray(opponentContext.styles) ? opponentContext.styles.join(',') : ''}`
    : '';
  const profileCtxKey = `${distance}|${style}|${surface}|${goalMode}|${targetStamina}|${oppKey}`;
  let cardProfilesById = memoCache?.cardProfilesByCtx?.get(profileCtxKey);
  if (!cardProfilesById) {
    cardProfilesById = new Map();
    if (memoCache?.cardProfilesByCtx) {
      memoCache.cardProfilesByCtx.set(profileCtxKey, cardProfilesById);
    }
  }
  const umaProfile = buildUmaPortfolioProfile(uma, umaInstance, {
    distance,
    style,
    surface,
    goalMode,
    targetStamina,
    opponentContext,
  });
  const searchContext = { targetStats, cardProfilesById, umaProfile };

  const umaSuitabilityBreakdown = calculateUmaSuitabilityBreakdown.call(
    this,
    umaInstance,
    surface,
    distance,
    style
  );

  const linkMasterForRatio = scenario.linkCardId
    ? this.repo.getSupportCard(scenario.linkCardId)
    : null;
  const linkTypeForRatio = linkMasterForRatio?.cardType || null;
  const archetypes = buildGame8DeckArchetypes({
    scenario,
    distance,
    goalMode,
    primaryRatio,
    linkType: linkTypeForRatio,
  });
  const strictArchetypeOverrides = {
    ...(searchOverrides || {}),
    maxRatioFlexDelta: 0,
  };

  const candidates = [
    this.assembleDeckFromStrategy({
      ...archetypes.primary,
      scoredUserCards,
      scoredCatalogCards,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      inventory,
      goalMode,
      targetStamina,
      opponentContext,
      umaSuitabilityScore: umaSuitabilityBreakdown.totalScore,
      searchContext,
      searchOverrides: strictArchetypeOverrides,
      skipAlternatives,
      skipParents,
      metaGuideEntry,
    }),
    this.assembleDeckFromStrategy({
      ...archetypes.second,
      scoredUserCards,
      scoredCatalogCards,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      inventory,
      goalMode,
      targetStamina,
      opponentContext,
      umaSuitabilityScore: umaSuitabilityBreakdown.totalScore,
      searchContext,
      searchOverrides: strictArchetypeOverrides,
      skipAlternatives,
      skipParents,
      metaGuideEntry,
    }),
    this.assembleDeckFromStrategy({
      ...archetypes.third,
      scoredUserCards,
      scoredCatalogCards,
      scenario,
      uma,
      umaInstance,
      distance,
      style,
      surface,
      inventory,
      goalMode,
      targetStamina,
      opponentContext,
      umaSuitabilityScore: umaSuitabilityBreakdown.totalScore,
      searchContext,
      searchOverrides: strictArchetypeOverrides,
      skipAlternatives,
      skipParents,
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

  uniqueDecks.sort((a, b) => {
    if (b.deckScore !== a.deckScore) return b.deckScore - a.deckScore;
    if (a.id === 'meta_primary') return -1;
    if (b.id === 'meta_primary') return 1;
    return 0;
  });

  const rankedDecks = uniqueDecks.map((deck, idx) => ({
    ...deck,
    rank: idx + 1,
    badge:
      idx === 0
        ? 'RECOMENDADO'
        : deck.strategyBadge === 'RECOMENDADO'
          ? 'META CENÁRIO'
          : deck.strategyBadge,
  }));

  return {
    targetUmaId: umaId,
    scenarioId,
    goalMode,
    targetDistance: distance,
    targetStyle: style,
    rankingMetric: 'deckScore',
    rankingRule: 'Ordenado pelo Score Total (Treino + Sinergia ×0,9 + Cobertura)',
    umaAptitudes: {
      surface,
      surfaceRank: uma.surfaceAptitude?.[surface] || 'G',
      distanceRank: uma.distanceAptitude?.[distance] || 'G',
      styleRank: uma.styleAptitude?.[style] || 'G',
      suitabilityScore: umaSuitabilityBreakdown.totalScore,
      suitabilityBreakdown: umaSuitabilityBreakdown,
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
  goalMode = 'career',
  options = {}
) {
  const bundle = this.generateBestDecks(
    inventory,
    umaId,
    scenarioId,
    distance,
    style,
    surfaceOverride,
    goalMode,
    options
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
  ownedCards = [],
  options = {}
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

  const resolvedUmaInstance =
    options?.umaInstance ||
    (options?.ownedUmas || []).find((u) => u.umaId === umaId) || {
      umaId: uma.id,
      starUnlock: uma.baseRarity || 3,
      potentialLevel: 5,
    };

  const opponentContext = options?.opponentContext || null;
  const targetStats = computeTargetStatsForBuild({ scenario, distance, style, goalMode });
  const targetStamina = options?.targetStamina ?? targetStats.Stamina;

  const allCards = this.repo.getAllSupportCards();
  const eligibleCards = allCards.filter(
    (c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey))
  );
  const memoCache = getEngineMemoCache(this, options?.memoCache);

  const scoredCatalogCards = eligibleCards.map((c) =>
    this.scoreCardForBuild(
      { cardId: c.id, uncapLevel: 4 },
      c,
      {
        distance,
        style,
        surface,
        uma,
        goalMode,
        scenarioId,
        targetStamina,
        opponentContext,
        memoCache,
      }
    )
  );

  const metaInventory = {
    ownedUmas: [resolvedUmaInstance],
    ownedCards: eligibleCards.map((c) => ({ cardId: c.id, uncapLevel: 4 })),
    rentalCardOverride: null,
  };

  const oppKey = opponentContext
    ? `${opponentContext.distance || ''}:${Array.isArray(opponentContext.styles) ? opponentContext.styles.join(',') : ''}`
    : '';
  const profileCtxKey = `${distance}|${style}|${surface}|${goalMode}|${targetStamina}|${oppKey}`;
  let cardProfilesById = memoCache?.cardProfilesByCtx?.get(profileCtxKey);
  if (!cardProfilesById) {
    cardProfilesById = new Map();
    if (memoCache?.cardProfilesByCtx) {
      memoCache.cardProfilesByCtx.set(profileCtxKey, cardProfilesById);
    }
  }
  const umaProfile = buildUmaPortfolioProfile(uma, resolvedUmaInstance, {
    distance,
    style,
    surface,
    goalMode,
    targetStamina,
    opponentContext,
  });
  const searchContext = { targetStats, cardProfilesById, umaProfile };

  const umaSuitabilityScore = calculateUmaSuitabilityBreakdown.call(
    this,
    resolvedUmaInstance,
    surface,
    distance,
    style
  ).totalScore;

  const isEndurance = distance === 'Medium' || distance === 'Long';
  const primaryRatioEntry =
    (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
  const refMetaGuideEntry = findExplicitMetaEntry({
    scenarioId,
    distance,
    style,
    goalMode,
    umaId,
  });
  const useCuratedRatioRef =
    metaWeights.deckSearch?.metaGuidance?.useCuratedRatioInPrimary ?? true;
  const primaryRatio =
    useCuratedRatioRef && refMetaGuideEntry?.ratio
      ? refMetaGuideEntry.ratio
      : primaryRatioEntry?.ratios || { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 };

  const refLinkMaster = scenario.linkCardId
    ? this.repo.getSupportCard(scenario.linkCardId)
    : null;
  const refLinkType = refLinkMaster?.cardType || null;
  const refArchetypes = buildGame8DeckArchetypes({
    scenario,
    distance,
    goalMode,
    primaryRatio,
    linkType: refLinkType,
  });
  const refStrictOverrides = {
    ...(options?.searchOverrides || {}),
    maxRatioFlexDelta: 0,
  };

  const strategyConfigs = [refArchetypes.primary, refArchetypes.second, refArchetypes.third];

  const candidateDecks = strategyConfigs.map((cfg) =>
    this.assembleDeckFromStrategy({
      ...cfg,
      scoredUserCards: scoredCatalogCards,
      scoredCatalogCards,
      scenario,
      uma,
      umaInstance: resolvedUmaInstance,
      distance,
      style,
      surface,
      inventory: metaInventory,
      goalMode,
      targetStamina,
      opponentContext,
      umaSuitabilityScore,
      searchContext,
      referenceMode: true,
      searchOverrides: refStrictOverrides,
      skipAlternatives: true,
      skipParents: true,
      metaGuideEntry: cfg.id === 'alt_balance' ? null : refMetaGuideEntry,
    })
  );

  candidateDecks.sort((a, b) => {
    if (b.deckScore !== a.deckScore) return b.deckScore - a.deckScore;
    if (a.id === 'meta_primary') return -1;
    if (b.id === 'meta_primary') return 1;
    return 0;
  });

  const bestDeck = candidateDecks[0];
  if (!bestDeck) return null;

  const cards = (bestDeck.recommendedDeck || []).map((dc) => {
    const master = this.repo.getSupportCard(dc.cardId);
    const ownedInstance = ownedCardsById.get(dc.cardId) || null;
    return {
      cardId: dc.cardId,
      uncapLevel: 4,
      master,
      trainingScore: dc.trainingScore,
      cardStats: dc.cardStats,
      synergyScore: dc.synergyScore,
      goldTradeoff: dc.goldTradeoff,
      goldSummary: dc.goldSummary,
      matchedHints: dc.matchedHints || [],
      matchedHintDetails: dc.matchedHintDetails || [],
      ownedInstance,
      isScenarioLink: scenario.linkCardId === dc.cardId,
    };
  });

  return {
    id: bestDeck.id,
    title: bestDeck.title,
    sourceMode: 'app_ideal_fallback',
    sourceLabel: 'Referência ideal do app',
    ratioSummary: bestDeck.ratioSummary,
    deckScore: bestDeck.deckScore,
    trainingScore: bestDeck.trainingScore,
    skillSynergyScore: bestDeck.skillSynergyScore,
    ownedCount: cards.filter((c) => Boolean(c.ownedInstance)).length,
    hasScenarioLink: Boolean(
      scenario.linkCardId && cards.some((c) => c.cardId === scenario.linkCardId)
    ),
    portfolio: bestDeck.portfolio,
    harmonySummary: bestDeck.harmonySummary,
    cards,
  };
}
