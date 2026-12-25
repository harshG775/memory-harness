import { cn } from "cn";
import { useState, type ComponentProps } from "react";
import { Drawer as DrawerPrimitive } from "vaul";

import { PortalContainer } from "#/components/ui/portal-container";

function Drawer({ ...props }: ComponentProps<typeof DrawerPrimitive.Root>) {
    return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

// A sheet from the bottom edge, with a handle to drag it by.
function DrawerContent({ className, children, ...props }: ComponentProps<typeof DrawerPrimitive.Content>) {
    // Menus and dialogs opened from inside are put inside. Outside, a drawer keeps them from being used.
    const [node, setNode] = useState<HTMLDivElement | null>(null);

    return (
        <DrawerPrimitive.Portal>
            <DrawerPrimitive.Overlay data-slot="drawer-overlay" className="fixed inset-0 z-40 bg-black/50" />
            <DrawerPrimitive.Content
                ref={setNode}
                data-slot="drawer-content"
                aria-describedby={undefined}
                className={cn(
                    "fixed inset-x-0 bottom-0 z-40 flex h-[92svh] flex-col rounded-t-xl border-t bg-background outline-none select-text!",
                    className,
                )}
                {...props}
            >
                <PortalContainer value={node ?? undefined}>
                    <DrawerPrimitive.Handle preventCycle className="my-2 shrink-0 bg-muted-foreground!" />
                    {children}
                </PortalContainer>
            </DrawerPrimitive.Content>
        </DrawerPrimitive.Portal>
    );
}

function DrawerTitle({ ...props }: ComponentProps<typeof DrawerPrimitive.Title>) {
    return <DrawerPrimitive.Title data-slot="drawer-title" {...props} />;
}

export { Drawer, DrawerContent, DrawerTitle };
