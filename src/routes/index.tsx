import { createFileRoute, Link } from "@tanstack/react-router";
import { Box, Globe, History, RefreshCw, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { BackgroundBoxes } from "#/components/background-boxes";
import { CanvasDemo } from "#/components/canvas-demo";
import { ConnectDiagram } from "#/components/connect-diagram";
import { ConnectTabs } from "#/components/connect-tabs";
import { ControlDemo } from "#/components/control-demo";
import { Logo } from "#/components/logo";
import { MemoryDemo } from "#/components/memory-demo";
import { toneOf } from "#/components/memory-folders";
import { SkillDemo } from "#/components/skill-demo";
import { ThemeToggle } from "#/components/theme-toggle";
import { buttonVariants } from "#/components/ui/button";
import { Separator } from "#/components/ui/separator";
import { cn } from "#/lib/utils";
import { getMcpUrl, getSession } from "#/packages/auth/auth.functions";
import { embedCode } from "#/packages/canvas/embed";

export const Route = createFileRoute("/")({
    loader: async () => {
        const [session, mcpUrl] = await Promise.all([getSession(), getMcpUrl()]);
        return { isSignedIn: Boolean(session), mcpUrl };
    },
    component: Home,
});

const SECTION_LINK = cn(buttonVariants({ variant: "ghost" }), "px-3 font-normal text-muted-foreground");
const SECTION_LINKS = (
    <>
        <a href="#how" className={SECTION_LINK}>
            Memory
        </a>
        <a href="#canvas" className={SECTION_LINK}>
            Canvas
        </a>
        <a href="#skills" className={SECTION_LINK}>
            Skills
        </a>
        <a href="#sharing" className={SECTION_LINK}>
            Sharing
        </a>
        <a href="#connect" className={SECTION_LINK}>
            Connect
        </a>
    </>
);

const SHARING_RULES = [
    { icon: Globe, tone: "semantic", text: "Anyone with the link can read it. Nobody can edit it." },
    { icon: RefreshCw, tone: "episodic", text: "It shows the version you published until you press Update." },
    { icon: Box, tone: "procedural", text: "Other sites can embed it only if you add their domain." },
    { icon: Trash2, tone: "semantic", text: "Move the file to the recycle bin and the link stops working." },
];

// What the control demo can't show by being used.
const SAFEGUARDS = [
    {
        icon: History,
        tone: "semantic",
        title: "No silent overwrites",
        body: "Every file has a version. A client working from an old one has to read it again before it can save.",
    },
    {
        icon: Box,
        tone: "procedural",
        title: "Previews are boxed in",
        body: "A web page your assistant wrote runs in a sandbox. It can’t reach your account or your memory.",
    },
];

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";
const HEADING = "font-said min-w-0 text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-5xl";
const LEAD = "text-lg text-pretty text-muted-foreground";
// The pane each block of a section sits on, in the colour of its `--tone`.
const PANEL = "rounded-2xl border border-(--tone)/20 bg-(--tone)/3 p-5";
// One high-contrast focus outline for every control on the page.
const FOCUS =
    "**:focus-visible:outline-2 **:focus-visible:outline-offset-2 **:focus-visible:outline-foreground **:focus-visible:outline-solid";
const ACTION = "h-10 bg-foreground px-5 text-background hover:bg-foreground/85";

/** Every section under the hero shares its centred heading and faintly coloured panes. */
function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
    return (
        <section id={id} className="scroll-mt-14 py-16 lg:py-24">
            <div className={cn(CONTAINER, "space-y-10 lg:space-y-12")}>
                <div className="mx-auto max-w-3xl space-y-4 text-center">
                    <h2 className={HEADING}>{title}</h2>
                    <p className={LEAD}>{lead}</p>
                </div>
                <div className="space-y-4">{children}</div>
            </div>
        </section>
    );
}

function Home() {
    const { isSignedIn, mcpUrl } = Route.useLoaderData();
    const shareUrl = `${new URL(mcpUrl).origin}/public/artifacts/4b7e91c2d05a`;

    const signInLink = (
        <Link
            to={isSignedIn ? "/dashboard" : "/sign-in"}
            className={cn(buttonVariants({ variant: "outline" }), "px-4")}
        >
            {isSignedIn ? "Dashboard" : "Sign in"}
        </Link>
    );

    return (
        <div className={cn("overflow-x-clip selection:bg-primary/35", FOCUS)}>
            <header className="sticky top-0 z-40 border-b bg-background">
                <div className={cn(CONTAINER, "flex h-14 items-center gap-6")}>
                    <Logo className="mr-auto text-base" />
                    <nav aria-label="On this page" className="flex gap-2 max-sm:hidden">
                        {SECTION_LINKS}
                    </nav>
                    {signInLink}
                </div>
            </header>

            <main>
                {/* The hero is the first screen: everything under the header, up to a limit on very tall ones. */}
                <div className="relative isolate grid min-h-[min(100svh-3.5rem,60rem)] items-center">
                    <BackgroundBoxes />
                    <section className={cn(CONTAINER, "space-y-12 py-12 lg:space-y-16")}>
                        <div data-quiet className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
                            <h1 className="font-said text-4xl leading-[1.1] font-semibold tracking-tight wrap-break-word text-balance sm:text-5xl lg:text-6xl">
                                Tell one assistant. The others remember.
                            </h1>
                            <p className={LEAD}>One long-term memory for every AI app that supports MCP.</p>
                            <Link
                                to={isSignedIn ? "/dashboard" : "/sign-up"}
                                className={cn(buttonVariants(), ACTION, "h-11 px-6 text-base")}
                            >
                                {isSignedIn ? "Open dashboard" : "Create your account"}
                            </Link>
                        </div>
                        <ConnectDiagram />
                    </section>
                </div>

                <Section
                    id="how"
                    title="Say it once"
                    lead="What you tell one assistant is saved as a file the others can read, filed under you, people, topics, areas or sessions."
                >
                    <MemoryDemo />
                </Section>

                <Section
                    id="memory"
                    title="Your memory stays yours to check"
                    lead="Read and edit what your assistants save, bring back what they delete and cut off any app. Try it on these samples."
                >
                    <ControlDemo />
                    <dl className="grid gap-4 text-sm sm:grid-cols-2">
                        {SAFEGUARDS.map(({ icon: Icon, tone, title, body }) => (
                            <div key={title} style={toneOf(tone)} className={cn(PANEL, "space-y-2")}>
                                <dt className="flex items-center gap-2 font-medium">
                                    <Icon className="size-4 text-(--tone)" aria-hidden />
                                    {title}
                                </dt>
                                <dd className="text-pretty text-muted-foreground">{body}</dd>
                            </div>
                        ))}
                    </dl>
                </Section>

                <Section
                    id="canvas"
                    title="Open what they make"
                    lead="Pages, diagrams, documents and code your assistants save open in a canvas, beside the memory that mentions them. Edit any of them. Pages, diagrams and images also preview. Try clicking a file name."
                >
                    <CanvasDemo />
                </Section>

                <Section
                    id="skills"
                    title="Teach them how you work"
                    lead="Write or upload a skill: instructions in a SKILL.md, with any files it needs. Apps that support skills can read and follow it, but only you can change it."
                >
                    <SkillDemo />
                </Section>

                <Section
                    id="sharing"
                    title="Share one file, not your memory"
                    lead="Publish a file your assistant made to get a public link. Memories can’t be published, and your assistants can’t publish anything."
                >
                    <dl style={toneOf("episodic")} className={cn(PANEL, "space-y-6 text-sm")}>
                        <div className="space-y-2">
                            <dt className="text-muted-foreground">As a link</dt>
                            <dd className="font-stored wrap-anywhere">{shareUrl}</dd>
                        </div>
                        <div className="space-y-2">
                            <dt className="text-muted-foreground">On your own site</dt>
                            <dd className="font-stored rounded-lg border p-4 wrap-anywhere">
                                {embedCode(`${shareUrl}/embed`, "signup.html")}
                            </dd>
                        </div>
                    </dl>
                    <ul className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        {SHARING_RULES.map(({ icon: Icon, tone, text }) => (
                            <li key={text} style={toneOf(tone)} className={cn(PANEL, "space-y-3 text-pretty")}>
                                <Icon className="size-5 text-(--tone)" aria-hidden />
                                <p className="text-muted-foreground">{text}</p>
                            </li>
                        ))}
                    </ul>
                </Section>

                <Section
                    id="connect"
                    title="Connect any MCP app"
                    lead="Add one address to your app, then sign in. It can read and change your memories and files, but can’t delete anything forever."
                >
                    <div className="min-w-0 space-y-6">
                        <ConnectTabs mcpUrl={mcpUrl} isTinted />
                        {!isSignedIn && (
                            <div className="flex justify-center">
                                <Link to="/sign-up" className={cn(buttonVariants(), ACTION, "h-11 px-6 text-base")}>
                                    Create your account
                                </Link>
                            </div>
                        )}
                    </div>
                </Section>
            </main>

            <footer>
                <Separator />
                <div className={cn(CONTAINER, "flex flex-wrap items-center gap-x-6 gap-y-4 py-8")}>
                    <Logo className="mr-auto text-base" />
                    <nav aria-label="Footer" className="flex flex-wrap gap-2">
                        {SECTION_LINKS}
                    </nav>
                    <ThemeToggle />
                    {signInLink}
                </div>
            </footer>
        </div>
    );
}
