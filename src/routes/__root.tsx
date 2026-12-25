import { HeadContent, Scripts, ScriptOnce, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";

import { RouteProgressBar } from "../components/route-progress-bar";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";

import ThemerProvider from "../integrations/themer/provider";

import appCss from "../styles.css?url";

const THEME_INIT_SCRIPT =
    "(function(){try{var stored=null;try{stored=window.localStorage.getItem('theme')}catch(e){}var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();";

import type { QueryClient } from "@tanstack/react-query";

interface MyRouterContext {
    queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
    // No other site may put a page in a frame. The embed page sets its own rule.
    headers: () => ({ "Content-Security-Policy": "frame-ancestors 'none'" }),
    head: () => ({
        meta: [
            {
                charSet: "utf-8",
            },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
            },
            {
                title: "memory-harness",
            },
            {
                name: "description",
                content: "One long-term memory for all your AI clients, over MCP.",
            },
        ],
        links: [
            {
                rel: "icon",
                // One bar per memory type.
                href: "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22%3E%3Crect x=%221%22 y=%222%22 width=%2214%22 height=%223%22 rx=%221%22 fill=%22%233b63c4%22/%3E%3Crect x=%221%22 y=%226.5%22 width=%2214%22 height=%223%22 rx=%221%22 fill=%22%23a8660f%22/%3E%3Crect x=%221%22 y=%2211%22 width=%2214%22 height=%223%22 rx=%221%22 fill=%22%2318774c%22/%3E%3C/svg%3E",
            },
            {
                rel: "stylesheet",
                href: appCss,
            },
        ],
    }),
    shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <ScriptOnce>{THEME_INIT_SCRIPT}</ScriptOnce>
                <HeadContent />
            </head>
            <body>
                <ThemerProvider>
                    <RouteProgressBar />
                    {children}
                    <TanStackDevtools
                        config={{
                            position: "bottom-right",
                        }}
                        plugins={[
                            {
                                name: "Tanstack Router",
                                render: <TanStackRouterDevtoolsPanel />,
                            },
                            TanStackQueryDevtools,
                        ]}
                    />
                </ThemerProvider>
                <Scripts />
            </body>
        </html>
    );
}
