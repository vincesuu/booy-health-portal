import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

// Pages use an async boundary even for the local demo, so a future network
// adapter can retain the same loading, error, and stale-request behavior.
export default function useServiceQuery(query, params = {}, enabled = true) {
  const { revision } = useApp();
  const paramsKey = JSON.stringify(params);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    Promise.resolve().then(() => query(JSON.parse(paramsKey))).then(
      (data) => { if (active) setResult({ data, paramsKey, query, revision, attempt }); },
      (error) => { if (active) setResult({ error, paramsKey, query, revision, attempt }); }
    );
    return () => { active = false; };
  }, [query, paramsKey, revision, attempt, enabled]);

  const current = enabled && result?.paramsKey === paramsKey && result?.query === query &&
    result?.revision === revision && result?.attempt === attempt;
  const compatible = enabled && result?.paramsKey === paramsKey && result?.query === query;
  return {
    data: compatible ? result.data : undefined,
    error: current ? result.error : undefined,
    loading: enabled && !current,
    retry: () => setAttempt((value) => value + 1),
  };
}
