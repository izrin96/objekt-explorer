import { describe, expect, test } from "bun:test";

import { decodeJwt, jwtVerify } from "jose";

import { signHs256, validateExpiry } from "./jwt";

const key = (secret: string) => new TextEncoder().encode(secret);

describe("signHs256", () => {
  test("signs a token only the shared secret verifies", async () => {
    const token = await signHs256(
      { sub: "u1", exp: Math.floor(Date.now() / 1000) + 60 },
      "secret-a",
    );
    expect(decodeJwt(token)).toMatchObject({ sub: "u1" });
    const { protectedHeader } = await jwtVerify(token, key("secret-a"), { algorithms: ["HS256"] });
    expect(protectedHeader.alg).toBe("HS256");
    const wrong = await jwtVerify(token, key("secret-b")).catch((error: unknown) => error);
    expect(wrong).toBeInstanceOf(Error);
  });
});

describe("validateExpiry", () => {
  const at = (exp: number) => signHs256({ exp }, "secret");
  const now = () => Math.floor(Date.now() / 1000);

  test("a malformed token is not valid", () => {
    expect(validateExpiry("not-a-jwt")).toBe(false);
  });

  test("an expired token is not valid", async () => {
    expect(validateExpiry(await at(now() - 60))).toBe(false);
  });

  test("a token expiring in the future is valid", async () => {
    expect(validateExpiry(await at(now() + 60))).toBe(true);
  });
});
