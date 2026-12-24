import { useNavigate, useLocation } from "@tanstack/react-router";

import { useCurrentUser } from "@/features/user/hooks";
import { addActionToast } from "@/lib/action-toast";
import { m } from "@/paraglide/messages";

/** Sends a signed-out person to sign in, and one with no linked profile to the link steps. */
export function useStartGate(action: "message" | "offer" = "message") {
  const { data: current } = useCurrentUser();
  const navigate = useNavigate();
  const href = useLocation({ select: (location) => location.href });

  const offerLink = (
    title = action === "offer" ? m.offer_no_profile() : m.chat_refused_no_address(),
  ) => {
    addActionToast(
      { type: "info", title, timeout: 0 },
      {
        label: m.link_link_cosmo(),
        onClick: () => void navigate({ to: "/link/connect", search: { from: href } }),
      },
    );
  };

  const gate = () => {
    if (!current) {
      void navigate({ to: "/login", search: { redirect: href } });
      return false;
    }
    if (current.profiles.length === 0) {
      offerLink();
      return false;
    }
    return true;
  };

  return { gate, offerLink };
}
