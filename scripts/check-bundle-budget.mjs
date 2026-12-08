import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

// Orçamentos em bytes (alinhados com docs/DECISOES.md)
const MAX_ENTRY_JS_BYTES = 500 * 1024; // 500 KiB
const MAX_INITIAL_JS_BYTES = 1200 * 1024; // 1.2 MiB (index + vendor + runtime no carregamento inicial)
const FORBIDDEN_INITIAL_CHUNKS = [
  /^game_master-/,
  /^skill_meta-/,
  /^support_events_data-/,
  /^evolved_skills_data-/,
];

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} kB`;
}

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('[check:bundle] dist/index.html não encontrado. Execute `npm run build` antes.');
  process.exit(1);
}

const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

// Extrai <script type="module" src="..."> e <link rel="modulepreload" href="...">
const initialAssets = new Set();
const scriptRegex = /<script[^>]+type="module"[^>]+src="([^"]+)"/g;
const preloadRegex = /<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g;

for (const regex of [scriptRegex, preloadRegex]) {
  let match;
  while ((match = regex.exec(html)) !== null) {
    const assetPath = match[1].replace(/^\//, '');
    if (assetPath.endsWith('.js')) {
      initialAssets.add(assetPath);
    }
  }
}

if (initialAssets.size === 0) {
  console.error('[check:bundle] Nenhum chunk JS inicial encontrado em dist/index.html.');
  process.exit(1);
}

let entryJsBytes = 0;
let entryJsFile = '';
let totalInitialJsBytes = 0;
let totalInitialGzipBytes = 0;
const errors = [];

console.log('[check:bundle] Chunks JS carregados na inicialização (dist/index.html):');

for (const relPath of Array.from(initialAssets).sort()) {
  const fullPath = path.join(DIST_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Asset inicial referenciado em dist/index.html não existe: ${relPath}`);
    continue;
  }

  const content = fs.readFileSync(fullPath);
  const rawBytes = content.byteLength;
  const gzipBytes = zlib.gzipSync(content).byteLength;
  const baseName = path.basename(relPath);

  totalInitialJsBytes += rawBytes;
  totalInitialGzipBytes += gzipBytes;

  if (/^index-.*\.js$/.test(baseName)) {
    entryJsBytes = rawBytes;
    entryJsFile = baseName;
  }

  for (const forbidden of FORBIDDEN_INITIAL_CHUNKS) {
    if (forbidden.test(baseName)) {
      errors.push(
        `Chunk pesado "${baseName}" (${formatKb(rawBytes)}) não pode estar no carregamento inicial (dist/index.html).`
      );
    }
  }

  console.log(`  - ${baseName}: ${formatKb(rawBytes)} (gzip ${formatKb(gzipBytes)})`);
}

console.log(
  `[check:bundle] Total JS inicial: ${formatKb(totalInitialJsBytes)} (gzip ${formatKb(totalInitialGzipBytes)}) | limite: ${formatKb(MAX_INITIAL_JS_BYTES)}`
);

if (!entryJsFile) {
  errors.push('Chunk principal index-*.js não encontrado em dist/index.html.');
} else if (entryJsBytes > MAX_ENTRY_JS_BYTES) {
  errors.push(
    `Chunk principal ${entryJsFile} excedeu o orçamento: ${formatKb(entryJsBytes)} > ${formatKb(MAX_ENTRY_JS_BYTES)}.`
  );
}

if (totalInitialJsBytes > MAX_INITIAL_JS_BYTES) {
  errors.push(
    `JS inicial total excedeu o orçamento: ${formatKb(totalInitialJsBytes)} > ${formatKb(MAX_INITIAL_JS_BYTES)}.`
  );
}

if (errors.length > 0) {
  console.error('\n[check:bundle] FALHA no orçamento de bundle:');
  errors.forEach((err) => console.error(`  ✗ ${err}`));
  process.exit(1);
}

console.log(
  `[check:bundle] SUCESSO: entry (${entryJsFile} = ${formatKb(entryJsBytes)} <= ${formatKb(MAX_ENTRY_JS_BYTES)}) e JS inicial total (${formatKb(totalInitialJsBytes)} <= ${formatKb(MAX_INITIAL_JS_BYTES)}) dentro do orçamento.`
);
