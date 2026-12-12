import React, { useState } from 'react';
import { Zap, Search, Sparkles, Trophy } from 'lucide-react';
import { getRarityBadgeClass } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Button, Input, Panel, Select, formatSkillRoleLabel } from '../ui';
import { tierStyle } from './compareStyles';
import GametoraSkillDetails from './GametoraSkillDetails';

const SKILLS_PAGE_SIZE = 24;
const TIER_ORDER = ['SS', 'S+', 'S', 'A+', 'A', 'B'];

export default function MetaSkillsPanel({
  compareMetaSkills,
  compareTwoSkills,
  ownedCardIdSet,
  allMasterCards,
  compareDistance,
  compareStyle,
  metaRarityFilter,
  setMetaRarityFilter,
  metaRoleFilter,
  setMetaRoleFilter,
  metaSkillSearch,
  setMetaSkillSearch,
  compareSkillA,
  setCompareSkillA,
  compareSkillB,
  setCompareSkillB,
  setCompareMode,
  viewMode = 'skills',
}) {
  const [visibleLimit, setVisibleLimit] = useState(SKILLS_PAGE_SIZE);
  const [onlyOwnedSources, setOnlyOwnedSources] = useState(false);

  const metaSkillsList = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: compareDistance,
    style: compareStyle,
    rarityFilter: metaRarityFilter,
    roleFilter: metaRoleFilter,
  });

  const normalizedMetaSearch = metaSkillSearch.trim().toLowerCase();
  const filteredMetaSkills = metaSkillsList.filter((s) => {
    if (onlyOwnedSources && !(s.ownedSourcesCount > 0)) return false;
    if (!normalizedMetaSearch) return true;
    return (
      s.skillName.toLowerCase().includes(normalizedMetaSearch) ||
      s.role.toLowerCase().includes(normalizedMetaSearch) ||
      formatSkillRoleLabel(s.role).toLowerCase().includes(normalizedMetaSearch) ||
      (s.baseSkillName || '').toLowerCase().includes(normalizedMetaSearch) ||
      (s.evoUmas || []).some((uName) => uName.toLowerCase().includes(normalizedMetaSearch)) ||
      s.cards.some((c) => c.name.toLowerCase().includes(normalizedMetaSearch))
    );
  });

  const allMetaSkillNames = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: 'ALL',
    style: 'ALL',
    rarityFilter: 'ALL',
    roleFilter: 'ALL',
  }).map((s) => s.skillName);

  const skillDuel =
    viewMode === 'skills'
      ? compareTwoSkills(compareSkillA, compareSkillB, {
          distance: compareDistance,
          style: compareStyle,
          allCards: allMasterCards,
        })
      : null;

  const renderFilterToolbar = () => (
    <div className="flex flex-wrap items-center gap-2 p-2 rounded-control bg-subsurface/60 border border-line">
      <div className="relative w-full sm:w-56">
        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2 pointer-events-none" />
        <Input
          type="text"
          value={metaSkillSearch}
          onChange={(e) => {
            setMetaSkillSearch(e.target.value);
            setVisibleLimit(SKILLS_PAGE_SIZE);
          }}
          placeholder="Buscar skill, Uma ou carta..."
          className="w-full bg-surface pl-8 pr-3 py-1.5 text-xs"
        />
      </div>

      <button
        type="button"
        aria-pressed={onlyOwnedSources}
        onClick={() => {
          setOnlyOwnedSources((prev) => !prev);
          setVisibleLimit(SKILLS_PAGE_SIZE);
        }}
        className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border transition-colors ${
          onlyOwnedSources
            ? 'bg-turf-solid text-turf-on border-turf shadow-paper'
            : 'bg-surface text-ink-secondary border-line hover:border-turf'
        }`}
      >
        Somente Minhas
      </button>

      {['ALL', 'EVOLVED', 'SSR', 'SR', 'R'].map((rar) => (
        <button
          key={rar}
          type="button"
          aria-pressed={metaRarityFilter === rar}
          onClick={() => {
            setMetaRarityFilter(rar);
            setVisibleLimit(SKILLS_PAGE_SIZE);
          }}
          className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border transition-colors ${
            metaRarityFilter === rar
              ? rar === 'EVOLVED'
                ? 'bg-sakura-solid text-sakura-on border-sakura'
                : 'bg-sky-solid text-sky-on border-sky'
              : 'bg-surface text-ink-secondary border-line hover:border-line-strong'
          }`}
        >
          {rar === 'ALL'
            ? 'Todas Raridades'
            : rar === 'EVOLVED'
              ? 'Evolved (Pink)'
              : rar}
        </button>
      ))}

      <Select
        aria-label="Filtrar skills do meta por categoria"
        value={metaRoleFilter}
        onChange={(e) => {
          setMetaRoleFilter(e.target.value);
          setVisibleLimit(SKILLS_PAGE_SIZE);
        }}
        className="w-auto bg-surface px-2.5 py-1.5 text-2xs font-bold"
      >
        <option value="ALL">Todas Categorias</option>
        <option value="Velocidade">Velocidade (Speed)</option>
        <option value="Aceleração">Aceleração (Accel)</option>
        <option value="Recuperação">Recuperação (Recovery)</option>
        <option value="Largada / Posição">Largada / Posição</option>
        <option value="Passiva (Verde)">Passiva (Verde)</option>
        <option value="Tática / Debuff">Tática / Debuff</option>
      </Select>
    </div>
  );

  if (viewMode === 'tierlist') {
    const groupedByTier = TIER_ORDER.map((tier) => ({
      tier,
      items: filteredMetaSkills.filter((sk) => sk.tier === tier),
    })).filter((g) => g.items.length > 0);

    return (
      <div className="space-y-5">
        <Panel accent="gold" className="p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink flex items-center gap-2">
                <Trophy className="w-4 h-4 text-gold-text shrink-0" />
                <span>Tier List de Skills do Meta ({filteredMetaSkills.length})</span>
              </h3>
              <p className="text-xs text-ink-secondary">
                Classificação de SS até B ajustada à distância e estratégia selecionadas. Clique em
                qualquer skill para abrir a ficha completa no Comparador de Skills.
              </p>
            </div>
          </div>

          {renderFilterToolbar()}

          {groupedByTier.length === 0 ? (
            <div className="text-center py-8 text-xs text-ink-muted">
              Nenhuma skill encontrada para os filtros selecionados.
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByTier.map((group) => (
                <div
                  key={group.tier}
                  className="rounded-card border border-line bg-subsurface/50 overflow-hidden"
                >
                  <div className="px-3.5 py-2 border-b border-line bg-surface flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-chip border ${tierStyle(
                          group.tier
                        )}`}
                      >
                        Tier {group.tier}
                      </span>
                      <span className="text-xs font-bold text-ink-secondary">
                        {group.tier === 'SS' || group.tier === 'S+'
                          ? 'Essenciais no Meta Global'
                          : group.tier === 'S'
                            ? 'Altíssima prioridade'
                            : group.tier === 'A+' || group.tier === 'A'
                              ? 'Ótimas opções / situacionais'
                              : 'Complementares'}
                      </span>
                    </div>
                    <span className="text-2xs font-mono font-bold text-ink-muted tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'skill' : 'skills'}
                    </span>
                  </div>

                  <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {group.items.map((sk) => (
                      <div
                        key={sk.skillName}
                        className={`rounded-control p-2.5 space-y-1.5 flex flex-col justify-between ${
                          sk.isEvolved
                            ? 'uma-skill-evolved'
                            : sk.isGold
                              ? 'uma-skill-gold'
                              : 'uma-skill-normal'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              title={sk.skillName}
                              className="text-xs font-extrabold leading-snug line-clamp-1"
                            >
                              {sk.skillName}
                            </span>
                            <span className="text-2xs font-mono font-black shrink-0 tabular-nums opacity-85">
                              {sk.metaScore} pts
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-2xs">
                            <span className="px-1.5 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                              {formatSkillRoleLabel(sk.role)}
                            </span>
                            {sk.ownedSourcesCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf/40 font-bold">
                                Você tem ({sk.ownedSourcesCount})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-line/60">
                          <span className="text-2xs opacity-75 truncate">
                            {sk.distancesLabel} · {sk.stylesLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCompareSkillA(sk.skillName);
                              setCompareMode?.('meta');
                            }}
                            className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-surface border border-line-strong text-sky hover:border-sky shrink-0"
                          >
                            Ver ficha
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  const displayedSkills = filteredMetaSkills.slice(0, visibleLimit);
  const remainingSkills = Math.max(0, filteredMetaSkills.length - displayedSkills.length);

  return (
    <div className="space-y-6">
      {skillDuel && (
        <SectionDrawer
          variant="panel"
          defaultOpen={true}
          icon={<Zap className="w-4 h-4 text-gold-text" />}
          title="Comparar Skills (Duelo Direto)"
          summary={skillDuel.summary}
          accentClass="text-gold-text"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                label: 'Skill A',
                value: compareSkillA,
                onChange: setCompareSkillA,
                data: skillDuel.skillA,
                isWinner: skillDuel.winner === 'A',
                accent: 'text-sakura',
              },
              {
                label: 'Skill B',
                value: compareSkillB,
                onChange: setCompareSkillB,
                data: skillDuel.skillB,
                isWinner: skillDuel.winner === 'B',
                accent: 'text-sky',
              },
            ].map((side) => (
              <div
                key={side.label}
                className={`p-4 rounded-card border space-y-3 ${
                  side.isWinner
                    ? 'bg-turf-bg border-turf'
                    : 'bg-subsurface border-line'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink-secondary uppercase">
                    {side.label}
                  </span>
                  {side.isWinner && (
                    <span className="text-2xs font-black px-2.5 py-0.5 rounded-chip bg-turf-solid text-turf-on">
                      VENCEDORA NO META
                    </span>
                  )}
                </div>

                <Select
                  aria-label={`Selecionar ${side.label}`}
                  value={side.value}
                  onChange={(e) => side.onChange(e.target.value)}
                  className="bg-surface px-3 py-2 text-xs font-bold"
                >
                  {allMetaSkillNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>

                <div className="flex items-center justify-between gap-2">
                  <div className={`text-base font-black truncate ${side.accent}`}>
                    {side.data.skillName}
                  </div>
                  <span
                    className={`text-xs font-black px-2 py-0.5 rounded-chip border shrink-0 ${tierStyle(
                      side.data.tier
                    )}`}
                  >
                    {side.data.tier} · {side.data.metaScore} pts
                  </span>
                </div>

                <GametoraSkillDetails
                  skillName={side.data.skillName}
                  fallback={side.data}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs pt-2 border-t border-line">
                  <div>
                    <span className="text-ink-muted font-bold block">Categoria</span>
                    <span className="font-bold text-ink">
                      {formatSkillRoleLabel(side.data.role)}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">Distâncias</span>
                    <span className="font-bold text-ink">{side.data.distancesLabel}</span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">Estratégias</span>
                    <span className="font-bold text-ink">{side.data.stylesLabel}</span>
                  </div>
                </div>

                <div className="space-y-1 pt-2 border-t border-line">
                  <div className="text-2xs font-bold text-ink-secondary uppercase">
                    {side.data.isEvolved
                      ? 'Evolved Skill (Global) · Origem'
                      : `Cartas que fornecem esta skill (${side.data.sources.length})`}
                  </div>
                  {side.data.isEvolved ? (
                    <div className="space-y-1 text-2xs">
                      <div className="font-bold text-sakura">
                        Evolved from: {side.data.baseSkillName} · Uma(s):{' '}
                        {(side.data.evoUmas || []).join(', ')}
                      </div>
                      {side.data.evoConditions && (
                        <div className="text-ink-secondary">
                          Requisito: {side.data.evoConditions}
                        </div>
                      )}
                    </div>
                  ) : side.data.sources.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {side.data.sources.slice(0, 8).map((c) => (
                        <span
                          key={c.id}
                          className={`text-2xs px-1.5 py-0.5 rounded-chip font-bold ${getRarityBadgeClass(
                            c.rarity
                          )}`}
                        >
                          {c.name}
                        </span>
                      ))}
                      {side.data.sources.length > 8 && (
                        <span className="text-2xs text-ink-secondary px-1 py-0.5">
                          +{side.data.sources.length - 8} cartas
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-2xs text-gold-text font-semibold">
                      Skill Gold obtida via Evento Chain de SSR ou Awakening de Uma.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        title={`Enciclopédia de Skills — Fichas em PT-BR (${filteredMetaSkills.length})`}
        subtitle="Nomes originais do jogo com duração, efeitos numéricos, gatilhos, uso ideal e cenários em português"
        summary={`${filteredMetaSkills.length} skills`}
        accentClass="text-sky"
      >
        <div className="space-y-4">
          {renderFilterToolbar()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {displayedSkills.map((sk, idx) => (
              <div
                key={sk.skillName}
                className={`rounded-card p-3.5 space-y-2.5 flex flex-col justify-between ${
                  sk.isEvolved
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xs font-black opacity-60 shrink-0">#{idx + 1}</span>
                      <span
                        title={sk.skillName}
                        className="text-sm font-extrabold line-clamp-2 leading-snug"
                      >
                        {sk.skillName}
                      </span>
                    </div>
                    <span
                      className={`text-2xs font-black px-2 py-0.5 rounded-chip border shrink-0 ${tierStyle(
                        sk.tier
                      )}`}
                    >
                      {sk.tier} · {sk.metaScore} pts
                    </span>
                  </div>

                  {sk.isEvolved && sk.baseSkillName && (
                    <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="line-clamp-2 break-words">Evolved from {sk.baseSkillName}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-2xs">
                    <span className="px-2 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                      {formatSkillRoleLabel(sk.role)}
                    </span>
                    {sk.isEvolved && (
                      <span className="px-2 py-0.5 rounded-chip bg-sakura-solid text-sakura-on font-bold">
                        Evolved (Pink)
                      </span>
                    )}
                    {sk.rarityCounts.SSR > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid font-bold">
                        SSR: {sk.rarityCounts.SSR}
                      </span>
                    )}
                    {sk.rarityCounts.SR > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-sky-bg text-sky border border-sky font-bold">
                        SR: {sk.rarityCounts.SR}
                      </span>
                    )}
                    {sk.rarityCounts.R > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-surface text-ink-secondary border border-line font-bold">
                        R: {sk.rarityCounts.R}
                      </span>
                    )}
                    {sk.ownedSourcesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf font-bold">
                        Você tem ({sk.ownedSourcesCount})
                      </span>
                    )}
                  </div>

                  <GametoraSkillDetails skillName={sk.skillName} fallback={sk} />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                  <span className="text-2xs opacity-75 line-clamp-2 break-words min-w-0">
                    {sk.isEvolved && sk.evoUmas?.length > 0
                      ? `Uma: ${sk.evoUmas.join(', ')}`
                      : sk.cards.length > 0
                        ? `Ex: ${sk.cards
                            .slice(0, 2)
                            .map((c) => c.name)
                            .join(', ')}`
                        : 'Obtida via Evento SSR / Awakening'}
                  </span>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCompareSkillA(sk.skillName)}
                      className={`text-2xs font-bold px-2 py-0.5 rounded-chip border ${
                        compareSkillA === sk.skillName
                          ? 'bg-sakura-solid text-sakura-on border-sakura'
                          : 'bg-surface text-ink-secondary border-line-strong hover:border-sakura'
                      }`}
                    >
                      Skill A
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareSkillB(sk.skillName)}
                      className={`text-2xs font-bold px-2 py-0.5 rounded-chip border ${
                        compareSkillB === sk.skillName
                          ? 'bg-sky-solid text-sky-on border-sky'
                          : 'bg-surface text-ink-secondary border-line-strong hover:border-sky'
                      }`}
                    >
                      Skill B
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {remainingSkills > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
              <span className="text-xs font-semibold text-ink-secondary tabular-nums">
                Exibindo {displayedSkills.length} de {filteredMetaSkills.length} skills
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setVisibleLimit((prev) => prev + SKILLS_PAGE_SIZE)}
                >
                  Mostrar +{Math.min(SKILLS_PAGE_SIZE, remainingSkills)} skills
                </Button>
                <Button
                  type="button"
                  variant="tertiary"
                  size="xs"
                  onClick={() => setVisibleLimit(filteredMetaSkills.length)}
                >
                  Mostrar todas ({filteredMetaSkills.length})
                </Button>
              </div>
            </div>
          )}
        </div>
      </SectionDrawer>
    </div>
  );
}

