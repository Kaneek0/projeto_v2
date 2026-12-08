import { useMemo, useRef } from 'react';
import {
  buildInventoryExportPayload,
  parseInventoryImportPayload,
} from '../../storage/index.js';
import { getSupportCardLevel } from '../../components/gameVisualHelpers';
import { sanitizeParentItem } from './inventoryStorage';

export function useInventoryTransfer({
  repo,
  dispatch,
  ownedUmas,
  ownedCards,
  ownedParents,
  arenaStyleOverrides,
  setArenaStyleOverrides,
  transfer,
  refreshMeta,
  onStatus,
  onAfterImport,
}) {
  const importFileInputRef = useRef(null);

  const inventoryExportJson = useMemo(() => {
    const payload = buildInventoryExportPayload({
      ownedUmas,
      ownedCards,
      ownedParents,
      arenaStyleOverrides,
      customUmas: repo.getCustomUmas(),
      customCards: repo.getCustomCards(),
      repo,
      exportedAt: transfer.exportTimestamp || undefined,
    });
    return JSON.stringify(payload, null, 2);
  }, [ownedUmas, ownedCards, ownedParents, arenaStyleOverrides, transfer.exportTimestamp, repo]);

  const parsedImportPreview = useMemo(() => {
    if (!transfer.importText.trim()) return null;
    return parseInventoryImportPayload(transfer.importText, {
      repo,
      sanitizeParentItem: (item, idx) => sanitizeParentItem(repo, item, idx),
      getSupportCardLevel,
    });
  }, [transfer.importText, repo]);

  const openTransferModal = (tab = 'export') => {
    dispatch({
      type: 'PATCH_GROUP',
      group: 'transfer',
      payload: {
        isOpen: true,
        tab,
        exportCopied: false,
        exportTimestamp: new Date().toISOString(),
        importFileName: tab === 'import' ? '' : transfer.importFileName,
      },
    });
  };

  const handleDownloadInventory = () => {
    try {
      const blob = new Blob([inventoryExportJson], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `carotlabs-inventario-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onStatus({
        type: 'success',
        text: `Inventário exportado (${ownedUmas.length} cavalinhas e ${ownedCards.length} cartas).`,
      });
    } catch {
      onStatus({
        type: 'error',
        text: 'Não foi possível iniciar o download automático. Use "Copiar JSON" abaixo.',
      });
    }
  };

  const handleCopyInventoryJson = async () => {
    try {
      await navigator.clipboard.writeText(inventoryExportJson);
      dispatch({ type: 'SET_SUB_FIELD', group: 'transfer', field: 'exportCopied', value: true });
      setTimeout(() => {
        dispatch({ type: 'SET_SUB_FIELD', group: 'transfer', field: 'exportCopied', value: false });
      }, 2000);
    } catch {
      onStatus({
        type: 'error',
        text: 'Não foi possível copiar automaticamente. Selecione e copie o código JSON manualmente.',
      });
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    dispatch({
      type: 'SET_SUB_FIELD',
      group: 'transfer',
      field: 'importFileName',
      value: file.name,
    });
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      dispatch({
        type: 'SET_SUB_FIELD',
        group: 'transfer',
        field: 'importText',
        value: content,
      });
    };
    reader.onerror = () => {
      onStatus({ type: 'error', text: 'Erro ao ler o arquivo selecionado.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    const result = parseInventoryImportPayload(transfer.importText, {
      repo,
      sanitizeParentItem: (item, idx) => sanitizeParentItem(repo, item, idx),
      getSupportCardLevel,
    });
    if (!result.ok) return;

    if (
      (result.customUmas && result.customUmas.length > 0) ||
      (result.customCards && result.customCards.length > 0) ||
      transfer.importMode === 'replace'
    ) {
      repo.importCustomItems({
        customUmas: result.customUmas || [],
        customCards: result.customCards || [],
        mode: transfer.importMode,
      });
      if (refreshMeta) refreshMeta();
    }

    let nextUmas;
    let nextCards;
    let nextParents;
    let nextArenaOverrides;

    if (transfer.importMode === 'replace') {
      nextUmas = result.umas;
      nextCards = result.cards;
      nextParents = result.parents || [];
      nextArenaOverrides = result.arenaStyleOverrides || {};
    } else {
      const mergedUmas = new Map(ownedUmas.map((u) => [u.umaId, u]));
      result.umas.forEach((u) => mergedUmas.set(u.umaId, u));
      nextUmas = Array.from(mergedUmas.values());

      const mergedCards = new Map(ownedCards.map((c) => [c.cardId, c]));
      result.cards.forEach((c) => mergedCards.set(c.cardId, c));
      nextCards = Array.from(mergedCards.values());

      const mergedParents = new Map(ownedParents.map((p) => [p.id, p]));
      (result.parents || []).forEach((p) => mergedParents.set(p.id, p));
      nextParents = Array.from(mergedParents.values());

      nextArenaOverrides = {
        ...arenaStyleOverrides,
        ...(result.arenaStyleOverrides || {}),
      };
    }

    dispatch({
      type: 'PATCH',
      payload: {
        deletedBackup: {
          type: 'inventory',
          umas: ownedUmas,
          cards: ownedCards,
          parents: ownedParents,
          arenaStyleOverrides,
        },
        ownedUmas: nextUmas,
        ownedCards: nextCards,
        ownedParents: nextParents,
        selectedDeleteUmaIds: [],
        selectedDeleteCardIds: [],
        selectedDeleteParentIds: [],
        transfer: {
          ...transfer,
          isOpen: false,
          importText: '',
          importFileName: '',
        },
      },
    });
    setArenaStyleOverrides(nextArenaOverrides);
    if (onAfterImport) onAfterImport(nextUmas);

    const skippedTotal = result.skippedUmas + result.skippedCards + (result.skippedParents || 0);
    onStatus({
      type: 'success',
      canUndo: true,
      text: `Inventário ${transfer.importMode === 'replace' ? 'substituído' : 'mesclado'}: ${result.umas.length} cavalinhas, ${result.cards.length} cartas e ${(result.parents || []).length} parentes importados${skippedTotal > 0 ? ` (${skippedTotal} IDs desconhecidos ignorados)` : ''}.`,
    });
  };

  return {
    importFileInputRef,
    inventoryExportJson,
    parsedImportPreview,
    openTransferModal,
    handleDownloadInventory,
    handleCopyInventoryJson,
    handleImportFileChange,
    handleConfirmImport,
  };
}
