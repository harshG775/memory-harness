import { Button } from "#/components/ui/button";

export type Heading = { pos: number; level: number; text: string };

// A deeper heading gets a shorter mark.
const MARK_WIDTHS = ["w-4", "w-3", "w-2"];

// Marks in the left margin, one per heading. Pointing at them shows the headings.
export function EditorOutline({ headings, onSelect }: { headings: Heading[]; onSelect: (pos: number) => void }) {
    return (
        <nav aria-label="Outline" className="sticky top-1/3 z-10 hidden h-0 @5xl:block">
            <ul className="group absolute top-0 -left-12 flex max-h-[55svh] flex-col overflow-y-auto rounded-lg border border-transparent p-1 hover:w-64 hover:border-border hover:bg-popover hover:shadow-md focus-within:w-64 focus-within:border-border focus-within:bg-popover focus-within:shadow-md">
                {headings.map((heading) => (
                    <li key={heading.pos} className="flex">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-3 w-full justify-start px-1 group-focus-within:h-7 group-hover:h-7"
                            onClick={() => onSelect(heading.pos)}
                        >
                            <span
                                aria-hidden
                                className={`h-0.5 rounded-full bg-muted-foreground/60 group-focus-within:hidden group-hover:hidden ${MARK_WIDTHS[Math.min(heading.level, 3) - 1]}`}
                            />
                            <span className="sr-only min-w-0 group-focus-within:not-sr-only group-hover:not-sr-only">
                                <span
                                    className="block truncate"
                                    style={{ paddingLeft: `${(heading.level - 1) * 0.75}rem` }}
                                >
                                    {heading.text}
                                </span>
                            </span>
                        </Button>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
