import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  classifySkill,
  detectDistanceFromName,
  detectRoleFromName,
  detectStyleFromName,
  isNonSkillStatHint,
  loadSkillMetaData,
  lookupSkillMeta,
} from '../SkillRecommender';

beforeAll(async () => {
  await loadSkillMetaData();
});

const SKILL_TABLE = [
  'Professor of Curvature',
  'Swinging Maestro',
  'Groundwork',
  'Concentration',
  'Encroaching Shadow',
  'No Stopping Me!',
  'Furious Feat',
  'Killer Tunes',
  'Cooldown',
  'Turbo Sprint',
  'Front Runner Corners ○',
  'Pace Chaser Straightaways ○',
  'Late Surger Savvy ○',
  'End Closer Corners ○',
  'Right-Handed ○',
  'Mystifying Murmur',
  'Stamina Eater',
  'Initial Speed bonus',
  'Muddy Track',
  'Sprint Straightaways ○',
];

describe('SkillRecommender classificadores por nome (caracterização)', () => {
  it('classifica tabela de skills com baseline em snapshot', () => {
    const table = SKILL_TABLE.map((name) => ({
      name,
      isNonSkillStatHint: isNonSkillStatHint(name),
      distance: detectDistanceFromName(name),
      style: detectStyleFromName(name),
      role: detectRoleFromName(name),
      classified: classifySkill(name),
    }));

    expect(isNonSkillStatHint('Initial Speed bonus')).toBe(true);
    expect(isNonSkillStatHint('Swinging Maestro')).toBe(false);

    expect(table).toMatchSnapshot();
  });

  it('consulta skill_meta por ID e aciona fallback com aviso em modo dev para nomes desconhecidos', () => {
    const byId = lookupSkillMeta('200351');
    expect(byId?.name).toBe('Swinging Maestro');
    expect(byId?.rarity).toBe('gold');
    expect(byId?.role).toBe('Recuperação');

    const classifiedById = classifySkill('Swinging Maestro', false, false, '200351');
    expect(classifiedById.isGold).toBe(true);
    expect(classifiedById.role).toBe('Recuperação');

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fallbackResult = classifySkill('Custom Unknown Sprint Boost');
    expect(fallbackResult.distances).toEqual(['Sprint']);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
