import { createServerFn } from "@tanstack/react-start";

import { requireUserId } from "#/packages/auth/require-user-id";

import { listActivity } from "./activity-store";

export const listRecentActivity = createServerFn({ method: "GET" }).handler(async () =>
    listActivity(await requireUserId()),
);
