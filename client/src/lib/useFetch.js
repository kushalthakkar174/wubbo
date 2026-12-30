import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/** Small data hook: GET `path` (null to skip), re-fetches when the path changes. */
export function useFetch(path, { interval } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const current = useRef(path);
  current.current = path;

  const load = useCallback(
    async (silent = false) => {
      if (!path) return;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await api.get(path);
        if (current.current === path) setState({ data, error: null, loading: false });
      } catch (error) {
        if (current.current === path) setState((s) => ({ data: silent ? s.data : null, error, loading: false }));
      }
    },
    [path],
  );

  useEffect(() => {
    load();
    if (!interval) return;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, interval);
    return () => clearInterval(t);
  }, [load, interval]);

  const mutate = useCallback((fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);

  return { ...state, reload: load, mutate };
}
