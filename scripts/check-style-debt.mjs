import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const INDEX_CSS_PATH = resolve(ROOT, 'src/index.css');
const SRC_DIR = resolve(ROOT, 'src');
const COMPONENTS_DIR = resolve(ROOT, 'src/components');

const SHOW_PAIRS = process.argv.includes('--pairs');
const MAX_IMPORTANT = 10;

const ARBITRARY_HEX_RE =
  /\b(?:dark:)?(?:hover:|focus:|active:)?(?:bg|text|border(?:-[trblxy])?|from|via|to|ring|fill|stroke|placeholder:text)-\[#[0-9a-fA-F]{3,8}(?:\/[0-9.]+)?\]/g;

const PAIR_RE =
  /(\b(?:hover:|focus:|placeholder:)?(?:bg|text|border(?:-[trblxy])?|ring|from|via|to)-(?:\[#[0-9a-fA-F]{3,8}(?:\/[0-9.]+)?\]|[a-z]+(?:-[a-z0-9]+)*(?:\/[0-9]+)?))\s+(dark:(?:hover:|focus:|placeholder:)?(?:bg|text|border(?:-[trblxy])?|ring|from|via|to)-(?:\[#[0-9a-fA-F]{3,8}(?:\/[0-9.]+)?\]|[a-z]+(?:-[a-z0-9]+)*(?:\/[0-9]+)?))/g;

const COMPONENT_RULES = [
  {
    id: 'arbitrary-hex',
    label: 'Hex arbitrário',
    regex: ARBITRARY_HEX_RE,
  },
  {
    id: 'raw-rounded',
    label: 'rounded-* cru (use rounded-chip|control|card|pill)',
    regex: /\b(?:sm:|md:|lg:|xl:)?rounded-(?:sm|md|lg|xl|2xl|3xl|full)\b/g,
  },
  {
    id: 'raw-shadow',
    label: 'shadow-* cru (use shadow-paper ou shadow-paper-pressed)',
    regex:
      /\b(?:hover:|focus:|active:)?(?:shadow-(?:sm|md|lg|xl|2xl|inner|\[[^\]]+\])|drop-shadow(?:-[a-z0-9]+)?)\b/g,
  },
  {
    id: 'text-px',
    label: 'text-[Npx] (use text-2xs, text-xs, text-ui, text-sm...)',
    regex: /\b(?:sm:|md:|lg:)?text-\[\d+px\]/g,
  },
  {
    id: 'dark-color',
    label: 'dark: com cor (use tokens semânticos via CSS vars)',
    regex:
      /\bdark:(?:hover:|focus:|active:|group-hover:|placeholder:)?(?:bg|text|border(?:-[trblxy])?|ring|fill|stroke|from|via|to|divide|accent)-[a-zA-Z0-9_[\]/#.-]+/g,
  },
  {
    id: 'tw-palette-color',
    label: 'Cor Tailwind da paleta crua (use tokens semânticos do tema Tracen)',
    regex:
      /\b(?:hover:|focus:|active:|group-hover:|placeholder:|disabled:)?(?:bg|text|border(?:-[trblxy])?|ring|fill|stroke|from|via|to|divide|accent)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/g,
  },
];

// Lista explícita de exceções aprovadas (sincronizada com docs/DECISOES.md).
// Formato: { 'src/components/Arquivo.jsx': { 'rule-id': Set(['classe-exata']) } }
const EXCEPTIONS = {};

function walkFiles(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '__tests__') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, acc);
    } else if (/\.(jsx?|tsx?|css)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

const allSrcFiles = walkFiles(SRC_DIR);

if (SHOW_PAIRS) {
  const pairCounts = new Map();
  const hexCounts = new Map();

  for (const file of allSrcFiles) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (rel === 'src/index.css') continue;
    const content = readFileSync(file, 'utf8');
    let m;
    while ((m = PAIR_RE.exec(content)) !== null) {
      const key = `${m[1]} ${m[2]}`;
      pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
    }
    while ((m = ARBITRARY_HEX_RE.exec(content)) !== null) {
      hexCounts.set(m[0], (hexCounts.get(m[0]) || 0) + 1);
    }
  }

  console.log('=== Pares claro/escuro encontrados (ordenados por frequência) ===');
  for (const [pair, count] of [...pairCounts.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`${String(count).padStart(4)}  ${pair}`);
  }
  console.log('\n=== Classes com hex arbitrário encontradas (ordenadas por frequência) ===');
  for (const [cls, count] of [...hexCounts.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`${String(count).padStart(4)}  ${cls}`);
  }
  process.exit(0);
}

let errors = 0;

// 1. Verificar src/index.css
const indexCss = readFileSync(INDEX_CSS_PATH, 'utf8');
const importantMatches = indexCss.match(/!important/g) || [];
const hasZeroRadiusReset = /border-radius\s*:\s*0\s*!important/.test(indexCss);

console.log(`src/index.css: ${importantMatches.length} !important (limite: ${MAX_IMPORTANT})`);
if (importantMatches.length > MAX_IMPORTANT) {
  console.error(`ERRO: src/index.css excedeu o limite de ${MAX_IMPORTANT} !important.`);
  errors++;
}
if (hasZeroRadiusReset) {
  console.error('ERRO: src/index.css ainda contém regra global border-radius: 0 !important.');
  errors++;
}

// 2. Verificar todo src/components/ contra todas as regras de dívida de estilo
const componentFiles = walkFiles(COMPONENTS_DIR);
const totals = Object.fromEntries(COMPONENT_RULES.map((r) => [r.id, 0]));
let exceptionHits = 0;

for (const file of componentFiles) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const content = readFileSync(file, 'utf8');
  const fileExceptions = EXCEPTIONS[rel] || {};

  for (const rule of COMPONENT_RULES) {
    const matches = content.match(rule.regex) || [];
    if (!matches.length) continue;

    const allowed = fileExceptions[rule.id];
    const disallowed = [];
    for (const token of matches) {
      if (allowed && allowed.has(token)) {
        exceptionHits++;
      } else {
        disallowed.push(token);
      }
    }

    if (disallowed.length > 0) {
      totals[rule.id] += disallowed.length;
      const unique = [...new Set(disallowed)].slice(0, 8).join(', ');
      console.error(
        `ERRO [${rule.id}] em ${rel} (${disallowed.length}x): ${unique}${
          disallowed.length > 8 ? ' ...' : ''
        }`
      );
      errors++;
    }
  }
}

console.log(
  `src/components/ (${componentFiles.length} arquivos): ` +
    COMPONENT_RULES.map((r) => `${r.id}=${totals[r.id]}`).join(' | ') +
    ` | exceções=${exceptionHits}`
);

if (errors > 0) {
  console.error(`FALHA no guarda-corpos de estilo (${errors} ocorrência(s) fora das exceções).`);
  process.exit(1);
}

console.log('SUCESSO: guarda-corpos de estilo aprovado em todo src/components/.');
