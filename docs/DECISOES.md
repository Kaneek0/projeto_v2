# Registro de Decisões — CarotLabs

Este documento registra escolhas conservadoras, desvios necessários de ambiente e avisos pendentes durante a execução do plano de melhorias.

## Pré-Fase (Setup e Baseline)

1. **Inicialização do repositório Git**: O diretório de trabalho não possuía `.git` no início da execução. Criou-se um commit inicial na branch `main` excluindo `.aistudio/` e abriu-se a branch `chore/plano-melhorias` a partir dela para preservar o histórico limpo e um commit por item.
2. **Ausência de `package-lock.json` na linha de base**: O projeto continha apenas `bun.lock` (sem `package-lock.json`), o que impede `npm ci` antes da geração de um lockfile npm. O build de linha de base foi medido com as dependências já instaladas (`npm run build`), e `package-lock.json` será gerado ao instalar `vitest` e `jsdom` na Fase 1 para garantir compatibilidade com `npm ci` no CI.
3. **Chaves de `localStorage`**: Mantidas sob o prefixo `umaoptima_*` para preservar compatibilidade retroativa com inventários existentes dos usuários, enquanto o nome do projeto exibido na UI, `package.json`, `README.md` e `<title>` é padronizado como **CarotLabs** (`carotlabs`).

## Fase 1 — Rede de segurança

1. **Categoria `correctness` no `.oxlintrc.json`**: Ativada como `"error"` (`deny` em todas as regras de corretude, 104 regras verificadas). Nenhum erro de corretude foi encontrado no código-fonte.
2. **Avisos restantes do `oxlint` (9 avisos, 0 erros)**: Todos correspondem à regra `react(only-export-components)` em `src/components/GameVisuals.jsx`, referente às 9 funções utilitárias exportadas junto com os componentes visuais (`getSupportCardLevel`, `getRarityBadgeClass`, `getUmaStatsAtStar`, `getDistanceToneName`, `getPositionToneName`, `getDistanceToneClass`, `getPositionToneClass`, `getAptitudeBadgeStyle`, `getAptitudeLetterClass`). Mantidas no arquivo nesta fase de forma conservadora para não quebrar imports existentes antes da Fase 5.

## Fase 4 — `skill_meta`

1. **Preservação do snapshot da Fase 1**: Em vez de reescrever silenciosamente `src/engine/__tests__/__snapshots__/skillClassifier.test.js.snap`, as 5 divergências reais derivadas de `skills_all.json` foram documentadas em `docs/skill-meta-divergences.md` e testadas explicitamente em `skillClassifier.test.js`, mantendo o snapshot original intacto para revisão.

## Fase 5 — Refatoração incremental

1. **Carregamento dinâmico de JSONs pesados**: `support_events_data.json` e `evolved_skills_data.json` passaram a ser carregados via `import()` dinâmico em `GameRepository.init()`, enquanto `game_master.json` permaneceu estático para preservar o comportamento síncrono imediato do construtor `new GameRepository()` usado em código legado e testes.
2. **Helpers de `GameVisuals.jsx`**: Os 9 avisos de `react(only-export-components)` foram mantidos documentados como pendência de baixo risco para evitar quebrar importações espalhadas nos diversos componentes visuais fora do escopo listado na Fase 5.

## Tema Tracen (`feat/tema-tracen`)

1. **Base de CSS absorvida nas Fases 1–3**: Ao verificar os pré-requisitos do tema Tracen, o repositório ainda possuía 124 `!important` e `* { border-radius: 0 !important }` em `src/index.css`, além de não ter `scripts/check-contrast.mjs`, `scripts/check-style-debt.mjs` nem `npm run test:visual`. Com a autorização para prosseguir direto nas Fases 0 a 3, essa fundação de CSS semântico, redução para ≤ 10 `!important` e criação dos scripts de verificação foram incorporadas na Fase 1.
2. **Página de prévia somente em desenvolvimento**: Exposta via `/?preview=tracen` condicionada a `import.meta.env.DEV`, com importação dinâmica para não aumentar o bundle de produção nem introduzir rotas novas no servidor.

## Fechamento do Tema (`chore/fechamento-tema`)

1. **Aprovação das 5 divergências de `skill_meta`**: As 5 divergências documentadas em `docs/skill-meta-divergences.md` (`Groundwork`, `Encroaching Shadow`, `Late Surger Savvy ○`, `Mystifying Murmur` e `Stamina Eater`) foram oficialmente aprovadas por refletirem os metadados reais do jogo (`skills_all.json`). O bloco de adaptação legado foi removido de `src/engine/__tests__/skillClassifier.test.js` e o snapshot foi atualizado com `npx vitest run -u`.
2. **Playwright em `scripts/test-visual.mjs`**: Migrado de `playwright-cli` para `@playwright/test` (`devDependency`), usando `chromium.launch()` por padrão em qualquer máquina e fallback automático para `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` ou `/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell` em containers sem binário padrão baixado.

## Fechamento Final (`chore/fechamento-final`)

1. **Auditoria de componentes de `src/components/ui/`**: Todos os 7 componentes auditados (`AptitudeCell`, `Input`, `Select`, `Textarea`, `Tabs`, `ProgressTrack` e `StatChip`) foram adotados em telas e modais reais onde a marcação se repetia (`AptitudeCell` em `UmaAptitudesPanel` de `GameVisuals.jsx`; `Textarea` em `TransferInventoryModal.jsx`; `Input`/`Select` em todos os filtros e modais; `Tabs` em `BuildTab`, `ArenaTab` e `ComparePriorityTabs`; `ProgressTrack` em `BuildTab` e `ArenaTab`; `StatChip` em `InventoryTab`). Nenhum componente ficou órfão no barrel `src/components/ui/index.js`.
2. **Guarda-corpos de estilo (`scripts/check-style-debt.mjs`)**: Expandido para cobrir todo `src/components/` contra hex arbitrário, `rounded-*` cru, `shadow-*` cru, `text-[Npx]`, `dark:` com cor e cores Tailwind cruas (`bg-emerald-*`, `text-amber-*`, etc.). Lista `EXCEPTIONS` mantida explícita e vazia após migração completa (0 exceções necessárias; token `text-ui` de 13px adicionado ao `tailwind.config.js`).
3. **Divisão de `src/hooks/useInventory.js` por responsabilidade**: O hook original (1.677 linhas) foi extraído em 6 módulos coesos em `src/hooks/inventory/` (`inventoryStorage.js`, `inventorySelectors.js`, `useInventoryAddModal.js`, `useInventoryMutations.js`, `useInventoryBulkEdit.js` e `useInventoryTransfer.js`), mantendo `src/hooks/useInventory.js` (360 linhas) como fachada com exatamente a mesma API pública para evitar regressões nos consumidores.
4. **O que fica para uma próxima etapa (`ArenaTab`, `BuildTab` e `InventoryTab`)**: Entre os quatro arquivos mais longos do projeto (`ArenaTab.jsx` com 2.044 linhas, `BuildTab.jsx` com 1.737 linhas, `InventoryTab.jsx` com 1.730 linhas e `useInventory.js` antes com 1.677 linhas), optou-se de forma conservadora por dividir agora apenas `useInventory.js`, por concentrar lógica pura de estado e regras de domínio com fronteiras claras. A decomposição de `ArenaTab.jsx`, `BuildTab.jsx` e `InventoryTab.jsx` em subcomponentes fica registrada para uma rodada futura dedicada à refatoração de UI, evitando risco de regressão visual ou de interação durante o fechamento do tema.

## Seleção e status (`style/selecao-e-status`)

1. **Remoção de `.uma-tone-*`, `.uma-accent-left-*` e helpers `get*Tone*`**: Todos os usos em `BuildTab.jsx`, `ArenaTab.jsx` e `GameVisuals.jsx` foram migrados para o padrão neutro com seleção única em `turf-solid`. Sem usos restantes, as classes `.uma-tone-*`, `.uma-tone-solid-*` e `.uma-accent-left-*` foram removidas de `src/index.css`, e `getDistanceToneName`, `getPositionToneName`, `getDistanceToneClass` e `getPositionToneClass` foram removidos de `src/components/gameVisualHelpers.js`.
2. **Unificação de aptidões em 3 níveis (`APTITUDE_STYLES`)**: Substituída a escala anterior de 5 cores em `src/components/ui/uiConfig.js` pelos 3 níveis consistentes (`S`/`A` forte em `turf-bg/turf`, `B`/`C` médio em borda `line-strong` e `ink-secondary`, `D`–`G`/ausente fraco em `line` e `ink-muted`), aplicando automaticamente a mesma linguagem visual em `ChoiceGroup`, `AptitudeCell`, `UmaAptitudesPanel` (`GameVisuals.jsx`), `BuildTab` e `ArenaTab`.
3. **Extração de `SupportTypeIcon` para `src/components/ui/SupportTypeIcon.jsx`**: Movido de `GameVisuals.jsx` (que o reexporta para manter compatibilidade) para eliminar dependência circular com `StatMeter.jsx`.
4. **Componentes mantidos intencionalmente**: `UmaStarStatsBar` (`GameVisuals.jsx`) foi mantido inalterado por operar sobre a escala de status base (não metas de carreira) e já utilizar os mesmos tokens `stat-*` por atributo; `ProgressTrack` (`src/components/ui/ProgressTrack.jsx`) foi mantido para indicadores contínuos (como a barra de força do time em `ArenaTab.jsx` e a prévia do tema).

## Correções Mobile (`fix/mobile-layout`)

1. **Auditoria de linhas `flex flex-wrap items-center justify-between` (com `flex-1 min-w-0` + `shrink-0`)**:
   - **Reestruturadas abaixo de `sm` (`flex-col sm:flex-row`)**: `CompareCardsPanel.jsx` (linhas do ranking de cartas e cabeçalhos de comparação), `BuildDeckWorkspace.jsx` (opções de deck e painel resumo), `ArenaMetaCompareTab.jsx`, `BuildConfigSidebar.jsx`, `ArenaTab.jsx`, `InfoTab.jsx`, `SectionDrawer.jsx`, `BulkEditCardsModal.jsx` e cards de cartas ligadas em `ScenarioGuideTab.jsx`, evitando que texto `flex-1` ficasse espremido em colunas de uma palavra ao lado de botões `shrink-0`.
   - **Mantidas com `flex-wrap` (sem necessidade de empilhamento forçado)**: as demais ocorrências em cabeçalhos de seção, barras de paginação, filtros e chips de status curtos nos arquivos `InventoryCardsTray.jsx`, `InventoryParentsTray.jsx`, `InventoryUmasTray.jsx`, `PriorityTab.jsx`, `MetaSkillsPanel.jsx`, `ArenaLineupSection.jsx`, `ArenaParentsSparksSection.jsx`, `ArenaSelectedGuide.jsx`, `UmaMoeParentsPanel.jsx` e cabeçalhos dos modais. Verificadas em `320px`, `360px` e `390px` (dia e noite) sem nenhum `ELS_OVERFLOW` nem `SQUISHED`.
2. **Auditoria das linhas `text-2xs ... truncate`**:
   - **Convertidas para `break-words` ou `line-clamp-2 break-words`**: todas as ocorrências que exibiam números de pontuação, razão de deck, metas de cenário, condições de evolução/skill ou metadados de decisão (`BuildDeckWorkspace.jsx`, `BuildSkillsWorkspace.jsx`, `CompareCardsPanel.jsx`, `MetaSkillsPanel.jsx`, `PriorityTab.jsx`, `ArenaLineupSection.jsx`, `ArenaParentsSparksSection.jsx`, `ArenaSelectedGuide.jsx`, `ScenarioGuideTab.jsx`, `InfoTab.jsx`, `UmaMoeParentsPanel.jsx`, `InventoryCardsTray.jsx`, `InventoryParentsTray.jsx`, `InventoryUmasTray.jsx`, `AddInventoryModal.jsx`, `EditCardModal.jsx`, `EditUmaModal.jsx`, `ParentEditorModal.jsx` e `DropdownSelectors.jsx`).
   - **Mantidas com `truncate` por design**: os ~22 rótulos auxiliares curtos — especificamente subtítulos secundários `[título]` entre colchetes de carta/Uma, nomes curtos em mini-cards/chips compactos e o rótulo de atributo em `StatMeter.jsx` — nos quais o truncamento não oculta valores numéricos nem critérios de escolha.
3. **Ajustes de grids, thumbnails e modais estreitos**:
   - **`grid-cols-3` / `grid-cols-5` / `minmax(280px, 1fr)`**: `CompareCardsPanel.jsx` (pontuação da linha com `flex` fluido; blocos de comparação com `grid-cols-1 sm:grid-cols-3`), `MetaSkillsPanel.jsx`, `PriorityTab.jsx` e `TransferInventoryModal.jsx` ajustados para quebrar para 1 ou 2 colunas no celular; `UmaStarStatsBar` (`UmaVisuals.jsx`) alterada para `grid-cols-3 sm:grid-cols-5` (preservando os 5 atributos legíveis a `320px`); `InventoryCardsTray.jsx` e `InventoryUmasTray.jsx` com `minmax(min(280px,100%),1fr)` e `SupportCardStatsStrip` em largura total abaixo do cabeçalho do card.
   - **Thumbnails e tabela comparativa**: `SupportCardThumb` (`SupportCardVisuals.jsx`) recebeu `w-full` na fileira de losangos `rotate-45` para eliminar o estouro `46>44`; a tabela de `ScenarioGuideTab.jsx` recebeu `min-w-[660px]` dentro de `overflow-x-auto` para impedir esmagamento da coluna `"Cartas Ligadas"`.
   - **Modais (`src/components/modals/`)**: `TransferInventoryModal`, `BulkEditCardsModal`, `ParentWhiteSparksSection`, `AddInventoryModal`, `EditCardModal`, `EditUmaModal`, `ClearInventoryModal` e `ParentEditorModal` padronizados com `p-2.5 sm:p-4`, `max-h-[90dvh] overflow-y-auto`, largura total no mobile e campos `min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[...]`.

## Painel de troca (`fix/painel-troca-ajustes`)

1. **Verificação `swapPanelLayout` em Playwright (`scripts/test-visual.mjs`)**: Ao auditar o histórico Git (`git log --all -S swapPanelLayout`), não havia um teste legado `swapPanelLayout` removido — o projeto apenas não tinha essa verificação automatizada ainda. Implementou-se a função `verifySwapPanelLayout` em `scripts/test-visual.mjs` validando `360px`, `768px` e `1280px` (altura das 6 baias preservada ao abrir `#swap-panel`, painel posicionado logo abaixo da fileira ativa, fechamento com `Escape`, botão de fechar `>= 40×40px` e ação das alternativas à direita na mesma linha a `360px`).
2. **Versionamento de `package-lock.json`**: Como o `.github/workflows/ci.yml` executa `npm ci` e o repositório continha apenas `bun.lock`, gerou-se e versionou-se `package-lock.json` via `npm install --package-lock-only` sem alterar `package.json`.
3. **Atualização da asserção A2 (`src/engine/__tests__/logicBugsA1A4.test.jsx`)**: Com a troca do rótulo textual `"Fechar"` pelo botão de ícone compacto `X` (`aria-label="Fechar painel de troca"`), atualizou-se o teste A2 para verificar a presença do botão por seu `aria-label` acessível em vez de `textContent.toContain('Fechar')`.

## Status das Umas (`style/status-uma-em-linhas`)

1. **Adoção de `layout="rows"` em modais e cards**: Todos os pontos que exibem `UmaStarStatsBar` (`InventoryUmasTray.jsx` no modo completo, `BuildConfigSidebar.jsx`, `EditUmaModal.jsx` e `AddInventoryModal.jsx`) passaram a usar `layout="rows"`. Verificou-se em `360×800` e `1280×800` que os modais mantêm largura útil confortável (`max-w-md`/`max-w-lg` com `max-h-[90dvh] overflow-y-auto`) e altura equivalente ou ligeiramente menor no mobile (`159px` vs `163px` no bloco de status a `360px`) sem estouro de rótulos.
2. **Modo compacto da bandeja (`InventoryUmasTray.jsx`, grade `minmax(160px,1fr)`)**: O modo compacto já oculta `UmaStarStatsBar` intencionalmente (exibindo avatar, título, estrelas e Awakening Lv), evitando qualquer compressão ou vazamento nos tiles estreitos; nenhum dado adicional foi reintroduzido nessa visão.
3. **Variante `layout="tiles"` preservada com empilhamento**: Mantida opcional em `UmaVisuals.jsx` para compatibilidade da assinatura, agora empilhando ícone acima do rótulo (`flex-col`) para impedir estouro caso venha a ser reutilizada.

