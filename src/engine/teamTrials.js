import metaWeights from '../data/meta_weights.json';
import { buildTeamTrialsUmaGuide } from './SkillRecommender';
import {
  RANK_SCORES,
  getCardCharacterKeys,
  getUmaCharacterKey,
  normalizeCharacterKey,
} from './cardScoring';
import { solveMaxWeightAssignment } from './hungarian';
import { findExplicitMetaEntry } from './metaCompare';

const VALID_STYLES = ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'];

function buildOpponentContextForDivision(distance) {
  return {
    distance,
    styles: ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'],
  };
}

function scoreSkillForArena(sk) {
  let score = sk.fitScore || 75;
  if (sk.sourceType === 'unique') score += 8;
  if (sk.isGold) score += 10;
  if (sk.hasEvolution && sk.unlocked) score += 5;
  if (sk.role === 'Passiva (Verde)') score -= 18;
  if (sk.role === 'Tática / Debuff') score -= 8;
  return Math.round(score);
}

/**
 * Escolhe o estilo ótimo para um grupo de até 3 Umas numa mesma divisão,
 * maximizando aptidão de estilo + bônus de diversidade de posição no Team Trials.
 */
function assignOptimalStylesForDivision(profiles, styleOverrides, styleRankWeights) {
  const usedStyles = new Set();
  const ordered = profiles
    .slice()
    .sort((a, b) => {
      // Umas com styleOverride ou apenas 1 estilo forte escolhem primeiro
      const aHasOv = Boolean(styleOverrides?.[a.umaInstance.umaId] && styleOverrides[a.umaInstance.umaId] !== 'AUTO');
      const bHasOv = Boolean(styleOverrides?.[b.umaInstance.umaId] && styleOverrides[b.umaInstance.umaId] !== 'AUTO');
      if (aHasOv !== bHasOv) return aHasOv ? -1 : 1;
      const aStrongCount = VALID_STYLES.filter(
        (st) => (RANK_SCORES[a.master.styleAptitude?.[st]] || 0) >= 90
      ).length;
      const bStrongCount = VALID_STYLES.filter(
        (st) => (RANK_SCORES[b.master.styleAptitude?.[st]] || 0) >= 90
      ).length;
      return aStrongCount - bStrongCount;
    });

  const chosenMap = new Map();
  ordered.forEach((prof) => {
    const ov = styleOverrides?.[prof.umaInstance.umaId];
    const validOv = ov && ov !== 'AUTO' && VALID_STYLES.includes(ov) ? ov : null;
    if (validOv) {
      chosenMap.set(prof.umaInstance.umaId, { style: validOv, isOverridden: true });
      usedStyles.add(validOv);
      return;
    }

    const candidates = VALID_STYLES.map((st) => {
      const rank = prof.master.styleAptitude?.[st] || 'G';
      const baseRankScore = RANK_SCORES[rank] || 10;
      const weight = styleRankWeights[rank] ?? 0.78;
      const diversityBonus = !usedStyles.has(st) && baseRankScore >= 90 ? 12 : !usedStyles.has(st) ? 4 : 0;
      return {
        st,
        rank,
        priority: baseRankScore * weight + diversityBonus,
      };
    }).sort((a, b) => b.priority - a.priority);

    const bestSt = candidates[0]?.st || 'FrontRunner';
    chosenMap.set(prof.umaInstance.umaId, { style: bestSt, isOverridden: false });
    usedStyles.add(bestSt);
  });

  return chosenMap;
}

export function optimizeTeamTrials(
  inventory,
  scenarioId = 'scenario_grandmasters',
  styleOverrides = {}
) {
  const ttCfg = metaWeights.teamTrials || {};
  const suitWeight = ttCfg.suitabilityScoreWeight ?? 115;
  const deckWeight = ttCfg.deckScoreWeight ?? 1.4;
  const goldBonus = ttCfg.goldSkillScoreBonus ?? 350;
  const styleRankWeights = ttCfg.styleScoreWeightByRank || {
    S: 1.03,
    A: 1.0,
    B: 0.94,
    C: 0.87,
    D: 0.78,
    E: 0.72,
    F: 0.65,
    G: 0.6,
  };
  const tierViolationPenalty = ttCfg.tierViolationPenalty ?? 4500;
  const searchOverrides = ttCfg.deckSearchOverrides || null;
  const memoCache = {
    scoreCard: new Map(),
    synergy: new Map(),
    events: new Map(),
    cardProfilesByCtx: new Map(),
    deckBuild: new Map(),
  };

  const rawOwnedUmas = [...(inventory.ownedUmas || [])];
  const ownedCards = [...(inventory.ownedCards || [])];
  const allUmas = this.repo.getAllUmas();
  const allCards = this.repo.getAllSupportCards();
  const scenario = this.repo.getScenario(scenarioId);

  const divisions = {
    turfShort: [],
    turfMile: [],
    turfMedium: [],
    turfLong: [],
    dirt: [],
  };

  const categories = [
    { key: 'turfShort', label: 'Turf · Sprint', surface: 'Turf', distance: 'Sprint' },
    { key: 'turfMile', label: 'Turf · Mile', surface: 'Turf', distance: 'Mile' },
    { key: 'turfMedium', label: 'Turf · Medium', surface: 'Turf', distance: 'Medium' },
    { key: 'turfLong', label: 'Turf · Long', surface: 'Turf', distance: 'Long' },
    { key: 'dirt', label: 'Dirt · Mile', surface: 'Dirt', distance: 'Mile' },
  ];

  // Deduplica Umas da mesma personagem mantendo a variante de maior aptidão/estrelas
  const bestByName = new Map();
  rawOwnedUmas.forEach((u) => {
    const master = this.repo.getUma(u.umaId);
    if (!master) return;
    const bestSuit = Math.max(
      ...categories.map((cat) => {
        const bestSt = VALID_STYLES.slice().sort(
          (a, b) =>
            (RANK_SCORES[master.styleAptitude?.[b]] || 0) -
            (RANK_SCORES[master.styleAptitude?.[a]] || 0)
        )[0];
        return this.calculateUmaSuitability(u, cat.surface, cat.distance, bestSt);
      })
    );
    const key = normalizeCharacterKey(master.name) || master.id;
    const prev = bestByName.get(key);
    const quality = bestSuit * 10 + (u.starUnlock || 1) * 3 + (u.potentialLevel || 1);
    if (!prev || quality > prev.quality) {
      bestByName.set(key, { umaInstance: u, master, quality });
    }
  });

  const uniqueOwnedProfiles = Array.from(bestByName.values()).map(({ umaInstance, master }) => {
    const ov = styleOverrides?.[umaInstance.umaId];
    const validOv = ov && ov !== 'AUTO' && VALID_STYLES.includes(ov) ? ov : null;
    const bestStyleEntry =
      validOv ||
      VALID_STYLES.slice().sort(
        (a, b) =>
          (RANK_SCORES[master.styleAptitude?.[b]] || 0) -
          (RANK_SCORES[master.styleAptitude?.[a]] || 0)
      )[0];

    const suitByCat = {};
    let bestOverallSuit = 0;
    let strongDivCount = 0;
    categories.forEach((cat) => {
      const suit = this.calculateUmaSuitability(umaInstance, cat.surface, cat.distance, bestStyleEntry);
      suitByCat[cat.key] = suit;
      if (suit > bestOverallSuit) bestOverallSuit = suit;
      if (suit >= 80) strongDivCount += 1;
    });

    return {
      umaInstance,
      master,
      bestStyle: bestStyleEntry,
      bestStyleRank: master.styleAptitude?.[bestStyleEntry] || 'G',
      suitByCat,
      bestOverallSuit,
      strongDivCount,
    };
  });

  // Monta os 15 slots (5 divisões × 3 vagas) e matriz de pesos para pareamento bipartido ótimo (Húngaro)
  const slots = [];
  categories.forEach((cat) => {
    for (let slotIdx = 0; slotIdx < 3; slotIdx += 1) {
      slots.push({ cat, slotIdx });
    }
  });

  const computeCellWeight = (profile, cat) => {
    const suit = profile.suitByCat[cat.key] || 0;
    const styleMult = styleRankWeights[profile.bestStyleRank] ?? 0.85;
    let weight = suit * suitWeight * styleMult;

    // Penaliza fortemente tirar uma Uma especialista de sua divisão ótima para divisão D/E (mantém invariante A3)
    const diffFromBest = profile.bestOverallSuit - suit;
    if (profile.bestOverallSuit >= 80 && suit < 80) {
      weight -= tierViolationPenalty * 2;
    } else if (diffFromBest >= 15) {
      weight -= tierViolationPenalty;
    }

    // Desempate leve favorecendo especialistas em suas divisões fortes
    if (suit === profile.bestOverallSuit) {
      weight += 120;
    }
    return Math.round(weight);
  };

  const weightMatrix = uniqueOwnedProfiles.map((prof) =>
    slots.map(({ cat }) => computeCellWeight(prof, cat))
  );

  const { assignments } = solveMaxWeightAssignment(weightMatrix, { forbidNonPositive: true });

  // Agrupa Umas selecionadas por divisão
  const selectedByDiv = new Map(categories.map((cat) => [cat.key, []]));
  assignments.forEach(({ row, col }) => {
    const profile = uniqueOwnedProfiles[row];
    const { cat } = slots[col];
    selectedByDiv.get(cat.key).push(profile);
  });

  const assignedUmaIds = new Set();
  const cardUsageMap = new Map();
  const skillUsageMap = new Map();
  let totalScore = 0;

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

  categories.forEach((cat) => {
    const divProfiles = selectedByDiv.get(cat.key) || [];
    const optimalStyles = assignOptimalStylesForDivision(
      divProfiles,
      styleOverrides,
      styleRankWeights
    );
    const opponentContext = buildOpponentContextForDivision(cat.distance);

    divProfiles
      .sort((a, b) => (b.suitByCat[cat.key] || 0) - (a.suitByCat[cat.key] || 0))
      .forEach((profile, idx) => {
        const { umaInstance, master } = profile;
        const styleInfo = optimalStyles.get(umaInstance.umaId) || {
          style: profile.bestStyle,
          isOverridden: false,
        };
        const preferredStyle = styleInfo.style;
        const suitability = this.calculateUmaSuitability(
          umaInstance,
          cat.surface,
          cat.distance,
          preferredStyle
        );

        const buildKey = `${umaInstance.umaId}|${cat.distance}|${preferredStyle}|${cat.surface}`;
        let buildBundle = memoCache.deckBuild.get(buildKey);
        if (!buildBundle) {
          buildBundle = this.generateBestDecks(
            inventory,
            umaInstance.umaId,
            scenarioId,
            cat.distance,
            preferredStyle,
            cat.surface,
            'team_trials',
            {
              opponentContext,
              memoCache,
              searchOverrides,
              skipAlternatives: true,
              skipParents: true,
            }
          );
          memoCache.deckBuild.set(buildKey, buildBundle);
        }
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
        const deckContrib = Math.round((primaryDeck.deckScore || 0) * deckWeight);
        const chosenStyleRank = master.styleAptitude?.[preferredStyle] || 'G';
        const styleFactor = styleRankWeights[chosenStyleRank] ?? 0.78;
        const suitabilityPts = Math.round(suitability * suitWeight);
        const goldPts = goldCount * goldBonus;
        const estimatedScore = Math.round((suitabilityPts + deckContrib + goldPts) * styleFactor);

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
          ownedUmas: rawOwnedUmas,
          ownedParents: inventory?.ownedParents || [],
          allCards,
        });

        const slotAssignment = {
          slotIndex: idx + 1,
          divisionKey: cat.key,
          divisionLabel: cat.label,
          surface: cat.surface,
          distance: cat.distance,
          umaInstance,
          assignedStyle: preferredStyle,
          isStyleOverridden: styleInfo.isOverridden,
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
          portfolio: primaryDeck.portfolio,
          deckExplanation: primaryDeck.explanation,
          explanation: {
            breakdown: {
              suitability: suitabilityPts,
              deckContrib,
              goldBonus: goldPts,
              styleFactor,
              portfolioNet: primaryDeck.portfolio?.netAdjustment || 0,
              totalScore: estimatedScore,
            },
            topSwaps: [],
          },
          guide,
        };

        divisions[cat.key].push(slotAssignment);
        assignedUmaIds.add(umaInstance.umaId);
        totalScore += estimatedScore;
      });
  });

  // Preenche topSwaps (até 3 Umas alternativas do inventário para cada vaga das divisões)
  const reserveProfiles = uniqueOwnedProfiles.filter(
    (p) => !assignedUmaIds.has(p.umaInstance.umaId)
  );

  categories.forEach((cat) => {
    const slotsInDiv = divisions[cat.key] || [];
    slotsInDiv.forEach((slot) => {
      const candidateAlts = reserveProfiles
        .map((resProf) => {
          const altSuit = this.calculateUmaSuitability(
            resProf.umaInstance,
            cat.surface,
            cat.distance,
            resProf.bestStyle
          );
          const styleFactor = styleRankWeights[resProf.bestStyleRank] ?? 0.85;
          const approxAltScore = Math.round(
            (altSuit * suitWeight + (slot.deckScore || 0) * deckWeight) * styleFactor
          );
          return {
            umaId: resProf.umaInstance.umaId,
            umaName: resProf.master.name,
            suitabilityScore: altSuit,
            assignedStyle: resProf.bestStyle,
            deltaPoints: approxAltScore - slot.estimatedScore,
            reason: `Reserva com Fit ${altSuit}% em ${cat.label}`,
          };
        })
        .sort((a, b) => b.deltaPoints - a.deltaPoints)
        .slice(0, 3);

      slot.explanation.topSwaps = candidateAlts;
    });
  });

  // Ranking global de Umas possuídas
  const assignedSlotByUmaId = new Map();
  Object.values(divisions).forEach((slotsArr) => {
    slotsArr.forEach((sl) => assignedSlotByUmaId.set(sl.umaInstance.umaId, sl));
  });

  const bestUmasRanking = rawOwnedUmas
    .map((u) => {
      const master = this.repo.getUma(u.umaId);
      if (!master) return null;
      const assignedSlot = assignedSlotByUmaId.get(u.umaId) || null;
      const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
        (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
      )[0] || ['FrontRunner', 'A'];

      const overrideStyle = styleOverrides?.[u.umaId];
      const validOverride =
        overrideStyle && overrideStyle !== 'AUTO' && VALID_STYLES.includes(overrideStyle)
          ? overrideStyle
          : null;
      const effectiveStyle = assignedSlot
        ? assignedSlot.assignedStyle
        : validOverride || bestStyleEntry[0];

      const bestCat = categories
        .map((cat) => ({
          ...cat,
          suitability: this.calculateUmaSuitability(u, cat.surface, cat.distance, effectiveStyle),
        }))
        .sort((a, b) => b.suitability - a.suitability)[0];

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
        score: assignedSlot ? assignedSlot.estimatedScore : bestCat.suitability * suitWeight,
        suitability: assignedSlot ? assignedSlot.suitabilityScore : bestCat.suitability,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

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
      const avgSynergy =
        usage && usage.synergyScores.length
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

  const recommendations = [];
  const weakDivisions = categories.filter((cat) => {
    const slotsArr = divisions[cat.key];
    return slotsArr.length < 3 || slotsArr.some((s) => s.suitabilityScore < 75);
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

  const categoriesByScarcity = [...categories].sort((a, b) => {
    const countA = rawOwnedUmas.filter(
      (u) => this.calculateUmaSuitability(u, a.surface, a.distance) >= 80
    ).length;
    const countB = rawOwnedUmas.filter(
      (u) => this.calculateUmaSuitability(u, b.surface, b.distance) >= 80
    ).length;
    return countA - countB;
  });

  const metaBenchmark = this.buildTeamTrialsMetaBenchmark({
    inventory,
    scenarioId,
    categories,
    categoriesByScarcity,
    divisions,
    totalUserScore: Math.round(totalScore),
    scoreSkillForArena,
    memoCache,
    searchOverrides,
  });

  return {
    totalTeamScore: Math.round(totalScore),
    scenarioId,
    assignmentAlgorithm: 'hungarian_bipartite_optimal',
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
  memoCache = null,
  searchOverrides = null,
}) {
  const ttCfg = metaWeights.teamTrials || {};
  const suitWeight = ttCfg.suitabilityScoreWeight ?? 115;
  const deckWeight = ttCfg.deckScoreWeight ?? 1.4;
  const goldBonus = ttCfg.goldSkillScoreBonus ?? 350;

  const allCards = this.repo.getAllSupportCards();
  const allUmas = this.repo.getAllUmas();
  const ownedCardMap = new Map((inventory.ownedCards || []).map((c) => [c.cardId, c]));
  const getCardCharKey = (m) => normalizeCharacterKey(m?.name);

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
  let usesExplicitMeta = false;

  categoriesByScarcity.forEach((cat) => {
    const metaUmaCandidates = allUmas
      .filter((u) => !usedMetaUmaNames.has(u.name))
      .map((u) => {
        const fakeInst = { umaId: u.id, starUnlock: 5, potentialLevel: 5 };
        const bestStyleEntry = Object.entries(u.styleAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        )[0] || ['FrontRunner', 'A'];
        const suitability = this.calculateUmaSuitability(
          fakeInst,
          cat.surface,
          cat.distance,
          bestStyleEntry[0]
        );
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
    const explicitMeta = ace
      ? findExplicitMetaEntry({
          scenarioId,
          distance: cat.distance,
          style: ace.assignedStyle,
          goalMode: 'team_trials',
        })
      : null;
    if (explicitMeta) usesExplicitMeta = true;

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
          'team_trials',
          {
            opponentContext: buildOpponentContextForDivision(cat.distance),
            memoCache,
            searchOverrides,
            skipAlternatives: true,
            skipParents: true,
          }
        )
      : null;
    const metaDeck = metaBundle?.primaryDeck || null;
    const metaSkills = [...(metaDeck?.prioritySkills || [])]
      .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
      .sort((a, b) => b.arenaScore - a.arenaScore);
    const metaGoldCount = metaSkills.filter((s) => s.isGold).length;
    const metaDeckContrib = Math.round((metaDeck?.deckScore || 0) * deckWeight);

    const metaDivScore = metaUmas.reduce(
      (sum, m) => sum + Math.round(m.suitability * suitWeight + metaDeckContrib + metaGoldCount * goldBonus),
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
      sourceMode: explicitMeta ? 'explicit_meta' : 'app_ideal_fallback',
      sourceLabel: explicitMeta ? 'Meta de referência' : 'Referência ideal do app',
    });
  });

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
        powerPercent:
          metaPowerScore > 0
            ? Math.min(100, Math.round(((yourCard ? yourCard.powerScore : 0) / metaPowerScore) * 100))
            : 100,
      };
    })
    .sort((a, b) => {
      if (b.divisionsCount !== a.divisionsCount) return b.divisionsCount - a.divisionsCount;
      return b.metaPowerScore - a.metaPowerScore;
    });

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
                opponentContext: buildOpponentContextForDivision(cat.distance),
                memoCache,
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
        sourceMode: metaDiv.sourceMode,
        sourceLabel: metaDiv.sourceLabel,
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
      sourceMode: metaDiv?.sourceMode || 'app_ideal_fallback',
      sourceLabel: metaDiv?.sourceLabel || 'Referência ideal do app',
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

  const overallMetaPercent =
    metaTotalScore > 0 ? Math.min(100, Math.round((totalUserScore / metaTotalScore) * 100)) : 0;

  let tierProjection = 'Base Inicial (Foco em Completar 15 Umas & Cartas MLB)';
  if (overallMetaPercent >= 88) {
    tierProjection = 'Class 6 Elite (Competitivo contra referência MLB)';
  } else if (overallMetaPercent >= 74) {
    tierProjection = 'Class 6 / Class 5 Forte (Faltam ajustes finos de LB/Skills)';
  } else if (overallMetaPercent >= 55) {
    tierProjection = 'Class 5 em Evolução (Priorize Cartas de Referência & Empréstimos)';
  }

  return {
    sourceMode: usesExplicitMeta ? 'explicit_meta' : 'app_ideal_fallback',
    sourceLabel: usesExplicitMeta ? 'Meta de referência' : 'Referência ideal do app',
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
  const ttCfg = metaWeights.teamTrials || {};
  const suitWeight = ttCfg.suitabilityScoreWeight ?? 115;
  const deckWeight = ttCfg.deckScoreWeight ?? 1.4;
  const goldBonus = ttCfg.goldSkillScoreBonus ?? 350;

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

  const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
    (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
  )[0] || ['FrontRunner', 'A'];

  const chosenStyle =
    styleOverride && styleOverride !== 'AUTO' && VALID_STYLES.includes(styleOverride)
      ? styleOverride
      : bestStyleEntry[0];

  const bestCat =
    categories.find((c) => c.key === divisionKey) ||
    categories
      .map((cat) => ({
        ...cat,
        suitability: this.calculateUmaSuitability(umaInstance, cat.surface, cat.distance, chosenStyle),
      }))
      .sort((a, b) => b.suitability - a.suitability)[0];

  const buildBundle = this.generateBestDecks(
    inventory,
    umaId,
    scenarioId,
    bestCat.distance,
    chosenStyle,
    bestCat.surface,
    'team_trials',
    { opponentContext: buildOpponentContextForDivision(bestCat.distance) }
  );
  const primaryDeck = buildBundle.primaryDeck;

  const arenaSkills = [...(primaryDeck.prioritySkills || [])]
    .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
    .sort((a, b) => b.arenaScore - a.arenaScore);

  const suitabilityScore = this.calculateUmaSuitability(
    umaInstance,
    bestCat.surface,
    bestCat.distance,
    chosenStyle
  );
  const goldCount = arenaSkills.filter((s) => s.isGold).length;
  const deckContrib = Math.round((primaryDeck.deckScore || 0) * deckWeight);
  const estimatedScore = Math.round(suitabilityScore * suitWeight + deckContrib + goldCount * goldBonus);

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
    portfolio: primaryDeck.portfolio,
    explanation: {
      breakdown: {
        suitability: Math.round(suitabilityScore * suitWeight),
        deckContrib,
        goldBonus: goldCount * goldBonus,
        portfolioNet: primaryDeck.portfolio?.netAdjustment || 0,
        totalScore: estimatedScore,
      },
      topSwaps: [],
    },
    metaComparison: null,
    guide,
  };
}
