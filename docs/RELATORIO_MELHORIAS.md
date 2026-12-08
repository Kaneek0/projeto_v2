# Relatório de Melhorias — CarotLabs

Este documento registra a linha de base (antes das melhorias) e o comparativo final após a execução das Fases 0 a 5 na branch `chore/plano-melhorias`.

## Linha de Base (Antes)

Medição executada antes de qualquer alteração de código ou assets:

- **Ambiente**: Node `v22.23.5`, npm `10.9.9`, Vite `8.4.1`, React `19.3.1`, Tailwind CSS `3.4.19`, oxlint `1.94.0`
- **Tamanho total de `dist/`**: `9,4 MB` (`9.844.505 bytes`)
  - Bundle JS principal (`dist/assets/index-*.js`): `2.704,37 kB` (gzip: `450,57 kB`)
  - CSS principal (`dist/assets/index-*.css`): `106,20 kB` (gzip: `16,41 kB`)
  - 5 banners de cenário em JPG (`dist/assets/scenario_*_banner_*.jpg`): `5.564,38 kB` somados
- **Tempo de build (`npm run build`)**: `2,42 s` (Vite)
- **Avisos do lint (`npm run lint`)**: `9 avisos`, `0 erros` (todos `react(only-export-components)` em `src/components/GameVisuals.jsx`)
- **Testes automatizados**: `0` (sem runner configurado)

---

## Comparativo Final (Antes × Depois)

| Métrica | Antes (Baseline) | Depois (Fase 5) | Variação |
| --- | ---: | ---: | ---: |
| Tamanho total de `dist/` | `9,4 MB` (`9.844.505 B`) | `5,6 MB` (`5.793.820 B`) | **-41,1%** (`-4,05 MB`) |
| Bundle JS inicial (`index-*.js`) | `2.704,37 kB` (`450,57 kB` gzip) | `1.670,62 kB` (`342,01 kB` gzip) | **-38,2%** bruto / **-24,1%** gzip |
| 5 banners de cenário | `5.564,38 kB` (JPG) | `1.026,35 kB` (WebP) | **-81,6%** |
| CSS principal (`index-*.css`) | `106,20 kB` (`16,41 kB` gzip) | `106,56 kB` (`16,44 kB` gzip) | estável |
| Chunks assíncronos (JSONs pesados) | Embutidos no bundle inicial | `support_events_data` (`568,84 kB`) + `evolved_skills_data` (`363,39 kB`) | carregados via `import()` no `repo.init()` |
| Chunks assíncronos (abas e modais) | `0` (tudo estático) | 6 abas + 7 modais com `React.lazy` + `Suspense` | carregamento sob demanda |
| Tempo de build (`vite build`) | `2,42 s` | `2,53 s` | estável |
| Testes automatizados (`npm test`) | `0` | **19 testes em 8 suítes** (Vitest + jsdom) | +19 testes + 5 snapshots |
| Lint (`npm run lint`) | `9 avisos`, `0 erros` (sem `correctness`) | `9 avisos`, `0 erros` (com `correctness: error`) | 0 erros de corretude |

> Nota sobre o tamanho total de `dist/`: mesmo adicionando `src/data/skill_meta.json` (2.252 skills na Fase 4) e `src/data/meta_weights.json`, `dist/` caiu de `9,4 MB` para `5,6 MB` e o JS inicial caiu de `2,70 MB` para `1,67 MB`.

---

## Linhas por Arquivo (Antes × Depois)

### Redução dos arquivos monolíticos refatorados

| Arquivo | Antes | Depois | Módulos extraídos |
| --- | ---: | ---: | --- |
| `src/engine/RecommendationEngine.js` | `3.475` | `121` (fachada) | `cardScoring.js`, `umaSuitability.js`, `deckBuilder.js`, `teamTrials.js`, `upgradeGuide.js` |
| `src/engine/SkillRecommender.js` | `3.505` | `37` (reexport) | `src/data/skillTables.js` + `src/engine/skills/{classify,compare,parents,recommend,sparks,teamTrialsGuide}.js` |
| `src/components/AppUI.jsx` | `2.154` | `667` (composição) | `src/hooks/{useRepository,useTheme,useArenaOverrides,useInventory}.js` + `useReducer` |
| `src/components/InventoryModals.jsx` | `2.838` | `23` (orquestrador) | `src/components/modals/{AddInventory,EditUma,EditCard,BulkEditCards,TransferInventory,ClearInventory,ParentEditor}Modal.jsx` |
| `src/components/ComparePriorityTabs.jsx` | `2.447` | `128` (orquestrador) | `src/components/compare/{compareStyles.js,CompareCardsPanel.jsx,MetaSkillsPanel.jsx,PriorityTab.jsx}` |

### Detalhamento final — `src/engine/` (7.688 linhas totais)

| Arquivo | Linhas |
| --- | ---: |
| `src/engine/GameRepository.js` | 460 |
| `src/engine/RecommendationEngine.js` | 121 |
| `src/engine/ResultsFormatter.js` | 137 |
| `src/engine/SkillRecommender.js` | 37 |
| `src/engine/UmaMoeParentHelper.js` | 540 |
| `src/engine/UmaToolsMapper.js` | 324 |
| `src/engine/assetUrls.js` | 45 |
| `src/engine/cardScoring.js` | 732 |
| `src/engine/deckBuilder.js` | 1.239 |
| `src/engine/teamTrials.js` | 862 |
| `src/engine/umaSuitability.js` | 20 |
| `src/engine/upgradeGuide.js` | 653 |
| `src/engine/validateMaster.js` | 202 |
| `src/engine/skills/classify.js` | 354 |
| `src/engine/skills/compare.js` | 132 |
| `src/engine/skills/parents.js` | 478 |
| `src/engine/skills/recommend.js` | 870 |
| `src/engine/skills/sparks.js` | 337 |
| `src/engine/skills/teamTrialsGuide.js` | 145 |
| **Total `src/engine/`** | **7.688** |

### Detalhamento final — `src/components/` (15.151 linhas totais)

| Arquivo | Linhas |
| --- | ---: |
| `src/components/AppUI.jsx` | 667 |
| `src/components/ArenaTab.jsx` | 2.034 |
| `src/components/BuildTab.jsx` | 1.697 |
| `src/components/ComparePriorityTabs.jsx` | 128 |
| `src/components/GameVisuals.jsx` | 1.688 |
| `src/components/InfoTab.jsx` | 428 |
| `src/components/InventoryModals.jsx` | 23 |
| `src/components/InventoryTab.jsx` | 1.699 |
| `src/components/ScenarioGuideTab.jsx` | 1.028 |
| `src/components/SectionDrawer.jsx` | 90 |
| `src/components/UmaMoeParentsPanel.jsx` | 456 |
| `src/components/modals/AddInventoryModal.jsx` | 559 |
| `src/components/modals/BulkEditCardsModal.jsx` | 356 |
| `src/components/modals/ClearInventoryModal.jsx` | 159 |
| `src/components/modals/EditCardModal.jsx` | 187 |
| `src/components/modals/EditUmaModal.jsx` | 111 |
| `src/components/modals/ParentEditorModal.jsx` | 1.185 |
| `src/components/modals/TransferInventoryModal.jsx` | 292 |
| `src/components/compare/CompareCardsPanel.jsx` | 1.128 |
| `src/components/compare/MetaSkillsPanel.jsx` | 382 |
| `src/components/compare/PriorityTab.jsx` | 854 |
| **Total `src/components/`** | **15.151** |

### Novos diretórios criados (`src/hooks/` e `src/storage/`)

| Arquivo | Linhas |
| --- | ---: |
| `src/hooks/useArenaOverrides.js` | 69 |
| `src/hooks/useInventory.js` | 1.676 |
| `src/hooks/useRepository.js` | 67 |
| `src/hooks/useTheme.js` | 31 |
| `src/storage/idbStore.js` | 202 |
| `src/storage/index.js` | 14 |
| `src/storage/inventoryTransfer.js` | 312 |
| `src/storage/migrations.js` | 156 |
| **Total `src/hooks/` + `src/storage/`** | **2.527** |

---

## Resumo das Entregas por Fase

- **Fase 0 — Higiene do repositório**: `README.md` reescrito em UTF-8, `LICENSE` (`GPL-3.0`), `CREDITS.md` com fontes e atribuições, padronização para **CarotLabs** (`carotlabs`) preservando chaves `umaoptima_*`, `.aistudio/` no `.gitignore`, remoção de duplicata byte a byte do ícone, conversão dos 5 banners de cenário para WebP e favicon movido para `public/assets/carotlabs-icon.png`.
- **Fase 1 — Rede de segurança**: `vitest` + `jsdom` instalados (`"test": "vitest run"`), 5 suítes de caracterização com snapshots em `src/engine/__tests__/`, workflow `.github/workflows/ci.yml` e categoria `correctness: "error"` habilitada no `.oxlintrc.json`.
- **Fase 2 — Dados**: renomeação para `src/data/game_master.json`, centralização de URLs em `src/engine/assetUrls.js` (`VITE_ASSET_BASE`), aviso único por ID de efeito desconhecido no `UmaToolsMapper`, `validateMaster.js`, timeout de 10 s (`AbortController`) + motivo da falha em `fetchRemoteUpdates` e script `npm run sync:data` (`--dry-run`).
- **Fase 3 — Persistência**: camada `src/storage/` com IndexedDB nativo + fallback `localStorage` para `synced_umas`, `synced_cards` e `synced_meta` em transação atômica única, `GameRepository.init()` assíncrono com estado de carregamento na UI, migrações versionadas (`umaoptima_schema_version`) com backup automático `umaoptima_backup_v{versão}_{timestamp}`, exportação/importação validada com opção mesclar/substituir na `InventoryTab`, IDs custom com `crypto.randomUUID()` e suíte `src/storage/__tests__/persistence.test.js`.
- **Fase 4 — `skill_meta`**: script `scripts/build-skill-meta.mjs` gerando `src/data/skill_meta.json` (2.252 skills), consulta prioritária no `SkillRecommender` com fallback por nome + aviso em modo dev e documentação de 5 divergências em `docs/skill-meta-divergences.md` sem alterar snapshots da Fase 1.
- **Fase 5 — Refatoração incremental**: divisão modular de `RecommendationEngine`, `SkillRecommender`, `AppUI`, `InventoryModals` e `ComparePriorityTabs`, extração de constantes numéricas para `src/data/meta_weights.json`, `React.lazy` + `Suspense` por aba e por modal, `import()` dinâmico para `support_events_data.json` e `evolved_skills_data.json`, substituição de `key={index}` por chaves estáveis e derivação dinâmica de `ResultsFormatter.trainingTips` a partir de `statCap` e carta de link do cenário.

---

## Decisões Tomadas

Todas as decisões conservadoras estão detalhadas em [`docs/DECISOES.md`](./DECISOES.md), incluindo:

1. Manutenção das chaves `umaoptima_*` no `localStorage` para não perder inventários existentes.
2. IndexedDB restrito a `synced_umas`, `synced_cards` e `synced_meta`; inventário, tema e overrides permanecem no `localStorage`.
3. Nenhuma dependência npm adicionada além de `vitest` e `jsdom`.
4. Preservação intacta dos snapshots da Fase 1 durante a Fase 4, documentando explicitamente as 5 divergências reais do `skill_meta.json`.
5. Carregamento dinâmico dos JSONs pesados (`support_events_data.json` e `evolved_skills_data.json`) dentro de `GameRepository.init()` em paralelo com as migrações de armazenamento.

---

## Itens Pendentes para Revisão

1. **Licença do `uma.moe` (`CREDITS.md`)**: não foi encontrado arquivo de licença explícito na fonte pública; mantido um `TODO` explícito em `CREDITS.md` para verificação manual/contato com o mantenedor.
2. **Revisão das 5 divergências de `skill_meta.json` (`docs/skill-meta-divergences.md`)**: confirmar se os novos valores derivados de `skills_all.json` (`Groundwork`, `Encroaching Shadow`, `Late Surger Savvy ○`, `Mystifying Murmur`, `Stamina Eater`) devem substituir oficialmente o snapshot de caracterização da Fase 1.
3. **9 avisos do `oxlint` em `src/components/GameVisuals.jsx`**: todos são `react(only-export-components)` referentes a 9 helpers puros exportados junto aos componentes visuais; podem ser movidos para um módulo `src/components/gameVisualsUtils.js` numa limpeza futura se desejado zerar também os avisos de Fast Refresh.
4. **Bundle inicial `index-*.js` (`1,67 MB`)**: o principal peso restante no chunk inicial vem de `src/data/game_master.json` + `src/data/skill_meta.json`. Caso queira reduzir o JS inicial para abaixo de `500 kB`, ambos podem seguir o mesmo padrão de `import()` dinâmico dentro de `GameRepository.init()` (mantidos estáticos agora para preservar o construtor síncrono de compatibilidade de `GameRepository`).

---

## Comandos para Validar Localmente

```bash
# Instalar dependências reproduzíveis
npm ci

# Verificação estática (0 erros, 9 avisos conhecidos em GameVisuals.jsx)
npm run lint

# Rodar toda a suíte de testes unitários e caracterização (19 testes / 8 arquivos)
npm test

# Build de produção e conferência de chunks em dist/
npm run build

# Simular sincronização remota de dados sem sobrescrever game_master.json
npm run sync:data -- --dry-run

# (Opcional) Regerar skill_meta.json a partir do UmaTools
npm run build:skill-meta

# Subir servidor local de desenvolvimento na porta 3000
npm run dev
```
