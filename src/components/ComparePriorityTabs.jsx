import React from 'react';
import CompareCardsPanel from './compare/CompareCardsPanel';
import MetaSkillsPanel from './compare/MetaSkillsPanel';
import PriorityTab from './compare/PriorityTab';
import { Panel, Tabs, Select } from './ui';

export { PriorityTab };

export function CompareTab(props) {
  const {
    compareMode,
    setCompareMode,
    compareDistance,
    setCompareDistance,
    compareStyle,
    setCompareStyle,
    upgradeGuide,
    onInspectUma,
    onEditCard,
    onOpenAddModal,
    onInspectCardInCompare,
  } = props;

  const pendingUpgradesCount =
    (upgradeGuide?.summary?.pendingUmaUpgradesCount || 0) +
    (upgradeGuide?.summary?.pendingCardLevelCount || 0);

  const tabItems = [
    { id: 'cards', label: 'Analisar & Comparar Cartas' },
    { id: 'meta', label: 'Tier List & Duelo de Skills' },
    {
      id: 'upgrades',
      label: 'Guia de Upgrades',
      badge: pendingUpgradesCount > 0 ? pendingUpgradesCount : null,
    },
  ];

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap justify-between items-start gap-4 min-w-0">
        <div className="min-w-0">
          <h2 className="text-2xl font-display font-extrabold text-ink">
            Cartas, Meta &amp; Guia de Upgrades
          </h2>
          <p className="text-ink-secondary text-sm">
            Compare cartas SSR/SR/R, explore a tier list do meta e veja o que despertar, upar e
            buscar com base no seu inventário.
          </p>
        </div>

        <Tabs
          items={tabItems}
          value={compareMode}
          onChange={setCompareMode}
          ariaLabel="Modo de comparação"
        />
      </div>

      {compareMode !== 'upgrades' && (
        <Panel accent="none" className="p-3 sm:p-4 flex flex-wrap items-center gap-3">
          <div className="text-xs font-extrabold text-ink-secondary uppercase mr-1">
            Filtro de Corrida (Meta):
          </div>
          <Select
            aria-label="Filtrar distância do meta"
            value={compareDistance}
            onChange={(e) => setCompareDistance(e.target.value)}
            className="w-auto text-xs font-bold py-1.5"
          >
            <option value="ALL">Todas Distâncias</option>
            <option value="Sprint">Sprint (~1200m)</option>
            <option value="Mile">Mile (~1600m)</option>
            <option value="Medium">Medium (2000m~2400m)</option>
            <option value="Long">Long (2500m+)</option>
          </Select>
          <Select
            aria-label="Filtrar estratégia do meta"
            value={compareStyle}
            onChange={(e) => setCompareStyle(e.target.value)}
            className="w-auto text-xs font-bold py-1.5"
          >
            <option value="ALL">Todas Estratégias</option>
            <option value="FrontRunner">Front Runner</option>
            <option value="PaceChaser">Pace Chaser</option>
            <option value="LateBloomer">Late Surger</option>
            <option value="EndRunner">End Closer</option>
          </Select>
          <span className="text-xs text-ink-secondary ml-auto">
            As notas das skills se ajustam automaticamente à distância e estratégia selecionadas.
          </span>
        </Panel>
      )}

      {compareMode === 'upgrades' ? (
        <PriorityTab
          embedded
          upgradeGuide={upgradeGuide}
          onInspectUma={onInspectUma}
          onEditCard={onEditCard}
          onOpenAddModal={onOpenAddModal}
          onInspectCardInCompare={onInspectCardInCompare}
        />
      ) : compareMode === 'cards' ? (
        <CompareCardsPanel {...props} />
      ) : (
        <MetaSkillsPanel {...props} />
      )}
    </div>
  );
}

export default CompareTab;
