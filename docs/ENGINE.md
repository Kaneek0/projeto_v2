# Motor de Recomendação v2 (`src/engine/`)

Documentação técnica da arquitetura, fórmulas, fontes de mecânica, esquemas de dados, calibração e explicabilidade do motor de recomendação (decks, cartas, skills e Team Trials).

---

## Rede de Segurança e Desempenho (Fase 0)

### Inventário de Referência
- Fixture determinística em `src/engine/__tests__/testInventoryFixture.js` espelhando o inventário real de teste: **26 Umas** e **199 Cartas de Suporte** (`game_master.json`).
- Cobertura de caracterização (`src/engine/__tests__/motorBaselineSnapshots.test.js`):
  - Matriz **5 cenários × 4 distâncias (`Sprint`, `Mile`, `Medium`, `Long`) × 4 estilos (`FrontRunner`, `PaceChaser`, `LateBloomer`, `EndRunner`)** = **80 builds**.
  - Otimização completa do **Team Trials** (`scenario_grandmasters`, `scenario_ura`).

### Orçamento de Desempenho (`< 1000 ms`)

| Operação (26 Umas, 199 Cartas) | Baseline v1 (Fase 0) | Motor v2 (Atual) | Orçamento | Observações |
| --- | ---: | ---: | ---: | --- |
| `generateBestDecks` + `generateMetaReferenceDeck` | **36 ms** | **~150–346 ms** | < 1000 ms | ~150 ms quente em `motorBaselineSnapshots`; ~346 ms frio em `realInventoryBugsB1B8` (B1) |
| Matriz 80 builds (5×4×4) | **2560 ms** (~32 ms/build) | **~4349 ms** (~54 ms/build) | — | Inclui busca com poda + cobertura de papéis + `topSwaps` |
| `optimizeTeamTrials` (2 cenários) | **1122 ms** (~561 ms/execução) | **~2132 ms** (~1066 ms/execução) | — | Inclui pareamento Húngaro + 20 builds v2 + benchmark |

### Script de Calibração (`scripts/calibrate-engine.mjs`)
- Executado sem dependências externas via `npm run calibrate:engine` (ou `node scripts/calibrate-engine.mjs`).
- Lê `src/data/reference_rankings.json` (opcional) contendo listas ranqueadas de cartas e decks com `source` e `updatedAt`, calculando correlação de Spearman ($\rho$) e sobreposição Top-$K$.
- Quando `src/data/reference_rankings.json` não existe, exibe aviso e encerra com código `0`.

---

## Fase 1 — Dados de Skills (`skill_meta.json` e `SKILL_OVERRIDES`)

### Schema Aditivo de `src/data/skill_meta.json`
Gerado por `scripts/build-skill-meta.mjs` a partir de `skills_all.json` (UmaTools / `master.mdb`), preservando integralmente os campos v1 (`id`, `name`, `role`, `distances`, `styles`, `surface`, `rarity`, `isEvolved`) e adicionando campos v2:
- `effects`: array `[{ type, value, target? }]` com os códigos e magnitudes reais da fonte (ex.: `27` target speed em $10^{-4}\text{ m/s}$, `31` aceleração em $10^{-4}\text{ m/s}^2$, `9` recuperação/dreno em $10^{-4}\text{ MaxHP}$, `8` campo de visão, `10` atraso de largada, `28` troca de faixa, `1..5` passivas de atributo).
- `duration`: duração base da skill em segundos (`null` para passivas/instantâneas).
- `condition`: objeto normalizado `{ phase, distance, style, surface, position, trackShape, raw }` com `phase` em `'opening' | 'middle' | 'late' | 'passive' | 'any'`.
- `cost`: custo base em Skill Points (`number | null`).
- `groupId`: identificador do grupo de skill para detecção de versões branca/gold/evoluída compartilhadas.
- Validação em `src/engine/validateMaster.js`: `validateSkillMeta` / `assertValidSkillMeta` aceitam entradas v1 e validam os campos aditivos v2.

### Lista Justificada de `SKILL_OVERRIDES` (`src/data/skillTables.js`)
Reduzidos de ≈112 para **19 exceções táticas** onde os dados brutos de `condition_groups` não expressam a restrição tática real:
1. **Abertura / Posição (3)**: `Groundwork`, `Taking the Lead`, `Early Lead` (ícone bruto de aceleração `2004x` e ausência da tag `FrontRunner` em `Groundwork`, embora sejam essenciais para liderança inicial).
2. **Restrições táticas de estilo ausentes em `condition_groups` (8)**: `Concentration`, `Focus` (`FrontRunner`, `PaceChaser`), `No Stopping Me!`, `Nimble Navigator`, `Slipstream`, `Ramp Up`, `It's On!`, `Uma Stan` (`PaceChaser`, `LateBloomer`, `EndRunner`).
3. **Recuperações universais sem `distance_type` bruto (8)**: `Swinging Maestro`, `Corner Recovery ○`, `Breath of Fresh Air`, `Straightaway Recovery`, `Triple 7s`, `Unruffled`, `Calm in a Crowd`, `Lie in Wait` (uso tático concentrado em `Medium` e `Long`, complementado pela avaliação dinâmica de `staminaMargin`).

---

## Fase 2 — Valor Real das Skills (`src/engine/skills/skillValue.js`)

Todos os pesos e parâmetros ficam em `src/data/meta_weights.json`. Quando uma skill não possui `effects`, `computeEffectBaseScore` faz fallback limpo para `basePower` (ou `roleBaselines[role]`).

### Fórmula Geral (`evaluateSkillValue`)
$$\text{score} = \text{baseEffectScore} \times f_{\text{dur}} \times f_{\text{fase}} \times f_{\text{prob}} \times f_{\text{dist,papel}} \times f_{\text{dinâmico}}$$
Seguida por:
1. **Ajustes táticos e de modo** (`styleBonuses`, `goalMode.career` / `goalMode.team_trials`).
2. **Valor esperado de Gold & retorno decrescente** (`getGoldEventExpectedMultiplier`): multiplica pela probabilidade do evento em `meta_weights.json` (`guaranteed = 1.0`, `rng_skill = 0.68`, `rng_chain_and_skill = 0.54`) e pelo decaimento de grupo/skill repetida (`duplicateGroupDecay = [1.0, 0.45, 0.20, 0.10]`).
3. **Compatibilidade parcial de distância vizinha** (`getNeighborDistanceMatch`): skills exclusivas de uma distância vizinha (`Sprint ↔ Mile ↔ Medium ↔ Long`) contribuem com `weight = 0.32` (teto `maxFitScore = 58`, desconto de sinergia `0.45`) quando `allowPartialDistance: true` e `strictDistance: false`.

### Fórmula de Estamina e `staminaMargin`
- **Fonte documentada**: *Kuromi's Umamusume Race Mechanics Document* / UmaTools:
  $$\text{MaxHP} = 0.8 \times c_{\text{estilo}} \times \text{Stamina} + \text{CourseDistance (m)}$$
  com coeficientes de estilo $c_{\text{estilo}}$:
  - `FrontRunner` (*Nige*): `0.95`
  - `PaceChaser` (*Senko*): `0.89`
  - `LateBloomer` (*Sashi*): `1.00`
  - `EndRunner` (*Oikomi*): `0.995`
- HP exigido estimado por distância: `requiredHp = CourseDistance * requiredHpFactorByDistance[distance] * safetyBuffer` (`careerSafetyBuffer = 1.04`, `teamTrialsSafetyBuffer = 1.0`).
- `marginRatio = (MaxHP - requiredHp) / requiredHp` define `needsRecovery` (`marginRatio < 0.06`) e seleciona `recoveryMultiplierByMargin` (`1.24` em déficit severo até `0.34` em sobra confortável).

### Debuffs como Papel de Primeira Classe (`Tática / Debuff`)
- `computeDebuffMultiplier` considera `distanceMultiplier`, `goalModeMultiplier` e `opponentContext` opcional (`distance`, `styles`):
  - Sem `opponentContext`, usa valor neutro configurável (`neutralMultiplier = 0.90`).
  - Com `opponentContext`, aplica afinidade proporcional aos estilos alvo (`+0.25`) e penalidade quando distância/estilos dos oponentes não coincidem (`0.65` / `0.70`).
- Debuffs compatíveis aparecem em `matchedHints`, `matchedHintDetails` (com `isDebuff: true`) e são exibidos com badge `[Debuff]` na interface.

### `TODO`s Explícitos de Mecânica e Calibração
- **TODO (Pistas e Terreno)**: Calibrar `requiredHpFactorByDistance` por hipódromo específico e variação de aclives/declives (uphill/downhill).
- **TODO (Guts / Last Spurt)**: Incorporar o multiplicador de consumo no spurt final dependente de Guts, $1 + \frac{200}{\sqrt{600 \cdot \text{Guts}}}$ (*Kuromi's Race Mechanics Doc*), no cálculo de `requiredHp`.
- **TODO (Rushed / Kakari)**: Modelar risco de *Rushed* conforme Wisdom e sua margem adicional de HP.
- **TODO (Calibração Externa)**: Ajustar `effectScaleByType`, `phaseMultipliersByRole`, `goldEvents.eventProbabilities` e `deckPortfolio` após o preenchimento de `src/data/reference_rankings.json` e `src/data/meta_decks.json`.

---

## Fase 3 — Cobertura de Papéis do Deck (`src/engine/deckPortfolio.js`)

`analyzeDeckPortfolio` avalia as skills entregues pelas 6 cartas do deck e pelas skills nativas/Awakening da Uma para computar:
- **`covered`**: papéis efetivamente atendidos entre `Velocidade`, `Aceleração`, `Recuperação`, `Largada / Posição` e `Tática / Debuff`.
- **`missing`**: papéis obrigatórios ausentes no contexto (`Velocidade`, `Aceleração`, `Recuperação` quando `staminaMargin` pede, `Largada / Posição` para `FrontRunner`, `Tática / Debuff` quando há `opponentContext`).
- **`duplicates`**: colisões de mesma skill ou mesmo `groupId` fornecidas por múltiplas fontes, aplicando `duplicatePenaltyPerExtra` (`-16` somente em colisões Gold/Evolved com 2+ fontes Gold/Evolved; `0.125` = `-2` em sobreposição de hints brancas/precursoras).
- **`netAdjustment`**: soma de `coverageScore + missingPenalty + duplicatePenalty`, incorporada ao `deckScore` e exposta em `deck.portfolio` e na aba Simulador.

---

## Fase 4 — Busca com Poda (`src/engine/deckBuilder.js`)

`assembleDeckFromStrategy` substitui a montagem gulosa por busca com poda:
1. **Poda por tipo**: seleciona as `topNPerType` (`8`) melhores cartas por tipo + carta Link do cenário + melhor recuperação em `Medium`/`Long`.
2. **Proporções flexíveis**: gera variações de $\pm 1$ carta ao redor de `SCENARIO_DECK_RATIOS` (`generateFlexibleRatios`, mantendo limite de `Friend`/`Group` e evitando zerar `Speed`).
3. **Beam Search** (`beamWidth = 14`): combina 5 cartas próprias + até 3 candidatos de empréstimo respeitando conflito de personagem e slot Link.
4. **Objetivo configurável**: otimiza `trainingWeight`, `synergyWeight`, `coverageWeight`, `suitabilityWeight` e `ratioAdherenceBonus` para cada perfil (`meta_primary`, `skill_synergy`, `alt_balance`) em `meta_weights.json`.

---

## Fase 5 — Aptidão da Uma e Parametrização (`src/engine/umaSuitability.js`, `src/engine/cardScoring.js`)

- `calculateUmaSuitabilityBreakdown` combina distância (`0.58`), superfície (`0.42`) e estilo (`0.24`), além de bônus de estrelas (`2.5/nível`), potencial (`1.8/nível`) e `aptitudeGaps` (ranks `B`/`C`/`D` elegíveis a Sparks).
- Cartas que entregam hints exatos para builds com lacuna `B`/`C`/`D` recebem `aptitudeBonus` (teto `aptitudeHintMatchBonus = 8`).
- `statPriorityByDistanceAndStyle`, `scenarioMultipliersByScenario` e `goalModeMultipliers` parametrizam o peso de atributos e bônus de cenário diretamente em `meta_weights.json`.

---

## Fase 6 — Comparação com Meta Explícito (`src/data/meta_decks.json`, `src/engine/metaCompare.js`)

- `src/data/meta_decks.json` segue o schema `{ schemaVersion, updatedAt, entries[] }` validado por `validateMetaDecks` em `src/engine/validateMaster.js`.
- `compareToMeta` compara o deck com a entrada compatível de `meta_decks.json` (`sourceMode: 'explicit_meta'`, rótulo `"Meta de referência"`).
- Quando `entries` está vazio ou não existe entrada compatível, o motor gera o fallback interno via `generateMetaReferenceDeck` e exibe explicitamente o rótulo **`"Referência ideal do app"`** (`sourceMode: 'app_ideal_fallback'`) no Simulador, Comparação e Arena.

---

## Fases 7 e 8 — Team Trials (Algoritmo Húngaro) e Explicabilidade

- **`src/engine/hungarian.js` (`solveMaxWeightAssignment`)**: implementação Kuhn-Munkres $O(N^3)$ que garante o pareamento bipartido global ótimo entre as Umas únicas do inventário e as 15 vagas (5 divisões × 3 slots), respeitando penalidade de divisão inadequada (`tierViolationPenalty`) e diversidade de estilos (`assignOptimalStylesForDivision` + `styleScoreWeightByRank`).
- **Explicabilidade (`explanation`)**: tanto decks individuais quanto escalações do Team Trials expõem:
  - `explanation.breakdown`: decomposição numérica (`training`, `synergy`, `coverage`, `missingPenalty`, `duplicatePenalty`, `aptitude`, `staminaMargin`, ou `suitability`, `deckContrib`, `goldBonus`, `styleFactor` na Arena).
  - `explanation.topSwaps`: até **3 alternativas ordenadas por `deltaPoints`**, exibidas nas gavetas `"Por que este Deck & Top 3 Trocas"` (Simulador) e `"Por que essa escalação & Cobertura de Papéis"` (Arena).

---

## Atualizações Intencionais de Snapshots (v1 → v2)

Os seguintes arquivos de snapshot foram atualizados após inspeção dos diffs gerados pelo comportamento v2:
1. `src/engine/__tests__/__snapshots__/skillClassifier.test.js.snap`: inclusão dos campos aditivos v2 (`effects`, `duration`, `condition`, `cost`, `groupId`) e remoção dos overrides cobertos pelos dados reais.
2. `src/engine/__tests__/__snapshots__/deckAssembly.test.js.snap`: novo deck e `deckScore` superior via busca com poda + cobertura de papéis (`portfolio`).
3. `src/engine/__tests__/__snapshots__/motorBaselineSnapshots.test.js.snap`: matriz de 80 builds e Team Trials v2 (busca com poda, `skillValue`, cobertura de papéis e algoritmo Húngaro).

---

## Passos Manuais Opcionais para Calibração Externa

1. **`src/data/meta_decks.json`**: preencha o array `entries` com composições externas (cenário, distância, estilo, `ratio`, `keyCardIds`, `keySkills`, `source`, `updatedAt`) para ativar `"Meta de referência"` em vez de `"Referência ideal do app"`.
2. **`src/data/reference_rankings.json`**: adicione rankings de cartas e decks com fonte e data e execute `npm run calibrate:engine` para medir a correlação de Spearman ($\rho$) do motor contra a referência externa.

---

## Consistência do meta

Correções de consistência entre o montador do usuário, a referência ideal do app, o desempenho do Team Trials e a calibração da penalidade de duplicatas (branch alvo `fix/motor-meta-consistencia`):

### 1. Referência ideal consistente (`generateMetaReferenceDeck`, `compareToMeta`)
- **Mecanismo**: `generateMetaReferenceDeck` agora utiliza exatamente o mesmo montador do usuário (`assembleDeckFromStrategy` com `referenceMode: true` sobre o catálogo completo em MLB `4LB`, mesma instância de `uma` e mesmas restrições de personagem/Link/empréstimo), compartilhando `_memoCache` de cartas/perfis entre `generateBestDecks` e `generateMetaReferenceDeck`.
- **Invariante e salvaguarda em `compareToMeta`**: contra `sourceMode === 'app_ideal_fallback'` (`"Referência ideal do app"`), `scoreDelta` nunca é positivo (`<= 0`), `metaPercent` não recebe teto artificial de `100%` antes da classificação (ficando `< 100` sempre que há `missingKeyCards`) e, em caso de violação além de `1 pt` de arredondamento, `compareToMeta` recalcula a referência como o próprio deck do usuário e registra aviso em `console.warn` (modo DEV).
- **Medição nas 80 builds (`5 cenários × 4 distâncias × 4 estilos`, fixture 26 Umas / 199 cartas)**:

| Métrica (80 builds) | Antes | Depois |
| --- | ---: | ---: |
| Builds acima da referência ideal (`> +1 pt`) | **63 / 80 (78,8%)** | **0 / 80 (0%)** |
| `scoreDelta` (min / p25 / med / p75 / máx) | med **`+77`** · máx **`+187`** | **`-210` / `-109` / `-93` / `-79` / `-42`** |
| `metaPercent` vs `"Referência ideal do app"` | travado em **`100%`** | **`89%` / `94%` / `95%` / `96%` / `98%`** |
| Tempo `generateBestDecks` + `generateMetaReferenceDeck` | ~150–346 ms | med **`98,8 ms`** (máx **`231,9 ms`**, B1 ~**303 ms**) |

### 2. Desempenho do Team Trials e Web Worker (`optimizeTeamTrials`, `teamTrials.worker.js`)
- **Otimização síncrona**: memoização por execução (`memoCache` em `scoreCard`, `synergy`, `events`, `cardProfilesByCtx` e `deckBuild` para combinações idênticas `(umaId, scenarioId, distance, style, surface)` entre divisões), somada a `teamTrials.deckSearchOverrides` (`topNPerType: 5`, `beamWidth: 5`, `maxRatioFlexDelta: 0`) em `src/data/meta_weights.json`.
- **Web Worker**: execução assíncrona sem dependências em `src/engine/teamTrials.worker.js` + `src/engine/teamTrialsRunner.js` + `src/hooks/useTeamTrialsOptimizer.js` com overlay de repositório em memória e fallback síncrono automático quando `Worker` não está disponível (testes Vitest/Node), garantindo equivalência exata na fixture.
- **Medição de tempos e impacto**:

| Operação | Antes | Depois (Síncrono) | Navegador (Worker + UI) |
| --- | ---: | ---: | --- |
| `optimizeTeamTrials` (`scenario_grandmasters`) | **1406,8 ms** (1223 ms *longtask*) | **628,8 ms** frio / **251,9 ms** quente | **0** *long tasks* > 200 ms (máx **163 ms** nav / **184 ms** clique) |
| `optimizeTeamTrials` (`scenario_ura`) | **953,0 ms** | **449,9 ms** | `235,076 pts` no Worker sem bloqueio |
| Score `scenario_grandmasters` (vs sem poda reduzida) | `237.895` | `238.098` (**+203 pts / +0,09%**) | Idêntico ao síncrono (`consistencyFixV2.test.js`) |

### 3. Distribuição de `duplicatePenalty` nas 80 builds
- **Correção em `analyzeDeckPortfolio` (`src/engine/deckPortfolio.js`)**: colisões brancas (mesmo tendo `groupId` compartilhado com uma versão Gold em outra carta) deixaram de ser cobradas como colisão Gold. A penalidade cheia (`duplicatePenaltyPerExtra = -16`) aplica-se apenas quando há **2+ fontes Gold/Evolved** no mesmo grupo/skill (`goldSources.size >= 2`); colisões apenas brancas/precursoras usam `duplicateWhiteMultiplier = 0.125` (`-2 pts` por cópia extra).

| Distribuição de `duplicatePenalty` (80 builds) | Antes | Depois |
| --- | ---: | ---: |
| Decks com penalidade classificada como Gold | **80 / 80 (100%)** | **1 / 80** (`isGoldCollision` real) |
| Faixa (`min / p25 / med / p75 / máx`) | **`-128` / `-80` / `-64` / `-48` / `-16`** | **`-26` / `-14` / `-14` / `-10` / `-4`** |
| Valores distintos entre builds | baixa discriminação (~-64 típico) | **11 valores distintos** |

### 4. Atualizações Intencionais de Snapshots e Validação
- `src/engine/__tests__/__snapshots__/deckAssembly.test.js.snap`: mesmas 6 cartas (`trainingScore: 1251`, `skillSynergyScore: 425`), com `deckScore: 1620 -> 1704` (+84 pts pela redução da penalidade em colisões brancas).
- `src/engine/__tests__/__snapshots__/motorBaselineSnapshots.test.js.snap`: atualização esperada na matriz de 80 builds (novos scores/cartas sem distorção de `-16` em hints brancas) e no Team Trials (`teamTrials.deckSearchOverrides` + penalidade calibrada).
- **Comandos de verificação**: `npm run lint`, `npm test`, `npm run check:contrast`, `npm run check:style-debt`, `npm run build`, `npm run check:bundle`.

---

## Calibração Global (`meta_decks.json`, `reference_rankings.json` e `support_unique_effects.json`)

- **`src/data/meta_decks.json`**: preenchido com **43 builds curadas do Global** (Game8 / GameTora / comunidade Global, cobrindo **todos os 5 cenários × 4 distâncias**, `team_trials`, `alternativeCardIds` com substitutas SSR/SR e curadoria específica por Uma para *Gold Ship*, *Sakura Bakushin O*, *Oguri Cap*, *Silence Suzuka*, *Mejiro McQueen*, *Tokai Teio* e *Maruzensky*).
- **Montagem guiada pelo meta (`deckBuilder.js` + `metaCompare.js`)**:
  - `findExplicitMetaEntry` prioriza curadoria específica por `umaId` antes do arquétipo genérico de cenário/distância/estilo.
  - `assembleDeckFromStrategy` usa `ratio`, `keyCardIds` e `alternativeCardIds` (pesos `metaGuidance` em `meta_weights.json`) para alinhar o deck ao meta e adaptar ao inventário real do usuário.
  - Correção no slot de Empréstimo (`ownedUsedChars` / `ownedHasSupport`) + `scenarioLinkDeckBonusByScenario` em `meta_weights.json`, garantindo que a carta Link do cenário (`Ancestors & Guides` no Grandmasters, `Light Hello` no Grand Live, `Riko Kashimoto` na Unity Cup) entre nos decks #1 e #2 mesmo quando o usuário não a possui no inventário.
- **Resultados (`node scripts/calibrate-engine.mjs`)**:

| Categoria | Baseline | Pós-calibração + Unique Effects + Meta-Guided | Top-5 / Sobreposição |
| --- | ---: | ---: | ---: |
| GM Speed | `0.3939` | **`0.8303`** | 40% |
| GM Wisdom / Wit | `0.8167` | **`0.8167`** | 60% |
| GM Guts | `0.4524` | **`0.7143`** | **80%** |
| Grand Live Speed | `0.6071` | `0.5714` | **80%** |
| GM Power | `0.1429` | **`0.4286`** | 40% |
| MNT Speed Race Bonus | `0.0857` | **`0.4286`** | 40% |
| GM Stamina | `0.0000` | **`0.1905`** | 20% |
| **Spearman médio (cartas)** | `0.3570` | **`0.5686`** | — |
| **Sobreposição média (decks)** | `25.0%` | **`77.8%`** | **4–5/6** cartas |

- **Invariante 80 builds (`5×4×4`)**: **0 violações** (`80/80` cobertas por `explicit_meta` e `80/80` respeitando `scoreDelta <= 0` sob `forceAppFallback: true`).


