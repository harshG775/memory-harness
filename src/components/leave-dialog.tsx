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

type Blocker = { status: "blocked" | "idle"; proceed?: () => void; reset?: () => void };

// Asks before leaving a page with unsaved work. Pass it a `useBlocker` result.
export function LeaveDialog({ blocker }: { blocker: Blocker }) {
    return (
        <AlertDialog open={blocker.status === "blocked"} onOpenChange={(isOpen) => !isOpen && blocker.reset?.()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
                    <AlertDialogDescription>Your unsaved changes will be lost.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Keep editing</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={() => blocker.proceed?.()}>
                        Discard changes
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
