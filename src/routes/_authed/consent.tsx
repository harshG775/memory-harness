import { createFileRoute, Link } from "@tanstack/react-router";
import { ArchiveRestore, PenLine, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthShell } from "#/components/auth-shell";
import { Button, buttonVariants } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { authClient } from "#/packages/auth/auth-client";
import { getPublicClient } from "#/packages/auth/auth.functions";

type ConsentSearch = {
    client_id: string;
    scope: string;
    claims?: string;
    redirect_uri?: string;
    // When the signed request stops being valid, in seconds since 1970.
    exp?: number;
};

export const Route = createFileRoute("/_authed/consent")({
    validateSearch: (search: Record<string, unknown>): ConsentSearch => ({
        client_id: typeof search.client_id === "string" ? search.client_id : "",
        scope: typeof search.scope === "string" ? search.scope : "",
        claims: typeof search.claims === "string" ? search.claims : undefined,
        redirect_uri: typeof search.redirect_uri === "string" ? search.redirect_uri : undefined,
        exp: Number(search.exp) || undefined,
    }),
    loaderDeps: ({ search }) => ({ clientId: search.client_id, exp: search.exp }),
    loader: async ({ deps }) => ({
        client: deps.clientId ? await getPublicClient({ data: deps.clientId }) : null,
        // Measured on the server, whose clock decides, so a wrong clock in the browser doesn't matter.
        msLeft: deps.exp ? deps.exp * 1000 - Date.now() : undefined,
    }),
    component: RouteComponent,
});

const SCOPE_LABELS: Record<string, string> = {
    openid: "Verify it's you",
    profile: "View your name and profile info",
    email: "View your email address",
    offline_access: "Stay connected when you're not using the app",
};

// Every connected client gets all the memory tools in packages/mcp. Keep this list in step with them.
const MEMORY_ACCESS = [
    { icon: Search, text: "Read all your memories and saved files, including the recycle bin" },
    { icon: PenLine, text: "Save new memories and files, and change existing ones" },
    { icon: ArchiveRestore, text: "Move memories and files to the recycle bin and restore them" },
];

function RouteComponent() {
    const { client_id, scope, redirect_uri } = Route.useSearch();
    const { user } = Route.useRouteContext();
    const { client, msLeft } = Route.useLoaderData();
    const clientName = client?.name || client_id;
    const scopes = scope.split(" ").filter(Boolean);
    const [error, setError] = useState<string>();
    const [isPending, setIsPending] = useState(false);
    const [isExpired, setIsExpired] = useState(msLeft !== undefined && msLeft <= 0);

    // The request can also run out while this page is open.
    useEffect(() => {
        if (msLeft === undefined) return;
        const timeout = setTimeout(() => setIsExpired(true), msLeft);
        return () => clearTimeout(timeout);
    }, [msLeft]);

    // The client chooses its own name, so show where the access really goes.
    const redirectHost = redirect_uri && URL.canParse(redirect_uri) ? new URL(redirect_uri).host : undefined;

    async function respond(accept: boolean) {
        setError(undefined);
        setIsPending(true);
        const { data, error: consentError } = await authClient.oauth2.consent({ accept });
        if (consentError || !data?.url) {
            setError(consentError?.message ?? "Something went wrong");
            setIsPending(false);
        }
        // On success the auth client follows `data.url` itself.
    }

    // Nothing to allow: opened without a request, or the server would refuse this one as too old.
    if (!client_id || isExpired) {
        return (
            <AuthShell
                title={isExpired ? "This request has expired" : "No app is asking for access"}
                description={
                    isExpired
                        ? "Requests last 10 minutes. Start connecting again from your AI client."
                        : "Start connecting from your AI client, and it will bring you here."
                }
            >
                <Link to="/dashboard" className={buttonVariants({ size: "lg" })}>
                    Open dashboard
                </Link>
            </AuthShell>
        );
    }

    return (
        <AuthShell title={`${clientName} wants to use your memory`} description={`Signed in as ${user.email}`}>
            <section className="space-y-4 rounded-xl border p-4">
                <h2 className="font-medium">It will be able to</h2>
                <ul className="space-y-3">
                    {MEMORY_ACCESS.map(({ icon: Icon, text }) => (
                        <li key={text} className="flex gap-3">
                            <Icon className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                            <span>{text}</span>
                        </li>
                    ))}
                </ul>
                <p className="border-t pt-4 text-muted-foreground">It can't delete anything forever.</p>
            </section>

            {scopes.length > 0 && (
                <div className="space-y-1 text-sm text-muted-foreground">
                    <p>It also asks to:</p>
                    <ul className="list-disc pl-5">
                        {scopes.map((name) => (
                            <li key={name}>{SCOPE_LABELS[name] ?? `Access "${name}"`}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="space-y-4">
                {redirectHost && (
                    <p>
                        You'll be sent to <span className="font-stored font-semibold break-all">{redirectHost}</span>.
                        The app picked its own name, so check that you trust this address.
                    </p>
                )}
                <FieldError>{error}</FieldError>
                <div className="flex flex-col gap-2">
                    <Button size="lg" disabled={isPending} onClick={() => respond(true)}>
                        Allow access
                    </Button>
                    <Button variant="outline" size="lg" disabled={isPending} onClick={() => respond(false)}>
                        Cancel
                    </Button>
                </div>
            </div>
        </AuthShell>
    );
}
