import { useEffect, useEffectEvent, useRef, useState } from "react";

export const prefersStillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `onTick` every `ms` while the returned element is on screen. Never runs for reduced motion. */
export function useTicker(ms: number, onTick: () => void, isPaused = false) {
    const ref = useRef<HTMLDivElement>(null);
    const [isOnScreen, setIsOnScreen] = useState(false);
    const tick = useEffectEvent(onTick);

    useEffect(() => {
        if (!ref.current) return;
        const watcher = new IntersectionObserver(([entry]) => setIsOnScreen(entry.isIntersecting), { threshold: 0.3 });
        watcher.observe(ref.current);
        return () => watcher.disconnect();
    }, []);

    useEffect(() => {
        if (!isOnScreen || isPaused || prefersStillness()) return;
        const timer = setInterval(() => tick(), ms);
        return () => clearInterval(timer);
    }, [ms, isOnScreen, isPaused]);

    return ref;
}
