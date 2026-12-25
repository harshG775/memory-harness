import { useQuery } from "@tanstack/react-query";
import { Maximize2, Minimize2, PanelRightClose, Plus, X } from "lucide-react";
import { useState } from "react";

import { useCanvas } from "#/components/canvas/canvas-context";
import { iconOf } from "#/components/file-icon";
import { FileView } from "#/components/file-view";
import { PageActionsSlot } from "#/components/page-actions";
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
import { Command, CommandDialog, CommandEmpty, CommandInput, CommandItem, CommandList } from "#/components/ui/command";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { cn } from "#/lib/utils";
import { isDirty } from "#/packages/canvas/draft";
import { fileQuery } from "#/packages/canvas/load-file";

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

// One open file: its controls on top, and the file below.
function CanvasTab({ path, onClose }: { path: string; onClose: () => void }) {
    const { drafts, setDraft } = useCanvas();
    const [slot, setSlot] = useState<HTMLDivElement | null>(null);
    const { data: file, error, isPending } = useQuery(fileQuery(path));

    return (
        <>
            <div
                ref={setSlot}
                className="flex flex-wrap items-center justify-end gap-1 border-b px-3 py-2 empty:hidden"
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
                {isPending && <p className="text-muted-foreground">Loading...</p>}
                {error && <p className="text-destructive">This file couldn't be loaded. {error.message}</p>}
                {file === null && (
                    <div className="space-y-3">
                        <p>
                            <code className="font-mono break-all">{path}</code> is in the recycle bin or no longer
                            exists.
                        </p>
                        <Button variant="outline" size="sm" onClick={onClose}>
                            Close tab
                        </Button>
                    </div>
                )}
                {file && (
                    <PageActionsSlot value={slot}>
                        <FileView file={file} draft={drafts[path]} setDraft={(update) => setDraft(path, update)} />
                    </PageActionsSlot>
                )}
            </div>
        </>
    );
}

// Finds any saved file, to open it in a tab.
function OpenFileDialog({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (isOpen: boolean) => void }) {
    const { references } = useCanvas();

    return (
        <CommandDialog
            open={isOpen}
            onOpenChange={onOpenChange}
            title="Open a file"
            description="Search your memories and artifacts."
        >
            <Command>
                <CommandInput placeholder="Search files..." />
                <CommandList>
                    <CommandEmpty>No file matches.</CommandEmpty>
                    {[...references.paths].sort().map((path) => {
                        const Icon = iconOf(path);
                        return (
                            <CommandItem
                                key={path}
                                value={path}
                                onSelect={() => {
                                    references.open(path);
                                    onOpenChange(false);
                                }}
                            >
                                <Icon />
                                <span className="font-mono break-all">{path}</span>
                            </CommandItem>
                        );
                    })}
                </CommandList>
            </Command>
        </CommandDialog>
    );
}

type CanvasPanelProps = { isFullWidth?: boolean; onToggleFullWidth?: () => void };

export function CanvasPanel({ isFullWidth, onToggleFullWidth }: CanvasPanelProps) {
    const { state, dispatch, drafts, setDraft } = useCanvas();
    const { tabs, active } = state;
    const [isPicking, setIsPicking] = useState(false);
    const [closing, setClosing] = useState<string>();
    // A tab is loaded the first time it is shown, then kept, with its undo history.
    const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
    if (active && !visited.has(active)) setVisited(new Set([...visited, active]));

    function close(path: string) {
        dispatch({ type: "close", path });
        setDraft(path, () => undefined);
    }

    function askToClose(path: string) {
        // Leaving the editor writes what was typed, so it counts below.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        if (isDirty(drafts[path])) setClosing(path);
        else close(path);
    }

    return (
        <Tabs
            value={active}
            onValueChange={(path: string) => dispatch({ type: "activate", path })}
            className="h-full min-h-0 flex-1 gap-0"
        >
            <div className="flex min-h-14 items-center gap-1 border-b px-2">
                <TabsList
                    aria-label="Open files"
                    className="h-auto! min-w-0 flex-1 justify-start gap-1 overflow-x-auto overflow-y-hidden bg-transparent p-0"
                >
                    {tabs.map((path) => {
                        const Icon = iconOf(path);
                        return (
                            <div
                                key={path}
                                className={cn(
                                    "flex shrink-0 items-center rounded-md pr-1",
                                    path === active && "bg-muted",
                                )}
                                // The middle button closes, as in a browser.
                                onAuxClick={(event) => event.button === 1 && askToClose(path)}
                            >
                                <TabsTrigger
                                    value={path}
                                    title={path}
                                    className="h-8 flex-none data-active:bg-transparent data-active:shadow-none dark:data-active:border-transparent dark:data-active:bg-transparent"
                                >
                                    <Icon />
                                    <span className="max-w-40 truncate">{nameOf(path)}</span>
                                    {isDirty(drafts[path]) && (
                                        <span className="size-2 rounded-full bg-foreground">
                                            <span className="sr-only">Not saved</span>
                                        </span>
                                    )}
                                </TabsTrigger>
                                <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={`Close ${nameOf(path)}`}
                                    onClick={() => askToClose(path)}
                                >
                                    <X />
                                </Button>
                            </div>
                        );
                    })}
                </TabsList>
                <Button variant="ghost" size="icon-sm" aria-label="Open a file" onClick={() => setIsPicking(true)}>
                    <Plus />
                </Button>
                {onToggleFullWidth && (
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={isFullWidth ? "Show the page again" : "Full width"}
                        onClick={onToggleFullWidth}
                    >
                        {isFullWidth ? <Minimize2 /> : <Maximize2 />}
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Hide canvas"
                    onClick={() => dispatch({ type: "hide" })}
                >
                    <PanelRightClose />
                </Button>
            </div>

            {tabs.length === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                    <p className="text-muted-foreground">Nothing is open.</p>
                    <Button variant="outline" onClick={() => setIsPicking(true)}>
                        Open a file
                    </Button>
                </div>
            )}
            {tabs.map((path) => (
                <TabsContent key={path} value={path} keepMounted className="flex min-h-0 flex-col text-base">
                    {visited.has(path) && <CanvasTab path={path} onClose={() => askToClose(path)} />}
                </TabsContent>
            ))}

            <OpenFileDialog isOpen={isPicking} onOpenChange={setIsPicking} />
            <AlertDialog open={closing !== undefined} onOpenChange={(isOpen) => !isOpen && setClosing(undefined)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Close without saving?</AlertDialogTitle>
                        <AlertDialogDescription>Your changes to this file will be lost.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Keep editing</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                if (closing) close(closing);
                                setClosing(undefined);
                            }}
                        >
                            Discard changes
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Tabs>
    );
}
