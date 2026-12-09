#!/usr/bin/env node
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REF_PATH = path.join(ROOT, 'src', 'data', 'reference_rankings.json');

/**
 * Permite importar módulos ESM do estilo Vite (imports relativos sem ".js"
 * e imports de JSON sem "with { type: 'json' }") em Node puro sem deps externas.
 */
function installViteStyleNodeHooks() {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        context.parentURL?.startsWith('file://')
      ) {
        const parentDir = path.dirname(fileURLToPath(context.parentURL));
        const candidate = path.resolve(parentDir, specifier);
        if (!fs.existsSync(candidate) && fs.existsSync(`${candidate}.js`)) {
          return nextResolve(pathToFileURL(`${candidate}.js`).href, context);
        }
        if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
          const indexJs = path.join(candidate, 'index.js');
          if (fs.existsSync(indexJs)) {
            return nextResolve(pathToFileURL(indexJs).href, context);
          }
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.endsWith('.json') && url.startsWith('file://')) {
        const filePath = fileURLToPath(url);
        const raw = fs.readFileSync(filePath, 'utf8');
        return {
          format: 'module',
          shortCircuit: true,
          source: `export default ${raw};`,
        };
      }
      return nextLoad(url, context);
    },
  });
}

/**
 * Calcula correlação de Spearman (rho em [-1, 1]) para duas listas ordenadas de IDs.
 * Considera a interseção comum dos IDs presentes nos dois rankings.
 */
export function computeSpearman(referenceIds, engineIds) {
  const engineRank = new Map();
  engineIds.forEach((id, idx) => engineRank.set(id, idx + 1));

  const common = referenceIds.filter((id) => engineRank.has(id));
  const n = common.length;
  if (n < 2) {
    return { rho: null, commonCount: n };
  }

  const refOrder = [...common];
  const engOrder = [...common].sort((a, b) => engineRank.get(a) - engineRank.get(b));
  const engCompactRank = new Map(engOrder.map((id, idx) => [id, idx + 1]));

  let sumD2 = 0;
  refOrder.forEach((id, idx) => {
    const rRef = idx + 1;
    const rEng = engCompactRank.get(id);
    const d = rRef - rEng;
    sumD2 += d * d;
  });

  const rho = 1 - (6 * sumD2) / (n * (n * n - 1));
  return { rho: Number(rho.toFixed(4)), commonCount: n };
}

function computeTopKOverlap(referenceIds, engineIds, k = 6) {
  const topRef = new Set(referenceIds.slice(0, k));
  const topEng = engineIds.slice(0, k);
  const hits = topEng.filter((id) => topRef.has(id)).length;
  const denom = Math.min(k, topRef.size || k);
  return denom > 0 ? Number((hits / denom).toFixed(4)) : 0;
}

async function main() {
  if (!fs.existsSync(REF_PATH)) {
    console.warn(
      `[calibrate-engine] Aviso: arquivo opcional "${path.relative(ROOT, REF_PATH)}" não encontrado.`
    );
    console.warn(
      '[calibrate-engine] Crie o JSON com { "source": "...", "updatedAt": "YYYY-MM-DD", "cards": [...], "decks": [...] } para medir a correlação com o motor.'
    );
    process.exit(0);
  }

  let referenceData;
  try {
    referenceData = JSON.parse(fs.readFileSync(REF_PATH, 'utf8'));
  } catch (err) {
    console.error(`[calibrate-engine] Erro ao ler JSON de referência: ${err.message}`);
    process.exit(1);
  }

  installViteStyleNodeHooks();
  const { GameRepository } = await import('../src/engine/GameRepository.js');
  const { RecommendationEngine } = await import('../src/engine/RecommendationEngine.js');

  const repo = new GameRepository({ localStorage: null });
  await repo.init();
  const engine = new RecommendationEngine(repo);
  const allCards = repo.getAllSupportCards();
  const allMlbCards = allCards.map((c) => ({
    cardId: c.id,
    uncapLevel: 4,
    cardLevel: c.rarity === 'SSR' ? 50 : c.rarity === 'SR' ? 45 : 40,
  }));

  console.log(
    `[calibrate-engine] Referência: ${referenceData.source || 'sem fonte'} (atualizada em ${referenceData.updatedAt || 'N/D'})`
  );

  const cardCorrelations = [];
  for (const entry of referenceData.cards || []) {
    const scenarioId = entry.scenarioId || 'scenario_grandmasters';
    const distance = entry.distance || 'Medium';
    const style = entry.style || 'PaceChaser';
    const surface = entry.surface || 'Turf';
    const cardType = entry.cardType || null;
    const refIds = entry.ranking || [];

    const filtered = allMlbCards.filter((oc) => {
      if (!cardType) return true;
      const master = repo.getSupportCard(oc.cardId);
      return master?.cardType === cardType;
    });

    const scored = filtered
      .map((oc) =>
        engine.scoreCardForBuild(oc, repo.getSupportCard(oc.cardId), {
          distance,
          style,
          surface,
          scenarioId,
          goalMode: entry.goalMode || 'career',
        })
      )
      .sort((a, b) => (b.buildScore || 0) - (a.buildScore || 0));

    const engineIds = scored.map((s) => s.cardId);
    const { rho, commonCount } = computeSpearman(refIds, engineIds);
    const top5Overlap = computeTopKOverlap(refIds, engineIds, 5);

    if (rho !== null) cardCorrelations.push(rho);
    console.log(
      `  [Cartas] ${entry.label || `${scenarioId}/${distance}/${style}${cardType ? `/${cardType}` : ''}`} -> Spearman rho=${rho ?? 'N/A'} (comuns=${commonCount}), Top-5=${(top5Overlap * 100).toFixed(0)}%`
    );
  }

  const deckOverlaps = [];
  for (const entry of referenceData.decks || []) {
    const umaId = entry.umaId || 'uma_100101';
    const scenarioId = entry.scenarioId || 'scenario_grandmasters';
    const distance = entry.distance || 'Medium';
    const style = entry.style || 'PaceChaser';
    const surface = entry.surface || 'Turf';
    const refDeck = entry.cardIds || [];

    const bundle = engine.generateBestDecks(
      { ownedUmas: [{ umaId, starUnlock: 4, potentialLevel: 3 }], ownedCards: allMlbCards },
      umaId,
      scenarioId,
      distance,
      style,
      surface,
      entry.goalMode || 'career'
    );
    const engDeck = (bundle.primaryDeck?.recommendedDeck || []).map((c) => c.cardId);
    const overlap = computeTopKOverlap(refDeck, engDeck, 6);
    deckOverlaps.push(overlap);
    console.log(
      `  [Deck] ${entry.label || `${umaId}/${scenarioId}/${distance}/${style}`} -> Sobreposição=${(overlap * 100).toFixed(0)}% (${Math.round(overlap * 6)}/6 cartas)`
    );
  }

  if (cardCorrelations.length > 0) {
    const meanRho = cardCorrelations.reduce((s, v) => s + v, 0) / cardCorrelations.length;
    console.log(`[calibrate-engine] Spearman médio (cartas): ${meanRho.toFixed(4)}`);
  }
  if (deckOverlaps.length > 0) {
    const meanOv = deckOverlaps.reduce((s, v) => s + v, 0) / deckOverlaps.length;
    console.log(`[calibrate-engine] Sobreposição média (decks): ${(meanOv * 100).toFixed(1)}%`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  main().catch((err) => {
    console.error('[calibrate-engine] Falha inesperada:', err);
    process.exit(1);
  });
}
