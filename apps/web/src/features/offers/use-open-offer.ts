import { useNavigate, useRouter } from "@tanstack/react-router";

import { useStartGate } from "@/features/user/start-gate";

import { offerLink, type OfferStart } from "./offer-link";
import { forgetOpener, rememberOpener } from "./return-focus";

export function useOpenOffer() {
  const { gate } = useStartGate("offer");
  const navigate = useNavigate();
  const router = useRouter();
  return (start: OfferStart, opener?: string) => {
    if (!gate()) return;
    if (opener) rememberOpener(opener);
    else forgetOpener();
    void navigate(offerLink({ ...start, from: start.from ?? router.state.location.href }));
  };
}
