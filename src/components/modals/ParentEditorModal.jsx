import React, { useState, useMemo, useRef } from 'react';
import { Search, X, Check, Sparkles } from 'lucide-react';
import { getAllWhiteSparksCatalog } from '../../engine/SkillRecommender';
import {
  computeParentLineageSummary,
  isValidWhiteSparkName,
  normalizeWhiteSparksList,
} from '../../engine/UmaMoeParentHelper';
import { UmaAvatar } from '../GameVisuals';
import { Button, Input, Panel, formatSkillRoleLabel } from '../ui';
import { PARENT_BLUE_STATS, PARENT_PINK_APTITUDES } from './parent/parentConstants';
import ParentGrandparentsSection from './parent/ParentGrandparentsSection';
import ParentWhiteSparksSection from './parent/ParentWhiteSparksSection';

export default function ParentEditorModal({
  repo,
  ownedUmaIdSet,
  allMasterUmas,
  parentModalState,
  setParentModalState,
  handleSaveParent,
}) {
  const [customWhiteSpark, setCustomWhiteSpark] = useState('');
  const [whiteSparkSearch, setWhiteSparkSearch] = useState('');
  const [whiteSparkCategory, setWhiteSparkCategory] = useState('ALL');
  const [defaultWhiteSparkStars, setDefaultWhiteSparkStars] = useState(2);
  const [whiteSparkTarget, setWhiteSparkTarget] = useState('own');
  const [activeGrandparentPicker, setActiveGrandparentPicker] = useState(null);
  const [grandparentSearch, setGrandparentSearch] = useState('');
  const whiteSparkSectionRef = useRef(null);

  const allWhiteSparkCatalog = useMemo(() => getAllWhiteSparksCatalog(repo), [repo]);

  const draft = parentModalState.draft;
  const selectedMaster = repo.getUma(draft.umaId);
  const q = (parentModalState.search || '').trim().toLowerCase();
  const sortedUmas = [...allMasterUmas].sort((a, b) => {
    const aOwned = ownedUmaIdSet.has(a.id) ? 0 : 1;
    const bOwned = ownedUmaIdSet.has(b.id) ? 0 : 1;
    if (aOwned !== bOwned) return aOwned - bOwned;
    return a.name.localeCompare(b.name);
  });
  const filteredParentUmas = q
    ? sortedUmas.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          (u.title || '').toLowerCase().includes(q) ||
          (u.uniqueSkillName || '').toLowerCase().includes(q)
      )
    : sortedUmas;

  const legacyOrigin = Array.isArray(draft.legacyOrigin)
    ? [draft.legacyOrigin[0] || null, draft.legacyOrigin[1] || null]
    : [null, null];
  const hasGrandparents = Boolean(legacyOrigin[0]?.umaId || legacyOrigin[1]?.umaId);
  const lineageSummary = computeParentLineageSummary({
    ...draft,
    legacyOrigin,
  });

  const gp0Master = legacyOrigin[0]?.umaId ? repo.getUma(legacyOrigin[0].umaId) : null;
  const gp1Master = legacyOrigin[1]?.umaId ? repo.getUma(legacyOrigin[1].umaId) : null;

  const effectiveWhiteTarget =
    whiteSparkTarget === 'gp0' && gp0Master
      ? 'gp0'
      : whiteSparkTarget === 'gp1' && gp1Master
        ? 'gp1'
        : 'own';

  const ownWhiteList = lineageSummary.ownWhiteSparks;
  const gp0WhiteList = lineageSummary.gpWhiteSparks[0] || [];
  const gp1WhiteList = lineageSummary.gpWhiteSparks[1] || [];

  const activeWhiteList =
    effectiveWhiteTarget === 'gp0'
      ? gp0WhiteList
      : effectiveWhiteTarget === 'gp1'
        ? gp1WhiteList
        : ownWhiteList;

  const activeTargetMaster =
    effectiveWhiteTarget === 'gp0'
      ? gp0Master
      : effectiveWhiteTarget === 'gp1'
        ? gp1Master
        : selectedMaster;

  const activeTargetLabel =
    effectiveWhiteTarget === 'gp0'
      ? `Avô 1 (${gp0Master?.name || 'Legacy 1'})`
      : effectiveWhiteTarget === 'gp1'
        ? `Avô 2 (${gp1Master?.name || 'Legacy 2'})`
        : `Cavalinha (${selectedMaster?.name || 'Parent'})`;

  const selectedWhiteMap = new Map(activeWhiteList.map((ws) => [ws.name.toLowerCase(), ws]));

  const umaKitSkillNames = new Set();
  if (activeTargetMaster) {
    (activeTargetMaster.innateSkills || []).forEach((sk) => {
      const n = typeof sk === 'string' ? sk : sk?.skillName;
      if (n) umaKitSkillNames.add(String(n).trim().toLowerCase());
    });
    (activeTargetMaster.awakeningSkills || []).forEach((sk) => {
      if (sk?.skillName && !sk.isGold) {
        umaKitSkillNames.add(String(sk.skillName).trim().toLowerCase());
      }
    });
  }

  const whiteQuery = whiteSparkSearch.trim().toLowerCase();
  const filteredWhiteCatalog = allWhiteSparkCatalog.filter((item) => {
    if (whiteSparkCategory === 'uma') {
      if (!umaKitSkillNames.has(item.name.toLowerCase())) return false;
    } else if (whiteSparkCategory !== 'ALL' && item.category !== whiteSparkCategory) {
      return false;
    }
    if (!whiteQuery) return true;
    return (
      item.name.toLowerCase().includes(whiteQuery) ||
      (item.role || '').toLowerCase().includes(whiteQuery) ||
      formatSkillRoleLabel(item.role).toLowerCase().includes(whiteQuery)
    );
  });

  const skillCount = allWhiteSparkCatalog.filter((i) => i.category === 'skill').length;
  const scenarioCount = allWhiteSparkCatalog.filter((i) => i.category === 'scenario').length;
  const raceCount = allWhiteSparkCatalog.filter((i) => i.category === 'race').length;

  const closeParentModal = () => {
    setCustomWhiteSpark('');
    setWhiteSparkSearch('');
    setWhiteSparkCategory('ALL');
    setWhiteSparkTarget('own');
    setActiveGrandparentPicker(null);
    setGrandparentSearch('');
    setParentModalState(null);
  };

  const updateDraft = (patch) => {
    setParentModalState((prev) =>
      prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev
    );
  };

  const updateGrandparentSlot = (slotIdx, nextSlotValue) => {
    const nextLegacy = [...legacyOrigin];
    nextLegacy[slotIdx] = nextSlotValue;
    const willHaveGrandparents = Boolean(nextLegacy[0]?.umaId || nextLegacy[1]?.umaId);
    const curOwnBlueStars = Number(draft.ownBlueStars ?? draft.blueStars ?? 3);
    const curOwnPinkStars = Number(draft.ownPinkStars ?? draft.pinkStars ?? 3);
    if (!nextSlotValue && whiteSparkTarget === `gp${slotIdx}`) {
      setWhiteSparkTarget('own');
    }
    updateDraft({
      legacyOrigin: nextLegacy,
      ownBlueStars: willHaveGrandparents
        ? Math.min(3, Math.max(1, curOwnBlueStars))
        : curOwnBlueStars,
      ownPinkStars: willHaveGrandparents
        ? Math.min(3, Math.max(1, curOwnPinkStars))
        : curOwnPinkStars,
    });
  };

  const selectGrandparentUma = (slotIdx, umaMaster) => {
    const existing = legacyOrigin[slotIdx];
    updateGrandparentSlot(slotIdx, {
      umaId: umaMaster.id,
      blueStat: existing?.blueStat || draft.ownBlueStat || 'Power',
      blueStars: existing?.blueStars || 3,
      pinkAptitude: existing?.pinkAptitude || draft.ownPinkAptitude || 'Mile',
      pinkStars: existing?.pinkStars || 2,
      uniqueStars: existing?.uniqueStars || 2,
      whiteSparks: normalizeWhiteSparksList(existing?.whiteSparks, 24, 3),
    });
    setActiveGrandparentPicker(null);
    setGrandparentSearch('');
  };

  const setTargetWhiteSparks = (nextList) => {
    const cleaned = normalizeWhiteSparksList(nextList, 24, 3);
    if (effectiveWhiteTarget === 'gp0' && legacyOrigin[0]) {
      const nextLegacy = [...legacyOrigin];
      nextLegacy[0] = { ...legacyOrigin[0], whiteSparks: cleaned };
      updateDraft({ legacyOrigin: nextLegacy });
    } else if (effectiveWhiteTarget === 'gp1' && legacyOrigin[1]) {
      const nextLegacy = [...legacyOrigin];
      nextLegacy[1] = { ...legacyOrigin[1], whiteSparks: cleaned };
      updateDraft({ legacyOrigin: nextLegacy });
    } else {
      updateDraft({ ownWhiteSparks: cleaned });
    }
  };

  const focusWhiteSparkTarget = (targetKey) => {
    setWhiteSparkTarget(targetKey);
    setWhiteSparkCategory('ALL');
    if (whiteSparkSectionRef.current) {
      whiteSparkSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const toggleWhiteSpark = (sparkName) => {
    const clean = String(sparkName || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (selectedWhiteMap.has(key)) {
      setTargetWhiteSparks(activeWhiteList.filter((w) => w.name.toLowerCase() !== key));
    } else if (activeWhiteList.length < 24) {
      setTargetWhiteSparks([...activeWhiteList, { name: clean, stars: defaultWhiteSparkStars }]);
    }
  };

  const setWhiteSparkStars = (sparkName, stars) => {
    const key = String(sparkName || '').toLowerCase();
    setTargetWhiteSparks(
      activeWhiteList.map((w) => (w.name.toLowerCase() === key ? { ...w, stars } : w))
    );
  };

  const handleAddCustomWhiteSpark = () => {
    const clean = customWhiteSpark.trim();
    if (!isValidWhiteSparkName(clean)) return;
    const key = clean.toLowerCase();
    if (!selectedWhiteMap.has(key) && activeWhiteList.length < 24) {
      setTargetWhiteSparks([...activeWhiteList, { name: clean, stars: defaultWhiteSparkStars }]);
    }
    setCustomWhiteSpark('');
  };

  const gpSearchQ = grandparentSearch.trim().toLowerCase();
  const eligibleGrandparentUmas = sortedUmas.filter((u) => {
    if (selectedMaster && u.name === selectedMaster.name) return false;
    if (!gpSearchQ) return true;
    return (
      u.name.toLowerCase().includes(gpSearchQ) ||
      (u.title || '').toLowerCase().includes(gpSearchQ) ||
      (u.uniqueSkillName || '').toLowerCase().includes(gpSearchQ)
    );
  });

  const ownBlueStarsVal = hasGrandparents
    ? Math.min(3, Math.max(1, Number(draft.ownBlueStars ?? draft.blueStars) || 3))
    : Math.min(9, Math.max(1, Number(draft.ownBlueStars ?? draft.blueStars) || 3));
  const ownPinkStarsVal = hasGrandparents
    ? Math.min(3, Math.max(1, Number(draft.ownPinkStars ?? draft.pinkStars) || 3))
    : Math.min(9, Math.max(1, Number(draft.ownPinkStars ?? draft.pinkStars) || 3));

  return (
    <div className="fixed inset-0 tracen-modal-backdrop flex justify-center items-center p-2.5 sm:p-4 z-50">
      <div className="bg-raised border border-line border-t-4 border-t-sakura-solid rounded-card max-w-3xl w-full max-h-[90dvh] overflow-y-auto flex flex-col p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-paper">
        <div className="flex justify-between items-start gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-3 min-w-0">
            {selectedMaster ? (
              <UmaAvatar master={selectedMaster} size="sm" />
            ) : (
              <div className="p-2 rounded-control bg-stat-group-bg border border-stat-group-text/40 text-stat-group-text">
                <Sparkles className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-lg text-ink truncate">
                {parentModalState.mode === 'edit'
                  ? 'Editar Cavalinha de Parente'
                  : 'Cadastrar Cavalinha de Parente'}
              </h3>
              <p className="text-xs text-ink-secondary truncate">
                {selectedMaster
                  ? `${selectedMaster.name}${selectedMaster.title ? ` [${selectedMaster.title}]` : ''}${selectedMaster.uniqueSkillName ? ` · Ult: ${selectedMaster.uniqueSkillName}` : ''}`
                  : 'Selecione a Uma, configure seus Sparks, Legacy Origin (avós) e White Sparks.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar modal de parente"
            onClick={closeParentModal}
            className="p-1.5 rounded-control bg-subsurface border border-line text-ink-secondary hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 sm:overflow-y-auto space-y-4 pr-0 sm:pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateDraft({ source: 'owned' })}
              className={`p-2.5 rounded-control border text-left transition-colors ${
                draft.source !== 'friend'
                  ? 'bg-turf-bg border-turf text-turf'
                  : 'bg-subsurface border-line text-ink-secondary'
              }`}
            >
              <div className="text-xs font-extrabold">Meu Legado (Próprio)</div>
              <div className="text-2xs opacity-85">Uma treinada na sua conta</div>
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ source: 'friend' })}
              className={`p-2.5 rounded-control border text-left transition-colors ${
                draft.source === 'friend'
                  ? 'bg-stat-group-bg border-stat-group-text/40 text-stat-group-text'
                  : 'bg-subsurface border-line text-ink-secondary'
              }`}
            >
              <div className="text-xs font-extrabold">Empréstimo (Friend)</div>
              <div className="text-2xs opacity-85">Parente emprestado de amigo / comunidade</div>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-2xs font-bold text-ink-secondary uppercase block">
              Cavalinha do Parente ({filteredParentUmas.length})
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
              <Input
                type="text"
                value={parentModalState.search || ''}
                onChange={(e) =>
                  setParentModalState((prev) =>
                    prev ? { ...prev, search: e.target.value } : prev
                  )
                }
                placeholder="Buscar cavalinha por nome, título ou skill..."
                className="pl-8 pr-7 py-2 text-xs"
              />
              {parentModalState.search && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() =>
                    setParentModalState((prev) => (prev ? { ...prev, search: '' } : prev))
                  }
                  className="absolute right-2.5 top-2.5 text-ink-muted"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {filteredParentUmas.map((u) => {
                const selected = draft.umaId === u.id;
                const isOwned = ownedUmaIdSet.has(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => updateDraft({ umaId: u.id })}
                    className={`w-full px-2.5 py-2 rounded-control border flex items-center gap-2.5 text-left transition-colors ${
                      selected
                        ? 'bg-stat-group-bg border-stat-group-text'
                        : 'bg-subsurface border-line hover:border-line-strong'
                    }`}
                  >
                    <UmaAvatar master={u} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-ink truncate">{u.name}</span>
                        {isOwned && (
                          <span className="text-2xs font-bold text-turf shrink-0">
                            · No inventário
                          </span>
                        )}
                      </div>
                      <div className="text-2xs text-ink-secondary break-words">
                        {u.title ? `[${u.title}]` : ''}
                        {u.uniqueSkillName ? ` · Ult: ${u.uniqueSkillName}` : ''}
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-stat-group-text shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-2xs font-bold text-ink-secondary uppercase">
                Sparks desta Cavalinha ({selectedMaster?.name || 'Parent'})
              </span>
              <span className="text-2xs font-semibold text-stat-group-text">
                {hasGrandparents
                  ? 'Individual da Uma (1★–3★) + soma dos Avós abaixo'
                  : 'Escolha 1★–3★ e adicione os Avós abaixo, ou informe o total (até 9★)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Panel variant="subpanel" className="p-3 space-y-2">
                <label className="text-2xs font-bold text-sky uppercase block">
                  Blue Spark (Atributo da Uma)
                </label>
                <div className="flex flex-wrap gap-1">
                  {PARENT_BLUE_STATS.map((stat) => (
                    <button
                      key={stat}
                      type="button"
                      onClick={() => updateDraft({ ownBlueStat: stat, blueStat: stat })}
                      className={`px-2 py-1 rounded-control border text-2xs font-bold transition-colors ${
                        (draft.ownBlueStat || draft.blueStat) === stat
                          ? 'bg-sky-solid border-sky-solid text-sky-on'
                          : 'bg-surface border-line text-ink-secondary'
                      }`}
                    >
                      {stat === 'Wisdom' ? 'Wit' : stat}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  {hasGrandparents ? (
                    [1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateDraft({ ownBlueStars: n, blueStars: n })}
                        className={`flex-1 py-1.5 rounded-control border text-xs font-black transition-colors ${
                          ownBlueStarsVal === n
                            ? 'bg-sky-solid border-sky-solid text-sky-on'
                            : 'bg-surface border-line text-ink-secondary'
                        }`}
                      >
                        {n}★
                      </button>
                    ))
                  ) : (
                    <>
                      <select
                        aria-label="Estrelas de Blue Spark do parente"
                        value={ownBlueStarsVal}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 3;
                          updateDraft({ ownBlueStars: v, blueStars: v });
                        }}
                        className="flex-1 bg-surface border border-line-strong rounded-control px-2.5 py-1.5 text-xs font-bold text-ink"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <option key={n} value={n}>
                            {n}★ Blue Spark
                          </option>
                        ))}
                      </select>
                      {[3, 6, 9].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateDraft({ ownBlueStars: preset, blueStars: preset })}
                          className={`px-2 py-1 rounded-control border text-2xs font-black ${
                            ownBlueStarsVal === preset
                              ? 'bg-sky-bg border-sky-solid text-sky'
                              : 'bg-surface border-line text-ink-secondary'
                          }`}
                        >
                          {preset}★
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </Panel>

              <Panel variant="subpanel" className="p-3 space-y-2">
                <label className="text-2xs font-bold text-sakura uppercase block">
                  Pink Spark (Aptidão) &amp; Única
                </label>
                <select
                  aria-label="Aptidão de Pink Spark do parente"
                  value={draft.ownPinkAptitude || draft.pinkAptitude}
                  onChange={(e) =>
                    updateDraft({ ownPinkAptitude: e.target.value, pinkAptitude: e.target.value })
                  }
                  className="w-full bg-surface border border-line-strong rounded-control px-2.5 py-1.5 text-xs font-bold text-ink"
                >
                  {PARENT_PINK_APTITUDES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Estrelas de Pink Spark do parente"
                    value={ownPinkStarsVal}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 3;
                      updateDraft({ ownPinkStars: v, pinkStars: v });
                    }}
                    className="flex-1 bg-surface border border-line-strong rounded-control px-2 py-1.5 text-xs font-bold text-ink"
                  >
                    {(hasGrandparents ? [1, 2, 3] : [1, 2, 3, 4, 5, 6, 7, 8, 9]).map((n) => (
                      <option key={n} value={n}>
                        {n}★ Pink
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Estrelas de Skill Única do parente"
                    value={draft.uniqueStars || 3}
                    onChange={(e) => updateDraft({ uniqueStars: Number(e.target.value) || 3 })}
                    className="w-28 bg-surface border border-line-strong rounded-control px-2 py-1.5 text-xs font-bold text-gold-text"
                  >
                    {[1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n}★ Única
                      </option>
                    ))}
                  </select>
                </div>
              </Panel>
            </div>
          </div>

          <ParentGrandparentsSection
            repo={repo}
            legacyOrigin={legacyOrigin}
            hasGrandparents={hasGrandparents}
            lineageSummary={lineageSummary}
            activeGrandparentPicker={activeGrandparentPicker}
            setActiveGrandparentPicker={setActiveGrandparentPicker}
            grandparentSearch={grandparentSearch}
            setGrandparentSearch={setGrandparentSearch}
            eligibleGrandparentUmas={eligibleGrandparentUmas}
            selectGrandparentUma={selectGrandparentUma}
            updateGrandparentSlot={updateGrandparentSlot}
            effectiveWhiteTarget={effectiveWhiteTarget}
            focusWhiteSparkTarget={focusWhiteSparkTarget}
          />

          <ParentWhiteSparksSection
            whiteSparkSectionRef={whiteSparkSectionRef}
            selectedMaster={selectedMaster}
            gp0Master={gp0Master}
            gp1Master={gp1Master}
            ownWhiteList={ownWhiteList}
            gp0WhiteList={gp0WhiteList}
            gp1WhiteList={gp1WhiteList}
            activeWhiteList={activeWhiteList}
            activeTargetMaster={activeTargetMaster}
            activeTargetLabel={activeTargetLabel}
            effectiveWhiteTarget={effectiveWhiteTarget}
            setWhiteSparkTarget={setWhiteSparkTarget}
            defaultWhiteSparkStars={defaultWhiteSparkStars}
            setDefaultWhiteSparkStars={setDefaultWhiteSparkStars}
            setTargetWhiteSparks={setTargetWhiteSparks}
            setWhiteSparkStars={setWhiteSparkStars}
            toggleWhiteSpark={toggleWhiteSpark}
            lineageSummary={lineageSummary}
            allWhiteSparkCatalog={allWhiteSparkCatalog}
            whiteSparkSearch={whiteSparkSearch}
            setWhiteSparkSearch={setWhiteSparkSearch}
            whiteSparkCategory={whiteSparkCategory}
            setWhiteSparkCategory={setWhiteSparkCategory}
            umaKitSkillNames={umaKitSkillNames}
            skillCount={skillCount}
            scenarioCount={scenarioCount}
            raceCount={raceCount}
            filteredWhiteCatalog={filteredWhiteCatalog}
            selectedWhiteMap={selectedWhiteMap}
            customWhiteSpark={customWhiteSpark}
            setCustomWhiteSpark={setCustomWhiteSpark}
            handleAddCustomWhiteSpark={handleAddCustomWhiteSpark}
          />

          <div>
            <label className="text-2xs font-bold text-ink-secondary uppercase block mb-1">
              Nota / Trainer ID (opcional)
            </label>
            <Input
              type="text"
              maxLength={80}
              value={draft.note || ''}
              onChange={(e) => updateDraft({ note: e.target.value })}
              placeholder="Ex: ID 418920134 · Avós McQueen + Bourbon"
              className="py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" variant="tertiary" size="sm" onClick={closeParentModal}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!draft.umaId}
            onClick={() => {
              handleSaveParent();
              closeParentModal();
            }}
          >
            {parentModalState.mode === 'edit' ? 'Salvar Alterações' : 'Adicionar Parente'}
          </Button>
        </div>
      </div>
    </div>
  );
}
