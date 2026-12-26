import type { QueryClient } from "@tanstack/react-query";

import { ogImage } from "@/features/og/target";
import { displayNickname, nicknameParam } from "@/lib/address";
import type { getProfile } from "@/lib/functions/profile";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

import { profileQuery } from "./queries";

type Profile = Awaited<ReturnType<typeof getProfile>>;

export const loadProfile = ({
  params,
  context: { queryClient },
}: {
  params: { nickname: string };
  context: { queryClient: QueryClient };
}) => queryClient.query({ ...profileQuery({ nickname: params.nickname }), staleTime: "static" });

export const profileTabHead =
  (
    title: (inputs: { nickname: string }) => string,
    tab?: "list" | "progress" | "stats" | "trades",
  ) =>
  ({ loaderData }: { loaderData?: Profile }) => {
    if (!loaderData) return {};
    const { address, nickname } = loaderData;
    const name = displayNickname(address, nickname);
    const handle = nicknameParam(address, nickname);
    return generateMetadata({
      title: title({ nickname: name }),
      social: {
        description: m.profile_share_description({ nickname: name }),
        image: ogImage({ kind: "profile", nickname: handle }),
        url: `/@${encodeURIComponent(handle)}${tab ? `/${tab}` : ""}`,
      },
    });
  };
