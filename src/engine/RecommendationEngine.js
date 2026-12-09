import {
  calculateCardPowerScore,
  cardConflictsWithUsedChars,
  evaluateCardComplete,
  evaluateCardEventsAndEnergy,
  getCardPowerBreakdown,
  rankCardsByEventsAndCondition,
  scoreCardForBuild,
} from './cardScoring';
import {
  analyzeDeckHarmony,
  assembleDeckFromStrategy,
  generateBestDeck,
  generateBestDecks,
  generateMetaReferenceDeck,
} from './deckBuilder';
import { analyzeDeckPortfolio } from './deckPortfolio';
import { compareToMeta } from './metaCompare';
import {
  buildArenaGuideSlotForUma,
  buildTeamTrialsMetaBenchmark,
  optimizeTeamTrials,
} from './teamTrials';
import {
  calculateUmaSuitability,
  calculateUmaSuitabilityBreakdown,
} from './umaSuitability';
import { generateUpgradeGuide } from './upgradeGuide';

export { cardConflictsWithUsedChars, analyzeDeckPortfolio, compareToMeta };

export class RecommendationEngine {
  constructor(repo) {
    this.repo = repo;
  }

  getCardPowerBreakdown(cardInstance, distance, uma = null, options = {}) {
    return getCardPowerBreakdown.call(this, cardInstance, distance, uma, options);
  }

  calculateCardPowerScore(cardInstance, distance, uma = null, options = {}) {
    return calculateCardPowerScore.call(this, cardInstance, distance, uma, options);
  }

  evaluateCardEventsAndEnergy(master, uncapLevel = 4, options = {}) {
    return evaluateCardEventsAndEnergy.call(this, master, uncapLevel, options);
  }

  evaluateCardComplete(cardInstance, options = {}) {
    return evaluateCardComplete.call(this, cardInstance, options);
  }

  rankCardsByEventsAndCondition(params) {
    return rankCardsByEventsAndCondition.call(this, params);
  }

  scoreCardForBuild(cardInstance, master, context) {
    return scoreCardForBuild.call(this, cardInstance, master, context);
  }

  assembleDeckFromStrategy(params) {
    return assembleDeckFromStrategy.call(this, params);
  }

  analyzeDeckHarmony(params) {
    return analyzeDeckHarmony.call(this, params);
  }

  analyzeDeckPortfolio(params) {
    return analyzeDeckPortfolio(params);
  }

  compareToMeta(deck, explicitMetaOrContext = null, options = {}) {
    return compareToMeta.call(this, deck, explicitMetaOrContext, options);
  }

  generateBestDecks(...args) {
    return generateBestDecks.call(this, ...args);
  }

  generateBestDeck(...args) {
    return generateBestDeck.call(this, ...args);
  }

  generateMetaReferenceDeck(...args) {
    return generateMetaReferenceDeck.call(this, ...args);
  }

  calculateUmaSuitability(umaInstance, surface, distance, styleOrOptions = null) {
    return calculateUmaSuitability.call(this, umaInstance, surface, distance, styleOrOptions);
  }

  calculateUmaSuitabilityBreakdown(umaInstance, surface, distance, styleOrOptions = null) {
    return calculateUmaSuitabilityBreakdown.call(
      this,
      umaInstance,
      surface,
      distance,
      styleOrOptions
    );
  }

  optimizeTeamTrials(inventory, scenarioId = 'scenario_grandmasters', styleOverrides = {}) {
    return optimizeTeamTrials.call(this, inventory, scenarioId, styleOverrides);
  }

  buildTeamTrialsMetaBenchmark(params) {
    return buildTeamTrialsMetaBenchmark.call(this, params);
  }

  buildArenaGuideSlotForUma(...args) {
    return buildArenaGuideSlotForUma.call(this, ...args);
  }

  generateUpgradeGuide(inventory, arenaTeam = null, scenarioId = 'scenario_grandmasters') {
    return generateUpgradeGuide.call(this, inventory, arenaTeam, scenarioId);
  }
}
