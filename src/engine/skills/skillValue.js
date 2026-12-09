import metaWeights from '../../data/meta_weights.json';

const DISTANCE_ORDER = ['Sprint', 'Mile', 'Medium', 'Long'];

/**
 * Calcula a margem de HP/Estamina esperada para uma distância e estilo.
 *
 * Fonte documentada (Kuromi's Umamusume Race Mechanics Document / UmaTools):
 *   MaxHP = 0.8 * styleCoeff * Stamina + CourseDistance(m)
 * onde `styleCoeff` por estilo é:
 *   - FrontRunner (Nige): 0.95
 *   - PaceChaser (Senko): 0.89
 *   - LateBloomer (Sashi): 1.00
 *   - EndRunner (Oikomi): 0.995
 *
 * TODO: Calibrar `requiredHpFactorByDistance` por pista específica, aclives,
 * fator de Guts no last spurt `(1 + 200 / sqrt(600 * Guts))` e risco de Rushed (Kakari).
 */
export function staminaMargin(distanceOrOpts = 'Medium', styleArg = 'PaceChaser', targetStaminaArg = null, goalModeArg = 'career') {
  const opts =
    distanceOrOpts && typeof distanceOrOpts === 'object'
      ? distanceOrOpts
      : {
          distance: distanceOrOpts,
          style: styleArg,
          targetStamina: targetStaminaArg,
          goalMode: goalModeArg,
        };

  const distance = opts.distance || 'Medium';
  const style = opts.style || 'PaceChaser';
  const goalMode = opts.goalMode || 'career';
  const cfg = metaWeights.staminaModel || {};

  const styleCoefficients = cfg.styleCoefficients || {};
  const styleCoeff = styleCoefficients[style] ?? 0.95;

  const distMetersMap = cfg.representativeDistanceMeters || {};
  const courseDistance = distMetersMap[distance] ?? 2000;

  const defaultStamMap = cfg.defaultTargetStaminaByDistance || {};
  const stamina =
    Number.isFinite(Number(opts.targetStamina)) && Number(opts.targetStamina) > 0
      ? Number(opts.targetStamina)
      : defaultStamMap[distance] ?? 800;

  // Fórmula canônica de HP Máximo (Kuromi's Race Mechanics Doc)
  const availableHp = 0.8 * styleCoeff * stamina + courseDistance;

  const reqFactorMap = cfg.requiredHpFactorByDistance || {};
  const reqFactor = reqFactorMap[distance] ?? 1.25;
  const safetyBuffer =
    goalMode === 'career'
      ? cfg.careerSafetyBuffer ?? 1.04
      : cfg.teamTrialsSafetyBuffer ?? 1.0;

  const requiredHp = courseDistance * reqFactor * safetyBuffer;
  const margin = availableHp - requiredHp;
  const marginRatio = requiredHp > 0 ? margin / requiredHp : 0;

  const thresholds = cfg.marginThresholds || {};
  const mults = cfg.recoveryMultiplierByMargin || {};
  const tightThreshold = thresholds.tight ?? 0.06;
  const deficitThreshold = thresholds.deficit ?? 0.0;
  const comfortableThreshold = thresholds.comfortable ?? 0.14;

  let recoveryMultiplier = mults.tight ?? 1.03;
  if (marginRatio < -0.05) {
    recoveryMultiplier = mults.severeDeficit ?? 1.24;
  } else if (marginRatio < deficitThreshold) {
    recoveryMultiplier = mults.mildDeficit ?? 1.14;
  } else if (marginRatio < tightThreshold) {
    recoveryMultiplier = mults.tight ?? 1.03;
  } else if (marginRatio < comfortableThreshold) {
    recoveryMultiplier = mults.comfortable ?? 0.68;
  } else {
    recoveryMultiplier = mults.surplus ?? 0.34;
  }

  return {
    distance,
    style,
    stamina,
    courseDistance,
    styleCoeff,
    availableHp: Math.round(availableHp),
    requiredHp: Math.round(requiredHp),
    margin: Math.round(margin),
    marginRatio: Number(marginRatio.toFixed(4)),
    needsRecovery: marginRatio < tightThreshold,
    recoveryMultiplier,
  };
}

/**
 * Verifica compatibilidade parcial entre distâncias vizinhas
 * (Sprint <-> Mile <-> Medium <-> Long).
 */
export function getNeighborDistanceMatch(skillDistances, targetDistance) {
  if (!Array.isArray(skillDistances) || skillDistances.length === 0) {
    return { exact: true, partial: false, neighborDistance: null, weight: 1.0 };
  }
  if (skillDistances.includes(targetDistance)) {
    return { exact: true, partial: false, neighborDistance: null, weight: 1.0 };
  }

  const targetIdx = DISTANCE_ORDER.indexOf(targetDistance);
  if (targetIdx === -1) {
    return { exact: false, partial: false, neighborDistance: null, weight: 0 };
  }

  const cfg = metaWeights.skillValue?.neighborDistanceCompatibility || {};
  if (cfg.enabled === false) {
    return { exact: false, partial: false, neighborDistance: null, weight: 0 };
  }

  const neighbor = skillDistances.find((d) => {
    const idx = DISTANCE_ORDER.indexOf(d);
    return idx !== -1 && Math.abs(idx - targetIdx) === 1;
  });

  if (!neighbor) {
    return { exact: false, partial: false, neighborDistance: null, weight: 0 };
  }

  return {
    exact: false,
    partial: true,
    neighborDistance: neighbor,
    weight: cfg.weight ?? 0.32,
  };
}

/**
 * Calcula multiplicador esperado de Gold Skill pelo status do evento e duplicidade no deck.
 * - `eventProbabilities`: `guaranteed` (1.0), `rng_skill`, `rng_chain_and_skill` em `meta_weights.json`.
 * - `duplicateGroupDecay`: retorno decrescente quando a mesma skill ou `groupId` aparece repetida.
 */
export function getGoldEventExpectedMultiplier(goldSkillStatus = 'none', duplicateIndex = 0) {
  const cfg = metaWeights.goldEvents || {};
  const probs = cfg.eventProbabilities || {};
  const prob = probs[goldSkillStatus] ?? probs.none ?? 1.0;
  const guaranteedMult = goldSkillStatus === 'guaranteed' ? cfg.guaranteedMultiplier ?? 1.0 : 1.0;
  const decayList = cfg.duplicateGroupDecay || [1.0, 0.45, 0.2, 0.1];
  const dupFactor =
    duplicateIndex <= 0
      ? 1.0
      : decayList[Math.min(duplicateIndex, decayList.length - 1)] ?? 0.1;

  return {
    probability: prob,
    duplicateFactor: dupFactor,
    expectedMultiplier: prob * guaranteedMult * dupFactor,
  };
}

export function getDuplicateDecayFactor(duplicateIndex = 0) {
  const decayList = metaWeights.goldEvents?.duplicateGroupDecay || [1.0, 0.45, 0.2, 0.1];
  if (duplicateIndex <= 0) return 1.0;
  return decayList[Math.min(duplicateIndex, decayList.length - 1)] ?? 0.1;
}

/**
 * Converte os efeitos brutos de `skill_meta.json` (`effects[].type` e `value` nas unidades
 * de UmaTools/master.mdb: 10^-4 m/s, 10^-4 m/s², 10^-4 MaxHP, stat direto) em uma pontuação base.
 * Faz fallback limpo para `meta.basePower` quando não há `effects`.
 */
export function computeEffectBaseScore(meta) {
  const cfg = metaWeights.skillValue || {};
  const roleBaselines = cfg.roleBaselines || {};
  const fallbackBase = meta?.basePower ?? roleBaselines[meta?.role] ?? 68;
  const effects = Array.isArray(meta?.effects) ? meta.effects : [];

  if (effects.length === 0) {
    return { baseScore: fallbackBase, usedFallback: true, primaryType: null };
  }

  const scaleMap = cfg.effectScaleByType || {};
  let bestComputed = null;
  let primaryType = null;

  for (const eff of effects) {
    const t = Number(eff.type);
    const val = Number(eff.value);
    if (!Number.isFinite(t) || !Number.isFinite(val)) continue;

    // Debuff (valor negativo direcionado a oponentes)
    if (val < 0 && eff.target !== undefined) {
      const mag = Math.abs(val);
      let debuffScore = meta?.isGold ? 74 : 58;
      if (t === 27) {
        // Redução de target speed (10^-4 m/s): -1500 branco (~0.15m/s), -2500+ gold
        debuffScore = mag >= 2500 ? 84 : 62;
      } else if (t === 9) {
        // Dreno de Stamina (10^-4 MaxHP): -100 branco (1%), -300 gold (3%)
        debuffScore = mag >= 250 ? 86 : 64;
      } else if (t === 8) {
        debuffScore = mag >= 50000 ? 74 : 58;
      }
      if (bestComputed === null || debuffScore > bestComputed) {
        bestComputed = debuffScore;
        primaryType = t;
      }
      continue;
    }

    if (t === 27 || t === 21) {
      const ref = scaleMap[String(t)] || scaleMap['27'] || {};
      const whiteRef = ref.whiteRef ?? 1500;
      const goldRef = ref.goldRef ?? 3500;
      const uniqueRef = ref.uniqueRef ?? 4500;
      const whiteBase = ref.whiteBase ?? 72;
      const goldBase = ref.goldBase ?? 90;
      const uniqueBase = ref.uniqueBase ?? 98;

      let s;
      if (val >= uniqueRef) {
        s = uniqueBase + Math.min(6, ((val - uniqueRef) / 1500) * 4);
      } else if (val >= goldRef) {
        s = goldBase + ((val - goldRef) / Math.max(1, uniqueRef - goldRef)) * (uniqueBase - goldBase);
      } else if (val >= whiteRef) {
        s = whiteBase + ((val - whiteRef) / Math.max(1, goldRef - whiteRef)) * (goldBase - whiteBase);
      } else {
        s = Math.max(54, whiteBase * (val / Math.max(1, whiteRef)));
      }
      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t === 31) {
      const ref = scaleMap['31'] || {};
      const whiteRef = ref.whiteRef ?? 2000;
      const goldRef = ref.goldRef ?? 4000;
      const whiteBase = ref.whiteBase ?? 74;
      const goldBase = ref.goldBase ?? 92;

      const s =
        val >= goldRef
          ? goldBase + Math.min(8, ((val - goldRef) / 2000) * 6)
          : val >= whiteRef
            ? whiteBase + ((val - whiteRef) / Math.max(1, goldRef - whiteRef)) * (goldBase - whiteBase)
            : Math.max(56, whiteBase * (val / Math.max(1, whiteRef)));

      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t === 9 && val > 0) {
      const ref = scaleMap['9'] || {};
      const whiteRef = ref.whiteRef ?? 150;
      const midRef = ref.midRef ?? 350;
      const goldRef = ref.goldRef ?? 550;
      const evolvedRef = ref.evolvedRef ?? 750;
      const whiteBase = ref.whiteBase ?? 72;
      const midBase = ref.midBase ?? 80;
      const goldBase = ref.goldBase ?? 92;
      const evolvedBase = ref.evolvedBase ?? 98;

      let s;
      if (val >= evolvedRef) s = evolvedBase;
      else if (val >= goldRef) s = goldBase + ((val - goldRef) / Math.max(1, evolvedRef - goldRef)) * (evolvedBase - goldBase);
      else if (val >= midRef) s = midBase + ((val - midRef) / Math.max(1, goldRef - midRef)) * (goldBase - midBase);
      else if (val >= whiteRef) s = whiteBase + ((val - whiteRef) / Math.max(1, midRef - whiteRef)) * (midBase - whiteBase);
      else s = Math.max(55, whiteBase * (val / Math.max(1, whiteRef)));

      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t === 8 && val > 0) {
      const ref = scaleMap['8'] || {};
      const s = val >= (ref.goldRef ?? 100000) ? ref.goldBase ?? 82 : ref.whiteBase ?? 68;
      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t === 10) {
      const ref = scaleMap['10'] || {};
      // Para type 10 (start delay multiplier), menor valor = menor atraso (400 = Concentration, 900 = Focus)
      const s = val <= (ref.goldRef ?? 400) ? ref.goldBase ?? 88 : ref.whiteBase ?? 74;
      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t === 28) {
      const ref = scaleMap['28'] || {};
      const s = val >= (ref.goldRef ?? 3500) ? ref.goldBase ?? 84 : ref.whiteBase ?? 70;
      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    } else if (t >= 1 && t <= 5) {
      const pRef = scaleMap.passiveStat || {};
      let s = pRef.singleBase ?? 66;
      if (val >= (pRef.goldRef ?? 80)) s = pRef.goldBase ?? 82;
      else if (val >= (pRef.doubleRef ?? 60)) s = pRef.doubleBase ?? 74;
      if (bestComputed === null || s > bestComputed) {
        bestComputed = s;
        primaryType = t;
      }
    }
  }

  // Bônus modesto para skills multi-efeito (ex: velocidade + aceleração)
  if (bestComputed !== null && effects.length > 1 && meta?.role !== 'Passiva (Verde)') {
    bestComputed += Math.min(6, (effects.length - 1) * 3);
  }

  if (bestComputed === null) {
    return { baseScore: fallbackBase, usedFallback: true, primaryType: null };
  }

  // Se houver override tático explícito com basePower superior (ex: Groundwork / No Stopping Me!),
  // preserva a sinalização tática combinada com o efeito real.
  const blended = meta?.isOverride
    ? bestComputed * 0.45 + fallbackBase * 0.55
    : bestComputed;

  return {
    baseScore: blended + (meta?.isEvolved ? 7 : 0),
    usedFallback: false,
    primaryType,
  };
}

function computeDurationMultiplier(meta, distance) {
  const durCfg = metaWeights.skillValue?.duration || {};
  const duration = Number(meta?.duration);
  if (!Number.isFinite(duration) || duration <= 0) return 1.0;

  const refMap = durCfg.referenceSecondsByDistance || {};
  const refSec = refMap[distance] ?? 2.6;
  const slope = durCfg.slopeWeight ?? 0.3;
  const minF = durCfg.minFactor ?? 0.85;
  const maxF = durCfg.maxFactor ?? 1.22;

  const raw = 1 + ((duration - refSec) / Math.max(0.5, refSec)) * slope;
  return Math.max(minF, Math.min(maxF, raw));
}

function computePhaseAndProbabilityMultiplier(meta) {
  const cfg = metaWeights.skillValue || {};
  const phaseTable = (cfg.phaseMultipliersByRole || {})[meta?.role] || {};
  const phase = meta?.condition?.phase || 'any';
  const phaseMult = phaseTable[phase] ?? 1.0;

  const probCfg = cfg.activationProbability || {};
  const posTable = probCfg.baseByPosition || {};
  const shapeTable = probCfg.trackShapeFactor || {};

  const posKey = meta?.condition?.position || 'unconditional';
  const shapeKey = meta?.condition?.trackShape || 'none';
  const rawProb = (posTable[posKey] ?? 0.92) * (shapeTable[shapeKey] ?? 1.0);
  const probFactor = (probCfg.blendFloor ?? 0.72) + (probCfg.blendSpan ?? 0.28) * rawProb;

  return { phaseMult, activationProbability: rawProb, probFactor };
}

function computeDebuffMultiplier(meta, { distance, goalMode, opponentContext }) {
  const cfg = metaWeights.debuffModel || {};
  const distMult = (cfg.distanceMultiplier || {})[distance] ?? 1.0;
  const modeMult = (cfg.goalModeMultiplier || {})[goalMode] ?? 0.95;

  if (!opponentContext) {
    return (cfg.neutralMultiplier ?? 0.9) * distMult * modeMult;
  }

  let contextMult = 1.0;
  if (
    opponentContext.distance &&
    Array.isArray(meta?.distances) &&
    meta.distances.length > 0 &&
    !meta.distances.includes(opponentContext.distance)
  ) {
    contextMult *= cfg.opponentDistanceMismatchFactor ?? 0.65;
  }

  const oppStyles = Array.isArray(opponentContext.styles) ? opponentContext.styles : [];
  if (oppStyles.length > 0 && Array.isArray(meta?.styles) && meta.styles.length > 0) {
    const matches = oppStyles.filter((st) => meta.styles.includes(st)).length;
    if (matches === 0) {
      contextMult *= cfg.opponentStyleMismatchFactor ?? 0.7;
    } else {
      const ratio = matches / oppStyles.length;
      contextMult += ratio * (cfg.opponentStyleAffinityBonus ?? 0.25);
    }
  } else if (oppStyles.length > 0) {
    // Debuff universal em campo povoado mantém leve vantagem tática
    contextMult += (cfg.opponentStyleAffinityBonus ?? 0.25) * 0.4;
  }

  return contextMult * distMult * modeMult;
}

/**
 * Calcula o valor completo da skill = f(efeito, duração, probabilidade, fase, margem de estamina,
 * contexto de oponentes, compatibilidade parcial por distância e evento Gold).
 */
export function evaluateSkillValue(meta, context = {}) {
  const {
    distance = 'Mile',
    style = 'PaceChaser',
    goalMode = 'career',
    targetStamina = null,
    opponentContext = null,
    goldSkillStatus = 'none',
    duplicateCount = 0,
    partialWeight = 1.0,
  } = context;

  const cfg = metaWeights.skillValue || {};
  const { baseScore, usedFallback, primaryType } = computeEffectBaseScore(meta);
  const durationMult = computeDurationMultiplier(meta, distance);
  const { phaseMult, activationProbability, probFactor } =
    computePhaseAndProbabilityMultiplier(meta);
  const distRoleScale = ((cfg.distanceScaleByRole || {})[distance] || {})[meta?.role] ?? 1.0;

  let roleDynamicMult = 1.0;
  let staminaDetails = null;

  if (meta?.role === 'Recuperação') {
    staminaDetails = staminaMargin({ distance, style, targetStamina, goalMode });
    roleDynamicMult = staminaDetails.recoveryMultiplier;
  } else if (meta?.role === 'Tática / Debuff') {
    roleDynamicMult = computeDebuffMultiplier(meta, { distance, goalMode, opponentContext });
  }

  let score = baseScore * durationMult * phaseMult * probFactor * distRoleScale * roleDynamicMult;

  // Bônus/ajustes táticos específicos configuráveis em meta_weights.json
  const styleBonuses = cfg.styleBonuses || {};
  if (meta?.role === 'Largada / Posição' && style === 'FrontRunner') {
    score += styleBonuses.frontRunnerPositionBonus ?? 5;
  } else if (meta?.role === 'Largada / Posição' && style === 'EndRunner' && meta?.skillName === 'Focus') {
    score += styleBonuses.endRunnerFocusPenalty ?? -14;
  }
  if (meta?.role === 'Passiva (Verde)' && style === 'FrontRunner') {
    score += styleBonuses.frontRunnerGreenGroundworkBonus ?? 4;
  }

  const goalCfg = cfg.goalMode || {};
  if (goalMode === 'team_trials') {
    const tt = goalCfg.team_trials || {};
    if (meta?.isGold) score += tt.goldBonus ?? 8;
    if (meta?.isEvolved) score += tt.evolvedBonus ?? 4;
    if (meta?.role === 'Largada / Posição') score += tt.positioningBonus ?? 5;
    if (meta?.role === 'Passiva (Verde)') {
      score += style === 'FrontRunner' ? tt.greenPenaltyFront ?? -10 : tt.greenPenaltyOther ?? -18;
    }
    if (meta?.role === 'Tática / Debuff') {
      score += tt.debuffAdjustment ?? -6;
    }
  } else {
    const car = goalCfg.career || {};
    if (meta?.role === 'Recuperação' && staminaDetails?.needsRecovery) {
      score += car.recoveryEnduranceBonus ?? 3;
    }
  }

  if (Array.isArray(meta?.distances) && meta.distances.includes(distance)) {
    score += styleBonuses.directDistanceMatchBonus ?? 3;
  }
  if (Array.isArray(meta?.styles) && meta.styles.includes(style)) {
    score += styleBonuses.directStyleMatchBonus ?? 4;
  }

  // Gold event expected probability + duplicate group diminishing return
  if (goldSkillStatus && goldSkillStatus !== 'none') {
    const goldMult = getGoldEventExpectedMultiplier(goldSkillStatus, duplicateCount);
    score *= goldMult.expectedMultiplier;
  } else if (duplicateCount > 0) {
    score *= getDuplicateDecayFactor(duplicateCount);
  }

  // Compatibilidade parcial por distância vizinha
  if (partialWeight < 1.0) {
    const neighborCfg = cfg.neighborDistanceCompatibility || {};
    score = Math.min(neighborCfg.maxFitScore ?? 58, score * partialWeight);
  }

  const maxScore = meta?.isEvolved ? cfg.maxEvolvedFitScore ?? 128 : cfg.maxFitScore ?? 120;
  const minScore = cfg.minFitScore ?? 18;
  const fitScore = Math.max(minScore, Math.min(maxScore, Math.round(score)));

  return {
    fitScore,
    usedFallback,
    primaryEffectType: primaryType,
    activationProbability: Number(activationProbability.toFixed(2)),
    durationMult: Number(durationMult.toFixed(2)),
    phaseMult: Number(phaseMult.toFixed(2)),
    roleDynamicMult: Number(roleDynamicMult.toFixed(2)),
    staminaMargin: staminaDetails,
  };
}
