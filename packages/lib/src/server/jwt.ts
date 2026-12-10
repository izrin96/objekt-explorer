import type { JWTPayload } from "jose";
import { decodeJwt } from "jose/jwt/decode";
import { SignJWT } from "jose/jwt/sign";

export function readExpiry(token: string): number | null {
  try {
    const claims = decodeJwt(token);
    return claims.exp ?? null;
  } catch {
    return null;
  }
}

export function validateExpiry(token: string): boolean {
  const exp = readExpiry(token);
  return exp !== null && exp > Date.now() / 1000;
}

export function signHs256(claims: JWTPayload, secret: string): Promise<string> {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .sign(new TextEncoder().encode(secret));
}
