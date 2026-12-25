import { useState } from "react";

import { Button } from "#/components/ui/button";

export function CopyLine({ text }: { text: string }) {
    const [isCopied, setIsCopied] = useState(false);

    async function copy() {
        await navigator.clipboard.writeText(text);
        setIsCopied(true);
    }

    return (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/50 p-3">
            <code className="min-w-0 flex-1 self-center font-mono text-sm wrap-anywhere">{text}</code>
            <Button variant="outline" size="sm" onClick={copy}>
                {isCopied ? "Copied" : "Copy"}
            </Button>
        </div>
    );
}
