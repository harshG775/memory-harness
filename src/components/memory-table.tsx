import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { FieldError } from "#/components/ui/field";

type Row = { id: string; name: string; date: Date; sizeBytes: number; actions: ReactNode };

export function MemoryTable({ dateLabel, rows, error }: { dateLabel: string; rows: Row[]; error?: string }) {
    return (
        <div className="space-y-3">
            <FieldError>{error}</FieldError>
            <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                    <tr>
                        <th className="py-2 font-medium">File</th>
                        <th className="py-2 font-medium">{dateLabel}</th>
                        <th className="py-2 text-right font-medium">Size</th>
                        <th className="py-2">
                            <span className="sr-only">Actions</span>
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {rows.map((row) => (
                        <tr key={row.id}>
                            <td className="py-2 pr-4 font-mono break-all">{row.name}</td>
                            <td className="py-2 pr-4 whitespace-nowrap">{row.date.toISOString().slice(0, 10)}</td>
                            <td className="py-2 text-right whitespace-nowrap tabular-nums">{row.sizeBytes} B</td>
                            <td className="py-2 pl-4 text-right whitespace-nowrap">{row.actions}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function useMemoryAction() {
    const router = useRouter();
    const [error, setError] = useState<string>();
    const [isPending, setIsPending] = useState(false);

    async function run(action: () => Promise<unknown>) {
        setError(undefined);
        setIsPending(true);
        try {
            await action();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        await router.invalidate();
        setIsPending(false);
    }

    return { run, error, isPending };
}
