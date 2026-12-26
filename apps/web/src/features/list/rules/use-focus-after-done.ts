import { useEffect, useRef } from "react";

export function useFocusAfterDone(open: boolean, target?: () => HTMLElement | null) {
  const done = useRef(false);

  useEffect(() => {
    if (open) done.current = false;
  }, [open]);

  return {
    markDone: () => {
      done.current = true;
    },
    finalFocus: target ? () => (done.current ? target() : true) : undefined,
  };
}
