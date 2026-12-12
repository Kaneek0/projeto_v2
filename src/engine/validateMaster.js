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

const VALID_SKILL_ROLES = new Set([
  'Velocidade',
  'Aceleração',
  'Recuperação',
  'Largada / Posição',
  'Passiva (Verde)',
  'Tática / Debuff',
]);
const VALID_SKILL_RARITIES = new Set(['white', 'gold', 'unique']);
const VALID_SKILL_DISTANCES = new Set(['Sprint', 'Mile', 'Medium', 'Long']);
const VALID_SKILL_STYLES = new Set(['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']);
const VALID_SKILL_SURFACES = new Set(['Turf', 'Dirt']);
const VALID_CONDITION_PHASES = new Set(['opening', 'middle', 'late', 'passive', 'any']);

/**
 * Valida skill_meta.json mantendo retrocompatibilidade com o formato v1
 * (apenas role/distances/styles/surface/rarity/isEvolved) e validando os campos aditivos v2.
 */
export function validateSkillMeta(skillMeta) {
  const errors = [];

  if (!skillMeta || typeof skillMeta !== 'object') {
    pushError(errors, 'skillMeta', 'root', 'root', 'Objeto skill_meta inválido.');
    return { valid: false, errors };
  }

  if (!skillMeta.byId || typeof skillMeta.byId !== 'object' || Object.keys(skillMeta.byId).length === 0) {
    pushError(errors, 'skillMeta', 'byId', 'byId', 'Mapa byId ausente ou vazio.');
  } else {
    for (const [key, entry] of Object.entries(skillMeta.byId)) {
      const id = entry?.id || key;
      if (!entry || typeof entry !== 'object') {
        pushError(errors, 'skill', id, 'entry', 'Entrada de skill inválida.');
        continue;
      }
      if (typeof entry.id !== 'string' || !entry.id.trim()) {
        pushError(errors, 'skill', id, 'id', 'ID da skill ausente.');
      }
      if (typeof entry.name !== 'string') {
        pushError(errors, 'skill', id, 'name', 'Nome da skill inválido.');
      }
      if (!VALID_SKILL_ROLES.has(entry.role)) {
        pushError(errors, 'skill', id, 'role', `Papel inválido: ${entry.role}`);
      }
      if (!VALID_SKILL_RARITIES.has(entry.rarity)) {
        pushError(errors, 'skill', id, 'rarity', `Raridade inválida: ${entry.rarity}`);
      }
      if (typeof entry.isEvolved !== 'boolean') {
        pushError(errors, 'skill', id, 'isEvolved', 'isEvolved deve ser booleano.');
      }
      if (entry.distances !== null && entry.distances !== undefined) {
        if (!Array.isArray(entry.distances) || entry.distances.some((d) => !VALID_SKILL_DISTANCES.has(d))) {
          pushError(errors, 'skill', id, 'distances', 'distances contém valor inválido.');
        }
      }
      if (entry.styles !== null && entry.styles !== undefined) {
        if (!Array.isArray(entry.styles) || entry.styles.some((s) => !VALID_SKILL_STYLES.has(s))) {
          pushError(errors, 'skill', id, 'styles', 'styles contém valor inválido.');
        }
      }
      if (entry.surface !== null && entry.surface !== undefined && !VALID_SKILL_SURFACES.has(entry.surface)) {
        pushError(errors, 'skill', id, 'surface', `surface inválida: ${entry.surface}`);
      }

      // Campos aditivos v2 (opcionais para compatibilidade v1)
      if (entry.effects !== undefined) {
        if (!Array.isArray(entry.effects)) {
          pushError(errors, 'skill', id, 'effects', 'effects deve ser um array.');
        } else {
          for (const eff of entry.effects) {
            if (!eff || !isFiniteNumber(eff.type) || !isFiniteNumber(eff.value)) {
              pushError(errors, 'skill', id, 'effects', 'Efeito inválido (type/value numérico obrigatório).');
              break;
            }
          }
        }
      }
      if (entry.duration !== undefined && entry.duration !== null && !isFiniteNumber(entry.duration)) {
        pushError(errors, 'skill', id, 'duration', 'duration deve ser número ou null.');
      }
      if (entry.cost !== undefined && entry.cost !== null && !isFiniteNumber(entry.cost)) {
        pushError(errors, 'skill', id, 'cost', 'cost deve ser número ou null.');
      }
      if (entry.groupId !== undefined && entry.groupId !== null && typeof entry.groupId !== 'string') {
        pushError(errors, 'skill', id, 'groupId', 'groupId deve ser string.');
      }
      if (entry.condition !== undefined && entry.condition !== null) {
        if (typeof entry.condition !== 'object' || !VALID_CONDITION_PHASES.has(entry.condition.phase)) {
          pushError(errors, 'skill', id, 'condition.phase', 'condition.phase inválido.');
        }
      }
    }
  }

  if (!skillMeta.byName || typeof skillMeta.byName !== 'object' || Object.keys(skillMeta.byName).length === 0) {
    pushError(errors, 'skillMeta', 'byName', 'byName', 'Índice byName ausente ou vazio.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function assertValidSkillMeta(skillMeta) {
  const result = validateSkillMeta(skillMeta);
  if (!result.valid) {
    const preview = result.errors
      .slice(0, 20)
      .map((e) => `[${e.entity}:${e.id}] ${e.field}: ${e.message}`)
      .join('\n');
    throw new Error(`Validação do skill_meta falhou (${result.errors.length} erro(s)):\n${preview}`);
  }
  return result;
}

const VALID_GOAL_MODES = new Set(['career', 'team_trials']);

/**
 * Valida src/data/meta_decks.json (entries vazio é válido até preenchimento externo).
 */
export function validateMetaDecks(metaDecks) {
  const errors = [];
  if (!metaDecks || typeof metaDecks !== 'object') {
    pushError(errors, 'metaDecks', 'root', 'root', 'Objeto meta_decks inválido.');
    return { valid: false, errors };
  }
  if (!isFiniteNumber(metaDecks.schemaVersion) || metaDecks.schemaVersion < 1) {
    pushError(errors, 'metaDecks', 'root', 'schemaVersion', 'schemaVersion deve ser número >= 1.');
  }
  if (metaDecks.updatedAt !== null && metaDecks.updatedAt !== undefined && typeof metaDecks.updatedAt !== 'string') {
    pushError(errors, 'metaDecks', 'root', 'updatedAt', 'updatedAt deve ser string ISO ou null.');
  }
  if (!Array.isArray(metaDecks.entries)) {
    pushError(errors, 'metaDecks', 'root', 'entries', 'entries deve ser um array.');
    return { valid: false, errors };
  }

  metaDecks.entries.forEach((entry, idx) => {
    const id = entry?.id || `index:${idx}`;
    if (!entry || typeof entry !== 'object') {
      pushError(errors, 'metaDeckEntry', id, 'entry', 'Entrada de meta_decks inválida.');
      return;
    }
    if (typeof entry.scenarioId !== 'string' || !entry.scenarioId.trim()) {
      pushError(errors, 'metaDeckEntry', id, 'scenarioId', 'scenarioId obrigatório.');
    }
    if (!VALID_SKILL_DISTANCES.has(entry.distance)) {
      pushError(errors, 'metaDeckEntry', id, 'distance', `distance inválida: ${entry.distance}`);
    }
    if (!VALID_SKILL_STYLES.has(entry.style)) {
      pushError(errors, 'metaDeckEntry', id, 'style', `style inválido: ${entry.style}`);
    }
    if (entry.goalMode && !VALID_GOAL_MODES.has(entry.goalMode)) {
      pushError(errors, 'metaDeckEntry', id, 'goalMode', `goalMode inválido: ${entry.goalMode}`);
    }
    if (!Array.isArray(entry.keyCardIds)) {
      pushError(errors, 'metaDeckEntry', id, 'keyCardIds', 'keyCardIds deve ser array de strings.');
    }
    if (
      entry.alternativeCardIds !== undefined &&
      (!Array.isArray(entry.alternativeCardIds) ||
        entry.alternativeCardIds.some((cid) => typeof cid !== 'string' || !cid.trim()))
    ) {
      pushError(
        errors,
        'metaDeckEntry',
        id,
        'alternativeCardIds',
        'alternativeCardIds deve ser array de strings.'
      );
    }
    if (entry.umaId !== undefined && (typeof entry.umaId !== 'string' || !entry.umaId.trim())) {
      pushError(errors, 'metaDeckEntry', id, 'umaId', 'umaId deve ser string não vazia.');
    }
    if (!Array.isArray(entry.keySkills)) {
      pushError(errors, 'metaDeckEntry', id, 'keySkills', 'keySkills deve ser array de strings.');
    }
    if (entry.ratio !== undefined && (typeof entry.ratio !== 'object' || Array.isArray(entry.ratio) || entry.ratio === null)) {
      pushError(errors, 'metaDeckEntry', id, 'ratio', 'ratio deve ser objeto tipo->contagem.');
    }
    if (typeof entry.source !== 'string' || !entry.source.trim()) {
      pushError(errors, 'metaDeckEntry', id, 'source', 'source obrigatória.');
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function assertValidMetaDecks(metaDecks) {
  const result = validateMetaDecks(metaDecks);
  if (!result.valid) {
    const preview = result.errors
      .slice(0, 20)
      .map((e) => `[${e.entity}:${e.id}] ${e.field}: ${e.message}`)
      .join('\n');
    throw new Error(`Validação do meta_decks falhou (${result.errors.length} erro(s)):\n${preview}`);
  }
  return result;
}


