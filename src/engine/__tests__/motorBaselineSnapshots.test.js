import { beforeAll, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import {
  buildRealTestInventory,
  pickRepresentativeUma,
} from './testInventoryFixture';

const SCENARIOS = [
  'scenario_grandmasters',
  'scenario_grand_live',
  'scenario_mnt',
  'scenario_unity_cup',
  'scenario_ura',
];
const DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];
const STYLES = ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'];

describe('Fase 0 — Rede de segurança: caracterização do motor v1 (26 Umas, 199 cartas)', () => {
  let repo;
  let engine;
  let inventory;

  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
    inventory = buildRealTestInventory(repo);
  });

  it('caracteriza decks recomendados para 5 cenários × 4 distâncias × 4 estilos', () => {
    const matrix = {};

    for (const scenarioId of SCENARIOS) {
      matrix[scenarioId] = {};
      for (const distance of DISTANCES) {
        matrix[scenarioId][distance] = {};
        for (const style of STYLES) {
          const repUma = pickRepresentativeUma(
            repo,
            inventory.ownedUmas,
            distance,
            style
          );
          const bundle = engine.generateBestDecks(
            inventory,
            repUma.umaId,
            scenarioId,
            distance,
            style,
            'Turf',
            'career'
          );

          const primary = bundle.primaryDeck;
          expect(primary).toBeTruthy();
          expect(primary.recommendedDeck).toHaveLength(6);

          matrix[scenarioId][distance][style] = {
            umaId: repUma.umaId,
            strategyId: primary.id,
            deckScore: primary.deckScore,
            trainingScore: primary.trainingScore,
            skillSynergyScore: primary.skillSynergyScore,
            cards: primary.recommendedDeck.map((c) => ({
              cardId: c.cardId,
              cardType: c.cardType,
              isRental: Boolean(c.isRental),
            })),
          };
        }
      }
    }

    expect(matrix).toMatchSnapshot();
  }, 15000);

  it('caracteriza otimização do Team Trials (scenario_grandmasters e scenario_ura)', () => {
    const summaries = {};
    for (const scenarioId of ['scenario_grandmasters', 'scenario_ura']) {
      const team = engine.optimizeTeamTrials(inventory, scenarioId);
      expect(team.totalTeamScore).toBeGreaterThan(0);

      const divisionsSnapshot = {};
      for (const [divKey, slots] of Object.entries(team.divisions || {})) {
        divisionsSnapshot[divKey] = slots.map((slot) => ({
          umaId: slot.umaInstance?.umaId,
          assignedStyle: slot.assignedStyle,
          suitabilityScore: slot.suitabilityScore,
          deckScore: slot.deckScore,
          cards: (slot.recommendedDeck || []).map((c) => c.cardId),
        }));
      }

      summaries[scenarioId] = {
        totalTeamScore: team.totalTeamScore,
        divisions: divisionsSnapshot,
      };
    }

    expect(summaries).toMatchSnapshot();
  }, 15000);

  it('respeita orçamento de desempenho (< 1000ms para generateBestDecks + generateMetaReferenceDeck)', () => {
    const umaId = inventory.ownedUmas[0].umaId;
    const t0 = performance.now();
    const bundle = engine.generateBestDecks(
      inventory,
      umaId,
      'scenario_grandmasters',
      'Medium',
      'PaceChaser',
      'Turf',
      'career'
    );
    const meta = engine.generateMetaReferenceDeck(
      umaId,
      'scenario_grandmasters',
      'Medium',
      'PaceChaser',
      'Turf',
      'career',
      inventory.ownedCards
    );
    const elapsedMs = performance.now() - t0;

    expect(bundle.decks.length).toBeGreaterThan(0);
    expect(meta?.cards?.length).toBe(6);
    expect(elapsedMs).toBeLessThan(1000);
  });
});
