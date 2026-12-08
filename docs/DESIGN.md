# Direção Visual — Tema Tracen (CarotLabs)

## 1. Conceito

O tema **Tracen** traduz o universo da Academia Tracen para um sistema visual esportivo, claro e editorial — inspirado nos boletins de treino, quadros de programação de corridas, faixas de pista e flâmulas de campeonato.

- **Dois modos**: **Dia no Tracen** (claro, papel quente de boletim sobre pista de grama) e **Noite no Tracen** (escuro, gramado noturno iluminado sob refletores). O padrão acompanha a preferência do sistema (`prefers-color-scheme`) quando o usuário ainda não escolheu manualmente (`umaoptima_theme`).
- **Profundidade sem blur**: nada de vidro fosco (`backdrop-filter`) ou sombras borradas. A elevação nasce de papel empilhado (`border-bottom: 3px` / `box-shadow: 0 3px 0 0 var(--line-strong)`).
- **Formas consistentes**:
  - Cartões / painéis (`rounded-card`): `12px`
  - Controles / inputs / selects (`rounded-control`): `10px`
  - Chips / tags (`rounded-chip`): `8px`
  - Botões (`rounded-pill`): `999px` (pílula)
- **Movimento contido**: apenas `transform` e `opacity`, respeitando `@media (prefers-reduced-motion: reduce)`.
- **Sem nova arte oficial**: todos os motivos visuais (flâmula, raia de pista, número de peito e sakura) são construídos em CSS e SVG próprios.

---

## 2. Paleta Semântica

Todos os pares texto/fundo respeitam contraste mínimo **WCAG AA ≥ 4,5:1** (verificado automaticamente por `npm run check:contrast`).

### Superfícies, linhas e tintas

| Token | Dia no Tracen (Claro) | Noite no Tracen (Escuro) | Uso |
| :--- | :--- | :--- | :--- |
| `--canvas` | `#F6F3E8` | `#0F1A14` | Fundo geral da página |
| `--surface` | `#FFFDF7` | `#16241B` | Superfície de cartões, boletins e controles |
| `--subsurface` | `#F0EBDC` | `#1E3025` | Áreas recuadas, pistas vazias, subpainéis |
| `--surface-hover` | `#E6E0CE` | `#24392C` | Hover discreto sobre superfícies neutras |
| `--line` | `#DCE0D2` | `#2C4435` | Bordas estruturais de 1px |
| `--line-strong` | `#C7CEBE` | `#3A5A46` | Bordas de controles, sombra de papel (`shadow-paper`) e linhas de raia |
| `--ink` | `#1C261F` | `#F3EFE0` | Texto principal e títulos |
| `--ink-secondary` | `#48584E` | `#C9D3C6` | Texto secundário, rótulos e subtítulos |
| `--ink-muted` | `#566659` | `#97A89B` | Metadados, contadores e rodapé |

### Acentos semânticos

| Token | Claro (`solid` / `on`) | Escuro (`solid` / `on`) | Papel |
| :--- | :--- | :--- | :--- |
| `turf` | `#14703B` / `#FFFFFF` | `#3DD17F` / `#0F1A14` | Ação primária (máx. 1 por tela), preenchimento de pista e aba ativa |
| `sakura` | `#B91C5C` / `#FFFFFF` | `#FF6FA5` / `#0F1A14` | Destaque, seleção, foco visível, marcador de progresso e ação secundária |
| `gold` | `#E09A15` / `#1C261F` | `#F2B84B` / `#0F1A14` | Raridade SSR/SR, aptidão S, conquistas e skills douradas |
| `navy` | `#12355B` / `#FFFFFF` | `#5BB8F0` / `#0F1A14` | Contraste institucional de apoio no modo claro |
| `sky` | `#0369A1` / `#FFFFFF` | `#5BB8F0` / `#0F1A14` | Aptidão B, referências de suporte e links informativos |

### Chips de Status e Tipos de Carta

As cores de status são usadas **exclusivamente em chips com texto escrito** (nunca apenas cor isolada):

| Status / Tipo | Claro (`bg` / `text`) | Escuro (`bg` / `text`) | Rótulo pt-BR |
| :--- | :--- | :--- | :--- |
| `stat-speed` | `#E3F1FB` / `#0B5C96` | `#1B3A52` / `#7CC4F5` | Velocidade |
| `stat-stamina` | `#FDEBDD` / `#9A4A06` | `#4A2E17` / `#F5A55E` | Stamina |
| `stat-power` | `#FBF1CC` / `#7A5B00` | `#46391A` / `#F2CF5E` | Força |
| `stat-guts` | `#FBE3EC` / `#A3194F` | `#4A1E32` / `#FF8CB5` | Garra |
| `stat-wit` | `#DFF3E7` / `#14703B` | `#1B4630` / `#6EE3A0` | Inteligência |
| `stat-friend` *(carta Pal)* | `#E8F3EE` / `#146347` | `#1B3D32` / `#7ADBB6` | Amizade |
| `stat-group` *(carta Grupo)* | `#EEEAFB` / `#523699` | `#2E244A` / `#C4B2FF` | Grupo |

### Raridades

| Raridade | Claro (`bg` / `text` / `border`) | Escuro (`bg` / `text` / `border`) |
| :--- | :--- | :--- |
| `SSR` | `#E09A15` / `#1C261F` / `#B87A0B` | `#F2B84B` / `#0F1A14` / `#F2B84B` |
| `SR` | `#FFFDF7` / `#7A5B00` / `#D69214` | `#16241B` / `#F2CF5E` / `#F2B84B` |
| `R` | `#F0EBDC` / `#48584E` / `#C7CEBE` | `#1E3025` / `#C9D3C6` / `#3A5A46` |

---

## 3. Acentos por Cenário (derivados dos banners reais)

Cada cenário em `src/assets/images/scenario_*` define `--scn-accent` (texto/borda/faixa), `--scn-accent-bg` (fundo suave) e `--scn-accent-on` (texto sobre acento sólido) por meio do atributo `[data-scenario="..."]`:

| Cenário (`data-scenario`) | Banner de origem e paleta dominante | Claro (`accent` / `bg` / `on`) | Escuro (`accent` / `bg` / `on`) |
| :--- | :--- | :--- | :--- |
| **Grand Masters** (`scenario_grandmasters`, `grandmasters`) | `scenario-grandmasters-banner.webp` — céu dourado imperial, brasão lunar azul e coroa âmbar | `#924D05` / `#FDF2DE` / `#FFFFFF` | `#F4B942` / `#3D2E14` / `#0F1A14` |
| **Grand Live** (`scenario_grand_live`, `grand_live`) | `scenario-grand-live-banner.webp` — palco noturno de show com holofotes magenta e violeta | `#8B2282` / `#F8E8F7` / `#FFFFFF` | `#EC88E4` / `#3A1D3B` / `#0F1A14` |
| **Make a New Track!! / Trackblazer** (`scenario_mnt`, `trackblazer`) | `scenario-trackblazer-banner.webp` — pôr do sol vermelhão-laranja sobre a pista e flâmulas | `#A8350E` / `#FCECE4` / `#FFFFFF` | `#FA9266` / `#452316` / `#0F1A14` |
| **Unity Cup (Aoharu)** (`scenario_unity_cup`, `unity_cup`) | `scenario-unity-cup-banner.webp` — chamas azuis/ciano de espírito de equipe no campus diurno | `#0B6684` / `#E1F4FA` / `#FFFFFF` | `#5AD2F4` / `#153844` / `#0F1A14` |
| **URA Finale** (`scenario_ura`, `ura_finale`) | `scenario-ura-finale-banner.webp` — pétalas de sakura emoldurando o portal de chegada da primavera | `#B91C5C` / `#FBE4EE` / `#FFFFFF` | `#FF78AC` / `#451B2E` / `#0F1A14` |

---

## 4. Tipografia

Carregada em um único `<link>` do Google Fonts com apenas os pesos efetivamente usados:

- **Títulos (`h1` a `h4`, `.font-display`)**: `M PLUS Rounded 1c` (`700`, `800`) — personalidade acolhedora e esportiva da academia.
- **Corpo e controles (`.font-sans`)**: `Inter` (`400`, `500`, `600`, `700`) — leitura densa de tabelas, decks e descrições.
- **Números e código (`.font-mono`)**: `JetBrains Mono` (`500`, `700`) — pontuações, metas de status, níveis e IDs (`tabular-nums`).
- **Logo apenas (`.font-pixel`)**: `Pixelify Sans` (`600`, `700`) — assinatura exclusiva da marca **CarotLabs**.

---

## 5. Motivos Visuais (CSS & SVG)

1. **Boletim em papel empilhado (`Panel`)**: superfície `surface`, borda 1px `line`, sombra sólida inferior `shadow-paper` (`0 3px 0 0 var(--line-strong)`) e faixa superior de `4px` em `turf` (ou `--scn-accent` quando dentro de `[data-scenario]`).
2. **Linhas de raia no cabeçalho**: faixa superior `turf` de `4px` acompanhada de fundo repetido discreto de linhas horizontais de pista em CSS puro (`repeating-linear-gradient`, sem imagem).
3. **Flâmula (`Pennant`)**: recorte de bandeira de chegada via `clip-path: polygon(0 0, 100% 0, 86% 50%, 100% 100%, 0 100%)` nos tons `ssr`, `sr` e `r`.
4. **Barra em formato de pista (`ProgressTrack`)**: trilho `subsurface` com duas linhas tracejadas superior/inferior (`1px dashed var(--line-strong)`), preenchimento `turf` e marcador circular `sakura`.
5. **Número de peito & Sakura**: divisores e acentos de foco/seleção em `sakura`, garantindo feedback tátil sem ruído visual.

---

## 6. Regras de Uso das Cores

1. **Turf = ação primária**: no máximo **um botão primário (`turf`) por tela/contexto**, evitando competição visual.
2. **Sakura = destaque e seleção**: reservado a seleção de texto, foco de teclado (`2px` com recuo), ação secundária em contorno, marcador de progresso e aptidão `A`.
3. **Ouro = raridade e conquista**: flâmula `SSR`, moldura de miniaturas `SSR`, aptidão `S` e skills douradas.
4. **Status só em chips com texto**: nunca usar apenas um ponto ou barra colorida para indicar Velocidade/Stamina/Força/Garra/Inteligência; o rótulo deve acompanhar sempre.
5. **Acessibilidade de contraste e teclado**: nenhum par texto/fundo abaixo de `4,5:1`; todo elemento interativo exibe `focus-visible` nítido de `2px` com recuo de `2px`.

---

## 7. Catálogo de Componentes (`src/components/ui/`)

| Componente | Especificação resumida |
| :--- | :--- |
| `Panel` | Cartão "boletim" (`rounded-card`, `bg-surface`, `border-line`, `shadow-paper`), faixa superior `4px` (`turf` ou `--scn-accent`), slots opcionais de título, subtítulo e ações. Variante `subpanel` para blocos internos. |
| `Pennant` | Flâmula recortada em `clip-path`. Tons `ssr` (ouro cheio), `sr` (ouro em contorno) e `r` (neutro). |
| `StatChip` | Chip `rounded-chip` com rótulo escrito para Velocidade, Stamina, Força, Garra, Inteligência, Amizade (`Friend`) e Grupo (`Group`). |
| `Button` | Pílula (`rounded-pill`) com variantes `primary` (turf), `secondary` (contorno sakura) e `tertiary` (neutro). Pressionar aplica `translateY(1px)` e reduz `border-bottom` de `3px` para `1px`. |
| `ProgressTrack` | Pista com bordas tracejadas, preenchimento `turf` e marcador `sakura`. Expõe `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax` e rótulo legível. |
| `AptitudeCell` | Célula de aptidão mostrando sempre a letra: `S` ouro, `A` sakura, `B` sky, `C` turf, `D–G` neutro. |
| `Tabs` | Lista horizontal com rolagem no mobile (`overflow-x-auto`), aba ativa em superfície elevada e base inferior de `3px` na cor primária. |
| `Input` / `Select` / `Textarea` | Controles com `rounded-control` (`10px`), borda `line-strong` e foco visível `sakura`. |
| `ThumbFrame` | Moldura de `2px` em `line-strong` para miniaturas, ou borda `gold` para cartas `SSR`. |

> **Prévia interativa de desenvolvimento**: execute `npm run dev` e acesse `/?preview=tracen` para inspecionar todos os tokens, cenários e componentes lado a lado em **Dia no Tracen** e **Noite no Tracen**.
