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
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/assets/skills_all.json',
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

function deriveRole(rawSkill) {
  const iconStr = String(rawSkill.iconid || '');
  const groups = Array.isArray(rawSkill.condition_groups) ? rawSkill.condition_groups : [];
  const effects = groups.flatMap((g) => (Array.isArray(g.effects) ? g.effects : []));

  if (iconStr.startsWith('10')) return 'Passiva (Verde)';
  if (iconStr.startsWith('30')) return 'Tática / Debuff';
  if (iconStr.startsWith('2002')) return 'Recuperação';
  if (iconStr.startsWith('2005') || iconStr.startsWith('2006')) return 'Largada / Posição';
  if (iconStr.startsWith('2004')) return 'Aceleração';
  if (iconStr.startsWith('2001')) return 'Velocidade';

  const hasDebuff = effects.some((e) => Number(e.value) < 0 && e.target !== undefined);
  if (hasDebuff) return 'Tática / Debuff';

  const types = new Set(effects.map((e) => Number(e.type)));
  if (types.size > 0 && [...types].every((t) => [1, 2, 3, 4, 5, 6, 8].includes(t))) {
    return 'Passiva (Verde)';
  }
  if (types.has(9) && !types.has(27) && !types.has(31)) return 'Recuperação';
  if ((types.has(10) || types.has(14) || types.has(28)) && !types.has(27) && !types.has(31)) {
    return 'Largada / Posição';
  }
  if (types.has(31) && !types.has(27)) return 'Aceleração';
  return 'Velocidade';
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
  const role = deriveRole(rawSkill);

  return {
    id,
    name,
    altName,
    role,
    distances,
    styles,
    surface,
    rarity,
    isEvolved,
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
      // Tenta próxima URL ou fallback local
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
      isEvolved: entry.isEvolved,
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
