import { useTheme } from "@lonik/themer";
import { createClientOnlyFn } from "@tanstack/react-start";
import { ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Button } from "#/components/ui/button";
import { withPolicy } from "#/packages/canvas/preview-policy";

const loadMermaid = createClientOnlyFn(async () => (await import("mermaid")).default);

export type PreviewKind = "html" | "svg" | "mermaid";

export const isPreviewKind = (kind: string): kind is PreviewKind =>
    kind === "html" || kind === "svg" || kind === "mermaid";

type ArtifactPreviewProps = { kind: PreviewKind; text: string; title: string };

// AI apps write these files, so nothing here runs in the app's own page.
export function ArtifactPreview({ kind, text, title }: ArtifactPreviewProps) {
    if (kind === "html") {
        // No `allow-same-origin`: the page's scripts can't reach the app, its cookies or its storage.
        return (
            <iframe
                title={title}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                srcDoc={withPolicy(text)}
                className="min-h-[70svh] w-full flex-1 rounded-lg border bg-white"
            />
        );
    }
    return <Zoomable kind={kind} text={text} title={title} />;
}

function Zoomable({ kind, text, title }: ArtifactPreviewProps) {
    const [zoom, setZoom] = useState(1);
    const zoomBy = (factor: number) => setZoom((current) => Math.min(8, Math.max(0.25, current * factor)));

    return (
        <div className="relative flex min-h-[70svh] flex-1 flex-col">
            {kind === "svg" ? (
                // An SVG shown as an image runs no scripts and loads nothing.
                <div className="flex-1 overflow-auto rounded-lg border">
                    <img
                        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`}
                        alt={title}
                        className="mx-auto max-w-none"
                        style={{ width: `${zoom * 100}%` }}
                    />
                </div>
            ) : (
                <Diagram text={text} title={title} zoom={zoom} />
            )}
            <div className="absolute right-3 bottom-3 flex flex-col gap-1 rounded-lg border bg-popover p-1 shadow-md">
                <Button variant="ghost" size="icon-sm" aria-label="Zoom in" onClick={() => zoomBy(1.25)}>
                    <ZoomIn />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Zoom out" onClick={() => zoomBy(0.8)}>
                    <ZoomOut />
                </Button>
            </div>
        </div>
    );
}

function Diagram({ text, title, zoom }: { text: string; title: string; zoom: number }) {
    const scheme = useTheme().resolvedTheme === "dark" ? "dark" : "light";
    const id = `diagram-${useId().replace(/\W/g, "")}`;
    const [result, setResult] = useState<{ svg?: string; error?: string }>({});

    useEffect(() => {
        let isStale = false;
        async function draw() {
            try {
                const mermaid = await loadMermaid();
                mermaid.initialize({
                    startOnLoad: false,
                    securityLevel: "strict",
                    theme: scheme === "dark" ? "dark" : "default",
                });
                const { svg } = await mermaid.render(id, text);
                if (!isStale) setResult({ svg });
            } catch (cause) {
                if (!isStale) setResult({ error: cause instanceof Error ? cause.message : "Unknown error" });
            }
        }
        void draw();
        return () => {
            isStale = true;
        };
    }, [id, text, scheme]);

    if (result.error) {
        return <p className="text-sm text-destructive">The diagram couldn't be drawn. {result.error}</p>;
    }
    if (!result.svg) return <p className="text-sm text-muted-foreground">Drawing...</p>;

    // An empty sandbox: the drawing is shown, and nothing in it can run.
    const page = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>:root{color-scheme:${scheme}}body{margin:0;padding:1rem}svg{display:block;margin:auto;zoom:${zoom}}</style>${result.svg}`;
    return <iframe title={title} sandbox="" srcDoc={page} className="w-full flex-1 rounded-lg border" />;
}
