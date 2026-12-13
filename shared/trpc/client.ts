import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "./router.js";
import SuperJSON from "superjson";
import { toast } from "sonner";

/** What the server says when a view-only account tries to change something. */
const VIEW_ONLY_MESSAGE = "This account is view-only";

export const trpc = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      // Tell a view-only account why nothing happened, instead of failing quietly.
      async fetch(url, options) {
        const response = await fetch(url, options);
        if (response.status === 403 && typeof window !== "undefined") {
          response
            .clone()
            .text()
            .then((body) => {
              if (body.includes(VIEW_ONLY_MESSAGE)) {
                toast.error("This account is view-only, so it can't make changes.");
              }
            })
            .catch(() => {});
        }
        return response;
      },
    }),
  ],
  transformer: SuperJSON,
});
