import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import * as z from "zod";

import { SignInPanel } from "@/features/account/panels";
import { generateMetadata } from "@/lib/meta";
import { linkErrorText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/account/sign-in")({
  // set by Better Auth when linking a provider is refused at its callback
  validateSearch: z.object({ error: z.string().optional().catch(undefined) }),
  head: () => generateMetadata({ title: m.account_section_sign_in() }),
  component: SignInRoute,
});

function SignInRoute() {
  const { error } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [notice] = useState(() => (error === undefined ? null : linkErrorText(error)));

  // the next link returns to this URL, which must not still carry the last one's error
  useEffect(() => {
    if (error !== undefined) void navigate({ search: {}, replace: true });
  }, [error, navigate]);

  return <SignInPanel notice={notice} />;
}
