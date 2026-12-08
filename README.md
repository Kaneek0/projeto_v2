# CarotLabs

Assistente e otimizador de builds para **Umamusume: Pretty Derby (versão Global)**. O aplicativo ajuda treinadores a gerenciar seu inventário local de Umas, Cartas de Suporte e Parents, montar decks de Carreira, otimizar times de Team Trials, comparar builds e cartas, consultar guias de cenários e priorizar skills e sparks.

## O que o app faz

- **Inventário local**: cadastro de Umas (com nível de estrelas), Cartas de Suporte (com nível de uncap/LB e nível customizado), Parents próprios (incluindo sparks azuis, rosas e cinzas por parent e avós) e itens customizados, com suporte a exportação/importação em JSON.
- **Montagem de builds de Carreira**: recomendação de decks de 6 cartas (5 próprias + 1 empréstimo) adaptados ao cenário, distância, estilo de corrida e pesos do meta, com guia de skills, sparks e plano de upgrade.
- **Otimização de Team Trials (Arena)**: distribuição automática de Umas e decks para as 5 categorias (Sprint, Mile, Medium, Long, Dirt) respeitando conflitos de personagem e afinidade.
- **Comparador & Prioridades**: comparação lado a lado de cartas, impacto de LB/Uncap e prioridades de treino.
- **Guias de Cenários & Parents**: guias dos cenários da versão Global e integração de busca de Parents com dados do `uma.moe`.

## Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS 3, Lucide Icons
- **Qualidade**: oxlint, Vitest + jsdom
- **Persistência local**: `localStorage` (inventário, tema e overrides) e `IndexedDB` (dados sincronizados)

## Como rodar localmente

Requisitos: Node.js LTS (v20+) e npm.

```bash
npm i
npm run dev
```

O servidor de desenvolvimento sobe em `http://localhost:3000`.

Outros scripts úteis:

```bash
npm run lint              # Verificação estática com oxlint
npm test                  # Executa a suíte de testes com Vitest
npm run test:coverage     # Executa testes com relatório e meta de cobertura (v8)
npm run check:contrast    # Verifica contraste WCAG AA (>= 4,5:1) nos temas claro e escuro
npm run check:style-debt  # Valida limites de !important e ausência de classes legadas/hex arbitrários
npm run check:images      # Valida URLs de imagens do catálogo (adicione -- --network para testar HTTP)
npm run check:bundle      # Verifica orçamento de tamanho do JS inicial em dist/
npm run test:visual       # Gera capturas visuais (375px, 768px, 1280px) via @playwright/test
npm run sync:data         # Sincroniza base local de Umas/cartas a partir das fontes da comunidade
npm run build:skill-meta  # Gera src/data/skill_meta.json a partir dos metadados de skills
npm run build             # Gera o bundle de produção em dist/
npm run preview           # Pré-visualiza o build de produção
```

> Para rodar `npm run test:visual` em uma máquina nova, instale o navegador do Playwright uma vez com `npx playwright install chromium`. O script permanece fora do CI para manter o pipeline rápido.

## Fontes de dados e atribuição

Os dados de personagens, cartas de suporte, skills e afinidades utilizam informações de projetos da comunidade (veja detalhes e licenças em [`CREDITS.md`](./CREDITS.md)):

- **UmaTools** (`daftuyda/UmaTools`)
- **uma.moe**
- **umamusumedb** (`shiyuzi-ship-it/umamusumedb`)

Todos os nomes, imagens, personagens e marcas de *Umamusume: Pretty Derby* pertencem à **Cygames, Inc.** Este é um projeto de fãs, não oficial e sem fins lucrativos.

## Estrutura de pastas

```text
├── docs/              # Relatórios de métricas, decisões técnicas e divergências
├── public/            # Assets estáticos servidos na raiz (favicon)
├── scripts/           # Scripts Node (sync, metadados, contraste, imagens e orçamento de bundle)
└── src/
    ├── assets/        # Banners WebP e imagens empacotados pelo Vite
    ├── components/    # Interface React modular (arena/, build/, compare/, inventory/, modals/, ui/, visuals/)
    ├── data/          # Base de Umas, cartas, pesos, proporções de deck, eventos e guias
    ├── engine/        # Motor de pontuação, montagem de deck, skills e Team Trials
    ├── hooks/         # Hooks de estado, tema, repositório e inventário
    └── storage/       # Camada de persistência local (IndexedDB + migrações)
```

## Escopo atual

- Focado no servidor **Global** de *Umamusume: Pretty Derby*.
- 100% client-side, sem necessidade de conta ou servidor próprio; sincronização opcional de atualizações remotas a partir dos repositórios da comunidade.
- Interface em português do Brasil (`pt-BR`) com termos do jogo em inglês (ex.: *Speed*, *Stamina*, *Uncap/LB*, *Sparks*) para facilitar a correspondência direta com a versão Global.

## Licença

Distribuído sob a licença **GNU General Public License v3.0 (GPL-3.0)**. Consulte o arquivo [`LICENSE`](./LICENSE) para o texto completo.