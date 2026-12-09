# Motor de Recomendação v2 (`src/engine/`)

Documentação técnica da arquitetura, fórmulas, fontes de mecânica, esquemas de dados e auditoria de desempenho/calibração do motor de recomendação (decks, cartas, skills e Team Trials).

---

## Rede de Segurança e Desempenho (Fase 0)

### Inventário de Referência
- Fixture determinística em `src/engine/__tests__/testInventoryFixture.js` espelhando o inventário real de teste: **26 Umas** e **199 Cartas de Suporte** (`game_master.json`).
- Cobertura de caracterização (`src/engine/__tests__/motorBaselineSnapshots.test.js`):
  - Matriz **5 cenários × 4 distâncias (`Sprint`, `Mile`, `Medium`, `Long`) × 4 estilos (`FrontRunner`, `PaceChaser`, `LateBloomer`, `EndRunner`)** = **80 builds**.
  - Otimização completa do **Team Trials** (`scenario_grandmasters`, `scenario_ura`).

### Orçamento de Desempenho (`< 1000 ms`)

| Operação (26 Umas, 199 Cartas) | Baseline v1 (Fase 0) | Orçamento | Observações |
| --- | ---: | ---: | --- |
| `generateBestDecks` + `generateMetaReferenceDeck` | **36 ms** | < 1000 ms | Média de 1 execução quente em `vitest` (`scenario_grandmasters`, `Medium`, `PaceChaser`) |
| Matriz 80 builds (5×4×4) | **2560 ms** (~32 ms/build) | — | Snapshot de caracterização completo |
| `optimizeTeamTrials` (2 cenários) | **1122 ms** (~561 ms/execução) | — | Inclui decks recomendados + benchmark |

### Script de Calibração (`scripts/calibrate-engine.mjs`)
- Executado sem dependências externas via `npm run calibrate:engine` (ou `node scripts/calibrate-engine.mjs`).
- Lê `src/data/reference_rankings.json` (opcional) contendo listas ranqueadas de cartas e decks com `source` e `updatedAt`, calculando correlação de Spearman ($\rho$) e sobreposição Top-$K$.
- Quando `src/data/reference_rankings.json` não existe, exibe aviso e encerra com código `0`.
