import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CSS_PATH = resolve(process.cwd(), 'src/index.css');
const css = readFileSync(CSS_PATH, 'utf8');

function extractVarsFromBlock(selectorRegex) {
  const match = css.match(selectorRegex);
  if (!match) {
    throw new Error(`Bloco CSS não encontrado para ${selectorRegex}`);
  }
  const vars = {};
  for (const [, name, value] of match[1].matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    vars[name] = value.toUpperCase();
  }
  return vars;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const tracen = extractVarsFromBlock(/:root,[\s\S]*?\{([\s\S]*?)\n\s*\}/);
const midnight = {
  ...tracen,
  ...extractVarsFromBlock(/html\[data-theme='midnight'\]\s*\{([\s\S]*?)\n\s*\}/),
};
const obsidian = {
  ...tracen,
  ...extractVarsFromBlock(/html\[data-theme='obsidian'\]\s*\{([\s\S]*?)\n\s*\}/),
};
const abyss = {
  ...tracen,
  ...extractVarsFromBlock(/html\[data-theme='abyss'\]\s*\{([\s\S]*?)\n\s*\}/),
};

const SCENARIO_IDS = [
  'scenario_grandmasters',
  'scenario_grand_live',
  'scenario_mnt',
  'scenario_unity_cup',
  'scenario_ura',
];

const scenariosDark = {};
for (const id of SCENARIO_IDS) {
  scenariosDark[id] = extractVarsFromBlock(
    new RegExp(`\\[data-scenario=['"]${id}['"]\\][^\\{]*\\{([\\s\\S]*?)\\}`)
  );
}

const BASE_PAIRS = [
  ['ink sobre canvas', '--ink', '--canvas'],
  ['ink sobre surface', '--ink', '--surface'],
  ['ink sobre subsurface', '--ink', '--subsurface'],
  ['ink sobre raised', '--ink', '--raised'],
  ['ink-secondary sobre canvas', '--ink-secondary', '--canvas'],
  ['ink-secondary sobre surface', '--ink-secondary', '--surface'],
  ['ink-secondary sobre subsurface', '--ink-secondary', '--subsurface'],
  ['ink-secondary sobre raised', '--ink-secondary', '--raised'],
  ['ink-muted sobre canvas', '--ink-muted', '--canvas'],
  ['ink-muted sobre surface', '--ink-muted', '--surface'],
  ['ink-muted sobre subsurface (badge fraco / legenda)', '--ink-muted', '--subsurface'],
  ['ink-muted sobre raised', '--ink-muted', '--raised'],
  ['turf-on sobre turf-solid', '--turf-on', '--turf-solid'],
  ['ink sobre turf-on (badge selecionado)', '--ink', '--turf-on'],
  ['turf sobre surface', '--turf', '--surface'],
  ['turf sobre raised', '--turf', '--raised'],
  ['turf sobre turf-bg (badge forte)', '--turf', '--turf-bg'],
  ['sakura-on sobre sakura-solid', '--sakura-on', '--sakura-solid'],
  ['sakura sobre surface', '--sakura', '--surface'],
  ['sakura sobre raised', '--sakura', '--raised'],
  ['sakura sobre sakura-bg', '--sakura', '--sakura-bg'],
  ['gold-on sobre gold-solid', '--gold-on', '--gold-solid'],
  ['gold-text sobre surface', '--gold-text', '--surface'],
  ['gold-text sobre subsurface (melhor fit)', '--gold-text', '--subsurface'],
  ['gold-text sobre raised', '--gold-text', '--raised'],
  ['gold-text sobre gold-bg', '--gold-text', '--gold-bg'],
  ['navy-on sobre navy-solid', '--navy-on', '--navy-solid'],
  ['sky-on sobre sky-solid', '--sky-on', '--sky-solid'],
  ['sky sobre surface', '--sky', '--surface'],
  ['sky sobre raised', '--sky', '--raised'],
  ['sky sobre sky-bg', '--sky', '--sky-bg'],
  ['stat-speed (texto/fundo)', '--stat-speed-text', '--stat-speed-bg'],
  ['stat-stamina (texto/fundo)', '--stat-stamina-text', '--stat-stamina-bg'],
  ['stat-power (texto/fundo)', '--stat-power-text', '--stat-power-bg'],
  ['stat-guts (texto/fundo)', '--stat-guts-text', '--stat-guts-bg'],
  ['stat-wit (texto/fundo)', '--stat-wit-text', '--stat-wit-bg'],
  ['stat-speed cabeçalho sobre subsurface', '--stat-speed-text', '--subsurface'],
  ['stat-stamina cabeçalho sobre subsurface', '--stat-stamina-text', '--subsurface'],
  ['stat-power cabeçalho sobre subsurface', '--stat-power-text', '--subsurface'],
  ['stat-guts cabeçalho sobre subsurface', '--stat-guts-text', '--subsurface'],
  ['stat-wit cabeçalho sobre subsurface', '--stat-wit-text', '--subsurface'],
  ['stat-speed valor sobre surface', '--stat-speed-text', '--surface'],
  ['stat-stamina valor sobre surface', '--stat-stamina-text', '--surface'],
  ['stat-power valor sobre surface', '--stat-power-text', '--surface'],
  ['stat-guts valor sobre surface', '--stat-guts-text', '--surface'],
  ['stat-wit valor sobre surface', '--stat-wit-text', '--surface'],
  ['stat-friend (texto/fundo)', '--stat-friend-text', '--stat-friend-bg'],
  ['stat-group (texto/fundo)', '--stat-group-text', '--stat-group-bg'],
  ['rarity-ssr (texto/fundo)', '--rarity-ssr-text', '--rarity-ssr-bg'],
  ['rarity-sr (texto/fundo)', '--rarity-sr-text', '--rarity-sr-bg'],
  ['rarity-r (texto/fundo)', '--rarity-r-text', '--rarity-r-bg'],
];

const GRAPHICAL_PAIRS = [
  ['segmento speed sobre surface (barra)', '--stat-speed-text', '--surface'],
  ['segmento stamina sobre surface (barra)', '--stat-stamina-text', '--surface'],
  ['segmento power sobre surface (barra)', '--stat-power-text', '--surface'],
  ['segmento guts sobre surface (barra)', '--stat-guts-text', '--surface'],
  ['segmento wit sobre surface (barra)', '--stat-wit-text', '--surface'],
];

const MIN_TEXT_RATIO = 4.5;
const MIN_GRAPHICAL_RATIO = 3.0;
let failures = 0;
let totalChecked = 0;

function checkPairList(vars, pairs, minRatio) {
  for (const [label, fgVar, bgVar] of pairs) {
    const fg = vars[fgVar];
    const bg = vars[bgVar];
    if (!fg || !bg) {
      console.error(`  [ERRO] Token ausente: ${fgVar}=${fg}, ${bgVar}=${bg}`);
      failures++;
      continue;
    }
    const ratio = contrastRatio(fg, bg);
    totalChecked++;
    const ok = ratio >= minRatio;
    if (!ok) failures++;
    console.log(
      `  ${ok ? 'OK  ' : 'FAIL'} ${ratio.toFixed(2)}:1  ${label} (${fg} / ${bg})`
    );
  }
}

function checkTheme(themeLabel, vars, scenarioMap) {
  console.log(`\n=== ${themeLabel} ===`);
  checkPairList(vars, BASE_PAIRS, MIN_TEXT_RATIO);
  checkPairList(vars, GRAPHICAL_PAIRS, MIN_GRAPHICAL_RATIO);

  for (const [id, scnVars] of Object.entries(scenarioMap)) {
    const pairs = [
      [`${id}: accent sobre surface`, scnVars['--scn-accent'], vars['--surface']],
      [`${id}: accent sobre scn-accent-bg`, scnVars['--scn-accent'], scnVars['--scn-accent-bg']],
      [`${id}: scn-accent-on sobre accent`, scnVars['--scn-accent-on'], scnVars['--scn-accent']],
    ];
    for (const [label, fg, bg] of pairs) {
      const ratio = contrastRatio(fg, bg);
      totalChecked++;
      const ok = ratio >= MIN_TEXT_RATIO;
      if (!ok) failures++;
      console.log(
        `  ${ok ? 'OK  ' : 'FAIL'} ${ratio.toFixed(2)}:1  ${label} (${fg} / ${bg})`
      );
    }
  }
}

checkTheme('Noite no Tracen (Dark 1)', tracen, scenariosDark);
checkTheme('Meia-Noite Índigo (Dark 2)', midnight, scenariosDark);
checkTheme('Obsidiana Âmbar (Dark 3)', obsidian, scenariosDark);
checkTheme('Abismo Profundo (Dark 4)', abyss, scenariosDark);

// Verifica ausência de preto puro (#000000) e branco puro (#FFFFFF) nos 4 temas escuros
const darkTokenEntries = [
  ...Object.entries(tracen).map(([k, v]) => [`tracen:${k}`, v]),
  ...Object.entries(midnight).map(([k, v]) => [`midnight:${k}`, v]),
  ...Object.entries(obsidian).map(([k, v]) => [`obsidian:${k}`, v]),
  ...Object.entries(abyss).map(([k, v]) => [`abyss:${k}`, v]),
  ...Object.entries(scenariosDark).flatMap(([id, map]) =>
    Object.entries(map).map(([k, v]) => [`${id}:${k}`, v])
  ),
];
for (const [token, hex] of darkTokenEntries) {
  if (hex === '#000000' || hex === '#FFFFFF') {
    console.error(`  FAIL token escuro proibido (${hex}): ${token}`);
    failures++;
  }
}

console.log(
  `\nVerificados ${totalChecked} pares de contraste (mínimo ${MIN_TEXT_RATIO}:1 texto, ${MIN_GRAPHICAL_RATIO}:1 gráfico).`
);
if (failures > 0) {
  console.error(`FALHA: ${failures} verificação(ões) reprovada(s).`);
  process.exit(1);
}
console.log('SUCESSO: todos os pares atingiram WCAG AA sem #000/#FFF no escuro.');
