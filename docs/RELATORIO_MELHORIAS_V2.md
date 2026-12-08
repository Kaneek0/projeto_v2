# Relatório de Melhorias v2 — CarotLabs

Este documento registra a linha de base (Fase 0), as correções e refatorações executadas nas Fases 1 a 8 na branch `chore/melhorias-v2`, e o comparativo final antes × depois.

---

## Comparativo Final (Antes × Depois)

| Métrica | Antes (Fase 0) | Depois (Fase 8) | Variação |
| :--- | ---: | ---: | ---: |
| Tamanho total de `dist/` | `5,90 MB` (`6.133.090 B`) | **`4,85 MB`** (`5.086.546 B`) | **-17,1%** (`-1,05 MB`) |
| JS no carregamento inicial (`index` + `vendor`) | `1.704,57 kB` (`360,04 kB` gzip) | **`539,39 kB`** (`168,49 kB` gzip) | **-68,4%** bruto / **-53,2%** gzip |
| Chunk principal (`dist/assets/index-*.js`) | `1.704,57 kB` (`360,04 kB` gzip) | **`311,02 kB`** (`96,80 kB` gzip) | **-81,8%** bruto / **-73,1%** gzip |
| JSONs pesados (`game_master`, `skill_meta`, etc.) | Parcialmente no bundle inicial | **4 chunks `import()` sob demanda** | `0 B` bloqueando o HTML inicial |
| CSS principal (`dist/assets/index-*.css`) | `42,30 kB` (`9,03 kB` gzip) | `42,77 kB` (`9,19 kB` gzip) | estável |
| Tempo de build (`npm run build`) | `2,21 s` | **`1,59 s`** | **-28,1%** |
| Testes automatizados (`npm test`) | `35 testes` em `11 suítes` | **`69 testes` em `17 suítes`** | **+34 testes** (+97%) |
| Cobertura (`npm run test:coverage`) | Não configurada | **`81,79%` linhas** (`90,55%` em `src/engine/`) | Acima da meta de `60%` |
| Lint (`npm run lint`) | `0 avisos`, `0 erros` (96 arqs) | **`0 avisos`, `0 erros`** (125 arqs, 105 regras) | 100% limpo |
| Contraste (`npm run check:contrast`) | `132/132` pares WCAG AA | **`132/132` pares WCAG AA** | 100% aprovado |
| Dívida de estilo (`npm run check:style-debt`) | `4 !important`, `0` violações (40 arqs) | **`4 !important`, `0` violações** (60 arqs) | 100% aprovado |
| Validação de imagens (`npm run check:images`) | Não existia | **`794 URLs` verificadas (`0` inválidas)** | Novo guarda-corpo no CI |
| Orçamento de bundle (`npm run check:bundle`) | Não existia | **Entry `<= 500 kB`, Inicial `<= 1.200 kB`** | Novo guarda-corpo no CI |

---

## Resumo por Fase

### Fase 1 — Higiene do Repositório
- Removidos assets legados não utilizados (`src/App.css`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`) e arquivos temporários em `public/assets/aistudio/` e `.aistudio/`.
- Atualizado `.gitignore` para ignorar `.aistudio/`, `public/assets/aistudio/`, `docs/visual-baselines/latest/` e `coverage/`.

### Fase 2 & Fase 2B — Correções de Lógica e Inventário Real (26 Umas, 199 Cartas)
- **A1 (Ranking monotônico no Simulador)**: decks ordenados de forma decrescente monotônica por `deckScore`, com `#1 RECOMENDADO` sempre no topo e regra explícita na UI.
- **A2 (6 baias fixas no Deck)**: `BuildTab` renderiza sempre `BAIA 1` a `BAIA 6` (`BAIA 6 · EMPRÉSTIMO`), exibindo placeholders claros quando o inventário possui menos de 5 cartas próprias elegíveis.
- **A3 (Alocador do Team Trials)**: prioriza divisões com aptidão `A` antes de preencher categorias secundárias, evitando deslocar Umas `Mile A` para `Sprint D/E`.
- **A4 (Rótulos LB e Veredito do Comparador)**: padronizado `formatUncapLabel` (`4 -> MLB`, `0..3 -> 0LB..3LB`) e reconciliado o cálculo ponderado em `computeCardVerdictBreakdown` (soma exata dos deltas ponderados).
- **B1 (Performance com inventário cheio)**: `generateBestDecks` + `generateMetaReferenceDeck` executam abaixo de `1 s` com 26 Umas e 199 Cartas.
- **B2 (Matching no Deck Meta MLB)**: `generateMetaReferenceDeck` cruza corretamente as cartas do inventário do usuário (`ownedCount` e `ownedInstance`).
- **B3 (Ranking de Skills na Arena)**: ordenação monotônica por `arenaScore` e remoção de fontes não-carta (`Awakening LvX`, `Nativa da Uma`, `Skill Única`) da lista `"Suas Cartas"`.
- **B4 (Simetria de pontuação Sua Carta × Meta MLB)**: mesma carta em MLB nível máximo recebe pontuação idêntica nos dois lados da comparação.
- **B5 (Classificação de `The Coast Is Clear!`)**: corrigida para `Largada / Posição` (visão), eliminando descrição incorreta de passiva verde / `Groundwork`.
- **B6 (Fallback de imagens)**: `UmaAvatar` e `SupportCardThumb` usam `loading="lazy"`, `decoding="async"` e fallback SVG limpo quando `onError` dispara ou `naturalWidth === 0`, além do script `scripts/check-broken-images.mjs`.
- **B7 (Alvo inicial inteligente)**: o Simulador inicia no `bestFit` da primeira Uma do inventário, evitando abrir em combinações `"NÃO RECOMENDADA"`.
- **B8 (Higienização de White Sparks)**: `normalizeWhiteSparksList` descarta fragmentos inválidos como `"as"` ou `"--"`.

### Fase 3 — Acessibilidade (WCAG AA & Semântica)
- Removido aninhamento inválido de `<select>` dentro de `<button>` nos cards de escalação do Team Trials (`ArenaLineupSection`).
- Adicionados rótulos acessíveis (`aria-label` / `aria-labelledby`), `aria-expanded` em gavetas recolhíveis, `role="checkbox"` + `aria-checked` em seletores em lote, `aria-pressed` nos seletores de cenário e suporte a `prefers-reduced-motion` em `SakuraPetals`.

### Fase 4 & Fase 5 — Consistência, Copy `pt-BR` e Responsividade
- Fonte única de proporções de deck em `src/data/deckRatios.js` (`SCENARIO_DECK_RATIOS`), alinhando guias e motor.
- Corrigidos pluralização (`"1 carta Link"`), acentuação (`"Pôr em A/B"`), CTA `"Abrir no Simulador"`, rótulo contextual `"Power (Geral)"` vs `"Power (Mile)"` e repetição de prefixos em skills evoluídas.

### Fase 6 — Performance & Code Splitting
- `GameRepository` carrega `game_master.json`, `skill_meta.json`, `support_events_data.json` e `evolved_skills_data.json` sob demanda via `import()` assíncrono com cache em memória.
- `vite.config.js` separa `vendor-react` e `vendor-icons` via `rolldownOptions.output.codeSplitting`, reduzindo o JS inicial para `539,39 kB` (`168,49 kB` gzip).

### Fase 7 — Modularização de Componentes e Cobertura de Testes
Redução dos maiores arquivos de interface em módulos coesos:

| Componente | Antes (linhas) | Depois (linhas) | Submódulos extraídos |
| :--- | ---: | ---: | :--- |
| `src/components/ArenaTab.jsx` | `2.004` | **`286`** | `src/components/arena/{ArenaCardsAndSkillsTabs,ArenaLineupSection,ArenaMetaCompareTab,ArenaParentsSparksSection,ArenaSelectedGuide}.jsx` |
| `src/components/InventoryTab.jsx` | `1.730` | **`232`** | `src/components/inventory/{InventoryUmasTray,InventoryCardsTray,InventoryParentsTray}.jsx` |
| `src/components/BuildTab.jsx` | `1.674` | **`544`** | `src/components/build/{BuildConfigSidebar,BuildDeckWorkspace,BuildHeroSummary,BuildSkillsWorkspace,BuildUmaWorkspace}.jsx` |
| `src/components/GameVisuals.jsx` | `1.445` | **`22`** | `src/components/visuals/{BrandIcons,DropdownSelectors,SupportCardVisuals,UmaVisuals}.jsx` |
| `src/components/modals/ParentEditorModal.jsx` | `1.187` | **`601`** | `src/components/modals/parent/{parentConstants.js,ParentGrandparentsSection.jsx,ParentWhiteSparksSection.jsx}` |

Cobertura medida via `@vitest/coverage-v8`:
- **Geral (`src/engine` + `src/hooks`)**: `79,62%` statements | `80,10%` functions | `81,79%` lines
- **`src/engine/`**: `88,17%` statements | `90,88%` functions | `90,55%` lines
- **`src/engine/skills/`**: `84,52%` statements | `90,41%` functions | `87,02%` lines

### Fase 8 — CI, Orçamento de Bundle e Governança
- Pipeline `.github/workflows/ci.yml` atualizado com `npm audit --audit-level=high`, `lint`, `check:contrast`, `check:style-debt`, `check:images`, `test:coverage`, `build` e `check:bundle`.
- Adicionado `.github/dependabot.yml` semanal para npm e GitHub Actions e campo `engines` (`node >= 20`) no `package.json`.
