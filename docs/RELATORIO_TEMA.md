# Relatório do Tema Tracen — CarotLabs

Registro completo da implantação do tema visual **Tracen** (`Dia no Tracen` no modo claro e `Noite no Tracen` no modo escuro) na branch `feat/tema-tracen`, executado em fases (Fases 0 a 5).

## Linha de base (antes do Tema Tracen)

- `src/index.css`: 676 linhas, **124 declarações `!important`**, regra global `* { border-radius: 0 !important }` (tema monocromático quadrado).
- `tailwind.config.js`: apenas paleta legada `colors.tracen`, sem tokens semânticos de superfície, status ou cenários.
- `index.html`: 6 famílias tipográficas (incluindo `Lato`, `Source Sans 3` e `Source Sans Pro`, fora da direção Tracen) e favicon PNG sobrescrito via canvas em runtime.
- Scripts de guarda-corpos: `check:contrast`, `check:style-debt` e `test:visual` ausentes.

## Resumo por fase

### Fase 0 — Direção visual
- Criado `docs/DESIGN.md` definindo conceito, paleta claro/escuro, acentos dos 5 cenários derivados dos banners reais (`grandmasters`, `grand_live`, `trackblazer`, `unity_cup`, `ura_finale`), tipografia, motivos autorais e catálogo de componentes.
- Criada página de prévia exclusiva de desenvolvimento (`/?preview=tracen`, carregada via `import.meta.env.DEV`) exibindo tokens, cenários e componentes nos dois temas.

### Fase 1 — Tokens do tema
- Variáveis CSS semânticas definidas em `:root`, `html.dark`, `.tracen-dark` e `[data-scenario="..."]` em `src/index.css` (`canvas`, `surface`, `subsurface`, `line`, `line-strong`, `ink*`, `turf*`, `sakura*`, `gold*`, `navy*`, `sky*`, `stat-*`, `rarity-*`, `--scn-accent*`).
- Tokens semânticos, raios (`chip: 8px`, `control: 10px`, `card: 12px`, `pill: 999px`) e sombras empilhadas (`paper`, `paper-pressed`) expostos em `tailwind.config.js`.
- Criados guarda-corpos automatizados (`scripts/check-contrast.mjs`, `scripts/check-style-debt.mjs` e `scripts/test-visual.mjs`).

### Fase 2 — Base
- `index.html`: link único do Google Fonts com apenas os pesos utilizados (`M PLUS Rounded 1c` 700/800 em `h1`–`h4`, `Inter` 400/500/600/700 no corpo, `JetBrains Mono` 500/700 em números/código e `Pixelify Sans` 600/700 apenas no logo).
- Tema inicial seguindo `prefers-color-scheme` quando não há preferência salva, preservando a chave `umaoptima_theme` no `localStorage`.
- Fundo em `canvas`, cabeçalho com faixa primária e linhas de raia em CSS puro (`.tracen-track-header`), rodapé discreto, `::selection` em sakura, scrollbar temática e foco visível de `2px` com `outline-offset: 2px`.

### Fase 3 — Componentes temáticos e migração inicial
- Criada biblioteca temática em `src/components/ui/`: `Panel`, `Pennant`, `StatChip`, `Button`, `ProgressTrack`, `AptitudeCell`, `Tabs`, `Input`/`Select`/`Textarea`, `ThumbFrame` e (Fase 5) `SakuraPetals`.
- Migrada a estrutura principal das telas (`AppUI`, `InventoryTab`, `BuildTab`, `ArenaTab`, `CompareTab`, `CompareCardsPanel`, `PriorityTab`, `ScenarioGuideTab`, `InfoTab`, `UmaMoeParentsPanel`, `SectionDrawer`, `GameVisuals` e 7 modais em `src/components/modals/`).
- **Correção de registro**: a versão original deste relatório afirmava *"Migradas todas as telas e modais"* ao final da `feat/tema-tracen`. Na auditoria subsequente constatou-se que ainda restava dívida de estilo significativa fora de `src/components/ui/` (**2.052** hex arbitrários, **1.859** classes `dark:`, **320** `rounded-*` crus, **22** `shadow-*` crus, **519** `text-[9|10|11px]` e **4** `bg-gradient-to-*`), que só foi zerada integralmente nas branches de fechamento (`chore/fechamento-tema` e `chore/fechamento-final`, detalhadas abaixo).
- Removidas classes legadas sem uso em `src/index.css` e todos os `backdrop-blur-*`.

### Fase 4 — Telas e cenários
- **`data-scenario`**: aplicado nos containers raiz de **Simulador (`BuildTab`)**, **Team Trials (`ArenaTab`)** e **Guia de Cenários (`ScenarioGuideTab`)**, alterando exclusivamente a faixa superior de `Panel`, a linha sob o título (`.tracen-scenario-underline`) e links/destaques de cenário (`.tracen-scenario-link`).
- **`ScenarioGuideTab`**: cabeçalho do cenário ativo exibindo o banner do cenário com `.uma-scrim` (gradiente escuro sem blur e contraste >= 4,5:1), título arredondado em destaque e `<Pennant tone="scenario">` com o nome do cenário.
- **Inventário (`InventoryTab` + `GameVisuals`)**: `UmaAvatar` e `SupportCardThumb` padronizados sobre `ThumbFrame` (borda de 2px em `line-strong`, ouro em SSR), flâmula `<Pennant>` visível nos modos compacto e detalhado e indicadores claros de `uncapLevel` (`Lv/MLB`) e `starUnlock` (`★` + `Awakening Lv`).
- **Resultado de Build & Carregamento (`BuildTab` + `AppUI`)**: slots do deck estilizados como **baias de largada** com número de peito circular (`1`–`6`), estado vazio acolhedor em pt-BR e esqueleto de carregamento com linhas de raia (`.tracen-track-skeleton`).

### Fase 5 — Detalhes, acessibilidade e verificação
- **Movimento**: transição curta de opacidade na troca de abas (`.tracen-tab-panel`), micro-interações táteis nos botões (`transform`/`opacity`) e `<SakuraPetals />` (5 pétalas em CSS puro, `aria-hidden="true"`) restrito a estados vazios e aviso de sucesso — totalmente desativado sob `prefers-reduced-motion: reduce`.
- **Favicon autoral**: criado `public/favicon.svg` (escudo em turf com borda ouro e flor de sakura autoral, sem arte oficial do jogo) referenciado em `index.html` e preservado sem sobrescrita em runtime.
- **Acessibilidade e mobile**: todos os alvos táteis de navegação, cabeçalho, abas e ações de card garantidos com altura mínima de `40px` no mobile (`375px`, `scrollWidth === innerWidth` verificado), contraste >= 4,5:1 em ambos os temas (`92/92` pares na Fase 5, ampliado para `106/106` no fechamento final) e zero informação dependente apenas de cor.

## Capturas de referência (baselines visuais)

Todas as capturas foram geradas via `npm run test:visual -- --update --tabs` a partir do build de produção (`vite preview`):

### Matriz responsiva (Inventário — Claro & Escuro)
- **375×812 (Mobile)**: `docs/visual-baselines/mobile-375-light.png` · `docs/visual-baselines/mobile-375-dark.png`
- **768×1024 (Tablet)**: `docs/visual-baselines/tablet-768-light.png` · `docs/visual-baselines/tablet-768-dark.png`
- **1280×800 (Desktop)**: `docs/visual-baselines/desktop-1280-light.png` · `docs/visual-baselines/desktop-1280-dark.png`

### Capturas por aba (1280×800 — Claro & Escuro)
- **Inventário**: `docs/visual-baselines/desktop-1280-light.png` · `docs/visual-baselines/desktop-1280-dark.png`
- **Simulador (Build & Baias de Largada)**: `docs/visual-baselines/tab-build-light.png` · `docs/visual-baselines/tab-build-dark.png`
- **Team Trials (Arena)**: `docs/visual-baselines/tab-arena-light.png` · `docs/visual-baselines/tab-arena-dark.png`
- **Cartas & Meta (Comparador)**: `docs/visual-baselines/tab-compare-light.png` · `docs/visual-baselines/tab-compare-dark.png`
- **Guia de Cenários (Banner + `.uma-scrim` + Flâmula)**: `docs/visual-baselines/tab-scenarios-light.png` · `docs/visual-baselines/tab-scenarios-dark.png`

## Fechamento Final (`chore/fechamento-tema` e `chore/fechamento-final`)

Após a auditoria da `feat/tema-tracen`, as pendências remanescentes de dívida de estilo, contraste no modo escuro, alternância de tema, infraestrutura de testes visuais e modularização foram encerradas:

- **Migração integral de `src/components/`**: migrados os últimos modais legados (`BulkEditCardsModal`, `TransferInventoryModal`) e todos os utilitários residuais (`rounded-*`, `shadow-*`, `text-[Npx]`, `dark:` com cor e cores Tailwind cruas). Criado o token `text-ui` (`13px`) e ampliado `scripts/check-style-debt.mjs` para auditar todos os 37 arquivos em `src/components/` com **0 exceções** e bloqueio automático no CI.
- **Adoção completa de `src/components/ui/`**: todos os 7 componentes antes subutilizados (`AptitudeCell`, `Input`, `Select`, `Textarea`, `Tabs`, `ProgressTrack`, `StatChip`) foram auditados e adotados nas telas e modais reais (zero componentes órfãos).
- **Tema escuro mais suave e superfície `raised`**: paleta de `Noite no Tracen` suavizada (`#141B17` / `#1B2420` / `#232E28` / `#2A362F`), sem nenhum `#000000` ou `#FFFFFF` puro (verificado automaticamente em `scripts/check-contrast.mjs`), com `--paper-shadow: none` no escuro e superfície elevada `bg-raised border border-line` em modais e dropdowns.
- **Tema com três estados (`Sistema` / `Dia` / `Noite`)**: `useTheme.js` passou a suportar o ciclo `system` → `light` → `dark` com listener em tempo real para `prefers-color-scheme` quando em `Sistema`, preservando compatibilidade retroativa com `umaoptima_theme` no `localStorage` e cobertura em `src/hooks/__tests__/useTheme.test.js`.
- **Playwright reprodutível**: `@playwright/test` adicionado em `devDependencies` (com `package-lock.json` atualizado), `npm ci` e `npm run test:visual` validados em instalação limpa e baselines atualizados com o seletor de 3 estados.
- **Modularização de `useInventory.js`**: o hook de 1.677 linhas foi dividido em 6 módulos especializados em `src/hooks/inventory/`, mantendo a fachada `src/hooks/useInventory.js` (360 linhas) com a mesma API pública.

### Comparativo antes e depois do fechamento

| Métrica | Fim da `feat/tema-tracen` | Início da `chore/fechamento-final` | Estado final (`chore/fechamento-final`) |
| --- | ---: | ---: | ---: |
| Hex arbitrários em `src/components/` | 2.052 | 138 | **0** |
| Classes `dark:` com cor em `src/components/` | 1.859 | 93 | **0** |
| `rounded-*` crus em `src/components/` | 320 | 24 | **0** |
| `shadow-*` crus em `src/components/` | 22 | 2 | **0** |
| `text-[Npx]` em `src/components/` | 519 | 54 | **0** |
| Cores Tailwind cruas (`bg-emerald-*`, etc.) | — | 88 | **0** |
| `bg-gradient-to-*` em `src/components/` | 4 | 0 | **0** |
| Declarações `!important` em `src/index.css` | 4 | 4 | **4** (limite: 10) |
| Pares WCAG AA (>= 4,5:1) verificados | 92/92 | 92/92 | **106/106** (0 `#000`/`#FFF` no escuro) |
| Bundle CSS (`dist/assets/index-*.css`) | 74,32 kB (13,56 kB gzip) | 48,44 kB (9,90 kB gzip) | **42,49 kB (9,04 kB gzip)** |
| Avisos / erros do `oxlint` | 9 avisos / 0 erros | 0 avisos / 0 erros | **0 avisos / 0 erros** |
| Testes automatizados (Vitest) | 19/19 | 19/19 | **22/22** |
| Exceções no `check-style-debt` | escopo só `ui/` | escopo só `ui/` | **0** (todo `src/components/`, 37 arquivos) |

## Seleção e status (`style/selecao-e-status`)

Redesenho dos controles de seleção (Pista, Distância Alvo e Estratégia/Posição) e das barras de meta de status no tema Tracen, usando apenas tokens existentes:

- **`ChoiceGroup` (`src/components/ui/ChoiceGroup.jsx`)**: controle acessível com `role="radiogroup"` (`aria-labelledby`), opções `role="radio"` (`aria-checked`, tabindex móvel, setas, `Home`/`End`), altura mínima de `40px` no mobile, estados neutros (`bg-subsurface border-line text-ink-secondary`) e seleção única em `bg-turf-solid text-turf-on` com ícone `Check` (`12px`).
- **Aptidões em 3 níveis e melhor fit**: badges padronizados para forte (`S`/`A` em `bg-turf-bg border-turf text-turf`), médio (`B`/`C` com fundo transparente e `border-line-strong text-ink-secondary`) e fraco (`D`–`G`/ausente em `border-line text-ink-muted`); na opção selecionada, `bg-turf-on border-turf-on text-ink`. Opções iguais a `activeAnalysis.verdict.bestFit` recebem `★` (`text-gold-text` / `text-turf-on`) com texto `sr-only` `"melhor fit"`. Os mesmos 3 níveis foram unificados em `APTITUDE_STYLES` (`src/components/ui/uiConfig.js`) e aplicados em `AptitudeCell` / `UmaAptitudesPanel` (`GameVisuals.jsx`).
- **Remoção de tons por opção**: migrados todos os usos restantes em `BuildTab.jsx`, `ArenaTab.jsx` e `GameVisuals.jsx` para o padrão neutro; removidos `.uma-tone-*`, `.uma-accent-left-*` (`src/index.css`) e `getDistanceTone*` / `getPositionTone*` (`src/components/gameVisualHelpers.js`).
- **`StatMeter` (`src/components/ui/StatMeter.jsx`)**: medidor acessível (`role="meter"`, `aria-valuenow`, `aria-valuemin=0`, `aria-valuemax={cap}`) com `SupportTypeIcon` + rótulo na cor do atributo (`stat-speed`, `stat-stamina`, `stat-power`, `stat-guts`, `stat-wit`), valor neutro em `font-mono text-ink`, barra segmentada em 5 blocos (`gap-[2px]`, `h-[10px]`, preenchimento proporcional via função pura `computeSegments`, transição `200ms` desativada em `prefers-reduced-motion`) e legenda `{pct}% de {cap}` ou `limite {cap}` com selo `no limite` em tokens de ouro.
- **Cap real por cenário**: aplicado em `BuildTab.jsx` (`activeScenario.statCap`, fallback `1500`) e `ArenaTab.jsx` (`activeArenaScenario.statCap`, fallback `1500`). `UmaStarStatsBar` (escala de status base) e `ProgressTrack` (barras contínuas em outros pontos) foram mantidos intactos.
- **Cobertura**: 132 pares verificados em `scripts/check-contrast.mjs` (>= 4,5:1 texto e >= 3:1 segmentos contra `--surface`, sem `#000`/`#FFF` no escuro), 35 testes Vitest (incluindo `computeSegments`, `StatMeter` e `ChoiceGroup`), 0 violações de dívida de estilo nos 40 arquivos de `src/components/` e bundle CSS em `42,30 kB` (`9,03 kB` gzip).

### Antes e depois (aba Build / Simulador)

| Cenário | Antes | Depois |
| --- | --- | --- |
| Desktop 1280×800 — Claro (`Dia no Tracen`) | `docs/visual-baselines/antes-build-1280-light.png` | `docs/visual-baselines/tab-build-light.png` |
| Desktop 1280×800 — Escuro (`Noite no Tracen`) | `docs/visual-baselines/antes-build-1280-dark.png` | `docs/visual-baselines/tab-build-dark.png` |
| Tablet 768×1024 — Claro & Escuro | — | `docs/visual-baselines/tab-build-768-light.png` · `docs/visual-baselines/tab-build-768-dark.png` |
| Mobile 375×812 — Claro & Escuro | — | `docs/visual-baselines/tab-build-375-light.png` · `docs/visual-baselines/tab-build-375-dark.png` |

## Decisões e o que fica para depois

- **Persistência e lógica**: a chave `umaoptima_theme` no `localStorage`, o armazenamento de inventário/IndexedDB e todo o motor de recomendações (`src/engine/*`) permaneceram intactos (35/35 testes Vitest passando sem regressão de comportamento).
- **Classes funcionais de skills**: mantidas apenas as classes `.uma-skill-*` em `src/index.css` (remapeadas aos tokens semânticos Tracen); as classes `.uma-tone-*` e `.uma-accent-left-*` e os helpers `getDistanceTone*`/`getPositionTone*` foram removidos por não terem mais usos.
- **`src/index.css` com 4 `!important`**: todos concentrados exclusivamente no bloco `@media (prefers-reduced-motion: reduce)` (bem abaixo do teto de 10).
- **Decomposição futura das abas extensas**: conforme registrado em `docs/DECISOES.md`, após dividir `src/hooks/useInventory.js` (de 1.677 para 360 linhas + 6 módulos), a divisão interna dos três maiores componentes de aba (`ArenaTab.jsx`, `BuildTab.jsx` e `InventoryTab.jsx`) fica para uma etapa futura dedicada à refatoração de UI.

## Comandos para validar o resultado

```bash
# Contraste WCAG AA (>= 4,5:1 texto e >= 3:1 segmentos) em Dia e Noite no Tracen (132 pares + 0 #000/#FFF no escuro)
npm run check:contrast

# Guarda-corpos de dívida de estilo (!important <= 10 e 0 violações em todo src/components/)
npm run check:style-debt

# Lint, testes automatizados e build de produção
npm run lint
npm test
npm run build

# Capturas visuais nos viewports 375px, 768px e 1280px (claro e escuro, via @playwright/test)
npm run test:visual
# Incluir capturas de todas as abas (Build em 375, 768 e 1280px + Arena, Comparador e Cenários)
npm run test:visual -- --update --tabs

# Página de prévia de desenvolvimento com tokens, cenários e componentes nos dois temas
npm run dev
# Abrir http://localhost:3000/?preview=tracen
```
