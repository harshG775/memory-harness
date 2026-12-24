import { createFileRoute, redirect } from "@tanstack/react-router";
import { getSession } from "#/packages/auth/auth.functions";

export const Route = createFileRoute("/_auth")({
    beforeLoad: async ({ location }) => {
        if ("sig" in location.search) return;
        if (await getSession()) throw redirect({ to: "/dashboard" });
    },
});
