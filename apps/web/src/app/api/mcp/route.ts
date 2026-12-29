import { createMcpHandler } from "mcp-handler";

import { registerSeasonly } from "@/lib/mcp/server";
import { withErrorCapture } from "@/lib/observability/with-error-capture";

const handler = createMcpHandler(registerSeasonly, {
  serverInfo: { name: "Seasonly", version: "1.0.0" },
  capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
});

/**
 * Drops the cancellations from a batch that also holds something else. The SDK never replies to a
 * cancelled request, and its stream then waits for that reply until the function times out. The
 * endpoint is stateless, so a cancellation can only name a request sent with it, and the tool
 * answers at once: there is nothing to cancel. A message with an `id` is a request and keeps its
 * reply. Any other body passes through untouched.
 *
 * {@link openspec/specs/chat-plugin/spec.md#scenario-a-batch-that-cancels-its-own-call}
 */
async function withoutCancellations(request: Request): Promise<Request> {
  const body: unknown = await request
    .clone()
    .json()
    .catch(() => null);
  if (!Array.isArray(body)) return request;

  const kept = (body as ({ method?: unknown; id?: unknown } | null)[]).filter(
    (message) => message?.method !== "notifications/cancelled" || "id" in message,
  );
  if (kept.length === 0 || kept.length === body.length) return request;

  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return new Request(request.url, {
    method: request.method,
    headers,
    body: JSON.stringify(kept),
    // The SDK closes its transport when the client goes away.
    signal: request.signal,
  });
}

/**
 * The chat plugin's MCP endpoint: stateless Streamable HTTP, no credentials, nothing stored.
 * Next answers `GET` and `DELETE` with 405, as a stateless server does. The tool and its card
 * never change, so neither advertises `listChanged`, and a `subscriptions/listen` ends at once
 * instead of holding its stream open until the function times out.
 *
 * {@link openspec/specs/chat-plugin/spec.md#requirement-the-mcp-endpoint-is-public-and-lists-one-tool}
 * {@link openspec/specs/chat-plugin/spec.md#requirement-the-plugin-stores-nothing-and-tracks-no-one}
 */
export const POST = withErrorCapture(async (request: Request) =>
  handler(await withoutCancellations(request)),
);
