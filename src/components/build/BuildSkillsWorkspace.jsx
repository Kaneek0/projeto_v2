import React from 'react';
import { Award, Zap, Sparkles } from 'lucide-react';
import { Panel, formatSkillRoleLabel } from '../ui';

export default function BuildSkillsWorkspace({
  activeHarmony,
  roleTabs,
  skillRoleFilter,
  setSkillRoleFilter,
  filteredSkills,
}) {
  return (
    <div className="space-y-5">
      {/* MAPA DE GOLD SKILLS DA BUILD */}
      {activeHarmony && (
        <Panel variant="subpanel" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
              <Award className="w-4 h-4 text-gold-text" />
              <span>Gold Skills Compatíveis da Build</span>
            </div>
            <span className="text-xs font-bold text-ink-secondary">
              {activeHarmony.umaGoldsCount} da Uma · {activeHarmony.guaranteedCardGoldsCount}{' '}
              Garantidas das Cartas · {activeHarmony.rngCardGoldsCount} via RNG
            </span>
          </div>

          {activeHarmony.compatibleGolds.length === 0 ? (
            <div className="text-xs text-ink-secondary">
              Nenhuma Gold Skill compatível encontrada com o deck e o Awakening atuais.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeHarmony.compatibleGolds.map((g) => (
                <div
                  key={`${g.sourceType}-${g.skillName}`}
                  className={`px-3 py-2 rounded-control flex items-center justify-between gap-2 text-xs ${
                    g.isEvolved ? 'uma-skill-evolved' : 'uma-skill-gold'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-extrabold truncate">{g.skillName}</div>
                    <div className="text-2xs opacity-85 break-words">
                      {g.sourceLabel} · {formatSkillRoleLabel(g.role)}
                    </div>
                  </div>
                  <span className="text-2xs font-black shrink-0">
                    {g.tier} · {g.isGuaranteed ? 'Garantida' : 'RNG'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {/* LISTA PRIORITÁRIA DE TODAS AS SKILLS */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Zap className="w-4 h-4 text-gold-text" />
            <span>Prioridade de Compra na Carreira</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {roleTabs.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSkillRoleFilter(role)}
                className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                  skillRoleFilter === role
                    ? 'bg-turf-solid text-turf-on border-turf'
                    : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
                }`}
              >
                {role === 'ALL' ? 'All' : formatSkillRoleLabel(role)}
              </button>
            ))}
          </div>
        </div>

        {filteredSkills.length === 0 ? (
          <Panel variant="subpanel" className="text-xs text-ink-muted p-4 text-center">
            Nenhuma habilidade encontrada nesta categoria para o deck atual.
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredSkills.map((sk) => {
              const rankBadge =
                sk.priorityRank === 'S'
                  ? 'bg-gold-solid text-gold-on rounded-chip'
                  : sk.priorityRank === 'A'
                    ? 'bg-turf-solid text-turf-on rounded-chip'
                    : 'bg-subsurface border border-line text-ink-secondary rounded-chip';

              const plateClass =
                sk.sourceType === 'unique'
                  ? 'uma-skill-unique'
                  : sk.hasEvolution
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal';

              return (
                <div key={sk.skillName} className={`p-3 space-y-1.5 ${plateClass}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-2xs font-black px-1.5 py-0.5 shrink-0 ${rankBadge}`}
                      >
                        {sk.priorityRank}
                      </span>
                      <span className="text-xs font-extrabold truncate" title={sk.skillName}>
                        {sk.skillName}
                      </span>
                    </div>
                    <span className="text-2xs font-bold opacity-85 shrink-0">
                      {formatSkillRoleLabel(sk.role)}
                    </span>
                  </div>

                  {sk.evolvedSkill && (
                    <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">Evolved: {sk.evolvedSkill.name}</span>
                    </div>
                  )}

                  <div className="text-2xs opacity-85 leading-snug">{sk.reason}</div>

                  <div className="flex items-center justify-between gap-2 text-2xs pt-0.5">
                    <span className="uma-skill-source font-bold truncate">
                      Fonte: {sk.sourceLabel}
                    </span>
                    {sk.sourceType === 'awakening' && !sk.unlocked && (
                      <span className="uma-skill-req font-black shrink-0">
                        Requer Lv{sk.potentialRequired}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
