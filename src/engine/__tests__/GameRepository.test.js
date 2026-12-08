import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameRepository } from '../GameRepository';

describe('GameRepository (caracterização)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('carrega as Umas, cartas de suporte e cenários embutidos', async () => {
    const repo = new GameRepository();
    await repo.init();

    expect(repo.getAllScenarios().length).toBeGreaterThanOrEqual(5);
    expect(repo.getAllUmas().length).toBeGreaterThan(100);
    expect(repo.getAllSupportCards().length).toBeGreaterThan(200);

    expect(repo.getScenario('scenario_grandmasters')).toBeDefined();
    expect(repo.getUma('uma_100101')?.name).toBe('Special Week');
    expect(repo.getSupportCard('card_30002')?.name).toBe('Silence Suzuka (SSR)');

    expect({
      scenarios: repo.getAllScenarios().map((s) => s.id),
      umaCount: repo.getAllUmas().length,
      cardCount: repo.getAllSupportCards().length,
    }).toMatchSnapshot();
  });

  it('mantém os dados locais intactos quando fetchRemoteUpdates falha', async () => {
    const repo = new GameRepository();
    await repo.init();
    const initialUmas = repo.getAllUmas().length;
    const initialCards = repo.getAllSupportCards().length;
    const initialMeta = repo.getMeta();

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Network offline'));

    const result = await repo.fetchRemoteUpdates();

    expect(fetchSpy).toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
    expect(repo.getAllUmas().length).toBe(initialUmas);
    expect(repo.getAllSupportCards().length).toBe(initialCards);
    expect(repo.getMeta()).toEqual(initialMeta);
    expect(localStorage.getItem('synced_umas')).toBeNull();
    expect(localStorage.getItem('synced_cards')).toBeNull();

    warnSpy.mockRestore();
  });
});
