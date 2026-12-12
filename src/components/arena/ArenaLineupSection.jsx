import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Plus, RotateCcw, Search, TrendingUp, X } from 'lucide-react';
import { UmaAvatar } from '../GameVisuals';
import { getAptitudeBadgeStyle } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Panel, Select } from '../ui';

const SWAP_FILTERS = [
  { id: 'ALL', label: 'Todas' },
  { id: 'RESERVE', label: 'Reservas' },
  { id: 'APT_A', label: 'Aptidão A+' },
];

const APT_SCORE = { S: 7, A: 6, B: 5, C: 4, D: 3, E: 2, F: 1, G: 0 };

export default function ArenaLineupSection({
  repo,
  engine,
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
  slotOverrides = {},
  handleSwapArenaSlotUma,
  handleResetArenaSlotOverride,
  bestUmasRanking,
  arenaDetailRef,
  selectedGuideNode,
}) {
  const [swapTarget, setSwapTarget] = useState(null); // { divisionKey, slotIndex, currentUmaId }
  const [swapSearch, setSwapSearch] = useState('');
  const [swapFilter, setSwapFilter] = useState('ALL');

  useEffect(() => {
    if (!swapTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSwapTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swapTarget]);

  const assignedMapByUmaId = useMemo(() => {
    const map = new Map();
    divisionSections.forEach((sec) => {
      const slots = arenaTeam?.divisions?.[sec.key] || [];
      slots.forEach((s) => {
        map.set(s.umaInstance.umaId, {
          divisionKey: sec.key,
          divisionTitle: sec.title,
          slotIndex: s.slotIndex,
        });
      });
    });
    return map;
  }, [divisionSections, arenaTeam]);

  const activeSwapDivision = useMemo(
    () => (swapTarget ? divisionSections.find((s) => s.key === swapTarget.divisionKey) || null : null),
    [swapTarget, divisionSections]
  );

  const swapCandidates = useMemo(() => {
    if (!swapTarget || !activeSwapDivision) return [];
    const q = swapSearch.trim().toLowerCase();

    return (ownedUmas || [])
      .map((umaInst) => {
        const master = repo.getUma(umaInst.umaId);
        if (!master) return null;
        const surfRank = master.surfaceAptitude?.[activeSwapDivision.surface] || 'G';
        const distRank = master.distanceAptitude?.[activeSwapDivision.distance] || 'G';
        const overrideStyle = arenaStyleOverrides[umaInst.umaId];
        const bestStyle =
          overrideStyle && overrideStyle !== 'AUTO'
            ? overrideStyle
            : Object.entries(master.styleAptitude || {}).sort(
                (a, b) => (APT_SCORE[b[1]] || 0) - (APT_SCORE[a[1]] || 0)
              )[0]?.[0] || 'PaceChaser';
        const suitability = engine?.calculateUmaSuitability
          ? Math.round(
              engine.calculateUmaSuitability(
                umaInst,
                activeSwapDivision.surface,
                activeSwapDivision.distance,
                bestStyle
              )
            )
          : Math.round(((APT_SCORE[surfRank] || 0) + (APT_SCORE[distRank] || 0)) * 7);
        const assigned = assignedMapByUmaId.get(umaInst.umaId) || null;
        const isCurrent = swapTarget.currentUmaId === umaInst.umaId;
        const isGoodApt = (APT_SCORE[surfRank] || 0) >= 6 && (APT_SCORE[distRank] || 0) >= 6;
        return {
          umaInst,
          master,
          surfRank,
          distRank,
          bestStyle,
          suitability,
          assigned,
          isCurrent,
          isGoodApt,
        };
      })
      .filter(Boolean)
      .filter((c) => {
        if (swapFilter === 'RESERVE' && c.assigned && !c.isCurrent) return false;
        if (swapFilter === 'APT_A' && !c.isGoodApt) return false;
        if (q && !c.master.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
        if (b.suitability !== a.suitability) return b.suitability - a.suitability;
        return a.master.name.localeCompare(b.master.name);
      });
  }, [
    swapTarget,
    activeSwapDivision,
    swapSearch,
    swapFilter,
    ownedUmas,
    repo,
    arenaStyleOverrides,
    engine,
    assignedMapByUmaId,
  ]);

  const topCandidateIds = useMemo(() => {
    const ranked = swapCandidates
      .filter((c) => !c.isCurrent && c.isGoodApt)
      .slice(0, 3);
    const map = new Map();
    ranked.forEach((c, idx) => map.set(c.umaInst.umaId, idx + 1));
    return map;
  }, [swapCandidates]);

  const openSwapForSlot = (divisionKey, slotIndex, currentUmaId = null) => {
    setSwapTarget({ divisionKey, slotIndex, currentUmaId });
    setSwapSearch('');
    setSwapFilter('ALL');
  };
  return (
    <div className="space-y-4">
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

      {/* POP-UP DE TROCA DE CAVALINHA POR DISTÂNCIA */}
      {swapTarget && activeSwapDivision && handleSwapArenaSlotUma && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Trocar Cavalinha — ${activeSwapDivision.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSwapTarget(null);
          }}
          className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50"
        >
          <div className="bg-raised border border-line border-t-4 border-t-turf-solid rounded-card max-w-4xl w-full max-h-[88dvh] flex flex-col overflow-hidden shadow-paper">
            <div className="p-3.5 sm:p-4 border-b border-line space-y-2.5 shrink-0">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="text-sm sm:text-base font-display font-extrabold text-ink flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4 text-turf shrink-0" />
                    <span>
                      {swapTarget.currentUmaId
                        ? `Trocar Cavalinha — ${activeSwapDivision.title} · Vaga #${swapTarget.slotIndex}`
                        : `Escalar Cavalinha — ${activeSwapDivision.title} · Vaga #${swapTarget.slotIndex}`}
                    </span>
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    Ordenado por afinidade com {activeSwapDivision.title} ({swapCandidates.length}{' '}
                    {swapCandidates.length === 1 ? 'cavalinha' : 'cavalinhas'}). Escolher uma
                    cavalinha já escalada faz permuta automática entre as duas vagas.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {slotOverrides[`${swapTarget.divisionKey}:${swapTarget.slotIndex}`] &&
                    handleResetArenaSlotOverride && (
                      <button
                        type="button"
                        onClick={() => {
                          handleResetArenaSlotOverride(swapTarget.divisionKey, swapTarget.slotIndex);
                          setSwapTarget(null);
                        }}
                        className="px-2.5 py-1.5 rounded-control bg-subsurface border border-line hover:border-sakura text-2xs font-bold text-ink-secondary hover:text-ink inline-flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar vaga</span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => setSwapTarget(null)}
                    aria-label="Fechar pop-up de troca de cavalinha"
                    title="Fechar (Esc)"
                    className="min-h-[36px] min-w-[36px] rounded-control bg-subsurface border border-line-strong hover:border-turf text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={swapSearch}
                    onChange={(e) => setSwapSearch(e.target.value)}
                    placeholder="Buscar cavalinha do inventário..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-control bg-subsurface border border-line text-xs text-ink placeholder:text-ink-muted focus:border-turf focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {SWAP_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSwapFilter(f.id)}
                      className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                        swapFilter === f.id
                          ? 'bg-turf-solid text-turf-on border-turf'
                          : 'bg-subsurface border-line text-ink-secondary hover:border-turf'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 overflow-y-auto flex-1">
              {swapCandidates.length === 0 ? (
                <div className="py-8 text-center text-xs text-ink-muted">
                  Nenhuma cavalinha encontrada com este filtro.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {swapCandidates.map((cand) => {
                    const topRank = topCandidateIds.get(cand.umaInst.umaId) || 0;
                    const isBestPick = topRank === 1;
                    const isTopRecommended = topRank > 1;
                    return (
                      <div
                        key={cand.umaInst.umaId}
                        className={`rounded-card border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                          cand.isCurrent
                            ? 'border-sky bg-surface'
                            : isBestPick
                              ? 'border-gold-solid bg-gold-bg/25 shadow-paper'
                              : isTopRecommended
                                ? 'border-turf/70 bg-turf-bg/20'
                                : 'border-line bg-subsurface hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <UmaAvatar
                            master={cand.master}
                            size="xs"
                            starLevel={cand.umaInst.starUnlock}
                            potentialLevel={cand.umaInst.potentialLevel}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="text-xs font-extrabold text-ink truncate"
                                title={cand.master.name}
                              >
                                {cand.master.name}
                              </span>
                              {isBestPick && (
                                <span className="px-1.5 py-0.5 rounded-chip bg-gold-solid text-gold-on text-2xs font-black whitespace-nowrap shrink-0">
                                  ★ Melhor
                                </span>
                              )}
                              {isTopRecommended && (
                                <span className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/40 text-2xs font-extrabold whitespace-nowrap shrink-0">
                                  Top #{topRank}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-2xs">
                              <span
                                className={`px-1.5 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                  cand.surfRank
                                )}`}
                              >
                                {activeSwapDivision.surface} {cand.surfRank}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                  cand.distRank
                                )}`}
                              >
                                {activeSwapDivision.distance} {cand.distRank}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf font-extrabold tabular-nums leading-none">
                                Afinidade {cand.suitability}%
                              </span>
                            </div>
                            <div className="text-2xs text-ink-muted truncate">
                              {cand.isCurrent
                                ? 'Escalado nesta vaga'
                                : cand.assigned
                                  ? `Em ${cand.assigned.divisionTitle} (#${cand.assigned.slotIndex})`
                                  : 'Reserva disponível'}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {cand.isCurrent ? (
                            <span className="px-2.5 py-1 rounded-pill border border-sky bg-sky-bg text-2xs font-extrabold text-sky whitespace-nowrap">
                              Atual
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                handleSwapArenaSlotUma(
                                  swapTarget.divisionKey,
                                  swapTarget.slotIndex,
                                  cand.umaInst.umaId
                                );
                                setSwapTarget(null);
                              }}
                              className={`px-3 py-1 rounded-pill text-2xs font-extrabold transition-opacity hover:opacity-90 whitespace-nowrap ${
                                cand.assigned
                                  ? 'bg-gold-solid text-gold-on'
                                  : 'bg-turf-solid text-turf-on'
                              }`}
                              title={
                                cand.assigned
                                  ? `Permutar com ${cand.assigned.divisionTitle} #${cand.assigned.slotIndex}`
                                  : `Escalar em ${activeSwapDivision.title} #${swapTarget.slotIndex}`
                              }
                            >
                              {cand.assigned ? 'Permutar' : 'Usar'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5 DIVISÕES DE PISTA */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {divisionSections.map((sec) => {
          const slots = arenaTeam?.divisions?.[sec.key] || [];
          return (
            <Panel key={sec.key} accent={sec.accent} className="overflow-hidden flex flex-col">
              <div className="bg-subsurface border-b border-line text-ink px-3 py-2 flex justify-between items-center">
                <h3 className="font-extrabold text-xs sm:text-sm">{sec.title}</h3>
                <span className="text-2xs bg-surface border border-line text-ink-secondary px-2 py-0.5 rounded-chip font-bold">
                  {slots.length}/3 Vagas
                </span>
              </div>

              <div className="p-2.5 space-y-2 flex-1">
                {slots.length === 0 ? (
                  <Panel variant="subpanel" className="text-xs text-ink-muted py-4 text-center">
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
                        className={`w-full text-left p-2.5 rounded-control border transition-all space-y-1.5 ${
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
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-2xs font-black text-ink-muted w-4 shrink-0">
                              #{slot.slotIndex}
                            </span>
                            <UmaAvatar
                              master={master}
                              size="xs"
                              starLevel={slot.umaInstance.starUnlock}
                              potentialLevel={slot.umaInstance.potentialLevel}
                            />
                            <div className="min-w-0">
                              <div
                                title={master?.name || slot.umaInstance.umaId}
                                className="font-extrabold text-xs sm:text-sm text-ink truncate leading-tight"
                              >
                                {master?.name || slot.umaInstance.umaId}
                              </div>
                              <div className="text-2xs flex flex-wrap items-center gap-1 mt-0.5">
                                <span className="font-bold px-1.5 py-0.5 rounded-chip border bg-surface border-line text-ink-secondary leading-none">
                                  {styleLabelMap[slot.assignedStyle] || slot.assignedStyle}
                                </span>
                                {slot.isStyleOverridden && (
                                  <span className="font-black px-1.5 py-0.5 rounded-chip bg-sakura-solid text-sakura-on leading-none">
                                    Manual
                                  </span>
                                )}
                                <span className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf font-extrabold whitespace-nowrap leading-none">
                                  Afinidade {slot.suitabilityScore}%
                                </span>
                                <span
                                  className={`px-1 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                    slot.surfaceRank
                                  )}`}
                                >
                                  {slot.surface} {slot.surfaceRank}
                                </span>
                                <span
                                  className={`px-1 py-0.5 rounded-chip border font-bold leading-none ${getAptitudeBadgeStyle(
                                    slot.distanceRank
                                  )}`}
                                >
                                  {slot.distance} {slot.distanceRank}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-gold-text tabular-nums leading-tight">
                              {slot.estimatedScore.toLocaleString()}
                            </div>
                            <div className="text-2xs text-ink-muted font-semibold tabular-nums leading-tight">
                              Deck {slot.deckScore}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-line">
                          <span className="text-2xs font-bold text-ink-secondary shrink-0">
                            Posição:
                          </span>
                          <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                            <Select
                              value={currentOverride}
                              onChange={(e) => {
                                handleSetArenaUmaStyle(slot.umaInstance.umaId, e.target.value);
                                setArenaSelectedUmaId(slot.umaInstance.umaId);
                              }}
                              aria-label={`Posição de ${master?.name || slot.umaInstance.umaId}`}
                              className="px-2 py-0.5 text-2xs font-bold focus:border-sakura flex-1 min-w-0 max-w-[165px] truncate whitespace-nowrap"
                            >
                              <option value="AUTO">Auto (Ideal)</option>
                              {styleOptions.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label} ({master?.styleAptitude?.[opt.id] || 'G'})
                                </option>
                              ))}
                            </Select>

                            {handleSwapArenaSlotUma && (
                              <button
                                type="button"
                                onClick={() =>
                                  openSwapForSlot(sec.key, slot.slotIndex, slot.umaInstance.umaId)
                                }
                                aria-label={`Trocar cavalinha da vaga #${slot.slotIndex} de ${sec.title}`}
                                className={`px-2 py-1 rounded-control border text-2xs font-extrabold inline-flex items-center gap-1 transition-colors shrink-0 ${
                                  swapTarget?.divisionKey === sec.key &&
                                  swapTarget?.slotIndex === slot.slotIndex
                                    ? 'bg-turf-solid text-turf-on border-turf'
                                    : 'bg-surface border-line-strong text-ink-secondary hover:border-turf hover:text-ink'
                                }`}
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                <span>Trocar</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {(ownedCardThumbs.length > 0 || topSkills.length > 0) && (
                          <div className="pt-1 border-t border-line space-y-0.5">
                            {ownedCardThumbs.length > 0 && (
                              <div
                                className="text-2xs text-sky font-semibold truncate"
                                title={ownedCardThumbs
                                  .map((c) => repo.getSupportCard(c.cardId)?.name)
                                  .filter(Boolean)
                                  .join(', ')}
                              >
                                Cartas:{' '}
                                {ownedCardThumbs
                                  .map((c) => repo.getSupportCard(c.cardId)?.name)
                                  .filter(Boolean)
                                  .join(', ')}
                              </div>
                            )}
                            {topSkills.length > 0 && (
                              <div
                                className="text-2xs text-gold-text font-semibold truncate"
                                title={topSkills.map((sk) => sk.skillName).join(' · ')}
                              >
                                Skills: {topSkills.map((sk) => sk.skillName).join(' · ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {handleSwapArenaSlotUma && slots.length < 3 && (ownedUmas || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => openSwapForSlot(sec.key, slots.length + 1, null)}
                    className="w-full py-2 px-3 rounded-control border border-dashed border-line-strong bg-subsurface/60 hover:border-turf hover:bg-surface text-2xs font-extrabold text-ink-secondary hover:text-turf inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Escalar cavalinha (Vaga #{slots.length + 1})</span>
                  </button>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {bestUmasRanking.map((item, idx) => {
              const currentOverride = arenaStyleOverrides[item.umaInstance.umaId] || 'AUTO';
              const isSelected =
                selectedArenaSlot?.umaInstance.umaId === item.umaInstance.umaId;
              return (
                <div
                  key={item.umaInstance.umaId}
                  className={`p-2.5 rounded-control border space-y-1.5 transition-all ${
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
