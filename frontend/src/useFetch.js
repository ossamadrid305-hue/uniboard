import { useCallback, useEffect, useState } from "react";

export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  const run = useCallback(loader, deps);

  const reload = useCallback(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    run()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((error) => !cancelled && setState({ data: null, error, loading: false }));
    return () => {
      cancelled = true;
    };
  }, [run]);

  useEffect(() => reload(), [reload]);

  return { ...state, reload };
}
