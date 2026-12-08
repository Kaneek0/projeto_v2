#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCharacterSkillsLookup,
  buildSupportTitleLookup,
  getUnknownEffectReport,
  mapUmaToolsDataset,
  resetUnknownEffectTracker,
} from '../src/engine/UmaToolsMapper.js';
import { validateMaster } from '../src/engine/validateMaster.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MASTER_PATH = path.resolve(__dirname, '../src/data/game_master.json');

const UMA_MOE_VER_URL = 'https://uma.moe/api/ver';
const UMATOOLS_UMAS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/uma_data.json';
const UMATOOLS_CARDS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/support_hints.json';
const UMATOOLS_TITLES_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/supportCards.json';
const UMATOOLS_CHARS_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/characters.json';

const TIMEOUT_MS = 10000;

async function fetchJsonWithTimeout(url, { optional = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      if (optional) return null;
      throw new Error(`HTTP ${res.status} ao buscar ${url}`);
    }
    return await res.json();
  } catch (err) {
    if (optional) return null;
    if (err?.name === 'AbortError') {
      throw new Error(`Tempo limite (${TIMEOUT_MS} ms) excedido ao buscar ${url}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function diffById(prevItems, nextItems) {
  const prevMap = new Map((prevItems || []).map((item) => [item.id, item]));
  const nextMap = new Map((nextItems || []).map((item) => [item.id, item]));

  const added = [];
  const removed = [];
  const changed = [];

  for (const [id, nextItem] of nextMap.entries()) {
    const prevItem = prevMap.get(id);
    if (!prevItem) {
      added.push(id);
    } else if (JSON.stringify(prevItem) !== JSON.stringify(nextItem)) {
      changed.push(id);
    }
  }

  for (const id of prevMap.keys()) {
    if (!nextMap.has(id)) {
      removed.push(id);
    }
  }

  return { added, removed, changed };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const currentMaster = JSON.parse(fs.readFileSync(MASTER_PATH, 'utf8'));

  resetUnknownEffectTracker();

  const [verData, rawUmas, rawCards, rawTitles, rawChars] = await Promise.all([
    fetchJsonWithTimeout(UMA_MOE_VER_URL, { optional: true }),
    fetchJsonWithTimeout(UMATOOLS_UMAS_URL),
    fetchJsonWithTimeout(UMATOOLS_CARDS_URL),
    fetchJsonWithTimeout(UMATOOLS_TITLES_URL, { optional: true }),
    fetchJsonWithTimeout(UMATOOLS_CHARS_URL, { optional: true }),
  ]);

  const titleLookup = buildSupportTitleLookup(rawTitles || []);
  const charSkillsLookup = buildCharacterSkillsLookup(rawChars || []);

  const mapped = mapUmaToolsDataset(rawUmas, rawCards, {
    serverFilter: 'global',
    titleLookup,
    charSkillsLookup,
  });

  const nextMaster = {
    meta: {
      source: 'uma.moe + daftuyda/UmaTools + umamusumedb',
      server: 'global',
      appVersion: verData?.app_version || currentMaster.meta?.appVersion || '1.36.0',
      resourceVersion: verData?.resource_version || currentMaster.meta?.resourceVersion || '',
      updatedAt: verData?.updated_at || new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    },
    scenarios: currentMaster.scenarios || [],
    umas: mapped.umas,
    supportCards: mapped.supportCards,
  };

  const validation = validateMaster(nextMaster);
  if (!validation.valid) {
    console.error(`Validação falhou com ${validation.errors.length} erro(s):`);
    for (const err of validation.errors.slice(0, 30)) {
      console.error(`  - [${err.entity}:${err.id}] ${err.field}: ${err.message}`);
    }
    process.exit(1);
  }

  const umaDiff = diffById(currentMaster.umas, nextMaster.umas);
  const cardDiff = diffById(currentMaster.supportCards, nextMaster.supportCards);
  const unknownEffects = getUnknownEffectReport();
  const unknownEntries = Object.entries(unknownEffects);

  console.log(`Resumo do sync (${dryRun ? 'dry-run' : 'gravação'}):`);
  console.log(
    `  Umas: ${nextMaster.umas.length} total (+${umaDiff.added.length} novas, -${umaDiff.removed.length} removidas, ~${umaDiff.changed.length} alteradas)`
  );
  console.log(
    `  Cartas: ${nextMaster.supportCards.length} total (+${cardDiff.added.length} novas, -${cardDiff.removed.length} removidas, ~${cardDiff.changed.length} alteradas)`
  );
  console.log(
    `  Versão: app=${nextMaster.meta.appVersion} resource=${nextMaster.meta.resourceVersion}`
  );

  if (unknownEntries.length > 0) {
    console.log('  IDs de efeito desconhecidos encontrados:');
    for (const [id, count] of unknownEntries) {
      console.log(`    - effectId ${id}: ${count} ocorrência(s)`);
    }
  } else {
    console.log('  IDs de efeito desconhecidos: 0');
  }

  if (dryRun) {
    console.log('Modo --dry-run ativo: nenhum arquivo foi alterado.');
    return;
  }

  fs.writeFileSync(MASTER_PATH, `${JSON.stringify(nextMaster, null, 2)}\n`, 'utf8');
  console.log(`Gravado com sucesso em ${path.relative(process.cwd(), MASTER_PATH)}.`);
}

main().catch((err) => {
  console.error('[sync-data] Erro:', err.message);
  process.exit(1);
});
