import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ErrorPage, NotFoundPage } from "./components/route-status";

import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { getContext } from "./integrations/tanstack-query/root-provider";

export function getRouter() {
    const context = getContext();

    const router = createTanStackRouter({
        routeTree,
        context,
        scrollRestoration: true,
        // The dashboard page scrolls in its own box, not the window.
        scrollToTopSelectors: ['[data-scroll-restoration-id="page"]'],
        defaultPreload: "intent",
        defaultPreloadStaleTime: 0,
        defaultErrorComponent: ErrorPage,
        defaultNotFoundComponent: NotFoundPage,
    });

    setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });

    return router;
}

declare module "@tanstack/react-router" {
    interface Register {
        router: ReturnType<typeof getRouter>;
    }
}
