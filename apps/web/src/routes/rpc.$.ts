import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { BatchHandlerPlugin, ResponseHeadersPlugin } from "@orpc/server/plugins";
import { router } from "@repo/api";
import { createFileRoute } from "@tanstack/react-router";

import { logORPCError } from "@/lib/server/orpc-error-log";

const handler = new RPCHandler(router, {
  interceptors: [onError((error, { request }) => logORPCError(error, request))],
  plugins: [new BatchHandlerPlugin(), new ResponseHeadersPlugin()],
});

export const Route = createFileRoute("/rpc/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const { response } = await handler.handle(request, {
          prefix: "/rpc",
          context: {
            headers: request.headers,
            surface: "rpc",
          },
        });

        return response ?? new Response("Not Found", { status: 404 });
      },
    },
  },
});
