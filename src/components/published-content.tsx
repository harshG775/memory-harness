import { cn } from "cn";
import { Suspense, useRef } from "react";

import { kindOf } from "#/components/artifact-kinds";
import { ArtifactPreview, isPreviewKind } from "#/components/canvas/artifact-preview";
import { MarkdownEditor } from "#/components/lazy-editors";
import type { ArtifactMimeType } from "#/packages/artifact/artifact-path";

const ignore = () => {};

type PublishedContentProps = {
    title: string;
    mimeType: ArtifactMimeType;
    content: string;
    // Without a border or a height of its own, for a page that is only the file.
    isBare?: boolean;
};

// A published copy, to look at. Nothing here writes.
export function PublishedContent({ title, mimeType, content, isBare }: PublishedContentProps) {
    const writeRef = useRef<() => string | undefined>(null);
    const kind = kindOf(mimeType);

    if (kind === "markdown") {
        return (
            <div className="mx-auto w-full max-w-208 sm:px-6">
                <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
                    <MarkdownEditor
                        content={content.replaceAll("\r\n", "\n")}
                        label={title}
                        readOnly
                        hasToolbar={false}
                        onEdit={ignore}
                        onChange={ignore}
                        writeRef={writeRef}
                    />
                </Suspense>
            </div>
        );
    }
    if (isPreviewKind(kind)) return <ArtifactPreview kind={kind} text={content} title={title} isBare={isBare} />;
    return (
        <pre className={cn("overflow-x-auto font-stored text-sm", !isBare && "rounded-xl bg-muted/50 p-4")}>
            {content}
        </pre>
    );
}
