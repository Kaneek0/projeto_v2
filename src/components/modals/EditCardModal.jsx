import React from 'react';
import { X } from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardStatsStrip,
} from '../GameVisuals';
import { getSupportCardLevel } from '../gameVisualHelpers';
import { Button, Panel } from '../ui';

export default function EditCardModal({
  engine,
  editingCard,
  setEditingCard,
  editingCardMaster,
  editingCardLevelInfo,
  handleSaveCardEdit,
}) {
  if (!editingCardMaster) return null;

  const rarity = editingCardMaster.rarity || 'SR';
  const { level: currentLv, lbCap } = editingCardLevelInfo;
  const lbStats =
    editingCardMaster.effectsByLB?.[String(editingCard.uncapLevel)] ||
    editingCardMaster.effectsByLB?.['0'] ||
    {};
  const previewPower = engine.calculateCardPowerScore(
    {
      cardId: editingCard.cardId,
      uncapLevel: editingCard.uncapLevel,
      cardLevel: currentLv,
    },
    'Mile'
  );

  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-sky-solid rounded-card max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-paper">
        <div className="flex justify-between items-center border-b border-line pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <SupportCardThumb
              master={editingCardMaster}
              size="md"
              uncapLevel={editingCard.uncapLevel}
              cardLevel={currentLv}
            />
            <div className="min-w-0">
              {editingCardMaster.title && (
                <div className="text-2xs text-sakura font-semibold truncate">
                  [{editingCardMaster.title}]
                </div>
              )}
              <h3 className="font-display font-extrabold text-lg text-ink truncate">
                {editingCardMaster.name}
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-ink-secondary mt-0.5">
                <SupportTypeIcon type={editingCardMaster.cardType} size="2xs" />
                <span>
                  {rarity} · {editingCardMaster.cardType}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar edição de carta"
            onClick={() => setEditingCard(null)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-ink-secondary uppercase block">
              Nível de Uncap (Limit Break)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4].map((lb) => {
                const active = editingCard.uncapLevel === lb;
                const capForLb = getSupportCardLevel(rarity, lb).lbCap;
                return (
                  <button
                    key={lb}
                    type="button"
                    onClick={() => {
                      const { lbCap: nextCap } = getSupportCardLevel(rarity, lb);
                      setEditingCard((prev) => ({
                        ...prev,
                        uncapLevel: lb,
                        cardLevel: Math.min(Number(prev.cardLevel) || nextCap, nextCap),
                      }));
                    }}
                    className={`py-2 px-1 rounded-control border text-center transition-colors ${
                      active
                        ? 'bg-stat-speed-bg border-sky-solid text-stat-speed-text'
                        : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
                    }`}
                  >
                    <div className="text-xs font-black">{lb === 4 ? 'MLB' : `${lb}LB`}</div>
                    <div className="text-2xs text-sky font-semibold font-mono">
                      Lv {capForLb}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Panel variant="subpanel" className="space-y-2.5 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-ink-secondary uppercase">
                Nível da Carta
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: 1 }))}
                  className="text-2xs font-bold px-2.5 py-0.5 rounded-chip bg-surface border border-line-strong text-ink-secondary hover:text-ink"
                >
                  Min (1)
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: lbCap }))}
                  className="text-2xs font-bold px-2.5 py-0.5 rounded-chip bg-stat-speed-bg border border-sky-solid/40 text-stat-speed-text hover:opacity-90"
                >
                  Max ({lbCap})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={lbCap}
                value={currentLv}
                onChange={(e) =>
                  setEditingCard((prev) => ({
                    ...prev,
                    cardLevel: Math.max(1, Math.min(lbCap, Number(e.target.value) || 1)),
                  }))
                }
                className="flex-1 accent-sky-solid cursor-pointer"
              />
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs font-bold text-ink-secondary">Lv</span>
                <input
                  type="number"
                  min={1}
                  max={lbCap}
                  value={currentLv}
                  onChange={(e) => {
                    const rawVal = Number(e.target.value);
                    setEditingCard((prev) => ({
                      ...prev,
                      cardLevel: Number.isFinite(rawVal)
                        ? Math.max(1, Math.min(lbCap, Math.round(rawVal)))
                        : 1,
                    }));
                  }}
                  className="w-14 bg-surface border border-line-strong rounded-chip px-2 py-1 text-center text-sm font-black font-mono text-sky tabular-nums"
                />
                <span className="text-xs font-bold text-ink-muted font-mono">
                  / {lbCap}
                </span>
              </div>
            </div>
          </Panel>

          <SupportCardStatsStrip
            master={editingCardMaster}
            stats={lbStats}
            uncapLevel={editingCard.uncapLevel}
            powerScore={previewPower}
            variant="grid"
          />
        </div>

        <Button type="button" variant="primary" size="lg" onClick={handleSaveCardEdit} className="w-full">
          Salvar Alterações
        </Button>
      </div>
    </div>
  );
}
