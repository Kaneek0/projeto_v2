import React from 'react';
import { Sparkles, Zap, AlertCircle, CheckCircle2 } from 'lucide-react';
import { UmaAvatar, SupportCardThumb, SupportTypeIcon } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, Button, StatMeter, formatStatLabel } from '../ui';
import ArenaParentsSparksSection from './ArenaParentsSparksSection';

export default function ArenaSelectedGuide({
  repo,
  arenaDetailRef,
  arenaScenarioId,
  activeArenaScenario,
  selectedArenaSlot,
  selectedArenaMaster,
  arenaStyleOverrides,
  styleOptions,
  styleLabelMap,
  handleSetArenaUmaStyle,
  setArenaMetaDivKey,
  setArenaSubTab,
  setBuildParams,
  setSelectedDeckIndex,
  setActiveTab,
}) {
  if (!selectedArenaSlot || !selectedArenaMaster) return null;

  return (
    <div ref={arenaDetailRef}>
      <Panel scenarioId={arenaScenarioId} accent="scenario" className="p-3 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <UmaAvatar
              master={selectedArenaMaster}
              size="md"
              starLevel={selectedArenaSlot.umaInstance.starUnlock}
              potentialLevel={selectedArenaSlot.umaInstance.potentialLevel}
            />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-sakura">
                {selectedArenaSlot.divisionLabel} ·{' '}
                {selectedArenaSlot.isReservePreview
                  ? 'Reserva (Prévia de Build)'
                  : `Vaga #${selectedArenaSlot.slotIndex}`}
              </div>
              <h3
                title={`${selectedArenaMaster.name} — Guia Completo & Build`}
                className="text-xl font-black text-ink line-clamp-2 leading-tight"
              >
                {selectedArenaMaster.name} — Guia Completo &amp; Build
              </h3>
              <div className="text-xs text-ink-secondary">
                Posição:{' '}
                <span className="text-ink font-bold">
                  {styleLabelMap[selectedArenaSlot.assignedStyle] ||
                    selectedArenaSlot.assignedStyle}
                </span>{' '}
                (Apt{' '}
                <span
                  className={
                    selectedArenaSlot.styleRank === 'S' || selectedArenaSlot.styleRank === 'A'
                      ? 'text-turf font-extrabold'
                      : 'text-gold-text font-extrabold'
                  }
                >
                  {selectedArenaSlot.styleRank}
                </span>
                ) · Formato: {selectedArenaSlot.ratioSummary} · Deck Score{' '}
                <span className="text-turf font-extrabold">{selectedArenaSlot.deckScore}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedArenaSlot.metaComparison && (
              <button
                type="button"
                onClick={() => {
                  setArenaMetaDivKey(selectedArenaSlot.divisionKey);
                  setArenaSubTab('meta');
                }}
                className="px-3.5 py-2 rounded-control bg-sakura-bg hover:bg-sakura-bg border border-sakura text-xs font-bold text-sakura"
              >
                {selectedArenaSlot.metaComparison.deckMetaPercent}% do Deck Meta →
              </button>
            )}
            <Button
              variant="tertiary"
              size="xs"
              onClick={() => {
                setBuildParams((prev) => ({
                  ...prev,
                  umaId: selectedArenaSlot.umaInstance.umaId,
                  scenarioId: arenaScenarioId,
                  surface: selectedArenaSlot.surface,
                  distance: selectedArenaSlot.distance,
                  style: selectedArenaSlot.assignedStyle,
                  sourceMode: 'owned',
                }));
                setSelectedDeckIndex(0);
                setActiveTab('build');
              }}
              className="flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-sakura" /> Abrir no Simulador
            </Button>
          </div>
        </div>

        {/* SELETOR DE POSIÇÃO PARA ESTA UMA */}
        <Panel
          variant="subpanel"
          className="p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="text-xs font-bold text-ink">
            Posição que você quer correr com {selectedArenaMaster.name}:
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSetArenaUmaStyle(selectedArenaSlot.umaInstance.umaId, 'AUTO')}
              className={`px-3 py-1.5 rounded-control text-2xs font-bold border transition-all ${
                !arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId]
                  ? 'bg-sakura-solid text-sakura-on border-sakura'
                  : 'bg-surface text-ink-secondary border-line-strong hover:border-line-strong'
              }`}
            >
              Auto (Ideal)
            </button>
            {styleOptions.map((opt) => {
              const rank = selectedArenaMaster.styleAptitude?.[opt.id] || 'G';
              const isActive =
                arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] === opt.id ||
                (!arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] &&
                  selectedArenaSlot.assignedStyle === opt.id);
              const isManual =
                arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] === opt.id;
              const selected = isManual || isActive;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    handleSetArenaUmaStyle(selectedArenaSlot.umaInstance.umaId, opt.id)
                  }
                  className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border transition-colors flex items-center gap-1.5 ${
                    selected
                      ? 'bg-turf-solid border-turf-solid text-turf-on'
                      : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono text-2xs font-extrabold px-1.5 py-0.5 rounded-chip border leading-none ${
                      selected
                        ? 'bg-turf-on border-turf-on text-ink'
                        : getAptitudeBadgeStyle(rank)
                    }`}
                  >
                    {rank}
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>

        {selectedArenaSlot.metaComparison && (
          <Panel
            variant="subpanel"
            className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-0.5">
              <div className="font-bold text-ink">
                Comparação Rápida com {selectedArenaSlot.metaComparison.sourceLabel || 'Referência ideal do app'} ({selectedArenaSlot.divisionLabel})
              </div>
              <div className="text-2xs text-ink-secondary">
                Seu Deck ({selectedArenaSlot.deckScore} pts) vs {selectedArenaSlot.metaComparison.sourceLabel || 'Referência ideal do app'} MLB (
                {selectedArenaSlot.metaComparison.metaDeckScore} pts) ·{' '}
                {selectedArenaSlot.metaComparison.matchedMetaCardsCount}/6 cartas de referência presentes
                · Uma referência:{' '}
                <span className="text-gold-text font-bold">
                  {selectedArenaSlot.metaComparison.metaAceName}
                </span>
              </div>
            </div>
            {selectedArenaSlot.metaComparison.missingMetaSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-2xs text-ink-secondary font-bold mr-1">
                  Skills de referência faltando:
                </span>
                {selectedArenaSlot.metaComparison.missingMetaSkills.slice(0, 3).map((ms) => (
                  <span
                    key={ms.skillName}
                    className="text-2xs px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-bold"
                  >
                    {ms.skillName}
                  </span>
                ))}
              </div>
            )}
          </Panel>
        )}

        {(selectedArenaSlot.portfolio || selectedArenaSlot.explanation) && (
          <SectionDrawer
            variant="inline"
            defaultOpen={false}
            title="Por que essa escalação & Cobertura de Papéis"
            subtitle="Decomposição da pontuação na divisão e alternativas da reserva"
            summary={
              selectedArenaSlot.explanation?.breakdown?.totalScore
                ? `${selectedArenaSlot.explanation.breakdown.totalScore.toLocaleString()} pts`
                : null
            }
            accentClass="text-sky"
          >
            <div className="space-y-3 text-2xs">
              {selectedArenaSlot.portfolio && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold uppercase text-ink-muted mr-1">Papéis do Deck:</span>
                  {(selectedArenaSlot.portfolio.covered || []).map((r) => (
                    <span
                      key={`arena-cov-${r}`}
                      className="px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf font-bold"
                    >
                      ✓ {r}
                    </span>
                  ))}
                  {(selectedArenaSlot.portfolio.missing || []).map((r) => (
                    <span
                      key={`arena-miss-${r}`}
                      className="px-2 py-0.5 rounded-chip bg-sakura-bg text-sakura border border-sakura font-bold"
                    >
                      Falta: {r}
                    </span>
                  ))}
                </div>
              )}

              {selectedArenaSlot.explanation?.breakdown && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <Panel variant="subpanel" className="p-2">
                    <div className="text-ink-muted font-bold">Aptidão</div>
                    <div className="font-black text-ink tabular-nums">
                      {selectedArenaSlot.explanation.breakdown.suitability}
                    </div>
                  </Panel>
                  <Panel variant="subpanel" className="p-2">
                    <div className="text-ink-muted font-bold">Contrib. Deck</div>
                    <div className="font-black text-turf tabular-nums">
                      {selectedArenaSlot.explanation.breakdown.deckContrib}
                    </div>
                  </Panel>
                  <Panel variant="subpanel" className="p-2">
                    <div className="text-ink-muted font-bold">Bônus Gold</div>
                    <div className="font-black text-gold-text tabular-nums">
                      {selectedArenaSlot.explanation.breakdown.goldBonus}
                    </div>
                  </Panel>
                  <Panel variant="subpanel" className="p-2">
                    <div className="text-ink-muted font-bold">Fator Estilo</div>
                    <div className="font-black text-sky tabular-nums">
                      ×{selectedArenaSlot.explanation.breakdown.styleFactor ?? 1}
                    </div>
                  </Panel>
                  <Panel variant="subpanel" className="p-2">
                    <div className="text-ink-muted font-bold">Cobertura</div>
                    <div className="font-black text-ink tabular-nums">
                      {selectedArenaSlot.explanation.breakdown.portfolioNet >= 0
                        ? `+${selectedArenaSlot.explanation.breakdown.portfolioNet}`
                        : selectedArenaSlot.explanation.breakdown.portfolioNet}
                    </div>
                  </Panel>
                </div>
              )}

              {selectedArenaSlot.explanation?.topSwaps?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-extrabold uppercase text-ink-muted">
                    Top 3 Alternativas da Reserva para esta Vaga
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {selectedArenaSlot.explanation.topSwaps.slice(0, 3).map((sw) => (
                      <Panel key={sw.umaId} variant="subpanel" className="p-2.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="text-ink truncate">{sw.umaName}</span>
                          <span
                            className={`font-mono font-black tabular-nums ${
                              sw.deltaPoints >= 0 ? 'text-turf' : 'text-sakura'
                            }`}
                          >
                            {sw.deltaPoints >= 0 ? `+${sw.deltaPoints}` : sw.deltaPoints} pts
                          </span>
                        </div>
                        <div className="text-ink-secondary">{sw.reason}</div>
                      </Panel>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SectionDrawer>
        )}

        {/* O QUE FAZER */}
        {selectedArenaSlot.guide && (
          <SectionDrawer
            variant="inline"
            defaultOpen={true}
            icon={<CheckCircle2 className="w-4 h-4 text-turf" />}
            title={`O que fazer (${selectedArenaMaster.name} como ${selectedArenaSlot.guide.styleLabel})`}
            subtitle="Passo a passo completo para montar esta cavalinha no Team Trials"
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(selectedArenaSlot.guide.actionSteps || []).map((step) => (
                  <div
                    key={step.title}
                    className={`p-3.5 rounded-control border space-y-1.5 ${
                      step.status === 'warn'
                        ? 'bg-gold-bg border-gold-solid'
                        : step.status === 'ok'
                          ? 'bg-turf-bg border-turf'
                          : 'bg-subsurface border-line'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {step.status === 'warn' ? (
                        <AlertCircle className="w-4 h-4 text-gold-text shrink-0" />
                      ) : step.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-turf shrink-0" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-sky shrink-0" />
                      )}
                      <span className="text-xs font-extrabold text-ink">{step.title}</span>
                    </div>
                    <p className="text-2xs text-ink-secondary leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>

              {selectedArenaSlot.targetStats && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {[
                    { label: 'SPD', type: 'Speed', val: selectedArenaSlot.targetStats.Speed },
                    { label: 'STA', type: 'Stamina', val: selectedArenaSlot.targetStats.Stamina },
                    { label: 'PWR', type: 'Power', val: selectedArenaSlot.targetStats.Power },
                    { label: 'GUTS', type: 'Guts', val: selectedArenaSlot.targetStats.Guts },
                    { label: 'WIT', type: 'Wisdom', val: selectedArenaSlot.targetStats.Wisdom },
                  ].map((st) => (
                    <StatMeter
                      key={st.label}
                      label={st.label}
                      type={st.type}
                      value={Number(st.val) || 0}
                      cap={activeArenaScenario?.statCap?.[st.type] ?? 1500}
                    />
                  ))}
                </div>
              )}
            </div>
          </SectionDrawer>
        )}

        {/* QUAIS CARTAS USAR */}
        <SectionDrawer
          variant="inline"
          defaultOpen={true}
          title="Quais Cartas Usar (6 Slots)"
          summary={selectedArenaSlot.ratioSummary}
          accentClass="text-sky"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(selectedArenaSlot.recommendedDeck || []).map((item, idx) => {
              const cardMaster = repo.getSupportCard(item.cardId);
              return (
                <div
                  key={`${item.cardId}-${idx}`}
                  className={`p-3 rounded-card border space-y-2 ${
                    item.isRental
                      ? 'bg-stat-group-bg border-stat-group-text/40'
                      : 'bg-subsurface border-line'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <SupportCardThumb
                      master={cardMaster}
                      size="sm"
                      uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                      cardLevel={item.cardLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-2xs font-bold">
                        <span className="text-ink-muted">SLOT {idx + 1}</span>
                        {item.isRental ? (
                          <span className="text-stat-group-text font-black">EMPRÉSTIMO MLB</span>
                        ) : (
                          <span className="text-sky font-black">
                            {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-ink truncate">
                        {cardMaster?.name || item.cardId}
                      </div>
                      <div className="text-2xs text-ink-secondary flex items-center gap-1.5">
                        {cardMaster?.cardType && (
                          <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                        )}
                        <span>
                          {formatStatLabel(cardMaster?.cardType)} · {cardMaster?.rarity}
                        </span>
                      </div>
                    </div>
                  </div>
                  {item.reason && (
                    <div className="text-2xs text-ink-secondary leading-snug">{item.reason}</div>
                  )}
                  {(() => {
                    const details =
                      item.matchedHintDetails && item.matchedHintDetails.length > 0
                        ? item.matchedHintDetails
                        : (item.matchedHints || []).map((h) => ({ skillName: h, isDebuff: false }));
                    return details.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-line">
                        {details.slice(0, 3).map((d) => (
                          <span
                            key={d.skillName}
                            className={`text-2xs px-1.5 py-0.5 rounded-chip border font-semibold inline-flex items-center gap-1 ${
                              d.isDebuff
                                ? 'bg-sakura-bg text-sakura border-sakura'
                                : 'bg-surface text-ink-secondary border-line'
                            }`}
                          >
                            <span>{d.skillName}</span>
                            {d.isDebuff && <span className="font-black">[Debuff]</span>}
                          </span>
                        ))}
                      </div>
                    ) : null;
                  })()}
                </div>
              );
            })}
          </div>
        </SectionDrawer>

        {/* PARENTS, SPARKS E ULTIMATES HERDADAS */}
        <ArenaParentsSparksSection
          selectedArenaSlot={selectedArenaSlot}
          selectedArenaMaster={selectedArenaMaster}
        />

        {/* MELHORES HABILIDADES */}
        <SectionDrawer
          variant="inline"
          defaultOpen={false}
          icon={<Zap className="w-4 h-4 text-gold-text" />}
          title="Melhores Habilidades para Pontuar no Team Trials"
          subtitle="Prioriza skills ativas (Gold e Brancas) de alta ativação vindas desta Uma e das suas cartas"
          summary={`${(selectedArenaSlot.prioritySkills || []).slice(0, 12).length} skills`}
          accentClass="text-gold-text"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(selectedArenaSlot.prioritySkills || []).slice(0, 12).map((sk) => (
              <div
                key={sk.skillName}
                className={`p-3 space-y-1 ${
                  sk.sourceType === 'unique'
                    ? 'uma-skill-unique'
                    : sk.hasEvolution
                      ? 'uma-skill-evolved'
                      : sk.isGold
                        ? 'uma-skill-gold'
                        : 'uma-skill-normal'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold truncate">{sk.skillName}</span>
                  <span className="text-2xs font-black px-1.5 py-0.5 border uma-skill-pts shrink-0 tabular-nums">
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
                <div className="text-2xs uma-skill-source font-bold break-words">
                  Fonte: {sk.sourceLabel}
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      </Panel>
    </div>
  );
}
