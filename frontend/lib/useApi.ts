"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";

interface State<T> {
  key: string;
  tick: number;
  settled: boolean;
  data: T | undefined;
  error: ApiError | undefined;
}

export interface ApiResource<T> {
  data: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
  reload: () => void;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(0, error instanceof Error ? error.message : "Unexpected error");
}

/** Loads on mount and whenever `key` changes; keeps the previous data while reloading the same key. */
export function useApi<T>(loader: () => Promise<T>, key: string): ApiResource<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<State<T>>({
    key: "",
    tick: -1,
    settled: false,
    data: undefined,
    error: undefined,
  });
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let cancelled = false;
    loaderRef.current().then(
      (data) => {
        if (!cancelled) setState({ key, tick, settled: true, data, error: undefined });
      },
      (error: unknown) => {
        if (cancelled) return;
        setState((prev) => ({
          key,
          tick,
          settled: true,
          data: prev.key === key ? prev.data : undefined,
          error: toApiError(error),
        }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const sameKey = state.key === key;
  const current = sameKey && state.tick === tick && state.settled;

  return {
    data: sameKey ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: !current,
    reload,
  };
}
