import type { ReactNode } from "react";

import { CopyLine } from "#/components/copy-line";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { cn } from "#/lib/utils";
import { SERVER_SHORT_NAME } from "#/packages/mcp/server-name";

type Step = { text: ReactNode; copy: string };

const Code = ({ children }: { children: string }) => <code className="font-mono wrap-anywhere">{children}</code>;

const config = (server: Record<string, string>) =>
    JSON.stringify({ mcpServers: { [SERVER_SHORT_NAME]: server } }, null, 2);

function clients(mcpUrl: string): { name: string; steps: Step[] }[] {
    return [
        {
            name: "Claude",
            steps: [
                {
                    text: `On claude.ai or the desktop app, open Customize > Connectors, select Add, then Add custom connector. Name it ${SERVER_SHORT_NAME} and paste this address.`,
                    copy: mcpUrl,
                },
                {
                    text: (
                        <>
                            In Claude Code, run this, then <Code>/mcp</Code> to sign in.
                        </>
                    ),
                    copy: `claude mcp add --transport http ${SERVER_SHORT_NAME} ${mcpUrl}`,
                },
            ],
        },
        {
            name: "ChatGPT",
            steps: [
                {
                    text: `On chatgpt.com, open Plugins, select the plus button, then Add custom MCP server. Name it ${SERVER_SHORT_NAME}, paste this as the server URL and choose OAuth.`,
                    copy: mcpUrl,
                },
                {
                    text: (
                        <>
                            In Codex, run this, then <Code>{`codex mcp login ${SERVER_SHORT_NAME}`}</Code> to sign in.
                        </>
                    ),
                    copy: `codex mcp add ${SERVER_SHORT_NAME} --url ${mcpUrl}`,
                },
            ],
        },
        {
            name: "Gemini",
            steps: [
                {
                    text: (
                        <>
                            In Antigravity, add this to <Code>~/.gemini/config/mcp_config.json</Code>. Then run{" "}
                            <Code>/mcp</Code>, select {SERVER_SHORT_NAME} and choose Authenticate.
                        </>
                    ),
                    copy: config({ serverUrl: mcpUrl }),
                },
            ],
        },
        {
            name: "Cursor",
            steps: [
                {
                    text: (
                        <>
                            Add this to <Code>~/.cursor/mcp.json</Code>, then sign in from Cursor’s MCP settings.
                        </>
                    ),
                    copy: config({ url: mcpUrl }),
                },
            ],
        },
        {
            name: "VS Code",
            steps: [
                {
                    text: `Run MCP: Add Server from the Command Palette, choose HTTP, paste this address, name it ${SERVER_SHORT_NAME} and sign in.`,
                    copy: mcpUrl,
                },
            ],
        },
        {
            name: "Other",
            steps: [
                {
                    text: `Add this address as a remote MCP server, connector, plugin or extension, whichever your app calls it. If it asks for a name, use ${SERVER_SHORT_NAME}. Then sign in.`,
                    copy: mcpUrl,
                },
            ],
        },
    ];
}

/** How to add the MCP server in each popular AI app. */
export function ConnectTabs({ mcpUrl, className }: { mcpUrl: string; className?: string }) {
    const apps = clients(mcpUrl);

    return (
        <Tabs defaultValue={apps[0].name} className={cn("gap-4", className)}>
            <TabsList
                variant="line"
                aria-label="Your AI app"
                className="w-full flex-wrap justify-start gap-x-3 gap-y-2 border-b p-0 pb-1 group-data-horizontal/tabs:h-auto"
            >
                {apps.map(({ name }) => (
                    <TabsTrigger key={name} value={name} className="h-8 flex-none px-1">
                        {name}
                    </TabsTrigger>
                ))}
            </TabsList>
            {apps.map(({ name, steps }) => (
                <TabsContent key={name} value={name} className="space-y-5">
                    {steps.map((step) => (
                        <div key={step.copy} className="space-y-2">
                            <p className="text-pretty">{step.text}</p>
                            <CopyLine text={step.copy} className="bg-transparent" />
                        </div>
                    ))}
                </TabsContent>
            ))}
        </Tabs>
    );
}
