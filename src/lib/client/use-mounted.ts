import { useEffect, useRef } from "react";

/** A ref that is true while the calling component is mounted, for async work that may outlive it. */
export function useMounted(): { readonly current: boolean } {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
