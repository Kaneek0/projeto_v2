import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { optimizeTeamTrialsAsync } from '../engine/teamTrialsRunner';

export function useTeamTrialsOptimizer({
  enabled,
  isRepoReady,
  repo,
  engine,
  ownedUmas,
  ownedCards,
  ownedParents,
  scenarioId,
  styleOverrides,
  onOptimized,
}) {
  const hasWorkerSupport = typeof Worker !== 'undefined';

  // Fallback síncrono imediato quando `Worker` não existe (testes/SSR)
  const syncTeam = useMemo(() => {
    if (hasWorkerSupport || !enabled || !isRepoReady) return null;
    return engine.optimizeTeamTrials(
      { ownedUmas, ownedCards, ownedParents },
      scenarioId,
      styleOverrides
    );
  }, [
    hasWorkerSupport,
    enabled,
    isRepoReady,
    engine,
    ownedUmas,
    ownedCards,
    ownedParents,
    scenarioId,
    styleOverrides,
  ]);

  const [workerState, setWorkerState] = useState({
    team: null,
    completedJob: null,
    failedJob: null,
  });
  const [manualSeq, setManualSeq] = useState(0);

  const requestSeqRef = useRef(0);
  const pendingNotifyRef = useRef(false);
  const onOptimizedRef = useRef(onOptimized);
  useEffect(() => {
    onOptimizedRef.current = onOptimized;
  }, [onOptimized]);

  const activeJob = useMemo(
    () => ({
      ownedUmas,
      ownedCards,
      ownedParents,
      scenarioId,
      styleOverrides,
      manualSeq,
    }),
    [ownedUmas, ownedCards, ownedParents, scenarioId, styleOverrides, manualSeq]
  );

  useEffect(() => {
    if (!hasWorkerSupport || !enabled || !isRepoReady) return undefined;

    const currentSeq = requestSeqRef.current + 1;
    requestSeqRef.current = currentSeq;
    const shouldNotify = pendingNotifyRef.current;

    let cancelled = false;
    optimizeTeamTrialsAsync({
      repo,
      engine,
      inventory: {
        ownedUmas: activeJob.ownedUmas,
        ownedCards: activeJob.ownedCards,
        ownedParents: activeJob.ownedParents,
      },
      scenarioId: activeJob.scenarioId,
      styleOverrides: activeJob.styleOverrides,
    })
      .then(({ arenaTeam }) => {
        if (cancelled || requestSeqRef.current !== currentSeq) return;
        pendingNotifyRef.current = false;
        setWorkerState({
          team: arenaTeam,
          completedJob: activeJob,
          failedJob: null,
        });
        if (shouldNotify && onOptimizedRef.current) {
          onOptimizedRef.current(arenaTeam);
        }
      })
      .catch(() => {
        if (cancelled || requestSeqRef.current !== currentSeq) return;
        pendingNotifyRef.current = false;
        setWorkerState((prev) => ({
          ...prev,
          failedJob: activeJob,
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [hasWorkerSupport, enabled, isRepoReady, repo, engine, activeJob]);

  const optimizeNow = useCallback(() => {
    if (!hasWorkerSupport) {
      if (syncTeam && onOptimizedRef.current) {
        onOptimizedRef.current(syncTeam);
      }
      return;
    }
    pendingNotifyRef.current = true;
    setManualSeq((prev) => prev + 1);
  }, [hasWorkerSupport, syncTeam]);

  const isArenaOptimizing =
    hasWorkerSupport &&
    enabled &&
    isRepoReady &&
    workerState.completedJob !== activeJob &&
    workerState.failedJob !== activeJob;

  return {
    arenaTeam: hasWorkerSupport ? workerState.team : syncTeam,
    isArenaOptimizing,
    optimizeNow,
  };
}
