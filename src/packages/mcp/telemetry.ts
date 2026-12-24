import { context, createContextKey, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { TracerProvider } from "@opentelemetry/sdk-trace";
import { waitUntil } from "cloudflare:workers";

import { recordActivity } from "#/packages/activity/activity-store";
import { CLIENT_ATTRIBUTE, rowFromSpan, USER_ATTRIBUTE } from "#/packages/activity/span-row";

type Caller = { userId: string; clientId: string };

const CALLER = createContextKey("memory-harness.caller");

// The MCP SDK records a span for each request once a provider is registered. Ours saves tool calls.
// No propagator is set, so trace ids sent by clients are ignored.
context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
trace.setGlobalTracerProvider(
    new TracerProvider({
        spanProcessors: [
            {
                onStart(span, parent) {
                    const caller = parent.getValue(CALLER) as Caller | undefined;
                    if (caller)
                        span.setAttributes({ [USER_ATTRIBUTE]: caller.userId, [CLIENT_ATTRIBUTE]: caller.clientId });
                },
                onEnd(span) {
                    const row = rowFromSpan(span);
                    // Saved after the reply is sent. A failure here must not break the tool call.
                    if (row) waitUntil(recordActivity(row).catch(console.error));
                },
                forceFlush: async () => {},
                shutdown: async () => {},
            },
        ],
    }),
);

// Spans started inside `fn` know who made the call.
export const asCaller = <T>(caller: Caller, fn: () => T) => context.with(context.active().setValue(CALLER, caller), fn);
