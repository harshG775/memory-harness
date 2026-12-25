import { Link } from "@tanstack/react-router";
import type { ComponentProps, MouseEvent } from "react";

import { useCanvas } from "#/components/canvas/canvas-context";
import { isArtifactPath } from "#/packages/artifact/artifact-path";

type FileLinkProps = Omit<ComponentProps<"a">, "href"> & { path: string };

// A link to a saved file. An artifact opens in the canvas. Ctrl+click and a new tab still get its full page.
export function FileLink({ path, onClick, children, ...props }: FileLinkProps) {
    const { references } = useCanvas();

    function open(event: MouseEvent<HTMLAnchorElement>) {
        onClick?.(event);
        const isPlain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (!isPlain || event.defaultPrevented || !isArtifactPath(path)) return;
        event.preventDefault();
        references.open(path);
    }

    return (
        <Link {...props} to="/dashboard/files/$" params={{ _splat: path }} onClick={open}>
            {children}
        </Link>
    );
}
