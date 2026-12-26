import { useState, type ReactNode } from "react";

import { ArtifactPreview } from "#/components/canvas/artifact-preview";
import { iconOf, lookOf } from "#/components/file-icon";
import { toneOf } from "#/components/memory-folders";
import { Button } from "#/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { useTicker } from "#/hooks/use-ticker";
import { cn } from "#/lib/utils";
import type { ArtifactPath } from "#/packages/artifact/artifact-path";

const PAGE: ArtifactPath = "artifacts/launch/signup.html";
const MARK: ArtifactPath = "artifacts/launch/mark.svg";
const POST: ArtifactPath = "artifacts/launch/post.md";

const PAGE_SOURCE = `<!doctype html>
<meta charset="utf-8">
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; text-align: center;
         font-family: system-ui, sans-serif; background: #0b1f33; color: #f4f9ff; }
  h1 { margin: 0 0 8px; font-size: 28px; }
  p { margin: 0 0 20px; color: #9db8d2; }
  button { font: inherit; font-weight: 600; border: 0; border-radius: 999px; padding: 12px 24px;
           background: #7dd3fc; color: #06283d; cursor: pointer; }
  button:disabled { cursor: default; opacity: .7; }
</style>
<main>
  <h1>Tide opens in May</h1>
  <p>128 people are waiting</p>
  <button>Join the waitlist</button>
</main>
<script>
  const button = document.querySelector("button");
  button.onclick = () => {
    document.querySelector("p").textContent = "129 people are waiting";
    button.textContent = "You're on the list";
    button.disabled = true;
  };
</script>`;

const MARK_SOURCE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -6 480 252">
  <circle cx="120" cy="120" r="108" fill="#0b1f33"/>
  <path d="M30 128q22-26 45 0t45 0t45 0t45 0" fill="none" stroke="#7dd3fc" stroke-width="12" stroke-linecap="round"/>
  <path d="M48 162q18-20 36 0t36 0t36 0t36 0" fill="none" stroke="#7dd3fc" stroke-width="8" stroke-linecap="round" opacity=".55"/>
  <circle cx="120" cy="72" r="22" fill="#fcd34d"/>
</svg>`;

// What each tab shows: the same previews the dashboard uses.
const FILES: { path: ArtifactPath; view: ReactNode }[] = [
    { path: PAGE, view: <ArtifactPreview kind="html" text={PAGE_SOURCE} title="Waitlist page" isBare /> },
    { path: MARK, view: <ArtifactPreview kind="svg" text={MARK_SOURCE} title="Tide logo" isBare /> },
    {
        path: POST,
        view: (
            <article className="prose prose-app max-w-none p-6 prose-headings:font-said">
                <h3>Tide opens in May</h3>
                <p>Tide tables for the whole coast, on your phone, with no signal needed.</p>
                <ul>
                    <li>Join the waitlist for early access</li>
                    <li>Free for the first season</li>
                </ul>
            </article>
        ),
    },
];

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

// A memory beside the canvas. Clicking a file it names opens that file, as in the dashboard.
// Until the visitor reaches for it, it turns through the files by itself.
export function CanvasDemo() {
    const [active, setActive] = useState<string>(PAGE);
    const [isTaken, setIsTaken] = useState(false);
    const take = () => setIsTaken(true);
    const ref = useTicker(
        3500,
        () => setActive((now) => FILES[(FILES.findIndex((file) => file.path === now) + 1) % FILES.length].path),
        isTaken,
    );

    const reference = (path: ArtifactPath) => (
        <Button
            variant="link"
            style={toneOf(lookOf(path).tone)}
            className={cn(
                "-mx-2 h-8 cursor-pointer px-2 text-sm font-normal text-foreground underline decoration-dotted",
                path === active && "bg-foreground/8",
            )}
            onClick={() => setActive(path)}
        >
            {path}
        </Button>
    );

    return (
        <div
            ref={ref}
            onPointerEnter={take}
            onPointerDownCapture={take}
            onFocusCapture={take}
            style={toneOf("semantic")}
            className="flex flex-col overflow-hidden rounded-2xl border border-(--tone)/20 bg-(--tone)/3 lg:flex-row"
        >
            <div className="space-y-4 p-4 sm:p-5 lg:w-5/12 xl:w-4/12">
                <h3 className="font-stored text-sm break-all text-semantic">semantic/areas/launch.md</h3>
                <div className="font-stored space-y-2 text-sm leading-relaxed">
                    <p># Tide launch</p>
                    <p>The waitlist page is {reference(PAGE)}.</p>
                    <p>Its logo is {reference(MARK)}.</p>
                    <p>The words for launch day are in {reference(POST)}.</p>
                </div>
            </div>

            <Tabs
                value={active}
                onValueChange={setActive}
                className="min-w-0 flex-1 gap-0 border-t lg:border-t-0 lg:border-l"
            >
                <TabsList
                    aria-label="Open files"
                    className="h-auto! w-full justify-start gap-0.5 overflow-x-auto overflow-y-hidden rounded-none bg-transparent px-2 pt-2 pb-0 shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none]"
                >
                    {FILES.map(({ path }) => {
                        const Icon = iconOf(path);
                        return (
                            <TabsTrigger
                                key={path}
                                value={path}
                                style={toneOf(lookOf(path).tone)}
                                className="h-10 flex-none gap-1.5 rounded-t-lg rounded-b-none border-b-0 px-2 sm:gap-2 sm:px-3 data-active:border-border data-active:shadow-none! data-active:before:absolute data-active:before:inset-x-3 data-active:before:-top-px data-active:before:h-0.5 data-active:before:rounded-full data-active:before:bg-(--tone) dark:data-active:border-border dark:data-active:bg-background"
                            >
                                <Icon className="text-(--tone)" />
                                {nameOf(path)}
                            </TabsTrigger>
                        );
                    })}
                </TabsList>
                {/* Kept mounted, as in the canvas, so a page you've clicked stays as you left it. */}
                {FILES.map(({ path, view }) => (
                    <TabsContent
                        key={path}
                        value={path}
                        keepMounted
                        className="flex h-80 flex-none flex-col overflow-auto lg:h-96"
                    >
                        {view}
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
