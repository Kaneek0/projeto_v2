import { SCENARIO_DECK_RATIOS, formatDeckRatio } from './deckRatios';

export const SCENARIO_LINK_GROUPS_BY_ID = {
  scenario_grandmasters: [
    {
      character: 'Ancestors & Guides (Três Deusas)',
      prefixes: ['Ancestors & Guides'],
      roleLabel: 'Link Oficial · Group',
      effect:
        'Ativa o evento pós-treino permitindo escolher Fragmentos Vermelho, Azul ou Amarelo, garante o estado Pure Passion e desbloqueia a cadeia das Três Deusas.',
    },
  ],
  scenario_grand_live: [
    {
      character: 'Light Hello',
      prefixes: ['Light Hello'],
      roleLabel: 'Link Principal · Friend',
      effect:
        'Aumenta fortemente o ganho de Tokens de Performance, recupera energia/humor e libera o show final verdadeiro (Gold Skill do cenário com 18+ músicas).',
    },
    {
      character: 'Smart Falcon',
      prefixes: ['Smart Falcon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Full Speed Ahead!" no concerto final.',
    },
    {
      character: 'Agnes Tachyon',
      prefixes: ['Agnes Tachyon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Come What May" no concerto final.',
    },
    {
      character: 'Silence Suzuka',
      prefixes: ['Silence Suzuka'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Trackblazer" no concerto final.',
    },
    {
      character: 'Mihono Bourbon',
      prefixes: ['Mihono Bourbon'],
      roleLabel: 'Link de Concerto · Uma',
      effect:
        'Gera Tokens de Performance extras nos treinos e desbloqueia a Gold Skill "Concentration" no concerto final.',
    },
  ],
  scenario_mnt: [],
  scenario_unity_cup: [
    {
      character: 'Riko Kashimoto',
      prefixes: ['Riko Kashimoto'],
      roleLabel: 'Link Principal · Friend',
      effect:
        'Presidente interina da Unity Cup; entrega dezenas de Stamina + Guts nos passeios, protege contra falhas e fortalece os treinos de equipe.',
    },
    {
      character: 'Rice Shower',
      prefixes: ['Rice Shower'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; concede bônus em Unity Trainings e na versão Power SSR entrega "Swinging Maestro" para Medium/Long.',
    },
    {
      character: 'Taiki Shuttle',
      prefixes: ['Taiki Shuttle'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; concede bônus de atributos em Unity Trainings, Spirit Bursts e eventos do cenário.',
    },
    {
      character: 'Haru Urara',
      prefixes: ['Haru Urara'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; acelera sinergia de equipe em treinos (destaque também para sua versão Guts SSR de amizade).',
    },
    {
      character: 'Matikanefukukitaru',
      prefixes: ['Matikanefukukitaru'],
      roleLabel: 'Link da Equipe · Uma',
      effect:
        'Membro inicial da equipe Unity; recebe bônus de treino em equipe e eventos extras (sua versão Speed SSR tem ainda 10% Race Bonus).',
    },
  ],
  scenario_ura: [
    {
      character: 'Tazuna Hayakawa',
      prefixes: ['Tazuna Hayakawa'],
      roleLabel: 'Elenco Principal · Friend',
      effect:
        'Secretária de Tracen na URA Finale; seus passeios limpam condições negativas, curam energia, sobem humor e entregam dicas de saída/posicionamento.',
    },
    {
      character: 'Aoi Kiryuin',
      prefixes: ['Aoi Kiryuin'],
      roleLabel: 'Elenco Rival · Friend',
      effect:
        'Treinadora da rival Happy Meek; eleva o evento de 50.000 fãs em Novembro (Ano 2) de "Iron Will" Lv1 para Lv3 e entrega Skill Points extras na conclusão.',
    },
  ],
};

export const SCENARIO_SHORT_NAMES = {
  scenario_grandmasters: 'Grandmasters',
  scenario_grand_live: 'Grand Live',
  scenario_mnt: 'Trackblazer',
  scenario_unity_cup: 'Unity Cup',
  scenario_ura: 'URA Finale',
};

export const SCENARIO_BADGE_STYLES = {
  scenario_grandmasters:
    'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/40',
  scenario_grand_live:
    'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-500/40',
  scenario_mnt:
    'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-500/40',
  scenario_unity_cup:
    'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/40',
  scenario_ura:
    'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-600',
};

function matchesPrefix(cardName, prefixes = []) {
  if (!cardName) return false;
  const lower = String(cardName).toLowerCase();
  return prefixes.some((prefix) => {
    const p = prefix.toLowerCase();
    return lower === p || lower.startsWith(`${p} (`) || lower.startsWith(`${p} `);
  });
}

export function getScenarioLinksForCard(cardOrName) {
  const cardName = typeof cardOrName === 'string' ? cardOrName : cardOrName?.name;
  if (!cardName) return [];
  const links = [];

  Object.entries(SCENARIO_LINK_GROUPS_BY_ID).forEach(([scenarioId, groups]) => {
    for (const group of groups) {
      if (matchesPrefix(cardName, group.prefixes)) {
        links.push({
          scenarioId,
          scenarioName: SCENARIO_SHORT_NAMES[scenarioId] || scenarioId,
          character: group.character,
          roleLabel: group.roleLabel,
          effect: group.effect,
          badgeClass:
            SCENARIO_BADGE_STYLES[scenarioId] || SCENARIO_BADGE_STYLES.scenario_ura,
        });
        break;
      }
    }
  });

  return links;
}

export function getLinkedCardsForScenario(scenarioId, allCards = []) {
  const groups = SCENARIO_LINK_GROUPS_BY_ID[scenarioId] || [];
  if (!groups.length || !allCards.length) return [];

  const rarityWeight = { SSR: 0, SR: 1, R: 2 };
  const result = [];

  for (const group of groups) {
    const matchingCards = allCards
      .filter((c) => matchesPrefix(c.name, group.prefixes))
      .sort((a, b) => {
        const ra = rarityWeight[a.rarity] ?? 9;
        const rb = rarityWeight[b.rarity] ?? 9;
        if (ra !== rb) return ra - rb;
        return String(b.id).localeCompare(String(a.id));
      });

    if (matchingCards.length > 0) {
      result.push({
        ...group,
        cards: matchingCards,
      });
    }
  }

  return result;
}

export const SCENARIO_GUIDES_BY_ID = {
  scenario_grandmasters: {
    id: 'scenario_grandmasters',
    shortName: 'Grandmasters',
    orderLabel: 'Cenário 5 · Global Meta Atual',
    badge: 'GLOBAL META',
    badgeClass:
      'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-transparent shadow-sm',
    bestFor: 'Champions Meeting, PvP & Status Máximos',
    turns: '78 turnos',
    difficulty: 'Média-Alta (Gestão de Fragmentos)',
    raceBonusTarget: 'Importante p/ SP (recomendado 25%–35%+)',
    summary:
      'Cenário atual do meta Global focado nas Três Deusas IA (Darley Arabian, Godolphin Barb e Byerley Turk). Você coleta Fragmentos de Conhecimento coloridos durante os treinos e corridas para fundi-los e ativar Sabedorias Divinas (Bursts) de 1 turno extremamente poderosas.',
    linkCardNote:
      'A carta de Grupo "Ancestors & Guides (SSR)" (Três Deusas) é o único Link oficial de Grandmasters: permite escolher manualmente fragmentos extras após treinos e reduz o RNG. Busque 3LB/MLB ou use o slot de Empréstimo se não tiver.',
    altLinkCardIds: [],
    linkCharacters: [
      'Ancestors & Guides (Três Deusas — Carta de Grupo)',
      'Darley Arabian · Godolphin Barb · Byerley Turk (IA)',
    ],
    mechanics: [
      {
        title: 'Darley Arabian · Vermelho (Bravura / Sol)',
        tone: 'red',
        bullets: [
          'Sabedoria Divina (Burst Vermelho): restaura +50 de Energia, coloca o Humor (Mood) em Great, eleva todas as instalações acima do Nível 5 e aplica +35% de Race Bonus no turno.',
          'Melhor uso: ative 1 turno antes de eventos secretos com grandes ganhos de status ou antes das corridas principais de fim de ano / Grandmasters.',
        ],
      },
      {
        title: 'Godolphin Barb · Azul (Afeto / Mar)',
        tone: 'blue',
        bullets: [
          'Sabedoria Divina (Burst Azul): toda carta de suporte presente na instalação treinada entrega uma Dica de Skill (Skill Hint), além de bônus extras de status e Skill Points.',
          'Melhor uso: quando várias cartas com boas skills (ou sem vínculo cheio) estiverem empilhadas no mesmo treino.',
        ],
      },
      {
        title: 'Byerley Turk · Amarelo (Ordem / Terra)',
        tone: 'amber',
        bullets: [
          'Sabedoria Divina (Burst Amarelo): força TODAS as cartas presentes no treino escolhido a ativarem Friendship Training (Arco-íris), mesmo que não sejam daquele atributo ou estejam com vínculo baixo.',
          'Melhor uso: nos Summer Camps ou em turnos com 3+ cartas empilhadas em Speed/Wit/Power para explosões absurdas de status.',
        ],
      },
      {
        title: 'Fragmentos & Nível de Conhecimento',
        tone: 'emerald',
        bullets: [
          'Cada treino, corrida de objetivo ou passeio gera Fragmentos (Vermelho, Azul ou Amarelo). Corridas de objetivo e treinos com vínculo dão fragmentos extras.',
          'Fundir 8 fragmentos libera um Cristal e ativa a Sabedoria da deusa daquela cor dominante. Tente alinhar o ciclo (leva ~4 turnos por Burst) com picos de treino.',
        ],
      },
    ],
    timeline: [
      {
        phase: 'Junior Year (Ano 1)',
        goal: 'Construir Bond & Primeiras Sabedorias',
        details: [
          'Priorize treinar onde houver mais cartas de suporte (especialmente junto com a carta Ancestors & Guides) para subir amizade rapidamente.',
          'Use o Burst Azul quando tiver 2-3 cartas juntas para pegar dicas e vínculo; guarde o Burst Vermelho para emergências de energia/humor.',
        ],
      },
      {
        phase: 'Classic Year (Ano 2)',
        goal: 'Subir Níveis das Deusas & Summer Camp',
        details: [
          'No Summer Camp (Julho-Agosto), tente chegar com Energia cheia e um Burst Amarelo (Byerley) engatilhado para multiplicar qualquer pilha de cartas.',
          'Participe das corridas especiais do cenário (GUR / WBC / SWBC) conforme liberam para desbloquear bônus e skills exclusivas.',
        ],
      },
      {
        phase: 'Senior Year (Ano 3)',
        goal: 'Maximizar Status até 1500 & Escolher Deusa',
        details: [
          'Aproveite os tetos altos (Speed 1500, Power 1500) combinando Arco-íris + Sabedoria Amarela.',
          'Um turno antes da final do Grandmasters, o evento "Those Who Ran Before" permite escolher a deusa de maior afinidade para ganhar a Gold Skill dela.',
        ],
      },
      {
        phase: 'Grandmasters Finale',
        goal: 'Vencer o Torneio & Fechar Skills',
        details: [
          'Vença a corrida Grandmasters e garanta que todas as 3 deusas estejam ao menos no Nível de Conhecimento 3 para ganhar a Gold Skill extra "Firm Course Menace".',
        ],
      },
    ],
    deckAdvice: [
      {
        label: 'Curta / Mile (Speed/Wit ou 3 Guts)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_grandmasters.shortMile, { separator: ' · ' })} (Três Deusas)`,
        note: 'Excelente controle de energia com 2 Wit + Ancestors & Guides; no meta para Mile/Sprint, decks alternativos de 3 Guts + 2 Wit + Três Deusas também brilham.',
      },
      {
        label: 'Média / Longa (Medium & Long)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_grandmasters.mediumLong, { separator: ' · ' })} (Três Deusas)`,
        note: 'Para Longas exigentes (2500m+), troque 1 Wit por uma segunda Stamina ou use Super Creek / Kitasan + herança de Stamina 9★.',
      },
    ],
    exclusiveSkills: [
      {
        name: 'Wisdom of the Sun',
        type: 'gold',
        desc: 'Darley Arabian (Vermelho) — Aumenta velocidade no meio da corrida (escala com total de skills).',
        condition: 'Escolher Darley Arabian no evento pré-final com Nível de Conhecimento suficiente.',
      },
      {
        name: 'Wisdom of the Sea',
        type: 'gold',
        desc: 'Godolphin Barb (Azul) — Skill rara associada à Deusa Azul.',
        condition: 'Escolher Godolphin Barb no evento pré-final com Nível de Conhecimento suficiente.',
      },
      {
        name: 'Wisdom of the Earth',
        type: 'gold',
        desc: 'Byerley Turk (Amarelo) — Skill rara associada à Deusa Amarela.',
        condition: 'Escolher Byerley Turk no evento pré-final com Nível de Conhecimento suficiente.',
      },
      {
        name: 'Firm Course Menace',
        type: 'gold',
        desc: 'Bônus de pista firme no encerramento ("To the Runners of Tomorrow").',
        condition: 'Atingir Nível de Conhecimento 3+ nas 3 Deusas até o final.',
      },
      {
        name: 'In Body and Mind',
        type: 'gold',
        desc: 'Skill dourada de final de corrida.',
        condition: 'Vencer todas as 3 corridas especiais de colaboração (GUR, WBC e SWBC).',
      },
    ],
    commonMistakes: [
      'Desperdiçar o Burst Vermelho com a energia quase cheia (perde parte dos +50 de energia).',
      'Ativar Burst Amarelo em treinos com apenas 1 carta de suporte presente.',
      'Esquecer de equilibrar fragmentos para pegar Nível 3+ nas três deusas antes da final.',
      'Ignorar Race Bonus totalmente no deck — ele ainda ajuda bastante a acumular Skill Points suficientes para Champions Meeting.',
    ],
    proTips: [
      'Alinhar o Burst Amarelo (Byerley) com os Summer Camps de Classic e Senior gera o maior salto de status da run.',
      'Ao usar Ancestors & Guides (SSR), priorize escolher fragmentos que completem o ciclo de 8 cristais exatamente no turno ideal de descanso/treino.',
      'Cartas SR no limite máximo (MLB) frequentemente superam SSRs 0LB sem bônus fortes neste cenário.',
    ],
  },

  scenario_grand_live: {
    id: 'scenario_grand_live',
    shortName: 'Grand Live',
    orderLabel: 'Cenário 4 · Our Grand Concert',
    badge: 'SPEED 1600 · TEAM TRIALS',
    badgeClass: 'bg-sky-600 text-white border-transparent shadow-sm',
    bestFor: 'Speed 1600+, Team Trials & Chuva de Skill Points',
    turns: '78 turnos',
    difficulty: 'Média (Planejamento de Músicas)',
    raceBonusTarget: 'Baixo (evite corridas opcionais)',
    summary:
      'Cenário focado em produção musical: você coleta 5 tipos de Tokens de Performance (Dance, Passion, Vocal, Visual, Composure) ao treinar e os gasta em Lições e Músicas para turbinar os Shows Promocionais e o Grand Live final.',
    linkCardNote:
      'Grand Live possui 5 personagens com Scenario Link oficial: Light Hello (obrigatória em SSR — versão R é fraca), além de Smart Falcon, Agnes Tachyon, Silence Suzuka e Mihono Bourbon. Usar essas cartas no deck aumenta os Tokens ganhos e libera as versões Gold de suas skills no show final!',
    altLinkCardIds: ['card_10083'],
    linkCharacters: [
      'Light Hello (Principal)',
      'Smart Falcon (Full Speed Ahead!)',
      'Agnes Tachyon (Come What May)',
      'Silence Suzuka (Trackblazer)',
      'Mihono Bourbon (Concentration)',
    ],
    mechanics: [
      {
        title: '5 Tokens de Performance',
        tone: 'blue',
        bullets: [
          'Cada instalação dá tokens primários e secundários: Dance (Da), Passion (Pa), Vocal (Vo), Visual (Vi) e Composure/Mental (Co).',
          'Treinos Arco-íris (Friendship) e cartas dos 5 personagens Link multiplicam a coleta. O limite inicial de cada token é 200 (+50 a cada show concluído).',
        ],
      },
      {
        title: 'Lições vs Músicas (Song Saving)',
        tone: 'amber',
        bullets: [
          'Você compra "Técnicas de Live" (lições menores que dão status/dicas) para desbloquear a compra de "Músicas".',
          'Não desperdice tokens estourando o cap de 200; priorize sempre músicas que dão Bônus de Amizade (Friendship Bonus %), depois Bônus de Skill Points e Eficácia do seu treino principal.',
        ],
      },
      {
        title: 'Shows Promocionais & Skill Points',
        tone: 'emerald',
        bullets: [
          'Há shows no Classic Year (2x), Senior Year (1x) e o Grand Live final. Atingir o nível de expectativa garante "Great Success" com muitos status.',
          'Recompensa passiva forte: cada show entrega +5 SP por Técnica aprendida e +25 SP por Música adquirida desde o show anterior!',
        ],
      },
      {
        title: 'Bônus Planos & Economia de Energia',
        tone: 'red',
        bullets: [
          'Como o cenário exige o máximo de turnos treinando para gerar Tokens, priorize cartas com fortes bônus planos de treino e boa recuperação/baixo gasto de energia.',
          'Só faça corridas opcionais se precisar atingir a meta mínima de fãs dos objetivos.',
        ],
      },
    ],
    timeline: [
      {
        phase: 'Junior Year (Ano 1)',
        goal: 'Vínculo Rápido & Primeiras Músicas de Amizade',
        details: [
          'Foque em subir amizade das cartas e iniciar os passeios com a Light Hello.',
          'Compre as músicas iniciais focadas em Friendship Bonus % para acelerar o ano seguinte.',
        ],
      },
      {
        phase: 'Classic Year (Ano 2)',
        goal: 'Shows 1 e 2 · Evitar Cap de Tokens',
        details: [
          'Mire em adquirir cerca de 4-5 músicas até o primeiro show e ~3 músicas por janela de show seguinte.',
          'Use treinos de Wit para manter a energia alta sem perder turnos coletando tokens.',
        ],
      },
      {
        phase: 'Senior Year (Ano 3)',
        goal: 'Meta de 18 Músicas antes de Dezembro',
        details: [
          'Garanta pelo menos 18 músicas aprendidas antes do prazo de início de Dezembro do Senior Year para destravar a versão especial do show final com a Light Hello.',
          'Foque nas músicas de Skill Points e bônus de Speed/Wit para empurrar Speed rumo a 1500–1600.',
        ],
      },
      {
        phase: 'Grand Live Finale',
        goal: 'Gastar Todos os Tokens Restantes',
        details: [
          'Antes da última apresentação, converta todos os tokens sobrando em Técnicas/Músicas para maximizar o retorno final de Skill Points.',
        ],
      },
    ],
    deckAdvice: [
      {
        label: 'Curta / Mile (Meta Speed/Wit)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_grand_live.shortMile, { separator: ' · ' })} (Light Hello SSR)`,
        note: 'Decks de 3 Speed + 2 Wit + Light Hello dominam esse cenário (ex: Agnes Tachyon SR/SSR ou Silence Suzuka gerando tokens extras).',
      },
      {
        label: 'Média / Longa',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_grand_live.mediumLong, { separator: ' · ' })} (Light Hello SSR)`,
        note: 'Músicas de Stamina/Guts têm baixa prioridade; resolva Stamina com 1 carta forte (ex: Super Creek) + heranças azuis.',
      },
    ],
    exclusiveSkills: [
      {
        name: "GIRLS' LEGEND U",
        type: 'gold',
        desc: 'Scenario Gold exclusiva do show final de Grand Live com Light Hello.',
        condition: 'Aprender pelo menos 18 músicas antes do início de Dezembro do Senior Year.',
      },
      {
        name: 'Full Speed Ahead! · Come What May · Trackblazer · Concentration',
        type: 'gold',
        desc: 'Gold Skills exclusivas entregues no fim do cenário se você levar o respectivo personagem Link (Smart Falcon, Agnes Tachyon, Silence Suzuka ou Mihono Bourbon).',
        condition: 'Ter o personagem Link como corredora ou em carta de suporte no deck durante a run.',
      },
      {
        name: "Playtime's Over!",
        type: 'normal',
        desc: 'Skill de meio de corrida obtida como hint na cadeia de eventos da Light Hello.',
        condition: 'Completar os eventos/passeios da carta Light Hello (SSR).',
      },
    ],
    commonMistakes: [
      'Deixar um tipo de Token bater o limite (200/250/300) e jogar tokens fora.',
      'Comprar todas as músicas aleatoriamente sem priorizar Friendship Bonus e Skill Point Bonus.',
      'Usar Light Hello (R) achando que substitui a SSR — a perda de tokens e eventos prejudica muito a pontuação final.',
      'Fazer corridas opcionais demais e ficar sem tokens para as 18 músicas.',
    ],
    proTips: [
      'Planeje a ordem exata de Lições (padrões como 1-2-3 ou 2-2-2) para economizar Tokens e nunca ficar travado sem um tipo específico.',
      'Cartas de Agnes Tachyon, Silence Suzuka, Mihono Bourbon e Smart Falcon dão tokens extras E viram fonte garantida de Gold Skill no concerto final.',
      'Excelente cenário para farmar notas altíssimas de Team Trials por causa da combinação de Speed 1600 + toneladas de Skill Points.',
    ],
  },

  scenario_mnt: {
    id: 'scenario_mnt',
    shortName: 'Trackblazer (MANT)',
    orderLabel: 'Cenário 3 · Make a New Track',
    badge: 'RACE BONUS 50%+ · SPARKS',
    badgeClass: 'bg-amber-600 text-white border-transparent shadow-sm',
    bestFor: 'Farm de Pais/Sparks (G1s), Títulos & Altas Notas Clássicas',
    turns: '72+ turnos (sem metas fixas)',
    difficulty: 'Alta (Gestão de Loja & Calendário)',
    raceBonusTarget: 'Mín. 50% (Ideal: 63% ou 71%+)',
    summary:
      'Conhecido como MANT (Make a New Track), elimina os objetivos fixos de cada cavalinha e transforma a carreira em uma maratona de 25 a 35+ corridas. Vitórias geram Pontos de Grau e Moedas da Loja Especial para comprar megafones, tornozeleiras e itens de energia.',
    linkCardNote:
      'Trackblazer NÃO possui Scenario Link de personagem! As "cartas-chave" do cenário são todas aquelas com 10% a 15% de Race Bonus % (como Nice Nature SSR, Ikuno Dictus SSR, Marvelous Sunday SSR, Admire Vega SR, Nishino Flower SR, Matikanefukukitaru Speed SSR e Narita Top Road SSR).',
    altLinkCardIds: [],
    linkCharacters: [
      'Sem Scenario Link oficial — Monte o deck visando 50%+ / 63%+ / 71%+ de Race Bonus total',
    ],
    mechanics: [
      {
        title: 'Regra de Ouro: Race Bonus %',
        tone: 'amber',
        bullets: [
          'Como você corre de 25 a 35+ provas por run, cada % de Race Bonus das suas 6 cartas multiplica diretamente os status e Skill Points ganhos após cada corrida.',
          'Break-points oficiais recomendados: 50% (mínimo recomendado), 63% e 71%+.',
        ],
      },
      {
        title: 'Loja Especial & Rotação de 6 Turnos',
        tone: 'blue',
        bullets: [
          'A loja atualiza a cada 6 turnos (máximo de 5 cópias por item). Compre com desconto de 10%-20% sempre que possível.',
          'Itens S-Tier: Coaching/Motivating/Empowering Megaphones (+20%/+40%/+60% Training Bonus), Speed/Stamina/Power/Guts Ankle Weights (+50% no treino específico por 1 turno), Doces de Energia, Charmes (0% falha) e Livros de Status.',
        ],
      },
      {
        title: 'Combo Explosivo de Summer Camp',
        tone: 'red',
        bullets: [
          'Não gaste itens aleatoriamente! Guarde Megafones (+40%/+60%), Tornozeleiras (+50%) e Bebidas de Energia para empilhar tudo junto nos Summer Camps (Julho–Agosto).',
          'Ativar um Megafone + Tornozeleira em um treino Arco-íris Nível 5 no verão gera ganhos gigantescos em poucos turnos.',
        ],
      },
      {
        title: 'Metas Anuais de Pontos de Grau',
        tone: 'emerald',
        bullets: [
          'Fim do Junior Year (Dez): 60 pts (30 pts para Dirt pura).',
          'Fim do Classic Year (Dez): 300 pts totais (200 pts para Dirt).',
          'Fim do Senior Year (Dez): 300 pts totais (mantendo o ritmo para o Twinkle Star Climax de 3 corridas finais).',
        ],
      },
    ],
    timeline: [
      {
        phase: 'Junior Year (Ano 1)',
        goal: 'Estreia + 60 Pontos de Grau & Comprar Livros de Nível',
        details: [
          'Vença a Debut rapidamente e corra G2/G3/OP fáceis para acumular moedas e bater 60 Pontos de Grau até o final de Dezembro.',
          'Compre cedo os itens que sobem o nível das instalações e bebidas baratas para nunca perder turnos descansando à toa.',
        ],
      },
      {
        phase: 'Classic Year (Ano 2)',
        goal: '300 Pontos + Maratona de G1s para Títulos',
        details: [
          'Cuidado com a regra das 3 corridas consecutivas: correr 3+ turnos seguidos causa penalidade de energia/humor e chance de condição negativa.',
          'Acumule Megafones e Ankle Weights antes de Julho e descarregue no Summer Camp.',
        ],
      },
      {
        phase: 'Senior Year (Ano 3)',
        goal: 'Fechar Pontos, Comprar Livros & Preparar Climax',
        details: [
          'Continue alternando corridas G1 de alta recompensa (para afinidade de Pais/Sparks) com treinos buffados por itens.',
          'No final do ano, use itens sobrando de status e Skill Hints para limpar sua build.',
        ],
      },
      {
        phase: 'Twinkle Star Climax',
        goal: 'Série de 3 Corridas Finais',
        details: [
          'Diferente de outros cenários, você disputa 3 corridas finais seguidas. Leve itens de recuperação/humor ou Charmes se precisar garantir as 3 vitórias.',
        ],
      },
    ],
    deckAdvice: [
      {
        label: 'Curta / Mile (Race Bonus Speed/Wit)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_mnt.shortMile, { separator: ' · ' })} (10%+ Race Bonus)`,
        note: 'Deck padrão para equilibrar Speed, Power, Skill Points e consistência nas 30+ corridas (Matikanefukukitaru Speed SSR atua quase como carta-guia).',
      },
      {
        label: 'Média / Longa (Race Bonus Endurance)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_mnt.mediumLong, { separator: ' · ' })} (mín. 50% Race Bonus)`,
        note: 'Mantém 50%+ de Race Bonus com folga de Stamina nas corridas G1 longas; variante de 3 Guts + 2 Wit + 1 Speed também funciona para teto alto em Mile/Medium.',
      },
    ],
    exclusiveSkills: [
      {
        name: 'Morning Star',
        type: 'gold',
        desc: 'Skill híbrida de fim de corrida (recupera Stamina + aceleração/velocidade). A força escala de 80% a 120% conforme seu número de vitórias!',
        condition: 'Vencer a série final do Twinkle Star Climax.',
      },
      {
        name: 'Shining Star',
        type: 'normal',
        desc: 'Versão branca da skill de fim de corrida que escala com vitórias.',
        condition: 'Ser eleita Melhor Umamusume da temporada Classic no final do Ano 2.',
      },
    ],
    commonMistakes: [
      'Entrar com deck abaixo de 40%-50% de Race Bonus e perder milhares de status/SP nas corridas.',
      'Correr 3 ou mais corridas seguidas sem pausa — gera penalidade pesada de condição/humor.',
      'Gastar todos os Megafones e Tornozeleiras em treinos comuns Nível 1 antes do Summer Camp.',
      'Esquecer que eventos secretos e skills de eventos da própria Uma estão desativados neste cenário.',
    ],
    proTips: [
      'Mesmo após o lançamento do Grand Live e Grandmasters, Trackblazer continua sendo o rei para fazer Pais (Parents) de alta afinidade porque permite correr dezenas de G1s iguais entre pai e avós!',
      'Planeje seu calendário de corridas por distância para pegar títulos especiais e dicas extras derrotando rivais.',
    ],
  },

  scenario_unity_cup: {
    id: 'scenario_unity_cup',
    shortName: 'Unity Cup (Aoharu)',
    orderLabel: 'Cenário 2 · Aoharu Hai',
    badge: 'EXPLOSÃO DE ESPÍRITO · RIKO',
    badgeClass: 'bg-emerald-600 text-white border-transparent shadow-sm',
    bestFor: 'Builds Equilibradas, Aceleração Late/End & Iniciantes',
    turns: '78 turnos',
    difficulty: 'Baixa-Média (Visual Intuitivo)',
    raceBonusTarget: 'Baixo/Médio',
    summary:
      'Cenário de torneio em equipe semestral! Além da sua cavalinha principal, colegas entram no time e aparecem nos treinos com chamas brancas/azuis para encher medidores e disparar Explosões de Espírito (Spirit Explosions), subindo o nível das instalações automaticamente.',
    linkCardNote:
      'Unity Cup possui 5 personagens com Scenario Link oficial: Riko Kashimoto (SSR ou R MLB), Rice Shower (destaque para a Power SSR com Swinging Maestro), Taiki Shuttle, Haru Urara e Matikanefukukitaru. Eles entram automaticamente no seu time e suas cartas entregam bônus extras de treino/eventos.',
    altLinkCardIds: ['card_10060'],
    linkCharacters: [
      'Riko Kashimoto (Principal — Friend)',
      'Rice Shower (Swinging Maestro)',
      'Taiki Shuttle',
      'Haru Urara',
      'Matikanefukukitaru',
    ],
    mechanics: [
      {
        title: 'Treino Unity & Explosões de Espírito',
        tone: 'blue',
        bullets: [
          'Membros do time com chamas brancas sobem os atributos da equipe e aumentam o nível das instalações quando você treina com eles.',
          'Ao encher 4 barras, o membro fica com Chama Azul: treinar ali dispara uma Spirit Explosion (+status massivo +1 Dica de Skill aleatória compatível + nível de instalação). Cada personagem explode 1 vez por run!',
        ],
      },
      {
        title: 'Corridas Semestrais & Rank S / S+',
        tone: 'emerald',
        bullets: [
          'A cada 6 meses há uma batalha de 5 distâncias (Sprint, Mile, Medium, Long, Dirt). Escolha sempre o oponente mais alto que você consiga vencer (3/5 vitórias bastam).',
          'Subir o Rank da equipe (alvo Rank S/S+) atualiza automaticamente o nível de TODAS as instalações e destrava "It\'s On!" ao atingir Rank S.',
        ],
      },
      {
        title: 'Efeito Riko Kashimoto (Stamina Grátis)',
        tone: 'amber',
        bullets: [
          'Os 5 passeios da Riko recuperam energia, aumentam humor e dão dezenas de pontos de Stamina e Guts.',
          'Por causa disso, você consegue correr Medium com 0 cartas de Stamina (usando apenas Riko + herança azul).',
        ],
      },
      {
        title: 'Escolha de Equipe para "No Stopping Me!"',
        tone: 'red',
        bullets: [
          'O nome da equipe que você escolhe (Team Carrot vs opções de Rice Shower/Taiki/etc.) define qual Gold Skill de cenário você recebe ao vencer a final contra o Team Zenith da Riko!',
          'Para Late Surgers e End Closers, escolher Team Carrot entrega a cobiçada aceleração "No Stopping Me!".',
        ],
      },
    ],
    timeline: [
      {
        phase: 'Junior Year (Ano 1)',
        goal: 'Chamas Brancas & 1ª Batalha Unity (Dezembro)',
        details: [
          'Nos primeiros turnos, dê prioridade máxima a treinos com múltiplas Chamas Brancas para recrutar membros e subir o Rank do time rápido.',
          'Desbloqueie os passeios da Riko cedo para economizar turnos de descanso.',
        ],
      },
      {
        phase: 'Classic Year (Ano 2)',
        goal: 'Direcionar Explosões de Espírito & Summer Camp',
        details: [
          'Não desperdice Chamas Azuis (Spirit Explosions) em Guts se não precisar — tente esperar a chama cair em Speed, Wit ou Power.',
          'Vença as rodadas de Junho e Dezembro para levar sua equipe ao Rank B/A.',
        ],
      },
      {
        phase: 'Senior Year (Ano 3)',
        goal: 'Bater Team Rank S & Vencer Team Zenith',
        details: [
          'Atinja Team Rank S antes do encerramento para garantir o bônus máximo de instalações e a skill "It\'s On!".',
          'Vença a final do Unity Cup contra o Team Zenith (Riko) para ganhar a Gold Skill do nome do seu time.',
        ],
      },
      {
        phase: 'URA / Conclusão',
        goal: 'Fechar Status nos 1200–1300+',
        details: [
          'Aproveite as instalações Lv 4–5 herdadas do Rank de equipe para fechar Speed no cap (1300) e Wit alta.',
        ],
      },
    ],
    deckAdvice: [
      {
        label: 'Curta / Mile / Medium Leve',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_unity_cup.shortMile, { separator: ' · ' })} (Riko Kashimoto)`,
        note: 'Riko SSR ou R MLB cobre a Stamina básica; cartas SR fortes em MLB (como Agnes Tachyon Wit ou Marvelous Sunday Wit) rendem muito aqui.',
      },
      {
        label: 'Média / Longa (2400m+)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_unity_cup.mediumLong, { separator: ' · ' })} (Riko Kashimoto)`,
        note: 'Super Creek Stamina ou Rice Shower Power SSR (com Scenario Link oficial) entregam Swinging Maestro e fecham a necessidade de Stamina.',
      },
    ],
    exclusiveSkills: [
      {
        name: 'No Stopping Me!',
        type: 'gold',
        desc: 'Aceleração poderosa na reta final quando bloqueada na frente (ouro de Nimble Navigator).',
        condition: 'Escolher Team Carrot e vencer a final da Unity Cup contra Team Zenith.',
      },
      {
        name: "It's On!",
        type: 'gold',
        desc: 'Skill dourada de meio/fim de corrida ligada ao desempenho da equipe.',
        condition: 'Alcançar Team Rank S antes do término da Unity Cup.',
      },
      {
        name: 'Burning Spirit SPD / STA / PWR / GUTS / WIT',
        type: 'gold',
        desc: 'Skill baseada no atributo com maior número de Explosões de Espírito realizadas.',
        condition: 'Disparar múltiplas Spirit Explosions no cenário.',
      },
    ],
    commonMistakes: [
      'Ignorar Chamas Brancas no início e perder as primeiras batalhas da Unity Cup (trava o nível das instalações).',
      'Estourar Spirit Explosions em Guts ou Stamina desnecessária só porque apareceu primeiro.',
      'Esquecer de escolher Team Carrot quando estiver treinando Late Surger / End Closer para pegar "No Stopping Me!".',
    ],
    proTips: [
      'Se não tiver Riko Kashimoto SSR, usar Riko (R) MLB ainda vale muito a pena aqui — diferente do Grand Live com a Light Hello.',
      'Cartas com alto Training Effectiveness (como Biko Pegasus ou Fine Motion) brilham muito ao lado de múltiplas Chamas Brancas.',
    ],
  },

  scenario_ura: {
    id: 'scenario_ura',
    shortName: 'URA Finale',
    orderLabel: 'Cenário 1 · Clássico',
    badge: 'INICIANTES & FARM RÁPIDO',
    badgeClass: 'bg-slate-600 text-white border-transparent shadow-sm',
    bestFor: 'Aprender o Jogo, Farm Rápido de Sparks Brancos & História',
    turns: '78 turnos',
    difficulty: 'Baixa (Sem Mecânica Complexa)',
    raceBonusTarget: 'Opcional (amplifica objetivos/URA)',
    summary:
      'O cenário clássico de entrada do Umamusume. Sem tokens, fragmentos, lojas ou equipes extras: o foco é subir vínculo com suas cartas de suporte, evoluir as instalações (sobem 1 nível a cada 4 treinos naquela área), bater metas de fãs e vencer as 3 fases da URA Finale.',
    linkCardNote:
      'Embora não tenha sistema complexo de Scenario Link, duas cartas Friend fazem parte do elenco narrativo do cenário: Tazuna Hayakawa (secretária de Tracen — cura energia, humor e debuffs) e Aoi Kiryuin (treinadora da rival Happy Meek — melhora a dica de Iron Will em 50k fãs e dá SP extra).',
    altLinkCardIds: ['card_30021', 'card_20021'],
    linkCharacters: [
      'Tazuna Hayakawa (Secretária · Friend)',
      'Aoi Kiryuin (Rival / Happy Meek · Friend)',
      'Diretora Akikawa (Vínculo Verde antes de Abril Ano 3!)',
    ],
    mechanics: [
      {
        title: 'Upgrades da Unique Skill (Checkpoints de Fãs)',
        tone: 'emerald',
        bullets: [
          '1º Upgrade (Início de Fev / Ano 3 — Valentine): 60.000+ fãs (40.000 para especialistas em Dirt).',
          '2º Upgrade (Início de Abr / Ano 3 — Fan Fest): 70.000+ fãs (60k Dirt) + Vínculo da Diretora Akikawa no VERDE (60%+).',
          '3º Upgrade (Fim de Dez / Ano 3 — Natal): 120.000+ fãs (80k Dirt).',
        ],
      },
      {
        title: 'Bônus Extras de Fãs & Aoi Kiryuin',
        tone: 'amber',
        bullets: [
          'Início de Novembro (Ano 2): 50.000+ fãs = +20 Wisdom, +20 SP e Dica de Iron Will (Lv1 padrão, ou Lv3 se estiver com Aoi Kiryuin no deck!).',
          'Fim de Dezembro (Ano 2): 100.000+ fãs = +30 Skill Points.',
          'Fim de Dezembro (Ano 3): 240.000+ fãs = +30 Skill Points.',
        ],
      },
      {
        title: 'Nível das Instalações & Summer Camp',
        tone: 'blue',
        bullets: [
          'Fora do verão, cada instalação começa no Nível 1 e sobe 1 nível a cada 4 treinos feitos ali (até Lv5).',
          'No Summer Camp (Julho e Agosto dos Anos 2 e 3, 4 turnos cada), TODAS as instalações ficam no Nível 5 e Rest vira "Rest & Recreation" (+40 Energia, +1 Humor, cura debuffs).',
        ],
      },
      {
        title: 'URA Finale White Spark (Fator Exclusivo)',
        tone: 'red',
        bullets: [
          'Vencer a final da URA Finale dá chance de gerar o White Spark "URA Finale" (1★ a 3★) no fim da run, que concede bônus valioso de Speed + Stamina durante a Herança!',
        ],
      },
    ],
    timeline: [
      {
        phase: 'Junior Year (Ano 1)',
        goal: 'Subir Vínculo das Cartas até Laranja (80%)',
        details: [
          'Clique onde houver mais cartas juntas (mesmo em Guts/Wit) para atingir barra Laranja rápido e destravar treinos Arco-íris.',
          'Sempre que a Diretora Akikawa aparecer num treino bom, aproveite para subir o vínculo dela rumo ao Verde.',
        ],
      },
      {
        phase: 'Classic Year (Ano 2)',
        goal: '50k Fãs em Novembro & 1º Summer Camp',
        details: [
          'Descanse no fim de Junho para aproveitar todos os 4 turnos do Summer Camp (Jul-Ago) no Nível 5.',
          'Corra 1 ou 2 G1s populares (como Japan Derby ou Kikuka Sho) para cruzar 50k/100k fãs sem esforço.',
        ],
      },
      {
        phase: 'Senior Year (Ano 3)',
        goal: '3 Upgrades da Unique Skill',
        details: [
          'Confirme 60k fãs até início de Fevereiro, 70k + Diretora Verde até início de Abril, e 120k até o Natal.',
          'Mantenha o humor em Great antes das provas decisivas (passeios da Tazuna ajudam muito se você ainda está aprendendo).',
        ],
      },
      {
        phase: 'URA Finale (Eliminatórias -> Final)',
        goal: 'Vencer as 3 Corridas Finais',
        details: [
          'A distância da URA Finale (Sprint, Mile, Medium ou Long) é decidida pelo tipo de corrida em que sua Uma mais competiu durante a carreira!',
        ],
      },
    ],
    deckAdvice: [
      {
        label: 'Curta / Mile',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_ura.shortMile, { separator: ' · ' })} (ou Tazuna)`,
        note: 'Deck clássico direto ao ponto; ajuda a bater 1200 Speed e Power alto para arrancada.',
      },
      {
        label: 'Média / Longa (Meta Clássico)',
        ratio: `${formatDeckRatio(SCENARIO_DECK_RATIOS.scenario_ura.mediumLong, { separator: ' · ' })} (ou Tazuna)`,
        note: '3 Speed + 2 Stamina + 1 Wit/Tazuna (ou 4 Speed + 2 Stamina com heranças fortes) resolve com segurança os alvos de 600–1000+ Stamina em Medium/Long.',
      },
    ],
    exclusiveSkills: [
      {
        name: 'URA Finale',
        type: 'normal',
        desc: 'White Spark de herança que dá Speed + Stamina extras nos eventos de Abril.',
        condition: 'Vencer a corrida final da URA Finale (ideal para fazer Pais rápidos).',
      },
      {
        name: 'Iron Will',
        type: 'normal',
        desc: 'Gold Skill de Recovery no evento de Novembro do Ano 2 (50k fãs + Aoi Kiryuin Lv3).',
        condition: 'Ter 50.000+ fãs no início de Novembro do Classic Year.',
      },
    ],
    commonMistakes: [
      'Esquecer o vínculo da Diretora Akikawa e perder o upgrade da Unique Skill em Abril do Ano 3.',
      'Chegar no Summer Camp com pouca energia e desperdiçar turnos preciosos de instalação Lv5.',
      'Subestimar Stamina em Medium (600–800+) e Long (800–1000+) achando que só Speed vence a URA Finale.',
      'Usar este cenário para PvP competitivo no Global atual (os caps de 1200 ficam muito atrás de Grand Live e Grandmasters).',
    ],
    proTips: [
      'A distância das 3 corridas finais da URA Finale é determinada pela categoria (Sprint/Mile/Medium/Long) em que você mais correu — útil se quiser forçar URA Mile mesmo numa corredora de Medium.',
      'Como não tem mecânicas demoradas de loja ou músicas, continua sendo o cenário mais rápido do jogo para missões diárias ou rodar tentativas rápidas de Spark 3★ azul.',
    ],
  },
};

export const SCENARIO_GUIDE_ORDER = [
  'scenario_grandmasters',
  'scenario_grand_live',
  'scenario_mnt',
  'scenario_unity_cup',
  'scenario_ura',
];
