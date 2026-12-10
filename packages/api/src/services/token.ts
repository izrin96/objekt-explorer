import type { RefreshTokenResult } from "@repo/cosmo/types/auth";
import { db } from "@repo/db";

export async function getAccessToken(): Promise<RefreshTokenResult> {
  const result = await db.query.accessToken.findFirst();
  if (!result) {
    return { accessToken: "", refreshToken: "" };
  }
  return {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  };
}
