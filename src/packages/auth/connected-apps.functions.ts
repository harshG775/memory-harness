import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { listConnectedApps, removeConnectedApp } from "./connected-apps";
import { requireUserId } from "./require-user-id";

export const listApps = createServerFn({ method: "GET" }).handler(async () => listConnectedApps(await requireUserId()));

export const removeApp = createServerFn({ method: "POST" })
    .validator(z.object({ clientId: z.string() }))
    .handler(async ({ data }) => {
        await removeConnectedApp(await requireUserId(), data.clientId);
    });
