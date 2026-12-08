import { DISTANCE_LABELS, STYLE_LABELS } from '../../data/skillTables';
import { evaluateSkillFit } from './classify';
import { buildCoreParentRecommendations } from './parents';

export function buildTeamTrialsUmaGuide({
  uma,
  umaInstance,
  scenario,
  divisionLabel,
  surface = 'Turf',
  distance = 'Mile',
  style = 'FrontRunner',
  recommendedDeck = [],
  targetStats = {},
  prioritySkills = [],
  allUmas = [],
  ownedUmas = [],
  ownedParents = [],
  allCards = [],
}) {
  if (!uma) return null;

  const core = buildCoreParentRecommendations({
    uma,
    umaInstance,
    scenario,
    surface,
    distance,
    style,
    recommendedDeck,
    prioritySkills,
    allUmas,
    ownedUmas,
    ownedParents,
    allCards,
    goalMode: 'team_trials',
  });

  const cardById = new Map((allCards || []).map((c) => [c.id, c]));
  const {
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    parents: primaryParents,
    ownedBackupParents,
    savedParentsMatch,
    inheritedUltimates,
    pairAffinity,
    combinedDatabaseUrl,
  } = core;

  // Build "O que fazer" (Action Plan)
  const styleLabel = STYLE_LABELS[style] || style;
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleRank = uma.styleAptitude?.[style] || 'G';
  const distanceRank = uma.distanceAptitude?.[distance] || 'G';
  const surfaceRank = uma.surfaceAptitude?.[surface] || 'G';

  const deckRatioSummary = (() => {
    const counts = {};
    (recommendedDeck || []).forEach((c) => {
      const m = c.master || cardById.get(c.cardId);
      const t = m?.cardType;
      if (t) counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([k, v]) => `${v} ${k === 'Wisdom' ? 'Wit' : k}`)
      .join(' + ');
  })();
  const rentalCard = (recommendedDeck || []).find((c) => c.isRental);
  const rentalCardName =
    rentalCard?.master?.name || cardById.get(rentalCard?.cardId)?.name || 'SSR meta';

  const potentialLevel = Number(umaInstance?.potentialLevel) || 1;
  const lockedGoldAwakenings = (uma.awakeningSkills || []).filter(
    (sk) =>
      sk.isGold &&
      sk.potentialLevel > potentialLevel &&
      Boolean(
        evaluateSkillFit(sk.skillName, {
          distance,
          style,
          surface,
          isGoldHint: true,
          goalMode: 'team_trials',
        })
      )
  );
  const topGoldSkills = (prioritySkills || [])
    .filter((sk) => sk.isGold && sk.sourceType !== 'unique')
    .slice(0, 3)
    .map((sk) => sk.skillName);

  const actionSteps = [
    {
      title: `1. Preparar Aptidões para ${styleLabel} (${divisionLabel})`,
      status: pinkSparkPlan.hasUrgentFix ? 'warn' : 'ok',
      description: pinkSparkPlan.hasUrgentFix
        ? `Esta cavalinha tem ${styleLabel} (${styleRank}), ${distLabel} (${distanceRank}) e ${surface} (${surfaceRank}). ${pinkSparkPlan.priorityTarget} usando ${pinkSparkPlan.starsNeeded} antes de iniciar a run.`
        : `Aptidões prontas (${styleLabel} ${styleRank} • ${distLabel} ${distanceRank} • ${surface} ${surfaceRank}). Foque os Sparks rosas em ${distLabel} para buscar Rank S nas inspirações de Abril.`,
    },
    {
      title: '2. Escolher Pais, Sparks e Ultimates Herdadas',
      status: 'info',
      description: `Use ${primaryParents.map((p) => p.uma.name).join(' + ') || 'pais compatíveis'} buscando ${blueSparkPlan.summary}. Nas inspirações, compre as ultimates ${inheritedUltimates
        .slice(0, 2)
        .map((u) => u.uniqueSkillName)
        .join(' e ')}.`,
    },
    {
      title: `3. Rodar ${scenario?.name || 'o Cenário'} com Deck ${deckRatioSummary || 'Meta'}`,
      status: 'info',
      description: `Equipe suas 5 melhores cartas + empréstimo MLB de ${rentalCardName}. Metas de status para Arena: Speed ${targetStats.Speed || 1400}+, Stamina ${targetStats.Stamina || 650}+, Power ${targetStats.Power || 1200}+ e Wisdom ${targetStats.Wisdom || 1150}+ (Wit alto aumenta a ativação de Gold Skills).`,
    },
    {
      title: '4. Priorizar Gold Skills & Pontuação do Team Trials',
      status: lockedGoldAwakenings.length > 0 ? 'warn' : 'ok',
      description:
        lockedGoldAwakenings.length > 0
          ? `Suba o Awakening Potential para Lv${Math.max(...lockedGoldAwakenings.map((s) => s.potentialLevel))} para liberar ${lockedGoldAwakenings.map((s) => s.skillName).join(', ')}. Na loja de skills, priorize Gold Skills (${topGoldSkills.join(', ') || 'das cartas'}) e evite gastar pontos em passivas verdes${style === 'FrontRunner' ? ' (exceto o mínimo para ativar Groundwork).' : '.'}`
          : `Priorize comprar Gold Skills e skills ativas consistentes (${topGoldSkills.join(', ') || 'ver lista abaixo'}) e evite passivas verdes${style === 'FrontRunner' ? ' (use apenas 1-2 se precisar ativar Groundwork).' : ', pois não dão bônus de ativação no Team Trials.'}`,
    },
  ];

  return {
    style,
    styleLabel,
    surface,
    distance,
    styleRank,
    distanceRank,
    surfaceRank,
    actionSteps,
    parents: primaryParents,
    ownedBackupParents,
    savedParentsMatch,
    pairAffinity,
    combinedDatabaseUrl,
    sparkPlan: {
      blue: blueSparkPlan,
      pink: pinkSparkPlan,
      white: whiteSparkPlan,
    },
    inheritedUltimates,
  };
}
