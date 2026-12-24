import { createFileRoute } from "@tanstack/react-router";

import { listActivity } from "#/packages/activity/activity-store";
import { createAuth } from "#/packages/auth/auth";

// The free plan allows 50 database calls per request, so a stream ends after this many checks.
// The browser then reconnects and carries on from the last id it got.
const CHECKS = 20;
const WAIT_MS = 2000;

// Server-sent events: the signed-in user's new tool calls.
async function streamActivity(request: Request) {
    const session = await createAuth().api.getSession({ headers: request.headers });
    if (!session) return new Response("Unauthorized", { status: 401 });

    const sent = request.headers.get("Last-Event-ID") ?? new URL(request.url).searchParams.get("after");
    let after = Number(sent) || 0;
    let isCancelled = false;
    const encoder = new TextEncoder();

    const body = new ReadableStream({
        async start(controller) {
            controller.enqueue(encoder.encode(`retry: ${WAIT_MS}\n\n`));
            for (let check = 0; check < CHECKS && !isCancelled; check++) {
                for (const call of await listActivity(session.user.id, after)) {
                    if (isCancelled) return;
                    controller.enqueue(encoder.encode(`id: ${call.id}\ndata: ${JSON.stringify(call)}\n\n`));
                    after = call.id;
                }
                await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
            }
            if (!isCancelled) controller.close();
        },
        cancel() {
            isCancelled = true;
        },
    });

    return new Response(body, {
        headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
    });
}

export const Route = createFileRoute("/api/activity")({
    server: {
        handlers: {
            GET: ({ request }) => streamActivity(request),
        },
    },
});
