import {
  APTITUDE_RANK_VALUE,
  DISTANCE_LABELS,
  GOLD_SKILLS,
  SKILL_OVERRIDES,
  STYLE_LABELS,
} from '../../data/skillTables';
import {
  UMA_MOE_BLUE_FACTORS,
  UMA_MOE_PINK_FACTORS,
  UMA_MOE_SCENARIO_FACTORS,
  UMA_MOE_WHITE_SKILL_FACTORS,
  buildAllWhiteSparkCatalog,
} from '../UmaMoeParentHelper';
import { lookupSkillMeta } from './classify';
import { getSparkRequirement } from './recommend';

export function computeBlueSparkPlan({ uma, distance, style, recommendedDeck, cardById }) {
  const deckCounts = { Speed: 0, Stamina: 0, Power: 0, Guts: 0, Wisdom: 0 };
  (recommendedDeck || []).forEach((c) => {
    const master = c.master || cardById?.get(c.cardId);
    const t = master?.cardType;
    if (t && t in deckCounts) deckCounts[t] += 1;
  });

  const gains = uma?.statGains || {};
  const staminaGain = Number(gains.Stamina) || 0;
  const powerGain = Number(gains.Power) || 0;

  if (distance === 'Long') {
    if (deckCounts.Stamina >= 2 || staminaGain >= 20) {
      return {
        summary: '6★ Stamina + 3★ Power (ou 9★ Power)',
        primaryStat: 'Stamina / Power',
        starsLayout: '6★ Stamina • 3★ Power',
        factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
        factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
        secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
        secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
        minStars: 6,
        reason:
          'Em Long, o deck já inclui suporte de Stamina; combine Sparks de Stamina e Power para atingir ~1000+ de Stamina sem perder aceleração.',
      };
    }
    return {
      summary: '9★ Stamina (ou 6★ Stamina + 3★ Power)',
      primaryStat: 'Stamina',
      starsLayout: '9★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      minStars: 6,
      reason:
        'Corridas Long exigem ~1000+ de Stamina. 9★ de Stamina nos pais evita depender de cartas extras de Stamina.',
    };
  }

  if (distance === 'Medium') {
    if (deckCounts.Stamina === 0) {
      return {
        summary: '9★ Stamina (ou 6★ Stamina + 3★ Power)',
        primaryStat: 'Stamina',
        starsLayout: '9★ Stamina',
        factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
        factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
        secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
        secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
        minStars: 6,
        reason:
          'Sem carta dedicada de Stamina no deck, 9★ de Stamina garante os ~800-860 necessários em Medium mantendo o foco em Speed/Wit.',
      };
    }
    return {
      summary: '6★ Power + 3★ Stamina',
      primaryStat: 'Power / Stamina',
      starsLayout: '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Com suporte de Stamina no deck, Sparks de Power compensam a falta de cartas de Power nos decks Speed/Wit.',
    };
  }

  // Sprint & Mile
  if (style === 'LateBloomer' || style === 'EndRunner') {
    return {
      summary: deckCounts.Power === 0 ? '9★ Power' : '6★ Power + 3★ Speed/Stamina',
      primaryStat: 'Power',
      starsLayout: deckCounts.Power === 0 ? '9★ Power' : '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Late Surger e End Closer precisam de Power alto (1250+) para ultrapassar e acelerar na reta final; decks Speed/Wit não treinam Power direto.',
    };
  }

  if (powerGain >= 15 && deckCounts.Stamina === 0) {
    return {
      summary: '6★ Power + 3★ Stamina',
      primaryStat: 'Power / Stamina',
      starsLayout: '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Em Sprint/Mile, Power garante aceleração de largada e Stamina base (~600) evita fadiga no final sem gastar turnos treinando Stamina.',
    };
  }

  return {
    summary: deckCounts.Power === 0 ? '9★ Power' : '6★ Power + 3★ Speed',
    primaryStat: 'Power',
    starsLayout: deckCounts.Power === 0 ? '9★ Power' : '6★ Power • 3★ Speed',
    factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
    factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
    secondaryFactorId: UMA_MOE_BLUE_FACTORS.Speed.factorId,
    secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Speed.label,
    minStars: 6,
    reason:
      'Nos decks Speed/Wit para Sprint/Mile, Sparks de Power são a fonte mais eficiente para fechar 1150-1250+ de Power.',
  };
}

export function computePinkSparkPlan({ uma, surface, distance, style }) {
  const surfaceRank = uma?.surfaceAptitude?.[surface] || 'G';
  const distanceRank = uma?.distanceAptitude?.[distance] || 'G';
  const styleRank = uma?.styleAptitude?.[style] || 'G';
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleLabel = STYLE_LABELS[style] || style;

  const items = [
    {
      category: 'Posição',
      key: style,
      target: styleLabel,
      factorId: UMA_MOE_PINK_FACTORS[style]?.factorId || null,
      currentRank: styleRank,
      targetRank: 'A',
      starsNeeded: getSparkRequirement(styleRank),
      urgent: (APTITUDE_RANK_VALUE[styleRank] || 5) < 100,
      note:
        (APTITUDE_RANK_VALUE[styleRank] || 5) < 100
          ? `Obrigatório elevar ${styleLabel} para Rank A para não perder Wit e ativação de skills.`
          : 'Posição já está em nível ideal (A/S).',
    },
    {
      category: 'Distância',
      key: distance,
      target: distLabel,
      factorId: UMA_MOE_PINK_FACTORS[distance]?.factorId || null,
      currentRank: distanceRank,
      targetRank: 'S',
      starsNeeded:
        distanceRank === 'S'
          ? 'Já em Rank S!'
          : distanceRank === 'A'
            ? '4★ ~ 9★ Pink de ' + distLabel + ' (busca Rank S)'
            : getSparkRequirement(distanceRank),
      urgent: (APTITUDE_RANK_VALUE[distanceRank] || 5) < 100,
      note:
        distanceRank === 'A'
          ? `Priorize Sparks rosas de ${distLabel} nos pais para tentar Rank S (+5% a +10% velocidade final).`
          : distanceRank === 'S'
            ? 'Velocidade máxima já garantida.'
            : `Eleve ${distLabel} para pelo menos Rank A antes de buscar S.`,
    },
    {
      category: 'Pista',
      key: surface,
      target: surface,
      factorId: UMA_MOE_PINK_FACTORS[surface]?.factorId || null,
      currentRank: surfaceRank,
      targetRank: 'A',
      starsNeeded: getSparkRequirement(surfaceRank),
      urgent: (APTITUDE_RANK_VALUE[surfaceRank] || 5) < 100,
      note:
        (APTITUDE_RANK_VALUE[surfaceRank] || 5) < 100
          ? `Pista ${surface} abaixo de A reduz aceleração.`
          : `Pista ${surface} já está adequada.`,
    },
  ];

  const urgentItem = items.find((i) => i.urgent);
  const priorityFactorItem = urgentItem || items[1];
  const priorityTarget = urgentItem
    ? `Corrigir ${urgentItem.category}: ${urgentItem.target} (${urgentItem.currentRank} → A)`
    : distanceRank === 'S'
      ? `Manter ${distLabel} (S) ou buscar ${surface} S`
      : `Buscar ${distLabel} Rank S (Turf/Distância)`;

  const starsNeeded = urgentItem
    ? urgentItem.starsNeeded
    : distanceRank === 'S'
      ? 'Livre (foco em White/Blue Sparks)'
      : `4★+ a 9★ de ${distLabel} para chance dupla de S nas inspirações`;

  return {
    priorityTarget,
    starsNeeded,
    hasUrgentFix: Boolean(urgentItem),
    factorId: priorityFactorItem?.factorId || null,
    factorLabel: priorityFactorItem?.target || distLabel,
    minStars: urgentItem ? 1 : 2,
    items,
  };
}

export function computeWhiteSparkPlan({ style, distance, surface, prioritySkills, scenario }) {
  const present = new Set((prioritySkills || []).map((s) => s.skillName));
  const wantedByStyle = {
    FrontRunner: [
      { name: 'Groundwork', note: 'Essencial na largada de Front Runner.' },
      { name: 'Early Lead', note: 'Aceleração inicial para tomar a ponta.' },
      { name: 'Tail Held High', note: 'Ativação fácil no meio da prova (+pts Arena).' },
      { name: 'Front Runner Corners ○', note: 'Velocidade em curva de baixo custo.' },
      { name: 'Dodging Danger', note: 'Ajuda na troca de faixa inicial + ativa Groundwork.' },
    ],
    PaceChaser: [
      { name: 'Tail Held High', note: 'Ótimo ganho de velocidade e pontuação na Arena.' },
      { name: 'Prepared to Pass', note: 'Base para Speed Star na entrada da reta final.' },
      { name: 'Head-On', note: 'Aceleração forte para Pace Chaser.' },
      { name: 'Slipstream', note: 'Ativa atrás das Front Runners no meio da corrida.' },
      { name: 'Pace Chaser Corners ○', note: 'Velocidade eficiente em curvas.' },
    ],
    LateBloomer: [
      { name: 'Slick Surge', note: 'Aceleração fundamental para Late Surger.' },
      { name: 'Tail Held High', note: 'Velocidade consistente no meio da corrida.' },
      { name: 'Slipstream', note: 'Ajuda a encostar no pelotão da frente.' },
      { name: 'Ramp Up', note: 'Dispara ao iniciar ultrapassagens.' },
      { name: 'Late Surger Corners ○', note: 'Velocidade de curva barata.' },
    ],
    EndRunner: [
      { name: 'Straightaway Spurt', note: 'Aceleração obrigatória para End Closer (esp. Long/Medium).' },
      { name: 'Tail Held High', note: 'Ativa no meio da corrida para ganhar pontos.' },
      { name: 'Uma Stan', note: 'Evita ficar presa atrás do pelotão cedo.' },
      { name: 'Slipstream', note: 'Impulso ao seguir o pelotão.' },
      { name: 'End Closer Corners ○', note: 'Velocidade em curva de excelente custo.' },
    ],
  };

  const candidates = [...(wantedByStyle[style] || wantedByStyle.PaceChaser)];
  if (distance === 'Mile' && style === 'LateBloomer') {
    candidates.unshift({ name: 'Updrafters', note: 'Aceleração forte específica de Mile para Late.' });
  }
  if (distance === 'Medium' || distance === 'Long') {
    candidates.push({
      name: 'Corner Recovery ○',
      note: 'Reduz o custo de Swinging Maestro / ajuda na Stamina.',
    });
  }
  if (surface === 'Dirt') {
    candidates.push({
      name: 'Down in the Dirt ○',
      note: 'Velocidade dedicada para pista de Dirt.',
    });
  }

  const missingFirst = candidates.sort((a, b) => {
    const aHas = present.has(a.name) ? 1 : 0;
    const bHas = present.has(b.name) ? 1 : 0;
    return aHas - bHas;
  });

  const skills = missingFirst.slice(0, 5).map((item) => ({
    name: item.name,
    factorId: UMA_MOE_WHITE_SKILL_FACTORS[item.name] || null,
    inDeckOrUma: present.has(item.name),
    note: present.has(item.name)
      ? `${item.note} (Já no deck/Uma — spark dá desconto de Skill Points!)`
      : item.note,
  }));

  const scenarioFactor =
    UMA_MOE_SCENARIO_FACTORS[scenario?.id] || UMA_MOE_SCENARIO_FACTORS.scenario_ura;

  const scenarioSparkName =
    scenario?.id === 'scenario_grandmasters'
      ? 'Grandmasters / URA Finale'
      : scenario?.id === 'scenario_grand_live'
        ? 'Grand Live / URA Finale'
        : 'URA Finale';

  const scenarioAndRaces = [
    `${scenarioSparkName} (Status extras + Skill Points na inspiração)`,
    distance === 'Long'
      ? 'Corridas G1 Long (Tenno Sho Spring, Kikuka Sho, Arima Kinen)'
      : distance === 'Medium'
        ? 'Corridas G1 Medium (Tokyo Yushun, Japan Cup, Takarazuka Kinen)'
        : surface === 'Dirt'
          ? 'Corridas G1 Dirt (February Stakes, Champions Cup, Tokyo Daishoten)'
          : 'Corridas G1 Sprint/Mile (Yasuda Kinen, Mile CS, Takamatsunomiya Kinen)',
  ];

  const optionalWhiteFactorIds = [
    ...skills.map((s) => s.factorId).filter(Boolean),
    scenarioFactor?.factorId,
  ].filter(Boolean);

  return {
    skills,
    scenarioFactor,
    scenarioAndRaces,
    optionalWhiteFactorIds,
  };
}

export function getAllWhiteSparksCatalog(repo) {
  const allUmas = repo?.getAllUmas ? repo.getAllUmas() : [];
  const allCards = repo?.getAllSupportCards ? repo.getAllSupportCards() : [];
  const extraWhiteSkills = Object.entries(SKILL_OVERRIDES)
    .filter(([name]) => !GOLD_SKILLS.has(name))
    .map(([name, info]) => ({
      name,
      role: info?.role || null,
    }));
  const catalog = buildAllWhiteSparkCatalog(allUmas, allCards, extraWhiteSkills, GOLD_SKILLS);
  return catalog.map((item) => {
    const override = SKILL_OVERRIDES[item.name];
    const meta = !override ? lookupSkillMeta(item.name) : null;
    return {
      ...item,
      role: item.role || override?.role || meta?.role || null,
    };
  });
}





