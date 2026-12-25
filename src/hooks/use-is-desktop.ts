import { useSyncExternalStore } from "react";

// From this width the canvas sits beside the page. Below it, it is a drawer.
export const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
    const query = matchMedia(DESKTOP_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}

export const useIsDesktop = () =>
    useSyncExternalStore(
        subscribe,
        () => matchMedia(DESKTOP_QUERY).matches,
        () => false,
    );
