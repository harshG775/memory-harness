import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Props = { title: string; description?: string; children: ReactNode };

// The frame for signing in, signing up and consent. The header lines up with the home page's.
export function AuthShell({ title, description, children }: Props) {
    return (
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
            <header className="flex h-16 items-center">
                <Link to="/" className="text-lg font-semibold tracking-tight">
                    memory-harness
                </Link>
            </header>
            <main className="mx-auto max-w-sm space-y-8 pt-10 pb-16 sm:pt-16">
                <div className="space-y-2">
                    <h1 className="font-said text-3xl leading-tight font-extrabold tracking-tight text-balance wrap-break-word">
                        {title}
                    </h1>
                    {description && <p className="text-base wrap-break-word text-muted-foreground">{description}</p>}
                </div>
                {children}
            </main>
        </div>
    );
}
