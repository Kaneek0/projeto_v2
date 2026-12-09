#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/skill_meta.json');
const LOCAL_FALLBACK_PATH = path.resolve(__dirname, '../data/raw/skills_all.json');

const UMATOOLS_SKILLS_URLS = [
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/skills_all.json',
];
const TIMEOUT_MS = 15000;

const DISTANCE_MAP = {
  1: 'Sprint',
  2: 'Mile',
  3: 'Medium',
  4: 'Long',
};

const STYLE_MAP = {
  1: 'FrontRunner',
  2: 'PaceChaser',
  3: 'LateBloomer',
  4: 'EndRunner',
};

const SURFACE_MAP = {
  1: 'Turf',
  2: 'Dirt',
};

export function normalizeSkillName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function extractConditionValues(condStrings, key) {
  const found = new Set();
  const re = new RegExp(`\\b${key}==(\\d+)`, 'g');
  for (const str of condStrings) {
    if (!str) continue;
    let m;
    while ((m = re.exec(str)) !== null) {
      found.add(Number(m[1]));
    }
  }
  return Array.from(found).sort((a, b) => a - b);
}

function deriveRarityAndEvolved(rawSkill) {
  const r = Number(rawSkill.rarity);
  if (r === 6) return { rarity: 'gold', isEvolved: true };
  if (r === 3 || r === 4 || r === 5) return { rarity: 'unique', isEvolved: false };
  if (r === 2) return { rarity: 'gold', isEvolved: false };
  return { rarity: 'white', isEvolved: false };
}

function parseCondition(groups) {
  const condList = groups
    .flatMap((g) => [g.precondition || '', g.condition || ''])
    .filter(Boolean);
  const joined = condList.join(' @ ');

  const isPassive = groups.some((g) => Number(g.base_time) === -1);
  let phase = 'any';
  if (isPassive) {
    phase = 'passive';
  } else if (
    /\b(phase>=2|phase==2|phase_random==2|phase_firsthalf_random==2|phase_laterhalf_random==2|phase_firstquarter_random==2|is_lastspurt==1|lastspurt!=0|is_finalcorner==1|is_finalcorner_random==1|is_finalcorner_laterhalf==1|is_last_straight==1|is_last_straight_onetime==1|last_straight_random==1|remain_distance<=)/.test(
      joined
    )
  ) {
    phase = 'late';
  } else if (
    /\b(phase==1|phase_random==1|phase_firsthalf_random==1|phase_laterhalf_random==1|phase_firstquarter_random==1|phase>=1|distance_rate>=50)/.test(
      joined
    )
  ) {
    phase = 'middle';
  } else if (
    /\b(phase==0|phase_random==0|phase_firsthalf_random==0|phase_laterhalf_random==0|phase_firstquarter_random==0|activate_count_start|is_goodstart|always==1)/.test(
      joined
    )
  ) {
    phase = 'opening';
  }

  let trackShape = null;
  if (/\b(corner==0|straight_random|is_last_straight|last_straight_random)/.test(joined)) {
    trackShape = 'straight';
  } else if (/\b(corner|all_corner_random|corner_random|is_finalcorner)/.test(joined)) {
    trackShape = 'corner';
  } else if (/\b(up_slope|down_slope)/.test(joined)) {
    trackShape = 'slope';
  }

  let position = null;
  if (/\b(blocked_front|blocked_side|is_surrounded)/.test(joined)) {
    position = 'blocked';
  } else if (/\b(is_overtake|change_order_up)/.test(joined)) {
    position = 'overtake';
  } else if (/\b(order==1|order<=|order_rate<=)/.test(joined)) {
    position = 'front';
  } else if (/\b(order>=|order_rate>=|order_rate>)/.test(joined)) {
    position = 'back';
  }

  const rawText = groups
    .map((g) => g.condition)
    .filter(Boolean)
    .join(' @ ');

  return {
    phase,
    position,
    trackShape,
    raw: rawText || null,
  };
}

function extractEffectsAndDuration(groups) {
  const primary = groups[0] || null;
  const baseTime = primary?.base_time;
  let duration = null;
  if (typeof baseTime === 'number' && Number.isFinite(baseTime)) {
    if (baseTime > 0) duration = Number((baseTime / 10000).toFixed(2));
    else if (baseTime === -1) duration = -1;
  }

  const rawEffects = Array.isArray(primary?.effects)
    ? primary.effects
    : groups.flatMap((g) => (Array.isArray(g.effects) ? g.effects : []));

  const effects = rawEffects
    .filter((e) => e && Number.isFinite(Number(e.type)) && Number.isFinite(Number(e.value)))
    .map((e) => ({
      type: Number(e.type),
      value: Number(e.value),
      ...(e.target !== undefined ? { target: Number(e.target) } : {}),
    }));

  return { effects, duration };
}

function deriveRole(rawSkill, effects) {
  const iconStr = String(rawSkill.iconid || '');
  const groups = Array.isArray(rawSkill.condition_groups) ? rawSkill.condition_groups : [];

  if (iconStr.startsWith('10')) return 'Passiva (Verde)';
  if (iconStr.startsWith('30')) return 'Tática / Debuff';
  if (
    iconStr.startsWith('2002') ||
    iconStr.startsWith('2011') ||
    iconStr.startsWith('2028') ||
    iconStr.startsWith('2037')
  ) {
    return 'Recuperação';
  }
  if (
    iconStr.startsWith('2005') ||
    iconStr.startsWith('2006') ||
    iconStr.startsWith('2009') ||
    iconStr.startsWith('2013') ||
    iconStr.startsWith('4001')
  ) {
    return 'Largada / Posição';
  }
  if (
    iconStr.startsWith('2004') ||
    iconStr.startsWith('2012') ||
    iconStr.startsWith('2017') ||
    iconStr.startsWith('2020') ||
    iconStr.startsWith('2030') ||
    iconStr.startsWith('2033')
  ) {
    return 'Aceleração';
  }
  if (iconStr.startsWith('2001')) return 'Velocidade';

  const hasDebuff = effects.some((e) => e.value < 0 && e.target !== undefined);
  if (hasDebuff) return 'Tática / Debuff';

  const isPassive = groups.some((g) => Number(g.base_time) === -1);
  const types = new Set(effects.map((e) => e.type));
  if (isPassive && types.size > 0 && [...types].every((t) => [1, 2, 3, 4, 5, 6, 8].includes(t))) {
    return 'Passiva (Verde)';
  }
  if (types.has(9) && !types.has(27) && !types.has(31)) return 'Recuperação';
  if ((types.has(8) || types.has(10) || types.has(14) || types.has(28)) && !types.has(27) && !types.has(31)) {
    return 'Largada / Posição';
  }
  if (types.has(31) && !types.has(27)) return 'Aceleração';
  return 'Velocidade';
}

function deriveGroupId(rawSkill) {
  if (Array.isArray(rawSkill.parent_skills) && rawSkill.parent_skills.length > 0) {
    return String(rawSkill.parent_skills[rawSkill.parent_skills.length - 1]);
  }
  const idNum = Number(rawSkill.id);
  if (Number.isFinite(idNum) && idNum > 0) {
    return String(Math.floor(idNum / 10));
  }
  return String(rawSkill.id);
}

function buildEntry(rawSkill) {
  const id = String(rawSkill.id);
  const name = rawSkill.name_en || rawSkill.enname || rawSkill.jpname || '';
  const altName = rawSkill.enname && rawSkill.enname !== name ? rawSkill.enname : null;

  const groups = Array.isArray(rawSkill.condition_groups) ? rawSkill.condition_groups : [];
  const condStrings = groups.flatMap((g) => [g.precondition || '', g.condition || '']);

  const distCodes = extractConditionValues(condStrings, 'distance_type');
  const styleCodes = extractConditionValues(condStrings, 'running_style');
  const surfaceCodes = extractConditionValues(condStrings, 'ground_type');

  const distances = distCodes.length ? distCodes.map((c) => DISTANCE_MAP[c]).filter(Boolean) : null;
  const styles = styleCodes.length ? styleCodes.map((c) => STYLE_MAP[c]).filter(Boolean) : null;
  const surfaces = surfaceCodes.map((c) => SURFACE_MAP[c]).filter(Boolean);
  const surface = surfaces.length === 1 ? surfaces[0] : null;

  const { rarity, isEvolved } = deriveRarityAndEvolved(rawSkill);
  const { effects, duration } = extractEffectsAndDuration(groups);
  const condition = parseCondition(groups);
  const role = deriveRole(rawSkill, effects);
  const cost = rawSkill.cost != null && Number.isFinite(Number(rawSkill.cost)) ? Number(rawSkill.cost) : null;
  const rarityRaw =
    rawSkill.rarity != null && Number.isFinite(Number(rawSkill.rarity)) ? Number(rawSkill.rarity) : null;
  const groupId = deriveGroupId(rawSkill);

  return {
    id,
    name,
    altName,
    role,
    distances,
    styles,
    surface,
    rarity,
    rarityRaw,
    isEvolved,
    effects,
    duration,
    condition,
    cost,
    groupId,
  };
}

async function fetchSkillsAll() {
  for (const url of UMATOOLS_SKILLS_URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        return { data: json, source: url };
      }
    } catch {
      // Tenta fallback local
    } finally {
      clearTimeout(timer);
    }
  }

  if (fs.existsSync(LOCAL_FALLBACK_PATH)) {
    console.warn(
      `[build-skill-meta] Não foi possível baixar skills_all.json do UmaTools. Usando arquivo local em ${LOCAL_FALLBACK_PATH}.`
    );
    const raw = JSON.parse(fs.readFileSync(LOCAL_FALLBACK_PATH, 'utf8'));
    return { data: raw, source: 'data/raw/skills_all.json' };
  }

  throw new Error(
    'Não foi possível obter skills_all.json do UmaTools e nenhum arquivo local foi encontrado em data/raw/skills_all.json.'
  );
}

async function main() {
  const { data: rawSkills, source } = await fetchSkillsAll();
  const list = Array.isArray(rawSkills) ? rawSkills : Object.values(rawSkills || {});

  const byId = {};
  const byName = {};

  function registerSkill(rawSkill) {
    if (!rawSkill || rawSkill.id == null) return;
    const entry = buildEntry(rawSkill);
    const compact = {
      id: entry.id,
      name: entry.name,
      role: entry.role,
      distances: entry.distances,
      styles: entry.styles,
      surface: entry.surface,
      rarity: entry.rarity,
      rarityRaw: entry.rarityRaw,
      isEvolved: entry.isEvolved,
      effects: entry.effects,
      duration: entry.duration,
      condition: entry.condition,
      cost: entry.cost,
      groupId: entry.groupId,
    };
    byId[entry.id] = compact;

    // Prioriza entradas não-herdadas quando há nomes duplicados
    const keys = [normalizeSkillName(entry.name), normalizeSkillName(entry.altName)].filter(
      Boolean
    );
    for (const key of keys) {
      if (!byName[key] || !rawSkill.inherited) {
        byName[key] = entry.id;
      }
    }
  }

  for (const skill of list) {
    registerSkill(skill);
    if (skill.gene_version && typeof skill.gene_version === 'object') {
      registerSkill(skill.gene_version);
    }
  }

  const output = {
    meta: {
      schemaVersion: 2,
      source,
      generatedAt: new Date().toISOString(),
      skillCount: Object.keys(byId).length,
      nameIndexCount: Object.keys(byName).length,
    },
    byId,
    byName,
  };

  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(
    `[build-skill-meta] Gerado ${path.relative(process.cwd(), OUTPUT_PATH)} com ${output.meta.skillCount} skills (${output.meta.nameIndexCount} nomes indexados) a partir de ${source}.`
  );
}

main().catch((err) => {
  console.error('[build-skill-meta] Erro:', err.message);
  process.exit(1);
});
