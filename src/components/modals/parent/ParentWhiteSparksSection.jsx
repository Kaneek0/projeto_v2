import React from 'react';
import { Search, X, Check, Plus } from 'lucide-react';
import { isValidWhiteSparkName } from '../../../engine/UmaMoeParentHelper';
import { Button, Input, formatSkillRoleLabel } from '../../ui';
import { WHITE_CATEGORY_LABELS } from './parentConstants';

export default function ParentWhiteSparksSection({
  whiteSparkSectionRef,
  selectedMaster,
  gp0Master,
  gp1Master,
  ownWhiteList,
  gp0WhiteList,
  gp1WhiteList,
  activeWhiteList,
  activeTargetMaster,
  activeTargetLabel,
  effectiveWhiteTarget,
  setWhiteSparkTarget,
  defaultWhiteSparkStars,
  setDefaultWhiteSparkStars,
  setTargetWhiteSparks,
  setWhiteSparkStars,
  toggleWhiteSpark,
  lineageSummary,
  allWhiteSparkCatalog,
  whiteSparkSearch,
  setWhiteSparkSearch,
  whiteSparkCategory,
  setWhiteSparkCategory,
  umaKitSkillNames,
  skillCount,
  scenarioCount,
  raceCount,
  filteredWhiteCatalog,
  selectedWhiteMap,
  customWhiteSpark,
  setCustomWhiteSpark,
  handleAddCustomWhiteSpark,
}) {
  return (
    <div
      ref={whiteSparkSectionRef}
      className="bg-subsurface border border-line rounded-control p-3.5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="text-2xs font-bold text-ink uppercase block">
            Sparks Cinzas (White Sparks) por Parte do Legacy
          </label>
          <p className="text-2xs text-ink-secondary">
            Escolha abaixo qual Uma do legacy você está configurando e marque suas skills, cenários
            e G1 (1★–3★).
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-2xs font-bold text-ink-secondary">Padrão ao clicar:</span>
          {[1, 2, 3].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setDefaultWhiteSparkStars(st)}
              className={`px-2 py-0.5 rounded-chip border text-2xs font-black ${
                defaultWhiteSparkStars === st
                  ? 'bg-stat-group-text border-stat-group-text text-surface'
                  : 'bg-surface border-line text-ink-secondary'
              }`}
            >
              {st}★
            </button>
          ))}
          {activeWhiteList.length > 0 && (
            <button
              type="button"
              onClick={() => setTargetWhiteSparks([])}
              className="ml-1 text-2xs font-bold text-sakura"
            >
              Limpar aba
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {[
          {
            key: 'own',
            roleLabel: 'Cavalinha Principal',
            name: selectedMaster?.name || 'Parent',
            count: ownWhiteList.length,
            disabled: !selectedMaster,
          },
          {
            key: 'gp0',
            roleLabel: 'Avô 1 (Legacy 1)',
            name: gp0Master?.name || 'Selecione o Avô 1 acima',
            count: gp0WhiteList.length,
            disabled: !gp0Master,
          },
          {
            key: 'gp1',
            roleLabel: 'Avô 2 (Legacy 2)',
            name: gp1Master?.name || 'Selecione o Avô 2 acima',
            count: gp1WhiteList.length,
            disabled: !gp1Master,
          },
        ].map((slotBtn) => {
          const isActive = effectiveWhiteTarget === slotBtn.key;
          return (
            <button
              key={slotBtn.key}
              type="button"
              disabled={slotBtn.disabled}
              onClick={() => setWhiteSparkTarget(slotBtn.key)}
              className={`px-3 py-2 rounded-control border text-left transition-colors flex items-center justify-between gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-stat-group-text border-stat-group-text text-surface shadow-paper'
                  : 'bg-surface border-line text-ink hover:border-stat-group-text'
              }`}
            >
              <div className="min-w-0">
                <div
                  className={`text-2xs font-black uppercase ${
                    isActive ? 'text-surface/80' : 'text-stat-group-text'
                  }`}
                >
                  {slotBtn.roleLabel}
                </div>
                <div className="text-xs font-bold truncate">{slotBtn.name}</div>
              </div>
              <span
                className={`text-2xs font-black px-2 py-0.5 rounded-control shrink-0 ${
                  isActive
                    ? 'bg-surface/20 text-surface'
                    : 'bg-subsurface border border-line text-ink-secondary'
                }`}
              >
                {slotBtn.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-2xs">
          <span className="font-extrabold text-stat-group-text">
            Selecionadas em {activeTargetLabel}: {activeWhiteList.length}/24
          </span>
          <span className="text-2xs text-ink-secondary">
            Clique na estrela da tag para alternar entre 1★, 2★ e 3★
          </span>
        </div>

        {activeWhiteList.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 p-2.5 rounded-control bg-surface border border-stat-group-text/40">
            {activeWhiteList.map((ws) => (
              <div
                key={ws.name}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-stat-group-text text-2xs font-bold"
              >
                <span>{ws.name}</span>
                <button
                  type="button"
                  onClick={() => setWhiteSparkStars(ws.name, ws.stars >= 3 ? 1 : ws.stars + 1)}
                  title="Clique para alternar estrelas (1★–3★)"
                  className="px-1 rounded-chip bg-surface border border-gold-solid text-gold-text text-2xs font-black"
                >
                  {ws.stars}★
                </button>
                <button
                  type="button"
                  onClick={() => toggleWhiteSpark(ws.name)}
                  title="Remover"
                  className="p-0.5 text-stat-group-text hover:text-sakura"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-2xs text-ink-muted bg-surface border border-dashed border-line-strong rounded-control px-3 py-2">
            Nenhuma spark cinza selecionada para {activeTargetLabel}. Selecione na lista abaixo.
          </div>
        )}
      </div>

      {lineageSummary.whiteBreakdown.length > 0 && (
        <div className="bg-surface border border-line rounded-control p-2.5 space-y-1.5">
          <div className="text-2xs font-black uppercase tracking-wide text-ink-secondary">
            Soma da Linhagem ({lineageSummary.whiteBreakdown.length} sparks cinzas únicas)
          </div>
          <div className="flex flex-wrap gap-1">
            {lineageSummary.whiteBreakdown.map((wb) => {
              const parts = [];
              if (wb.ownStars > 0) parts.push(`${wb.ownStars}★ Pai`);
              if (wb.gp1Stars > 0) parts.push(`${wb.gp1Stars}★ Avô 1`);
              if (wb.gp2Stars > 0) parts.push(`${wb.gp2Stars}★ Avô 2`);
              return (
                <span
                  key={wb.name}
                  title={parts.join(' + ')}
                  className="text-2xs px-2 py-0.5 rounded-chip bg-subsurface border border-line text-ink font-semibold"
                >
                  <strong className="text-gold-text">{wb.totalStars}★</strong> {wb.name}
                  {parts.length > 1 && (
                    <span className="text-2xs text-ink-secondary ml-1">({parts.join(' + ')})</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2" />
            <Input
              type="text"
              value={whiteSparkSearch}
              onChange={(e) => setWhiteSparkSearch(e.target.value)}
              placeholder={`Filtrar ${allWhiteSparkCatalog.length} White Sparks (skills, cenários, G1)...`}
              className="pl-8 pr-7 py-1.5 text-xs"
            />
            {whiteSparkSearch && (
              <button
                type="button"
                aria-label="Limpar busca de sparks cinzas"
                onClick={() => setWhiteSparkSearch('')}
                className="absolute right-2 top-2 text-ink-muted"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: `Todos (${allWhiteSparkCatalog.length})` },
            ...(umaKitSkillNames.size > 0
              ? [
                  {
                    id: 'uma',
                    label: `Kit de ${activeTargetMaster?.name || 'Uma'} (${umaKitSkillNames.size})`,
                  },
                ]
              : []),
            { id: 'skill', label: `Skills (${skillCount})` },
            { id: 'scenario', label: `Cenários (${scenarioCount})` },
            { id: 'race', label: `Corridas G1 (${raceCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWhiteSparkCategory(tab.id)}
              className={`px-2.5 py-1 rounded-control border text-2xs font-bold transition-colors ${
                whiteSparkCategory === tab.id
                  ? 'bg-stat-group-text border-stat-group-text text-surface'
                  : 'bg-surface border-line text-ink-secondary hover:border-stat-group-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1 pr-1 bg-surface border border-line rounded-control p-2">
          {filteredWhiteCatalog.length === 0 ? (
            <div className="text-xs text-center text-ink-muted py-6">
              Nenhum White Spark encontrado para &quot;{whiteSparkSearch}&quot;. Adicione manualmente
              abaixo se necessário.
            </div>
          ) : (
            filteredWhiteCatalog.map((item) => {
              const selectedEntry = selectedWhiteMap.get(item.name.toLowerCase());
              const isSelected = Boolean(selectedEntry);
              const isInUmaKit = umaKitSkillNames.has(item.name.toLowerCase());
              return (
                <button
                  key={`${item.category}-${item.name}`}
                  type="button"
                  onClick={() => toggleWhiteSpark(item.name)}
                  className={`w-full px-2.5 py-1.5 rounded-control border flex items-center justify-between gap-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-stat-group-bg border-stat-group-text text-stat-group-text'
                      : 'bg-subsurface border-transparent hover:border-line-strong text-ink'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded-chip flex items-center justify-center border shrink-0 ${
                        isSelected
                          ? 'bg-stat-group-text border-stat-group-text text-surface'
                          : 'bg-surface border-line-strong text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="text-xs font-semibold truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isInUmaKit && (
                      <span className="text-2xs px-1.5 py-0.5 rounded-chip bg-turf-bg text-turf font-bold">
                        Kit Uma
                      </span>
                    )}
                    {item.role && (
                      <span className="text-2xs px-1.5 py-0.5 rounded-chip bg-sky-bg text-sky font-semibold">
                        {formatSkillRoleLabel(item.role)}
                      </span>
                    )}
                    <span
                      className={`text-2xs px-1.5 py-0.5 rounded-chip font-bold ${
                        item.category === 'scenario'
                          ? 'bg-gold-bg text-gold-text'
                          : item.category === 'race'
                            ? 'bg-sakura-bg text-sakura'
                            : 'bg-subsurface text-ink-secondary'
                      }`}
                    >
                      {WHITE_CATEGORY_LABELS[item.category] || 'Skill'}
                    </span>
                    {isSelected && (
                      <span className="text-2xs font-black text-gold-text ml-0.5">
                        {selectedEntry.stars}★
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          type="text"
          value={customWhiteSpark}
          onChange={(e) => setCustomWhiteSpark(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustomWhiteSpark();
            }
          }}
          placeholder="Não encontrou na lista? Digite o nome exato para adicionar..."
          className="flex-1 py-1.5 text-xs"
        />
        <Button
          type="button"
          variant="tertiary"
          size="xs"
          disabled={!isValidWhiteSparkName(customWhiteSpark)}
          onClick={handleAddCustomWhiteSpark}
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </Button>
      </div>
    </div>
  );
}
