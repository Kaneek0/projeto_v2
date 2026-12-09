import { executeTeamTrialsJob } from './teamTrialsRunner';

self.onmessage = async (event) => {
  const { requestId, payload } = event.data || {};
  try {
    const result = await executeTeamTrialsJob(payload);
    self.postMessage({ requestId, ok: true, result });
  } catch (err) {
    self.postMessage({
      requestId,
      ok: false,
      error: err?.message || 'Erro ao otimizar Team Trials.',
    });
  }
};
