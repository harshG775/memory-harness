import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { Download } from "lucide-react";
import { useState } from "react";

import { kindOf, type ArtifactKind } from "#/components/artifact-kinds";
import { useCanvas } from "#/components/canvas/canvas-context";
import { download } from "#/components/download";
import { iconOf } from "#/components/file-icon";
import { toneOf } from "#/components/memory-folders";
import { Button } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "#/components/ui/item";
import { isArtifactPath, mimeTypeOf } from "#/packages/artifact/artifact-path";
import { fileQuery } from "#/packages/canvas/load-file";

// What each kind of artifact is called on its card, and the colour token of its icon.
const LOOKS: Record<ArtifactKind, { label: string; tone: string }> = {
    html: { label: "Code", tone: "episodic" },
    react: { label: "Code", tone: "muted-foreground" },
    text: { label: "Code", tone: "muted-foreground" },
    markdown: { label: "Document", tone: "semantic" },
    typst: { label: "Document", tone: "semantic" },
    mermaid: { label: "Diagram", tone: "procedural" },
    svg: { label: "Image", tone: "procedural" },
    json: { label: "Data", tone: "muted-foreground" },
    csv: { label: "Data", tone: "muted-foreground" },
};

// A memory takes the colour of its type, the first folder of its path, as in the sidebar.
const lookOf = (path: string) =>
    isArtifactPath(path) ? LOOKS[kindOf(mimeTypeOf(path))] : { label: "Memory", tone: path.split("/")[0]! };

// The files a document names, as cards that open them in the canvas.
export function ReferencedFiles({ paths }: { paths: string[] }) {
    const { state, references } = useCanvas();
    const queryClient = useQueryClient();
    const [error, setError] = useState<string>();

    async function save(wanted: string[]) {
        setError(undefined);
        try {
            for (const path of wanted) {
                const file = await queryClient.fetchQuery(fileQuery(path));
                if (!file) continue;
                const name = path.slice(path.lastIndexOf("/") + 1);
                download(name, file.content, "mimeType" in file ? file.mimeType : "text/markdown");
            }
        } catch {
            setError("The download didn't finish. Try again.");
        }
    }

    return (
        <section aria-label="Files mentioned here" className="space-y-3">
            <ItemGroup className="gap-2">
                {paths.map((path) => {
                    const { label, tone } = lookOf(path);
                    const Icon = iconOf(path);
                    const name = path.slice(path.lastIndexOf("/") + 1);
                    const dot = name.lastIndexOf(".");
                    const isShown = state.isOpen && state.active === path;
                    return (
                        <Item
                            key={path}
                            role="listitem"
                            variant="muted"
                            size="sm"
                            style={toneOf(tone)}
                            className={cn(
                                "relative flex-nowrap rounded-lg hover:bg-muted has-focus-visible:border-ring",
                                isShown && "bg-(--tone)/10 hover:bg-(--tone)/15",
                            )}
                        >
                            <ItemMedia className="size-8 rounded-md bg-(--tone)/12 text-(--tone) group-has-data-[slot=item-description]/item:translate-y-0 group-has-data-[slot=item-description]/item:self-center">
                                <Icon className="size-4" />
                            </ItemMedia>
                            <ItemContent className="min-w-0 gap-0">
                                <ItemTitle>
                                    {/* Stretched over the card, so all of it opens the file. */}
                                    <button
                                        type="button"
                                        title={path}
                                        aria-current={isShown || undefined}
                                        className="text-left outline-none after:absolute after:inset-0 after:cursor-pointer after:rounded-lg"
                                        onClick={() => references.open(path)}
                                    >
                                        {name.slice(0, dot).replaceAll("-", " ")}
                                    </button>
                                </ItemTitle>
                                <ItemDescription className="text-xs">
                                    {label} · {name.slice(dot + 1).toUpperCase()}
                                </ItemDescription>
                            </ItemContent>
                            <ItemActions className="relative">
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Download ${name}`}
                                    title="Download"
                                    onClick={() => save([path])}
                                >
                                    <Download />
                                </Button>
                            </ItemActions>
                        </Item>
                    );
                })}
            </ItemGroup>
            {paths.length > 1 && (
                <Button variant="secondary" size="sm" onClick={() => save(paths)}>
                    <Download />
                    Download all
                </Button>
            )}
            <FieldError>{error}</FieldError>
        </section>
    );
}
