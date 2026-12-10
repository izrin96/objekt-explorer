import { ORPCError } from "@orpc/client";
import {
  createSerializationAdapter,
  isNotFound as isRouterNotFound,
  isRedirect,
} from "@tanstack/react-router";

export const isNotFound = (error: unknown) =>
  error instanceof ORPCError && error.code === "NOT_FOUND";

/** A refused oRPC call's `data`, or `{}` for any other error. */
export function errorData(error: unknown): Record<string, unknown> {
  if (!(error instanceof ORPCError) || typeof error.data !== "object" || error.data === null) {
    return {};
  }
  return error.data as Record<string, unknown>;
}

/** `data.reason` and `data.retryAt` of a refused oRPC call; both null for any other error. */
export function errorReason(error: unknown) {
  const { reason, retryAt } = errorData(error);
  return {
    reason: typeof reason === "string" ? reason : null,
    retryAt: typeof retryAt === "string" ? retryAt : null,
  };
}

/** A refusal (any status under 500: bad input, not found, over a rate limit), not a server failure. */
export const isClientError = (error: unknown) => error instanceof ORPCError && error.status < 500;

const isRetryable = (error: unknown) =>
  !import.meta.env.SSR && !isClientError(error) && !isRouterNotFound(error) && !isRedirect(error);

/** Every query's default retry: a server failure or a dropped connection gets three. */
export const retryUnlessClientError = (failureCount: number, error: unknown) =>
  isRetryable(error) && failureCount < 3;

/** The retry of a rate-limited read: as `retryUnlessClientError`, but twice. */
export const retryUnlessRefused = (failureCount: number, error: unknown) =>
  isRetryable(error) && failureCount < 2;

export const isBadRequest = (error: unknown) =>
  error instanceof ORPCError && error.code === "BAD_REQUEST";

export const isUnauthorized = (error: unknown) =>
  error instanceof ORPCError && error.code === "UNAUTHORIZED";

type SerializedORPCError = { code: string; status: number; message: string; data: string | null };

function serializeData(data: unknown) {
  if (data === undefined) return null;
  try {
    return JSON.stringify(data);
  } catch {
    return null;
  }
}

/**
 * Keeps an oRPC error whole across SSR hydration, so a route's error boundary can still tell a
 * refusal (`data.reason`, a status under 500) from a failure. Start's default keeps only `message`.
 */
export const orpcErrorAdapter = createSerializationAdapter({
  key: "orpc-error",
  test: (value): value is ORPCError<string, unknown> => value instanceof ORPCError,
  toSerializable: (error): SerializedORPCError => ({
    code: error.code,
    status: error.status,
    message: error.message,
    data: serializeData(error.data),
  }),
  fromSerializable: (value: SerializedORPCError) =>
    new ORPCError(value.code, {
      status: value.status,
      message: value.message,
      data: value.data === null ? undefined : (JSON.parse(value.data) as unknown),
    }),
});

/** What the browser gets in place of a server error's own message. */
export const SERVER_ERROR_MESSAGE = "Something went wrong on the server";

/** Any other error thrown on the server and sent to the browser by SSR or a server function. */
export const serverErrorAdapter = createSerializationAdapter({
  key: "server-error",
  test: (value): value is Error => value instanceof Error,
  toSerializable: () => ({ message: SERVER_ERROR_MESSAGE }),
  fromSerializable: ({ message }: { message: string }) =>
    Object.assign(new Error(message), { fromServer: true }),
});

/** An error the server threw and already reported (`serverErrorAdapter`). */
export const isFromServer = (error: unknown) =>
  error instanceof Error && (error as { fromServer?: unknown }).fromServer === true;
