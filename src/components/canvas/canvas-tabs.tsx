import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useCanvas } from "#/components/canvas/canvas-context";
import { iconOf, lookOf } from "#/components/file-icon";
import { toneOf } from "#/components/memory-folders";
import { Button } from "#/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { TabsList, TabsTrigger } from "#/components/ui/tabs";
import { cn } from "#/lib/utils";
import { isDirty } from "#/packages/canvas/draft";
import { tabLabels } from "#/packages/canvas/tabs";

// Scrolls only the strip, never a box around it.
function reveal(list: HTMLElement) {
    const tab = list.querySelector("[data-current]");
    if (!tab) return;
    const box = list.getBoundingClientRect();
    const { left, right } = tab.getBoundingClientRect();
    if (left < box.left) list.scrollLeft -= box.left - left;
    else if (right > box.right) list.scrollLeft += right - box.right;
}

type CanvasTabStripProps = {
    onClose: (path: string) => void;
    onCloseMany: (paths: string[]) => void;
    // The buttons at the end of the strip.
    children: ReactNode;
};

export function CanvasTabStrip({ onClose, onCloseMany, children }: CanvasTabStripProps) {
    const { state, dispatch, drafts } = useCanvas();
    const { tabs, active } = state;
    const listRef = useRef<HTMLDivElement>(null);
    // Whether there are more tabs out of sight on each side.
    const [more, setMore] = useState({ start: false, end: false });
    const labels = tabLabels(tabs);
    const hasUnsaved = tabs.some((path) => isDirty(drafts[path]));

    function measure() {
        const list = listRef.current;
        if (!list) return;
        const start = list.scrollLeft > 1;
        const end = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
        setMore((current) => (current.start === start && current.end === end ? current : { start, end }));
    }

    // The active tab is kept in sight: opening a file can add it beyond the edge.
    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        // It also reports once when it starts, which covers a change of tab.
        const observer = new ResizeObserver(() => {
            reveal(list);
            measure();
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, [active, tabs]);

    const fade = `linear-gradient(to right, ${more.start ? "transparent, black 2rem" : "black"}, ${
        more.end ? "black calc(100% - 2rem), transparent" : "black"
    })`;

    return (
        // The line under the strip is drawn inside it, so the active tab can cover its part and join the file.
        <div className="flex min-h-14 items-end gap-1 bg-muted/40 px-2 shadow-[inset_0_-1px_0_var(--border)]">
            <TabsList
                ref={listRef}
                aria-label="Open files"
                className="h-auto! min-w-0 flex-1 items-end justify-start gap-0.5 overflow-x-auto overflow-y-hidden rounded-none bg-transparent p-0 [scrollbar-width:none]"
                style={{ maskImage: fade }}
                onScroll={measure}
                // A mouse wheel only turns up and down.
                onWheel={(event) => {
                    if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY;
                }}
            >
                {labels.map(({ path, name, folder }) => {
                    const Icon = iconOf(path);
                    const isActive = path === active;
                    const isUnsaved = isDirty(drafts[path]);
                    return (
                        <div
                            key={path}
                            data-current={isActive || undefined}
                            style={toneOf(lookOf(path).tone)}
                            className={cn(
                                "group/tab relative flex h-10 shrink-0 items-center rounded-t-lg border border-b-0 pr-1.5",
                                isActive
                                    ? "border-border bg-background text-foreground before:absolute before:inset-x-3 before:-top-px before:h-0.5 before:rounded-full before:bg-(--tone)"
                                    : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                            )}
                            // The middle button closes, as in a browser.
                            onMouseDown={(event) => event.button === 1 && event.preventDefault()}
                            onAuxClick={(event) => event.button === 1 && onClose(path)}
                        >
                            <TabsTrigger
                                value={path}
                                title={path}
                                className="h-full! flex-none gap-2 rounded-t-lg border-0! bg-transparent! pr-1.5 pl-3 text-inherit! shadow-none! focus-visible:ring-inset"
                                onKeyDown={(event) => {
                                    if (event.key !== "Delete") return;
                                    event.preventDefault();
                                    onClose(path);
                                }}
                            >
                                <Icon className={cn("text-(--tone)", !isActive && "opacity-70")} />
                                <span className="max-w-44 truncate">{name}</span>
                                {folder && <span className="text-xs text-muted-foreground">{folder}</span>}
                            </TabsTrigger>
                            {/* Unsaved shows as a dot, which turns into the close button under the pointer. */}
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                aria-label={isUnsaved ? `Close ${name}, not saved` : `Close ${name}`}
                                title="Close"
                                className={cn(
                                    !isActive &&
                                        !isUnsaved &&
                                        "opacity-0 group-hover/tab:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
                                )}
                                onClick={() => onClose(path)}
                            >
                                {isUnsaved && (
                                    <span className="size-2 rounded-full bg-foreground group-hover/tab:hidden" />
                                )}
                                <X className={cn(isUnsaved && "hidden group-hover/tab:block")} />
                            </Button>
                        </div>
                    );
                })}
            </TabsList>

            <div className="flex h-14 shrink-0 items-center gap-0.5">
                {tabs.length > 1 && (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label="All open files" />}
                        >
                            <ChevronDown />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-72">
                            <DropdownMenuGroup>
                                <DropdownMenuLabel>{tabs.length} open files</DropdownMenuLabel>
                                {labels.map(({ path, name, folder }) => {
                                    const Icon = iconOf(path);
                                    return (
                                        <DropdownMenuItem
                                            key={path}
                                            title={path}
                                            style={toneOf(lookOf(path).tone)}
                                            onClick={() => dispatch({ type: "activate", path })}
                                        >
                                            <Icon className="text-(--tone)!" />
                                            <span className="truncate">{name}</span>
                                            {folder && <span className="text-xs text-muted-foreground">{folder}</span>}
                                            {isDirty(drafts[path]) && (
                                                <span className="size-2 shrink-0 rounded-full bg-foreground">
                                                    <span className="sr-only">Not saved</span>
                                                </span>
                                            )}
                                            {path === active && <Check className="ml-auto" />}
                                        </DropdownMenuItem>
                                    );
                                })}
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onCloseMany(tabs.filter((path) => path !== active))}>
                                Close other tabs
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onCloseMany(tabs)}>Close all tabs</DropdownMenuItem>
                            {hasUnsaved && (
                                <p className="px-2 py-1.5 text-xs text-muted-foreground">
                                    Tabs with unsaved changes stay open.
                                </p>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
                {children}
            </div>
        </div>
    );
}
