import { useState, useEffect, useCallback } from 'react';
import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';

const sharedRepo = new GameRepository();
const sharedEngine = new RecommendationEngine(sharedRepo);

export function useRepository({ onStatus } = {}) {
  const [isRepoReady, setIsRepoReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbMeta, setDbMeta] = useState(() => sharedRepo.getMeta());

  useEffect(() => {
    let active = true;
    sharedRepo
      .init()
      .then(() => {
        if (!active) return;
        setDbMeta(sharedRepo.getMeta());
        setIsRepoReady(true);
      })
      .catch(() => {
        if (!active) return;
        setIsRepoReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshMeta = useCallback(() => {
    setDbMeta({ ...sharedRepo.getMeta() });
  }, []);

  const handleSyncRemote = useCallback(async () => {
    setIsSyncing(true);
    if (onStatus) onStatus(null);
    const result = await sharedRepo.fetchRemoteUpdates();
    setIsSyncing(false);

    if (result.success) {
      setDbMeta(sharedRepo.getMeta());
      if (onStatus) {
        onStatus({
          type: 'success',
          text: `Banco de dados sincronizado (v${result.appVersion}): ${result.countUmas} Umas e ${result.countCards} Cartas carregadas.`,
        });
      }
    } else if (onStatus) {
      onStatus({
        type: 'error',
        text: 'Não foi possível conectar às fontes remotas agora. Mantendo a base de dados local.',
      });
    }
    return result;
  }, [onStatus]);

  return {
    repo: sharedRepo,
    engine: sharedEngine,
    isRepoReady,
    isSyncing,
    dbMeta,
    refreshMeta,
    handleSyncRemote,
  };
}
