import { useEffect, useRef } from "react";

// Square tiles on the ground, seen from 35 degrees above it.
const TILE_WIDTH = 64; // corner to corner
const VIEW_ANGLE = (35 * Math.PI) / 180;
const SQUASH = Math.sin(VIEW_ANGLE);
const HALF_W = TILE_WIDTH / 2;
const HALF_H = HALF_W * SQUASH;
const LIFT = (TILE_WIDTH / Math.SQRT2 / 2) * Math.cos(VIEW_ANGLE); // half a tile's side
const HOVER_RADIUS = 110;
const RING_MS = 1500;
const TINTS = ["--semantic", "--episodic", "--procedural", "--primary"];

type Point = { x: number; y: number };
type Tile = Point & { tint: number; level: number; until: number; quiet: boolean };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, (a.y - b.y) / SQUASH);

/**
 * Decorative tile field filling its parent. Tiles lift under the pointer, on press and now and then on their own,
 * but never on their own behind anything marked `data-quiet`.
 */
export function BackgroundBoxes() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const area = canvas?.parentElement;
        const context = canvas?.getContext("2d");
        if (!canvas || !area || !context) return;

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let tiles: Tile[] = [];
        let rings: (Point & { start: number })[] = [];
        let pointer: Point | null = null;
        let tints: string[] = [];
        let line = "";
        let surface = "";
        let frame = 0;
        let previous = 0;
        let nextLift = 0;

        const readColors = () => {
            const style = getComputedStyle(canvas);
            const token = (name: string) => style.getPropertyValue(name).trim();
            tints = TINTS.map(token);
            line = token("--foreground");
            surface = token("--background");
        };

        const trace = (points: [number, number][]) => {
            for (const [index, [x, y]] of points.entries()) {
                if (index === 0) context.moveTo(x, y);
                else context.lineTo(x, y);
            }
            context.closePath();
        };

        const diamond = (x: number, y: number): [number, number][] => [
            [x, y - HALF_H],
            [x + HALF_W, y],
            [x, y + HALF_H],
            [x - HALF_W, y],
        ];

        const face = (points: [number, number][], tint: string, shade: number, level: number) => {
            const paint = (color: string, alpha: number) => {
                context.globalAlpha = alpha;
                context.fillStyle = color;
                context.fill();
            };
            context.beginPath();
            trace(points);
            paint(surface, Math.min(1, level * 3)); // hides the lines behind a raised tile
            paint(tint, 0.3 * level);
            paint("black", shade * level);
            context.globalAlpha = 0.5 * level;
            context.strokeStyle = tint;
            context.stroke();
        };

        const draw = () => {
            context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
            context.beginPath();
            for (const { x, y } of tiles) trace(diamond(x, y));
            context.globalAlpha = 0.07;
            context.strokeStyle = line;
            context.stroke();

            // Tiles are stored back row first, so nearer boxes cover farther ones.
            for (const { x, y, tint, level } of tiles) {
                if (level < 0.01) continue;
                const top = y - LIFT * level;
                const color = tints[tint];
                const left: [number, number][] = [
                    [x - HALF_W, y],
                    [x, y + HALF_H],
                    [x, top + HALF_H],
                    [x - HALF_W, top],
                ];
                const right: [number, number][] = [
                    [x, y + HALF_H],
                    [x + HALF_W, y],
                    [x + HALF_W, top],
                    [x, top + HALF_H],
                ];
                face(left, color, 0.08, level);
                face(right, color, 0.18, level);
                face(diamond(x, top), color, 0, level);
            }
        };

        const step = (now: number) => {
            const seconds = Math.min(Math.max(now - previous, 0), 50) / 1000;
            previous = now;

            if (now > nextLift && tiles.length) {
                const tile = tiles[Math.floor(Math.random() * tiles.length)];
                if (!tile.quiet) tile.until = now + 2000 + Math.random() * 2000;
                nextLift = now + 100_000 / tiles.length;
            }
            rings = rings.filter((ring) => now - ring.start < RING_MS);

            for (const tile of tiles) {
                let target = tile.until > now ? 1 : 0;
                if (pointer) target = Math.max(target, 1 - distance(tile, pointer) / HOVER_RADIUS);
                for (const ring of rings) {
                    const age = now - ring.start;
                    const gap = Math.abs(distance(tile, ring) - age * 0.35);
                    target = Math.max(target, (1 - gap / 40) * (1 - age / RING_MS));
                }
                // Rises quickly, settles slowly.
                const ease = target > tile.level ? 0.25 : 0.6;
                tile.level += (target - tile.level) * (1 - Math.exp(-seconds / ease));
            }

            draw();
            frame = requestAnimationFrame(step);
        };

        const play = () => {
            if (frame || still) return;
            previous = performance.now();
            frame = requestAnimationFrame(step);
        };

        const pause = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };

        const resize = () => {
            const { clientWidth: width, clientHeight: height } = canvas;
            const scale = window.devicePixelRatio || 1;
            canvas.width = width * scale;
            canvas.height = height * scale;
            context.setTransform(scale, 0, 0, scale, 0, 0);

            const box = canvas.getBoundingClientRect();
            const quietAreas = Array.from(area.querySelectorAll("[data-quiet]"), (node) =>
                node.getBoundingClientRect(),
            );
            const isQuiet = (x: number, y: number) =>
                quietAreas.some(
                    (quiet) =>
                        x > quiet.left - box.left - HALF_W &&
                        x < quiet.right - box.left + HALF_W &&
                        y > quiet.top - box.top - HALF_H &&
                        y < quiet.bottom - box.top + HALF_H + LIFT,
                );

            tiles = [];
            for (let row = 0; (row - 1) * HALF_H <= height; row++) {
                for (let column = row % 2; (column - 1) * HALF_W <= width; column += 2) {
                    const x = column * HALF_W;
                    const y = row * HALF_H;
                    const quiet = isQuiet(x, y);
                    const raised = !quiet && Math.random() < 0.03;
                    tiles.push({
                        x,
                        y,
                        quiet,
                        tint: Math.floor(Math.random() * TINTS.length),
                        level: raised ? 1 : 0,
                        until: raised ? performance.now() + Math.random() * 3000 : 0,
                    });
                }
            }
            draw();
        };

        const locate = (event: PointerEvent): Point => {
            const box = canvas.getBoundingClientRect();
            return { x: event.clientX - box.left, y: event.clientY - box.top };
        };
        const move = (event: PointerEvent) => {
            if (event.pointerType !== "touch") pointer = locate(event);
        };
        const leave = () => {
            pointer = null;
        };
        const press = (event: PointerEvent) => {
            if (event.pointerType !== "touch") rings.push({ ...locate(event), start: performance.now() });
        };

        readColors();
        const sizes = new ResizeObserver(resize);
        sizes.observe(canvas);
        const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause()));
        visibility.observe(canvas);
        const theme = new MutationObserver(() => {
            readColors();
            draw();
        });
        theme.observe(document.documentElement, { attributeFilter: ["class"] });

        if (!still) {
            area.addEventListener("pointermove", move);
            area.addEventListener("pointerleave", leave);
            area.addEventListener("pointerdown", press);
        }

        return () => {
            pause();
            sizes.disconnect();
            visibility.disconnect();
            theme.disconnect();
            area.removeEventListener("pointermove", move);
            area.removeEventListener("pointerleave", leave);
            area.removeEventListener("pointerdown", press);
        };
    }, []);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 size-full mask-[linear-gradient(to_bottom,black_75%,transparent)]"
        />
    );
}
