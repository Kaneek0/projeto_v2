import React from 'react';
import { TrendingUp } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, Select } from '../ui';

export default function ArenaLineupSection({
  repo,
  ownedUmas,
  divisionSections,
  arenaTeam,
  selectedArenaSlot,
  setArenaSelectedUmaId,
  arenaStyleOverrides,
  styleOptions,
  styleLabelMap,
  customStyleCount,
  handleSetArenaUmaStyle,
  handleApplyAllArenaStyles,
  bestUmasRanking,
  arenaDetailRef,
  selectedGuideNode,
}) {
  return (
    <div className="space-y-6">
      <SectionDrawer
        variant="panel"
        defaultOpen={false}
        icon={<TrendingUp className="w-4 h-4 text-sakura" />}
        title="Selecionar Posição de Corrida (Todas as Cavalinhas)"
        subtitle="Escolha a posição para todas ou ajuste individualmente em cada card abaixo"
        summary={
          customStyleCount > 0
            ? `${customStyleCount} personalizada${customStyleCount > 1 ? 's' : ''}`
            : 'Auto (Otimizado)'
        }
        accentClass="text-sakura"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleApplyAllArenaStyles('AUTO')}
            className={`px-3 py-1.5 rounded-control text-2xs font-bold border transition-all ${
              customStyleCount === 0
                ? 'bg-sakura-solid text-sakura-on border-sakura'
                : 'bg-subsurface text-ink-secondary border-line-strong hover:border-line-strong'
            }`}
          >
            Auto (Otimizado)
          </button>
          {styleOptions.map((opt) => {
            const allMatch =
              ownedUmas.length > 0 &&
              ownedUmas.every((u) => arenaStyleOverrides[u.umaId] === opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleApplyAllArenaStyles(opt.id)}
                className={`px-3 py-1.5 rounded-control text-2xs font-bold border transition-colors ${
                  allMatch
                    ? 'bg-turf-solid border-turf-solid text-turf-on'
                    : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                Todas: {opt.label}
              </button>
            );
          })}
          {customStyleCount > 0 && (
            <span className="text-2xs font-bold px-2.5 py-1 rounded-control bg-sakura-bg text-sakura border border-sakura">
              {customStyleCount} personalizada{customStyleCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </SectionDrawer>

      {/* 5 DIVISÕES DE PISTA */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {divisionSections.map((sec) => {
          const slots = arenaTeam?.divisions?.[sec.key] || [];
          return (
            <Panel key={sec.key} accent={sec.accent} className="overflow-hidden flex flex-col">
              <div className="bg-subsurface border-b border-line text-ink px-4 py-3 flex justify-between items-center">
                <h3 className="font-extrabold text-sm">{sec.title}</h3>
                <span className="text-2xs bg-surface border border-line text-ink-secondary px-2.5 py-0.5 rounded-chip font-bold">
                  {slots.length}/3 Vagas
                </span>
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {slots.length === 0 ? (
                  <Panel variant="subpanel" className="text-xs text-ink-muted py-6 text-center">
                    Nenhuma cavalinha alocada
                  </Panel>
                ) : (
                  slots.map((slot) => {
                    const master = repo.getUma(slot.umaInstance.umaId);
                    const isSelected =
                      selectedArenaSlot?.umaInstance.umaId === slot.umaInstance.umaId;
                    const ownedCardThumbs = (slot.recommendedDeck || [])
                      .filter((c) => !c.isRental)
                      .slice(0, 3);
                    const topSkills = (slot.prioritySkills || [])
                      .filter((sk) => sk.sourceType !== 'unique')
                      .slice(0, 2);
                    const currentOverride = arenaStyleOverrides[slot.umaInstance.umaId] || 'AUTO';

                    return (
                      <div
                        key={slot.slotIndex}
                        className={`w-full text-left p-3 rounded-control border transition-all space-y-2 ${
                          isSelected
                            ? 'bg-sakura-bg border-sakura ring-1 ring-sakura/30 shadow-paper'
                            : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setArenaSelectedUmaId(slot.umaInstance.umaId)}
                          className="w-full text-left flex justify-between items-center gap-2 rounded-control cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xs font-black text-ink-muted w-4 shrink-0">
                              #{slot.slotIndex}
                            </span>
                            <UmaAvatar
                              master={master}
                              size="sm"
                              starLevel={slot.umaInstance.starUnlock}
                              potentialLevel={slot.umaInstance.potentialLevel}
                            />
                            <div className="min-w-0">
                              <div
                                title={master?.name || slot.umaInstance.umaId}
                                className="font-extrabold text-sm text-ink line-clamp-2 leading-tight"
                              >
                                {master?.name || slot.umaInstance.umaId}
                              </div>
                              <div className="text-2xs text-ink-secondary flex items-center gap-1 flex-wrap mt-0.5">
                                <span className="text-2xs font-bold px-1.5 py-0.5 rounded-chip border bg-surface border-line text-ink-secondary">
                                  {styleLabelMap[slot.assignedStyle] || slot.assignedStyle}
                                </span>
                                {slot.isStyleOverridden && (
                                  <span className="text-2xs font-black px-1.5 py-0.5 rounded-chip bg-sakura-solid text-sakura-on">
                                    Manual
                                  </span>
                                )}
                                <span>· Fit</span>
                                <span className="text-turf font-extrabold">
                                  {slot.suitabilityScore}%
                                </span>
                              </div>
                              <div className="text-2xs flex flex-wrap items-center gap-1 mt-1">
                                <span
                                  className={`px-1.5 py-0.5 rounded-chip border font-bold ${getAptitudeBadgeStyle(
                                    slot.surfaceRank
                                  )}`}
                                >
                                  {slot.surface} {slot.surfaceRank}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-chip border font-bold ${getAptitudeBadgeStyle(
                                    slot.distanceRank
                                  )}`}
                                >
                                  {slot.distance} {slot.distanceRank}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-chip border font-bold ${getAptitudeBadgeStyle(
                                    slot.styleRank
                                  )}`}
                                >
                                  Pos {slot.styleRank}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-gold-text tabular-nums">
                              {slot.estimatedScore.toLocaleString()}
                            </div>
                            <div className="text-2xs text-ink-muted font-semibold tabular-nums">
                              Deck {slot.deckScore}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-line">
                          <span className="text-2xs font-bold text-ink-secondary shrink-0">
                            Posição:
                          </span>
                          <Select
                            value={currentOverride}
                            onChange={(e) => {
                              handleSetArenaUmaStyle(slot.umaInstance.umaId, e.target.value);
                              setArenaSelectedUmaId(slot.umaInstance.umaId);
                            }}
                            aria-label={`Posição de ${master?.name || slot.umaInstance.umaId}`}
                            className="px-2 py-1 text-2xs font-bold focus:border-sakura w-full max-w-[185px]"
                          >
                            <option value="AUTO">Auto (Ideal)</option>
                            {styleOptions.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label} (Apt {master?.styleAptitude?.[opt.id] || 'G'})
                              </option>
                            ))}
                          </Select>
                        </div>

                        {(ownedCardThumbs.length > 0 || topSkills.length > 0) && (
                          <div className="pt-1.5 border-t border-line space-y-1">
                            {ownedCardThumbs.length > 0 && (
                              <div className="text-2xs text-sky font-semibold line-clamp-2 break-words">
                                Cartas:{' '}
                                {ownedCardThumbs
                                  .map((c) => repo.getSupportCard(c.cardId)?.name)
                                  .filter(Boolean)
                                  .join(', ')}
                              </div>
                            )}
                            {topSkills.length > 0 && (
                              <div className="text-2xs text-gold-text font-semibold line-clamp-2 break-words">
                                Skills: {topSkills.map((sk) => sk.skillName).join(' · ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      {/* GUIA COMPLETO DA CAVALINHA SELECIONADA */}
      {selectedGuideNode}

      {/* RANKING GERAL DAS SUAS CAVALINHAS */}
      {bestUmasRanking.length > 0 && (
        <SectionDrawer
          variant="panel"
          defaultOpen={false}
          title={`Ranking Geral das Suas Cavalinhas no Team Trials (${bestUmasRanking.length})`}
          subtitle="Todas as Umas do seu inventário ordenadas pelo potencial de pontos na Arena"
          summary={`${bestUmasRanking.length} Umas`}
          accentClass="text-sakura"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {bestUmasRanking.map((item, idx) => {
              const currentOverride = arenaStyleOverrides[item.umaInstance.umaId] || 'AUTO';
              const isSelected =
                selectedArenaSlot?.umaInstance.umaId === item.umaInstance.umaId;
              return (
                <div
                  key={item.umaInstance.umaId}
                  className={`p-3 rounded-control border space-y-2 transition-all ${
                    isSelected
                      ? 'bg-sakura-bg border-sakura'
                      : item.assignedSlot
                        ? 'bg-turf-bg border-turf hover:border-turf-solid'
                        : 'bg-subsurface border-line hover:border-line-strong'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setArenaSelectedUmaId(item.umaInstance.umaId);
                      arenaDetailRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }}
                    className="w-full text-left flex items-center justify-between gap-2.5 rounded-control cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-black text-ink-muted w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      <UmaAvatar
                        master={item.master}
                        size="xs"
                        starLevel={item.umaInstance.starUnlock}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-ink truncate">
                          {item.master.name}
                        </div>
                        <div className="text-2xs text-ink-secondary break-words">
                          {item.assignedSlot
                            ? `Escalado: ${item.assignedSlot.divisionLabel}`
                            : `Reserva · Melhor: ${item.bestDivision.label}`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-2xs font-black px-2 py-0.5 rounded-chip shrink-0 ${
                        item.assignedSlot
                          ? 'bg-surface text-turf border border-turf'
                          : 'bg-surface text-ink-secondary border border-line'
                      }`}
                    >
                      {item.suitability}%
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-line">
                    <span className="text-2xs text-ink-secondary font-bold shrink-0">
                      Posição:
                    </span>
                    <Select
                      value={currentOverride}
                      onChange={(e) => {
                        handleSetArenaUmaStyle(item.umaInstance.umaId, e.target.value);
                        setArenaSelectedUmaId(item.umaInstance.umaId);
                      }}
                      aria-label={`Posição de ${item.master.name}`}
                      className="px-2 py-1 text-2xs font-bold focus:border-sakura w-full max-w-[180px]"
                    >
                      <option value="AUTO">
                        Auto ({styleLabelMap[item.bestStyle] || item.bestStyle})
                      </option>
                      {styleOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label} (Apt {item.master?.styleAptitude?.[opt.id] || 'G'})
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionDrawer>
      )}
    </div>
  );
}
