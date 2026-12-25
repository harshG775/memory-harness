import { useCanvas } from "#/components/canvas/canvas-context";
import { CanvasPanel } from "#/components/canvas/canvas-panel";
import { Drawer, DrawerContent, DrawerTitle } from "#/components/ui/drawer";

// The canvas on a small screen.
export function CanvasDrawer() {
    const { state, dispatch } = useCanvas();

    return (
        // Only the handle drags it, which leaves scrolling and text selection alone.
        <Drawer open={state.isOpen} onOpenChange={(isOpen) => !isOpen && dispatch({ type: "hide" })} handleOnly>
            {/* Escape belongs to the menus and dialogs inside, so it doesn't close the drawer too. */}
            <DrawerContent onEscapeKeyDown={(event) => event.preventDefault()}>
                <DrawerTitle className="sr-only">Canvas</DrawerTitle>
                <CanvasPanel />
            </DrawerContent>
        </Drawer>
    );
}
