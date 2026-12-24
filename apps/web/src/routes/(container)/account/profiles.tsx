import { noop } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { LinkedProfilesPanel } from "@/features/link/linked-profiles";
import { linkedPreviewsOptions } from "@/features/link/queries";
import { currentUserOptions } from "@/features/user/queries";
import { awaitOnServer } from "@/lib/await-on-server";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/account/profiles")({
  loader: async ({ context: { queryClient } }) => {
    const user = await queryClient.query({ ...currentUserOptions, staleTime: "static" });
    const previews = queryClient
      .query({
        ...linkedPreviewsOptions(user?.profiles.map((profile) => profile.address) ?? []),
        staleTime: "static",
      })
      .catch(noop);
    await awaitOnServer(previews);
  },
  head: () => generateMetadata({ title: m.account_section_profiles() }),
  component: LinkedProfilesPanel,
});
