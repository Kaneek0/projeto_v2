export function tierStyle(tier) {
  if (tier === 'S+')
    return 'bg-stat-guts-bg text-stat-guts-text border-sakura-solid/40';
  if (tier === 'S')
    return 'bg-stat-power-bg text-stat-power-text border-gold-solid/40';
  if (tier === 'A')
    return 'bg-stat-wit-bg text-stat-wit-text border-turf-solid/40';
  if (tier === 'B')
    return 'bg-stat-speed-bg text-stat-speed-text border-sky-solid/40';
  return 'bg-subsurface text-ink-secondary border-line';
}

export function eventToneClass(tone) {
  if (tone === 'emerald')
    return 'bg-stat-wit-bg text-stat-wit-text border-turf-solid/40';
  if (tone === 'sky')
    return 'bg-stat-speed-bg text-stat-speed-text border-sky-solid/40';
  if (tone === 'amber')
    return 'bg-stat-power-bg text-stat-power-text border-gold-solid/40';
  if (tone === 'rose')
    return 'bg-stat-guts-bg text-stat-guts-text border-sakura-solid/40';
  return 'bg-subsurface text-ink-secondary border-line';
}

export function goldBadgeFor(ev) {
  const gs = ev?.goldSkillInfo;
  const gt = ev?.goldTradeoff;
  if (!gs || gs.goldSkillStatus === 'none') return null;
  if (gs.goldSkillStatus === 'guaranteed') {
    return {
      label: gs.hintLevelVaries ? 'Gold Garantida (Hint ±)' : 'Gold 100% Garantida',
      cls: 'bg-stat-wit-bg text-stat-wit-text border-turf-solid/40',
      short: gs.hintLevelVaries ? 'Garantida (Hint ±)' : '100% Garantida',
      textCls: 'text-stat-wit-text',
    };
  }
  if (gt?.worthDespiteRng) {
    return {
      label: `RNG · ${gt.bestGoldSkillName || 'Gold'} (${gt.bestGoldTier || 'S'}) Compensa`,
      cls: 'bg-stat-power-bg text-stat-power-text border-gold-solid/50',
      short: `RNG · ${gt.bestGoldTier || 'S'} Compensa`,
      textCls: 'text-stat-power-text',
    };
  }
  if (gs.goldSkillStatus === 'rng_chain_and_skill') {
    return {
      label: 'Alto RNG (Cadeia + Gold)',
      cls: 'bg-stat-guts-bg text-stat-guts-text border-sakura-solid/40',
      short: 'Alto RNG',
      textCls: 'text-sakura',
    };
  }
  return {
    label: 'Gold Skill via RNG',
    cls: 'bg-stat-power-bg text-stat-power-text border-gold-solid/40',
    short: 'RNG na Gold',
    textCls: 'text-stat-power-text',
  };
}

export const COMPARE_VERDICT_WEIGHTS = {
  power: 0.55,
  bestSkill: 1.35,
  avgSkill: 0.45,
  events: 1.25,
};

export function computeCardVerdictBreakdown({ card, evalData, skillAnalysis }) {
  if (!evalData) {
    return {
      powerRaw: 0,
      powerWeighted: 0,
      bestSkillRaw: 0,
      avgSkillRaw: 0,
      skillsWeighted: 0,
      eventsRaw: 0,
      eventsWeighted: 0,
      totalScore: 0,
    };
  }
  const powerRaw = Number(evalData.powerScore) || 0;
  const bestSkillRaw = Number(skillAnalysis?.bestSkill?.metaScore) || 0;
  const avgSkillRaw = Number(skillAnalysis?.avgSkillScore) || 0;
  const eventsRaw = Number(evalData.eventEval?.eventEnergyScore) || 0;

  const powerWeighted = Math.round(powerRaw * COMPARE_VERDICT_WEIGHTS.power);
  const rawSkills =
    bestSkillRaw * COMPARE_VERDICT_WEIGHTS.bestSkill +
    avgSkillRaw * COMPARE_VERDICT_WEIGHTS.avgSkill;
  const skillsWeighted = Math.round(
    card?.cardType === 'Friend' || card?.cardType === 'Group' ? Math.max(55, rawSkills) : rawSkills
  );
  const eventsWeighted = Math.round(eventsRaw * COMPARE_VERDICT_WEIGHTS.events);
  const totalScore = powerWeighted + skillsWeighted + eventsWeighted;

  return {
    powerRaw,
    powerWeighted,
    bestSkillRaw,
    avgSkillRaw,
    skillsWeighted,
    eventsRaw,
    eventsWeighted,
    totalScore,
  };
}
