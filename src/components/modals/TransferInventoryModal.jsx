import React from 'react';
import { X, Check, Download, Upload, Copy, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button, Panel, Textarea } from '../ui';

export default function TransferInventoryModal({
  ownedUmas,
  ownedCards,
  ownedParents = [],
  setIsTransferModalOpen,
  transferTab,
  setTransferTab,
  handleDownloadInventory,
  handleCopyInventoryJson,
  exportCopied,
  inventoryExportJson,
  importFileInputRef,
  handleImportFileChange,
  importFileName,
  setImportFileName,
  importText,
  setImportText,
  parsedImportPreview,
  importMode,
  setImportMode,
  handleConfirmImport,
}) {
  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-turf-solid rounded-card max-w-2xl w-full max-h-[90dvh] overflow-y-auto flex flex-col p-3.5 sm:p-5 space-y-4 shadow-paper">
        <div className="flex justify-between items-start gap-3 border-b border-line pb-3">
          <div>
            <h3 className="font-display font-extrabold text-lg text-ink">
              Importar &amp; Exportar Inventário
            </h3>
            <p className="text-xs text-ink-secondary">
              Faça backup das suas cavalinhas e cartas em JSON ou restaure em outro navegador.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar modal de backup"
            onClick={() => setIsTransferModalOpen(false)}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex bg-subsurface p-1 rounded-control border border-line gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTransferTab('export')}
            className={`flex-1 py-2 rounded-control flex items-center justify-center gap-2 transition-colors ${
              transferTab === 'export'
                ? 'bg-turf-solid text-turf-on shadow-paper-pressed'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> Exportar Inventário
          </button>
          <button
            type="button"
            onClick={() => setTransferTab('import')}
            className={`flex-1 py-2 rounded-control flex items-center justify-center gap-2 transition-colors ${
              transferTab === 'import'
                ? 'bg-sky-solid text-sky-on shadow-paper-pressed'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Importar Inventário
          </button>
        </div>

        {transferTab === 'export' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <Panel variant="subpanel" className="p-3.5">
                <div className="text-2xs font-bold text-ink-secondary uppercase">
                  Cavalinhas no Backup
                </div>
                <div className="text-2xl font-black font-mono text-sakura mt-0.5 tabular-nums">
                  {ownedUmas.length}
                </div>
              </Panel>
              <Panel variant="subpanel" className="p-3.5">
                <div className="text-2xs font-bold text-ink-secondary uppercase">
                  Cartas no Backup
                </div>
                <div className="text-2xl font-black font-mono text-sky mt-0.5 tabular-nums">
                  {ownedCards.length}
                </div>
              </Panel>
              <Panel variant="subpanel" className="p-3.5">
                <div className="text-2xs font-bold text-ink-secondary uppercase">
                  Parentes no Backup
                </div>
                <div className="text-2xl font-black font-mono text-stat-group-text mt-0.5 tabular-nums">
                  {ownedParents.length}
                </div>
              </Panel>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="primary"
                onClick={handleDownloadInventory}
                className="min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[180px]"
              >
                <Download className="w-4 h-4" /> Baixar Arquivo (.json)
              </Button>
              <Button
                type="button"
                variant="tertiary"
                onClick={handleCopyInventoryJson}
                className="min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[180px]"
              >
                {exportCopied ? (
                  <>
                    <Check className="w-4 h-4 text-turf" /> JSON Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-ink-secondary" /> Copiar Código JSON
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="text-2xs font-bold text-ink-secondary uppercase block">
                Pré-visualização do JSON
              </label>
              <Textarea
                readOnly
                value={inventoryExportJson}
                rows={9}
                onClick={(e) => e.target.select()}
                className="p-3 text-2xs font-mono resize-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Panel variant="subpanel" className="flex flex-wrap items-center justify-between gap-2 p-3.5">
              <div>
                <div className="text-xs font-bold text-ink">
                  Carregar arquivo de backup (.json)
                </div>
                <div className="text-2xs text-ink-secondary">
                  {importFileName
                    ? `Arquivo selecionado: ${importFileName}`
                    : 'Selecione um arquivo exportado anteriormente ou cole o JSON abaixo.'}
                </div>
              </div>
              <input
                ref={importFileInputRef}
                type="file"
                accept=".json,application/json,text/plain"
                onChange={handleImportFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="sky"
                size="sm"
                onClick={() => importFileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" /> Escolher Arquivo
              </Button>
            </Panel>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-2xs font-bold text-ink-secondary uppercase">
                  Ou cole o código JSON aqui
                </label>
                {importText && (
                  <button
                    type="button"
                    onClick={() => {
                      setImportText('');
                      setImportFileName('');
                    }}
                    className="text-2xs font-bold text-ink-secondary hover:text-ink"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <Textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={6}
                placeholder='{"schemaVersion": 1, "owned_umas": [...], "owned_cards": [...], "owned_parents": [...]}'
                className="p-3 text-2xs font-mono resize-none"
              />
            </div>

            {parsedImportPreview && !parsedImportPreview.ok && (
              <div className="bg-gold-bg border border-gold-solid/50 rounded-control px-3.5 py-2.5 flex items-center gap-2 text-xs text-gold-text font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 text-gold-text" />
                <span>{parsedImportPreview.error}</span>
              </div>
            )}

            {parsedImportPreview?.ok && (
              <div className="bg-turf-bg border border-turf-solid/50 rounded-control p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-turf">
                    <CheckCircle2 className="w-4 h-4 text-turf" />
                    <span>
                      Backup válido: {parsedImportPreview.umas.length} cavalinhas,{' '}
                      {parsedImportPreview.cards.length} cartas e{' '}
                      {(parsedImportPreview.parents || []).length} parentes
                    </span>
                  </div>
                  {parsedImportPreview.skippedUmas +
                    parsedImportPreview.skippedCards +
                    (parsedImportPreview.skippedParents || 0) >
                    0 && (
                    <span className="text-2xs font-semibold text-gold-text">
                      {parsedImportPreview.skippedUmas +
                        parsedImportPreview.skippedCards +
                        (parsedImportPreview.skippedParents || 0)}{' '}
                      IDs desconhecidos serão ignorados
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="text-2xs font-bold text-ink-secondary uppercase">
                    Modo de importação
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('merge')}
                      className={`p-3 rounded-control border text-left transition-colors ${
                        importMode === 'merge'
                          ? 'bg-surface border-sky-solid text-ink ring-1 ring-sky-solid'
                          : 'bg-subsurface border-line-strong text-ink-secondary'
                      }`}
                    >
                      <div className="text-xs font-bold">Mesclar com atual</div>
                      <div className="text-2xs text-ink-secondary">
                        Adiciona novas e atualiza níveis das repetidas.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`p-3 rounded-control border text-left transition-colors ${
                        importMode === 'replace'
                          ? 'bg-surface border-sakura-solid text-ink ring-1 ring-sakura-solid'
                          : 'bg-subsurface border-line-strong text-ink-secondary'
                      }`}
                    >
                      <div className="text-xs font-bold">Substituir tudo</div>
                      <div className="text-2xs text-ink-secondary">
                        Substitui todo o inventário atual pelos itens importados.
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setIsTransferModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!parsedImportPreview?.ok}
                onClick={handleConfirmImport}
              >
                Confirmar Importação
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
