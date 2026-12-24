import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { Button, buttonVariants } from "#/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "#/components/ui/empty";

type Props = { title: string; description: string; children: ReactNode };

// Has no header or full height of its own, so it also fits inside the dashboard.
function RouteStatus({ title, description, children }: Props) {
    return (
        <Empty className="min-h-[70svh]">
            <EmptyHeader>
                <EmptyTitle>
                    <h1 className="font-said text-2xl font-extrabold">{title}</h1>
                </EmptyTitle>
                <EmptyDescription>{description}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{children}</EmptyContent>
        </Empty>
    );
}

export function ErrorPage({ error }: ErrorComponentProps) {
    const router = useRouter();
    const [isRetrying, setIsRetrying] = useState(false);

    // Runs the loaders again, which also clears this error if they succeed. `reset` alone would not reload.
    async function retry() {
        setIsRetrying(true);
        await router.invalidate();
        setIsRetrying(false);
    }

    return (
        <RouteStatus title="This page couldn't load" description="Check your connection, then try again.">
            <div className="flex gap-2">
                <Button disabled={isRetrying} onClick={retry}>
                    {isRetrying ? "Trying..." : "Try again"}
                </Button>
                <Link to="/" className={buttonVariants({ variant: "outline" })}>
                    Go to home
                </Link>
            </div>
            {import.meta.env.DEV && (
                <p className="font-mono text-xs break-all text-muted-foreground">{String(error)}</p>
            )}
        </RouteStatus>
    );
}

export function NotFoundPage() {
    return (
        <RouteStatus title="Page not found" description="There's nothing at this address.">
            <Link to="/" className={buttonVariants()}>
                Go to home
            </Link>
        </RouteStatus>
    );
}
