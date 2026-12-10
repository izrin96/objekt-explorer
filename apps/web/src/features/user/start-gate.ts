import { useNavigate, useLocation } from "@tanstack/react-router";

import { useCurrentUser } from "@/features/user/hooks";
import { addActionToast } from "@/lib/action-toast";
import { m } from "@/paraglide/messages";

export function useStartGate() {
  const { data: current } = useCurrentUser();
  const navigate = useNavigate();
  const href = useLocation({ select: (location) => location.href });

  const offerLink = () => {
    addActionToast(
      { type: "info", title: m.chat_refused_no_address(), timeout: 0 },
      { label: m.link_link_cosmo(), onClick: () => void navigate({ to: "/account/profiles" }) },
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
