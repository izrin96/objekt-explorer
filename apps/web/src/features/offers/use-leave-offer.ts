import { useLocation, useRouter } from "@tanstack/react-router";

import { armReturn, disarmReturn } from "./return-focus";

export function useLeaveOffer(backHref: string) {
  const router = useRouter();
  const openedInApp = useLocation({ select: (location) => location.state.offerBack === true });
  return () => {
    armReturn();
    const stop = router.subscribe("onResolved", () => {
      stop();
      requestAnimationFrame(() => requestAnimationFrame(disarmReturn));
    });
    if (openedInApp && router.history.canGoBack()) router.history.back();
    else router.history.replace(backHref);
  };
}
