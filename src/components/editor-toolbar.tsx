import type { Ctx } from "@milkdown/kit/ctx";
import { editorViewCtx } from "@milkdown/kit/core";
import {
    liftListItemCommand,
    toggleEmphasisCommand,
    toggleInlineCodeCommand,
    toggleLinkCommand,
    toggleStrongCommand,
    turnIntoTextCommand,
    wrapInBlockquoteCommand,
    wrapInBulletListCommand,
    wrapInHeadingCommand,
    wrapInOrderedListCommand,
} from "@milkdown/kit/preset/commonmark";
import { toggleStrikethroughCommand } from "@milkdown/kit/preset/gfm";
import { lift } from "@milkdown/kit/prose/commands";
import { callCommand, type $Command } from "@milkdown/kit/utils";
import {
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    Italic,
    Link,
    List,
    ListOrdered,
    Strikethrough,
    TextQuote,
    type LucideIcon,
} from "lucide-react";
import { useState, type SubmitEvent } from "react";

import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Separator } from "#/components/ui/separator";

export type EditorAction = (ctx: Ctx) => unknown;

// `name` is the mark or block that shows the button as pressed. Pressing it again runs `off`.
type Format = {
    name: string;
    label: string;
    Icon: LucideIcon;
    on: EditorAction;
    off: EditorAction;
    isDisabled?: boolean;
};

// A command has no key until an editor is running, so the key is read when the button is pressed.
function command<T>(plugin: $Command<T>, payload?: T): EditorAction {
    return (ctx) => callCommand(plugin.key, payload)(ctx);
}

const paragraph = command(turnIntoTextCommand);
const liftItem = command(liftListItemCommand);

function liftQuote(ctx: Ctx) {
    const view = ctx.get(editorViewCtx);
    lift(view.state, view.dispatch);
}

function toggle(name: string, label: string, Icon: LucideIcon, action: EditorAction): Format {
    return { name, label, Icon, on: action, off: action };
}

function heading(level: number, Icon: LucideIcon): Format {
    const on = command(wrapInHeadingCommand, level);
    return { name: `heading${level}`, label: `Heading ${level}`, Icon, on, off: paragraph };
}

const TEXT_FORMATS: Format[] = [
    toggle("strong", "Bold", Bold, command(toggleStrongCommand)),
    toggle("emphasis", "Italic", Italic, command(toggleEmphasisCommand)),
    toggle("strike_through", "Strikethrough", Strikethrough, command(toggleStrikethroughCommand)),
    toggle("inlineCode", "Code", Code, command(toggleInlineCodeCommand)),
];

const BLOCK_FORMATS: Format[] = [
    heading(1, Heading1),
    heading(2, Heading2),
    heading(3, Heading3),
    {
        name: "bullet_list",
        label: "Bullet list",
        Icon: List,
        on: command(wrapInBulletListCommand),
        off: liftItem,
    },
    {
        name: "ordered_list",
        label: "Numbered list",
        Icon: ListOrdered,
        on: command(wrapInOrderedListCommand),
        off: liftItem,
    },
    {
        name: "blockquote",
        label: "Quote",
        Icon: TextQuote,
        on: command(wrapInBlockquoteCommand),
        off: liftQuote,
    },
];

type EditorToolbarProps = {
    active: ReadonlySet<string>;
    hasSelection: boolean;
    run: (action: EditorAction) => void;
};

export function EditorToolbar({ active, hasSelection, run }: EditorToolbarProps) {
    const [isAddingLink, setIsAddingLink] = useState(false);
    const isLink = active.has("link");

    function addLink(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("href");
        const href = typeof value === "string" ? value.trim() : "";
        if (href) run(command(toggleLinkCommand, { href }));
        setIsAddingLink(false);
    }

    function button({ name, label, Icon, on, off, isDisabled }: Format) {
        const isActive = active.has(name);
        return (
            <Button
                key={name}
                variant={isActive ? "secondary" : "ghost"}
                size="icon-sm"
                aria-label={label}
                aria-pressed={isActive}
                title={label}
                disabled={isDisabled}
                // Keeps the text selected while the button is pressed.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run(isActive ? off : on)}
            >
                <Icon />
            </Button>
        );
    }

    return (
        <div
            role="toolbar"
            aria-label="Formatting"
            className="flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
            {isAddingLink ? (
                <form className="flex items-center gap-1" onSubmit={addLink}>
                    <Input
                        name="href"
                        aria-label="Link address"
                        placeholder="https://"
                        autoFocus
                        className="h-8 w-52"
                    />
                    <Button type="submit" size="sm">
                        Add link
                    </Button>
                </form>
            ) : (
                <>
                    {TEXT_FORMATS.map(button)}
                    {button({
                        name: "link",
                        label: isLink ? "Remove link" : "Link",
                        Icon: Link,
                        on: () => setIsAddingLink(true),
                        off: command(toggleLinkCommand),
                        // A link needs text to sit on.
                        isDisabled: !hasSelection,
                    })}
                    <Separator orientation="vertical" className="mx-1 h-5 self-center" />
                    {BLOCK_FORMATS.map(button)}
                </>
            )}
        </div>
    );
}
