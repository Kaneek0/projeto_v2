import React from 'react';
import { Search, X, Sparkles } from 'lucide-react';
import { UmaAvatar } from '../../GameVisuals';
import { Input } from '../../ui';
import { PARENT_BLUE_STATS, PARENT_PINK_APTITUDES } from './parentConstants';

export default function ParentGrandparentsSection({
  repo,
  legacyOrigin,
  hasGrandparents,
  lineageSummary,
  activeGrandparentPicker,
  setActiveGrandparentPicker,
  grandparentSearch,
  setGrandparentSearch,
  eligibleGrandparentUmas,
  selectGrandparentUma,
  updateGrandparentSlot,
  effectiveWhiteTarget,
  focusWhiteSparkTarget,
}) {
  return (
    <div className="bg-stat-group-bg border border-stat-group-text/40 rounded-card p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-extrabold text-stat-group-text uppercase flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-stat-group-text" />
            Legacy Origin — Avós (Sub-Legacies)
          </h4>
          <p className="text-2xs text-ink-secondary">
            Adicione os 2 avós desta cavalinha com seus Blue, Pink e Unique Sparks para somar a
            linhagem completa e calcular afinidade.
          </p>
        </div>
      </div>

      {hasGrandparents && (
        <div className="bg-surface border border-stat-group-text/40 rounded-control px-3 py-2 flex flex-wrap items-center gap-2 text-2xs">
          <span className="font-extrabold text-stat-group-text">Total da Linhagem:</span>
          <span className="px-2 py-0.5 rounded-chip bg-sky-bg border border-sky font-extrabold text-sky">
            Blue ({lineageSummary.totalBlueStars}★): {lineageSummary.blueSummaryLabel}
          </span>
          <span className="px-2 py-0.5 rounded-chip bg-sakura-bg border border-sakura font-extrabold text-sakura">
            Pink ({lineageSummary.totalPinkStars}★): {lineageSummary.pinkSummaryLabel}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[0, 1].map((slotIdx) => {
          const gp = legacyOrigin[slotIdx];
          const gpMaster = gp?.umaId ? repo.getUma(gp.umaId) : null;
          const isPicking = activeGrandparentPicker === slotIdx;
          return (
            <div
              key={`grandparent-slot-${slotIdx}`}
              className="bg-surface border border-line rounded-control p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-2xs font-black uppercase text-stat-group-text">
                  Avô {slotIdx + 1} (Legacy {slotIdx + 1})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGrandparentSearch('');
                      setActiveGrandparentPicker(isPicking ? null : slotIdx);
                    }}
                    className="px-2.5 py-1 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-2xs font-bold text-stat-group-text hover:bg-stat-group-bg"
                  >
                    {isPicking ? 'Fechar lista' : gpMaster ? 'Trocar Avô' : 'Selecionar Avô'}
                  </button>
                  {gpMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPicking) setActiveGrandparentPicker(null);
                        updateGrandparentSlot(slotIdx, null);
                      }}
                      className="px-2 py-1 rounded-control bg-sakura-bg border border-sakura text-2xs font-bold text-sakura"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>

              {isPicking && (
                <div className="space-y-1.5 p-2 rounded-control bg-subsurface border border-stat-group-text/40">
                  <div className="relative">
                    <Search className="w-3 h-3 text-ink-muted absolute left-2.5 top-2" />
                    <Input
                      type="text"
                      value={grandparentSearch}
                      onChange={(e) => setGrandparentSearch(e.target.value)}
                      placeholder={`Buscar Avô ${slotIdx + 1}...`}
                      className="pl-7 pr-6 py-1 text-2xs"
                    />
                    {grandparentSearch && (
                      <button
                        type="button"
                        aria-label="Limpar busca de avô"
                        onClick={() => setGrandparentSearch('')}
                        className="absolute right-2 top-1.5 text-ink-muted"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    {eligibleGrandparentUmas.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => selectGrandparentUma(slotIdx, u)}
                        className={`w-full px-2 py-1.5 rounded-control border flex items-center gap-2 text-left text-2xs transition-colors ${
                          gp?.umaId === u.id
                            ? 'bg-stat-group-bg border-stat-group-text'
                            : 'bg-surface border-line hover:border-stat-group-text'
                        }`}
                      >
                        <UmaAvatar master={u} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-ink truncate">{u.name}</div>
                          {u.title && (
                            <div className="text-2xs text-ink-secondary truncate">[{u.title}]</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!gpMaster ? (
                <div className="text-2xs text-ink-muted py-2 text-center bg-subsurface rounded-control border border-dashed border-line-strong">
                  Nenhum avô selecionado neste slot.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UmaAvatar master={gpMaster} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-ink truncate">
                        {gpMaster.name}
                      </div>
                      <div className="text-2xs text-ink-secondary break-words">
                        {gpMaster.title ? `[${gpMaster.title}]` : ''}
                        {gpMaster.uniqueSkillName ? ` · Ult: ${gpMaster.uniqueSkillName}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-2xs font-bold text-sky uppercase">
                      Blue Spark do Avô {slotIdx + 1}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Atributo de Blue Spark do Avô ${slotIdx + 1}`}
                        value={gp.blueStat || 'Power'}
                        onChange={(e) =>
                          updateGrandparentSlot(slotIdx, {
                            ...gp,
                            blueStat: e.target.value,
                          })
                        }
                        className="flex-1 bg-subsurface border border-line-strong rounded-control px-2 py-1 text-2xs font-bold text-ink"
                      >
                        {PARENT_BLUE_STATS.map((st) => (
                          <option key={st} value={st}>
                            {st === 'Wisdom' ? 'Wit' : st}
                          </option>
                        ))}
                      </select>
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => updateGrandparentSlot(slotIdx, { ...gp, blueStars: n })}
                          className={`px-2 py-1 rounded-control border text-2xs font-black ${
                            (gp.blueStars || 3) === n
                              ? 'bg-sky-solid border-sky-solid text-sky-on'
                              : 'bg-subsurface border-line text-ink-secondary'
                          }`}
                        >
                          {n}★
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-1.5 items-center">
                    <div className="col-span-7">
                      <div className="text-2xs font-bold text-sakura uppercase mb-0.5">
                        Pink Spark
                      </div>
                      <div className="flex items-center gap-1">
                        <select
                          aria-label={`Aptidão de Pink Spark do Avô ${slotIdx + 1}`}
                          value={gp.pinkAptitude || 'Mile'}
                          onChange={(e) =>
                            updateGrandparentSlot(slotIdx, {
                              ...gp,
                              pinkAptitude: e.target.value,
                            })
                          }
                          className="flex-1 min-w-0 bg-subsurface border border-line-strong rounded-control px-1.5 py-1 text-2xs font-bold text-ink"
                        >
                          {PARENT_PINK_APTITUDES.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Estrelas de Pink Spark do Avô ${slotIdx + 1}`}
                          value={gp.pinkStars || 2}
                          onChange={(e) =>
                            updateGrandparentSlot(slotIdx, {
                              ...gp,
                              pinkStars: Number(e.target.value) || 2,
                            })
                          }
                          className="w-14 bg-subsurface border border-line-strong rounded-control px-1 py-1 text-2xs font-bold text-sakura"
                        >
                          {[1, 2, 3].map((n) => (
                            <option key={n} value={n}>
                              {n}★
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="col-span-5">
                      <div className="text-2xs font-bold text-gold-text uppercase mb-0.5">
                        Única
                      </div>
                      <select
                        aria-label={`Estrelas de Skill Única do Avô ${slotIdx + 1}`}
                        value={gp.uniqueStars || 2}
                        onChange={(e) =>
                          updateGrandparentSlot(slotIdx, {
                            ...gp,
                            uniqueStars: Number(e.target.value) || 2,
                          })
                        }
                        className="w-full bg-subsurface border border-line-strong rounded-control px-1.5 py-1 text-2xs font-bold text-gold-text"
                      >
                        {[1, 2, 3].map((n) => (
                          <option key={n} value={n}>
                            {n}★ Única
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-line space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xs font-bold text-ink-secondary uppercase">
                        Sparks Cinzas ({(gp.whiteSparks || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() => focusWhiteSparkTarget(`gp${slotIdx}`)}
                        className={`px-2 py-0.5 rounded-chip border text-2xs font-extrabold transition-colors ${
                          effectiveWhiteTarget === `gp${slotIdx}`
                            ? 'bg-stat-group-text border-stat-group-text text-surface'
                            : 'bg-subsurface border-line text-stat-group-text hover:border-stat-group-text'
                        }`}
                      >
                        {effectiveWhiteTarget === `gp${slotIdx}`
                          ? 'Editando abaixo'
                          : 'Selecionar cinzas'}
                      </button>
                    </div>
                    {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {gp.whiteSparks.map((gws) => (
                          <span
                            key={gws.name}
                            className="text-2xs px-1.5 py-0.5 rounded-chip bg-subsurface border border-line text-ink-secondary font-semibold"
                          >
                            <strong className="text-gold-text">{gws.stars}★</strong> {gws.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-2xs text-ink-muted italic">
                        Nenhuma spark cinza selecionada para o Avô {slotIdx + 1}.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
