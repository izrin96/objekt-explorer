export const CONNECTION_TOKEN_TTL_SECONDS = 10 * 60;

/** The claims Centrifugo reads: `sub` names the user, whose personal channel the connection joins. */
export function connectionClaims(userId: string, nowMs: number) {
  const iat = Math.floor(nowMs / 1000);
  return { sub: userId, iat, exp: iat + CONNECTION_TOKEN_TTL_SECONDS };
}
