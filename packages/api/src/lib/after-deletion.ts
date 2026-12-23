import { APIError, createAuthMiddleware } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";

import { isDeleteRefusal } from "../schemas/user";

const redirectTo = (location: string) => new Response(null, { status: 302, headers: { location } });

/**
 * Better Auth's after-hook for the endpoints that delete a user. The user row is kept, scrubbed,
 * and Better Auth reports a row that is still there as FAILED_TO_DELETE_USER. It checks only once
 * the scrub has committed, so that code means the deletion worked. An error thrown here keeps the
 * endpoint's status, which a browser won't follow, so each outcome is returned as a response.
 */
export const afterDeletion = createAuthMiddleware(async (ctx) => {
  const fromEmail = ctx.path === "/delete-user/callback";
  if (!fromEmail && ctx.path !== "/delete-user" && ctx.path !== "/admin/remove-user") return;
  const returned = ctx.context.returned;
  if (!(returned instanceof APIError)) return;
  const code = returned.body?.code;

  // the scrub's own re-check refuses after the callback spent its token
  if (fromEmail && isDeleteRefusal(code)) return redirectTo(`/account/danger?refused=${code}`);
  if (code !== "FAILED_TO_DELETE_USER") return;

  if (ctx.path === "/admin/remove-user") return Response.json({ success: true });
  deleteSessionCookie(ctx);
  if (!fromEmail) return Response.json({ success: true, message: "User deleted" });
  // the endpoint's origin check has already passed this URL
  const query = ctx.query as { callbackURL?: string } | undefined;
  return redirectTo(query?.callbackURL || "/");
});
