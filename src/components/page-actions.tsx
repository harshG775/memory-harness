import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

// The right end of the page header. A page puts its own controls there.
export const PageActionsSlot = createContext<HTMLElement | null>(null);

export function PageActions({ children }: { children: ReactNode }) {
    const slot = useContext(PageActionsSlot);
    return slot && createPortal(children, slot);
}
