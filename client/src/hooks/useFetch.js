import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client.js';

/** GET dữ liệu từ API. url = null để tạm không gọi. Trả về { data, loading, error, reload }. */
export function useFetch(url, params) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: null });
  const key = JSON.stringify(params ?? {});

  const load = useCallback(
    async (signal) => {
      if (!url) return;
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await api.get(url, { params: JSON.parse(key), signal });
        setState({ data: res.data, loading: false, error: null });
      } catch (err) {
        if (err.code === 'ERR_CANCELED') return;
        setState({ data: null, loading: false, error: errorMessage(err) });
      }
    },
    [url, key],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { ...state, reload: () => load() };
}
