import { PanelRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePanelRef } from "react-resizable-panels";

import { useCanvas } from "#/components/canvas/canvas-context";
import { CanvasDrawer } from "#/components/canvas/canvas-drawer";
import { CanvasPanel } from "#/components/canvas/canvas-panel";
import { Button } from "#/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "#/components/ui/resizable";
import { useIsDesktop } from "#/hooks/use-is-desktop";

// Brings the canvas back. While it shows, its own hide button is the one to use.
export function CanvasToggle() {
    const { state, dispatch } = useCanvas();
    if (state.isOpen) return null;
    return (
        <Button
            variant="ghost"
            size="sm"
            aria-label={`Show canvas, ${state.tabs.length} open`}
            onClick={() => dispatch({ type: "show" })}
        >
            <PanelRight />
            {state.tabs.length > 0 && <span className="tabular-nums">{state.tabs.length}</span>}
        </Button>
    );
}

// The page, with the canvas beside it on a wide screen and over it on a small one.
export function CanvasLayout({ children }: { children: ReactNode }) {
    const { state, dispatch } = useCanvas();
    const isDesktop = useIsDesktop();
    const pageRef = usePanelRef();
    const canvasRef = usePanelRef();
    const [isFullWidth, setIsFullWidth] = useState(false);
    // The canvas panel's share of the width when it was last showing.
    const sizeRef = useRef(50);
    // The tabs are drawn once the canvas is first shown, then kept while it is hidden.
    const [wasOpened, setWasOpened] = useState(false);
    if (state.isOpen && !wasOpened) setWasOpened(true);

    useEffect(() => {
        // The group only knows about a panel that was just added after a frame.
        const frame = requestAnimationFrame(() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            if (!state.isOpen) {
                pageRef.current?.expand();
                canvas.collapse();
            } else if (canvas.isCollapsed()) {
                canvas.resize(`${sizeRef.current}%`);
            }
        });
        return () => cancelAnimationFrame(frame);
    }, [state.isOpen, isDesktop, canvasRef, pageRef]);

    function toggleFullWidth() {
        if (isFullWidth) pageRef.current?.expand();
        else pageRef.current?.collapse();
    }

    return (
        <>
            <ResizablePanelGroup className="min-w-0 flex-1">
                <ResizablePanel
                    id="page"
                    panelRef={pageRef}
                    minSize="20rem"
                    collapsible
                    collapsedSize={0}
                    onResize={(size) => setIsFullWidth(size.inPixels === 0)}
                >
                    {children}
                </ResizablePanel>
                {isDesktop && (
                    <>
                        <ResizableHandle
                            withHandle={state.isOpen}
                            disabled={!state.isOpen}
                            className={state.isOpen ? undefined : "w-0 after:hidden"}
                        />
                        <ResizablePanel
                            id="canvas"
                            panelRef={canvasRef}
                            defaultSize={0}
                            minSize="22rem"
                            collapsible
                            collapsedSize={0}
                            onResize={(size, _, previous) => {
                                if (size.inPixels > 0) sizeRef.current = size.asPercentage;
                                // Dragged shut counts as hidden.
                                else if (previous?.inPixels && state.isOpen) dispatch({ type: "hide" });
                            }}
                        >
                            {wasOpened && (
                                <div inert={!state.isOpen} className="flex h-svh flex-col">
                                    <CanvasPanel isFullWidth={isFullWidth} onToggleFullWidth={toggleFullWidth} />
                                </div>
                            )}
                        </ResizablePanel>
                    </>
                )}
            </ResizablePanelGroup>
            {!isDesktop && <CanvasDrawer />}
        </>
    );
}
