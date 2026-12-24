import { useRouter } from "@tanstack/react-router";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { useState } from "react";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { FieldError } from "#/components/ui/field";

export type MemoryAction = {
    label: string;
    icon: LucideIcon;
    isDestructive?: boolean;
    title: string;
    description: string;
    run: () => Promise<unknown>;
};

type Row = { id: string; name: string; date: string; sizeBytes: number; actions: MemoryAction[] };

export function MemoryTable({ dateLabel, rows }: { dateLabel: string; rows: Row[] }) {
    const router = useRouter();
    const [chosen, setChosen] = useState<MemoryAction>();
    const [isOpen, setIsOpen] = useState(false);
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string>();

    // `chosen` stays set while the dialog closes, so its text doesn't vanish mid-animation.
    function ask(action: MemoryAction) {
        setError(undefined);
        setChosen(action);
        setIsOpen(true);
    }

    async function confirm(action: MemoryAction) {
        setIsPending(true);
        try {
            await action.run();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        await router.invalidate();
        setIsPending(false);
        setIsOpen(false);
    }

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
                            <td className="py-2 pr-4 whitespace-nowrap">{row.date}</td>
                            <td className="py-2 text-right whitespace-nowrap tabular-nums">{row.sizeBytes} B</td>
                            <td className="w-0 py-2 pl-4 text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Actions for ${row.name}`}
                                            />
                                        }
                                    >
                                        <Ellipsis />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-44">
                                        {row.actions.map((action) => (
                                            <DropdownMenuItem
                                                key={action.label}
                                                variant={action.isDestructive ? "destructive" : "default"}
                                                onClick={() => ask(action)}
                                            >
                                                <action.icon />
                                                {action.label}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
                {chosen && (
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle className="break-all">{chosen.title}</AlertDialogTitle>
                            <AlertDialogDescription>{chosen.description}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                                variant={chosen.isDestructive ? "destructive" : "default"}
                                disabled={isPending}
                                onClick={() => confirm(chosen)}
                            >
                                {isPending ? "Please wait..." : chosen.label}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                )}
            </AlertDialog>
        </div>
    );
}
