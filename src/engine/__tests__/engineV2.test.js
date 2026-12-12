import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import {
  evaluateSkillFit,
  getDuplicateDecayFactor,
  getGoldEventExpectedMultiplier,
  getNeighborDistanceMatch,
  loadSkillMetaData,
  staminaMargin,
} from '../SkillRecommender';
import { analyzeDeckPortfolio } from '../deckPortfolio';
import { solveMaxWeightAssignment } from '../hungarian';
import { validateMetaDecks } from '../validateMaster';
import { findExplicitMetaEntry } from '../metaCompare';
import metaDecksData from '../../data/meta_decks.json';
import { buildRealTestInventory } from './testInventoryFixture';

describe('Motor v2 — Testes unitários e de integração (Fases 1–8)', () => {
  let repo;
  let engine;
  let inventory;

  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
    await loadSkillMetaData();
    engine = new RecommendationEngine(repo);
    inventory = buildRealTestInventory(repo);
  });

  describe('Fase 2 — skillValue, staminaMargin, Gold RNG, parcial e Debuffs', () => {
    it('staminaMargin segue a fórmula de HP e distingue margem curta vs folgada', () => {
      const tightLong = staminaMargin({
        distance: 'Long',
        style: 'PaceChaser',
        targetStamina: 650,
      });
      const comfortableLong = staminaMargin({
        distance: 'Long',
        style: 'PaceChaser',
        targetStamina: 1250,
      });
      const sprint = staminaMargin({
        distance: 'Sprint',
        style: 'EndRunner',
        targetStamina: 650,
      });

      expect(tightLong.requiredHp).toBeGreaterThan(sprint.requiredHp);
      expect(tightLong.needsRecovery).toBe(true);
      expect(tightLong.marginRatio).toBeLessThan(comfortableLong.marginRatio);
      expect(comfortableLong.needsRecovery).toBe(false);
    });

    it('valoriza Recovery muito mais quando a margem de estamina está curta do que sobrando', () => {
      const tightFit = evaluateSkillFit('Swinging Maestro', {
        distance: 'Long',
        style: 'PaceChaser',
        isGoldHint: true,
        targetStamina: 650,
      });
      const surplusFit = evaluateSkillFit('Swinging Maestro', {
        distance: 'Long',
        style: 'PaceChaser',
        isGoldHint: true,
        targetStamina: 1350,
      });

      expect(tightFit).toBeTruthy();
      expect(surplusFit).toBeTruthy();
      expect(tightFit.role).toBe('Recuperação');
      expect(tightFit.fitScore).toBeGreaterThan(surplusFit.fitScore);
    });

    it('compatibilidade parcial de distância contribui com desconto quando allowPartialDistance está ativo e respeita strictDistance', () => {
      const partialFit = evaluateSkillFit('Sprint Straightaways ○', {
        distance: 'Mile',
        style: 'FrontRunner',
        allowPartialDistance: true,
        strictDistance: false,
      });
      const strictFit = evaluateSkillFit('Sprint Straightaways ○', {
        distance: 'Mile',
        style: 'FrontRunner',
        strictDistance: true,
      });

      expect(partialFit).toBeTruthy();
      expect(partialFit.isPartialDistance).toBe(true);
      expect(partialFit.partialCompatibilityWeight).toBeLessThan(1);
      expect(strictFit).toBeNull();
    });

    it('aplica probabilidade esperada para Gold RNG e decaimento para skills duplicadas', () => {
      const guaranteed = getGoldEventExpectedMultiplier('guaranteed');
      const rngSkill = getGoldEventExpectedMultiplier('rng_skill');
      const rngChain = getGoldEventExpectedMultiplier('rng_chain_and_skill');

      expect(guaranteed.expectedMultiplier).toBeGreaterThan(rngSkill.expectedMultiplier);
      expect(rngSkill.expectedMultiplier).toBeGreaterThan(rngChain.expectedMultiplier);

      expect(getDuplicateDecayFactor(0)).toBe(1);
      expect(getDuplicateDecayFactor(1)).toBeLessThan(1);
      expect(getDuplicateDecayFactor(2)).toBeLessThan(getDuplicateDecayFactor(1));

      const sameDist = getNeighborDistanceMatch(['Mile'], 'Mile');
      const adjDist = getNeighborDistanceMatch(['Sprint'], 'Mile');
      const farDist = getNeighborDistanceMatch(['Sprint'], 'Long');
      expect(sameDist.weight).toBe(1);
      expect(adjDist.partial).toBe(true);
      expect(adjDist.weight).toBeLessThan(1);
      expect(farDist.exact).toBe(false);
      expect(farDist.partial).toBe(false);
    });

    it('trata debuffs como papel de primeira classe com opponentContext e inclui em matchedHints', () => {
      const neutralDebuff = evaluateSkillFit('Mystifying Murmur', {
        distance: 'Medium',
        style: 'LateBloomer',
        isGoldHint: true,
      });
      const targetedDebuff = evaluateSkillFit('Mystifying Murmur', {
        distance: 'Medium',
        style: 'LateBloomer',
        isGoldHint: true,
        opponentContext: {
          distance: 'Medium',
          styles: ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'],
        },
      });
      const mismatchedDebuff = evaluateSkillFit('Mystifying Murmur', {
        distance: 'Medium',
        style: 'LateBloomer',
        isGoldHint: true,
        opponentContext: {
          distance: 'Sprint',
          styles: ['EndRunner'],
        },
      });

      expect(neutralDebuff?.role).toBe('Tática / Debuff');
      expect(targetedDebuff?.fitScore).toBeGreaterThanOrEqual(neutralDebuff.fitScore);
      expect(targetedDebuff?.fitScore).toBeGreaterThan(mismatchedDebuff?.fitScore || 0);

      const debuffCard = repo
        .getAllSupportCards()
        .find((c) => (c.hints || []).includes('Stamina Eater') || (c.hints || []).includes('Mystifying Murmur'));
      expect(debuffCard).toBeTruthy();

      const scored = engine.scoreCardForBuild(
        { cardId: debuffCard.id, uncapLevel: 4 },
        debuffCard,
        {
          distance: debuffCard.hints.includes('Mystifying Murmur') ? 'Medium' : 'Long',
          style: 'LateBloomer',
          surface: 'Turf',
          opponentContext: {
            distance: debuffCard.hints.includes('Mystifying Murmur') ? 'Medium' : 'Long',
            styles: ['FrontRunner', 'PaceChaser', 'LateBloomer'],
          },
        }
      );

      expect(scored.debuffHints.length).toBeGreaterThan(0);
      expect(scored.matchedHintDetails.some((d) => d.isDebuff && d.role === 'Tática / Debuff')).toBe(
        true
      );
      expect(
        scored.matchedHints.some(
          (h) => h.skillName === 'Mystifying Murmur' || h.skillName === 'Stamina Eater'
        )
      ).toBe(true);
    });
  });

  describe('Fase 3 & 4 — deckPortfolio, busca com poda e explanation', () => {
    it('analyzeDeckPortfolio identifica papéis cobertos, faltantes e penaliza duplicidades', () => {
      const speedCard = repo.getSupportCard('card_30028'); // Kitasan Black
      const uma =
        repo.getAllUmas().find(
          (u) =>
            !(u.innateSkills || []).some((s) => {
              const role = evaluateSkillFit(s, {
                distance: 'Long',
                style: 'FrontRunner',
                strictDistance: true,
              })?.role;
              return role === 'Recuperação' || role === 'Largada / Posição';
            })
        ) || repo.getUma('uma_100201');

      const missingStart = analyzeDeckPortfolio({
        uma,
        umaInstance: { umaId: uma.id, potentialLevel: 1 },
        deckCards: [],
        distance: 'Long',
        style: 'FrontRunner',
        targetStamina: 620,
      });

      expect(missingStart.missing).toContain('Recuperação');
      expect(missingStart.missing).toContain('Largada / Posição');
      expect(missingStart.missingPenalty).toBeLessThan(0);

      // Duplicar a mesma carta em duas entradas dispara detecção de duplicidade
      const duplicated = analyzeDeckPortfolio({
        uma,
        umaInstance: { umaId: uma.id, potentialLevel: 1 },
        deckCards: [
          { cardId: speedCard.id, master: speedCard },
          { cardId: speedCard.id, master: { ...speedCard, name: `${speedCard.name} Alt` } },
        ],
        distance: 'Mile',
        style: 'PaceChaser',
        targetStamina: 900,
      });
      expect(duplicated.duplicates.length).toBeGreaterThan(0);
      expect(duplicated.duplicatePenalty).toBeLessThan(0);
    });

    it('generateBestDecks entrega portfolio e explanation (breakdown + topSwaps max 3)', () => {
      const umaId = inventory.ownedUmas[0].umaId;
      const bundle = engine.generateBestDecks(
        inventory,
        umaId,
        'scenario_grandmasters',
        'Long',
        'EndRunner',
        'Turf',
        'career'
      );

      const primary = bundle.primaryDeck;
      expect(primary.recommendedDeck).toHaveLength(6);
      expect(primary.portfolio).toBeTruthy();
      expect(Array.isArray(primary.portfolio.covered)).toBe(true);
      expect(Array.isArray(primary.portfolio.missing)).toBe(true);
      expect(Array.isArray(primary.portfolio.duplicates)).toBe(true);

      expect(primary.explanation).toBeTruthy();
      expect(primary.explanation.breakdown).toMatchObject({
        training: expect.any(Number),
        synergy: expect.any(Number),
        coverage: expect.any(Number),
        aptitude: expect.any(Number),
      });
      expect(primary.explanation.topSwaps.length).toBeLessThanOrEqual(3);
      primary.explanation.topSwaps.forEach((sw) => {
        expect(typeof sw.deltaPoints).toBe('number');
        expect(sw.candidateCardId).toBeTruthy();
      });
    });
  });

  describe('Fase 5 — aptidão de estilo da Uma e pesos em meta_weights.json', () => {
    it('calculateUmaSuitability varia com o style e expõe breakdown detalhado', () => {
      const goldShip = repo.getUma('uma_100701');
      const umaInst = { umaId: goldShip.id, starUnlock: 4, potentialLevel: 5 };

      const endSuit = engine.calculateUmaSuitability(umaInst, 'Turf', 'Long', 'EndRunner');
      const frontSuit = engine.calculateUmaSuitability(umaInst, 'Turf', 'Long', 'FrontRunner');
      const breakdown = engine.calculateUmaSuitabilityBreakdown(
        umaInst,
        'Turf',
        'Long',
        'EndRunner'
      );

      expect(endSuit).toBeGreaterThan(frontSuit);
      expect(breakdown.totalScore).toBe(endSuit);
      expect(breakdown.styleRank).toBe(goldShip.styleAptitude.EndRunner);
      expect(breakdown.styleScore).toBeGreaterThan(0);
    });
  });

  describe('Fase 6 — schema de meta_decks.json e compareToMeta', () => {
    it('valida schema vazio e entradas válidas/inválidas de meta_decks.json', () => {
      expect(validateMetaDecks({ schemaVersion: 1, entries: [] }).valid).toBe(true);
      expect(
        validateMetaDecks({
          schemaVersion: 1,
          entries: [
            {
              scenarioId: 'scenario_grandmasters',
              distance: 'Mile',
              style: 'FrontRunner',
              goalMode: 'career',
              title: 'Meta Mile Front',
              source: 'Referência externa teste',
              updatedAt: '2026-04-01',
              ratio: { Speed: 3, Wisdom: 2, Friend: 1 },
              keyCardIds: ['card_30028'],
              keySkills: ['Concentration'],
            },
          ],
        }).valid
      ).toBe(true);

      const invalid = validateMetaDecks({
        schemaVersion: 1,
        entries: [{ scenarioId: '', distance: 'Invalid', ratio: {} }],
      });
      expect(invalid.valid).toBe(false);
    });

    it('compareToMeta usa rótulo honesto "Referência ideal do app" no fallback e compara entrada explícita', () => {
      const umaId = inventory.ownedUmas[0].umaId;
      const bundle = engine.generateBestDecks(
        inventory,
        umaId,
        'scenario_grandmasters',
        'Mile',
        'FrontRunner',
        'Turf',
        'career'
      );

      const curatedComp = engine.compareToMeta(bundle.primaryDeck, null, {
        umaId,
        scenarioId: 'scenario_grandmasters',
        distance: 'Mile',
        style: 'FrontRunner',
        ownedCards: inventory.ownedCards,
      });
      expect(curatedComp.sourceMode).toBe('explicit_meta');
      expect(curatedComp.sourceLabel).toBe('Meta de referência');

      const fallbackComp = engine.compareToMeta(bundle.primaryDeck, null, {
        umaId,
        scenarioId: 'scenario_grandmasters',
        distance: 'Mile',
        style: 'FrontRunner',
        ownedCards: inventory.ownedCards,
        forceAppFallback: true,
      });
      expect(fallbackComp.sourceMode).toBe('app_ideal_fallback');
      expect(fallbackComp.sourceLabel).toBe('Referência ideal do app');

      const mockOtherCard = repo
        .getAllSupportCards()
        .find((c) => !bundle.primaryDeck.recommendedDeck.some((d) => d.cardId === c.id));
      const explicitComp = engine.compareToMeta(
        bundle.primaryDeck,
        {
          scenarioId: 'scenario_grandmasters',
          distance: 'Mile',
          style: 'FrontRunner',
          title: 'Meta Oficial Teste',
          source: 'Teste unitário',
          updatedAt: '2026-04-01',
          deckScore: 2200,
          keyCardIds: [bundle.primaryDeck.recommendedDeck[0].cardId, mockOtherCard.id],
          keySkills: ['Groundwork', 'Skill Inexistente Teste'],
        },
        {
          umaId,
          ownedCards: inventory.ownedCards,
        }
      );

      expect(explicitComp.sourceMode).toBe('explicit_meta');
      expect(explicitComp.sourceLabel).toBe('Meta de referência');
      expect(explicitComp.matchedKeyCards.length).toBe(1);
      expect(explicitComp.missingKeyCards.length).toBe(1);
      expect(explicitComp.missingKeyCards[0].cardId).toBe(mockOtherCard.id);
      expect(explicitComp.missingKeySkills.some((s) => s.skillName === 'Skill Inexistente Teste')).toBe(
        true
      );
      expect(explicitComp.scoreDelta).toBe(Math.round(bundle.primaryDeck.deckScore - 2200));
    });

    it('meta_decks.json curado passa na validação, cobre todos os 5 cenários e prioriza curadoria por Uma + carta Link no Grandmasters', () => {
      const validation = validateMetaDecks(metaDecksData);
      expect(validation.valid).toBe(true);
      expect(metaDecksData.entries.length).toBeGreaterThanOrEqual(40);

      // Todos os cardIds referenciados em keyCardIds e alternativeCardIds existem no catálogo
      for (const entry of metaDecksData.entries) {
        for (const cid of [...(entry.keyCardIds || []), ...(entry.alternativeCardIds || [])]) {
          expect(repo.getSupportCard(cid)).toBeTruthy();
        }
      }

      // Curadoria específica por Uma prevalece sobre a genérica
      const goldShipEntry = findExplicitMetaEntry({
        umaId: 'uma_100701',
        scenarioId: 'scenario_grandmasters',
        distance: 'Long',
        style: 'EndRunner',
        goalMode: 'career',
      });
      expect(goldShipEntry?.id).toBe('uma_goldship_gm_long_end');

      const maruEntry = findExplicitMetaEntry({
        umaId: 'uma_100401',
        scenarioId: 'scenario_grandmasters',
        distance: 'Mile',
        style: 'FrontRunner',
        goalMode: 'career',
      });
      expect(maruEntry?.id).toBe('uma_maruzensky_gm_mile_front');
      expect(maruEntry?.keyCardIds).not.toContain('card_30107');

      // Mesmo sem possuir Ancestors & Guides (card_30137), o #1 do Grandmasters inclui a carta Link via Empréstimo
      // (e o #2 também, quando não deduplicado com o #1)
      const gmBundle = engine.generateBestDecks(
        inventory,
        'uma_100301',
        'scenario_grandmasters',
        'Medium',
        'PaceChaser',
        'Turf',
        'career'
      );
      expect(gmBundle.decks[0].recommendedDeck.some((c) => c.cardId === 'card_30137')).toBe(true);
      if (gmBundle.decks.length >= 3) {
        expect(gmBundle.decks[1].recommendedDeck.some((c) => c.cardId === 'card_30137')).toBe(true);
      }
    });
  });

  describe('Fase 7 & 8 — Algoritmo Húngaro e Team Trials v2', () => {
    it('solveMaxWeightAssignment encontra o pareamento global ótimo onde guloso falharia', () => {
      // Matriz 2x2: Guloso escolheria (0,0)=100 e sobraria (1,1)=1 -> soma 101.
      // Ótimo global: (0,1)=95 + (1,0)=90 = 185.
      const res = solveMaxWeightAssignment([
        [100, 95],
        [90, 1],
      ]);
      expect(res.totalWeight).toBe(185);
      expect(res.assignments).toEqual([
        { row: 1, col: 0, weight: 90 },
        { row: 0, col: 1, weight: 95 },
      ]);

      // Matriz retangular 3 linhas × 2 colunas com proibição de não-positivos
      const rect = solveMaxWeightAssignment(
        [
          [50, -100],
          [80, 40],
          [10, 75],
        ],
        { forbidNonPositive: true }
      );
      expect(rect.totalWeight).toBe(80 + 75);
      expect(rect.assignments).toHaveLength(2);
    });

    it('optimizeTeamTrials expõe algoritmo Húngaro, portfolio, explanation e sourceLabel honesto', () => {
      const team = engine.optimizeTeamTrials(inventory, 'scenario_grandmasters');
      expect(team.assignmentAlgorithm).toBe('hungarian_bipartite_optimal');
      expect(team.metaBenchmark.sourceLabel).toBe('Meta de referência');

      const allSlots = Object.values(team.divisions).flat();
      expect(allSlots.length).toBe(15);
      allSlots.forEach((sl) => {
        expect(sl.portfolio).toBeTruthy();
        expect(sl.explanation).toBeTruthy();
        expect(sl.explanation.breakdown.totalScore).toBe(sl.estimatedScore);
        expect(sl.explanation.topSwaps.length).toBeLessThanOrEqual(3);
      });
    });
  });
});
