import { GOLD_SKILLS, SKILL_OVERRIDES } from '../../data/skillTables';

let evolvedSkillsByName = {};
let evolvedByUmaRawId = {};
let skillMetaById = {};
let skillMetaByName = {};
let skillMetaLoadPromise = null;

export function setEvolvedSkillsData(data) {
  if (!data) return;
  evolvedSkillsByName = data.byEvolvedName || {};
  evolvedByUmaRawId = data.byUmaRawId || {};
}

export function setSkillMetaData(data) {
  if (!data) return;
  skillMetaById = data.byId || {};
  skillMetaByName = data.byName || {};
}

export function loadSkillMetaData() {
  if (!skillMetaLoadPromise) {
    skillMetaLoadPromise = import('../../data/skill_meta.json').then((mod) => {
      const resolved = mod.default || mod || {};
      setSkillMetaData(resolved);
      return resolved;
    });
  }
  return skillMetaLoadPromise;
}

export function getEvolvedSkillsByName() {
  return evolvedSkillsByName;
}

const warnedSkillMetaFallbacks = new Set();

function normalizeSkillKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function lookupSkillMeta(skillIdOrName) {
  if (skillIdOrName == null || skillIdOrName === '') return null;
  const raw = String(skillIdOrName).trim();
  if (skillMetaById[raw]) return skillMetaById[raw];
  const normalized = normalizeSkillKey(raw);
  const id = skillMetaByName[normalized];
  return id ? skillMetaById[id] || null : null;
}

function warnSkillMetaFallback(fnName, input) {
  const isDev = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);
  if (!isDev) return;
  const key = `${fnName}:${input}`;
  if (warnedSkillMetaFallbacks.has(key)) return;
  warnedSkillMetaFallbacks.add(key);
  console.warn(`[SkillRecommender] Fallback por nome em ${fnName} para "${input}" (ausente em skill_meta).`);
}

export function getEvolvedSkillsForUma(uma) {
  if (!uma) return [];
  if (Array.isArray(uma.evolvedSkills) && uma.evolvedSkills.length > 0) {
    return uma.evolvedSkills;
  }
  const rawKey = String(uma.rawId || String(uma.id || '').replace(/^uma_/, ''));
  return evolvedByUmaRawId[rawKey] || [];
}

function fallbackDetectDistanceFromName(name) {
  const lower = String(name || '').toLowerCase();
  if (/\bsprint\b|\bsprinting\b|\bturbo sprint\b|\bhuge lead\b|\bstaggering lead\b/.test(lower)) {
    return ['Sprint'];
  }
  if (/\bmile\b|\bshifting gears\b|\bchanging gears\b|\bupdrafters\b|\bfurious feat\b/.test(lower)) {
    return ['Mile'];
  }
  if (/\bmedium\b|\bup-tempo\b|\bkiller tunes\b|\bdominator\b/.test(lower)) {
    return ['Medium'];
  }
  if (/\blong\b|\bcooldown\b|\bdeep breaths\b|\binnate experience\b|\bvanguard spirit\b/.test(lower)) {
    return ['Long'];
  }
  return null;
}

function fallbackDetectStyleFromName(name) {
  const lower = String(name || '').toLowerCase();
  if (/front runner|front runners|\btrick \(front\)/.test(lower)) return ['FrontRunner'];
  if (/pace chaser|pace chasers/.test(lower)) return ['PaceChaser'];
  if (/late surger|late surgers|outer swell|rising dragon/.test(lower)) return ['LateBloomer'];
  if (/end closer|end closers|trick \(rear\)/.test(lower)) return ['EndRunner'];
  return null;
}

function fallbackDetectRoleFromName(name) {
  const lower = String(name || '').toLowerCase();
  if (
    /^(right-handed|left-handed|firm conditions|wet conditions|sunny days|cloudy days|rainy days|snowy days|spring runner|summer runner|fall runner|winter runner|standard distance|non-standard distance|inner post|outer post|lone wolf|maverick|sympathy|competitive spirit|long shot|target in sight|muddy|tokyo|nakayama|kyoto|hanshin|sapporo|hakodate|kokura|oi|kawasaki|spring spectacle|fall frenzy|right-handed demon)/.test(
      lower
    )
  ) {
    return 'Passiva (Verde)';
  }
  if (
    /^(flustered|hesitant|subdued|frenzied|tether|intimidate|disorient|dazzling disorientation|murmur|mystifying murmur|sharp gaze|all-seeing eyes|intense gaze|petrifying gaze|stamina eater|stamina siphon|speed eater|trick |dominator|watchful eye|keen eye|hawkeye|clairvoyance|blinding flash|tantalizing trick|overwhelming pressure)/.test(
      lower
    )
  ) {
    return 'Tática / Debuff';
  }
  if (
    /(recovery|maestro|gourmand|hydrate|cooldown|deep breaths|breath of fresh air|stamina to spare|passing pro|after-school stroll|triple 7s|extra tank|calm in a crowd|a small breather|second wind|shake it out|go-home specialist|sleeping lion|iron will|indomitable|unyielding|lay low|calm and collected|vip pass|serenity|of calm mind)/.test(
      lower
    )
  ) {
    return 'Recuperação';
  }
  if (
    /(groundwork|early lead|taking the lead|focus|concentration|dodging danger|prudent positioning|center stage|lane legerdemain|lead the charge|opening gambit|restart)/.test(
      lower
    )
  ) {
    return 'Largada / Posição';
  }
  if (
    /(acceleration|spurt|encroaching shadow|unrestrained|final push|on your left|slick surge|furious feat|updrafters|no stopping me|nimble navigator|straight descent|determined descent|head-on|sprinting gear|turbo sprint|technician|corner connoisseur|tactical tweak|masterful gambit|highlander|all i've got|miraculous step|no looking back)/.test(
      lower
    )
  ) {
    return 'Aceleração';
  }
  return 'Velocidade';
}

export function detectDistanceFromName(name) {
  const meta = lookupSkillMeta(name);
  if (meta) return meta.distances;
  warnSkillMetaFallback('detectDistanceFromName', name);
  return fallbackDetectDistanceFromName(name);
}

export function detectStyleFromName(name) {
  const meta = lookupSkillMeta(name);
  if (meta) return meta.styles;
  warnSkillMetaFallback('detectStyleFromName', name);
  return fallbackDetectStyleFromName(name);
}

export function detectRoleFromName(name) {
  const meta = lookupSkillMeta(name);
  if (meta) return meta.role;
  warnSkillMetaFallback('detectRoleFromName', name);
  return fallbackDetectRoleFromName(name);
}

export function isNonSkillStatHint(name) {
  const text = String(name || '').trim();
  if (!text) return false;
  if (lookupSkillMeta(text)) return false;
  const isStatHint = /^Initial .+ bonus$/i.test(text);
  if (!isStatHint) {
    warnSkillMetaFallback('isNonSkillStatHint', text);
  }
  return isStatHint;
}

export function classifySkill(skillName, isGoldHint = false, isEvolvedHint = false, skillId = null) {
  const skillMeta = lookupSkillMeta(skillId || skillName);
  const override = SKILL_OVERRIDES[skillName];
  const evolvedInfo = evolvedSkillsByName[skillName] || null;
  const isEvolved = Boolean(isEvolvedHint || evolvedInfo || skillMeta?.isEvolved);
  const isGold =
    isGoldHint ||
    isEvolved ||
    skillMeta?.rarity === 'gold' ||
    GOLD_SKILLS.has(skillName);

  if (override) {
    return {
      skillName,
      role: override.role,
      distances: override.distances,
      styles: override.styles,
      surface: override.surface || skillMeta?.surface || null,
      isGold,
      isEvolved,
      baseSkillName: evolvedInfo?.baseSkillName || null,
      evoDesc: evolvedInfo?.desc || null,
      evoConditions: evolvedInfo?.conditionsText || null,
      evoUmas: evolvedInfo?.umaNames || [],
      basePower: override.basePower + (isGold ? 6 : 0) + (isEvolved ? 8 : 0),
      reason: override.reason,
      effects: skillMeta?.effects || null,
      duration: skillMeta?.duration ?? null,
      condition: skillMeta?.condition || null,
      cost: skillMeta?.cost ?? null,
      groupId: skillMeta?.groupId || null,
    };
  }

  if (evolvedInfo) {
    const baseOverride = SKILL_OVERRIDES[evolvedInfo.baseSkillName] || null;
    const baseSkillMeta = !baseOverride && evolvedInfo.baseSkillName
      ? lookupSkillMeta(evolvedInfo.baseSkillName)
      : null;
    const baseMeta = !baseOverride && evolvedInfo.baseSkillName
      ? {
          role: baseSkillMeta?.role || detectRoleFromName(evolvedInfo.baseSkillName),
          distances:
            baseSkillMeta !== null
              ? baseSkillMeta.distances
              : detectDistanceFromName(evolvedInfo.baseSkillName),
          styles:
            baseSkillMeta !== null
              ? baseSkillMeta.styles
              : detectStyleFromName(evolvedInfo.baseSkillName),
          surface:
            baseSkillMeta?.surface ??
            (evolvedInfo.baseSkillName.toLowerCase().includes('dirt') ? 'Dirt' : null),
        }
      : null;

    const role = evolvedInfo.role || baseOverride?.role || baseMeta?.role || 'Velocidade';
    const distances = evolvedInfo.distances ?? baseOverride?.distances ?? baseMeta?.distances ?? null;
    const styles = evolvedInfo.styles ?? baseOverride?.styles ?? baseMeta?.styles ?? null;
    const surface = evolvedInfo.surface ?? baseOverride?.surface ?? baseMeta?.surface ?? null;

    let baseGoldPower = baseOverride ? baseOverride.basePower + 6 : 90;
    if (!baseOverride && role === 'Passiva (Verde)') baseGoldPower = 82;
    if (!baseOverride && role === 'Tática / Debuff') baseGoldPower = 72;

    const basePower = Math.min(114, baseGoldPower + 8);
    const umaOwnerText =
      evolvedInfo.umaNames?.length > 0 ? ` (${evolvedInfo.umaNames.join(', ')})` : '';
    const reason = `Versão Aprimorada (Rosa) de ${evolvedInfo.baseSkillName}${umaOwnerText}: ${evolvedInfo.desc} · Requisito: ${evolvedInfo.conditionsText}.`;

    return {
      skillName,
      role,
      distances,
      styles,
      surface,
      isGold: true,
      isEvolved: true,
      baseSkillName: evolvedInfo.baseSkillName,
      evoDesc: evolvedInfo.desc,
      evoConditions: evolvedInfo.conditionsText,
      evoUmas: evolvedInfo.umaNames || [],
      basePower,
      reason,
      effects: skillMeta?.effects || baseSkillMeta?.effects || null,
      duration: skillMeta?.duration ?? baseSkillMeta?.duration ?? null,
      condition: skillMeta?.condition || baseSkillMeta?.condition || null,
      cost: skillMeta?.cost ?? baseSkillMeta?.cost ?? null,
      groupId: skillMeta?.groupId || baseSkillMeta?.groupId || null,
    };
  }

  let role;
  let distances;
  let styles;
  let surface;

  if (skillMeta) {
    role = skillMeta.role;
    distances = skillMeta.distances;
    styles = skillMeta.styles;
    surface = skillMeta.surface;
  } else {
    warnSkillMetaFallback('classifySkill', skillName);
    role = fallbackDetectRoleFromName(skillName);
    distances = fallbackDetectDistanceFromName(skillName);
    styles = fallbackDetectStyleFromName(skillName);
    const lower = String(skillName || '').toLowerCase();
    surface =
      lower.includes('dirt') || lower.includes('sands') || lower.includes('muddy') ? 'Dirt' : null;
  }

  let basePower = isGold ? 84 : 68;
  if (role === 'Passiva (Verde)') basePower = isGold ? 78 : 65;
  if (role === 'Tática / Debuff') basePower = isGold ? 68 : 48;

  // Ajuste preliminar pela magnitude real em skill_meta.json quando disponível (Fase 1; substituído por skillValue em Fase 2)
  if (skillMeta?.effects?.length > 0) {
    const primaryEffect = skillMeta.effects[0];
    if (role === 'Velocidade' && primaryEffect.type === 27) {
      const durFactor = skillMeta.duration > 0 ? Math.min(1.25, skillMeta.duration / 2.4) : 1;
      basePower = Math.round(Math.min(104, (primaryEffect.value >= 3500 ? 90 : 74) * Math.max(0.85, durFactor)));
    } else if (role === 'Aceleração' && primaryEffect.type === 31) {
      basePower = primaryEffect.value >= 3500 ? 92 : 76;
    } else if (role === 'Recuperação' && primaryEffect.type === 9 && primaryEffect.value > 0) {
      basePower = primaryEffect.value >= 500 ? 92 : 74;
    }
  }

  let reason = `Skill de ${role.toLowerCase()} compatível com a build.`;
  if (role === 'Passiva (Verde)') {
    reason = isGold
      ? 'Passiva verde Gold que reforça atributos em condições específicas de pista/clima.'
      : 'Passiva barata para complementar atributos de pista e ativar Groundwork.';
  } else if (role === 'Tática / Debuff') {
    reason = 'Skill tática situacional para reduzir o ritmo de adversárias.';
  } else if (role === 'Recuperação') {
    reason = 'Ajuda a estabilizar o consumo de Stamina até a reta final.';
  } else if (role === 'Aceleração') {
    reason = 'Impulsiona a aceleração na transição para o sprint final.';
  } else if (role === 'Largada / Posição') {
    reason =
      skillMeta?.effects?.some((e) => e.type === 8)
        ? 'Skill ativa de campo de visão e posicionamento (evita bloqueios; não é passiva verde).'
        : 'Melhora largada, troca de faixa ou posicionamento na corrida.';
  }

  return {
    skillName,
    role,
    distances,
    styles,
    surface,
    isGold,
    isEvolved,
    baseSkillName: null,
    evoDesc: null,
    evoConditions: null,
    evoUmas: [],
    basePower,
    reason,
    effects: skillMeta?.effects || null,
    duration: skillMeta?.duration ?? null,
    condition: skillMeta?.condition || null,
    cost: skillMeta?.cost ?? null,
    groupId: skillMeta?.groupId || null,
  };
}

export function evaluateSkillFit(
  skillName,
  { distance, style, surface = 'Turf', isGoldHint = false, isEvolvedHint = false, goalMode = 'career' }
) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;

  const meta = classifySkill(skillName, isGoldHint, isEvolvedHint);

  if (meta.distances && !meta.distances.includes(distance)) {
    return null;
  }
  if (meta.styles && !meta.styles.includes(style)) {
    return null;
  }
  if (meta.surface && meta.surface !== surface) {
    return null;
  }

  let score = meta.basePower;

  // Distance + Role weighting
  if (meta.role === 'Recuperação') {
    if (distance === 'Sprint') return null; // Sprint doesn't need recovery skills
    if (distance === 'Mile') score -= 24; // Low priority in Mile
    if (distance === 'Medium') score += meta.isGold ? 6 : 2;
    if (distance === 'Long') score += meta.isGold ? 10 : 8;
  }

  if (meta.role === 'Largada / Posição') {
    if (style === 'FrontRunner') {
      score += meta.isGold || skillName === 'Groundwork' ? 6 : 3;
    } else if (style === 'EndRunner' && skillName === 'Focus') {
      score -= 18;
    }
  }

  if (meta.role === 'Passiva (Verde)') {
    if (style === 'FrontRunner') score += 4; // Counts toward Groundwork
  }

  // Goal Mode weighting (Modo Carreira vs Team Trials)
  if (goalMode === 'team_trials') {
    if (meta.isGold) score += 8;
    if (meta.isEvolved) score += 4;
    if (meta.role === 'Largada / Posição') score += 6;
    if (meta.role === 'Passiva (Verde)') {
      score -= style === 'FrontRunner' ? 10 : 18;
    }
    if (meta.role === 'Tática / Debuff') score -= 12;
  } else {
    if (meta.role === 'Recuperação' && (distance === 'Medium' || distance === 'Long')) {
      score += 3; // Career race safety margin
    }
  }

  // Bonus for direct match with target distance or style
  if (meta.distances && meta.distances.includes(distance)) score += 3;
  if (meta.styles && meta.styles.includes(style)) score += 4;

  return {
    ...meta,
    fitScore: Math.min(meta.isEvolved ? 128 : 120, Math.round(score)),
  };
}

export function getSkillTier(score) {
  if (score >= 96) return 'S+';
  if (score >= 86) return 'S';
  if (score >= 76) return 'A';
  if (score >= 62) return 'B';
  return 'C';
}
