import { useCallback, useSyncExternalStore } from "react";

/** Return whether the given CSS media `query`, e.g.,
 * `"(min-width: 768px)"`, currently matches, re-rendering the calling
 * component when that changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const queryList = window.matchMedia(query);
      queryList.addEventListener("change", onChange);
      return () => queryList.removeEventListener("change", onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches
  );
}
