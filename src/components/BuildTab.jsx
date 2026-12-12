import React, { useState, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import metaWeights from '../data/meta_weights.json';
import { getRatioPresetsForScenario } from '../data/deckRatios';
import { recommendSkillsForBuild } from '../engine/SkillRecommender';
import { cardConflictsWithUsedChars, getUmaCharacterKey } from '../engine/cardScoring';
import { findExplicitMetaEntry } from '../engine/metaCompare';
import UmaMoeParentsPanel from './UmaMoeParentsPanel';
import { Panel, Button, SakuraPetals, Tabs } from './ui';
import BuildConfigSidebar from './build/BuildConfigSidebar';
import BuildHeroSummary from './build/BuildHeroSummary';
import BuildDeckWorkspace from './build/BuildDeckWorkspace';
import BuildSkillsWorkspace from './build/BuildSkillsWorkspace';
import BuildUmaWorkspace from './build/BuildUmaWorkspace';

const EMPTY_SLOTS = {};

const VERDICT_STYLES = {
  excellent: {
    box: 'bg-turf-bg border-turf',
    badge: 'bg-turf-solid text-turf-on',
    text: 'text-turf',
    label: 'EXCELENTE',
  },
  good: {
    box: 'bg-sky-bg border-sky',
    badge: 'bg-sky-solid text-sky-on',
    text: 'text-sky',
    label: 'BOA',
  },
  caution: {
    box: 'bg-gold-bg border-gold-solid',
    badge: 'bg-gold-solid text-gold-on',
    text: 'text-gold-text',
    label: 'ATENÇÃO',
  },
  bad: {
    box: 'bg-sakura-bg border-sakura',
    badge: 'bg-sakura-solid text-sakura-on',
    text: 'text-sakura',
    label: 'NÃO RECOMENDADA',
  },
};

export default function BuildTab({
  repo,
  engine,
  analyzeUmaForRace,
  ownedUmas,
  ownedCards,
  ownedParents = [],
  allMasterUmas,
  allScenarios,
  buildParams,
  setBuildParams,
  buildDetailTab,
  setBuildDetailTab,
  selectedDeckIndex,
  setSelectedDeckIndex,
  skillRoleFilter,
  setSkillRoleFilter,
  handleSelectBuildUma,
}) {
  const [expandedSwapSlot, setExpandedSwapSlot] = useState(null);

  const ownedUmaMap = useMemo(() => new Map(ownedUmas.map((u) => [u.umaId, u])), [ownedUmas]);
  const dropdownPool = useMemo(
    () =>
      buildParams.sourceMode === 'all' || ownedUmas.length === 0
        ? allMasterUmas.map(
            (u) =>
              ownedUmaMap.get(u.id) || {
                umaId: u.id,
                starUnlock: u.baseRarity || 3,
                potentialLevel: 5,
              }
          )
        : ownedUmas,
    [buildParams.sourceMode, ownedUmas, allMasterUmas, ownedUmaMap]
  );

  const activeUmaId = dropdownPool.some((u) => u.umaId === buildParams.umaId)
    ? buildParams.umaId
    : dropdownPool[0]?.umaId;
  const targetMaster = repo.getUma(activeUmaId);
  const targetOwned = ownedUmaMap.get(activeUmaId);
  const effectiveInstance = useMemo(
    () =>
      targetOwned || {
        umaId: activeUmaId,
        starUnlock: targetMaster?.baseRarity || 3,
        potentialLevel: 5,
      },
    [targetOwned, activeUmaId, targetMaster?.baseRarity]
  );

  const effectiveInventory = useMemo(
    () => ({
      ownedUmas: targetOwned ? ownedUmas : [...ownedUmas, effectiveInstance],
      ownedCards,
      ownedParents,
    }),
    [targetOwned, ownedUmas, effectiveInstance, ownedCards, ownedParents]
  );

  const strategyDefs = useMemo(
    () => [
      { id: 'FrontRunner', label: 'Front Runner', jp: 'Nigiri' },
      { id: 'PaceChaser', label: 'Pace Chaser', jp: 'Senko' },
      { id: 'LateBloomer', label: 'Late Surger', jp: 'Sashi' },
      { id: 'EndRunner', label: 'End Closer', jp: 'Oikomi' },
    ],
    []
  );

  const activeReport =
    strategyDefs.find((s) => s.id === buildParams.style) || strategyDefs[0] || null;

  const normalizedDetailTab =
    buildDetailTab === 'skills' ||
    buildDetailTab === 'parents' ||
    buildDetailTab === 'uma'
      ? buildDetailTab
      : 'deck';

  const activeAnalysis = useMemo(
    () =>
      targetMaster
        ? analyzeUmaForRace({
            uma: targetMaster,
            umaInstance: effectiveInstance,
            surface: buildParams.surface,
            distance: buildParams.distance,
            style: buildParams.style,
          })
        : null,
    [
      targetMaster,
      analyzeUmaForRace,
      effectiveInstance,
      buildParams.surface,
      buildParams.distance,
      buildParams.style,
    ]
  );

  const activeBuildBundle = useMemo(
    () =>
      targetMaster && activeUmaId
        ? engine.generateBestDecks(
            effectiveInventory,
            activeUmaId,
            buildParams.scenarioId,
            buildParams.distance,
            buildParams.style,
            buildParams.surface,
            buildParams.goalMode || 'career'
          )
        : null,
    [
      targetMaster,
      activeUmaId,
      engine,
      effectiveInventory,
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
    ]
  );

  // Only compute all 4 strategy decks when the Diagnóstico da Uma sub-tab is open (B1)
  const strategyReports = useMemo(() => {
    if (!targetMaster || normalizedDetailTab !== 'uma') return [];
    return strategyDefs.map((st) => {
      if (st.id === buildParams.style && activeAnalysis && activeBuildBundle) {
        return {
          ...st,
          styleRank: targetMaster.styleAptitude?.[st.id] || 'G',
          analysis: activeAnalysis,
          buildBundle: activeBuildBundle,
          primaryDeck: activeBuildBundle.primaryDeck,
        };
      }
      const analysis = analyzeUmaForRace({
        uma: targetMaster,
        umaInstance: effectiveInstance,
        surface: buildParams.surface,
        distance: buildParams.distance,
        style: st.id,
      });
      const buildBundle = engine.generateBestDecks(
        effectiveInventory,
        activeUmaId,
        buildParams.scenarioId,
        buildParams.distance,
        st.id,
        buildParams.surface,
        buildParams.goalMode || 'career'
      );
      return {
        ...st,
        styleRank: targetMaster.styleAptitude?.[st.id] || 'G',
        analysis,
        buildBundle,
        primaryDeck: buildBundle.primaryDeck,
      };
    });
  }, [
    targetMaster,
    normalizedDetailTab,
    strategyDefs,
    buildParams.style,
    buildParams.surface,
    buildParams.distance,
    buildParams.scenarioId,
    buildParams.goalMode,
    activeAnalysis,
    activeBuildBundle,
    analyzeUmaForRace,
    effectiveInstance,
    engine,
    effectiveInventory,
    activeUmaId,
  ]);

  const decks = activeBuildBundle?.decks || [];
  const activeDeck = decks[selectedDeckIndex] || decks[0] || null;
  const activeScenario = repo.getScenario(buildParams.scenarioId);
  const scenarioLinkMaster = activeScenario?.linkCardId
    ? repo.getSupportCard(activeScenario.linkCardId)
    : null;
  const metaReferenceDeck = useMemo(
    () =>
      targetMaster && activeUmaId
        ? engine.generateMetaReferenceDeck(
            activeUmaId,
            buildParams.scenarioId,
            buildParams.distance,
            buildParams.style,
            buildParams.surface,
            buildParams.goalMode || 'career',
            ownedCards,
            { umaInstance: effectiveInstance }
          )
        : null,
    [
      targetMaster,
      activeUmaId,
      engine,
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      ownedCards,
      effectiveInstance,
    ]
  );

  const buildContextKey = `${activeUmaId || ''}|${buildParams.scenarioId}|${buildParams.surface}|${buildParams.distance}|${buildParams.style}|${buildParams.goalMode || 'career'}`;
  const [workspaceState, setWorkspaceState] = useState({
    key: '',
    mode: 'empty',
    revealedOptions: [],
    selectedPresetId: null,
    manualSlots: {},
  });
  const activeWorkspace =
    workspaceState.key === buildContextKey
      ? workspaceState
      : {
          key: buildContextKey,
          mode: 'empty',
          revealedOptions: [],
          selectedPresetId: null,
          manualSlots: {},
        };
  const isManualMode = activeWorkspace.mode !== 'recommended';
  const selectedPresetId = activeWorkspace.selectedPresetId || null;
  const deckContextKey = `${buildContextKey}|${selectedPresetId || selectedDeckIndex}`;
  const scenarioRatioPresets = useMemo(
    () => getRatioPresetsForScenario(buildParams.scenarioId),
    [buildParams.scenarioId]
  );
  const selectedRatioPreset = useMemo(
    () => scenarioRatioPresets.find((p) => p.id === selectedPresetId) || null,
    [scenarioRatioPresets, selectedPresetId]
  );

  const explicitMetaGuideEntry = useMemo(
    () =>
      findExplicitMetaEntry({
        scenarioId: buildParams.scenarioId,
        distance: buildParams.distance,
        style: buildParams.style,
        goalMode: buildParams.goalMode || 'career',
        umaId: activeUmaId,
      }),
    [
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style,
      buildParams.goalMode,
      activeUmaId,
    ]
  );

  const customPresetDeck = useMemo(() => {
    if (!selectedRatioPreset || !targetMaster || !activeScenario) return null;
    const scoredUserCards = (ownedCards || [])
      .map((oc) => {
        const m = repo.getSupportCard(oc.cardId);
        if (!m) return null;
        return engine.scoreCardForBuild(oc, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          scenarioId: buildParams.scenarioId,
        });
      })
      .filter(Boolean);
    return engine.assembleDeckFromStrategy({
      id: selectedRatioPreset.id,
      title: `Estrutura ${selectedRatioPreset.label}`,
      badge: selectedRatioPreset.tag,
      description: `Build montada com a proporção ${selectedRatioPreset.label} para ${activeScenario.name}.`,
      scoredUserCards,
      ratio: selectedRatioPreset.ratio,
      scenario: activeScenario,
      uma: targetMaster,
      umaInstance: effectiveInstance,
      distance: buildParams.distance,
      style: buildParams.style,
      surface: buildParams.surface,
      rentalMode: selectedRatioPreset.rentalMode || 'auto',
      prioritizeSkills: false,
      inventory: effectiveInventory,
      goalMode: buildParams.goalMode || 'career',
      searchOverrides: { maxRatioFlexDelta: 0 },
      metaGuideEntry: explicitMetaGuideEntry,
    });
  }, [
    selectedRatioPreset,
    targetMaster,
    activeScenario,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    buildParams.scenarioId,
    effectiveInstance,
    effectiveInventory,
    explicitMetaGuideEntry,
  ]);

  const effectiveActiveDeck = customPresetDeck || activeDeck;

  const [slotOverrideState, setSlotOverrideState] = useState({ key: '', slots: {} });
  const activeSlotOverrides =
    slotOverrideState.key === deckContextKey ? slotOverrideState.slots : EMPTY_SLOTS;
  const hasSlotOverrides = isManualMode
    ? Object.keys(activeWorkspace.manualSlots).length > 0
    : Object.keys(activeSlotOverrides).length > 0;

  const allUsableOwnedCards = useMemo(() => {
    if (!targetMaster) return [];
    const umaKey = getUmaCharacterKey(targetMaster);
    const umaCharSet = new Set(umaKey ? [umaKey] : []);
    return (ownedCards || [])
      .map((oc) => {
        const m = repo.getSupportCard(oc.cardId);
        if (!m || cardConflictsWithUsedChars(m, umaCharSet)) return null;
        const sc = engine.scoreCardForBuild(oc, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          scenarioId: buildParams.scenarioId,
        });
        return {
          cardId: sc.instance.cardId,
          uncapLevel: sc.instance.uncapLevel,
          cardLevel: sc.instance.cardLevel,
          inInventory: true,
          trainingScore: sc.trainingScore || 0,
          cardStats: sc.cardStats,
          synergyScore: sc.synergyScore || 0,
          score: sc.score || 0,
          goldTradeoff: sc.goldTradeoff,
          goldSummary: sc.goldSummary,
          matchedHints: (sc.matchedHints || []).map((h) => h.skillName),
          matchedHintDetails: sc.matchedHintDetails || [],
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
  }, [
    targetMaster,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    buildParams.scenarioId,
  ]);

  const allUsableRentalCards = useMemo(() => {
    if (!targetMaster) return [];
    const umaKey = getUmaCharacterKey(targetMaster);
    const umaCharSet = new Set(umaKey ? [umaKey] : []);
    const ownedSet = new Set((ownedCards || []).map((c) => c.cardId));
    return repo
      .getAllSupportCards()
      .filter((m) => !cardConflictsWithUsedChars(m, umaCharSet))
      .map((m) => {
        const sc = engine.scoreCardForBuild({ cardId: m.id, uncapLevel: 4 }, m, {
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          uma: targetMaster,
          goalMode: buildParams.goalMode || 'career',
          scenarioId: buildParams.scenarioId,
        });
        return {
          cardId: sc.instance.cardId,
          uncapLevel: 4,
          cardLevel: m.rarity === 'SSR' ? 50 : m.rarity === 'SR' ? 45 : 40,
          inInventory: ownedSet.has(m.id),
          trainingScore: sc.trainingScore || 0,
          cardStats: sc.cardStats,
          synergyScore: sc.synergyScore || 0,
          score: sc.score || 0,
          goldTradeoff: sc.goldTradeoff,
          goldSummary: sc.goldSummary,
          matchedHints: (sc.matchedHints || []).map((h) => h.skillName),
          matchedHintDetails: sc.matchedHintDetails || [],
        };
      })
      .sort((a, b) => {
        if (activeScenario?.linkCardId === a.cardId) return -1;
        if (activeScenario?.linkCardId === b.cardId) return 1;
        return b.score - a.score;
      });
  }, [
    targetMaster,
    ownedCards,
    repo,
    engine,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    buildParams.scenarioId,
    activeScenario?.linkCardId,
  ]);

  const displayedDeck = useMemo(() => {
    if (isManualMode) {
      return [0, 1, 2, 3, 4, 5]
        .map((bayIdx) => {
          const picked = activeWorkspace.manualSlots[bayIdx];
          if (!picked) return null;
          return {
            ...picked,
            isRental: bayIdx === 5,
            isSwapped: false,
            sourceIndex: bayIdx,
            alternatives: bayIdx === 5 ? allUsableRentalCards : allUsableOwnedCards,
          };
        })
        .filter(Boolean);
    }
    return effectiveActiveDeck
      ? (effectiveActiveDeck.recommendedDeck || []).map((origItem, idx) => {
          const overrideAlt = activeSlotOverrides[idx];
          const baseItem = overrideAlt
            ? {
                ...origItem,
                ...overrideAlt,
                isRental: origItem.isRental,
                isSwapped: true,
                originalCardId: origItem.cardId,
                originalTrainingScore: origItem.trainingScore,
                alternatives: origItem.alternatives || [],
              }
            : origItem;
          return {
            ...baseItem,
            sourceIndex: idx,
          };
        })
      : [];
  }, [
    isManualMode,
    activeWorkspace.manualSlots,
    allUsableOwnedCards,
    allUsableRentalCards,
    effectiveActiveDeck,
    activeSlotOverrides,
  ]);

  const sixDeckSlots = isManualMode
    ? Array.from({ length: 6 }, (_, bayIdx) => {
        const card = displayedDeck.find((c) => c.sourceIndex === bayIdx);
        return card
          ? { ...card, bayNumber: bayIdx + 1, isEmpty: false }
          : {
              isEmpty: true,
              isRental: bayIdx === 5,
              bayNumber: bayIdx + 1,
              sourceIndex: bayIdx,
            };
      })
    : (() => {
        const ownedDisplayedCards = displayedDeck.filter((c) => !c.isRental);
        const rentalDisplayedCard = displayedDeck.find((c) => c.isRental) || null;
        return [
          ...Array.from({ length: 5 }, (_, slotIdx) => {
            const card = ownedDisplayedCards[slotIdx];
            return card
              ? { ...card, bayNumber: slotIdx + 1, isEmpty: false }
              : {
                  isEmpty: true,
                  isRental: false,
                  bayNumber: slotIdx + 1,
                  sourceIndex: -(slotIdx + 1),
                };
          }),
          rentalDisplayedCard
            ? { ...rentalDisplayedCard, bayNumber: 6, isEmpty: false }
            : { isEmpty: true, isRental: true, bayNumber: 6, sourceIndex: -6 },
        ];
      })();

  const activeHarmony = useMemo(
    () =>
      (hasSlotOverrides || isManualMode) && targetMaster && activeScenario
        ? displayedDeck.length > 0
          ? engine.analyzeDeckHarmony({
              uma: targetMaster,
              umaInstance: effectiveInstance,
              scenario: activeScenario,
              deckCards: displayedDeck.map((c) => ({
                ...c,
                master: repo.getSupportCard(c.cardId),
              })),
              distance: buildParams.distance,
              style: buildParams.style,
              surface: buildParams.surface,
              goalMode: buildParams.goalMode || 'career',
            })
          : null
        : effectiveActiveDeck?.harmonySummary || null,
    [
      hasSlotOverrides,
      isManualMode,
      targetMaster,
      activeScenario,
      engine,
      effectiveInstance,
      displayedDeck,
      repo,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      effectiveActiveDeck,
    ]
  );

  const displayedPortfolio = isManualMode
    ? activeHarmony?.portfolio || null
    : activeHarmony?.portfolio || effectiveActiveDeck?.portfolio || null;
  const displayedTotalTraining = displayedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const displayedTotalSynergy = displayedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const synergyDeckWeight = metaWeights.deckSearch?.synergyDeckWeight ?? 0.9;
  const linkBonusMap = metaWeights.deckSearch?.scenarioLinkDeckBonusByScenario || {};
  const displayedLinkBonus =
    hasSlotOverrides || isManualMode
      ? activeScenario?.linkCardId &&
        displayedDeck.some((c) => c.cardId === activeScenario.linkCardId)
        ? Number(linkBonusMap[activeScenario.id] ?? linkBonusMap.default ?? 120)
        : 0
      : Number(
          effectiveActiveDeck?.scenarioLinkBonus ??
            effectiveActiveDeck?.explanation?.breakdown?.scenarioLinkBonus ??
            0
        );
  const displayedMetaBonus =
    hasSlotOverrides || isManualMode
      ? (() => {
          const keySet = new Set(
            effectiveActiveDeck?.metaGuideKeyCardIds?.length
              ? effectiveActiveDeck.metaGuideKeyCardIds
              : explicitMetaGuideEntry?.keyCardIds || []
          );
          const altSet = new Set(
            effectiveActiveDeck?.metaGuideAltCardIds?.length
              ? effectiveActiveDeck.metaGuideAltCardIds
              : explicitMetaGuideEntry?.alternativeCardIds || []
          );
          const keyB = Number(metaWeights.deckSearch?.metaGuidance?.keyCardBonus ?? 28);
          const altB = Number(metaWeights.deckSearch?.metaGuidance?.alternativeCardBonus ?? 14);
          return displayedDeck.reduce(
            (acc, c) => acc + (keySet.has(c.cardId) ? keyB : altSet.has(c.cardId) ? altB : 0),
            0
          );
        })()
      : Number(
          effectiveActiveDeck?.metaGuidanceBonus ??
            effectiveActiveDeck?.explanation?.breakdown?.metaGuidanceBonus ??
            0
        );
  const displayedDeckScore =
    isManualMode && displayedDeck.length === 0
      ? 0
      : hasSlotOverrides || isManualMode
        ? Math.round(
            displayedTotalTraining +
              displayedTotalSynergy * synergyDeckWeight +
              (displayedPortfolio?.netAdjustment || 0) +
              displayedLinkBonus +
              displayedMetaBonus
          )
        : effectiveActiveDeck?.deckScore || 0;
  const activeDeckCardIdSet = new Set(displayedDeck.map((c) => c.cardId));

  const handleAutoRecommend = () => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'recommended',
      revealedOptions: decks.map((_, i) => i),
      selectedPresetId: null,
      manualSlots: {},
    });
    setSelectedDeckIndex(0);
    setSlotOverrideState({ key: `${buildContextKey}|0`, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleSelectRatioPreset = (presetId) => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'recommended',
      revealedOptions: [],
      selectedPresetId: presetId,
      manualSlots: {},
    });
    setSlotOverrideState({ key: `${buildContextKey}|${presetId}`, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleClearDeckToEmpty = () => {
    setWorkspaceState({
      key: buildContextKey,
      mode: 'empty',
      revealedOptions: [],
      selectedPresetId: null,
      manualSlots: {},
    });
    setSlotOverrideState({ key: deckContextKey, slots: {} });
    setExpandedSwapSlot(null);
  };

  const handleSwapSlotCard = (slotIndex, altCard) => {
    if (isManualMode) {
      const isRentalBay = slotIndex === 5;
      if (!isRentalBay && altCard?.inInventory === false) return;
      setWorkspaceState((prev) => {
        const baseSlots = prev.key === buildContextKey ? { ...prev.manualSlots } : {};
        baseSlots[slotIndex] = altCard;
        return {
          key: buildContextKey,
          mode: 'empty',
          revealedOptions: prev.key === buildContextKey ? prev.revealedOptions : [],
          selectedPresetId: null,
          manualSlots: baseSlots,
        };
      });
      setExpandedSwapSlot(null);
      return;
    }
    const targetSlot = effectiveActiveDeck?.recommendedDeck?.[slotIndex];
    if (!targetSlot?.isRental && altCard?.inInventory === false) return;
    setSlotOverrideState((prev) => {
      const baseSlots = prev.key === deckContextKey ? { ...prev.slots } : {};
      baseSlots[slotIndex] = altCard;
      return { key: deckContextKey, slots: baseSlots };
    });
    setExpandedSwapSlot(null);
  };

  const handleResetSlotCard = (slotIndex) => {
    if (isManualMode) {
      setWorkspaceState((prev) => {
        if (prev.key !== buildContextKey) return prev;
        const nextSlots = { ...prev.manualSlots };
        delete nextSlots[slotIndex];
        return { ...prev, manualSlots: nextSlots };
      });
      return;
    }
    setSlotOverrideState((prev) => {
      if (prev.key !== deckContextKey) return prev;
      const nextSlots = { ...prev.slots };
      delete nextSlots[slotIndex];
      return { key: deckContextKey, slots: nextSlots };
    });
  };

  const handleResetAllSlots = () => {
    if (isManualMode) {
      handleClearDeckToEmpty();
      return;
    }
    setSlotOverrideState({ key: deckContextKey, slots: {} });
    setExpandedSwapSlot(null);
  };

  const vStyle = activeAnalysis ? VERDICT_STYLES[activeAnalysis.verdict.level] : VERDICT_STYLES.good;

  const allSkills = useMemo(
    () =>
      (hasSlotOverrides || isManualMode) && targetMaster
        ? recommendSkillsForBuild({
            uma: targetMaster,
            umaInstance: effectiveInstance,
            deckCards: displayedDeck.map((c) => ({
              ...c,
              master: repo.getSupportCard(c.cardId),
            })),
            distance: buildParams.distance,
            style: buildParams.style,
            surface: buildParams.surface,
            goalMode: buildParams.goalMode || 'career',
          }).prioritySkills
        : activeDeck?.prioritySkills || [],
    [
      hasSlotOverrides,
      isManualMode,
      targetMaster,
      effectiveInstance,
      displayedDeck,
      repo,
      buildParams.distance,
      buildParams.style,
      buildParams.surface,
      buildParams.goalMode,
      activeDeck,
    ]
  );
  const filteredSkills =
    skillRoleFilter === 'ALL'
      ? allSkills
      : allSkills.filter((sk) => sk.role === skillRoleFilter);
  const roleTabs = [
    'ALL',
    'Velocidade',
    'Aceleração',
    'Recuperação',
    'Largada / Posição',
    'Passiva (Verde)',
    'Tática / Debuff',
  ].filter((role) => role === 'ALL' || allSkills.some((sk) => sk.role === role));

  const metaComparison = useMemo(() => {
    if (!activeDeck) return null;
    const deckToCompare = hasSlotOverrides
      ? {
          ...activeDeck,
          deckScore: displayedDeckScore,
          recommendedDeck: displayedDeck,
          portfolio: displayedPortfolio,
          prioritySkills: allSkills,
        }
      : activeDeck;
    return engine.compareToMeta(deckToCompare, metaReferenceDeck, {
      umaId: activeUmaId,
      umaInstance: effectiveInstance,
      scenarioId: buildParams.scenarioId,
      distance: buildParams.distance,
      style: buildParams.style,
      surface: buildParams.surface,
      goalMode: buildParams.goalMode || 'career',
      ownedCards,
    });
  }, [
    activeDeck,
    hasSlotOverrides,
    displayedDeckScore,
    displayedDeck,
    displayedPortfolio,
    allSkills,
    engine,
    metaReferenceDeck,
    activeUmaId,
    effectiveInstance,
    buildParams.scenarioId,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode,
    ownedCards,
  ]);

  const isAlreadyBestFit = Boolean(
    activeAnalysis &&
      buildParams.surface === activeAnalysis.verdict.bestFit.surface &&
      buildParams.distance === activeAnalysis.verdict.bestFit.distance &&
      buildParams.style === activeAnalysis.verdict.bestFit.style
  );

  return (
    <div data-scenario={buildParams.scenarioId} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <BuildConfigSidebar
        repo={repo}
        ownedUmas={ownedUmas}
        allMasterUmas={allMasterUmas}
        allScenarios={allScenarios}
        buildParams={buildParams}
        setBuildParams={setBuildParams}
        dropdownPool={dropdownPool}
        activeUmaId={activeUmaId}
        targetMaster={targetMaster}
        targetOwned={targetOwned}
        effectiveInstance={effectiveInstance}
        scenarioLinkMaster={scenarioLinkMaster}
        strategyDefs={strategyDefs}
        activeAnalysis={activeAnalysis}
        isAlreadyBestFit={isAlreadyBestFit}
        handleSelectBuildUma={handleSelectBuildUma}
        setSelectedDeckIndex={setSelectedDeckIndex}
        setExpandedSwapSlot={setExpandedSwapSlot}
      />

      {targetMaster && activeAnalysis && activeDeck ? (
        <div className="lg:col-span-2 min-w-0 space-y-5">
          <BuildHeroSummary
            buildParams={buildParams}
            targetMaster={targetMaster}
            effectiveInstance={effectiveInstance}
            activeAnalysis={activeAnalysis}
            activeReport={activeReport}
            activeDeck={activeDeck}
            activeScenario={activeScenario}
            activeHarmony={activeHarmony}
            displayedPortfolio={displayedPortfolio}
            vStyle={vStyle}
          />

          <Panel
            scenarioId={buildParams.scenarioId}
            accent="scenario"
            className="p-3 sm:p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-ink">
                  {activeReport.label} · {buildParams.distance} ({buildParams.surface})
                </h3>
                <p className="text-xs text-ink-secondary">
                  {activeScenario?.name} ·{' '}
                  {buildParams.goalMode === 'team_trials'
                    ? 'Foco Team Trials (Wit alto & ativação de Gold Skills)'
                    : 'Foco Modo Carreira (Atributos + Golds consistentes)'}
                </p>
              </div>

              <Tabs
                ariaLabel="Detalhes da Build"
                value={normalizedDetailTab}
                onChange={setBuildDetailTab}
                className="max-w-full"
                items={[
                  {
                    id: 'deck',
                    label: 'Deck',
                    badge: displayedDeck.length < 6 ? `${displayedDeck.length}/6` : 6,
                  },
                  { id: 'skills', label: 'Skills & Golds', badge: allSkills.length },
                  { id: 'parents', label: 'Parents (uma.moe)' },
                  { id: 'uma', label: 'Ficha & Estilos' },
                ]}
              />
            </div>

            {normalizedDetailTab === 'deck' && (
              <BuildDeckWorkspace
                repo={repo}
                buildParams={buildParams}
                targetMaster={targetMaster}
                activeScenario={activeScenario}
                activeBuildBundle={activeBuildBundle}
                decks={decks}
                activeDeck={effectiveActiveDeck}
                selectedDeckIndex={selectedDeckIndex}
                setSelectedDeckIndex={setSelectedDeckIndex}
                sixDeckSlots={sixDeckSlots}
                displayedTotalTraining={displayedTotalTraining}
                displayedTotalSynergy={displayedTotalSynergy}
                displayedLinkBonus={displayedLinkBonus}
                displayedMetaBonus={displayedMetaBonus}
                displayedDeckScore={displayedDeckScore}
                displayedPortfolio={displayedPortfolio}
                hasSlotOverrides={hasSlotOverrides}
                activeDeckCardIdSet={activeDeckCardIdSet}
                expandedSwapSlot={expandedSwapSlot}
                setExpandedSwapSlot={setExpandedSwapSlot}
                handleSwapSlotCard={handleSwapSlotCard}
                handleResetSlotCard={handleResetSlotCard}
                handleResetAllSlots={handleResetAllSlots}
                metaReferenceDeck={metaReferenceDeck}
                metaComparison={metaComparison}
                isManualMode={isManualMode}
                onAutoRecommend={handleAutoRecommend}
                onClearDeckToEmpty={handleClearDeckToEmpty}
                allUsableOwnedCards={allUsableOwnedCards}
                allUsableRentalCards={allUsableRentalCards}
                ratioPresets={scenarioRatioPresets}
                selectedPresetId={selectedPresetId}
                onSelectRatioPreset={handleSelectRatioPreset}
              />
            )}

            {normalizedDetailTab === 'skills' && (
              <BuildSkillsWorkspace
                activeHarmony={activeHarmony}
                roleTabs={roleTabs}
                skillRoleFilter={skillRoleFilter}
                setSkillRoleFilter={setSkillRoleFilter}
                filteredSkills={filteredSkills}
              />
            )}

            {normalizedDetailTab === 'parents' && (
              <div className="space-y-4">
                <UmaMoeParentsPanel
                  parentRec={activeDeck.parentRecommendations}
                  targetMaster={targetMaster}
                />
              </div>
            )}

            {normalizedDetailTab === 'uma' && (
              <BuildUmaWorkspace
                buildParams={buildParams}
                setBuildParams={setBuildParams}
                setSelectedDeckIndex={setSelectedDeckIndex}
                setExpandedSwapSlot={setExpandedSwapSlot}
                strategyReports={strategyReports}
                activeAnalysis={activeAnalysis}
                verdictStyles={VERDICT_STYLES}
              />
            )}
          </Panel>
        </div>
      ) : (
        <Panel
          scenarioId={buildParams.scenarioId}
          accent="scenario"
          className="relative overflow-hidden lg:col-span-2 p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[280px]"
        >
          <SakuraPetals />
          <span className="relative z-10 w-12 h-12 rounded-pill bg-scn-accent-bg border border-line flex items-center justify-center text-scn-accent">
            <Sparkles className="w-6 h-6" />
          </span>
          <h3 className="relative z-10 font-display font-extrabold text-lg text-ink">
            Pista pronta para a sua próxima carreira
          </h3>
          <p className="relative z-10 text-sm text-ink-secondary max-w-md leading-relaxed">
            Escolha uma corredora no menu ao lado ou troque para o modo Catálogo para montar as 6 baias do deck, metas de atributos e skills recomendadas.
          </p>
          {buildParams.sourceMode === 'owned' && (
            <div className="relative z-10">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'all' }))}
              >
                Explorar Catálogo Completo
              </Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
