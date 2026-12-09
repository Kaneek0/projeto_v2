import React from 'react';
import { Sparkles } from 'lucide-react';
import { SupportCardThumb, SupportTypeIcon, SupportCardStatsStrip } from '../GameVisuals';
import { Panel, formatSkillRoleLabel } from '../ui';

export function ArenaBestCardsTab({ bestCardsRanking }) {
  return (
    <Panel className="p-3 sm:p-5 space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-ink">
          Melhores Cartas do Seu Inventário para Team Trials
        </h3>
        <p className="text-xs text-ink-secondary">
          Ranqueadas pelo seu Limit Break atual, poder de treino e quantas divisões do seu time
          usam cada carta.
        </p>
      </div>

      {bestCardsRanking.length === 0 ? (
        <Panel variant="subpanel" className="text-xs text-ink-muted py-8 text-center">
          Adicione cartas no Meu Inventário para receber recomendações de deck na Arena.
        </Panel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bestCardsRanking.map((cardItem, idx) => (
            <div
              key={cardItem.cardId}
              className={`p-3.5 rounded-card border flex gap-3 items-start ${
                cardItem.divisionsCount > 0
                  ? 'bg-turf-bg border-turf'
                  : 'bg-subsurface border-line'
              }`}
            >
              <div className="flex flex-col items-center gap-1 shrink-0">
                <span className="text-2xs font-black text-ink-muted">#{idx + 1}</span>
                <SupportCardThumb
                  master={cardItem.master}
                  size="sm"
                  uncapLevel={cardItem.uncapLevel}
                  cardLevel={cardItem.cardLevel}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-ink truncate">
                      {cardItem.master.name}
                    </div>
                    <div className="text-2xs text-ink-secondary flex items-center gap-1.5">
                      <SupportTypeIcon type={cardItem.master.cardType} size="2xs" />
                      <span>
                        {cardItem.master.cardType} · {cardItem.master.rarity} ·{' '}
                        {cardItem.uncapLevel === 4 ? 'MLB' : `${cardItem.uncapLevel}LB`}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-turf shrink-0 tabular-nums">
                    {cardItem.arenaCardScore} pts
                  </span>
                </div>

                <SupportCardStatsStrip
                  master={cardItem.master}
                  uncapLevel={cardItem.uncapLevel}
                  variant="chips"
                />

                {cardItem.divisionsUsed.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {cardItem.divisionsUsed.map((divLabel) => (
                      <span
                        key={divLabel}
                        className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-surface text-sakura border border-sakura"
                      >
                        {divLabel}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-2xs text-ink-muted">
                    Carta reserva / fora dos 5 slots principais atuais
                  </div>
                )}

                {cardItem.topHints.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-line">
                    {cardItem.topHints.map((hint) => (
                      <span
                        key={hint}
                        className="text-2xs px-1.5 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-semibold"
                      >
                        {hint}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

export function ArenaBestSkillsTab({
  filteredArenaSkills,
  arenaSkillDivFilter,
  setArenaSkillDivFilter,
}) {
  return (
    <Panel className="p-3 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-ink">
            Melhores Habilidades para Usar (Baseado nas Suas Umas &amp; Cartas)
          </h3>
          <p className="text-xs text-ink-secondary">
            Skills disponíveis no seu inventário com maior consistência de ativação e pontuação no
            Team Trials.
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {[
            'ALL',
            'Turf · Sprint',
            'Turf · Mile',
            'Turf · Medium',
            'Turf · Long',
            'Dirt · Mile',
          ].map((div) => (
            <button
              key={div}
              type="button"
              onClick={() => setArenaSkillDivFilter(div)}
              className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                arenaSkillDivFilter === div
                  ? 'bg-turf-solid text-turf-on border-turf-solid'
                  : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
              }`}
            >
              {div === 'ALL' ? 'Todas Divisões' : div}
            </button>
          ))}
        </div>
      </div>

      {filteredArenaSkills.length === 0 ? (
        <Panel variant="subpanel" className="text-xs text-ink-muted py-8 text-center">
          Nenhuma habilidade encontrada para esta divisão com o inventário atual.
        </Panel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredArenaSkills.map((sk, idx) => (
            <div
              key={sk.skillName}
              className={`p-3.5 space-y-2 ${
                sk.hasEvolution
                  ? 'uma-skill-evolved'
                  : sk.isGold
                    ? 'uma-skill-gold'
                    : 'uma-skill-normal'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-2xs font-black opacity-60 shrink-0">#{idx + 1}</span>
                  <span className="text-sm font-extrabold truncate">{sk.skillName}</span>
                </div>
                <span className="text-2xs font-black px-2 py-0.5 border uma-skill-pts shrink-0 tabular-nums">
                  {sk.arenaScore} pts
                </span>
              </div>

              {sk.evolvedSkill && (
                <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">Evolved: {sk.evolvedSkill.name}</span>
                </div>
              )}

              <div className="text-2xs opacity-85 leading-snug">{sk.reason}</div>

              <div className="flex flex-wrap gap-1">
                <span className="text-2xs px-2 py-0.5 bg-surface text-ink-secondary border border-line font-bold">
                  {formatSkillRoleLabel(sk.role)}
                </span>
                {sk.divisions.map((d) => (
                  <span
                    key={d}
                    className="text-2xs px-2 py-0.5 rounded-chip border font-bold bg-subsurface text-ink-secondary border-line"
                  >
                    {d}
                  </span>
                ))}
              </div>

              <div className="text-2xs uma-skill-source font-semibold pt-1 border-t border-line space-y-0.5">
                {sk.umaSources.length > 0 && (
                  <div>Umas (Awakening/Nativa): {sk.umaSources.join(', ')}</div>
                )}
                {sk.cardSources.length > 0 && <div>Suas Cartas: {sk.cardSources.join(', ')}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
