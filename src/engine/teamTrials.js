import { buildTeamTrialsUmaGuide } from './SkillRecommender';
import {
  RANK_SCORES,
  getCardCharacterKeys,
  getUmaCharacterKey,
  normalizeCharacterKey,
} from './cardScoring';

export function optimizeTeamTrials(
  inventory,
  scenarioId = 'scenario_grandmasters',
  styleOverrides = {}
) {
  const availableUmas = [...(inventory.ownedUmas || [])];
  const ownedCards = [...(inventory.ownedCards || [])];
  const allUmas = this.repo.getAllUmas();
  const allCards = this.repo.getAllSupportCards();
  const scenario = this.repo.getScenario(scenarioId);
  const validStyles = new Set(['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']);

  const divisions = {
    turfShort: [],
    turfMile: [],
    turfMedium: [],
    turfLong: [],
    dirt: [],
  };

  const categories = [
    { key: 'dirt', label: 'Dirt · Mile', surface: 'Dirt', distance: 'Mile' },
    { key: 'turfShort', label: 'Turf · Sprint', surface: 'Turf', distance: 'Sprint' },
    { key: 'turfMile', label: 'Turf · Mile', surface: 'Turf', distance: 'Mile' },
    { key: 'turfMedium', label: 'Turf · Medium', surface: 'Turf', distance: 'Medium' },
    { key: 'turfLong', label: 'Turf · Long', surface: 'Turf', distance: 'Long' },
  ];

  // Order divisions by scarcity of qualified owned Umas (fewest A/S candidates pick first)
  const categoriesByScarcity = [...categories].sort((a, b) => {
    const countA = availableUmas.filter(
      (u) => this.calculateUmaSuitability(u, a.surface, a.distance) >= 80
    ).length;
    const countB = availableUmas.filter(
      (u) => this.calculateUmaSuitability(u, b.surface, b.distance) >= 80
    ).length;
    return countA - countB;
  });

  const assignedUmaIds = new Set();
  const assignedUmaNames = new Set();
  let totalScore = 0;

  const cardUsageMap = new Map();
  const skillUsageMap = new Map();

  const recordCardUsage = (cardEntry, cat, umaName) => {
    if (!cardEntry || cardEntry.isRental) return;
    const master = this.repo.getSupportCard(cardEntry.cardId);
    if (!master) return;
    let rec = cardUsageMap.get(cardEntry.cardId);
    if (!rec) {
      rec = {
        cardId: cardEntry.cardId,
        uncapLevel: cardEntry.uncapLevel,
        master,
        divisionKeys: new Set(),
        divisionLabels: new Set(),
        umaNames: new Set(),
        powerScores: [],
        synergyScores: [],
        matchedHints: new Set(),
      };
      cardUsageMap.set(cardEntry.cardId, rec);
    }
    rec.divisionKeys.add(cat.key);
    rec.divisionLabels.add(cat.label);
    rec.umaNames.add(umaName);
    rec.powerScores.push(cardEntry.trainingScore || 0);
    rec.synergyScores.push(cardEntry.synergyScore || 0);
    (cardEntry.matchedHints || []).forEach((h) => rec.matchedHints.add(h));
  };

  const scoreSkillForArena = (sk) => {
    let score = sk.fitScore || 75;
    if (sk.sourceType === 'unique') score += 8;
    if (sk.isGold) score += 10;
    if (sk.hasEvolution && sk.unlocked) score += 5;
    if (sk.role === 'Passiva (Verde)') score -= 18; // Green passives don't grant activation bonus pts in Team Trials
    if (sk.role === 'Tática / Debuff') score -= 14;
    return Math.round(score);
  };

  // Precompute suitability of every owned Uma across all 5 divisions
  const umaProfileById = new Map();
  availableUmas.forEach((u) => {
    const master = this.repo.getUma(u.umaId);
    if (!master) return;
    const suitByCat = {};
    let strongDivCount = 0;
    let bestSuitability = 0;
    categories.forEach((cat) => {
      const s = this.calculateUmaSuitability(u, cat.surface, cat.distance);
      suitByCat[cat.key] = s;
      if (s >= 80) strongDivCount += 1;
      if (s > bestSuitability) bestSuitability = s;
    });
    const bestStyleScore = Math.max(
      ...Object.values(master.styleAptitude || {}).map((r) => RANK_SCORES[r] || 10)
    );
    umaProfileById.set(u.umaId, {
      umaInstance: u,
      master,
      suitByCat,
      strongDivCount,
      bestSuitability,
      bestStyleScore,
    });
  });

  const usedStylesByDivision = new Map(categories.map((cat) => [cat.key, new Set()]));

  const assignUmaToCategory = (cat, profile) => {
    const { umaInstance, master } = profile;
    const suitability = profile.suitByCat[cat.key] || 0;
    const usedStylesInDivision = usedStylesByDivision.get(cat.key);
    const slotsFilled = divisions[cat.key].length;

    const styleEntries = Object.entries(master.styleAptitude || {}).sort((a, b) => {
      const rankDiff = (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0);
      if (rankDiff !== 0) return rankDiff;
      return (usedStylesInDivision.has(a[0]) ? 1 : 0) - (usedStylesInDivision.has(b[0]) ? 1 : 0);
    });

    const overrideStyle = styleOverrides?.[umaInstance.umaId];
    const validOverride =
      overrideStyle && overrideStyle !== 'AUTO' && validStyles.has(overrideStyle)
        ? overrideStyle
        : null;

    // Prefer an A/S style not yet used in this division for Team Trials positioning points
    const diverseOptimal = styleEntries.find(
      ([stKey, rank]) => (RANK_SCORES[rank] || 0) >= 90 && !usedStylesInDivision.has(stKey)
    );
    const preferredStyle =
      validOverride || (diverseOptimal || styleEntries[0] || ['FrontRunner'])[0];
    usedStylesInDivision.add(preferredStyle);

    const buildBundle = this.generateBestDecks(
      inventory,
      umaInstance.umaId,
      scenarioId,
      cat.distance,
      preferredStyle,
      cat.surface,
      'team_trials'
    );
    const primaryDeck = buildBundle.primaryDeck;

    (primaryDeck.recommendedDeck || []).forEach((c) => recordCardUsage(c, cat, master.name));

    const arenaSkills = [...(primaryDeck.prioritySkills || [])]
      .map((sk) => ({
        ...sk,
        arenaScore: scoreSkillForArena(sk),
      }))
      .sort((a, b) => b.arenaScore - a.arenaScore);

    arenaSkills.forEach((sk) => {
      if (sk.sourceType === 'unique') return;
      let sRec = skillUsageMap.get(sk.skillName);
      if (!sRec) {
        sRec = {
          skillName: sk.skillName,
          role: sk.role,
          isGold: sk.isGold,
          hasEvolution: Boolean(sk.hasEvolution),
          evolvedSkill: sk.evolvedSkill || null,
          arenaScore: sk.arenaScore,
          reason: sk.reason,
          divisions: new Set(),
          umaSources: new Set(),
          cardSources: new Set(),
        };
        skillUsageMap.set(sk.skillName, sRec);
      } else {
        if (sk.arenaScore > sRec.arenaScore) sRec.arenaScore = sk.arenaScore;
        if (sk.hasEvolution && !sRec.hasEvolution) {
          sRec.hasEvolution = true;
          sRec.evolvedSkill = sk.evolvedSkill;
        }
      }
      sRec.divisions.add(cat.label);
      const isNonCardOrigin = (label) =>
        /^(Awakening\s+Lv\d+|Nativa\s+da\s+Uma|Skill\s+Única\s+da\s+Uma)/i.test(
          String(label || '').trim()
        );
      const rawUmaOrigins = Array.isArray(sk.umaSources)
        ? sk.umaSources
        : (sk.sources || []).filter((s) => isNonCardOrigin(s));
      const rawCardOrigins = Array.isArray(sk.cardSources)
        ? sk.cardSources.filter((s) => !isNonCardOrigin(s))
        : sk.sourceType === 'card'
          ? (sk.sources || []).filter((s) => !isNonCardOrigin(s))
          : [];

      if (
        rawUmaOrigins.length > 0 ||
        sk.sourceType === 'awakening' ||
        sk.sourceType === 'innate'
      ) {
        const awakeningTag = rawUmaOrigins.find((s) => /^Awakening\s+Lv\d+/i.test(s));
        sRec.umaSources.add(awakeningTag ? `${master.name} (${awakeningTag})` : master.name);
      }
      rawCardOrigins.forEach((srcName) => {
        if (srcName && !isNonCardOrigin(srcName)) {
          sRec.cardSources.add(srcName);
        }
      });
    });

    const goldCount = arenaSkills.filter((s) => s.isGold).length;
    const deckContrib = Math.round((primaryDeck.deckScore || 0) * 1.4);
    const chosenStyleRank = master.styleAptitude?.[preferredStyle] || 'G';
    const styleScoreWeight =
      chosenStyleRank === 'S'
        ? 1.03
        : chosenStyleRank === 'A'
          ? 1
          : chosenStyleRank === 'B'
            ? 0.94
            : chosenStyleRank === 'C'
              ? 0.87
              : 0.78;
    const estimatedScore = Math.round(
      (suitability * 115 + deckContrib + goldCount * 350) * styleScoreWeight
    );

    const guide = buildTeamTrialsUmaGuide({
      uma: master,
      umaInstance,
      scenario,
      divisionLabel: cat.label,
      surface: cat.surface,
      distance: cat.distance,
      style: preferredStyle,
      recommendedDeck: primaryDeck.recommendedDeck,
      targetStats: primaryDeck.targetStats,
      prioritySkills: arenaSkills,
      allUmas,
      ownedUmas: availableUmas,
      ownedParents: inventory?.ownedParents || [],
      allCards,
    });

    const slotAssignment = {
      slotIndex: slotsFilled + 1,
      divisionKey: cat.key,
      divisionLabel: cat.label,
      surface: cat.surface,
      distance: cat.distance,
      umaInstance,
      assignedStyle: preferredStyle,
      isStyleOverridden: Boolean(validOverride),
      surfaceRank: master.surfaceAptitude?.[cat.surface] || 'G',
      distanceRank: master.distanceAptitude?.[cat.distance] || 'G',
      styleRank: chosenStyleRank,
      estimatedScore,
      suitabilityScore: suitability,
      recommendedDeck: primaryDeck.recommendedDeck,
      deckScore: primaryDeck.deckScore,
      ratioSummary: primaryDeck.ratioSummary,
      targetStats: primaryDeck.targetStats,
      inheritanceTips: primaryDeck.inheritanceTips,
      prioritySkills: arenaSkills,
      guide,
    };

    divisions[cat.key].push(slotAssignment);
    assignedUmaIds.add(umaInstance.umaId);
    assignedUmaNames.add(master.name);
    totalScore += slotAssignment.estimatedScore;
  };

  const getBestOpenSuitability = (profile) => {
    let best = 0;
    categories.forEach((cat) => {
      if (divisions[cat.key].length < 3) {
        const s = profile.suitByCat[cat.key] || 0;
        if (s > best) best = s;
      }
    });
    return best;
  };

  // Pass 1: Allocate strong A/S fits (>= 80) in division scarcity order, preferring specialists
  // Pass 2: Allocate solid B fits (>= 65) only when the Uma doesn't have a stronger open division
  [80, 65].forEach((minSuitability) => {
    categoriesByScarcity.forEach((cat) => {
      while (divisions[cat.key].length < 3) {
        const candidates = availableUmas
          .filter((u) => !assignedUmaIds.has(u.umaId))
          .map((u) => umaProfileById.get(u.umaId))
          .filter((p) => {
            if (!p || assignedUmaNames.has(p.master.name)) return false;
            const suit = p.suitByCat[cat.key] || 0;
            if (suit < minSuitability) return false;
            const bestOpen = getBestOpenSuitability(p);
            // Never steal an Uma from a strictly better tier in an open division
            if (bestOpen >= 80 && suit < 80) return false;
            if (bestOpen - suit >= 15) return false;
            return true;
          })
          .sort((a, b) => {
            const suitA = a.suitByCat[cat.key] || 0;
            const suitB = b.suitByCat[cat.key] || 0;
            const isBestA = suitA >= getBestOpenSuitability(a) ? 1 : 0;
            const isBestB = suitB >= getBestOpenSuitability(b) ? 1 : 0;
            if (isBestA !== isBestB) return isBestB - isBestA;
            if (a.strongDivCount !== b.strongDivCount) return a.strongDivCount - b.strongDivCount;
            const combA = suitA * 0.85 + a.bestStyleScore * 0.15;
            const combB = suitB * 0.85 + b.bestStyleScore * 0.15;
            return combB - combA;
          });

        if (candidates.length === 0) break;
        assignUmaToCategory(cat, candidates[0]);
      }
    });
  });

  // Pass 3: Fallback — place remaining unassigned Umas into their own best open division
  const remainingProfiles = availableUmas
    .filter((u) => !assignedUmaIds.has(u.umaId))
    .map((u) => umaProfileById.get(u.umaId))
    .filter((p) => p && !assignedUmaNames.has(p.master.name))
    .sort((a, b) => getBestOpenSuitability(b) - getBestOpenSuitability(a));

  remainingProfiles.forEach((profile) => {
    if (assignedUmaIds.has(profile.umaInstance.umaId) || assignedUmaNames.has(profile.master.name)) {
      return;
    }
    const openCats = categoriesByScarcity.filter((cat) => divisions[cat.key].length < 3);
    if (openCats.length === 0) return;
    openCats.sort((a, b) => (profile.suitByCat[b.key] || 0) - (profile.suitByCat[a.key] || 0));
    assignUmaToCategory(openCats[0], profile);
  });

  // Global Best Umas Ranking across all owned Umas
  const assignedSlotByUmaId = new Map();
  Object.values(divisions).forEach((slots) => {
    slots.forEach((sl) => assignedSlotByUmaId.set(sl.umaInstance.umaId, sl));
  });

  const bestUmasRanking = availableUmas
    .map((u) => {
      const master = this.repo.getUma(u.umaId);
      if (!master) return null;
      const assignedSlot = assignedSlotByUmaId.get(u.umaId) || null;
      const bestCat = categories
        .map((cat) => ({
          ...cat,
          suitability: this.calculateUmaSuitability(u, cat.surface, cat.distance),
        }))
        .sort((a, b) => b.suitability - a.suitability)[0];

      const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
        (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
      )[0] || ['FrontRunner', 'A'];

      const overrideStyle = styleOverrides?.[u.umaId];
      const validOverride =
        overrideStyle && overrideStyle !== 'AUTO' && validStyles.has(overrideStyle)
          ? overrideStyle
          : null;
      const effectiveStyle = assignedSlot
        ? assignedSlot.assignedStyle
        : validOverride || bestStyleEntry[0];

      return {
        umaInstance: u,
        master,
        assignedSlot,
        bestDivision: bestCat,
        bestStyle: bestStyleEntry[0],
        bestStyleRank: bestStyleEntry[1],
        effectiveStyle,
        effectiveStyleRank: master.styleAptitude?.[effectiveStyle] || 'G',
        isStyleOverridden: Boolean(validOverride),
        score: assignedSlot ? assignedSlot.estimatedScore : bestCat.suitability * 115,
        suitability: assignedSlot ? assignedSlot.suitabilityScore : bestCat.suitability,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  // Global Best Owned Cards Ranking for Team Trials
  const bestCardsRanking = ownedCards
    .map((c) => {
      const master = this.repo.getSupportCard(c.cardId);
      if (!master) return null;
      const usage = cardUsageMap.get(c.cardId);
      const basePower = this.calculateCardPowerScore(c, 'Medium', null, {
        scenarioId,
        goalMode: 'team_trials',
      });
      const divisionsCount = usage ? usage.divisionKeys.size : 0;
      const avgSynergy = usage && usage.synergyScores.length
        ? Math.round(usage.synergyScores.reduce((s, v) => s + v, 0) / usage.synergyScores.length)
        : 0;
      const arenaCardScore = Math.round(basePower + divisionsCount * 55 + avgSynergy * 0.8);
      return {
        cardId: c.cardId,
        uncapLevel: c.uncapLevel,
        cardLevel: c.cardLevel,
        master,
        arenaCardScore,
        basePower,
        divisionsCount,
        divisionsUsed: usage ? Array.from(usage.divisionLabels) : [],
        umasSupported: usage ? Array.from(usage.umaNames) : [],
        topHints: usage
          ? Array.from(usage.matchedHints).slice(0, 6)
          : (master.hints || []).filter((h) => !/^Initial .+ bonus$/i.test(h)).slice(0, 4),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.arenaCardScore - a.arenaCardScore);

  // Global Best Skills Ranking from owned Umas + Cards
  const bestSkillsRanking = Array.from(skillUsageMap.values())
    .map((s) => ({
      ...s,
      divisions: Array.from(s.divisions),
      umaSources: Array.from(s.umaSources),
      cardSources: Array.from(s.cardSources),
    }))
    .sort((a, b) => {
      if (b.arenaScore !== a.arenaScore) return b.arenaScore - a.arenaScore;
      if (b.divisions.length !== a.divisions.length) {
        return b.divisions.length - a.divisions.length;
      }
      return a.skillName.localeCompare(b.skillName);
    });

  // Dynamic recommendations based on actual user roster
  const recommendations = [];
  const weakDivisions = categories.filter((cat) => {
    const slots = divisions[cat.key];
    return slots.length < 3 || slots.some((s) => s.suitabilityScore < 75);
  });
  if (weakDivisions.length > 0) {
    recommendations.push(
      `Divisões com vagas ou aptidão abaixo do ideal: ${weakDivisions
        .map((d) => d.label)
        .join(', ')}. Use Sparks rosas ou adicione Umas especialistas.`
    );
  } else {
    recommendations.push(
      'Todas as 15 vagas do Team Trials estão preenchidas com boas aptidões e estilos diversificados!'
    );
  }

  if (bestCardsRanking[0]) {
    const divCnt = bestCardsRanking[0].divisionsCount;
    recommendations.push(
      `Sua carta mais versátil para Arena é ${bestCardsRanking[0].master.name} (${divCnt} ${divCnt === 1 ? 'divisão atendida' : 'divisões atendidas'}).`
    );
  }
  if (bestSkillsRanking[0]) {
    const skDivCnt = bestSkillsRanking[0].divisions.length;
    recommendations.push(
      `Skill Gold/Ativa prioritária do seu inventário: ${bestSkillsRanking[0].skillName} (${skDivCnt} ${skDivCnt === 1 ? 'divisão' : 'divisões'}).`
    );
  }

  const metaBenchmark = this.buildTeamTrialsMetaBenchmark({
    inventory,
    scenarioId,
    categories,
    categoriesByScarcity,
    divisions,
    totalUserScore: Math.round(totalScore),
    scoreSkillForArena,
  });

  return {
    totalTeamScore: Math.round(totalScore),
    scenarioId,
    divisions,
    bestUmasRanking,
    bestCardsRanking,
    bestSkillsRanking,
    metaBenchmark,
    recommendations,
  };
}

export function buildTeamTrialsMetaBenchmark({
  inventory,
  scenarioId,
  categories,
  categoriesByScarcity,
  divisions,
  totalUserScore,
  scoreSkillForArena,
}) {
  const allCards = this.repo.getAllSupportCards();
  const allUmas = this.repo.getAllUmas();
  const ownedCardMap = new Map((inventory.ownedCards || []).map((c) => [c.cardId, c]));

  const getCardCharKey = (m) => normalizeCharacterKey(m?.name);

  // Build focused top Global MLB SSR pool (top 8 per stat type + all Friend/Group SSRs)
  const metaPoolMap = new Map();
  const ssrCards = allCards.filter((c) => c.rarity === 'SSR');
  ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'].forEach((type) => {
    ssrCards
      .filter((c) => c.cardType === type)
      .map((c) => ({
        c,
        pow: this.calculateCardPowerScore({ cardId: c.id, uncapLevel: 4 }, 'Medium', null, {
          scenarioId,
          goalMode: 'team_trials',
        }),
      }))
      .sort((a, b) => b.pow - a.pow)
      .slice(0, 8)
      .forEach(({ c }) => metaPoolMap.set(c.id, { cardId: c.id, uncapLevel: 4 }));
  });
  ssrCards
    .filter((c) => c.cardType === 'Friend' || c.cardType === 'Group')
    .forEach((c) => metaPoolMap.set(c.id, { cardId: c.id, uncapLevel: 4 }));

  const metaOwnedCards = Array.from(metaPoolMap.values());
  const usedMetaUmaNames = new Set();
  const metaDivisionsMap = new Map();
  const metaCardUsageMap = new Map();
  let metaTotalScore = 0;

  categoriesByScarcity.forEach((cat) => {
    const metaUmaCandidates = allUmas
      .filter((u) => !usedMetaUmaNames.has(u.name))
      .map((u) => {
        const fakeInst = { umaId: u.id, starUnlock: 5, potentialLevel: 5 };
        const suitability = this.calculateUmaSuitability(fakeInst, cat.surface, cat.distance);
        const bestStyleEntry = Object.entries(u.styleAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        )[0] || ['FrontRunner', 'A'];
        const styleScore = RANK_SCORES[bestStyleEntry[1]] || 10;
        return {
          uma: u,
          umaInstance: fakeInst,
          suitability,
          bestStyle: bestStyleEntry[0],
          bestStyleRank: bestStyleEntry[1],
          combined: suitability * 0.85 + styleScore * 0.15,
        };
      })
      .sort((a, b) => b.combined - a.combined);

    const metaUmas = [];
    const usedStyles = new Set();
    for (let i = 0; metaUmas.length < 3 && i < metaUmaCandidates.length; i += 1) {
      const cand = metaUmaCandidates[i];
      if (usedMetaUmaNames.has(cand.uma.name)) continue;
      const styleEntries = Object.entries(cand.uma.styleAptitude || {}).sort(
        (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
      );
      const diverse = styleEntries.find(
        ([stKey, rank]) => (RANK_SCORES[rank] || 0) >= 90 && !usedStyles.has(stKey)
      );
      const assignedStyle = (diverse || styleEntries[0] || ['FrontRunner'])[0];
      usedStyles.add(assignedStyle);
      usedMetaUmaNames.add(cand.uma.name);
      metaUmas.push({
        ...cand,
        assignedStyle,
        styleRank: cand.uma.styleAptitude?.[assignedStyle] || cand.bestStyleRank,
      });
    }

    const ace = metaUmas[0];
    const metaInventory = {
      ownedUmas: metaUmas.map((m) => m.umaInstance),
      ownedCards: metaOwnedCards,
    };
    const metaBundle = ace
      ? this.generateBestDecks(
          metaInventory,
          ace.uma.id,
          scenarioId,
          cat.distance,
          ace.assignedStyle,
          cat.surface,
          'team_trials'
        )
      : null;
    const metaDeck = metaBundle?.primaryDeck || null;
    const metaSkills = [...(metaDeck?.prioritySkills || [])]
      .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
      .sort((a, b) => b.arenaScore - a.arenaScore);
    const metaGoldCount = metaSkills.filter((s) => s.isGold).length;
    const metaDeckContrib = Math.round((metaDeck?.deckScore || 0) * 1.4);

    const metaDivScore = metaUmas.reduce(
      (sum, m) => sum + Math.round(m.suitability * 115 + metaDeckContrib + metaGoldCount * 350),
      0
    );
    metaTotalScore += metaDivScore;

    (metaDeck?.recommendedDeck || []).forEach((dc) => {
      const m = this.repo.getSupportCard(dc.cardId);
      if (!m) return;
      let rec = metaCardUsageMap.get(dc.cardId);
      if (!rec) {
        rec = {
          cardId: dc.cardId,
          master: m,
          divisions: new Set(),
          hints: new Set(),
        };
        metaCardUsageMap.set(dc.cardId, rec);
      }
      rec.divisions.add(cat.label);
      (dc.matchedHints || []).forEach((h) => rec.hints.add(h));
    });

    metaDivisionsMap.set(cat.key, {
      key: cat.key,
      label: cat.label,
      surface: cat.surface,
      distance: cat.distance,
      metaUmas,
      metaDeck,
      metaSkills,
      metaDivScore,
    });
  });

  // Build Meta Cards Comparison (Owned Cards vs Meta SSR Cards)
  const ownedByType = new Map();
  const ownedByCharKey = new Map();
  (inventory.ownedCards || []).forEach((oc) => {
    const m = this.repo.getSupportCard(oc.cardId);
    if (!m) return;
    const pow = this.calculateCardPowerScore(oc, 'Medium', null, {
      scenarioId,
      goalMode: 'team_trials',
    });
    const entry = { ...oc, master: m, powerScore: pow };
    if (!ownedByType.has(m.cardType)) ownedByType.set(m.cardType, []);
    ownedByType.get(m.cardType).push(entry);
    const ck = getCardCharKey(m);
    const prevCk = ownedByCharKey.get(ck);
    if (!prevCk || entry.powerScore > prevCk.powerScore) {
      ownedByCharKey.set(ck, entry);
    }
  });
  ownedByType.forEach((arr) => arr.sort((a, b) => b.powerScore - a.powerScore));

  const metaCardsComparison = Array.from(metaCardUsageMap.values())
    .map((mc) => {
      const metaPowerScore = this.calculateCardPowerScore(
        { cardId: mc.cardId, uncapLevel: 4 },
        'Medium',
        null,
        { scenarioId, goalMode: 'team_trials' }
      );
      const exactOwned = ownedCardMap.get(mc.cardId);
      const exactOwnedPower = exactOwned
        ? this.calculateCardPowerScore(exactOwned, 'Medium', null, {
            scenarioId,
            goalMode: 'team_trials',
          })
        : 0;
      const bestAltSameType = (ownedByType.get(mc.master.cardType) || [])[0] || null;
      const sameCharAlt = ownedByCharKey.get(getCardCharKey(mc.master)) || null;

      let status = 'missing';
      if (exactOwned) {
        status = exactOwned.uncapLevel >= 4 ? 'exact_mlb' : 'exact_low_lb';
      } else if (sameCharAlt) {
        status = 'alt_rarity';
      }

      const yourCard = exactOwned
        ? { ...exactOwned, master: mc.master, powerScore: exactOwnedPower }
        : bestAltSameType;

      return {
        cardId: mc.cardId,
        master: mc.master,
        metaPowerScore,
        divisions: Array.from(mc.divisions),
        divisionsCount: mc.divisions.size,
        metaHints: Array.from(mc.hints).slice(0, 5),
        status,
        exactOwned: exactOwned
          ? { ...exactOwned, master: mc.master, powerScore: exactOwnedPower }
          : null,
        bestOwnedAlternative: bestAltSameType,
        sameCharAlternative: sameCharAlt,
        yourBestPower: yourCard ? yourCard.powerScore : 0,
        powerPercent: metaPowerScore > 0
          ? Math.min(100, Math.round(((yourCard ? yourCard.powerScore : 0) / metaPowerScore) * 100))
          : 100,
      };
    })
    .sort((a, b) => {
      if (b.divisionsCount !== a.divisionsCount) return b.divisionsCount - a.divisionsCount;
      return b.metaPowerScore - a.metaPowerScore;
    });

  // Attach slot-level Meta Comparison to every user Team Trials slot
  categories.forEach((cat) => {
    const metaDiv = metaDivisionsMap.get(cat.key);
    const userSlots = divisions[cat.key] || [];
    if (!metaDiv || !metaDiv.metaDeck) return;

    const metaCards = metaDiv.metaDeck.recommendedDeck || [];
    const metaCardIdSet = new Set(metaCards.map((c) => c.cardId));
    const metaDeckScore = metaDiv.metaDeck.deckScore || 1;
    const metaTopSkills = (metaDiv.metaSkills || []).filter((s) => s.sourceType !== 'unique');

    userSlots.forEach((slot) => {
      const myCards = slot.recommendedDeck || [];
      const myDeckScore = slot.deckScore || 0;
      const deckMetaPercent = Math.min(100, Math.round((myDeckScore / metaDeckScore) * 100));

      const slotUmaMaster = this.repo.getUma(slot.umaInstance?.umaId);
      const slotUmaKey = getUmaCharacterKey(slotUmaMaster);

      const slotBySlot = metaCards.map((metaCard, idx) => {
        const myCard = myCards[idx] || null;
        const metaMaster = this.repo.getSupportCard(metaCard.cardId);
        const myMaster = myCard ? this.repo.getSupportCard(myCard.cardId) : null;
        const mySameMeta = myCards.find((mc) => mc.cardId === metaCard.cardId);
        const metaConflictsWithSlotUma =
          Boolean(slotUmaKey) &&
          Boolean(metaMaster) &&
          getCardCharacterKeys(metaMaster).includes(slotUmaKey);

        let matchStatus = 'different';
        if (myCard && myCard.cardId === metaCard.cardId) {
          matchStatus = myCard.isRental
            ? 'rental_match'
            : myCard.uncapLevel >= 4
              ? 'exact_mlb'
              : 'exact_low_lb';
        } else if (mySameMeta) {
          matchStatus = mySameMeta.uncapLevel >= 4 ? 'in_deck_mlb' : 'in_deck_low_lb';
        } else if (ownedCardMap.has(metaCard.cardId) && !metaConflictsWithSlotUma) {
          matchStatus = 'owned_not_used';
        }

        // Score metaCard in the exact same Uma/division context as myCard so identical
        // card + LB produces the exact same trainingScore on both sides (B4).
        const contextualMetaScore = metaMaster
          ? this.scoreCardForBuild(
              { cardId: metaCard.cardId, uncapLevel: 4 },
              metaMaster,
              {
                distance: cat.distance,
                style: slot.assignedStyle,
                surface: cat.surface,
                uma: slotUmaMaster,
                goalMode: 'team_trials',
                scenarioId,
              }
            )
          : null;

        return {
          slotIndex: idx + 1,
          myCard: myCard ? { ...myCard, master: myMaster } : null,
          metaCard: {
            ...metaCard,
            master: metaMaster,
            trainingScore: contextualMetaScore?.trainingScore ?? metaCard.trainingScore,
            metaAceTrainingScore: metaCard.trainingScore,
          },
          matchStatus,
        };
      });

      const mySkillSet = new Set((slot.prioritySkills || []).map((s) => s.skillName));
      const matchedMetaSkills = metaTopSkills
        .filter((ms) => mySkillSet.has(ms.skillName))
        .slice(0, 8);
      const missingMetaSkills = metaTopSkills
        .filter((ms) => !mySkillSet.has(ms.skillName))
        .slice(0, 6);

      const matchedMetaCardsCount = myCards.filter((mc) => metaCardIdSet.has(mc.cardId)).length;
      const metaAce = metaDiv.metaUmas[0];

      slot.metaComparison = {
        metaDeckScore,
        myDeckScore,
        deckMetaPercent,
        scoreGap: Math.max(0, metaDeckScore - myDeckScore),
        matchedMetaCardsCount,
        metaDeckRatio: metaDiv.metaDeck.ratioSummary,
        metaTargetStats: metaDiv.metaDeck.targetStats,
        metaAceName: metaAce?.uma?.name || '',
        metaAceSuitability: metaAce?.suitability || 100,
        slotBySlot,
        matchedMetaSkills,
        missingMetaSkills,
      };
    });
  });

  const divisionComparisons = categories.map((cat) => {
    const metaDiv = metaDivisionsMap.get(cat.key);
    const userSlots = divisions[cat.key] || [];
    const myDivScore = userSlots.reduce((s, sl) => s + (sl.estimatedScore || 0), 0);
    const myAvgDeckScore = userSlots.length
      ? Math.round(userSlots.reduce((s, sl) => s + (sl.deckScore || 0), 0) / userSlots.length)
      : 0;
    const metaDeckScore = metaDiv?.metaDeck?.deckScore || 1;
    const metaDivScore = metaDiv?.metaDivScore || 1;

    return {
      key: cat.key,
      label: cat.label,
      surface: cat.surface,
      distance: cat.distance,
      slotsCount: userSlots.length,
      myDivScore,
      metaDivScore,
      divMetaPercent: Math.min(100, Math.round((myDivScore / metaDivScore) * 100)),
      myAvgDeckScore,
      metaDeckScore,
      deckMetaPercent: Math.min(100, Math.round((myAvgDeckScore / metaDeckScore) * 100)),
      myPrimaryDeck: userSlots[0]?.recommendedDeck || [],
      myPrimaryRatio: userSlots[0]?.ratioSummary || '-',
      metaDeck: metaDiv?.metaDeck?.recommendedDeck || [],
      metaRatio: metaDiv?.metaDeck?.ratioSummary || '-',
      metaUmas: metaDiv?.metaUmas || [],
      metaSkills: (metaDiv?.metaSkills || []).slice(0, 8),
      mySlots: userSlots,
    };
  });

  const overallMetaPercent = metaTotalScore > 0
    ? Math.min(100, Math.round((totalUserScore / metaTotalScore) * 100))
    : 0;

  let tierProjection = 'Base Inicial (Foco em Completar 15 Umas & Cartas MLB)';
  if (overallMetaPercent >= 88) {
    tierProjection = 'Class 6 Elite (Competitivo contra o Meta Global)';
  } else if (overallMetaPercent >= 74) {
    tierProjection = 'Class 6 / Class 5 Forte (Faltam ajustes finos de LB/Skills)';
  } else if (overallMetaPercent >= 55) {
    tierProjection = 'Class 5 em Evolução (Priorize Cartas Meta & Empréstimos)';
  }

  return {
    metaTotalScore,
    totalUserScore,
    overallMetaPercent,
    tierProjection,
    divisionComparisons,
    metaCardsComparison,
  };
}

export function buildArenaGuideSlotForUma(
  inventory,
  umaId,
  { divisionKey = null, styleOverride = null, scenarioId = 'scenario_grandmasters' } = {}
) {
  const umaInstance = (inventory.ownedUmas || []).find((u) => u.umaId === umaId);
  const master = this.repo.getUma(umaId);
  if (!umaInstance || !master) return null;

  const categories = [
    { key: 'turfShort', label: 'Turf · Sprint', surface: 'Turf', distance: 'Sprint' },
    { key: 'turfMile', label: 'Turf · Mile', surface: 'Turf', distance: 'Mile' },
    { key: 'turfMedium', label: 'Turf · Medium', surface: 'Turf', distance: 'Medium' },
    { key: 'turfLong', label: 'Turf · Long', surface: 'Turf', distance: 'Long' },
    { key: 'dirt', label: 'Dirt · Mile', surface: 'Dirt', distance: 'Mile' },
  ];

  const bestCat =
    categories.find((c) => c.key === divisionKey) ||
    categories
      .map((cat) => ({
        ...cat,
        suitability: this.calculateUmaSuitability(umaInstance, cat.surface, cat.distance),
      }))
      .sort((a, b) => b.suitability - a.suitability)[0];

  const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
    (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
  )[0] || ['FrontRunner', 'A'];

  const validStyles = new Set(['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']);
  const chosenStyle =
    styleOverride && styleOverride !== 'AUTO' && validStyles.has(styleOverride)
      ? styleOverride
      : bestStyleEntry[0];

  const buildBundle = this.generateBestDecks(
    inventory,
    umaId,
    scenarioId,
    bestCat.distance,
    chosenStyle,
    bestCat.surface,
    'team_trials'
  );
  const primaryDeck = buildBundle.primaryDeck;

  const scoreSkillForArena = (sk) => {
    let score = sk.fitScore || 75;
    if (sk.sourceType === 'unique') score += 8;
    if (sk.isGold) score += 10;
    if (sk.hasEvolution && sk.unlocked) score += 5;
    if (sk.role === 'Passiva (Verde)') score -= 18;
    if (sk.role === 'Tática / Debuff') score -= 14;
    return Math.round(score);
  };

  const arenaSkills = [...(primaryDeck.prioritySkills || [])]
    .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
    .sort((a, b) => b.arenaScore - a.arenaScore);

  const suitabilityScore = this.calculateUmaSuitability(
    umaInstance,
    bestCat.surface,
    bestCat.distance
  );
  const goldCount = arenaSkills.filter((s) => s.isGold).length;
  const deckContrib = Math.round((primaryDeck.deckScore || 0) * 1.4);
  const estimatedScore = Math.round(suitabilityScore * 115 + deckContrib + goldCount * 350);

  const guide = buildTeamTrialsUmaGuide({
    uma: master,
    umaInstance,
    scenario: this.repo.getScenario(scenarioId),
    divisionLabel: bestCat.label,
    surface: bestCat.surface,
    distance: bestCat.distance,
    style: chosenStyle,
    recommendedDeck: primaryDeck.recommendedDeck,
    targetStats: primaryDeck.targetStats,
    prioritySkills: arenaSkills,
    allUmas: this.repo.getAllUmas(),
    ownedUmas: inventory.ownedUmas || [],
    ownedParents: inventory?.ownedParents || [],
    allCards: this.repo.getAllSupportCards(),
  });

  return {
    slotIndex: null,
    isReservePreview: true,
    divisionKey: bestCat.key,
    divisionLabel: bestCat.label,
    surface: bestCat.surface,
    distance: bestCat.distance,
    umaInstance,
    assignedStyle: chosenStyle,
    isStyleOverridden: Boolean(styleOverride && styleOverride !== 'AUTO'),
    surfaceRank: master.surfaceAptitude?.[bestCat.surface] || 'G',
    distanceRank: master.distanceAptitude?.[bestCat.distance] || 'G',
    styleRank: master.styleAptitude?.[chosenStyle] || 'G',
    estimatedScore,
    suitabilityScore,
    recommendedDeck: primaryDeck.recommendedDeck,
    deckScore: primaryDeck.deckScore,
    ratioSummary: primaryDeck.ratioSummary,
    targetStats: primaryDeck.targetStats,
    inheritanceTips: primaryDeck.inheritanceTips,
    prioritySkills: arenaSkills,
    metaComparison: null,
    guide,
  };
}
