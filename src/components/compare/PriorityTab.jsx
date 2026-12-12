import React, { useState } from 'react';
import {
  Star,
  Zap,
  Search,
  AlertCircle,
  CheckCircle2,
  Shield,
  ArrowUpRight,
  Lock,
  Sparkles,
  Trophy,
  Edit3,
  Plus,
  Layers,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardStatsStrip,
} from '../GameVisuals';
import SectionDrawer from '../SectionDrawer';
import { Button, Input, Panel, Pennant, Select, StatChip, formatStatLabel } from '../ui';

export default function PriorityTab({
  embedded = false,
  upgradeGuide,
  onInspectUma,
  onEditCard,
  onOpenAddModal,
  onInspectCardInCompare,
}) {
  const [umaFilter, setUmaFilter] = useState('pending');
  const [umaSearch, setUmaSearch] = useState('');
  const [ownedCardFilter, setOwnedCardFilter] = useState('actionable');
  const [ownedCardTypeFilter, setOwnedCardTypeFilter] = useState('ALL');
  const [targetRarityFilter, setTargetRarityFilter] = useState('ALL');
  const [targetTypeFilter, setTargetTypeFilter] = useState('ALL');
  const [targetSearch, setTargetSearch] = useState('');
  const [umasLimit, setUmasLimit] = useState(12);
  const [ownedCardsLimit, setOwnedCardsLimit] = useState(24);
  const [targetCardsLimit, setTargetCardsLimit] = useState(18);

  const summary = upgradeGuide?.summary || {};
  const typeCoverage = upgradeGuide?.typeCoverage || {};
  const umaList = upgradeGuide?.umaAwakeningUpgrades || [];
  const ownedCardList = upgradeGuide?.ownedCardUpgrades || [];
  const targetCardList = upgradeGuide?.targetCardsToAcquire || [];

  const normalizedUmaQuery = umaSearch.trim().toLowerCase();
  const filteredUmas = umaList.filter((item) => {
    if (umaFilter === 'pending' && item.lockedSkills.length === 0 && !item.starTarget) {
      return false;
    }
    if (!normalizedUmaQuery) return true;
    const nameMatch = (item.master?.name || '').toLowerCase().includes(normalizedUmaQuery);
    const titleMatch = (item.master?.title || '').toLowerCase().includes(normalizedUmaQuery);
    const skillMatch = item.analyzedSkills.some(
      (sk) =>
        sk.skillName.toLowerCase().includes(normalizedUmaQuery) ||
        (sk.primaryEvolution?.name || '').toLowerCase().includes(normalizedUmaQuery)
    );
    return nameMatch || titleMatch || skillMatch;
  });

  const filteredOwnedCards = ownedCardList.filter((item) => {
    if (ownedCardFilter === 'actionable' && item.isMaxed) return false;
    if (ownedCardFilter === 'level' && !item.needsLeveling) return false;
    if (ownedCardFilter === 'uncap' && item.lb >= 4) return false;
    if (ownedCardTypeFilter !== 'ALL' && item.master?.cardType !== ownedCardTypeFilter) {
      return false;
    }
    return true;
  });

  const normalizedTargetQuery = targetSearch.trim().toLowerCase();
  const filteredTargetCards = targetCardList.filter((item) => {
    if (targetRarityFilter !== 'ALL' && item.rarity !== targetRarityFilter) return false;
    if (targetTypeFilter !== 'ALL' && item.cardType !== targetTypeFilter) return false;
    if (!normalizedTargetQuery) return true;
    return (
      (item.master?.name || '').toLowerCase().includes(normalizedTargetQuery) ||
      (item.master?.title || '').toLowerCase().includes(normalizedTargetQuery) ||
      (item.bestSkill?.skillName || '').toLowerCase().includes(normalizedTargetQuery)
    );
  });

  const priorityBadgeStyle = (tier) => {
    if (tier === 'S+' || tier === 'S') {
      return 'bg-sakura-solid text-sakura-on border-sakura';
    }
    if (tier === 'A') {
      return 'bg-turf-solid text-turf-on border-turf';
    }
    if (tier === 'MAX') {
      return 'bg-turf-bg text-turf border-turf/40';
    }
    return 'bg-subsurface text-ink-secondary border-line-strong';
  };

  const coverageTypes = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'];

  if (!upgradeGuide) {
    return (
      <Panel accent="sky" className="p-6 text-center space-y-2">
        <div className="text-sm font-extrabold text-ink">
          Calculando Guia de Upgrades &amp; Prioridades...
        </div>
        <p className="text-xs text-ink-secondary">
          Aguardando a análise das suas cavalinhas e cartas no otimizador em segundo plano.
        </p>
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      {!embedded && (
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-ink">
              Guia de Upgrades &amp; Prioridades (Baseado no Seu Inventário)
            </h2>
            <p className="text-ink-secondary text-sm">
              Análise automática de todas as suas {summary.ownedUmasCount || 0} cavalinhas e{' '}
              {summary.ownedCardsCount || 0} cartas: o que despertar, quais cartas upar e quais
              buscar no meta.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Panel accent="sakura" className="p-4 space-y-1">
          <div className="text-2xs font-bold text-ink-muted uppercase">
            Despertar Pendente
          </div>
          <div className="text-2xl font-black font-mono text-sakura tabular-nums">
            {summary.pendingUmaUpgradesCount || 0}
            <span className="text-xs font-bold text-ink-muted ml-1.5 font-sans">
              / {summary.ownedUmasCount || 0} Umas
            </span>
          </div>
          <div className="text-2xs text-ink-secondary">
            Foco da conta: {summary.dominantDistance || 'Mile'} ·{' '}
            {summary.dominantStyle || 'Front Runner'}
          </div>
        </Panel>

        <Panel accent="sky" className="p-4 space-y-1">
          <div className="text-2xs font-bold text-ink-muted uppercase">
            Cartas Abaixo do Nível Cap
          </div>
          <div className="text-2xl font-black font-mono text-sky tabular-nums">
            {summary.pendingCardLevelCount || 0}
            <span className="text-xs font-bold text-ink-muted ml-1.5 font-sans">
              para upar já
            </span>
          </div>
          <div className="text-2xs text-ink-secondary">
            Ganho imediato sem precisar de cópias
          </div>
        </Panel>

        <Panel accent="gold" className="p-4 space-y-1">
          <div className="text-2xs font-bold text-ink-muted uppercase">
            Cartas para Uncap (LB)
          </div>
          <div className="text-2xl font-black font-mono text-gold-text tabular-nums">
            {summary.pendingCardUncapCount || 0}
            <span className="text-xs font-bold text-ink-muted ml-1.5 font-sans">
              abaixo de MLB
            </span>
          </div>
          <div className="text-2xs text-ink-secondary">
            Priorize 3LB/MLB nas titulares do deck
          </div>
        </Panel>

        <Panel accent="turf" className="p-4 space-y-1">
          <div className="text-2xs font-bold text-ink-muted uppercase">
            Tipo Mais Carente
          </div>
          <div className="text-base sm:text-xl font-black text-ink flex flex-wrap items-center gap-1.5 min-w-0 break-words">
            {summary.weakestType ? (
              <>
                <SupportTypeIcon type={summary.weakestType.type} size="xs" />
                <span>{summary.weakestType.type}</span>
              </>
            ) : (
              <span>Balanceado</span>
            )}
          </div>
          <div className="text-2xs text-ink-secondary">
            {summary.weakestType
              ? `${summary.weakestType.count} ${summary.weakestType.count === 1 ? 'carta' : 'cartas'} · ${summary.weakestType.mlbCount} MLB`
              : 'Adicione cartas para analisar'}
          </div>
        </Panel>
      </div>

      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<Star className="w-4 h-4 fill-gold-solid text-gold-text" />}
        title={`1. Melhores Cavalinhas para Upar & Skills do Despertar (${filteredUmas.length})`}
        subtitle="Ordenadas pelo impacto das habilidades bloqueadas no Despertar, aptidões e titularidade no Team Trials"
        summary={`${summary.pendingUmaUpgradesCount || 0} com upgrades`}
        accentClass="text-sakura"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'pending', label: `Com Upgrades (${summary.pendingUmaUpgradesCount || 0})` },
                { id: 'all', label: `Todas (${umaList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setUmaFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-colors ${
                    umaFilter === tab.id
                      ? 'bg-sakura-solid text-sakura-on border-sakura'
                      : 'bg-subsurface text-ink-secondary border-line'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-0 w-full sm:w-auto sm:min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2" />
              <Input
                type="text"
                value={umaSearch}
                onChange={(e) => setUmaSearch(e.target.value)}
                placeholder="Buscar cavalinha ou skill..."
                className="pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {umaList.length === 0 ? (
            <Panel variant="subpanel" className="p-6 text-center space-y-3">
              <p className="text-xs text-ink-secondary">
                Nenhuma cavalinha cadastrada no inventário ainda.
              </p>
              {onOpenAddModal && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenAddModal('uma')}
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Cavalinha
                </Button>
              )}
            </Panel>
          ) : filteredUmas.length === 0 ? (
            <Panel variant="subpanel" className="p-6 text-center text-xs text-ink-secondary">
              Todas as suas cavalinhas filtradas já estão com o Despertar completo ou não batem com
              a busca.
            </Panel>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredUmas.slice(0, umasLimit).map((item, idx) => (
                <Panel
                  key={item.umaId}
                  variant="subpanel"
                  className="p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UmaAvatar
                          master={item.master}
                          size="md"
                          starLevel={item.currentStars}
                          potentialLevel={item.currentPotential}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-2xs font-black text-ink-muted">
                              #{idx + 1}
                            </span>
                            <h4 className="font-extrabold text-sm text-ink truncate">
                              {item.master?.name}
                            </h4>
                            {item.isTeamTrialsStarter && (
                              <span className="inline-flex items-center gap-1 text-2xs font-bold px-2 py-0.5 rounded-chip bg-turf-bg text-turf border border-turf">
                                <Trophy className="w-3 h-3" /> Titular Arena
                              </span>
                            )}
                          </div>
                          {item.master?.title && (
                            <div className="text-2xs text-sakura font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-2xs text-ink-secondary mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-gold-text">
                              {item.currentStars}★
                            </span>
                            <span>·</span>
                            <span className="font-bold text-stat-group-text">
                              Despertar Lv {item.currentPotential}
                            </span>
                            <span>·</span>
                            <span>
                              {item.teamTrialsDivision ||
                                `${item.bestSurface} · ${item.bestDistance} (${item.bestStyleLabel})`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-2xs font-black px-2 py-1 rounded-control border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        {item.priorityTier === 'MAX' ? 'MAX' : `Prioridade ${item.priorityTier}`}
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-control bg-surface border border-line flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-sakura shrink-0" />
                        <span>{item.recommendationLabel}</span>
                      </div>
                      {item.starTarget && (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid">
                          Subir {item.currentStars}★ → {item.starTarget}★
                        </span>
                      )}
                    </div>

                    {item.lockedSkills.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="text-2xs font-bold text-ink-muted uppercase tracking-wider">
                          Habilidades para focar liberar no Despertar
                        </div>
                        <div className="space-y-1.5">
                          {item.lockedSkills.map((sk) => (
                            <div
                              key={`${sk.potentialLevel}-${sk.skillName}`}
                              className={`rounded-control p-2.5 space-y-1 ${
                                sk.hasEvolution
                                  ? 'uma-skill-evolved'
                                  : sk.isGold
                                    ? 'uma-skill-gold'
                                    : 'bg-surface border border-line'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Lock className="w-3 h-3 shrink-0 opacity-75" />
                                  <span className="text-2xs font-black px-1.5 py-0.5 rounded-chip bg-surface/80 border border-line shrink-0">
                                    Lv {sk.potentialLevel}
                                  </span>
                                  <span className="text-xs font-extrabold truncate">
                                    {sk.skillName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {sk.matchesBestRace && (
                                    <span className="text-2xs font-black px-1.5 py-0.5 rounded-chip bg-stat-wit-bg text-stat-wit-text border border-turf-solid/30">
                                      Ideal p/ Build
                                    </span>
                                  )}
                                  <span className="text-2xs font-black px-1.5 py-0.5 bg-surface border border-line">
                                    {sk.tier}
                                  </span>
                                </div>
                              </div>
                              {sk.primaryEvolution && (
                                <div className="text-2xs font-extrabold uma-skill-evo-label flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 shrink-0" />
                                  <span className="break-words">
                                    Evolved: {sk.primaryEvolution.name} (
                                    {sk.primaryEvolution.conditionsText})
                                  </span>
                                </div>
                              )}
                              <div className="text-2xs opacity-85 leading-snug">
                                {sk.focusNote}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-turf font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" /> Todas as skills de Despertar
                        já estão desbloqueadas!
                      </div>
                    )}

                    {item.unlockedSkills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-2xs font-bold text-ink-muted mr-1">
                          Já liberadas:
                        </span>
                        {item.unlockedSkills.map((sk) => (
                          <span
                            key={`un-${sk.potentialLevel}-${sk.skillName}`}
                            title={
                              sk.primaryEvolution
                                ? `Evolui para ${sk.primaryEvolution.name} (${sk.primaryEvolution.conditionsText})`
                                : sk.skillName
                            }
                            className={`text-2xs font-bold px-2 py-0.5 rounded-chip border ${
                              sk.hasEvolution
                                ? 'bg-sakura-bg text-sakura border-sakura/40'
                                : sk.isGold
                                  ? 'bg-gold-bg text-gold-text border-gold-solid'
                                  : 'bg-surface text-ink-secondary border-line'
                            }`}
                          >
                            Lv{sk.potentialLevel} {sk.skillName}
                            {sk.primaryEvolution ? ` → ${sk.primaryEvolution.name}` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {onInspectUma && (
                    <div className="pt-2 border-t border-line flex justify-end">
                      <Button
                        type="button"
                        variant="tertiary"
                        size="xs"
                        onClick={() => onInspectUma(item.umaId)}
                      >
                        Abrir Build &amp; Ficha <ArrowUpRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </Panel>
              ))}
              </div>
              {filteredUmas.length > umasLimit && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="sm"
                    onClick={() => setUmasLimit((prev) => prev + 12)}
                  >
                    Mostrar mais cavalinhas ({filteredUmas.length - umasLimit} restantes)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionDrawer>

      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<Shield className="w-4 h-4 text-sky" />}
        title={`2. Cartinhas do Meu Inventário para Upar (${filteredOwnedCards.length})`}
        subtitle="Prioriza cartas usadas nos seus decks que precisam subir de nível ou receber cópias (Uncap / LB)"
        summary={`${summary.pendingCardLevelCount || 0} p/ nível · ${summary.pendingCardUncapCount || 0} p/ LB`}
        accentClass="text-sky"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'actionable', label: 'Precisam de Upgrade' },
                { id: 'level', label: `Subir Nível (${summary.pendingCardLevelCount || 0})` },
                { id: 'uncap', label: `Buscar Uncap (${summary.pendingCardUncapCount || 0})` },
                { id: 'all', label: `Todas (${ownedCardList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={ownedCardFilter === tab.id}
                  onClick={() => setOwnedCardFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-colors ${
                    ownedCardFilter === tab.id
                      ? 'bg-sky-solid text-sky-on border-sky'
                      : 'bg-subsurface text-ink-secondary border-line'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Select
              aria-label="Filtrar cartas do inventário por tipo"
              value={ownedCardTypeFilter}
              onChange={(e) => setOwnedCardTypeFilter(e.target.value)}
              className="w-auto px-2.5 py-1.5 text-xs font-bold"
            >
              <option value="ALL">Todos os Tipos</option>
              {coverageTypes.map((t) => (
                <option key={t} value={t}>
                  {formatStatLabel(t)}
                </option>
              ))}
            </Select>
          </div>

          {ownedCardList.length === 0 ? (
            <Panel variant="subpanel" className="p-6 text-center space-y-3">
              <p className="text-xs text-ink-secondary">
                Nenhuma carta cadastrada no seu inventário ainda.
              </p>
              {onOpenAddModal && (
                <Button
                  type="button"
                  variant="sky"
                  size="sm"
                  onClick={() => onOpenAddModal('card')}
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Cartas
                </Button>
              )}
            </Panel>
          ) : filteredOwnedCards.length === 0 ? (
            <Panel variant="subpanel" className="p-6 text-center text-xs text-ink-secondary">
              Nenhuma carta encontrada neste filtro.
            </Panel>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredOwnedCards.slice(0, ownedCardsLimit).map((item, idx) => (
                <Panel
                  key={item.cardId}
                  variant="subpanel"
                  className="p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <SupportCardThumb
                          master={item.master}
                          size="sm"
                          uncapLevel={item.lb}
                          cardLevel={item.currentLevel}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-2xs font-black font-mono text-ink-muted">
                              #{idx + 1}
                            </span>
                            <Pennant rarity={item.rarity} size="xs" />
                            <SupportTypeIcon type={item.master?.cardType} size="2xs" />
                            <h4 className="font-extrabold text-sm text-ink truncate">
                              {item.master?.name}
                            </h4>
                          </div>
                          {item.master?.title && (
                            <div className="text-2xs text-sakura font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-2xs text-ink-secondary mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-sky tabular-nums">
                              Lv {item.currentLevel}/{item.lbCap} ·{' '}
                              {item.lb === 4 ? 'MLB' : `${item.lb}LB`}
                            </span>
                            {item.teamTrialsUsageCount > 0 && (
                              <span className="text-turf font-bold">
                                · Usada em {item.teamTrialsUsageCount} build(s)
                              </span>
                            )}
                            {item.goldTradeoff?.worthDespiteRng && (
                              <span className="text-2xs font-black px-1.5 py-0.5 rounded-chip bg-gold-bg text-gold-text border border-gold-solid/40">
                                {item.goldTradeoff.verdictLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-2xs font-black px-2 py-1 rounded-control border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        {item.priorityTier === 'MAX' ? 'MAX' : `Prioridade ${item.priorityTier}`}
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-control bg-surface border border-line flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-sky">
                        {item.actionLabel}
                      </span>
                      <span className="text-2xs font-bold text-ink-secondary tabular-nums">
                        Poder atual {item.currentPower} → MLB {item.powerAtMlb}
                      </span>
                    </div>

                    <SupportCardStatsStrip
                      master={item.master}
                      uncapLevel={item.lb}
                      variant="chips"
                    />

                    <div className="space-y-1">
                      {item.reasons.slice(0, 4).map((reason) => (
                        <div
                          key={`${item.cardId}-${reason}`}
                          className="text-2xs text-ink-secondary flex items-start gap-1.5"
                        >
                          <Zap className="w-3 h-3 text-gold-text shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
                    {item.isScenarioLink ? (
                      <span className="text-2xs font-bold px-2 py-0.5 rounded-chip bg-stat-group-bg text-stat-group-text border border-stat-group-text/40">
                        Link de Cenário
                      </span>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1.5">
                      {onInspectCardInCompare && (
                        <Button
                          type="button"
                          variant="tertiary"
                          size="xs"
                          onClick={() => onInspectCardInCompare(item.cardId)}
                        >
                          <Layers className="w-3 h-3" /> Skills
                        </Button>
                      )}
                      {onEditCard && (
                        <Button
                          type="button"
                          variant="sky"
                          size="xs"
                          onClick={() => onEditCard(item.cardInstance)}
                        >
                          <Edit3 className="w-3 h-3" /> Editar Lv/LB
                        </Button>
                      )}
                    </div>
                  </div>
                </Panel>
              ))}
              </div>
              {filteredOwnedCards.length > ownedCardsLimit && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="sm"
                    onClick={() => setOwnedCardsLimit((prev) => prev + 24)}
                  >
                    Mostrar mais cartas ({filteredOwnedCards.length - ownedCardsLimit} restantes)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionDrawer>

      <SectionDrawer
        variant="panel"
        defaultOpen={false}
        icon={<Sparkles className="w-4 h-4 text-turf" />}
        title={`3. Cartinhas Meta para Focar Pegar (${filteredTargetCards.length})`}
        subtitle="Cartas SSR e SR que você ainda não tem, recomendadas para cobrir lacunas do seu inventário e fortalecer suas cavalinhas"
        summary={
          summary.weakestType
            ? `Reforçar ${formatStatLabel(summary.weakestType.type)}`
            : `${filteredTargetCards.length} alvos`
        }
        accentClass="text-turf"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {coverageTypes.map((type) => {
              const cov = typeCoverage[type] || { count: 0, mlbCount: 0, bestPower: 0 };
              const isWeak =
                cov.count === 0 ||
                (['Speed', 'Stamina', 'Power', 'Wisdom'].includes(type) && cov.bestPower < 140);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTargetTypeFilter((prev) => (prev === type ? 'ALL' : type))}
                  className={`p-2.5 rounded-control border text-left transition-colors ${
                    targetTypeFilter === type
                      ? 'bg-turf-bg border-turf'
                      : isWeak
                        ? 'bg-gold-bg border-gold-solid'
                        : 'bg-subsurface border-line'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <SupportTypeIcon type={type} size="2xs" />
                      <span className="text-xs font-extrabold text-ink">
                        {formatStatLabel(type)}
                      </span>
                    </div>
                    {isWeak && (
                      <span className="text-2xs font-black px-1.5 py-0.5 rounded-chip bg-gold-solid text-gold-on">
                        Falta
                      </span>
                    )}
                  </div>
                  <div className="text-2xs text-ink-secondary mt-1 font-semibold tabular-nums">
                    {cov.count} no inv. · {cov.mlbCount} MLB
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL', label: 'SSR + SR' },
                { id: 'SSR', label: 'SSR (Banners / Seletores)' },
                { id: 'SR', label: 'SR (Fácil MLB)' },
              ].map((rar) => (
                <button
                  key={rar.id}
                  type="button"
                  onClick={() => setTargetRarityFilter(rar.id)}
                  className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-colors ${
                    targetRarityFilter === rar.id
                      ? 'bg-turf-solid text-turf-on border-turf'
                      : 'bg-subsurface text-ink-secondary border-line'
                  }`}
                >
                  {rar.label}
                </button>
              ))}
              {targetTypeFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setTargetTypeFilter('ALL')}
                  className="px-2.5 py-1.5 rounded-control text-xs font-bold bg-turf-bg text-turf border border-turf"
                >
                  Tipo: {formatStatLabel(targetTypeFilter)} ✕
                </button>
              )}
            </div>

            <div className="relative min-w-0 w-full sm:w-auto sm:min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2" />
              <Input
                type="text"
                value={targetSearch}
                onChange={(e) => setTargetSearch(e.target.value)}
                placeholder="Buscar carta ou skill..."
                className="pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {filteredTargetCards.length === 0 ? (
            <Panel variant="subpanel" className="p-6 text-center text-xs text-ink-secondary">
              Nenhuma carta faltante encontrada para este filtro.
            </Panel>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredTargetCards.slice(0, targetCardsLimit).map((item, idx) => (
                <Panel
                  key={item.cardId}
                  variant="subpanel"
                  className="p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <SupportCardThumb master={item.master} size="sm" uncapLevel={4} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-2xs font-black font-mono text-ink-muted">
                              #{idx + 1}
                            </span>
                            <Pennant rarity={item.rarity} size="xs" />
                            <StatChip stat={item.cardType} compact />
                            <h4
                              title={item.master?.name}
                              className="font-extrabold text-sm text-ink line-clamp-2 leading-snug"
                            >
                              {item.master?.name}
                            </h4>
                          </div>
                          {item.master?.title && (
                            <div className="text-2xs text-sakura font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-2xs font-bold text-turf mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{item.recommendedLbTarget}</span>
                            {item.goldTradeoff?.hasGold && (
                              <span
                                className={`text-2xs font-black px-1.5 py-0.5 rounded-chip border ${
                                  !item.goldTradeoff.isRng
                                    ? 'bg-turf-bg text-turf border-turf/40'
                                    : item.goldTradeoff.worthDespiteRng
                                      ? 'bg-gold-bg text-gold-text border-gold-solid/40'
                                      : 'bg-sakura-bg text-sakura border-sakura/40'
                                }`}
                              >
                                {item.goldTradeoff.verdictLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-2xs font-black px-2 py-1 rounded-control border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        Alvo {item.priorityTier}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="bg-surface border border-line rounded-control py-1 px-1.5">
                        <div className="text-2xs font-bold text-ink-muted">
                          0LB
                        </div>
                        <div className="text-xs font-black text-ink-secondary tabular-nums">
                          {item.powerAt0LB}
                        </div>
                      </div>
                      <div className="bg-surface border border-line rounded-control py-1 px-1.5">
                        <div className="text-2xs font-bold text-ink-muted">
                          3LB
                        </div>
                        <div className="text-xs font-black text-sky tabular-nums">
                          {item.powerAt3LB}
                        </div>
                      </div>
                      <div className="bg-surface border border-line rounded-control py-1 px-1.5">
                        <div className="text-2xs font-bold text-ink-muted">
                          MLB
                        </div>
                        <div className="text-xs font-black text-turf tabular-nums">
                          {item.powerAtMLB}
                        </div>
                      </div>
                    </div>

                    <SupportCardStatsStrip
                      master={item.master}
                      uncapLevel={4}
                      variant="chips"
                    />

                    <div className="space-y-1">
                      {item.reasons.slice(0, 4).map((reason) => (
                        <div
                          key={`${item.cardId}-${reason}`}
                          className="text-2xs text-ink-secondary flex items-start gap-1.5"
                        >
                          <AlertCircle className="w-3 h-3 text-turf shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {onInspectCardInCompare && (
                    <div className="pt-2 border-t border-line flex justify-end">
                      <Button
                        type="button"
                        variant="tertiary"
                        size="xs"
                        onClick={() => onInspectCardInCompare(item.cardId)}
                      >
                        <Layers className="w-3 h-3" /> Comparar Skills &amp; Efeitos
                      </Button>
                    </div>
                  )}
                </Panel>
              ))}
              </div>
              {filteredTargetCards.length > targetCardsLimit && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="tertiary"
                    size="sm"
                    onClick={() => setTargetCardsLimit((prev) => prev + 18)}
                  >
                    Mostrar mais alvos ({filteredTargetCards.length - targetCardsLimit} restantes)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionDrawer>
    </div>
  );
}
