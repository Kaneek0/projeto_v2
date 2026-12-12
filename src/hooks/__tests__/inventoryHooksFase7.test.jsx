// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameRepository } from '../../engine/GameRepository';
import { useArenaOverrides } from '../useArenaOverrides';
import {
  DEFAULT_OWNED_CARDS,
  DEFAULT_OWNED_UMAS,
  createInitialInventoryState,
  inventoryReducer,
  loadSavedCards,
  loadSavedParents,
  loadSavedUmas,
  sanitizeGrandparentSlot,
  sanitizeParentItem,
} from '../inventory/inventoryStorage';
import {
  selectFilteredInventory,
  selectModalDerivedValues,
} from '../inventory/inventorySelectors';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Fase 7 — Hooks e módulos de inventário', () => {
  let repo;
  let container;
  let root;

  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
  });

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    localStorage.clear();
  });

  describe('useArenaOverrides', () => {
    it('lê, atualiza individualmente, aplica em massa e restaura AUTO com persistência', () => {
      localStorage.setItem(
        'umaoptima_arena_style_overrides',
        JSON.stringify({ uma_100201: 'PaceChaser' })
      );
      const onStatus = vi.fn();
      let hookApi = null;

      function Harness() {
        hookApi = useArenaOverrides({ onStatus });
        return null;
      }

      act(() => {
        root.render(<Harness />);
      });

      expect(hookApi.arenaStyleOverrides).toEqual({ uma_100201: 'PaceChaser' });

      act(() => {
        hookApi.handleSetArenaUmaStyle('uma_100601', 'FrontRunner');
      });
      expect(hookApi.arenaStyleOverrides).toEqual({
        uma_100201: 'PaceChaser',
        uma_100601: 'FrontRunner',
      });
      expect(JSON.parse(localStorage.getItem('umaoptima_arena_style_overrides'))).toEqual({
        uma_100201: 'PaceChaser',
        uma_100601: 'FrontRunner',
      });

      act(() => {
        hookApi.handleSetArenaUmaStyle('uma_100201', 'AUTO');
      });
      expect(hookApi.arenaStyleOverrides).toEqual({ uma_100601: 'FrontRunner' });

      act(() => {
        hookApi.handleApplyAllArenaStyles('LateBloomer', [
          { umaId: 'uma_100201' },
          { umaId: 'uma_100601' },
        ]);
      });
      expect(hookApi.arenaStyleOverrides).toEqual({
        uma_100201: 'LateBloomer',
        uma_100601: 'LateBloomer',
      });
      expect(onStatus).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'success' })
      );

      act(() => {
        hookApi.handleApplyAllArenaStyles('AUTO');
      });
      expect(hookApi.arenaStyleOverrides).toEqual({});
    });
  });

  describe('inventoryStorage & inventoryReducer', () => {
    it('carrega defaults, migra legacy IDs, deduplica e faz clamping de estrelas e níveis', () => {
      expect(loadSavedUmas(repo)).toEqual(DEFAULT_OWNED_UMAS);
      expect(loadSavedCards(repo)).toEqual(DEFAULT_OWNED_CARDS);

      localStorage.setItem(
        'umaoptima_owned_umas',
        JSON.stringify([
          { umaId: 'uma_100101', starUnlock: 1, potentialLevel: 2 },
          { umaId: 'uma_100201', starUnlock: 5, potentialLevel: 8 },
        ])
      );
      const umas = loadSavedUmas(repo);
      expect(umas).toHaveLength(1);
      expect(umas[0].umaId).toBe('uma_100201');
      expect(umas[0].starUnlock).toBe(5);
      expect(umas[0].potentialLevel).toBe(5);

      localStorage.setItem(
        'umaoptima_owned_cards',
        JSON.stringify([
          { cardId: 'card_20045', uncapLevel: 1, cardLevel: 20 },
          { cardId: 'card_30028', uncapLevel: 4, cardLevel: 999 },
        ])
      );
      const cards = loadSavedCards(repo);
      expect(cards).toHaveLength(1);
      expect(cards[0].cardId).toBe('card_30028');
      expect(cards[0].uncapLevel).toBe(4);
      expect(cards[0].cardLevel).toBeLessThanOrEqual(50);

      // Corrupted JSON falls back cleanly
      localStorage.setItem('umaoptima_owned_umas', '{bad-json');
      expect(loadSavedUmas(repo)).toEqual(DEFAULT_OWNED_UMAS);
    });

    it('sanitiza parentes e avós, e processa todas as ações do inventoryReducer', () => {
      const sampleUmas = repo.getAllUmas().slice(0, 3);
      expect(sanitizeGrandparentSlot(repo, null)).toBeNull();
      expect(sanitizeGrandparentSlot(repo, { umaId: 'uma_inexistente' })).toBeNull();

      const gp = sanitizeGrandparentSlot(repo, {
        umaId: sampleUmas[1].id,
        blueStat: 'Speed',
        blueStars: 9,
        pinkAptitude: 'Turf',
        pinkStars: 5,
        whiteSparks: ['Groundwork'],
      });
      expect(gp.blueStars).toBe(3);
      expect(gp.pinkStars).toBe(3);

      const parent = sanitizeParentItem(
        repo,
        {
          id: 'par_custom_1',
          umaId: sampleUmas[0].id,
          source: 'friend',
          ownBlueStat: 'Power',
          ownBlueStars: 3,
          ownPinkAptitude: 'Mile',
          ownPinkStars: 3,
          legacyOrigin: [gp, null],
          ownWhiteSparks: [{ name: 'Slipstream', stars: 2 }],
          note: '  Meu parente de teste  ',
        },
        0
      );
      expect(parent.id).toBe('par_custom_1');
      expect(parent.source).toBe('friend');
      expect(parent.blueStars).toBe(6);
      expect(parent.note).toBe('Meu parente de teste');

      localStorage.setItem('umaoptima_owned_parents', JSON.stringify([parent, parent]));
      const loadedParents = loadSavedParents(repo);
      expect(loadedParents).toHaveLength(1);

      const initState = createInitialInventoryState(repo);
      const patched = inventoryReducer(initState, {
        type: 'PATCH',
        payload: { deletedBackup: { type: 'uma' } },
      });
      expect(patched.deletedBackup).toEqual({ type: 'uma' });

      const setField = inventoryReducer(patched, {
        type: 'SET_FIELD',
        field: 'selectedDeleteUmaIds',
        value: (prev) => [...prev, 'uma_100201'],
      });
      expect(setField.selectedDeleteUmaIds).toEqual(['uma_100201']);

      const setSub = inventoryReducer(setField, {
        type: 'SET_SUB_FIELD',
        group: 'filters',
        field: 'umaSearch',
        value: 'silence',
      });
      expect(setSub.filters.umaSearch).toBe('silence');

      const patchGroup = inventoryReducer(setSub, {
        type: 'PATCH_GROUP',
        group: 'trays',
        payload: { umasCompact: true },
      });
      expect(patchGroup.trays.umasCompact).toBe(true);

      expect(inventoryReducer(patchGroup, { type: 'UNKNOWN' })).toBe(patchGroup);
    });
  });

  describe('inventorySelectors', () => {
    it('filtra umas, cartas, parentes e calcula valores derivados dos modais', () => {
      const allUmas = repo.getAllUmas();
      const allCards = repo.getAllSupportCards();
      const umaA = allUmas[0];
      const umaB = allUmas[1];
      const cardA = allCards.find((c) => c.rarity === 'SSR') || allCards[0];

      const parent = sanitizeParentItem(repo, {
        id: 'par_sel_1',
        umaId: umaA.id,
        source: 'owned',
        ownBlueStat: 'Stamina',
        ownBlueStars: 3,
        ownPinkAptitude: 'Long',
        ownPinkStars: 3,
        legacyOrigin: [{ umaId: umaB.id, blueStat: 'Speed', blueStars: 3, whiteSparks: ['Groundwork'] }],
        note: 'Long ace',
      });

      const baseFilters = {
        umaSearch: umaA.name.slice(0, 4),
        umaStar: '4',
        cardSearch: cardA.name.slice(0, 4),
        cardRarity: cardA.rarity,
        cardType: cardA.cardType,
        parentSearch: 'groundwork',
        parentBlue: 'Speed',
        parentSource: 'owned',
      };

      const addModal = {
        isOpen: true,
        type: 'uma',
        selectedIds: [umaA.id],
        focusedId: '',
        batchConfigs: {},
        search: umaA.name.slice(0, 4),
        umaStarFilter: 'ALL',
        cardRarityFilter: 'ALL',
        cardTypeFilter: 'ALL',
        star: 3,
        potential: 4,
        uncap: 4,
      };

      const filtered = selectFilteredInventory({
        repo,
        ownedUmas: [
          { umaId: umaA.id, starUnlock: 4, potentialLevel: 5 },
          { umaId: umaB.id, starUnlock: 2, potentialLevel: 1 },
        ],
        ownedCards: [{ cardId: cardA.id, uncapLevel: 3, cardLevel: 45 }],
        ownedParents: [parent],
        filters: baseFilters,
        addModal,
        allMasterUmas: allUmas,
        allMasterCards: allCards,
      });

      expect(filtered.filteredOwnedUmas).toHaveLength(1);
      expect(filtered.filteredOwnedCards).toHaveLength(1);
      expect(filtered.filteredOwnedParents).toHaveLength(1);
      expect(filtered.filteredMasterUmas.some((u) => u.id === umaA.id)).toBe(true);

      const derived = selectModalDerivedValues({
        repo,
        addModal,
        filteredMasterUmas: filtered.filteredMasterUmas,
        editingUma: { umaId: umaA.id, starUnlock: 4, potentialLevel: 3 },
        editingCard: { cardId: cardA.id, uncapLevel: 2, cardLevel: 35 },
      });

      expect(derived.selectedModalUma?.id).toBe(umaA.id);
      expect(derived.editingUmaMaster?.id).toBe(umaA.id);
      expect(derived.editingCardMaster?.id).toBe(cardA.id);
      expect(derived.editingCardLevelInfo.level).toBe(35);
    });

    it('preserva cartas SSR MLB Lv50 e parentes salvos mesmo antes de repo.init() concluir', () => {
      const uninitializedRepo = {
        umas: new Map(),
        supportCards: new Map(),
        getUma: () => undefined,
        getSupportCard: () => undefined,
      };

      localStorage.setItem(
        'umaoptima_owned_cards',
        JSON.stringify([
          { cardId: 'card_30028', uncapLevel: 4, cardLevel: 50 },
          { cardId: 'card_20013', uncapLevel: 4, cardLevel: 45 },
          { cardId: 'card_10001', uncapLevel: 4, cardLevel: 40 },
        ])
      );
      localStorage.setItem(
        'umaoptima_owned_parents',
        JSON.stringify([
          {
            id: 'par_cold_boot',
            umaId: 'uma_100201',
            source: 'owned',
            blueStat: 'Power',
            blueStars: 9,
            pinkAptitude: 'Mile',
            pinkStars: 3,
          },
        ])
      );

      const loadedCards = loadSavedCards(uninitializedRepo);
      expect(loadedCards.find((c) => c.cardId === 'card_30028')?.cardLevel).toBe(50);
      expect(loadedCards.find((c) => c.cardId === 'card_20013')?.cardLevel).toBe(45);
      expect(loadedCards.find((c) => c.cardId === 'card_10001')?.cardLevel).toBe(40);

      const loadedParents = loadSavedParents(uninitializedRepo);
      expect(loadedParents).toHaveLength(1);
      expect(loadedParents[0].umaId).toBe('uma_100201');
    });
  });
});
