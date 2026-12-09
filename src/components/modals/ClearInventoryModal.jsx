import React from 'react';
import { X, Trash2, AlertCircle } from 'lucide-react';
import { Button } from '../ui';

export default function ClearInventoryModal({
  ownedUmas,
  ownedCards,
  ownedParents = [],
  setIsClearInventoryModalOpen,
  clearInventoryScope,
  setClearInventoryScope,
  handleConfirmClearInventory,
}) {
  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-sakura-solid rounded-card max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 space-y-4 shadow-paper">
        <div className="flex justify-between items-start gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-control bg-stat-guts-bg border border-sakura-solid/35 text-stat-guts-text">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink">
                Limpar Inventário
              </h3>
              <p className="text-xs text-ink-secondary">
                Escolha o que deseja remover do seu perfil atual.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar modal de limpeza"
            onClick={() => setIsClearInventoryModalOpen(false)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={ownedUmas.length === 0 && ownedCards.length === 0 && ownedParents.length === 0}
            onClick={() => setClearInventoryScope('all')}
            className={`w-full p-3 rounded-control border text-left transition-colors ${
              clearInventoryScope === 'all'
                ? 'bg-stat-guts-bg border-sakura-solid text-ink'
                : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
            }`}
          >
            <div className="text-xs font-bold flex flex-wrap items-center justify-between gap-1.5">
              <span>Limpar Tudo (Umas, Cartas e Parentes)</span>
              <span className="text-2xs font-bold text-stat-guts-text font-mono">
                {ownedUmas.length} Umas · {ownedCards.length} Cartas · {ownedParents.length} Parentes
              </span>
            </div>
            <div className="text-2xs text-ink-secondary mt-0.5">
              Zera todo o inventário para começar ou importar do zero.
            </div>
          </button>

          <button
            type="button"
            disabled={ownedUmas.length === 0}
            onClick={() => setClearInventoryScope('umas')}
            className={`w-full p-3 rounded-control border text-left transition-colors ${
              ownedUmas.length === 0
                ? 'bg-subsurface/60 border-line text-ink-muted cursor-not-allowed'
                : clearInventoryScope === 'umas'
                  ? 'bg-stat-guts-bg border-sakura-solid text-ink'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Apenas Cavalinhas</span>
              <span className="text-2xs font-bold text-sakura font-mono">
                {ownedUmas.length} Umas
              </span>
            </div>
            <div className="text-2xs text-ink-secondary mt-0.5">
              Remove todas as Umas e mantém suas cartas e parentes.
            </div>
          </button>

          <button
            type="button"
            disabled={ownedCards.length === 0}
            onClick={() => setClearInventoryScope('cards')}
            className={`w-full p-3 rounded-control border text-left transition-colors ${
              ownedCards.length === 0
                ? 'bg-subsurface/60 border-line text-ink-muted cursor-not-allowed'
                : clearInventoryScope === 'cards'
                  ? 'bg-stat-speed-bg border-sky-solid text-ink'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Apenas Cartas de Suporte</span>
              <span className="text-2xs font-bold text-sky font-mono">
                {ownedCards.length} Cartas
              </span>
            </div>
            <div className="text-2xs text-ink-secondary mt-0.5">
              Remove todas as cartas e mantém suas cavalinhas e parentes.
            </div>
          </button>

          <button
            type="button"
            disabled={ownedParents.length === 0}
            onClick={() => setClearInventoryScope('parents')}
            className={`w-full p-3 rounded-control border text-left transition-colors ${
              ownedParents.length === 0
                ? 'bg-subsurface/60 border-line text-ink-muted cursor-not-allowed'
                : clearInventoryScope === 'parents'
                  ? 'bg-stat-group-bg border-stat-group-text text-ink'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Apenas Cavalinhas de Parentes</span>
              <span className="text-2xs font-bold text-stat-group-text font-mono">
                {ownedParents.length} Parentes
              </span>
            </div>
            <div className="text-2xs text-ink-secondary mt-0.5">
              Remove todos os parentes cadastrados e mantém Umas e cartas.
            </div>
          </button>
        </div>

        <div className="bg-stat-power-bg border border-gold-solid/40 rounded-control px-3 py-2 text-2xs text-stat-power-text flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Você ainda poderá clicar em <strong>Desfazer</strong> no aviso superior logo após
            confirmar.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            onClick={() => setIsClearInventoryModalOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={handleConfirmClearInventory}
          >
            <Trash2 className="w-3.5 h-3.5" /> Confirmar Limpeza
          </Button>
        </div>
      </div>
    </div>
  );
}
