import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { SupportTypeIcon } from '../ui/SupportTypeIcon';
import { Input, Select } from '../ui';
import { getRarityBadgeClass } from '../gameVisualHelpers';
import { UmaAvatar } from './UmaVisuals';
import { SupportCardThumb, SupportCardStatsStrip } from './SupportCardVisuals';

export function UmaDropdown({ value, onChange, ownedUmas, repoInstance }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const selectedEntry = ownedUmas.find((u) => u.umaId === value) || ownedUmas[0];
  const selectedMaster = selectedEntry ? repoInstance.getUma(selectedEntry.umaId) : null;
  const normalizedQuery = query.trim().toLowerCase();

  const filteredUmas = useMemo(() => {
    if (!normalizedQuery) return ownedUmas;
    return ownedUmas.filter((u) => {
      const m = repoInstance.getUma(u.umaId);
      if (!m) return false;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        (m.title || '').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [ownedUmas, normalizedQuery, repoInstance]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full bg-subsurface border border-line-strong hover:border-turf rounded-control px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors shadow-paper"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <UmaAvatar
            master={selectedMaster}
            size="xs"
            starLevel={selectedEntry?.starUnlock}
            potentialLevel={selectedEntry?.potentialLevel}
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-ink truncate">
              {selectedMaster?.name || 'Selecionar Cavalinha'}
            </div>
            <div className="text-2xs text-ink-secondary flex flex-wrap items-center gap-x-1">
              {selectedMaster?.title && (
                <span className="text-sakura font-semibold truncate max-w-full">
                  [{selectedMaster.title}]
                </span>
              )}
              {selectedEntry && (
                <span className="shrink-0">
                  <span className="text-gold-text font-bold">{selectedEntry.starUnlock}★</span> · Lv{' '}
                  {selectedEntry.potentialLevel}
                </span>
              )}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-ink-secondary shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-raised border border-line rounded-card shadow-paper z-30 p-2.5 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cavalinha..."
              className="pl-8 pr-3 py-1.5 text-xs"
            />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
            {filteredUmas.length === 0 ? (
              <div className="text-xs text-ink-muted text-center py-4">
                Nenhuma cavalinha encontrada.
              </div>
            ) : (
              filteredUmas.map((u) => {
                const m = repoInstance.getUma(u.umaId);
                const isSelected = u.umaId === value;
                return (
                  <button
                    key={u.umaId}
                    type="button"
                    onClick={() => {
                      onChange(u.umaId);
                      setIsOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-control border flex items-center gap-2.5 text-left transition-all ${
                      isSelected
                        ? 'bg-turf-bg border-turf'
                        : 'bg-surface border-transparent hover:bg-subsurface hover:border-line'
                    }`}
                  >
                    <UmaAvatar
                      master={m}
                      size="xs"
                      starLevel={u.starUnlock}
                      potentialLevel={u.potentialLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-ink truncate">
                        {m?.name || u.umaId}
                      </div>
                      <div className="text-2xs text-ink-secondary flex flex-wrap items-center gap-x-1">
                        {m?.title && (
                          <span className="text-sakura font-semibold truncate max-w-full">
                            [{m.title}]
                          </span>
                        )}
                        <span className="shrink-0">
                          <span className="text-gold-text font-bold">{u.starUnlock}★</span> · Lv{' '}
                          {u.potentialLevel}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SupportCardDropdown({ value, onChange, ownedCards, allCards }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const ownedMap = useMemo(() => {
    const map = new Map();
    ownedCards.forEach((c) => map.set(c.cardId, c.uncapLevel));
    return map;
  }, [ownedCards]);

  const selectedMaster = allCards.find((c) => c.id === value) || allCards[0];
  const normalizedQuery = query.trim().toLowerCase();

  const sortedCards = useMemo(() => {
    const filtered = allCards.filter((c) => {
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (typeFilter !== 'ALL' && c.cardType !== typeFilter) return false;
      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        (c.title || '').toLowerCase().includes(normalizedQuery) ||
        (c.cardType || '').toLowerCase().includes(normalizedQuery) ||
        (c.rarity || '').toLowerCase().includes(normalizedQuery)
      );
    });

    return [...filtered].sort((a, b) => {
      const aOwned = ownedMap.has(a.id) ? 0 : 1;
      const bOwned = ownedMap.has(b.id) ? 0 : 1;
      return aOwned - bOwned;
    });
  }, [allCards, normalizedQuery, ownedMap, rarityFilter, typeFilter]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full bg-subsurface border border-line-strong hover:border-sky rounded-control p-2.5 flex items-center justify-between gap-3 text-left transition-colors shadow-paper"
      >
        <div className="flex items-center gap-3 min-w-0">
          <SupportCardThumb
            master={selectedMaster}
            size="xs"
            uncapLevel={ownedMap.get(selectedMaster?.id)}
          />
          <div className="min-w-0">
            {selectedMaster?.title && (
              <div className="text-2xs text-sakura font-semibold truncate">
                [{selectedMaster.title}]
              </div>
            )}
            <div className="text-sm font-bold text-ink truncate">
              {selectedMaster?.name || 'Selecionar carta'}
            </div>
            <div className="text-2xs text-ink-secondary flex items-center gap-1.5 mt-0.5">
              {selectedMaster?.cardType && (
                <SupportTypeIcon type={selectedMaster.cardType} size="2xs" />
              )}
              <span>
                {selectedMaster?.rarity} · {selectedMaster?.cardType}
                {ownedMap.has(selectedMaster?.id)
                  ? ` · Seu LB: ${ownedMap.get(selectedMaster.id) === 4 ? 'MLB' : `${ownedMap.get(selectedMaster.id)}LB`}`
                  : ' · Catálogo MLB'}
              </span>
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-ink-secondary shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-raised border border-line rounded-card shadow-paper z-30 p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, título, tipo ou raridade..."
              className="pl-8 pr-3 py-1.5 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
              <button
                key={rar}
                type="button"
                aria-pressed={rarityFilter === rar}
                onClick={() => setRarityFilter(rar)}
                className={`px-2.5 py-1 rounded-control text-2xs font-bold border transition-colors ${
                  rarityFilter === rar
                    ? 'bg-sky-solid text-sky-on border-sky'
                    : 'bg-subsurface text-ink-secondary border-line hover:border-line-strong'
                }`}
              >
                {rar === 'ALL' ? 'Todas' : rar}
              </button>
            ))}
            <Select
              aria-label="Filtrar cartas por tipo"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ml-auto w-auto px-2 py-1 text-2xs font-bold"
            >
              <option value="ALL">Todos Tipos</option>
              {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {sortedCards.length === 0 ? (
              <div className="text-xs text-ink-muted text-center py-6">
                Nenhuma carta encontrada.
              </div>
            ) : (
              sortedCards.map((c) => {
                const isSelected = c.id === value;
                const lb = ownedMap.get(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onChange(c.id);
                      setIsOpen(false);
                    }}
                    className={`w-full p-2 rounded-control border flex items-center gap-3 text-left transition-all ${
                      isSelected
                        ? 'bg-sky-bg border-sky'
                        : 'bg-surface border-transparent hover:bg-subsurface hover:border-line'
                    }`}
                  >
                    <SupportCardThumb master={c} size="xs" uncapLevel={lb} />
                    <div className="min-w-0 flex-1">
                      {c.title && (
                        <div className="text-2xs text-sakura font-semibold truncate">
                          [{c.title}]
                        </div>
                      )}
                      <div className="text-xs font-bold text-ink truncate">{c.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-2xs text-ink-secondary">
                        <span
                          className={`text-2xs px-1.5 py-0.2 rounded-chip font-bold ${getRarityBadgeClass(
                            c.rarity
                          )}`}
                        >
                          {c.rarity}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <SupportTypeIcon type={c.cardType} size="2xs" />
                          {c.cardType}
                        </span>
                        {lb !== undefined && (
                          <span className="text-turf font-bold">
                            · Inventário ({lb === 4 ? 'MLB' : `${lb}LB`})
                          </span>
                        )}
                      </div>
                      <SupportCardStatsStrip
                        master={c}
                        uncapLevel={lb ?? 4}
                        variant="inline"
                        className="mt-1"
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
