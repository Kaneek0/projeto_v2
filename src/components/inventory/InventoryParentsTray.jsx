import React from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  X,
  Search,
  ChevronDown,
  Check,
  LayoutGrid,
  List,
} from 'lucide-react';
import { UmaAvatar, ParentLineageIcon } from '../GameVisuals';
import { Button, Input, Panel, SakuraPetals, Select } from '../ui';
import {
  computeParentLineageSummary,
  getWhiteSparkName,
  getWhiteSparkStars,
} from '../../engine/UmaMoeParentHelper';

const PINK_APTITUDE_LABELS = {
  Turf: 'Turf',
  Dirt: 'Dirt',
  Sprint: 'Sprint',
  Mile: 'Mile',
  Medium: 'Medium',
  Long: 'Long',
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

const BLUE_SPARK_BADGE_MAP = {
  Speed: 'bg-stat-speed-bg border-sky text-stat-speed-text',
  Stamina: 'bg-stat-stamina-bg border-stat-stamina-text/40 text-stat-stamina-text',
  Power: 'bg-stat-power-bg border-gold-solid text-stat-power-text',
  Guts: 'bg-stat-guts-bg border-sakura text-stat-guts-text',
  Wisdom: 'bg-stat-wit-bg border-turf text-stat-wit-text',
};

export default function InventoryParentsTray({
  repo,
  ownedParents,
  filteredOwnedParents,
  normalizedParentSearch,
  inventoryParentSearch,
  setInventoryParentSearch,
  inventoryParentBlueFilter,
  setInventoryParentBlueFilter,
  inventoryParentSourceFilter,
  setInventoryParentSourceFilter,
  isParentsTrayOpen,
  setIsParentsTrayOpen,
  parentsTrayCompact,
  setParentsTrayCompact,
  selectedDeleteParentIds,
  setSelectedDeleteParentIds,
  selectedParentSet,
  toggleDeleteParentSelection,
  handleBulkDeleteParents,
  handleRemoveParent,
  openAddParentModal,
  openEditParentModal,
}) {
  return (
    <Panel accent="group" className="overflow-hidden">
      <div className="px-3 py-3 sm:px-5 sm:py-4 flex flex-wrap justify-between items-center gap-3 bg-surface">
        <button
          type="button"
          aria-expanded={isParentsTrayOpen}
          onClick={() => setIsParentsTrayOpen((prev) => !prev)}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="p-1.5 rounded-control bg-subsurface border border-line text-stat-group-text group-hover:border-stat-group-text transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isParentsTrayOpen ? '' : '-rotate-90'
              }`}
            />
          </span>
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2.5 text-stat-group-text">
            <span className="w-8 h-8 rounded-control bg-stat-group-bg border border-stat-group-text/40 flex items-center justify-center shrink-0">
              <ParentLineageIcon className="w-5 h-5 text-stat-group-text" />
            </span>
            <span className="flex items-center gap-2">
              <span>Parentes</span>
              <span className="px-2 py-0.5 rounded-pill bg-subsurface border border-line font-mono text-xs font-extrabold text-ink-secondary tabular-nums">
                {normalizedParentSearch ||
                inventoryParentBlueFilter !== 'ALL' ||
                inventoryParentSourceFilter !== 'ALL'
                  ? `${filteredOwnedParents.length}/${ownedParents.length}`
                  : ownedParents.length}
              </span>
            </span>
          </h3>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={openAddParentModal}
            className="px-3 py-1.5 rounded-control bg-stat-group-bg border border-stat-group-text/50 hover:border-stat-group-text hover:opacity-90 text-xs font-bold text-stat-group-text flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Parente
          </button>
          {isParentsTrayOpen && ownedParents.length > 0 && (
            <button
              type="button"
              aria-pressed={parentsTrayCompact}
              onClick={() => setParentsTrayCompact((prev) => !prev)}
              title={parentsTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'}
              className={`px-3 py-1.5 rounded-control border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                parentsTrayCompact
                  ? 'bg-stat-group-bg border-stat-group-text text-stat-group-text'
                  : 'bg-surface border-line-strong text-ink-secondary hover:border-stat-group-text hover:text-stat-group-text'
              }`}
            >
              {parentsTrayCompact ? (
                <>
                  <List className="w-3.5 h-3.5" /> Detalhada
                </>
              ) : (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" /> Compacta
                </>
              )}
            </button>
          )}
          <Button
            type="button"
            variant="tertiary"
            size="xs"
            aria-expanded={isParentsTrayOpen}
            aria-label={`${isParentsTrayOpen ? 'Recolher' : 'Abrir'} bandeja de Parentes`}
            onClick={() => setIsParentsTrayOpen((prev) => !prev)}
          >
            {isParentsTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
          </Button>
        </div>
      </div>

      {!isParentsTrayOpen ? (
        <button
          type="button"
          onClick={() => setIsParentsTrayOpen(true)}
          className="w-full px-3 pb-3 pt-2 sm:px-5 sm:pb-4 border-t border-line flex items-center justify-between gap-3 text-left hover:bg-surface-hover transition-colors"
        >
          <div className="flex items-center gap-2 overflow-hidden min-w-0 flex-1">
            {ownedParents.slice(0, 10).map((p, idx) => {
              const m = repo.getUma(p.umaId);
              return (
                <div key={p.id} className={idx >= 3 ? 'hidden sm:block shrink-0' : 'shrink-0'}>
                  <UmaAvatar master={m} size="xs" />
                </div>
              );
            })}
            {ownedParents.length > 3 && (
              <span className="inline-flex sm:hidden px-2 py-1 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-xs font-bold text-stat-group-text shrink-0 whitespace-nowrap">
                +{ownedParents.length - 3}
              </span>
            )}
            {ownedParents.length > 10 && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-xs font-bold text-stat-group-text shrink-0 whitespace-nowrap">
                +{ownedParents.length - 10}
              </span>
            )}
            {ownedParents.length === 0 && (
              <span className="text-xs text-ink-muted">
                Nenhuma cavalinha de parente cadastrada.
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-ink-secondary shrink-0">
            Clique para expandir
          </span>
        </button>
      ) : (
        <div className="px-3 pb-3 pt-3 sm:px-5 sm:pb-5 border-t border-line space-y-4">
          <div className="flex flex-wrap items-center gap-2 p-2 rounded-control bg-subsurface/60 border border-line">
            <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5 pointer-events-none" />
              <Input
                type="text"
                value={inventoryParentSearch}
                onChange={(e) => setInventoryParentSearch(e.target.value)}
                placeholder="Buscar parente, spark azul, pink, white ou nota..."
                className="bg-surface pl-8 pr-7 py-1.5 text-xs focus:border-stat-group-text"
              />
              {inventoryParentSearch && (
                <button
                  type="button"
                  onClick={() => setInventoryParentSearch('')}
                  aria-label="Limpar busca de parentes"
                  className="absolute right-2 top-2 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <Select
              value={inventoryParentBlueFilter}
              onChange={(e) => setInventoryParentBlueFilter(e.target.value)}
              aria-label="Filtrar parentes por Blue Spark"
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-stat-group-text"
            >
              <option value="ALL">Todos Blue Sparks</option>
              {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'].map((stat) => (
                <option key={stat} value={stat}>
                  {stat === 'Wisdom' ? 'Wit' : stat}
                </option>
              ))}
            </Select>

            <Select
              value={inventoryParentSourceFilter}
              onChange={(e) => setInventoryParentSourceFilter(e.target.value)}
              aria-label="Filtrar parentes por origem"
              className="w-auto bg-surface px-2.5 py-1.5 text-xs font-bold focus:border-stat-group-text"
            >
              <option value="ALL">Todas Origens</option>
              <option value="owned">Meu Legado</option>
              <option value="friend">Empréstimo (Friend)</option>
            </Select>

            {filteredOwnedParents.length > 0 &&
              (() => {
                const allVisibleSelected = filteredOwnedParents.every((p) =>
                  selectedParentSet.has(p.id)
                );
                return (
                  <button
                    type="button"
                    aria-pressed={allVisibleSelected}
                    onClick={() => {
                      if (allVisibleSelected) {
                        const visibleSet = new Set(filteredOwnedParents.map((p) => p.id));
                        setSelectedDeleteParentIds((prev) =>
                          prev.filter((id) => !visibleSet.has(id))
                        );
                      } else {
                        setSelectedDeleteParentIds((prev) =>
                          Array.from(
                            new Set([...prev, ...filteredOwnedParents.map((p) => p.id)])
                          )
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-control border text-xs font-bold transition-colors ${
                      allVisibleSelected
                        ? 'bg-stat-group-bg border-stat-group-text text-stat-group-text'
                        : 'bg-subsurface border-line-strong text-ink-secondary hover:border-stat-group-text'
                    }`}
                  >
                    {allVisibleSelected
                      ? 'Desmarcar visíveis'
                      : `Selecionar visíveis (${filteredOwnedParents.length})`}
                  </button>
                );
              })()}
          </div>

          {selectedDeleteParentIds.length > 0 && (
            <div className="bg-stat-group-bg border border-stat-group-text rounded-control px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-stat-group-text">
                {selectedDeleteParentIds.length}{' '}
                {selectedDeleteParentIds.length === 1
                  ? 'parente selecionado'
                  : 'parentes selecionados'}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setSelectedDeleteParentIds([])}
                >
                  Limpar seleção
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={handleBulkDeleteParents}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteParentIds.length}
                </Button>
              </div>
            </div>
          )}

          {filteredOwnedParents.length === 0 ? (
            <Panel
              variant="subpanel"
              className="relative overflow-hidden py-8 px-4 text-center space-y-3"
            >
              <SakuraPetals />
              <p className="relative z-10 text-xs font-semibold text-ink-secondary max-w-lg mx-auto leading-relaxed">
                {ownedParents.length === 0
                  ? 'Seu pátio de legados ainda está livre. Cadastre Parentes próprios ou de empréstimo com Blue, Pink e White Sparks para priorizá-los no Simulador e no Team Trials.'
                  : 'Nenhum parente encontrado para este filtro.'}
              </p>
              {ownedParents.length === 0 ? (
                <div className="relative z-10">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="sm"
                    onClick={openAddParentModal}
                    className="bg-stat-group-bg text-stat-group-text border-stat-group-text/70 border-b-stat-group-text hover:opacity-90"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Parente
                  </Button>
                </div>
              ) : (
                (inventoryParentSearch ||
                  inventoryParentBlueFilter !== 'ALL' ||
                  inventoryParentSourceFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInventoryParentSearch('');
                      setInventoryParentBlueFilter('ALL');
                      setInventoryParentSourceFilter('ALL');
                    }}
                    className="relative z-10 min-h-[40px] sm:min-h-0 px-3 text-xs font-bold text-stat-group-text hover:underline"
                  >
                    Limpar filtros
                  </button>
                )
              )}
            </Panel>
          ) : (
            <div>
              {parentsTrayCompact ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {filteredOwnedParents.map((p) => {
                    const master = repo.getUma(p.umaId);
                    const lineage = computeParentLineageSummary(p);
                    const isSelected = selectedParentSet.has(p.id);
                    const blueClass =
                      BLUE_SPARK_BADGE_MAP[lineage.primaryBlueStat] ||
                      'bg-sky-bg border-sky-solid/40 text-sky';
                    const pinkSummary = Object.entries(lineage.pinkBreakdown || {})
                      .sort((a, b) => b[1] - a[1])
                      .map(([k, v]) => `${v}★ ${PINK_APTITUDE_LABELS[k] || k}`)
                      .join(' + ');
                    const whiteCount = Array.isArray(p.whiteSparks) ? p.whiteSparks.length : 0;
                    return (
                      <div
                        key={p.id}
                        className={`border p-2.5 rounded-card flex flex-col gap-2 h-full transition-colors ${
                          isSelected
                            ? 'border-sakura ring-1 ring-sakura-solid/40 bg-sakura-bg'
                            : 'bg-subsurface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Selecionar parente ${master?.name || p.umaId}`}
                            onClick={() => toggleDeleteParentSelection(p.id)}
                            title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                            className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-sakura-solid border-sakura-solid text-sakura-on'
                                : 'bg-surface border-line-strong text-transparent hover:border-stat-group-text'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <UmaAvatar master={master} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <div
                                title={master?.name || p.umaId}
                                className="font-bold text-ink text-xs line-clamp-2 leading-tight"
                              >
                                {master?.name || p.umaId}
                              </div>
                              <span
                                className={`text-2xs px-1.5 py-0.5 rounded-chip font-extrabold shrink-0 ${
                                  p.source === 'friend'
                                    ? 'bg-stat-group-bg text-stat-group-text'
                                    : 'bg-turf-bg text-turf'
                                }`}
                              >
                                {p.source === 'friend' ? 'Friend' : 'Meu'}
                              </span>
                            </div>
                            {master?.title && (
                              <div className="text-2xs text-sakura font-semibold truncate">
                                [{master.title}]
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`text-2xs px-1.5 py-0.5 rounded-chip border font-extrabold ${blueClass}`}
                          >
                            {lineage.blueSummaryLabel}
                          </span>
                          <span className="text-2xs px-1.5 py-0.5 rounded-chip border bg-sakura-bg border-sakura text-sakura font-extrabold">
                            {pinkSummary}
                          </span>
                          <span className="text-2xs px-1.5 py-0.5 rounded-chip border bg-gold-bg border-gold-solid text-gold-text font-bold">
                            {p.uniqueStars || 3}★ Unique
                          </span>
                          {whiteCount > 0 && (
                            <span className="text-2xs px-1.5 py-0.5 rounded-chip border bg-surface border-line text-ink-secondary font-bold">
                              {whiteCount} White
                            </span>
                          )}
                        </div>

                        {lineage.activeGrandparents.length > 0 && (
                          <div className="text-2xs text-ink-secondary bg-surface border border-line rounded-control px-2 py-1 line-clamp-2 break-words">
                            Avós:{' '}
                            {lineage.activeGrandparents
                              .map((gp) => {
                                const gm = repo.getUma(gp.umaId);
                                return `${gm?.name || gp.umaId} (${gp.blueStars}★ ${gp.blueStat === 'Wisdom' ? 'Wit' : gp.blueStat})`;
                              })
                              .join(' · ')}
                          </div>
                        )}

                        <div className="flex justify-end gap-1.5 pt-1.5 mt-auto border-t border-line">
                          <button
                            type="button"
                            onClick={() => openEditParentModal(p)}
                            className="p-1.5 bg-surface border border-line hover:border-stat-group-text rounded-control text-ink-secondary"
                            title="Editar Parente"
                            aria-label={`Editar parente ${master?.name || p.umaId}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveParent(p.id)}
                            className="p-1.5 bg-surface border border-sakura hover:bg-sakura-bg text-sakura rounded-control"
                            title="Remover"
                            aria-label={`Remover parente ${master?.name || p.umaId}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredOwnedParents.map((p) => {
                    const master = repo.getUma(p.umaId);
                    const lineage = computeParentLineageSummary(p);
                    const isSelected = selectedParentSet.has(p.id);
                    const blueClass =
                      BLUE_SPARK_BADGE_MAP[lineage.primaryBlueStat] ||
                      'bg-sky-bg border-sky-solid/40 text-sky';
                    const pinkSummary = Object.entries(lineage.pinkBreakdown || {})
                      .sort((a, b) => b[1] - a[1])
                      .map(([k, v]) => `${v}★ ${PINK_APTITUDE_LABELS[k] || k}`)
                      .join(' + ');
                    const whiteList = Array.isArray(p.whiteSparks) ? p.whiteSparks : [];
                    return (
                      <div
                        key={p.id}
                        className={`border p-4 rounded-card flex flex-col gap-3 h-full transition-colors ${
                          isSelected
                            ? 'border-sakura ring-1 ring-sakura-solid/40 bg-sakura-bg'
                            : 'bg-surface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Selecionar parente ${master?.name || p.umaId}`}
                              onClick={() => toggleDeleteParentSelection(p.id)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                              className={`w-5 h-5 rounded-chip flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-sakura-solid border-sakura-solid text-sakura-on'
                                  : 'bg-subsurface border-line-strong text-transparent hover:border-stat-group-text'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <span
                              className={`text-2xs px-2 py-0.5 rounded-chip border font-extrabold shrink-0 ${
                                p.source === 'friend'
                                  ? 'bg-stat-group-bg border-stat-group-text/40 text-stat-group-text'
                                  : 'bg-turf-bg border-turf text-turf'
                              }`}
                            >
                              {p.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}
                            </span>
                          </div>

                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditParentModal(p)}
                              title="Editar Sparks, Legacy Origin e Nota"
                              aria-label={`Editar parente ${master?.name || p.umaId}`}
                              className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 bg-subsurface border border-line-strong hover:border-stat-group-text rounded-control text-ink-secondary inline-flex items-center justify-center"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveParent(p.id)}
                              title="Remover"
                              aria-label={`Remover parente ${master?.name || p.umaId}`}
                              className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1.5 bg-subsurface border border-sakura/35 hover:bg-sakura-bg text-sakura rounded-control inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 min-w-0">
                          <UmaAvatar master={master} size="md" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <h4
                              title={master?.name || p.umaId}
                              className="font-extrabold text-ink text-sm truncate leading-snug"
                            >
                              {master?.name || p.umaId}
                            </h4>
                            {master?.title && (
                              <div className="text-2xs text-sakura font-semibold truncate">
                                [{master.title}]
                              </div>
                            )}
                            {master?.uniqueSkillName && (
                              <div className="text-2xs text-ink-secondary truncate">
                                Ult: <strong className="text-ink">{master.uniqueSkillName}</strong>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`text-2xs px-2 py-0.5 rounded-control border font-extrabold ${blueClass}`}
                          >
                            {lineage.blueSummaryLabel}
                          </span>
                          <span className="text-2xs px-2 py-0.5 rounded-control border bg-sakura-bg border-sakura text-sakura font-extrabold">
                            {pinkSummary}
                          </span>
                          <span className="text-2xs px-2 py-0.5 rounded-control border bg-gold-bg border-gold-solid text-gold-text font-bold">
                            {p.uniqueStars || 3}★ Unique
                          </span>
                        </div>

                        {lineage.activeGrandparents.length > 0 && (
                          <div className="bg-subsurface border border-line rounded-control p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-2xs font-black uppercase tracking-wide text-stat-group-text">
                              <span>Legacy Origin (Avós)</span>
                              <span className="normal-case font-bold text-ink-secondary">
                                Parente: {lineage.ownBlueStars}★ {lineage.ownBlueStat === 'Wisdom' ? 'Wit' : lineage.ownBlueStat} · {lineage.ownPinkStars}★{' '}
                                {PINK_APTITUDE_LABELS[lineage.ownPinkAptitude] || lineage.ownPinkAptitude}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {lineage.activeGrandparents.map((gp, gpIdx) => {
                                const gpMaster = repo.getUma(gp.umaId);
                                const gpPink = PINK_APTITUDE_LABELS[gp.pinkAptitude] || gp.pinkAptitude;
                                const gpWhites = Array.isArray(gp.whiteSparks) ? gp.whiteSparks : [];
                                return (
                                  <div
                                    key={`${gp.umaId}-${gpIdx}`}
                                    className="bg-surface border border-line rounded-control px-2 py-1.5 space-y-1 min-w-0"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <UmaAvatar master={gpMaster} size="xs" />
                                      <div className="min-w-0 flex-1">
                                        <div className="text-2xs font-bold text-ink truncate">
                                          {gpMaster?.name || gp.umaId}
                                        </div>
                                        <div className="text-2xs text-ink-secondary break-words">
                                          {gp.blueStars}★ {gp.blueStat === 'Wisdom' ? 'Wit' : gp.blueStat} · {gp.pinkStars}★ {gpPink} ·{' '}
                                          {gp.uniqueStars || 3}★ Unique
                                        </div>
                                      </div>
                                    </div>
                                    {gpWhites.length > 0 && (
                                      <div className="flex flex-wrap gap-1 pt-0.5 border-t border-line">
                                        {gpWhites.map((gws) => {
                                          const gName = getWhiteSparkName(gws);
                                          const gStars = getWhiteSparkStars(gws);
                                          if (!gName) return null;
                                          return (
                                            <span
                                              key={gName}
                                              className="text-2xs px-1.5 py-0.5 rounded-chip bg-subsurface border border-line text-ink-secondary font-semibold"
                                            >
                                              <strong className="text-gold-text">
                                                {gStars}★
                                              </strong>{' '}
                                              {gName}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {(lineage.whiteBreakdown.length > 0 || whiteList.length > 0) && (
                          <div className="space-y-1 pt-0.5">
                            {lineage.activeGrandparents.length > 0 && (
                              <div className="text-2xs font-bold text-ink-secondary">
                                Sparks Cinzas da Linhagem (Pai + Avós):
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1">
                              {(lineage.whiteBreakdown.length > 0
                                ? lineage.whiteBreakdown
                                : whiteList.map((ws) => ({
                                    name: getWhiteSparkName(ws),
                                    totalStars: getWhiteSparkStars(ws),
                                    ownStars: 0,
                                    gp1Stars: 0,
                                    gp2Stars: 0,
                                  }))
                              ).map((wb) => {
                                if (!wb.name) return null;
                                const parts = [];
                                if (wb.ownStars > 0) parts.push(`${wb.ownStars}★ Pai`);
                                if (wb.gp1Stars > 0) parts.push(`${wb.gp1Stars}★ Avô 1`);
                                if (wb.gp2Stars > 0) parts.push(`${wb.gp2Stars}★ Avô 2`);
                                return (
                                  <span
                                    key={wb.name}
                                    title={parts.length > 0 ? parts.join(' + ') : undefined}
                                    className="text-2xs px-2 py-0.5 rounded-chip bg-subsurface border border-line text-ink-secondary font-semibold"
                                  >
                                    <strong className="text-gold-text">
                                      {wb.totalStars}★
                                    </strong>{' '}
                                    {wb.name}
                                    {parts.length > 1 && (
                                      <span className="text-2xs text-ink-muted ml-1">
                                        ({parts.join('+')})
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {p.note && (
                          <div className="text-2xs text-ink-secondary bg-subsurface border border-line rounded-control px-2.5 py-1.5 break-words">
                            {p.note}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
