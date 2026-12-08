import React from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, Star, Sparkles } from 'lucide-react';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, formatSkillRoleLabel } from '../ui';

export default function BuildUmaWorkspace({
  buildParams,
  setBuildParams,
  setSelectedDeckIndex,
  setExpandedSwapSlot,
  strategyReports,
  activeAnalysis,
  verdictStyles,
}) {
  return (
    <div className="space-y-5">
      {/* COMPARATIVO DOS 4 ESTILOS */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
          <ShieldCheck className="w-4 h-4 text-turf" />
          <span>
            Comparativo por Estratégia ({buildParams.surface} · {buildParams.distance})
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {strategyReports.map((rep) => {
            const isSelected = rep.id === buildParams.style;
            const isBestStyle = rep.id === activeAnalysis.verdict.bestFit.style;
            const repVerdict = rep.analysis.verdict;
            const repStyle = verdictStyles[repVerdict.level] || verdictStyles.good;

            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => {
                  setBuildParams((prev) => ({ ...prev, style: rep.id }));
                  setSelectedDeckIndex(0);
                  setExpandedSwapSlot(null);
                }}
                className={`text-left p-3.5 rounded-control border transition-colors space-y-2 ${
                  isSelected
                    ? 'bg-turf-bg border-2 border-turf'
                    : 'bg-subsurface border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-sm text-ink flex items-center gap-2">
                    <span
                      className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border ${
                        isSelected
                          ? 'bg-turf-solid border-turf-solid text-turf-on'
                          : 'bg-surface border-line-strong text-ink-secondary'
                      }`}
                    >
                      {rep.label}
                    </span>
                    {isBestStyle && (
                      <span className="text-2xs font-black text-gold-text">★ Melhor Fit</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-xs font-black px-2 py-0.5 border ${getAptitudeBadgeStyle(
                        rep.styleRank
                      )}`}
                    >
                      {rep.styleRank}
                    </span>
                    <span
                      className={`text-2xs font-black px-1.5 py-0.5 tabular-nums ${repStyle.badge}`}
                    >
                      {repVerdict.score}%
                    </span>
                  </div>
                </div>
                <div className="text-2xs text-ink-secondary font-medium">
                  {rep.primaryDeck.ratioSummary} · Deck{' '}
                  <span className="font-extrabold text-turf tabular-nums">
                    {rep.primaryDeck.deckScore} pts
                  </span>{' '}
                  · {rep.analysis.matchingCount}/{rep.analysis.totalSkillsCount} skills da Uma
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* VEREDITO E APTIDÕES */}
      <div className="space-y-2">
        {activeAnalysis.verdict.reasons.map((r) => (
          <Panel
            key={`${r.type}-${r.text}`}
            variant="subpanel"
            className="flex items-start gap-2 text-xs text-ink px-3.5 py-2.5 font-medium"
          >
            {r.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-turf shrink-0 mt-0.5" />
            ) : r.type === 'warn' ? (
              <AlertCircle className="w-4 h-4 text-gold-text shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-sakura shrink-0 mt-0.5" />
            )}
            <span>{r.text}</span>
          </Panel>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {activeAnalysis.comparisons.map((comp) => (
          <Panel key={comp.key} variant="subpanel" className="p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xs font-bold text-ink-muted uppercase">{comp.label}</div>
                <div className="text-sm font-extrabold text-ink">{comp.targetValue}</div>
              </div>
              <span
                className={`text-base font-black px-2.5 py-1 rounded-chip border ${getAptitudeBadgeStyle(
                  comp.rank
                )}`}
              >
                {comp.rank}
              </span>
            </div>
            <div className="text-2xs text-ink-secondary leading-snug">{comp.impact}</div>
            <div className="text-2xs font-bold text-stat-group-text pt-1.5 border-t border-line">
              Herança: {comp.sparksNeeded}
            </div>
          </Panel>
        ))}
      </div>

      <div className="uma-skill-unique rounded-card p-4 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-2xs font-extrabold">
          <span className="text-sakura uppercase tracking-wider">
            Unique Skill
          </span>
          <span className="text-sakura">Sempre Ativa</span>
        </div>
        <div className="text-lg font-black text-sakura flex items-center gap-2">
          <Star className="w-5 h-5 text-gold-solid fill-gold-solid shrink-0" />
          <span>{activeAnalysis.uniqueSkill.name}</span>
        </div>
        <p className="text-xs text-ink font-medium">{activeAnalysis.uniqueSkill.note}</p>
      </div>

      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        title="Skills de Awakening Potential (Lv2 ~ Lv5)"
        summary={`${activeAnalysis.awakeningSkills.length} skills`}
        accentClass="text-stat-group-text"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {activeAnalysis.awakeningSkills.map((sk) => (
            <div
              key={`${sk.potentialLevel}-${sk.skillName}`}
              className={`p-3 rounded-control space-y-1.5 ${
                sk.hasEvolution
                  ? 'uma-skill-evolved'
                  : sk.isGold
                    ? 'uma-skill-gold'
                    : 'uma-skill-normal'
              } ${!sk.unlocked ? 'opacity-70' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`text-2xs font-black px-1.5 py-0.5 rounded-chip shrink-0 ${
                      sk.unlocked
                        ? sk.hasEvolution
                          ? 'bg-sakura-solid text-sakura-on'
                          : sk.isGold
                            ? 'bg-gold-solid text-gold-on'
                            : 'bg-sky-solid text-sky-on'
                        : 'bg-subsurface border border-line text-ink-secondary'
                    }`}
                  >
                    Lv{sk.potentialLevel}
                  </span>
                  <span className="text-xs font-extrabold truncate">{sk.skillName}</span>
                </div>
                <span className="text-2xs font-bold shrink-0">
                  {sk.matchesRace ? 'Boa p/ corrida' : 'Outra corrida'}
                </span>
              </div>

              {sk.primaryEvolution && (
                <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">Evolved: {sk.primaryEvolution.name}</span>
                </div>
              )}

              <div className="text-2xs opacity-85 leading-snug">{sk.fitReason}</div>

              {sk.primaryEvolution?.conditionsText && (
                <div className="text-2xs font-semibold uma-skill-evo-label opacity-90 leading-snug">
                  Requisito na carreira: {sk.primaryEvolution.conditionsText}
                </div>
              )}

              <div className="flex items-center justify-between text-2xs pt-0.5">
                <span className="font-bold opacity-80">{formatSkillRoleLabel(sk.role)}</span>
                <span
                  className={
                    sk.unlocked
                      ? 'bg-turf-bg border-turf text-turf rounded-chip px-1.5 py-0.5 border font-extrabold'
                      : 'uma-skill-req font-extrabold'
                  }
                >
                  {sk.unlocked
                    ? 'Desbloqueada'
                    : `Bloqueada (Requer Lv${sk.potentialLevel})`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </SectionDrawer>

      <SectionDrawer
        variant="inline"
        defaultOpen={false}
        title="Skills Nativas (Innate)"
        summary={`${activeAnalysis.innateSkills.length} skills`}
        accentClass="text-turf"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {activeAnalysis.innateSkills.map((sk) => (
            <Panel key={sk.skillName} variant="subpanel" className="p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-ink truncate">{sk.skillName}</span>
                <span
                  className={`text-2xs font-black shrink-0 ${
                    sk.matchesRace ? 'text-turf' : 'text-ink-muted'
                  }`}
                >
                  {sk.matchesRace ? 'Útil' : 'Situacional'}
                </span>
              </div>
              <div className="text-2xs text-ink-secondary leading-snug">{sk.fitReason}</div>
            </Panel>
          ))}
        </div>
      </SectionDrawer>
    </div>
  );
}
