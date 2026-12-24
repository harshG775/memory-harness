import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { FieldError } from "#/components/ui/field";
import { authClient } from "#/packages/auth/auth-client";
import { getPublicClient } from "#/packages/auth/auth.functions";

type ConsentSearch = {
    client_id: string;
    scope: string;
    claims?: string;
    redirect_uri?: string;
};

export const Route = createFileRoute("/_authed/consent")({
    validateSearch: (search: Record<string, unknown>): ConsentSearch => ({
        client_id: typeof search.client_id === "string" ? search.client_id : "",
        scope: typeof search.scope === "string" ? search.scope : "",
        claims: typeof search.claims === "string" ? search.claims : undefined,
        redirect_uri: typeof search.redirect_uri === "string" ? search.redirect_uri : undefined,
    }),
    loaderDeps: ({ search }) => ({ clientId: search.client_id }),
    loader: async ({ deps }) => ({
        client: deps.clientId ? await getPublicClient({ data: deps.clientId }) : null,
    }),
    component: RouteComponent,
});

const SCOPE_LABELS: Record<string, string> = {
    openid: "Verify it's you",
    profile: "View your name and profile info",
    email: "View your email address",
    offline_access: "Stay connected when you're not using the app",
};

function RouteComponent() {
    const { client_id, scope, redirect_uri } = Route.useSearch();
    const { user } = Route.useRouteContext();
    const { client } = Route.useLoaderData();
    const clientName = client?.name ?? client_id;
    const [error, setError] = useState<string>();
    const [isPending, setIsPending] = useState(false);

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

    return (
        <main className="grid min-h-screen place-items-center bg-muted p-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1>{clientName} wants to access your account</h1>
                    </CardTitle>
                    <CardDescription>Signed in as {user.email}</CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="list-disc pl-5">
                        {scope
                            .split(" ")
                            .filter(Boolean)
                            .map((name) => (
                                <li key={name}>{SCOPE_LABELS[name] ?? `Access "${name}"`}</li>
                            ))}
                    </ul>
                    {redirectHost && (
                        <p className="text-muted-foreground">
                            You'll be redirected to <span className="font-medium text-foreground">{redirectHost}</span>.
                            Only authorize apps you trust.
                        </p>
                    )}
                    <FieldError>{error}</FieldError>
                </CardContent>
                <CardFooter className="flex-col gap-2">
                    <Button className="w-full" disabled={isPending} onClick={() => respond(true)}>
                        Authorize
                    </Button>
                    <Button variant="outline" className="w-full" disabled={isPending} onClick={() => respond(false)}>
                        Cancel
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
