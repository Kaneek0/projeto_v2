# Divergências entre `skill_meta.json` e o Baseline da Fase 1

Após a integração de `src/data/skill_meta.json` (gerado a partir de `daftuyda/UmaTools/public/assets/skills_all.json`) em `src/engine/SkillRecommender.js`, os testes de caracterização da Fase 1 foram executados sem alterar o snapshot original (`src/engine/__tests__/__snapshots__/skillClassifier.test.js.snap`).

Os demais testes da Fase 1 (`GameRepository.test.js`, `cardPower.test.js`, `deckAssembly.test.js`, `UmaToolsMapper.test.js`) passaram sem nenhuma divergência.

Em `skillClassifier.test.js`, **15 de 20 skills** mantiveram saída idêntica e **5 skills** apresentaram divergências entre as heurísticas antigas por nome (regex) e os dados reais do jogo em `skill_meta.json`:

## Tabela de Divergências para Revisão

| Skill | ID (`skills_all.json`) | Campo afetado | Baseline Fase 1 (regex por nome) | Novo valor (`skill_meta.json`) | Evidência nos dados do jogo |
| --- | --- | --- | --- | --- | --- |
| **Groundwork** | `201601` | `detectRoleFromName` (`role`) | `Largada / Posição` | `Aceleração` | `iconid: 20041`, efeito `type: 31` (aceleração `+2000` em `activate_count_start>=3`). Observação: `classifySkill('Groundwork')` continua retornando `Largada / Posição` via `SKILL_OVERRIDES`. |
| **Encroaching Shadow** | `200641` | `detectStyleFromName` (`style`) | `null` | `["EndRunner"]` | Condição real: `running_style==4&is_lastspurt==1&corner==0` (exclusiva de End Closer). Observação: `classifySkill` já retornava `["EndRunner"]` via `SKILL_OVERRIDES`. |
| **Late Surger Savvy ○** | `201542` | `detectRoleFromName` (`role`) | `Velocidade` | `Passiva (Verde)` | `iconid: 10051`, efeito `type: 5` (passiva verde de Wit + campo de visão). O regex antigo não reconhecia `Savvy` como passiva verde. Observação: `classifySkill` já tinha override como `Passiva (Verde)`. |
| **Mystifying Murmur** | `201161` | `detectDistanceFromName` e `classifySkill.distances` | `null` | `["Medium"]` | Condição real: `distance_type==3&phase==1&blocked_front_continuetime>=1` (só ativa em corridas Medium). O nome não contém a palavra "Medium". |
| **Stamina Eater** | `201222` | `detectDistanceFromName` e `classifySkill.distances` | `null` | `["Long"]` | Condição real: `distance_type==4&phase_random==1&order>=5` (só ativa em corridas Long). O nome não contém a palavra "Long". |

## Fallbacks acionados na tabela de teste

Dois itens da tabela de caracterização não existem em `skills_all.json` e acionaram o fallback por nome com `console.warn` em modo dev (comportamento esperado):

- `Initial Speed bonus` — hint de atributo (não é skill); `isNonSkillStatHint` retornou `true`.
- `Muddy Track` — nome genérico sintético usado no teste; fallback por nome manteve `Passiva (Verde)` + `surface: "Dirt"`.

## Status dos Snapshots

As 5 divergências listadas acima foram **aprovadas** na branch `chore/fechamento-tema` (registrado em `docs/DECISOES.md`). O bloco de adaptação foi removido de `src/engine/__tests__/skillClassifier.test.js` e o snapshot `src/engine/__tests__/__snapshots__/skillClassifier.test.js.snap` foi atualizado com `npx vitest run -u`.
