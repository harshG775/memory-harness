import type { LucideIcon } from "lucide-react";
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
import { useReloadFiles } from "#/components/reload-files";

export type ConfirmAction = {
    label: string;
    icon: LucideIcon;
    isDestructive?: boolean;
    title: string;
    description: string;
    run: () => Promise<unknown>;
};

// Asks before running an action, then reloads the page's data. Render `dialog` and show `error`.
export function useConfirmAction() {
    const reload = useReloadFiles();
    const [chosen, setChosen] = useState<ConfirmAction>();
    const [isOpen, setIsOpen] = useState(false);
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string>();

    // `chosen` stays set while the dialog closes, so its text doesn't vanish mid-animation.
    function ask(action: ConfirmAction) {
        setError(undefined);
        setChosen(action);
        setIsOpen(true);
    }

    async function confirm(action: ConfirmAction) {
        setIsPending(true);
        try {
            await action.run();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        await reload();
        setIsPending(false);
        setIsOpen(false);
    }

    const dialog = (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            {chosen && (
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="wrap-anywhere">{chosen.title}</AlertDialogTitle>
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
    );

    return { ask, error, dialog };
}
