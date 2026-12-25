import { cn } from "#/lib/utils";

// The favicon and the name, wherever the app signs itself.
export function Logo({ className }: { className?: string }) {
    return (
        <span className={cn("flex items-center gap-2 text-lg font-semibold tracking-tight", className)}>
            <img src="/favicon.svg" alt="" className="size-5" />
            memory-harness
        </span>
    );
}
