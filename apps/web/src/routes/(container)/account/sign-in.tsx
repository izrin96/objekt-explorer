import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { SignInPanel } from "@/features/account/panels";
import { generateMetadata } from "@/lib/meta";
import { linkErrorText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/account/sign-in")({
  validateSearch: z.object({ error: z.string().optional().catch(undefined) }),
  head: () => generateMetadata({ title: m.account_section_sign_in() }),
  component: SignInRoute,
});

function SignInRoute() {
  const { error } = Route.useSearch();
  return <SignInPanel notice={error === undefined ? null : linkErrorText(error)} />;
}
