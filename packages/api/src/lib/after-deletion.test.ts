import { describe, expect, test } from "bun:test";

import { memoryAdapter } from "better-auth/adapters/memory";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";

import { afterDeletion } from "./after-deletion";

const ORIGIN = "http://localhost:3000";

/** Better Auth with the app's deletion shape: the hook keeps the row, and `scrub` does the rest. */
async function setup(refuse?: string) {
  const store: Record<string, Record<string, unknown>[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
  const auth = betterAuth({
    baseURL: ORIGIN,
    secret: "a-test-secret-that-is-long-enough-0123456789",
    database: memoryAdapter(store),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: false },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async () => {
          if (refuse) throw new APIError("BAD_REQUEST", { code: refuse, message: refuse });
          store.session = [];
          store.account = [];
        },
      },
    },
    hooks: { after: afterDeletion },
    databaseHooks: { user: { delete: { before: async () => false } } },
  });
  const signUp = await auth.api.signUpEmail({
    body: { name: "rin", email: "rin@example.com", password: "password-123" },
    asResponse: true,
  });
  const cookie = signUp.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const context = await auth.$context;
  await context.internalAdapter.createVerificationValue({
    identifier: "delete-account-tok",
    value: String(store.user![0]!.id),
    expiresAt: new Date(Date.now() + 60_000),
  });
  const send = (path: string, init?: RequestInit) =>
    auth.handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        ...init,
        headers: { cookie, origin: ORIGIN, "content-type": "application/json" },
      }),
    );
  return { store, send };
}

const clearsSession = (response: Response) =>
  response.headers
    .getSetCookie()
    .some((value) => value.includes("session_token=;") && value.includes("Max-Age=0"));

describe("a deletion that keeps the user row", () => {
  test("Delete now succeeds and signs the browser out", async () => {
    const { store, send } = await setup();
    const response = await send("/delete-user", {
      method: "POST",
      body: JSON.stringify({ token: "tok" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, message: "User deleted" });
    expect(clearsSession(response)).toBe(true);
    expect(store.user).toHaveLength(1);
  });

  test("the emailed link goes to its callback and signs the browser out", async () => {
    const { send } = await setup();
    const response = await send("/delete-user/callback?token=tok&callbackURL=%2F");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/");
    expect(clearsSession(response)).toBe(true);
  });
});

describe("a deletion that failed", () => {
  test("a refusal at the emailed link returns to the danger section, still signed in", async () => {
    const { store, send } = await setup("trade_in_progress");
    const response = await send("/delete-user/callback?token=tok&callbackURL=%2F");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/account/danger?refused=trade_in_progress");
    expect(clearsSession(response)).toBe(false);
    expect(store.session).toHaveLength(1);
  });

  test("a wrong token stays an error", async () => {
    const { send } = await setup();
    const response = await send("/delete-user", {
      method: "POST",
      body: JSON.stringify({ token: "wrong" }),
    });
    expect(response.status).toBe(404);
    expect(clearsSession(response)).toBe(false);
  });
});
