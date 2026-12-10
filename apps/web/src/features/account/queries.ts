import { queryOptions } from "@tanstack/react-query";

import { orpc } from "@/lib/orpc";

export const ACCOUNTS_QUERY_KEY = ["accounts"] as const;

async function listAccounts() {
  const { authClient } = await import("@/lib/auth-client");
  const result = await authClient.listAccounts();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export type LinkedAccount = Awaited<ReturnType<typeof listAccounts>>[number];

export const accountsOptions = queryOptions({
  queryKey: ACCOUNTS_QUERY_KEY,
  queryFn: listAccounts,
});

export const hasPassword = (accounts: readonly LinkedAccount[]) =>
  accounts.some((a) => a.providerId === "credential");

export const deletionCheckOptions = orpc.user.deletionCheck.queryOptions();
