import {
  analyzeCardBestSkills,
  classifySkill,
  evaluateSkillFit,
  evaluateSkillInMetaContext,
  getEvolvedSkillsForUma,
  getSkillTier,
} from './SkillRecommender';
import { RANK_SCORES } from './cardScoring';

export function generateUpgradeGuide(inventory, arenaTeam = null, scenarioId = 'scenario_grandmasters') {
  const ownedUmas = inventory?.ownedUmas || [];
  const ownedCards = inventory?.ownedCards || [];
  const allMasterCards = this.repo.getAllSupportCards();
  const scenario = this.repo.getScenario(scenarioId);

  const styleLabels = {
    FrontRunner: 'Front Runner',
    PaceChaser: 'Pace Chaser',
    LateBloomer: 'Late Surger',
    EndRunner: 'End Closer',
  };

  const ownedCardMap = new Map(ownedCards.map((c) => [c.cardId, c]));
  const starterByUmaId = new Map();
  (arenaTeam?.allAssignedSlots || []).forEach((slot) => {
    const uid = slot?.umaInstance?.umaId;
    if (uid && !starterByUmaId.has(uid)) {
      starterByUmaId.set(uid, slot);
    }
  });

  // Track card usage in Team Trials lineup
  const cardTeamTrialsUsage = new Map();
  (arenaTeam?.allAssignedSlots || []).forEach((slot) => {
    (slot.recommendedDeck || []).forEach((dc) => {
      if (!dc?.cardId || dc.isRental) return;
      const entry = cardTeamTrialsUsage.get(dc.cardId) || { count: 0, umas: [] };
      entry.count += 1;
      const umaName = this.repo.getUma(slot.umaInstance?.umaId)?.name;
      if (umaName && !entry.umas.includes(umaName)) entry.umas.push(umaName);
      cardTeamTrialsUsage.set(dc.cardId, entry);
    });
  });

  // Track Meta Team Trials card recommendations
  const metaCardInfoMap = new Map();
  (arenaTeam?.metaCardsComparison || []).forEach((mc) => {
    metaCardInfoMap.set(mc.cardId, mc);
  });

  // 1. Analyze Owned Umas & Awakening Skill Priorities
  const accountDistanceCounts = { Sprint: 0, Mile: 0, Medium: 0, Long: 0 };
  const accountStyleCounts = { FrontRunner: 0, PaceChaser: 0, LateBloomer: 0, EndRunner: 0 };

  const umaAwakeningUpgrades = ownedUmas
    .map((u) => {
      const master = this.repo.getUma(u.umaId);
      if (!master) return null;

      const starter = starterByUmaId.get(u.umaId) || null;
      const bestSurface =
        starter?.surface ||
        ((RANK_SCORES[master.surfaceAptitude?.Dirt] || 0) >
        (RANK_SCORES[master.surfaceAptitude?.Turf] || 0)
          ? 'Dirt'
          : 'Turf');

      const bestDistance =
        starter?.distance ||
        Object.entries(master.distanceAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        )[0]?.[0] ||
        'Mile';

      const bestStyle =
        starter?.assignedStyle ||
        Object.entries(master.styleAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        )[0]?.[0] ||
        'FrontRunner';

      accountDistanceCounts[bestDistance] = (accountDistanceCounts[bestDistance] || 0) + 1;
      accountStyleCounts[bestStyle] = (accountStyleCounts[bestStyle] || 0) + 1;

      const currentPotential = Math.max(1, Math.min(5, Number(u.potentialLevel) || 1));
      const currentStars = Math.max(
        master.baseRarity || 1,
        Math.min(5, Number(u.starUnlock) || master.baseRarity || 1)
      );
      const goalMode = starter ? 'team_trials' : 'career';

      const umaEvolutions = getEvolvedSkillsForUma(master);
      const analyzedSkills = (master.awakeningSkills || []).map((sk) => {
        const matchedEvos =
          sk.evolvedSkills?.length > 0
            ? sk.evolvedSkills
            : umaEvolutions.filter(
                (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
              );
        const primaryEvolution = matchedEvos[0] || null;
        const meta = classifySkill(sk.skillName, sk.isGold);
        const fit = evaluateSkillFit(sk.skillName, {
          distance: bestDistance,
          style: bestStyle,
          surface: bestSurface,
          isGoldHint: sk.isGold,
          goalMode,
        });
        const evoFit = primaryEvolution
          ? evaluateSkillFit(primaryEvolution.name, {
              distance: bestDistance,
              style: bestStyle,
              surface: bestSurface,
              isGoldHint: true,
              isEvolvedHint: true,
              goalMode,
            })
          : null;
        const activeFit = evoFit || fit;
        const metaEval = evaluateSkillInMetaContext(
          primaryEvolution ? primaryEvolution.name : sk.skillName,
          {
            distance: bestDistance,
            style: bestStyle,
          }
        );
        const unlocked = currentPotential >= sk.potentialLevel;
        const skillScore = activeFit?.fitScore || metaEval?.metaScore || (sk.isGold ? 70 : 52);
        const tier = getSkillTier(skillScore);
        const matchesBestRace = Boolean(activeFit);

        let focusNote = meta.reason;
        if (!matchesBestRace && metaEval?.distancesLabel) {
          focusNote = `Mais indicada para ${metaEval.distancesLabel} (${metaEval.stylesLabel || 'Geral'}).`;
        } else if (sk.isGold && matchesBestRace) {
          focusNote = `${meta.reason} — Gold chave para ${bestSurface} · ${bestDistance} (${styleLabels[bestStyle] || bestStyle}).`;
        }
        if (primaryEvolution) {
          focusNote = `${focusNote} Evolves to ${primaryEvolution.name} (Evolved): ${primaryEvolution.desc}`;
        }

        return {
          ...sk,
          evolvedSkills: matchedEvos,
          primaryEvolution,
          hasEvolution: Boolean(primaryEvolution),
          role: activeFit?.role || meta.role,
          unlocked,
          matchesBestRace,
          skillScore,
          tier,
          focusNote,
        };
      });

      const lockedSkills = analyzedSkills.filter((sk) => !sk.unlocked);
      const unlockedSkills = analyzedSkills.filter((sk) => sk.unlocked);
      const lockedGoldSkills = lockedSkills.filter((sk) => sk.isGold);
      const matchingLockedGold = lockedGoldSkills.filter((sk) => sk.matchesBestRace);
      const priorityLockedSkills = lockedSkills
        .filter((sk) => sk.isGold || (sk.matchesBestRace && sk.skillScore >= 76))
        .sort((a, b) => {
          if (a.matchesBestRace !== b.matchesBestRace) return a.matchesBestRace ? -1 : 1;
          if (a.isGold !== b.isGold) return a.isGold ? -1 : 1;
          return b.skillScore - a.skillScore;
        });

      const bestLockedGold =
        matchingLockedGold.sort((a, b) => b.skillScore - a.skillScore)[0] ||
        lockedGoldSkills.sort((a, b) => b.skillScore - a.skillScore)[0] ||
        null;

      const targetPotentialLevel =
        priorityLockedSkills.length > 0
          ? Math.max(...priorityLockedSkills.map((s) => s.potentialLevel))
          : currentPotential;

      const nextMilestoneLv =
        lockedSkills.length > 0
          ? (priorityLockedSkills[0] || lockedSkills[0]).potentialLevel
          : currentPotential;

      const bestSuitability = this.calculateUmaSuitability(u, bestSurface, bestDistance);
      const starTarget = currentStars < 3 ? 3 : null;

      let priorityScore = 0;
      if (lockedSkills.length > 0) {
        priorityScore += Math.round(bestSuitability * 0.28);
        if (starter) priorityScore += 24;
        matchingLockedGold.forEach((sk) => {
          priorityScore += sk.skillScore >= 90 ? 52 : sk.skillScore >= 80 ? 40 : 28;
          if (sk.hasEvolution) priorityScore += 6;
        });
        if (matchingLockedGold.length === 0 && lockedGoldSkills.length > 0) {
          priorityScore += 18;
        }
        priorityLockedSkills
          .filter((sk) => !sk.isGold)
          .forEach((sk) => {
            priorityScore += Math.round(sk.skillScore * 0.16);
          });
        if (bestLockedGold && bestLockedGold.potentialLevel - currentPotential === 1) {
          priorityScore += 10;
        }
        if (starTarget) priorityScore += 12;
        if (bestSurface === 'Dirt' || bestDistance === 'Long' || bestDistance === 'Sprint') {
          priorityScore += 8;
        }
      } else {
        priorityScore = starTarget ? 35 : 5;
      }

      let priorityTier = 'B';
      let recommendationLabel = 'Upgrade Opcional';
      if (lockedSkills.length === 0 && !starTarget) {
        priorityTier = 'MAX';
        recommendationLabel = 'Despertar Completo (Lv 5)';
      } else if (priorityScore >= 92 || (starter && matchingLockedGold.length > 0)) {
        priorityTier = 'S';
        recommendationLabel = `Foco Máximo · Subir até Lv ${targetPotentialLevel}`;
      } else if (priorityScore >= 64 || lockedGoldSkills.length > 0) {
        priorityTier = 'A';
        recommendationLabel = `Alta Prioridade · Buscar Lv ${targetPotentialLevel}`;
      } else if (starTarget && lockedSkills.length === 0) {
        priorityTier = 'A';
        recommendationLabel = 'Subir para 3★ (Ultimate Evoluída)';
      } else if (lockedSkills.length > 0) {
        recommendationLabel = `Melhorar quando sobrar recursos (Lv ${nextMilestoneLv})`;
      }

      return {
        umaId: u.umaId,
        master,
        umaInstance: u,
        currentPotential,
        currentStars,
        starTarget,
        targetPotentialLevel,
        nextMilestoneLv,
        bestSurface,
        bestDistance,
        bestStyle,
        bestStyleLabel: styleLabels[bestStyle] || bestStyle,
        bestSuitability,
        isTeamTrialsStarter: Boolean(starter),
        teamTrialsDivision: starter?.divisionLabel || null,
        analyzedSkills,
        lockedSkills,
        unlockedSkills,
        priorityLockedSkills,
        bestLockedGold,
        priorityScore,
        priorityTier,
        recommendationLabel,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  // 2. Analyze Card Type Coverage in User Inventory
  const cardTypes = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'];
  const typeCoverage = {};
  cardTypes.forEach((t) => {
    typeCoverage[t] = { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 };
  });

  ownedCards.forEach((c) => {
    const m = this.repo.getSupportCard(c.cardId);
    if (!m) return;
    const pow = this.calculateCardPowerScore(c, 'Medium');
    const bucket = typeCoverage[m.cardType] || (typeCoverage[m.cardType] = { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 });
    bucket.count += 1;
    if (c.uncapLevel >= 4) bucket.mlbCount += 1;
    if (m.rarity === 'SSR') bucket.ssrCount += 1;
    if (pow > bucket.bestPower) bucket.bestPower = pow;
  });

  // 3. Analyze Owned Cards to Level Up / Uncap
  const ownedCardUpgrades = ownedCards
    .map((c) => {
      const master = this.repo.getSupportCard(c.cardId);
      if (!master) return null;

      const rarity = master.rarity || 'SR';
      const baseLv = rarity === 'SSR' ? 30 : rarity === 'SR' ? 25 : 20;
      const lb = Math.max(0, Math.min(4, Number(c.uncapLevel) || 0));
      const lbCap = baseLv + lb * 5;
      const maxLevel = baseLv + 20;
      const currentLevel = Math.max(1, Math.min(lbCap, Number(c.cardLevel) || lbCap));
      const needsLeveling = currentLevel < lbCap;

      const currentPower = this.calculateCardPowerScore(c, 'Medium');
      const powerAtLbCap = this.calculateCardPowerScore(
        { ...c, cardLevel: lbCap },
        'Medium'
      );
      const levelGain = Math.max(0, powerAtLbCap - currentPower);

      const nextTargetLb = lb < 3 ? 3 : lb < 4 ? 4 : 4;
      const immediateNextLb = Math.min(4, lb + 1);
      const powerAtImmediateLb = this.calculateCardPowerScore(
        { cardId: c.cardId, uncapLevel: immediateNextLb, cardLevel: baseLv + immediateNextLb * 5 },
        'Medium'
      );
      const powerAtTargetLb = this.calculateCardPowerScore(
        { cardId: c.cardId, uncapLevel: nextTargetLb, cardLevel: baseLv + nextTargetLb * 5 },
        'Medium'
      );
      const powerAtMlb = this.calculateCardPowerScore(
        { cardId: c.cardId, uncapLevel: 4, cardLevel: maxLevel },
        'Medium'
      );

      const curFx = master.effectsByLB?.[String(lb)] || master.effectsByLB?.['0'] || {};
      const nextFx =
        master.effectsByLB?.[String(nextTargetLb)] || master.effectsByLB?.[String(lb)] || {};
      const statJumps = [];
      const diffSpec = (nextFx.specialtyRate || 0) - (curFx.specialtyRate || 0);
      const diffFriend = (nextFx.friendshipBonus || 0) - (curFx.friendshipBonus || 0);
      const diffTrain = (nextFx.trainingBonus || 0) - (curFx.trainingBonus || 0);
      const diffGauge = (nextFx.initialStatGauge || 0) - (curFx.initialStatGauge || 0);
      if (diffSpec > 0) statJumps.push(`+${diffSpec} Specialty`);
      if (diffFriend > 0) statJumps.push(`+${diffFriend}% Friendship`);
      if (diffTrain > 0) statJumps.push(`+${diffTrain}% Training`);
      if (diffGauge > 0) statJumps.push(`+${diffGauge} Gauge Inicial`);

      const skillAnalysis = analyzeCardBestSkills(master, { distance: 'ALL', style: 'ALL' });
      const eventEval = this.evaluateCardEventsAndEnergy(master, lb, {
        distance: 'ALL',
        style: 'ALL',
      });
      const baseGoldTradeoff = eventEval.goldTradeoff;
      const ownedPowerOverridesRng =
        baseGoldTradeoff.isRng &&
        !baseGoldTradeoff.worthDespiteRng &&
        rarity === 'SSR' &&
        baseGoldTradeoff.bestGoldMetaScore >= 84 &&
        powerAtMlb >= 175;
      const goldTradeoff = ownedPowerOverridesRng
        ? {
            ...baseGoldTradeoff,
            worthDespiteRng: true,
            verdictLabel: `RNG · Poder + Gold ${baseGoldTradeoff.bestGoldTier} Compensam`,
            verdictNote: `${baseGoldTradeoff.bestGoldSkillName} (Tier ${baseGoldTradeoff.bestGoldTier}) vem por RNG, mas combinada aos atributos da carta (MLB ${powerAtMlb} pts) ainda vale o investimento.`,
          }
        : baseGoldTradeoff;

      const usage = cardTeamTrialsUsage.get(c.cardId) || { count: 0, umas: [] };
      const metaInfo = metaCardInfoMap.get(c.cardId);
      const isScenarioLink = scenario?.linkCardId === c.cardId;
      const isMaxed = lb >= 4 && !needsLeveling;

      let actionType = 'maxed';
      let actionLabel = 'Pronta (MLB Lv Max)';
      if (needsLeveling && lb < 4) {
        actionType = 'level_and_lb';
        actionLabel = `Upar Lv ${currentLevel} → ${lbCap} e focar ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`}`;
      } else if (needsLeveling) {
        actionType = 'level_up';
        actionLabel = `Subir Nível (${currentLevel} → ${lbCap})`;
      } else if (lb < 4) {
        actionType = 'uncap_focus';
        actionLabel = `Buscar Uncap (${lb}LB → ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`})`;
      }

      const uncapDelta = Math.max(0, powerAtTargetLb - powerAtLbCap);
      let priorityScore = 0;
      if (!isMaxed) {
        priorityScore += Math.round(powerAtMlb * 0.25);
        priorityScore += Math.round((skillAnalysis?.avgSkillScore || 0) * 0.45);
        priorityScore += Math.min(3, usage.count) * 18;
        if (metaInfo) priorityScore += 22;
        if (isScenarioLink) priorityScore += 18;
        if (needsLeveling) priorityScore += Math.max(14, Math.round(levelGain * 0.85));
        if (lb < 4) priorityScore += Math.round(uncapDelta * 0.42);
        if (goldTradeoff.hasGold) {
          if (!goldTradeoff.isRng) {
            priorityScore += goldTradeoff.bestGoldMetaScore >= 90 ? 8 : 4;
          } else if (goldTradeoff.worthDespiteRng) {
            priorityScore += goldTradeoff.bestGoldMetaScore >= 96 ? 5 : 2;
          } else if (goldTradeoff.bestGoldMetaScore < 84) {
            priorityScore -= 4;
          }
        }
        if (rarity === 'SSR') priorityScore += 12;
        else if (rarity === 'SR') priorityScore += 6;
        else priorityScore -= 25;
      } else {
        priorityScore = 5;
      }

      let priorityTier = 'B';
      if (isMaxed) priorityTier = 'MAX';
      else if (priorityScore >= 135) priorityTier = 'S';
      else if (priorityScore >= 95) priorityTier = 'A';

      const reasons = [];
      if (usage.count > 0) {
        reasons.push(
          `Titular em ${usage.count} build(s) do seu Team Trials (${usage.umas.slice(0, 2).join(', ')}${usage.umas.length > 2 ? '...' : ''}).`
        );
      }
      if (needsLeveling) {
        reasons.push(
          `Está abaixo do limite atual: subir para Lv ${lbCap} adiciona +${levelGain} pts de poder sem precisar de cópias.`
        );
      }
      if (lb < 4 && statJumps.length > 0) {
        reasons.push(
          `No ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`} ganha ${statJumps.join(', ')}.`
        );
      }
      if (goldTradeoff.worthDespiteRng && goldTradeoff.bestGoldSkillName) {
        reasons.push(
          `Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) depende de RNG, mas o teto e status ainda compensam priorizar.`
        );
      } else if (skillAnalysis?.bestSkill) {
        reasons.push(
          `Melhor skill: ${skillAnalysis.bestSkill.skillName} (Tier ${skillAnalysis.bestSkill.tier}).`
        );
      }

      return {
        cardId: c.cardId,
        master,
        cardInstance: c,
        rarity,
        lb,
        lbCap,
        maxLevel,
        currentLevel,
        needsLeveling,
        isMaxed,
        currentPower,
        powerAtLbCap,
        levelGain,
        nextTargetLb,
        immediateNextLb,
        powerAtImmediateLb,
        powerAtTargetLb,
        powerAtMlb,
        statJumps,
        bestSkill: skillAnalysis?.bestSkill || null,
        bestGoldSkill: skillAnalysis?.bestGoldSkill || null,
        goldTradeoff,
        avgSkillScore: skillAnalysis?.avgSkillScore || 0,
        teamTrialsUsageCount: usage.count,
        teamTrialsUmas: usage.umas,
        isMetaCard: Boolean(metaInfo),
        isScenarioLink,
        actionType,
        actionLabel,
        reasons,
        priorityScore,
        priorityTier,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  // 4. Recommend Unowned Cards to Pull / Target
  const dominantDistances = Object.entries(accountDistanceCounts)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([d]) => d);
  const dominantStyles = Object.entries(accountStyleCounts)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([s]) => s);

  const primaryDist = dominantDistances[0] || 'Mile';
  const primaryStyle = dominantStyles[0] || 'FrontRunner';

  const targetCardsToAcquire = allMasterCards
    .filter((c) => !ownedCardMap.has(c.id) && (c.rarity === 'SSR' || c.rarity === 'SR'))
    .map((card) => {
      const powerAt0LB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 0 }, primaryDist);
      const powerAt3LB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 3 }, primaryDist);
      const powerAtMLB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 4 }, primaryDist);

      const skillAnalysisAll = analyzeCardBestSkills(card, { distance: 'ALL', style: 'ALL' });
      const skillAnalysisAccount = analyzeCardBestSkills(card, {
        distance: ownedUmas.length > 0 ? primaryDist : 'ALL',
        style: ownedUmas.length > 0 ? primaryStyle : 'ALL',
      });
      const eventEval = this.evaluateCardEventsAndEnergy(card, 4, {
        distance: 'ALL',
        style: 'ALL',
      });
      const baseGoldTradeoff = eventEval.goldTradeoff;
      const targetPowerOverridesRng =
        baseGoldTradeoff.isRng &&
        !baseGoldTradeoff.worthDespiteRng &&
        card.rarity === 'SSR' &&
        baseGoldTradeoff.bestGoldMetaScore >= 84 &&
        powerAtMLB >= 175;
      const goldTradeoff = targetPowerOverridesRng
        ? {
            ...baseGoldTradeoff,
            worthDespiteRng: true,
            verdictLabel: `RNG · Poder + Gold ${baseGoldTradeoff.bestGoldTier} Compensam`,
            verdictNote: `${baseGoldTradeoff.bestGoldSkillName} (Tier ${baseGoldTradeoff.bestGoldTier}) depende de RNG, mas seu teto + poder de treino (MLB ${powerAtMLB} pts) ainda fazem valer a pena buscar.`,
          }
        : baseGoldTradeoff;

      const cov = typeCoverage[card.cardType] || { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 };
      const metaInfo = metaCardInfoMap.get(card.id);
      const metaDivisionsCount = metaInfo?.divisions?.length || 0;
      const isScenarioLink = scenario?.linkCardId === card.id;

      let gapBonus = 0;
      if (cov.count === 0) gapBonus += 42;
      else if (cov.count === 1) gapBonus += 24;
      else if (powerAt3LB > cov.bestPower + 40) gapBonus += 20;
      else if (powerAtMLB > cov.bestPower + 30) gapBonus += 12;

      // Specific check if account runs Medium/Long and card is strong Stamina
      const needsStamina =
        (accountDistanceCounts.Medium || 0) + (accountDistanceCounts.Long || 0) > 0 &&
        card.cardType === 'Stamina' &&
        cov.bestPower < powerAt3LB;
      if (needsStamina) gapBonus += 20;

      let goldAcquireBonus = 0;
      if (goldTradeoff.hasGold) {
        if (!goldTradeoff.isRng) {
          goldAcquireBonus =
            goldTradeoff.bestGoldMetaScore >= 96
              ? 12
              : goldTradeoff.bestGoldMetaScore >= 88
                ? 8
                : 4;
        } else if (goldTradeoff.worthDespiteRng) {
          goldAcquireBonus = goldTradeoff.bestGoldMetaScore >= 96 ? 6 : 3;
        } else if (goldTradeoff.bestGoldMetaScore < 84) {
          goldAcquireBonus = -5;
        }
      }

      let acquireScore =
        Math.round(powerAtMLB * 0.26) +
        Math.round(powerAt0LB * 0.14) +
        Math.round((skillAnalysisAll?.avgSkillScore || 0) * 0.4) +
        Math.round((skillAnalysisAccount?.avgSkillScore || 0) * 0.25) +
        gapBonus +
        goldAcquireBonus +
        metaDivisionsCount * 12 +
        (isScenarioLink ? 24 : 0) +
        (card.rarity === 'SSR' ? 14 : 6);

      let recommendedLbTarget = '3LB (Ótimo Custo-Benefício)';
      if (powerAt0LB >= powerAtMLB * 0.78 && card.rarity === 'SSR') {
        recommendedLbTarget = 'Útil já em 0LB/1LB · Forte 3LB';
      } else if (card.rarity === 'SR') {
        recommendedLbTarget = 'Focar MLB (SR acessível em banners)';
      } else if (powerAtMLB - powerAt3LB >= 45) {
        recommendedLbTarget = '3LB Mínimo · Ideal MLB';
      }

      const reasons = [];
      if (cov.count === 0) {
        reasons.push(`Você ainda não tem nenhuma carta de ${card.cardType} no inventário.`);
      } else if (powerAt3LB > cov.bestPower + 35) {
        reasons.push(
          `Supera sua melhor carta atual de ${card.cardType} já a partir do 3LB.`
        );
      }
      if (metaDivisionsCount > 0) {
        reasons.push(
          `Peça do Meta em ${metaDivisionsCount} divisão(ões) do Team Trials (${metaInfo.divisions.slice(0, 2).join(', ')}).`
        );
      }
      if (isScenarioLink) {
        reasons.push(`Carta Link recomendada do cenário ${scenario.name}.`);
      }
      if (needsStamina) {
        reasons.push(
          'Reforça Stamina para suas cavalinhas de Medium/Long no inventário.'
        );
      }
      if (goldTradeoff.hasGold) {
        if (goldTradeoff.worthDespiteRng) {
          reasons.push(
            `Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) vem por RNG, mas o teto da skill e os atributos colocam a carta na balança.`
          );
        } else if (goldTradeoff.isRng) {
          reasons.push(
            `Gold Skill ${goldTradeoff.bestGoldSkillName} (${goldTradeoff.bestGoldTier || 'B'}) depende de RNG nos eventos.`
          );
        } else {
          reasons.push(
            `Entrega Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) garantida nos eventos.`
          );
        }
      } else if (skillAnalysisAll?.bestSkill) {
        reasons.push(
          `Entrega ${skillAnalysisAll.bestSkill.skillName} (Tier ${skillAnalysisAll.bestSkill.tier}).`
        );
      }

      let priorityTier = 'B';
      if (acquireScore >= 175) priorityTier = 'S+';
      else if (acquireScore >= 150) priorityTier = 'S';
      else if (acquireScore >= 125) priorityTier = 'A';

      return {
        cardId: card.id,
        master: card,
        rarity: card.rarity,
        cardType: card.cardType,
        powerAt0LB,
        powerAt3LB,
        powerAtMLB,
        bestSkill: skillAnalysisAll?.bestSkill || null,
        bestGoldSkill: skillAnalysisAll?.bestGoldSkill || null,
        goldTradeoff,
        avgSkillScore: skillAnalysisAll?.avgSkillScore || 0,
        metaDivisionsCount,
        isScenarioLink,
        gapBonus,
        recommendedLbTarget,
        reasons,
        acquireScore,
        priorityTier,
      };
    })
    .sort((a, b) => b.acquireScore - a.acquireScore);

  const weakTypes = cardTypes
    .filter((t) => ['Speed', 'Stamina', 'Power', 'Wisdom'].includes(t))
    .map((t) => ({ type: t, ...typeCoverage[t] }))
    .sort((a, b) => a.bestPower - b.bestPower);

  return {
    summary: {
      ownedUmasCount: ownedUmas.length,
      ownedCardsCount: ownedCards.length,
      pendingUmaUpgradesCount: umaAwakeningUpgrades.filter(
        (u) => u.lockedSkills.length > 0 || u.starTarget
      ).length,
      pendingCardLevelCount: ownedCardUpgrades.filter((c) => c.needsLeveling).length,
      pendingCardUncapCount: ownedCardUpgrades.filter((c) => c.lb < 4).length,
      weakestType: weakTypes[0] || null,
      dominantDistance: primaryDist,
      dominantStyle: styleLabels[primaryStyle] || primaryStyle,
    },
    typeCoverage,
    umaAwakeningUpgrades,
    ownedCardUpgrades,
    targetCardsToAcquire,
  };
}

