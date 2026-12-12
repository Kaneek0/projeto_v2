import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { loadSkillMetaData } from '../SkillRecommender';
import { analyzeDeckPortfolio } from '../deckPortfolio';
import {
  buildTeamTrialsWorkerPayload,
  executeTeamTrialsJob,
  optimizeTeamTrialsAsync,
} from '../teamTrialsRunner';
import { buildRealTestInventory, pickRepresentativeUma } from './testInventoryFixture';

const SCENARIOS = [
  'scenario_grandmasters',
  'scenario_grand_live',
  'scenario_mnt',
  'scenario_unity_cup',
  'scenario_ura',
];
const DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];
const STYLES = ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'];

describe('Consistência do meta, Worker do Team Trials e Penalidade de duplicatas', () => {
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

  it('invariante nas 80 builds (5×4×4): referência MLB >= deck do usuário, scoreDelta <= 0 e metaPercent < 100 quando há cartas ausentes', () => {
    const penalties = [];

    for (const scenarioId of SCENARIOS) {
      for (const distance of DISTANCES) {
        for (const style of STYLES) {
          const umaInst = pickRepresentativeUma(repo, inventory.ownedUmas, distance, style);
          const bundle = engine.generateBestDecks(
            inventory,
            umaInst.umaId,
            scenarioId,
            distance,
            style,
            'Turf',
            'career'
          );
          const userDeck = bundle.primaryDeck;
          const refDeck = engine.generateMetaReferenceDeck(
            umaInst.umaId,
            scenarioId,
            distance,
            style,
            'Turf',
            'career',
            inventory.ownedCards,
            { umaInstance: umaInst }
          );

          expect(refDeck).toBeTruthy();
          expect(refDeck.deckScore).toBeGreaterThanOrEqual(userDeck.deckScore - 1);

          const comp = engine.compareToMeta(userDeck, refDeck, {
            umaId: umaInst.umaId,
            umaInstance: umaInst,
            scenarioId,
            distance,
            style,
            surface: 'Turf',
            goalMode: 'career',
            ownedCards: inventory.ownedCards,
            forceAppFallback: true,
          });

          expect(comp.sourceMode).toBe('app_ideal_fallback');
          expect(comp.scoreDelta).toBeLessThanOrEqual(0);
          if (comp.missingKeyCards.length > 0) {
            expect(comp.metaPercent).toBeLessThan(100);
          }

          penalties.push(userDeck.portfolio.duplicatePenalty);
        }
      }
    }

    // A penalidade de duplicatas deve discriminar decks (variar entre builds)
    const distinctPenalties = new Set(penalties);
    expect(distinctPenalties.size).toBeGreaterThanOrEqual(5);
  }, 45000);

  it('compareToMeta recalcula a referência como o próprio deck e avisa no console se fallback for superado', () => {
    const umaInst = inventory.ownedUmas[0];
    const bundle = engine.generateBestDecks(
      inventory,
      umaInst.umaId,
      'scenario_grandmasters',
      'Mile',
      'FrontRunner',
      'Turf',
      'career'
    );
    const userDeck = bundle.primaryDeck;
    const staleLowerRef = {
      id: 'stale_ref',
      title: 'Referência desatualizada',
      sourceMode: 'app_ideal_fallback',
      ratioSummary: '3 Speed · 2 Wisdom · 1 Friend',
      deckScore: userDeck.deckScore - 120,
      cards: [{ cardId: 'card_99999' }],
      portfolio: { covered: ['Velocidade', 'Aceleração'] },
      harmonySummary: { compatibleGolds: [] },
    };

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const comp = engine.compareToMeta(userDeck, staleLowerRef, {
        umaId: umaInst.umaId,
        umaInstance: umaInst,
        scenarioId: 'scenario_grandmasters',
        distance: 'Mile',
        style: 'FrontRunner',
        ownedCards: inventory.ownedCards,
        forceAppFallback: true,
      });

      expect(comp.sourceMode).toBe('app_ideal_fallback');
      expect(comp.referenceDeckScore).toBe(comp.userDeckScore);
      expect(comp.scoreDelta).toBe(0);
      expect(comp.metaPercent).toBe(100);
      expect(comp.missingKeyCards).toHaveLength(0);
      if (import.meta.env?.DEV) {
        expect(warnSpy).toHaveBeenCalled();
      }
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('duplicata branca tem penalidade menor que colisão Gold/Evolved e mantém aviso separado', () => {
    const speedCard = repo.getSupportCard('card_30028');
    const uma = repo.getUma(inventory.ownedUmas[0].umaId);

    // Duplicando Kitasan Black (mesma Gold em duas fontes): colisão Gold real
    const goldDup = analyzeDeckPortfolio({
      uma,
      umaInstance: { umaId: uma.id, potentialLevel: 1 },
      deckCards: [
        { cardId: speedCard.id, master: speedCard },
        { cardId: speedCard.id, master: { ...speedCard, name: `${speedCard.name} Cópia` } },
      ],
      distance: 'Mile',
      style: 'PaceChaser',
      targetStamina: 900,
    });

    // Duas cartas distintas apenas com hint branca em comum (sem 2+ fontes Gold)
    const twoWhiteOverlapCards = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SR' && (c.hints || []).includes('Corner Recovery ○'))
      .slice(0, 2);

    expect(twoWhiteOverlapCards.length).toBe(2);
    const whiteDup = analyzeDeckPortfolio({
      uma,
      umaInstance: { umaId: uma.id, potentialLevel: 1 },
      deckCards: twoWhiteOverlapCards.map((c) => ({ cardId: c.id, master: c })),
      distance: 'Medium',
      style: 'PaceChaser',
      targetStamina: 900,
    });

    const goldCollisionEntry = goldDup.duplicates.find((d) => d.isGoldCollision);
    expect(goldCollisionEntry).toBeTruthy();
    expect(whiteDup.duplicates.some((d) => d.isGoldCollision)).toBe(false);
    expect(Math.abs(whiteDup.duplicatePenalty)).toBeLessThan(Math.abs(goldDup.duplicatePenalty));
  });

  it('executor do Web Worker do Team Trials e fallback síncrono produzem resultado idêntico ao síncrono na fixture', async () => {
    const syncTeam = engine.optimizeTeamTrials(inventory, 'scenario_grandmasters');
    const payload = buildTeamTrialsWorkerPayload(repo, inventory, 'scenario_grandmasters', {});
    const workerExecTeam = await executeTeamTrialsJob(payload);
    const asyncFallback = await optimizeTeamTrialsAsync({
      repo,
      engine,
      inventory,
      scenarioId: 'scenario_grandmasters',
      styleOverrides: {},
    });

    const projectSummary = (team) => ({
      totalTeamScore: team.totalTeamScore,
      metaTotalScore: team.metaBenchmark?.metaTotalScore,
      divisions: Object.fromEntries(
        Object.entries(team.divisions || {}).map(([divKey, slots]) => [
          divKey,
          slots.map((sl) => ({
            umaId: sl.umaInstance?.umaId,
            style: sl.assignedStyle,
            estimatedScore: sl.estimatedScore,
            deckScore: sl.deckScore,
            cards: (sl.recommendedDeck || []).map((c) => c.cardId),
          })),
        ])
      ),
    });

    expect(projectSummary(workerExecTeam)).toEqual(projectSummary(syncTeam));
    expect(asyncFallback.mode).toBe('sync');
    expect(projectSummary(asyncFallback.arenaTeam)).toEqual(projectSummary(syncTeam));
  });
});
