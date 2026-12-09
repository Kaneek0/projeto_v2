import { afterEach, describe, expect, it, vi } from 'vitest';
import gameMasterData from '../../data/game_master.json';
import {
  DEFAULT_ASSET_BASE,
  getCharacterImageUrl,
  getSupportCardImageUrl,
  resolveUmaToolsAssetUrl,
} from '../assetUrls.js';
import { GameRepository } from '../GameRepository.js';
import {
  applyEffectValue,
  getUnknownEffectReport,
  resetUnknownEffectTracker,
} from '../UmaToolsMapper.js';
import skillMetaData from '../../data/skill_meta.json';
import { assertValidMaster, validateMaster, validateSkillMeta } from '../validateMaster.js';

describe('validateMaster', () => {
  it('valida com sucesso o src/data/game_master.json embutido', () => {
    const result = validateMaster(gameMasterData);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('falha listando IDs e campos inválidos quando há dados corrompidos', () => {
    const broken = {
      scenarios: [{ id: 'sc_bad', name: '', statCap: { Speed: 'alto' } }],
      umas: [
        {
          id: 'uma_broken',
          name: 'Broken Uma',
          baseRarity: 'x',
          surfaceAptitude: { Turf: 'Z', Dirt: 'A' },
          distanceAptitude: { Sprint: 'A', Mile: 'A', Medium: 'A', Long: 'A' },
          styleAptitude: { FrontRunner: 'A', PaceChaser: 'A', LateBloomer: 'A', EndRunner: 'A' },
          statGains: { Speed: 10, Stamina: 0, Power: 0, Guts: 0, Wisdom: 0 },
        },
      ],
      supportCards: [
        {
          id: 'card_broken',
          name: 'Broken Card',
          cardType: 'InvalidType',
          rarity: 'SSR',
          hints: 'not-array',
          providedSkillIds: [],
          effectsByLB: {},
        },
      ],
    };

    const result = validateMaster(broken);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.id === 'uma_broken' && e.field === 'surfaceAptitude.Turf')).toBe(
      true
    );
    expect(result.errors.some((e) => e.id === 'card_broken' && e.field === 'cardType')).toBe(true);
    expect(() => assertValidMaster(broken)).toThrow(/uma_broken/);
  });
});

describe('assetUrls e rastreamento de efeitos desconhecidos', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetUnknownEffectTracker();
  });

  it('monta URLs padronizadas a partir da base padrão', () => {
    expect(getCharacterImageUrl('100101')).toBe(`${DEFAULT_ASSET_BASE}/characters/100101.webp`);
    expect(getSupportCardImageUrl('30002')).toBe(`${DEFAULT_ASSET_BASE}/cards/30002.webp`);
    expect(resolveUmaToolsAssetUrl('/img/test.png')).toBe('https://daftuyda.moe/img/test.png');
    expect(resolveUmaToolsAssetUrl('https://cdn.example.com/a.png')).toBe(
      'https://cdn.example.com/a.png'
    );
  });

  it('emite console.warn uma única vez por ID de efeito desconhecido e conta ocorrências', () => {
    resetUnknownEffectTracker();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const target = { statBonus: {} };

    applyEffectValue(target, 777, 10);
    applyEffectValue(target, 777, 20);
    applyEffectValue(target, 888, 5);

    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(getUnknownEffectReport()).toEqual({ '777': 2, '888': 1 });
  });

  it('retorna reason timeout quando fetchRemoteUpdates excede o tempo limite', async () => {
    const repo = new GameRepository();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, { signal }) =>
        new Promise((_, reject) => {
          signal.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );

    const res = await repo.fetchRemoteUpdates({ timeoutMs: 25 });
    expect(res.success).toBe(false);
    expect(res.reason).toBe('timeout');
    expect(res.error).toMatch(/Tempo limite/i);
    warnSpy.mockRestore();
  });
});
