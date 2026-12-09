import React from 'react';
import { X } from 'lucide-react';
import {
  UmaAvatar,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
} from '../GameVisuals';
import { Button, Select } from '../ui';

export default function EditUmaModal({
  editingUma,
  setEditingUma,
  editingUmaMaster,
  editingUmaMinStars,
  handleSaveUmaEdit,
}) {
  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-turf-solid rounded-card max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-paper">
        <div className="flex justify-between items-center border-b border-line pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <UmaAvatar
              master={editingUmaMaster}
              size="sm"
              starLevel={Math.max(editingUma.starUnlock, editingUmaMinStars)}
              potentialLevel={editingUma.potentialLevel}
            />
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-lg text-ink truncate">
                {editingUmaMaster?.name}
              </h3>
              {editingUmaMaster?.title && (
                <div className="text-xs text-sakura font-semibold truncate">
                  [{editingUmaMaster.title}]
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar edição de cavalinha"
            onClick={() => setEditingUma(null)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="edit-uma-star" className="text-xs font-bold text-ink-secondary uppercase">
              Star Unlock
            </label>
            <Select
              id="edit-uma-star"
              aria-label="Star Unlock"
              value={Math.max(editingUma.starUnlock, editingUmaMinStars)}
              onChange={(e) =>
                setEditingUma({
                  ...editingUma,
                  starUnlock: Math.max(Number(e.target.value), editingUmaMinStars),
                })
              }
              className="mt-1 py-2.5 font-bold"
            >
              {[1, 2, 3, 4, 5]
                .filter((s) => s >= editingUmaMinStars)
                .map((s) => (
                  <option key={s} value={s}>
                    {s}★
                  </option>
                ))}
            </Select>
          </div>

          <UmaStarStatsBar
            master={editingUmaMaster}
            starLevel={Math.max(editingUma.starUnlock, editingUmaMinStars)}
            layout="rows"
          />
          <UmaAptitudesPanel master={editingUmaMaster} />

          <div>
            <label htmlFor="edit-uma-potential" className="text-xs font-bold text-ink-secondary uppercase">
              Awakening Potential
            </label>
            <Select
              id="edit-uma-potential"
              aria-label="Awakening Potential"
              value={editingUma.potentialLevel}
              onChange={(e) =>
                setEditingUma({ ...editingUma, potentialLevel: Number(e.target.value) })
              }
              className="mt-1 py-2.5 font-bold"
            >
              {[1, 2, 3, 4, 5].map((p) => (
                <option key={p} value={p}>
                  Level {p}
                </option>
              ))}
            </Select>
          </div>

          <UmaAwakeningSkillsList
            master={editingUmaMaster}
            potentialLevel={editingUma.potentialLevel}
          />
        </div>

        <Button type="button" variant="primary" size="lg" onClick={handleSaveUmaEdit} className="w-full">
          Salvar Alterações
        </Button>
      </div>
    </div>
  );
}
