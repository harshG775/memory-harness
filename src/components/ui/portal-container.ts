import { createContext, useContext } from "react";

// Where menus and dialogs are added to the page. Unset means the body.
export const PortalContainer = createContext<HTMLElement | undefined>(undefined);

export const usePortalContainer = () => useContext(PortalContainer);
