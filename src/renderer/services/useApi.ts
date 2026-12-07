import { useCallback, useEffect, useState } from "react";
import { friendlyError } from "./api";

export interface Loaded<T> {
  readonly data: T | null;
  readonly error: string | null;
  readonly isLoading: boolean;
  readonly reload: () => void;
}

/** Loads data once (and again when `deps` change). Errors are kept as friendly text for the screen. */
export function useApi<T>(load: () => Promise<T>, deps: readonly unknown[] = []): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    run()
      .then((value) => { if (isCurrent) { setData(value); setError(null); } })
      .catch((e: unknown) => { if (isCurrent) setError(friendlyError(e)); })
      .finally(() => { if (isCurrent) setIsLoading(false); });
    return () => { isCurrent = false; };
  }, [run, tick]);

  return { data, error, isLoading, reload: () => setTick((t) => t + 1) };
}
