import type { QueryClient } from "@tanstack/react-query";

import { displayNickname } from "@/lib/address";
import type { getProfile } from "@/lib/functions/profile";
import { generateMetadata } from "@/lib/meta";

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
  (title: (inputs: { nickname: string }) => string) =>
  ({ loaderData }: { loaderData?: Profile }) =>
    loaderData
      ? generateMetadata({
          title: title({ nickname: displayNickname(loaderData.address, loaderData.nickname) }),
        })
      : {};
