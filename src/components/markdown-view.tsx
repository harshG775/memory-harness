import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { splitFrontmatter } from "#/packages/memory/frontmatter";

// AI apps write these files, so Preview never loads anything they point to. HTML in them stays text.
const COMPONENTS: Components = {
    // An image's address can carry data to another site, so it is a link until someone chooses to open it.
    img: ({ src, alt }) =>
        typeof src === "string" && src ? (
            <a href={src} target="_blank" rel="noreferrer">
                Image: {alt || src}
            </a>
        ) : (
            <span>{alt}</span>
        ),
    a: ({ node, href, id, title, children, "aria-label": label }) => {
        // A linked image is already a link, and links can't be nested.
        if (node?.children.some((child) => child.type === "element" && child.tagName === "img")) return children;
        return (
            <a
                href={href}
                id={id}
                title={title}
                aria-label={label}
                target={href?.startsWith("#") ? undefined : "_blank"}
                rel="noreferrer"
            >
                {children}
            </a>
        );
    },
    table: ({ children }) => (
        <div className="overflow-x-auto">
            <table>{children}</table>
        </div>
    ),
};

export function MarkdownView({ content }: { content: string }) {
    const { frontmatter, body } = splitFrontmatter(content);

    return (
        <div className="space-y-4">
            {frontmatter && (
                <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 font-stored text-sm text-muted-foreground">
                    {frontmatter}
                </pre>
            )}
            <div className="prose prose-app max-w-none wrap-break-word prose-headings:font-said prose-code:font-stored prose-code:before:content-none prose-code:after:content-none [&_.contains-task-list]:list-none [&_.contains-task-list]:pl-0">
                <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
                    {body}
                </Markdown>
            </div>
        </div>
    );
}
