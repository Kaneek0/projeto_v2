import { describe, expect, it } from 'vitest';
import { applyEffectValue } from '../UmaToolsMapper';

function makeEmptyEntry() {
  return {
    friendshipBonus: 0,
    specialtyRate: 0,
    trainingBonus: 0,
    initialStatGauge: 0,
    hintLevelBonus: 0,
    moodEffect: 0,
    raceBonus: 0,
    fanBonus: 0,
    eventRecovery: 0,
    eventEffectiveness: 0,
    failureProtection: 0,
    energyCostReduction: 0,
    witFriendshipRecovery: 0,
    skillPointBonus: 0,
    statBonus: {},
  };
}

describe('UmaToolsMapper.applyEffectValue (caracterização)', () => {
  it('mapeia corretamente todos os IDs de efeito suportados', () => {
    const entry = makeEmptyEntry();
    const cases = [
      [1, 35],  // friendshipBonus
      [2, 40],  // moodEffect
      [3, 1],   // statBonus.Speed
      [4, 2],   // statBonus.Stamina
      [5, 1],   // statBonus.Power
      [6, 1],   // statBonus.Guts
      [7, 2],   // statBonus.Wisdom
      [8, 15],  // trainingBonus
      [14, 25], // initialStatGauge
      [15, 10], // raceBonus
      [16, 20], // fanBonus
      [17, 3],  // hintLevelBonus
      [19, 80], // specialtyRate
      [25, 30], // eventRecovery
      [26, 25], // eventEffectiveness
      [27, 15], // failureProtection
      [28, 10], // energyCostReduction
      [30, 1],  // skillPointBonus
      [31, 5],  // witFriendshipRecovery
    ];

    for (const [id, value] of cases) {
      applyEffectValue(entry, id, value);
    }

    // Valor zero ou ID desconhecido não altera campos existentes
    applyEffectValue(entry, 1, 0);
    applyEffectValue(entry, 999, 50);

    expect(entry).toMatchSnapshot();
  });
});
