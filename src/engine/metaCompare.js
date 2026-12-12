import metaDecksData from '../data/meta_decks.json';
import { formatDeckRatio } from '../data/deckRatios';
import { classifySkill } from './SkillRecommender';

/**
 * Busca uma entrada explícita em `meta_decks.json` compatível com o contexto.
 */
export function findExplicitMetaEntry({
  scenarioId,
  distance,
  style,
  goalMode = 'career',
  umaId = null,
} = {}) {
  const entries = Array.isArray(metaDecksData?.entries) ? metaDecksData.entries : [];
  if (entries.length === 0) return null;
  if (umaId) {
    const exactUma =
      entries.find(
        (e) =>
          e.umaId === umaId &&
          e.scenarioId === scenarioId &&
          e.distance === distance &&
          e.style === style &&
          (e.goalMode || 'career') === goalMode
      ) ||
      entries.find(
        (e) =>
          e.umaId === umaId &&
          e.scenarioId === scenarioId &&
          e.distance === distance &&
          (e.goalMode || 'career') === goalMode
      );
    if (exactUma) return exactUma;
  }
  return (
    entries.find(
      (e) =>
        !e.umaId &&
        e.scenarioId === scenarioId &&
        e.distance === distance &&
        e.style === style &&
        (e.goalMode || 'career') === goalMode
    ) ||
    entries.find(
      (e) =>
        !e.umaId &&
        e.scenarioId === scenarioId &&
        e.distance === distance &&
        (e.goalMode || 'career') === goalMode
    ) ||
    null
  );
}

/**
 * Compara um deck do usuário com uma referência de meta explícita (`meta_decks.json`)
 * ou, quando não houver entrada explícita preenchida, usa fallback via `generateMetaReferenceDeck`
 * rotulado explicitamente como `"Referência ideal do app"`.
 */
export function compareToMeta(deck, explicitMetaOrContext = null, options = {}) {
  const repo = this?.repo || options.repo || null;
  const deckCards = Array.isArray(deck)
    ? deck
    : deck?.recommendedDeck || deck?.cards || [];
  const deckScore = Array.isArray(deck) ? 0 : Number(deck?.deckScore) || 0;
  const deckCardIds = new Set(deckCards.map((c) => c.cardId));

  const distance =
    options.distance || deck?.targetDistance || explicitMetaOrContext?.distance || 'Mile';
  const style =
    options.style || deck?.targetStyle || explicitMetaOrContext?.style || 'PaceChaser';
  const surface = options.surface || explicitMetaOrContext?.surface || 'Turf';
  const scenarioId =
    options.scenarioId || deck?.scenarioId || explicitMetaOrContext?.scenarioId || 'scenario_grandmasters';
  const goalMode =
    options.goalMode || deck?.goalMode || explicitMetaOrContext?.goalMode || 'career';
  const umaId = options.umaId || deck?.targetUmaId || explicitMetaOrContext?.umaId || null;
  const ownedCards = options.ownedCards || explicitMetaOrContext?.ownedCards || [];
  const uma = umaId && repo ? repo.getUma(umaId) : null;

  // Determina se foi passada entrada explícita direta ou busca no meta_decks.json
  const forceAppFallback = Boolean(options.forceAppFallback);
  const looksLikeExplicitEntry = Boolean(
    !forceAppFallback &&
      explicitMetaOrContext &&
      (Array.isArray(explicitMetaOrContext.keyCardIds) ||
        Array.isArray(explicitMetaOrContext.cards)) &&
      explicitMetaOrContext.sourceMode !== 'app_ideal_fallback' &&
      !explicitMetaOrContext.isAppFallback
  );

  let explicitEntry = forceAppFallback
    ? null
    : looksLikeExplicitEntry
      ? explicitMetaOrContext
      : findExplicitMetaEntry({ scenarioId, distance, style, goalMode, umaId });

  let sourceMode = 'explicit_meta';
  let sourceLabel = 'Meta de referência';
  let referenceDeck = null;

  if (!explicitEntry) {
    sourceMode = 'app_ideal_fallback';
    sourceLabel = 'Referência ideal do app';
    if (
      explicitMetaOrContext &&
      Array.isArray(explicitMetaOrContext.cards) &&
      explicitMetaOrContext.deckScore !== undefined
    ) {
      referenceDeck = explicitMetaOrContext;
    } else if (typeof this?.generateMetaReferenceDeck === 'function' && umaId) {
      referenceDeck = this.generateMetaReferenceDeck(
        umaId,
        scenarioId,
        distance,
        style,
        surface,
        goalMode,
        ownedCards,
        {
          umaInstance: options.umaInstance,
          ownedUmas: options.ownedUmas,
        }
      );
    }
  }

  const keyCardIds = explicitEntry
    ? Array.isArray(explicitEntry.keyCardIds) && explicitEntry.keyCardIds.length > 0
      ? explicitEntry.keyCardIds
      : (explicitEntry.cards || []).map((c) => c.cardId || c)
    : (referenceDeck?.cards || []).map((c) => c.cardId);

  const ownedById = new Map((ownedCards || []).map((c) => [c.cardId, c]));

  // Pontua alternativas do inventário do usuário para sugerir substitutos ao que falta
  const scoredOwnedPool =
    repo && typeof this?.scoreCardForBuild === 'function'
      ? (ownedCards || [])
          .map((oc) => {
            const m = repo.getSupportCard(oc.cardId);
            if (!m) return null;
            return this.scoreCardForBuild(oc, m, {
              distance,
              style,
              surface,
              uma,
              goalMode,
              scenarioId,
            });
          })
          .filter(Boolean)
          .sort((a, b) => b.score - a.score)
      : [];

  const matchedKeyCards = [];
  const missingKeyCards = [];

  keyCardIds.forEach((cid) => {
    const master = repo ? repo.getSupportCard(cid) : null;
    const cardName = master?.name || cid;
    const cardType = master?.cardType || 'Speed';
    const inUserDeck = deckCards.find((dc) => dc.cardId === cid);

    if (inUserDeck) {
      matchedKeyCards.push({
        cardId: cid,
        name: cardName,
        cardType,
        uncapLevel: inUserDeck.isRental ? 4 : inUserDeck.uncapLevel ?? 0,
        isRental: Boolean(inUserDeck.isRental),
      });
      return;
    }

    const ownedCopy = ownedById.get(cid) || null;
    const curatedAltSet = new Set(explicitEntry?.alternativeCardIds || []);
    const sameTypeBestAlt =
      scoredOwnedPool.find(
        (sc) =>
          sc.master.cardType === cardType &&
          curatedAltSet.has(sc.cardId) &&
          !deckCardIds.has(sc.cardId)
      ) ||
      scoredOwnedPool.find((sc) => sc.master.cardType === cardType && !deckCardIds.has(sc.cardId)) ||
      scoredOwnedPool.find((sc) => sc.master.cardType === cardType) ||
      null;

    const refScored =
      master && typeof this?.scoreCardForBuild === 'function'
        ? this.scoreCardForBuild(
            { cardId: cid, uncapLevel: 4 },
            master,
            { distance, style, surface, uma, goalMode, scenarioId }
          )
        : null;

    missingKeyCards.push({
      cardId: cid,
      name: cardName,
      cardType,
      isOwnedNotUsed: Boolean(ownedCopy),
      ownedUncapLevel: ownedCopy ? Number(ownedCopy.uncapLevel) || 0 : null,
      bestInventoryAlternative: sameTypeBestAlt
        ? {
            cardId: sameTypeBestAlt.cardId,
            name: sameTypeBestAlt.master.name,
            cardType: sameTypeBestAlt.master.cardType,
            uncapLevel: sameTypeBestAlt.instance.uncapLevel,
            trainingScore: sameTypeBestAlt.trainingScore,
            scoreDeltaVsMeta: refScored
              ? Math.round(sameTypeBestAlt.score - refScored.score)
              : null,
          }
        : null,
      suggestionText: ownedCopy
        ? `Você já possui (${ownedCopy.uncapLevel === 4 ? 'MLB' : `${ownedCopy.uncapLevel}LB`}) no inventário`
        : sameTypeBestAlt
          ? `Alternativa no inventário: ${sameTypeBestAlt.master.name} (${sameTypeBestAlt.instance.uncapLevel === 4 ? 'MLB' : `${sameTypeBestAlt.instance.uncapLevel}LB`})`
          : 'Considere usar na baia de Empréstimo',
    });
  });

  // Habilidades e papéis entregues pelo deck do usuário
  const userSkillNames = new Set();
  const userCoveredRoles = new Set(deck?.portfolio?.covered || []);
  deckCards.forEach((dc) => {
    const m = dc.master || (repo ? repo.getSupportCard(dc.cardId) : null);
    (dc.matchedHints || []).forEach((h) => userSkillNames.add(h));
    (dc.goldSummary?.allGolds || []).forEach((g) => {
      if (g.compatible) userSkillNames.add(g.skillName);
    });
    (m?.hints || []).forEach((h) => userSkillNames.add(h));
  });
  (deck?.prioritySkills || []).forEach((sk) => {
    userSkillNames.add(sk.skillName);
    if (sk.role && sk.role !== 'Única (Signature)') userCoveredRoles.add(sk.role);
  });

  const referenceSkills = explicitEntry
    ? Array.isArray(explicitEntry.keySkills)
      ? explicitEntry.keySkills
      : []
    : (referenceDeck?.harmonySummary?.compatibleGolds || []).map((g) => g.skillName);

  const matchedKeySkills = [];
  const missingKeySkills = [];
  referenceSkills.forEach((skName) => {
    if (userSkillNames.has(skName)) {
      matchedKeySkills.push(skName);
    } else {
      const meta = classifySkill(skName, false);
      missingKeySkills.push({ skillName: skName, role: meta.role });
    }
  });

  const referenceRoles = new Set(referenceDeck?.portfolio?.covered || []);
  const missingRoles = Array.from(
    new Set([
      ...(deck?.portfolio?.missing || []),
      ...Array.from(referenceRoles).filter((r) => !userCoveredRoles.has(r)),
    ])
  );

  let referenceDeckScore = Number(
    explicitEntry?.deckScore ?? referenceDeck?.deckScore ?? 0
  );
  let ratioSummary = explicitEntry?.ratio
    ? formatDeckRatio(explicitEntry.ratio)
    : referenceDeck?.ratioSummary || '-';
  let resolvedTitle = explicitEntry?.title || referenceDeck?.title || 'Referência ideal do app';
  let resolvedMatchedCards = matchedKeyCards;
  let resolvedMissingCards = missingKeyCards;
  let resolvedMatchedSkills = matchedKeySkills;
  let resolvedMissingSkills = missingKeySkills;
  let resolvedMissingRoles = missingRoles;
  let resolvedKeyCount = keyCardIds.length;

  const roundedUserScore = Math.round(deckScore);
  const roundedRefScore = Math.round(referenceDeckScore);

  if (
    sourceMode === 'app_ideal_fallback' &&
    roundedRefScore > 0 &&
    roundedUserScore > roundedRefScore
  ) {
    if (roundedUserScore > roundedRefScore + 1) {
      if (import.meta.env?.DEV) {
        console.warn(
          `[metaCompare] Deck do usuário (${roundedUserScore}) superou a Referência ideal do app (${roundedRefScore}) em ${umaId || 'build'} (${scenarioId}/${distance}/${style}); recalculando referência como o próprio deck.`
        );
      }
      referenceDeckScore = roundedUserScore;
      resolvedMatchedCards = deckCards.map((dc) => {
        const master = dc.master || (repo ? repo.getSupportCard(dc.cardId) : null);
        return {
          cardId: dc.cardId,
          name: master?.name || dc.cardId,
          cardType: master?.cardType || 'Speed',
          uncapLevel: dc.isRental ? 4 : dc.uncapLevel ?? 0,
          isRental: Boolean(dc.isRental),
        };
      });
      resolvedMissingCards = [];
      resolvedMatchedSkills = (deck?.harmonySummary?.compatibleGolds || []).map((g) => g.skillName);
      resolvedMissingSkills = [];
      resolvedMissingRoles = Array.isArray(deck?.portfolio?.missing) ? deck.portfolio.missing : [];
      resolvedKeyCount = resolvedMatchedCards.length;
      ratioSummary = deck?.ratioSummary || ratioSummary;
      resolvedTitle = deck?.title || resolvedTitle;
    }
  }

  const rawScoreDelta =
    referenceDeckScore > 0 ? Math.round(deckScore - referenceDeckScore) : 0;
  const scoreDelta =
    sourceMode === 'app_ideal_fallback' ? Math.min(0, rawScoreDelta) : rawScoreDelta;

  const rawMetaPercent =
    referenceDeckScore > 0
      ? Math.round((deckScore / referenceDeckScore) * 100)
      : resolvedKeyCount > 0
        ? Math.round((resolvedMatchedCards.length / resolvedKeyCount) * 100)
        : 100;

  // Nunca exibir 100% junto com cartas-chave ausentes contra a referência ideal do app
  const metaPercent =
    sourceMode === 'app_ideal_fallback' && resolvedMissingCards.length > 0 && rawMetaPercent >= 100
      ? 99
      : sourceMode === 'app_ideal_fallback'
        ? Math.min(100, rawMetaPercent)
        : rawMetaPercent;

  return {
    hasExplicitMeta: Boolean(explicitEntry),
    sourceMode,
    sourceLabel,
    sourceMeta: {
      title: resolvedTitle,
      source: explicitEntry?.source || 'Cálculo interno do app',
      updatedAt: explicitEntry?.updatedAt || null,
      ratioSummary,
    },
    userDeckScore: roundedUserScore,
    referenceDeckScore: Math.round(referenceDeckScore),
    scoreDelta,
    metaPercent,
    matchedKeyCards: resolvedMatchedCards,
    missingKeyCards: resolvedMissingCards,
    matchedKeySkills: resolvedMatchedSkills,
    missingKeySkills: resolvedMissingSkills,
    missingRoles: resolvedMissingRoles,
    coveredRoles: Array.from(userCoveredRoles),
    summaryText:
      resolvedMissingCards.length === 0 && resolvedMissingRoles.length === 0
        ? `Deck alinhado com ${sourceLabel} (${resolvedMatchedCards.length}/${resolvedKeyCount} cartas-chave).`
        : `${resolvedMatchedCards.length}/${resolvedKeyCount} cartas-chave · ${resolvedMissingCards.length} carta(s) ausente(s) · ${resolvedMissingRoles.length} papel(is) em falta.`,
  };
}
