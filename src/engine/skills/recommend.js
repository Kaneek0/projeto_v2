import metaWeights from '../../data/meta_weights.json';
import {
  APTITUDE_RANK_VALUE,
  DISTANCE_LABELS,
  STYLE_LABELS,
} from '../../data/skillTables';
import {
  classifySkill,
  evaluateSkillFit,
  getEvolvedSkillsForUma,
  getSkillMetaVersion,
  getSkillTier,
  isNonSkillStatHint,
} from './classify';
import {
  getDuplicateDecayFactor,
  getGoldEventExpectedMultiplier,
} from './skillValue';

export function evaluateCardGoldSkillsForBuild(
  card,
  {
    distance,
    style,
    surface = 'Turf',
    goalMode = 'career',
    targetStamina = null,
    opponentContext = null,
    duplicateCount = 0,
  } = {}
) {
  const goldSkills = Array.from(new Set(card?.goldSkillInfo?.goldSkills || [])).filter(
    (g) => g && !isNonSkillStatHint(g)
  );
  const goldSkillStatus = card?.goldSkillInfo?.goldSkillStatus || 'none';
  const isGuaranteed = goldSkillStatus === 'guaranteed';
  const isRng =
    goldSkillStatus === 'rng_skill' || goldSkillStatus === 'rng_chain_and_skill';
  const goldMult = getGoldEventExpectedMultiplier(goldSkillStatus, duplicateCount);

  const evaluatedGolds = goldSkills
    .map((skillName) => {
      const fit = evaluateSkillFit(skillName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
        targetStamina,
        opponentContext,
        strictDistance: true,
      });
      const metaCtx = evaluateSkillInMetaContext(skillName, {
        distance: 'ALL',
        style: 'ALL',
        isGoldHint: true,
      });
      const compatible = Boolean(fit);
      const fitScore = fit?.fitScore || 0;
      const expectedScore = compatible
        ? Math.round(fitScore * goldMult.expectedMultiplier)
        : 0;
      const tier = compatible ? getSkillTier(fitScore) : metaCtx?.tier || 'B';
      return {
        skillName,
        compatible,
        fitScore,
        expectedScore,
        eventProbability: goldMult.probability,
        tier,
        role: fit?.role || metaCtx?.role || 'Velocidade',
        groupId: fit?.groupId || null,
        reason: fit?.reason || metaCtx?.reason || '',
        distancesLabel: metaCtx?.distancesLabel || 'Todas',
        stylesLabel: metaCtx?.stylesLabel || 'Todas',
        goldSkillStatus,
        isGuaranteed,
        isRng,
      };
    })
    .sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
      return b.expectedScore - a.expectedScore || b.fitScore - a.fitScore;
    });

  return {
    goldSkillStatus,
    eventProbability: goldMult.probability,
    isGuaranteed,
    isRng,
    allGolds: evaluatedGolds,
    bestCompatibleGold: evaluatedGolds.find((g) => g.compatible) || null,
    primaryGold: evaluatedGolds[0] || null,
  };
}

const CARD_SYNERGY_CACHE = new WeakMap();

export function scoreCardSkillSynergy(
  card,
  distance,
  style,
  surface = 'Turf',
  goalMode = 'career',
  options = {}
) {
  const {
    targetStamina = null,
    opponentContext = null,
    existingSkillCounts = null,
    existingGroupCounts = null,
  } = options || {};

  const canCache =
    card && typeof card === 'object' && !existingSkillCounts && !existingGroupCounts;
  let cacheKey = null;
  let cardBucket = null;
  if (canCache) {
    const oppKey = opponentContext
      ? `${opponentContext.distance || ''}:${Array.isArray(opponentContext.styles) ? opponentContext.styles.join(',') : ''}`
      : '';
    cacheKey = `${getSkillMetaVersion()}|${distance}|${style}|${surface}|${goalMode}|${targetStamina ?? ''}|${oppKey}`;
    cardBucket = CARD_SYNERGY_CACHE.get(card);
    if (cardBucket) {
      const hit = cardBucket.get(cacheKey);
      if (hit) {
        return {
          synergyScore: hit.synergyScore,
          matchedHints: [...hit.matchedHints],
          debuffHints: [...hit.debuffHints],
          goldSummary: hit.goldSummary,
        };
      }
    } else {
      cardBucket = new Map();
      CARD_SYNERGY_CACHE.set(card, cardBucket);
    }
  }

  const synCfg = metaWeights.skillValue?.synergyContribution || {};
  const partialCfg = metaWeights.skillValue?.neighborDistanceCompatibility || {};
  const partialDiscount = partialCfg.synergyDiscount ?? 0.45;
  const maxSynergy = synCfg.maxSynergyScore ?? 185;
  const maxMatchedHints = synCfg.maxMatchedHints ?? 6;

  const hints = card?.hints || [];
  const goldSkills = card?.goldSkillInfo?.goldSkills || [];
  const goldStatus = card?.goldSkillInfo?.goldSkillStatus || 'none';
  const hintSet = new Set(hints);
  let synergy = 0;
  const matchedHints = [];
  const debuffHints = [];

  const localSkillCounts = new Map(existingSkillCounts || []);
  const localGroupCounts = new Map(existingGroupCounts || []);

  const nextDuplicateCount = (skillName, groupId) => {
    const skKey = String(skillName || '').trim().toLowerCase();
    const skCount = localSkillCounts.get(skKey) || 0;
    const grpCount = groupId ? localGroupCounts.get(groupId) || 0 : 0;
    localSkillCounts.set(skKey, skCount + 1);
    if (groupId) localGroupCounts.set(groupId, grpCount + 1);
    return Math.max(skCount, grpCount);
  };

  const whiteHintDecay = Array.isArray(synCfg.whiteHintDecay)
    ? synCfg.whiteHintDecay
    : [1.0, 0.76, 0.54, 0.36, 0.22, 0.12];
  const whiteContributions = [];

  hints.forEach((hintName) => {
    const evaluated = evaluateSkillFit(hintName, {
      distance,
      style,
      surface,
      goalMode,
      targetStamina,
      opponentContext,
    });
    if (!evaluated) return;

    const dupCount = nextDuplicateCount(evaluated.skillName, evaluated.groupId);
    const dupDecay = getDuplicateDecayFactor(dupCount);

    let contribution = 0;
    if (evaluated.role === 'Tática / Debuff') {
      contribution =
        evaluated.fitScore >= 65
          ? synCfg.debuffTier65 ?? 8
          : synCfg.debuffBase ?? 4;
    } else if (evaluated.fitScore >= 92) {
      contribution = synCfg.tier92 ?? 20;
    } else if (evaluated.fitScore >= 82) {
      contribution = synCfg.tier82 ?? 14;
    } else if (evaluated.fitScore >= 72) {
      contribution = synCfg.tier72 ?? 8;
    } else {
      contribution = synCfg.tier58 ?? 3;
    }

    if (evaluated.isPartialDistance) {
      contribution *= partialDiscount;
    }
    contribution *= dupDecay;

    whiteContributions.push(contribution);
    const hintEntry = {
      ...evaluated,
      isDebuff: evaluated.role === 'Tática / Debuff',
      duplicateDecay: dupDecay,
    };
    matchedHints.push(hintEntry);
    if (hintEntry.isDebuff) {
      debuffHints.push(hintEntry);
    }
  });

  // Retorno decrescente em hints brancas: evita que cartas fracas de treino com 8-12 hints genéricas
  // superem cartas meta de alto rendimento + Gold Skill garantida
  whiteContributions.sort((a, b) => b - a);
  whiteContributions.slice(0, whiteHintDecay.length).forEach((val, idx) => {
    synergy += val * whiteHintDecay[idx];
  });

  const goldEval = evaluateCardGoldSkillsForBuild(card, {
    distance,
    style,
    surface,
    goalMode,
    targetStamina,
    opponentContext,
  });

  goldSkills.forEach((goldName) => {
    if (!goldName || hintSet.has(goldName)) return;
    const evaluated = evaluateSkillFit(goldName, {
      distance,
      style,
      surface,
      isGoldHint: true,
      goalMode,
      targetStamina,
      opponentContext,
    });
    if (!evaluated) return;

    const dupCount = nextDuplicateCount(evaluated.skillName, evaluated.groupId);
    const goldMult = getGoldEventExpectedMultiplier(goldStatus, dupCount);

    let baseContrib = synCfg.goldBase ?? 14;
    if (evaluated.fitScore >= 96) baseContrib = synCfg.goldTier96 ?? 38;
    else if (evaluated.fitScore >= 88) baseContrib = synCfg.goldTier88 ?? 30;
    else if (evaluated.fitScore >= 78) baseContrib = synCfg.goldTier78 ?? 22;

    if (evaluated.isPartialDistance) {
      baseContrib *= partialDiscount;
    }

    synergy += baseContrib * goldMult.expectedMultiplier;
    const goldEntry = {
      ...evaluated,
      isEventGold: true,
      isDebuff: evaluated.role === 'Tática / Debuff',
      goldSkillStatus: goldStatus,
      eventProbability: goldMult.probability,
      duplicateDecay: goldMult.duplicateFactor,
    };
    matchedHints.push(goldEntry);
    if (goldEntry.isDebuff) {
      debuffHints.push(goldEntry);
    }
  });

  matchedHints.sort((a, b) => {
    if (Boolean(a.isEventGold) !== Boolean(b.isEventGold)) return a.isEventGold ? -1 : 1;
    if (Boolean(a.isDebuff) !== Boolean(b.isDebuff)) return a.isDebuff ? 1 : -1;
    return b.fitScore - a.fitScore;
  });

  // Garante visibilidade de ao menos 1 debuff quando a carta entrega debuff relevante
  const topHints = matchedHints.slice(0, maxMatchedHints);
  if (debuffHints.length > 0 && !topHints.some((h) => h.isDebuff)) {
    const bestDebuff = debuffHints.slice().sort((a, b) => b.fitScore - a.fitScore)[0];
    if (topHints.length >= maxMatchedHints) {
      topHints[topHints.length - 1] = bestDebuff;
    } else {
      topHints.push(bestDebuff);
    }
  }

  const result = {
    synergyScore: Math.min(Math.round(synergy), maxSynergy),
    matchedHints: topHints,
    debuffHints,
    goldSummary: goldEval,
  };

  if (canCache && cardBucket && cacheKey) {
    cardBucket.set(cacheKey, result);
  }

  return result;
}

export function recommendSkillsForBuild({
  uma,
  umaInstance,
  deckCards,
  distance,
  style,
  surface: surfaceOverride,
  goalMode = 'career',
  targetStamina = null,
  opponentContext = null,
}) {
  const surface =
    surfaceOverride ||
    (uma?.surfaceAptitude?.Dirt === 'A' && uma?.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');
  const potentialLevel = Number(umaInstance?.potentialLevel) || 5;

  const collected = new Map();

  const isUmaOriginLabel = (label) =>
    /^(Awakening\s+Lv\d+|Nativa\s+da\s+Uma|Skill\s+Única\s+da\s+Uma)/i.test(String(label || '').trim());

  const splitOriginSources = (sources = [], sourceType = '') => {
    const umaSources = [];
    const cardSources = [];
    sources.forEach((src) => {
      if (!src) return;
      if (isUmaOriginLabel(src) || sourceType === 'awakening' || sourceType === 'innate' || sourceType === 'unique') {
        if (isUmaOriginLabel(src) || sourceType !== 'card') {
          umaSources.push(src);
        } else {
          cardSources.push(src);
        }
      } else {
        cardSources.push(src);
      }
    });
    return { umaSources, cardSources };
  };

  const upsertSkill = (entry) => {
    const incomingSplit = splitOriginSources(entry.sources, entry.sourceType);
    const normalizedEntry = {
      ...entry,
      umaSources: Array.from(new Set(entry.umaSources || incomingSplit.umaSources)),
      cardSources: Array.from(new Set(entry.cardSources || incomingSplit.cardSources)),
    };
    const existing = collected.get(entry.skillName);
    if (!existing) {
      collected.set(entry.skillName, normalizedEntry);
      return;
    }
    const mergedSources = Array.from(new Set([...existing.sources, ...normalizedEntry.sources]));
    const mergedUmaSources = Array.from(
      new Set([...(existing.umaSources || []), ...normalizedEntry.umaSources])
    );
    const mergedCardSources = Array.from(
      new Set([...(existing.cardSources || []), ...normalizedEntry.cardSources])
    );
    if (
      normalizedEntry.fitScore > existing.fitScore ||
      (normalizedEntry.unlocked && !existing.unlocked)
    ) {
      collected.set(entry.skillName, {
        ...normalizedEntry,
        sources: mergedSources,
        umaSources: mergedUmaSources,
        cardSources: mergedCardSources,
      });
    } else {
      collected.set(entry.skillName, {
        ...existing,
        sources: mergedSources,
        umaSources: mergedUmaSources,
        cardSources: mergedCardSources,
      });
    }
  };

  const withGoalNote = (fit) => {
    let base = fit.reason;
    if (fit.isPartialDistance && fit.matchedNeighborDistance) {
      base = `${base} (Compatibilidade parcial via ${fit.matchedNeighborDistance}).`;
    }
    if (goalMode === 'team_trials' && fit.role === 'Passiva (Verde)') {
      return `${base} (Em Team Trials, passivas verdes não geram bônus de ativação.)`;
    }
    return base;
  };

  // 1. Unique skill
  if (uma?.uniqueSkillName) {
    upsertSkill({
      skillName: uma.uniqueSkillName,
      role: 'Única (Signature)',
      isGold: true,
      fitScore: 120,
      priorityRank: 'S',
      sourceType: 'unique',
      sources: ['Skill Única da Uma'],
      unlocked: true,
      reason: `Habilidade assinatura de ${uma.name}; sempre ativa sem custo extra na build.`,
    });
  }

  // 2. Awakening skills (Potential Lv 2..5) + Global Pink Evolutions
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  (uma?.awakeningSkills || []).forEach((sk) => {
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvolution = matchedEvos[0] || null;
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
      goalMode,
      targetStamina,
      opponentContext,
    });
    const evoFit = primaryEvolution
      ? evaluateSkillFit(primaryEvolution.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
          goalMode,
          targetStamina,
          opponentContext,
        })
      : null;
    const bestFit = evoFit || fit;
    if (!bestFit) return;

    const unlocked = potentialLevel >= sk.potentialLevel;
    const hasEvolution = Boolean(primaryEvolution);
    const adjustedScore =
      bestFit.fitScore + (sk.isGold ? 10 : 4) + (hasEvolution && unlocked ? 4 : 0) + (unlocked ? 4 : -4);
    const baseReason = withGoalNote(bestFit);
    const evoNote = primaryEvolution
      ? ` Evolui para ${primaryEvolution.name} (Aprimorada) ao cumprir: ${primaryEvolution.conditionsText}.`
      : '';
    upsertSkill({
      skillName: sk.skillName,
      role: bestFit.role,
      isGold: sk.isGold,
      groupId: bestFit.groupId || null,
      hasEvolution,
      evolvedSkill: primaryEvolution,
      evolvedSkills: matchedEvos,
      fitScore: adjustedScore,
      sourceType: 'awakening',
      potentialRequired: sk.potentialLevel,
      sources: [`Awakening Lv${sk.potentialLevel}`],
      unlocked,
      reason: unlocked
        ? `${baseReason}${evoNote}`
        : `${baseReason}${evoNote} (Requer Potential Lv${sk.potentialLevel} na sua cavalinha).`,
    });
  });

  // 3. Innate skills
  (uma?.innateSkills || []).forEach((skName) => {
    const fit = evaluateSkillFit(skName, {
      distance,
      style,
      surface,
      goalMode,
      targetStamina,
      opponentContext,
    });
    if (!fit) return;
    upsertSkill({
      skillName: skName,
      role: fit.role,
      isGold: fit.isGold,
      groupId: fit.groupId || null,
      fitScore: fit.fitScore + 2,
      sourceType: 'innate',
      sources: ['Nativa da Uma'],
      unlocked: true,
      reason: withGoalNote(fit),
    });
  });

  // 4. Hints and Event Gold Skills from the 6 cards in the deck
  (deckCards || []).forEach((deckItem) => {
    const card = deckItem.master;
    if (!card) return;
    const hintSet = new Set(card.hints || []);
    const goldStatus = card.goldSkillInfo?.goldSkillStatus || 'none';
    const goldProbs = metaWeights.goldEvents?.eventProbabilities || {};
    const goldProb = goldProbs[goldStatus] ?? 1.0;

    (card.hints || []).forEach((hintName) => {
      const fit = evaluateSkillFit(hintName, {
        distance,
        style,
        surface,
        goalMode,
        targetStamina,
        opponentContext,
      });
      if (!fit) return;
      upsertSkill({
        skillName: hintName,
        role: fit.role,
        isGold: fit.isGold,
        groupId: fit.groupId || null,
        fitScore: fit.fitScore + (deckItem.isRental ? 2 : 0),
        sourceType: 'card',
        sources: [card.name],
        unlocked: true,
        reason: withGoalNote(fit),
      });
    });

    (card.goldSkillInfo?.goldSkills || []).forEach((goldName) => {
      if (!goldName || hintSet.has(goldName)) return;
      const fit = evaluateSkillFit(goldName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
        targetStamina,
        opponentContext,
      });
      if (!fit) return;
      const expectedGoldScore = Math.round(fit.fitScore * goldProb) + (deckItem.isRental ? 2 : 0);
      const goldNote =
        goldStatus === 'guaranteed'
          ? ' (Evento Gold garantido da carta.)'
          : goldStatus === 'rng_skill' || goldStatus === 'rng_chain_and_skill'
            ? ` (Evento Gold da carta · prob. ~${Math.round(goldProb * 100)}%, alto valor quando ativa.)`
            : '';
      upsertSkill({
        skillName: goldName,
        role: fit.role,
        isGold: true,
        groupId: fit.groupId || null,
        fitScore: expectedGoldScore,
        sourceType: 'card',
        sources: [card.name],
        unlocked: true,
        reason: `${withGoalNote(fit)}${goldNote}`,
      });
    });
  });

  const ranked = Array.from(collected.values())
    .sort((a, b) => b.fitScore - a.fitScore)
    .map((item) => {
      let priorityRank = 'B';
      if (item.sourceType === 'unique' || item.fitScore >= 90) {
        priorityRank = 'S';
      } else if (item.fitScore >= 78) {
        priorityRank = 'A';
      }
      return {
        ...item,
        priorityRank,
        sourceLabel: item.sources.join(' • '),
      };
    });

  // Mantém seleção equilibrada sem inundar de verdes/debuffs, mas garantindo espaço para debuffs úteis
  const coreSkills = ranked.filter((s) => s.role !== 'Tática / Debuff').slice(0, 16);
  const tacticalSkills = ranked.filter((s) => s.role === 'Tática / Debuff').slice(0, 3);
  const finalSkills = [...coreSkills, ...tacticalSkills];

  // Build inheritance / spark tips tailored to distance, style & goalMode
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleLabel = STYLE_LABELS[style] || style;
  const presentNames = new Set(finalSkills.map((s) => s.skillName));

  const inheritanceTips = [
    {
      title:
        goalMode === 'team_trials'
          ? `Arena Score: Spark ${distLabel} + Wit Alto`
          : `Spark de Distância ${distLabel} (Rank S)`,
      description:
        goalMode === 'team_trials'
          ? `Em Team Trials, busque Sparks rosas de ${distLabel} (Rank S) e priorize Wisdom 1150+ para maximizar a ativação das Gold Skills (+1.200 pts cada).`
          : `No Modo Carreira, priorize pais com Sparks rosas de ${distLabel} para atingir Rank S e ganhar margem nas finais do cenário.`,
    },
  ];

  if (goalMode === 'team_trials') {
    inheritanceTips.push({
      title: 'Prioridade de Skills no Team Trials',
      description:
        'Evite gastar Skill Points em passivas verdes (exceto para ativar Groundwork); foque em Gold Skills e skills de largada/meio de prova que ativam com facilidade.',
    });
  }

  if (style === 'FrontRunner' && !presentNames.has('Groundwork')) {
    inheritanceTips.push({
      title: 'Spark de Groundwork',
      description:
        'Seu deck/Uma atual não possui Groundwork nos hints; herde Groundwork nos pais para dominar a largada de Front Runner.',
    });
  }
  if (style === 'EndRunner' && (distance === 'Medium' || distance === 'Long') && !presentNames.has('Straightaway Spurt')) {
    inheritanceTips.push({
      title: 'Spark de Straightaway Spurt',
      description:
        'Essencial para End Closers em Medium/Long; busque nos pais caso não tenha na carta ou Awakening.',
    });
  }
  if ((distance === 'Medium' || distance === 'Long') && !presentNames.has('Swinging Maestro') && !presentNames.has('Gourmand') && !presentNames.has('Cooldown') && !presentNames.has('Race Planner')) {
    inheritanceTips.push({
      title: 'Recuperação Gold ou Stamina nos Pais',
      description: `Em ${distLabel}, invista em Sparks azuis de Stamina caso não inclua uma carta de recuperação Gold (ex: Super Creek SSR).`,
    });
  }
  if (style === 'FrontRunner') {
    inheritanceTips.push({
      title: 'Habilidades Únicas Herdadas (Front)',
      description: `Para ${styleLabel}, procure herdar Angling and Scheming (Seiun Sky) ou El Condor Pasa / Maruzensky conforme a pista.`,
    });
  } else if (style === 'PaceChaser') {
    inheritanceTips.push({
      title: 'Habilidades Únicas Herdadas (Pace)',
      description: `Para ${styleLabel}, únicas como Shooting for Victory! (Taiki Shuttle) e Red Shift/LP1211-M! (Maruzensky) agregam aceleração valiosa.`,
    });
  } else {
    inheritanceTips.push({
      title: `Habilidades Únicas Herdadas (${styleLabel})`,
      description: `Para ${styleLabel} em ${distLabel}, Let's Pump Some Iron! (Mejiro Ryan) e Red Shift/LP1211-M! (Maruzensky) são excelentes opções de aceleração herdada.`,
    });
  }

  return {
    prioritySkills: finalSkills,
    inheritanceTips: inheritanceTips.slice(0, 3),
  };
}

export function getSparkRequirement(rank) {
  switch (rank) {
    case 'S':
    case 'A':
      return 'Nenhum Spark necessário (já no ideal)';
    case 'B':
      return '1★+ de Spark rosa nos pais para atingir A';
    case 'C':
      return '4★+ de Spark rosa nos pais para atingir A';
    case 'D':
      return '7★+ de Spark rosa nos pais para atingir A';
    default:
      return '10★+ de Spark rosa (muito difícil compensar)';
  }
}

export function getAptitudeImpact(category, rank) {
  if (rank === 'S') {
    if (category === 'distance') return 'Bônus máximo: +5% a +10% na velocidade final (Rank S)!';
    if (category === 'surface') return 'Desempenho máximo de aceleração na pista (Rank S)!';
    return 'Consistência máxima de Wit e ativação de skills (Rank S)!';
  }
  if (rank === 'A') {
    return '100% de eficiência sem nenhuma penalidade.';
  }
  if (rank === 'B') {
    if (category === 'distance') return 'Penalidade leve (~10% menos velocidade máxima). Recomenda-se 1★+ Spark.';
    if (category === 'surface') return 'Penalidade leve (~10% menos aceleração). Recomenda-se 1★+ Spark.';
    return 'Penalidade leve (~15% menos Wit efetivo / ativação).';
  }
  if (rank === 'C') {
    if (category === 'distance') return 'Penalidade moderada (~20% menos velocidade). Exige 4★+ Sparks para Rank A.';
    if (category === 'surface') return 'Penalidade moderada (~20% menos aceleração). Exige 4★+ Sparks.';
    return 'Penalidade moderada (~25% menos Wit efetivo).';
  }
  return 'Penalidade severa! Muito abaixo do ideal; evite correr nesta condição sem muitos Sparks.';
}

export function analyzeUmaForRace({ uma, umaInstance, surface = 'Turf', distance = 'Mile', style = 'FrontRunner' }) {
  if (!uma) return null;

  const potentialLevel = Number(umaInstance?.potentialLevel) || 1;
  const starUnlock = Number(umaInstance?.starUnlock) || uma.baseRarity || 3;

  const surfaceRank = uma.surfaceAptitude?.[surface] || 'G';
  const distanceRank = uma.distanceAptitude?.[distance] || 'G';
  const styleRank = uma.styleAptitude?.[style] || 'G';

  const classifyRankStatus = (rank) => {
    if (rank === 'S' || rank === 'A') return 'optimal';
    if (rank === 'B') return 'viable';
    if (rank === 'C') return 'warning';
    return 'bad';
  };

  const comparisons = [
    {
      key: 'surface',
      label: 'Pista (Superfície)',
      targetValue: surface,
      rank: surfaceRank,
      status: classifyRankStatus(surfaceRank),
      sparksNeeded: getSparkRequirement(surfaceRank),
      impact: getAptitudeImpact('surface', surfaceRank),
    },
    {
      key: 'distance',
      label: 'Distância',
      targetValue: DISTANCE_LABELS[distance] || distance,
      rank: distanceRank,
      status: classifyRankStatus(distanceRank),
      sparksNeeded: getSparkRequirement(distanceRank),
      impact: getAptitudeImpact('distance', distanceRank),
    },
    {
      key: 'style',
      label: 'Estratégia (Style)',
      targetValue: STYLE_LABELS[style] || style,
      rank: styleRank,
      status: classifyRankStatus(styleRank),
      sparksNeeded: getSparkRequirement(styleRank),
      impact: getAptitudeImpact('style', styleRank),
    },
  ];

  // Evaluate all Uma skills against the target race
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  const awakeningSkills = (uma.awakeningSkills || []).map((sk) => {
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvolution = matchedEvos[0] || null;
    const meta = classifySkill(sk.skillName, sk.isGold);
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
      strictDistance: true,
    });
    const evoFit = primaryEvolution
      ? evaluateSkillFit(primaryEvolution.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
          strictDistance: true,
        })
      : null;
    const activeFit = evoFit || fit;
    const unlocked = potentialLevel >= sk.potentialLevel;
    return {
      ...sk,
      evolvedSkills: matchedEvos,
      primaryEvolution,
      hasEvolution: Boolean(primaryEvolution),
      role: activeFit?.role || meta.role,
      unlocked,
      matchesRace: Boolean(activeFit),
      fitScore: activeFit?.fitScore || 0,
      fitReason: activeFit
        ? primaryEvolution
          ? `${meta.reason} Evolui para ${primaryEvolution.name} (${primaryEvolution.desc}).`
          : meta.reason
        : `Não recomendada/incompatível com ${DISTANCE_LABELS[distance] || distance} (${STYLE_LABELS[style] || style}).`,
    };
  });

  const innateSkills = (uma.innateSkills || []).map((skillName) => {
    const meta = classifySkill(skillName, false);
    const fit = evaluateSkillFit(skillName, {
      distance,
      style,
      surface,
      strictDistance: true,
    });
    return {
      skillName,
      role: meta.role,
      isGold: meta.isGold,
      matchesRace: Boolean(fit),
      fitScore: fit?.fitScore || 0,
      fitReason: fit
        ? meta.reason
        : `Baixo aproveitamento em ${DISTANCE_LABELS[distance] || distance} (${STYLE_LABELS[style] || style}).`,
    };
  });

  const goldMatching = awakeningSkills.filter((s) => s.isGold && s.matchesRace);
  const goldUnlockedMatching = goldMatching.filter((s) => s.unlocked);
  const matchingCount =
    awakeningSkills.filter((s) => s.matchesRace).length +
    innateSkills.filter((s) => s.matchesRace).length;
  const totalSkillsCount = awakeningSkills.length + innateSkills.length;

  // Compute overall score & verdict
  const sVal = APTITUDE_RANK_VALUE[surfaceRank] || 5;
  const dVal = APTITUDE_RANK_VALUE[distanceRank] || 5;
  const stVal = APTITUDE_RANK_VALUE[styleRank] || 5;

  let rawScore = sVal * 0.36 + dVal * 0.36 + stVal * 0.28;
  if (goldMatching.length > 0) rawScore += 4;
  if (goldMatching.length === 0 && awakeningSkills.some((s) => s.isGold)) rawScore -= 6;
  rawScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const minRankVal = Math.min(sVal, dVal, stVal);
  let level = 'excellent';
  if (minRankVal <= 35 || rawScore < 55) {
    level = 'bad';
  } else if (minRankVal <= 60 || rawScore < 75) {
    level = 'caution';
  } else if (minRankVal < 100 || goldMatching.length === 0) {
    level = 'good';
  }

  const headlines = {
    excellent: 'Excelente escolha! Esta cavalinha é ideal para correr nesta configuração.',
    good: 'Boa escolha! Funciona muito bem nesta corrida.',
    caution: 'Atenção: viável apenas com Sparks de herança ou ajustes de estratégia.',
    bad: 'Não recomendada para esta corrida! Aptidão incompatível.',
  };

  const reasons = [];
  if (surfaceRank === 'A' || surfaceRank === 'S') {
    reasons.push({ type: 'ok', text: `Pista ${surface} com aptidão ${surfaceRank} (100% eficiente).` });
  } else if (surfaceRank === 'B' || surfaceRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Pista ${surface} em ${surfaceRank}: exige Sparks de ${surface} nos pais para evitar perda de aceleração.`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Pista ${surface} em ${surfaceRank}: penalidade severa na pista. Prefira ${surface === 'Turf' ? 'Dirt' : 'Turf'}.`,
    });
  }

  if (distanceRank === 'A' || distanceRank === 'S') {
    reasons.push({
      type: 'ok',
      text: `Distância ${distance} em ${distanceRank}: velocidade máxima preservada.`,
    });
  } else if (distanceRank === 'B' || distanceRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Distância ${distance} em ${distanceRank}: use ${getSparkRequirement(distanceRank)}.`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Distância ${distance} em ${distanceRank}: inadequada para esta distância.`,
    });
  }

  if (styleRank === 'A' || styleRank === 'S') {
    reasons.push({
      type: 'ok',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: ativação de skills consistente.`,
    });
  } else if (styleRank === 'B' || styleRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: redução no Wit efetivo (considere ajustar com Sparks).`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: não recomendada.`,
    });
  }

  if (goldMatching.length > 0) {
    if (goldUnlockedMatching.length === goldMatching.length) {
      reasons.push({
        type: 'ok',
        text: `${goldMatching.length} skill(s) Gold de Awakening aproveitada(s) e já desbloqueada(s): ${goldMatching.map((g) => g.skillName).join(', ')}.`,
      });
    } else {
      reasons.push({
        type: 'warn',
        text: `Possui skill(s) Gold compatíveis (${goldMatching.map((g) => `${g.skillName} [Lv${g.potentialLevel}]`).join(', ')}), mas precisa subir o Awakening Potential.`,
      });
    }
  } else {
    reasons.push({
      type: 'warn',
      text: 'As skills Gold de Awakening desta cavalinha são voltadas para outra distância ou estratégia.',
    });
  }

  // Best natural fit suggestion
  const bestSurface =
    (APTITUDE_RANK_VALUE[uma.surfaceAptitude?.Dirt] || 0) >
    (APTITUDE_RANK_VALUE[uma.surfaceAptitude?.Turf] || 0)
      ? 'Dirt'
      : 'Turf';
  const bestDistance = Object.entries(uma.distanceAptitude || {}).sort(
    (a, b) => (APTITUDE_RANK_VALUE[b[1]] || 0) - (APTITUDE_RANK_VALUE[a[1]] || 0)
  )[0]?.[0] || 'Mile';
  const bestStyle = Object.entries(uma.styleAptitude || {}).sort(
    (a, b) => (APTITUDE_RANK_VALUE[b[1]] || 0) - (APTITUDE_RANK_VALUE[a[1]] || 0)
  )[0]?.[0] || 'FrontRunner';

  return {
    uma,
    starUnlock,
    potentialLevel,
    target: { surface, distance, style },
    comparisons,
    uniqueSkill: {
      name: uma.uniqueSkillName || 'Sem habilidade única registrada',
      note: `Ultimate exclusiva de ${uma.name}. Evolui no 3★+ e escala com nível de Skill Único.`,
    },
    awakeningSkills,
    innateSkills,
    matchingCount,
    totalSkillsCount,
    verdict: {
      level,
      score: rawScore,
      headline: headlines[level],
      reasons,
      bestFit: {
        surface: bestSurface,
        distance: bestDistance,
        style: bestStyle,
        styleLabel: STYLE_LABELS[bestStyle] || bestStyle,
      },
    },
  };
}

export function evaluateSkillInMetaContext(
  skillName,
  { distance = 'ALL', style = 'ALL', isGoldHint = false } = {}
) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;
  const meta = classifySkill(skillName, isGoldHint);

  const distancesToCheck = distance === 'ALL' ? ['Sprint', 'Mile', 'Medium', 'Long'] : [distance];
  const stylesToCheck =
    style === 'ALL' ? ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'] : [style];

  let bestScore = -1;
  let compatible = false;

  distancesToCheck.forEach((d) => {
    stylesToCheck.forEach((st) => {
      const fit = evaluateSkillFit(skillName, {
        distance: d,
        style: st,
        surface: meta.surface || 'Turf',
        isGoldHint: meta.isGold || isGoldHint,
        isEvolvedHint: meta.isEvolved,
        strictDistance: true,
      });
      if (fit) {
        compatible = true;
        if (fit.fitScore > bestScore) {
          bestScore = fit.fitScore;
        }
      }
    });
  });

  const finalScore = compatible ? bestScore : Math.max(25, Math.round(meta.basePower * 0.45));
  const distancesLabel = meta.distances ? meta.distances.join(', ') : 'Todas';
  const stylesLabel = meta.styles
    ? meta.styles.map((s) => STYLE_LABELS[s] || s).join(', ')
    : 'Todas';

  return {
    skillName,
    role: meta.role,
    isGold: meta.isGold || isGoldHint,
    isEvolved: meta.isEvolved,
    baseSkillName: meta.baseSkillName,
    evoDesc: meta.evoDesc,
    evoConditions: meta.evoConditions,
    evoUmas: meta.evoUmas || [],
    compatible,
    metaScore: finalScore,
    tier: compatible ? getSkillTier(finalScore) : 'C',
    distances: meta.distances,
    styles: meta.styles,
    distancesLabel,
    stylesLabel,
    surface: meta.surface,
    reason: meta.reason,
  };
}

export function analyzeCardBestSkills(card, { distance = 'ALL', style = 'ALL' } = {}) {
  if (!card) return null;

  const goldSkillNames = Array.from(new Set(card.goldSkillInfo?.goldSkills || [])).filter(
    (h) => h && !isNonSkillStatHint(h)
  );
  const goldSkillSet = new Set(goldSkillNames);
  const goldStatus = card.goldSkillInfo?.goldSkillStatus || 'none';

  const uniqueHints = Array.from(
    new Set([...(card.hints || []), ...goldSkillNames])
  ).filter((h) => h && !isNonSkillStatHint(h));

  const evaluated = uniqueHints
    .map((h) => {
      const isEventGold = goldSkillSet.has(h);
      const res = evaluateSkillInMetaContext(h, {
        distance,
        style,
        isGoldHint: isEventGold,
      });
      if (!res) return null;
      let effectiveScore = res.metaScore;
      if (isEventGold && res.compatible) {
        if (goldStatus === 'guaranteed') {
          effectiveScore = res.metaScore + 4;
        } else if (goldStatus === 'rng_skill') {
          effectiveScore =
            res.metaScore >= 94
              ? Math.round(res.metaScore * 0.92)
              : Math.round(res.metaScore * 0.84);
        } else if (goldStatus === 'rng_chain_and_skill') {
          effectiveScore =
            res.metaScore >= 94
              ? Math.round(res.metaScore * 0.83)
              : Math.round(res.metaScore * 0.72);
        }
      }
      return {
        ...res,
        isEventGold,
        goldSkillStatus: isEventGold ? goldStatus : null,
        effectiveScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
      if (b.effectiveScore !== a.effectiveScore) return b.effectiveScore - a.effectiveScore;
      if (b.metaScore !== a.metaScore) return b.metaScore - a.metaScore;
      return a.skillName.localeCompare(b.skillName);
    });

  const topScore = evaluated[0]?.metaScore || 0;
  const rankedSkills = evaluated.map((sk, idx) => ({
    ...sk,
    rank: idx + 1,
    deltaFromBest: sk.metaScore - topScore,
  }));

  const bestSkill = rankedSkills.find((s) => s.compatible) || rankedSkills[0] || null;
  const bestGoldSkill =
    rankedSkills.find((s) => s.isEventGold && s.compatible) ||
    rankedSkills.find((s) => s.isEventGold) ||
    null;
  const compatibleSkills = rankedSkills.filter((s) => s.compatible && s.role !== 'Tática / Debuff');

  const avgSkillScore =
    compatibleSkills.length > 0
      ? Math.round(
          compatibleSkills
            .slice(0, 4)
            .reduce((sum, s) => sum + (s.effectiveScore ?? s.metaScore), 0) /
            Math.min(compatibleSkills.length, 4)
        )
      : 0;

  return {
    card,
    bestSkill,
    bestGoldSkill,
    rankedSkills,
    compatibleCount: rankedSkills.filter((s) => s.compatible).length,
    totalSkills: rankedSkills.length,
    avgSkillScore,
  };
}
