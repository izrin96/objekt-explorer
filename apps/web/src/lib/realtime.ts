import type * as CentrifugeLibrary from "centrifuge";
import type { Centrifuge } from "centrifuge";

import { client } from "@/lib/orpc";

import { clientEnv } from "./env/client";
import { isUnauthorized } from "./orpc-error";

let library: typeof CentrifugeLibrary | undefined;
let instance: Promise<Centrifuge> | undefined;
let consumers = 0;
let userConsumers = 0;
let authenticated = false;

function endpoint() {
  const configured = clientEnv.VITE_CENTRIFUGO_URL;
  if (configured) return configured;
  return `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/connection/websocket`;
}

async function getToken({ UnauthorizedError }: typeof CentrifugeLibrary) {
  if (userConsumers === 0) return "";
  try {
    const { token } = await client.realtime.token();
    authenticated = true;
    return token;
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
    if (authenticated) throw new UnauthorizedError("session ended");
    return "";
  }
}

/** One connection per tab, created on first use. */
export function realtime() {
  instance ??= import("centrifuge").then(
    (loaded) => {
      library = loaded;
      return new loaded.Centrifuge(endpoint(), { getToken: () => getToken(loaded) });
    },
    (error: unknown) => {
      instance = undefined;
      throw error;
    },
  );
  return instance;
}

/** Whether a disconnect means the session is gone, so a retry would only be refused. */
export function isUnauthorizedDisconnect(code: number) {
  return code === library?.disconnectedCodes.unauthorized;
}

/** Holds the connection open while something listens; `signedIn` is the user feed. */
export function acquireRealtime(connection: Centrifuge, { signedIn }: { signedIn: boolean }) {
  consumers += 1;
  if (signedIn) userConsumers += 1;
  if (signedIn && !authenticated && connection.state !== "disconnected") connection.disconnect();
  connection.connect();

  return () => {
    consumers -= 1;
    if (signedIn) userConsumers = Math.max(0, userConsumers - 1);
    if (consumers <= 0) {
      consumers = 0;
      connection.disconnect();
      authenticated = false;
    } else if (signedIn) {
      authenticated = false;
      connection.disconnect();
      connection.connect();
    }
  };
}
