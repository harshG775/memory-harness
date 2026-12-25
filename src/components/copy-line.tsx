import { useState } from "react";

import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";

export function CopyLine({ text, className }: { text: string; className?: string }) {
    const [isCopied, setIsCopied] = useState(false);

    async function copy() {
        await navigator.clipboard.writeText(text);
        setIsCopied(true);
    }

    return (
        <div className={cn("flex items-start gap-3 rounded-lg border bg-muted/50 p-3", className)}>
            <code className="min-w-0 flex-1 self-center font-mono text-sm wrap-anywhere whitespace-pre-wrap">
                {text}
            </code>
            <Button variant="outline" size="sm" onClick={copy}>
                {isCopied ? "Copied" : "Copy"}
            </Button>
        </div>
    );
}
