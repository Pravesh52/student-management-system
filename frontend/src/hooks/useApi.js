import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api";

// GET request + loading/error state. url = null ho to request nahi jayegi.
export function useApi(url, params) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: "" });
  const key = url ? url + JSON.stringify(params || {}) : "";

  const load = useCallback(() => {
    if (!url) return;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.get(url, { params })
      .then((r) => setState({ data: r.data, loading: false, error: "" }))
      .catch((e) => setState({ data: null, loading: false, error: getErrorMessage(e) }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
