import React from 'react';
import { Zap, Search, Sparkles } from 'lucide-react';
import { getRarityBadgeClass } from '../gameVisualHelpers';
import SectionDrawer from '../SectionDrawer';
import { Input, Select, formatSkillRoleLabel } from '../ui';
import { tierStyle } from './compareStyles';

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
}) {
  const metaSkillsList = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: compareDistance,
    style: compareStyle,
    rarityFilter: metaRarityFilter,
    roleFilter: metaRoleFilter,
  });

  const normalizedMetaSearch = metaSkillSearch.trim().toLowerCase();
  const filteredMetaSkills = normalizedMetaSearch
    ? metaSkillsList.filter(
        (s) =>
          s.skillName.toLowerCase().includes(normalizedMetaSearch) ||
          s.role.toLowerCase().includes(normalizedMetaSearch) ||
          formatSkillRoleLabel(s.role).toLowerCase().includes(normalizedMetaSearch) ||
          (s.baseSkillName || '').toLowerCase().includes(normalizedMetaSearch) ||
          (s.evoUmas || []).some((uName) => uName.toLowerCase().includes(normalizedMetaSearch)) ||
          s.cards.some((c) => c.name.toLowerCase().includes(normalizedMetaSearch))
      )
    : metaSkillsList;

  const allMetaSkillNames = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: 'ALL',
    style: 'ALL',
    rarityFilter: 'ALL',
    roleFilter: 'ALL',
  }).map((s) => s.skillName);

  const skillDuel = compareTwoSkills(compareSkillA, compareSkillB, {
    distance: compareDistance,
    style: compareStyle,
    allCards: allMasterCards,
  });

  return (
    <div className="space-y-6">
      {skillDuel && (
        <SectionDrawer
          variant="panel"
          defaultOpen={true}
          icon={<Zap className="w-4 h-4 text-gold-text" />}
          title="Duelo Direto de Skills do Meta"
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

                <p className="text-xs text-ink-secondary leading-snug">
                  {side.data.isEvolved && side.data.evoDesc
                    ? side.data.evoDesc
                    : side.data.reason}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs pt-2 border-t border-line">
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Categoria
                    </span>
                    <span className="font-bold text-ink">
                      {formatSkillRoleLabel(side.data.role)}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Distâncias
                    </span>
                    <span className="font-bold text-ink">
                      {side.data.distancesLabel}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted font-bold block">
                      Estratégias
                    </span>
                    <span className="font-bold text-ink">
                      {side.data.stylesLabel}
                    </span>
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
        title={`Ranking de Skills do Meta (${filteredMetaSkills.length})`}
        subtitle="Veja quais skills dominam o meta e quais cartas SSR, SR ou R entregam cada uma"
        summary={`${filteredMetaSkills.length} skills`}
        accentClass="text-sky"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2" />
                <Input
                  type="text"
                  value={metaSkillSearch}
                  onChange={(e) => setMetaSkillSearch(e.target.value)}
                  placeholder="Buscar skill, Uma ou carta..."
                  className="w-auto pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              {['ALL', 'EVOLVED', 'SSR', 'SR', 'R'].map((rar) => (
                <button
                  key={rar}
                  type="button"
                  aria-pressed={metaRarityFilter === rar}
                  onClick={() => setMetaRarityFilter(rar)}
                  className={`px-2.5 py-1.5 rounded-control text-2xs font-bold border ${
                    metaRarityFilter === rar
                      ? rar === 'EVOLVED'
                        ? 'bg-sakura-solid text-sakura-on border-sakura'
                        : 'bg-sky-solid text-sky-on border-sky'
                      : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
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
                onChange={(e) => setMetaRoleFilter(e.target.value)}
                className="w-auto px-2.5 py-1.5 text-2xs font-bold"
              >
                <option value="ALL">All Categories</option>
                <option value="Velocidade">Speed</option>
                <option value="Aceleração">Acceleration</option>
                <option value="Recuperação">Recovery</option>
                <option value="Largada / Posição">Positioning</option>
                <option value="Passiva (Verde)">Passive (Green)</option>
                <option value="Tática / Debuff">Debuff</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMetaSkills.map((sk, idx) => (
              <div
                key={sk.skillName}
                className={`rounded-card p-3.5 space-y-2 ${
                  sk.isEvolved
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal'
                }`}
              >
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

                <div className="text-2xs opacity-85 leading-snug">
                  {sk.isEvolved && sk.evoDesc
                    ? `${sk.evoDesc}${sk.evoConditions ? ` · Requisito: ${sk.evoConditions}` : ''}`
                    : sk.reason}
                </div>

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

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-line">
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
        </div>
      </SectionDrawer>
    </div>
  );
}
