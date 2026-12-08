import { useState, useEffect, useCallback } from 'react';

const STYLE_LABELS = {
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Bloomer',
  EndRunner: 'End Runner',
};

export function useArenaOverrides({ onStatus } = {}) {
  const [arenaStyleOverrides, setArenaStyleOverrides] = useState(() => {
    try {
      const raw = localStorage.getItem('umaoptima_arena_style_overrides');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('umaoptima_arena_style_overrides', JSON.stringify(arenaStyleOverrides));
  }, [arenaStyleOverrides]);

  const handleSetArenaUmaStyle = useCallback((umaId, style) => {
    setArenaStyleOverrides((prev) => {
      const next = { ...prev };
      if (!style || style === 'AUTO') {
        delete next[umaId];
      } else {
        next[umaId] = style;
      }
      return next;
    });
  }, []);

  const handleApplyAllArenaStyles = useCallback(
    (style, ownedUmas = []) => {
      if (!style || style === 'AUTO') {
        setArenaStyleOverrides({});
        if (onStatus) {
          onStatus({
            type: 'success',
            text: 'Posições do Team Trials restauradas para seleção automática (ideal por divisão).',
          });
        }
        return;
      }
      const next = {};
      ownedUmas.forEach((u) => {
        next[u.umaId] = style;
      });
      setArenaStyleOverrides(next);
      if (onStatus) {
        onStatus({
          type: 'success',
          text: `Posição "${STYLE_LABELS[style] || style}" aplicada para todas as ${ownedUmas.length} cavalinhas no Team Trials.`,
        });
      }
    },
    [onStatus]
  );

  return {
    arenaStyleOverrides,
    setArenaStyleOverrides,
    handleSetArenaUmaStyle,
    handleApplyAllArenaStyles,
  };
}
