import { useLocation } from "@tanstack/react-router";

export function useSignInSearch(): { redirect: string | undefined } {
  const redirect = useLocation({ select: (s) => (s.pathname === "/login" ? undefined : s.href) });

  return { redirect };
}
