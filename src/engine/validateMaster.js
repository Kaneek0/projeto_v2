const VALID_RANKS = new Set(['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G']);
const VALID_CARD_TYPES = new Set([
  'Speed',
  'Stamina',
  'Power',
  'Guts',
  'Wisdom',
  'Friend',
  'Group',
]);
const VALID_RARITIES = new Set(['SSR', 'SR', 'R']);
const STAT_KEYS = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'];
const LB_KEYS = ['0', '1', '2', '3', '4'];
const REQUIRED_EFFECT_NUMBERS = [
  'friendshipBonus',
  'specialtyRate',
  'trainingBonus',
  'initialStatGauge',
  'hintLevelBonus',
  'moodEffect',
  'raceBonus',
  'fanBonus',
];

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function pushError(errors, entity, id, field, message) {
  errors.push({ entity, id: id || '(sem id)', field, message });
}

export function validateMaster(master) {
  const errors = [];

  if (!master || typeof master !== 'object') {
    pushError(errors, 'root', 'master', 'root', 'Objeto game_master inválido.');
    return { valid: false, errors };
  }

  if (!Array.isArray(master.scenarios) || master.scenarios.length === 0) {
    pushError(errors, 'scenarios', 'scenarios', 'scenarios', 'Lista de cenários ausente ou vazia.');
  } else {
    master.scenarios.forEach((sc, idx) => {
      const id = sc?.id || `index:${idx}`;
      if (!sc || typeof sc.id !== 'string' || !sc.id.trim()) {
        pushError(errors, 'scenario', id, 'id', 'ID do cenário ausente.');
      }
      if (!sc || typeof sc.name !== 'string' || !sc.name.trim()) {
        pushError(errors, 'scenario', id, 'name', 'Nome do cenário ausente.');
      }
      if (!sc?.statCap || typeof sc.statCap !== 'object') {
        pushError(errors, 'scenario', id, 'statCap', 'statCap ausente.');
      } else {
        for (const stat of STAT_KEYS) {
          if (!isFiniteNumber(sc.statCap[stat])) {
            pushError(errors, 'scenario', id, `statCap.${stat}`, 'Valor numérico inválido.');
          }
        }
      }
    });
  }

  if (!Array.isArray(master.umas) || master.umas.length === 0) {
    pushError(errors, 'umas', 'umas', 'umas', 'Lista de Umas ausente ou vazia.');
  } else {
    const seenUmaIds = new Set();
    master.umas.forEach((uma, idx) => {
      const id = uma?.id || `index:${idx}`;
      if (!uma || typeof uma.id !== 'string' || !uma.id.trim()) {
        pushError(errors, 'uma', id, 'id', 'ID da Uma ausente.');
      } else if (seenUmaIds.has(uma.id)) {
        pushError(errors, 'uma', id, 'id', 'ID da Uma duplicado.');
      } else {
        seenUmaIds.add(uma.id);
      }

      if (!uma || typeof uma.name !== 'string' || !uma.name.trim()) {
        pushError(errors, 'uma', id, 'name', 'Nome da Uma ausente.');
      }
      if (!isFiniteNumber(uma?.baseRarity)) {
        pushError(errors, 'uma', id, 'baseRarity', 'baseRarity numérico inválido.');
      }

      for (const k of ['Turf', 'Dirt']) {
        if (!VALID_RANKS.has(uma?.surfaceAptitude?.[k])) {
          pushError(errors, 'uma', id, `surfaceAptitude.${k}`, 'Aptidão de pista inválida.');
        }
      }
      for (const k of ['Sprint', 'Mile', 'Medium', 'Long']) {
        if (!VALID_RANKS.has(uma?.distanceAptitude?.[k])) {
          pushError(errors, 'uma', id, `distanceAptitude.${k}`, 'Aptidão de distância inválida.');
        }
      }
      for (const k of ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']) {
        if (!VALID_RANKS.has(uma?.styleAptitude?.[k])) {
          pushError(errors, 'uma', id, `styleAptitude.${k}`, 'Aptidão de estilo inválida.');
        }
      }
      for (const stat of STAT_KEYS) {
        if (!isFiniteNumber(uma?.statGains?.[stat])) {
          pushError(errors, 'uma', id, `statGains.${stat}`, 'Bônus de treino inválido.');
        }
      }
    });
  }

  if (!Array.isArray(master.supportCards) || master.supportCards.length === 0) {
    pushError(
      errors,
      'supportCards',
      'supportCards',
      'supportCards',
      'Lista de cartas de suporte ausente ou vazia.'
    );
  } else {
    const seenCardIds = new Set();
    master.supportCards.forEach((card, idx) => {
      const id = card?.id || `index:${idx}`;
      if (!card || typeof card.id !== 'string' || !card.id.trim()) {
        pushError(errors, 'supportCard', id, 'id', 'ID da carta ausente.');
      } else if (seenCardIds.has(card.id)) {
        pushError(errors, 'supportCard', id, 'id', 'ID da carta duplicado.');
      } else {
        seenCardIds.add(card.id);
      }

      if (!card || typeof card.name !== 'string' || !card.name.trim()) {
        pushError(errors, 'supportCard', id, 'name', 'Nome da carta ausente.');
      }
      if (!VALID_CARD_TYPES.has(card?.cardType)) {
        pushError(errors, 'supportCard', id, 'cardType', `cardType inválido: ${card?.cardType}`);
      }
      if (!VALID_RARITIES.has(card?.rarity)) {
        pushError(errors, 'supportCard', id, 'rarity', `rarity inválida: ${card?.rarity}`);
      }
      if (!Array.isArray(card?.hints)) {
        pushError(errors, 'supportCard', id, 'hints', 'hints deve ser um array.');
      }
      if (!Array.isArray(card?.providedSkillIds)) {
        pushError(
          errors,
          'supportCard',
          id,
          'providedSkillIds',
          'providedSkillIds deve ser um array.'
        );
      }

      if (!card?.effectsByLB || typeof card.effectsByLB !== 'object') {
        pushError(errors, 'supportCard', id, 'effectsByLB', 'effectsByLB ausente.');
      } else {
        for (const lb of LB_KEYS) {
          const entry = card.effectsByLB[lb];
          if (!entry || typeof entry !== 'object') {
            pushError(errors, 'supportCard', id, `effectsByLB.${lb}`, 'Nível LB ausente.');
            continue;
          }
          for (const key of REQUIRED_EFFECT_NUMBERS) {
            if (!isFiniteNumber(entry[key])) {
              pushError(
                errors,
                'supportCard',
                id,
                `effectsByLB.${lb}.${key}`,
                'Efeito numérico inválido.'
              );
            }
          }
          if (!entry.statBonus || typeof entry.statBonus !== 'object') {
            pushError(
              errors,
              'supportCard',
              id,
              `effectsByLB.${lb}.statBonus`,
              'statBonus deve ser um objeto.'
            );
          }
        }
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function assertValidMaster(master) {
  const result = validateMaster(master);
  if (!result.valid) {
    const preview = result.errors
      .slice(0, 20)
      .map((e) => `[${e.entity}:${e.id}] ${e.field}: ${e.message}`)
      .join('\n');
    const suffix =
      result.errors.length > 20 ? `\n... e mais ${result.errors.length - 20} erro(s).` : '';
    throw new Error(`Validação do game_master falhou (${result.errors.length} erro(s)):\n${preview}${suffix}`);
  }
  return result;
}
