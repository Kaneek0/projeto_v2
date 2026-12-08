import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { ResultsFormatter } from '../ResultsFormatter';
import {
  UMA_MOE_BLUE_FACTORS,
  UMA_MOE_PINK_FACTORS,
  buildAllWhiteSparkCatalog,
  buildUmaMoeCharacterUrl,
  buildUmaMoeDatabaseUrl,
  buildUmaMoeTrainerUrl,
  computeParentLineageSummary,
  getAffinityTierInfo,
  getParentLineageAffinity,
  getUmaMoeBaseId,
  getUmaMoeCharacterId,
  getUmaMoePairAffinity,
  getUmaMoeSupportCardId,
  getUmaMoeUniqueFactorId,
  getWhiteSparkName,
  getWhiteSparkStars,
  isValidWhiteSparkName,
  normalizeWhiteSparksList,
  scoreUmaMoeParentPair,
} from '../UmaMoeParentHelper';

describe('Fase 7 — Cobertura expandida do Engine', () => {
  let repo;
  let engine;
  let formatter;
  let sampleUmas;
  let sampleCards;

  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
    formatter = new ResultsFormatter(repo);

    sampleUmas = repo.getAllUmas().slice(0, 8);
    const ssrSpeed = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SSR' && c.cardType === 'Speed')
      .slice(0, 3);
    const ssrStam = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SSR' && c.cardType === 'Stamina')
      .slice(0, 2);
    const ssrWit = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SSR' && c.cardType === 'Wisdom')
      .slice(0, 2);
    const srCards = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SR')
      .slice(0, 3);
    sampleCards = [...ssrSpeed, ...ssrStam, ...ssrWit, ...srCards];
  });

  describe('deckBuilder & RecommendationEngine', () => {
    it('gera múltiplas estratégias válidas entre cenários e modos (career vs team_trials)', () => {
      const targetUma = sampleUmas[0];
      const inventory = {
        ownedUmas: [{ umaId: targetUma.id, starUnlock: 4, potentialLevel: 3 }],
        ownedCards: sampleCards.map((c, idx) => ({
          cardId: c.id,
          uncapLevel: idx % 2 === 0 ? 4 : 2,
          cardLevel: idx % 2 === 0 ? (c.rarity === 'SSR' ? 50 : 45) : 35,
        })),
      };

      const careerBundle = engine.generateBestDecks(
        inventory,
        targetUma.id,
        'scenario_grandmasters',
        'Medium',
        'PaceChaser',
        'Turf',
        'career'
      );

      expect(careerBundle).toBeTruthy();
      expect(Array.isArray(careerBundle.decks)).toBe(true);
      expect(careerBundle.decks.length).toBeGreaterThanOrEqual(1);
      expect(careerBundle.primaryDeck.recommendedDeck).toHaveLength(6);
      expect(careerBundle.primaryDeck.targetStats).toBeDefined();
      expect(careerBundle.primaryDeck.harmonySummary).toBeDefined();

      // Ranking must remain descending by numeric deckScore
      for (let i = 1; i < careerBundle.decks.length; i += 1) {
        expect(careerBundle.decks[i - 1].deckScore).toBeGreaterThanOrEqual(
          careerBundle.decks[i].deckScore
        );
      }

      const ttBundle = engine.generateBestDecks(
        inventory,
        targetUma.id,
        'scenario_ura',
        'Sprint',
        'FrontRunner',
        'Turf',
        'team_trials'
      );
      expect(ttBundle.decks.length).toBeGreaterThanOrEqual(1);
      expect(ttBundle.primaryDeck.recommendedDeck).toHaveLength(6);
    });

    it('gera deck de referência meta (generateMetaReferenceDeck) com 6 cartas MLB', () => {
      const targetUma = sampleUmas[0];
      const meta = engine.generateMetaReferenceDeck(
        targetUma.id,
        'scenario_grandmasters',
        'Mile',
        'PaceChaser',
        'Turf',
        'team_trials',
        []
      );
      expect(meta).toBeTruthy();
      expect(meta.cards).toHaveLength(6);
      expect(meta.deckScore).toBeGreaterThan(0);
      expect(meta.harmonySummary).toBeDefined();
    });

    it('avalia harmonia de deck com alertas de Front Runner / link de cenário', () => {
      const targetUma = sampleUmas[0];
      const deckCards = sampleCards.slice(0, 6).map((c) => ({
        cardId: c.id,
        uncapLevel: 4,
        cardLevel: c.rarity === 'SSR' ? 50 : 45,
        isRental: false,
      }));

      const harmony = engine.analyzeDeckHarmony({
        uma: targetUma,
        umaInstance: { umaId: targetUma.id, starUnlock: 4, potentialLevel: 5 },
        scenario: repo.getScenario('scenario_grandmasters'),
        deckCards,
        distance: 'Long',
        style: 'FrontRunner',
        surface: 'Turf',
        goalMode: 'career',
      });

      expect(harmony).toBeDefined();
      expect(Array.isArray(harmony.warnings)).toBe(true);
      expect(typeof harmony.totalRaceBonus).toBe('number');
      expect(harmony.linkStatus).toBeDefined();
      expect(harmony.roleCounts).toBeDefined();
    });
  });

  describe('teamTrials & buildArenaGuideSlotForUma', () => {
    it('otimiza escalação do Team Trials com overrides de estilo e gera guia individual', () => {
      const inventory = {
        ownedUmas: sampleUmas.slice(0, 6).map((u, idx) => ({
          umaId: u.id,
          starUnlock: Math.max(u.baseRarity || 1, 3),
          potentialLevel: idx % 2 === 0 ? 5 : 2,
        })),
        ownedCards: sampleCards.map((c) => ({
          cardId: c.id,
          uncapLevel: 3,
          cardLevel: c.rarity === 'SSR' ? 45 : 40,
        })),
      };

      const styleOverrides = { [sampleUmas[0].id]: 'FrontRunner' };
      const arena = engine.optimizeTeamTrials(inventory, 'scenario_grandmasters', styleOverrides);

      expect(arena).toBeDefined();
      expect(arena.totalTeamScore).toBeGreaterThan(0);
      const assignedSlots = Object.values(arena.divisions || {}).flat();
      expect(assignedSlots.length).toBeGreaterThan(0);
      expect(arena.metaBenchmark).toBeDefined();

      const overriddenSlot = assignedSlots.find(
        (s) => s.umaInstance.umaId === sampleUmas[0].id
      );
      if (overriddenSlot) {
        expect(overriddenSlot.assignedStyle).toBe('FrontRunner');
      }

      const customSlot = engine.buildArenaGuideSlotForUma(
        inventory,
        inventory.ownedUmas[0].umaId,
        {
          divisionKey: 'turfMedium',
          styleOverride: 'PaceChaser',
          scenarioId: 'scenario_grandmasters',
        }
      );
      expect(customSlot).toBeTruthy();
      expect(customSlot.umaInstance.umaId).toBe(inventory.ownedUmas[0].umaId);
      expect(customSlot.assignedStyle).toBe('PaceChaser');
      expect(customSlot.recommendedDeck.length).toBe(6);
    });
  });

  describe('upgradeGuide', () => {
    it('gera prioridades coerentes para Umas pendentes, cartas abaixo do nível/LB e alvos de aquisição', () => {
      const ownedUmas = [
        { umaId: sampleUmas[0].id, starUnlock: 2, potentialLevel: 1 },
        { umaId: sampleUmas[1].id, starUnlock: 5, potentialLevel: 5 },
      ];
      const ownedCards = [
        { cardId: sampleCards[0].id, uncapLevel: 1, cardLevel: 20 }, // needs leveling + uncap
        { cardId: sampleCards[1].id, uncapLevel: 4, cardLevel: 50 }, // maxed
      ];
      const inventory = { ownedUmas, ownedCards };
      const arena = engine.optimizeTeamTrials(inventory, 'scenario_grandmasters');
      const guide = engine.generateUpgradeGuide(inventory, arena, 'scenario_grandmasters');

      expect(guide.summary.ownedUmasCount).toBe(2);
      expect(guide.summary.ownedCardsCount).toBe(2);
      expect(guide.summary.pendingCardLevelCount).toBeGreaterThanOrEqual(1);
      expect(guide.summary.pendingCardUncapCount).toBeGreaterThanOrEqual(1);

      const maxedUma = guide.umaAwakeningUpgrades.find((u) => u.umaId === sampleUmas[1].id);
      expect(maxedUma?.priorityTier).toBe('MAX');

      const pendingCard = guide.ownedCardUpgrades.find((c) => c.cardId === sampleCards[0].id);
      expect(pendingCard?.actionType).toBe('level_and_lb');
      expect(pendingCard?.needsLeveling).toBe(true);

      const maxedCard = guide.ownedCardUpgrades.find((c) => c.cardId === sampleCards[1].id);
      expect(maxedCard?.isMaxed).toBe(true);
      expect(maxedCard?.priorityTier).toBe('MAX');

      expect(guide.targetCardsToAcquire.length).toBeGreaterThan(0);
      expect(
        guide.targetCardsToAcquire.every(
          (t) => t.cardId !== sampleCards[0].id && t.cardId !== sampleCards[1].id
        )
      ).toBe(true);
    });
  });

  describe('UmaMoeParentHelper', () => {
    it('extrai IDs, calcula afinidade, tiers e gera URLs válidas do uma.moe', () => {
      const umaA = sampleUmas[0];
      const umaB = sampleUmas[1];
      const umaC = sampleUmas[2];

      expect(getUmaMoeCharacterId(umaA)).toBeGreaterThanOrEqual(1000);
      expect(getUmaMoeCharacterId('uma_100201')).toBe(100201);
      expect(getUmaMoeCharacterId(null)).toBeNull();
      expect(getUmaMoeBaseId('uma_100201')).toBe(1002);
      expect(getUmaMoeUniqueFactorId('uma_100201')).toBe(1002010);
      expect(getUmaMoeSupportCardId('card_30028')).toBe(30028);
      expect(getUmaMoeSupportCardId({ rawId: 30010 })).toBe(30010);

      expect(getUmaMoePairAffinity(umaA, umaA)).toBe(0);
      const pairScore = scoreUmaMoeParentPair(umaA, umaB, umaC);
      expect(pairScore.baseSum).toBe(
        pairScore.targetToP1 + pairScore.targetToP2 + pairScore.p1ToP2
      );
      expect(getAffinityTierInfo(80).symbol).toBe('◎');
      expect(getAffinityTierInfo(55).symbol).toBe('○');
      expect(getAffinityTierInfo(20).symbol).toBe('△');

      const dbUrl = buildUmaMoeDatabaseUrl({
        targetUmaId: getUmaMoeCharacterId(umaA),
        blueSparks: [[UMA_MOE_BLUE_FACTORS.Speed.factorId, 3, 9]],
        pinkSparks: [[UMA_MOE_PINK_FACTORS.Mile.factorId, 2, 9]],
        optionalWhiteFactorIds: [201600],
        supportCardId: 30028,
      });
      expect(dbUrl).toContain('https://uma.moe/database?filters=');
      expect(buildUmaMoeDatabaseUrl({})).toBe('https://uma.moe/database');
      expect(buildUmaMoeTrainerUrl('123456')).toContain('trainer_id=123456');
      expect(buildUmaMoeTrainerUrl('')).toBe('https://uma.moe/database');
      expect(buildUmaMoeCharacterUrl('uma_100201')).toBe(
        'https://uma.moe/umamusume/characters/100201'
      );
    });

    it('normaliza white sparks, monta catálogo e sumariza linhagem com avós', () => {
      expect(isValidWhiteSparkName('ab')).toBe(false);
      expect(isValidWhiteSparkName('---')).toBe(false);
      expect(isValidWhiteSparkName('Groundwork')).toBe(true);
      expect(getWhiteSparkName({ skillName: 'Slipstream' })).toBe('Slipstream');
      expect(getWhiteSparkStars({ name: 'Slipstream', stars: 12 })).toBe(9);
      expect(getWhiteSparkStars('Slipstream')).toBe(2);

      const normalized = normalizeWhiteSparksList([
        'Groundwork',
        { name: 'groundwork', stars: 3 },
        { name: 'x', stars: 3 },
        { name: 'Slipstream', stars: 5 },
      ]);
      expect(normalized).toEqual([
        { name: 'groundwork', stars: 3 },
        { name: 'Slipstream', stars: 3 },
      ]);

      const catalog = buildAllWhiteSparkCatalog(sampleUmas.slice(0, 2), sampleCards.slice(0, 2), [
        'Groundwork',
        { name: 'Tail Held High', role: 'Mid' },
      ]);
      expect(catalog.some((e) => e.category === 'race')).toBe(true);
      expect(catalog.some((e) => e.category === 'scenario')).toBe(true);
      expect(catalog.some((e) => e.name === 'Groundwork')).toBe(true);

      const emptySummary = computeParentLineageSummary(null);
      expect(emptySummary.totalBlueStars).toBe(3);

      const withGps = computeParentLineageSummary({
        umaId: sampleUmas[0].id,
        ownBlueStat: 'Speed',
        ownBlueStars: 3,
        ownPinkAptitude: 'Turf',
        ownPinkStars: 3,
        ownWhiteSparks: [{ name: 'Groundwork', stars: 3 }],
        legacyOrigin: [
          {
            umaId: sampleUmas[1].id,
            blueStat: 'Power',
            blueStars: 3,
            pinkAptitude: 'Mile',
            pinkStars: 2,
            whiteSparks: [{ name: 'Groundwork', stars: 2 }],
          },
          {
            umaId: sampleUmas[2].id,
            blueStat: 'Speed',
            blueStars: 3,
            pinkAptitude: 'Turf',
            pinkStars: 3,
            whiteSparks: [{ name: 'Slipstream', stars: 2 }],
          },
        ],
      });
      expect(withGps.hasGrandparents).toBe(true);
      expect(withGps.totalBlueStars).toBe(9);
      expect(withGps.primaryBlueStat).toBe('Speed');
      expect(withGps.blueBreakdown).toEqual({ Speed: 6, Power: 3 });
      expect(withGps.totalPinkStars).toBe(8);
      const gw = withGps.whiteBreakdown.find((w) => w.name === 'Groundwork');
      expect(gw?.totalStars).toBe(5);
      expect(gw?.ownStars).toBe(3);
      expect(gw?.gp1Stars).toBe(2);

      const lineageAff = getParentLineageAffinity(
        sampleUmas[3],
        sampleUmas[0],
        [{ umaId: sampleUmas[1].id }, { umaId: sampleUmas[2].id }]
      );
      expect(lineageAff.gpBreakdown).toHaveLength(2);
      expect(lineageAff.totalSingleSideAffinity).toBe(
        lineageAff.targetToParent + lineageAff.grandparentBonus
      );
    });
  });

  describe('ResultsFormatter', () => {
    it('formata relatório de build e dicas de treino para diferentes cenários e links', () => {
      const scenario = repo.getScenario('scenario_grandmasters');
      const deck = [
        { cardId: scenario?.linkCardId || sampleCards[0].id, isRental: false, reason: 'Link' },
        { cardId: sampleCards[1].id, isRental: true, reason: 'Aluguel' },
      ];
      const report = formatter.formatBuildReport({
        targetUmaId: sampleUmas[0].id,
        scenarioId: 'scenario_grandmasters',
        targetDistance: 'Medium',
        targetStyle: 'PaceChaser',
        recommendedDeck: deck,
        targetStats: { Speed: 1400, Stamina: 750, Power: 1000, Guts: 500, Wisdom: 800 },
        prioritySkills: [
          { priorityRank: 1, skillName: 'Professor of Curvature', role: 'Mid', sourceCardId: sampleCards[0].id },
        ],
      });

      expect(report.deckOverview).toHaveLength(2);
      expect(report.skillPriorityList[0].skillName).toBe('Professor of Curvature');
      expect(report.trainingTips.length).toBeGreaterThanOrEqual(2);

      // Cover 1200 cap + missing link card + no statCap fallback
      const uraTips = formatter.buildTrainingTips(
        { name: 'URA', statCap: { Speed: 1200, Stamina: 1200 }, linkCardId: sampleCards[0].id },
        { recommendedDeck: [], targetStats: { Stamina: 600 } }
      );
      expect(uraTips.some((t) => t.includes('teto em 1200'))).toBe(true);
      expect(uraTips.some((t) => t.includes('Considere incluir'))).toBe(true);

      const fallbackTips = formatter.buildTrainingTips(null, { recommendedDeck: [] });
      expect(fallbackTips[0]).toContain('Rainbow');
    });

    it('formata relatório de Arena e estima todas as faixas de classe', () => {
      const emptyDivisions = {
        turfShort: [
          {
            slotIndex: 1,
            umaInstance: { umaId: sampleUmas[0].id, starUnlock: 4, potentialLevel: 5 },
            assignedStyle: 'FrontRunner',
            suitabilityScore: 95,
          },
        ],
        turfMile: [],
        turfMedium: [],
        turfLong: [],
        dirt: [],
      };

      expect(
        formatter.formatArenaReport({
          totalTeamScore: 520000,
          divisions: emptyDivisions,
          recommendations: [],
        }).classEstimate
      ).toContain('Class 6');

      expect(
        formatter.formatArenaReport({
          totalTeamScore: 420000,
          divisions: emptyDivisions,
          recommendations: [],
        }).classEstimate
      ).toContain('Class 5');

      expect(
        formatter.formatArenaReport({
          totalTeamScore: 280000,
          divisions: emptyDivisions,
          recommendations: [],
        }).classEstimate
      ).toContain('Class 4');

      expect(
        formatter.formatArenaReport({
          totalTeamScore: 120000,
          divisions: emptyDivisions,
          recommendations: [],
        }).classEstimate
      ).toContain('Class 1');
    });
  });
});
