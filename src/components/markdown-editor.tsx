import "@milkdown/kit/prose/view/style/prosemirror.css";
import "@milkdown/kit/prose/tables/style/tables.css";

import {
    defaultValueCtx,
    Editor,
    editorViewOptionsCtx,
    preserveSourceCtx,
    remarkStringifyOptionsCtx,
    rootCtx,
} from "@milkdown/kit/core";
import { clipboard } from "@milkdown/kit/plugin/clipboard";
import { history } from "@milkdown/kit/plugin/history";
import { commonmark, imageSchema, linkAttr, remarkPreserveEmptyLinePlugin } from "@milkdown/kit/preset/commonmark";
import { gfm, taskCheckboxPlugin } from "@milkdown/kit/preset/gfm";
import type { Node } from "@milkdown/kit/prose/model";
import { Plugin, type EditorState } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet, type EditorView } from "@milkdown/kit/prose/view";
import { $prose, getMarkdown } from "@milkdown/kit/utils";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from "react";

import type { References } from "#/components/canvas/canvas-context";
import { EditorOutline, type Heading } from "#/components/editor-outline";
import { EditorToolbar, type EditorAction } from "#/components/editor-toolbar";
import { findReferences } from "#/packages/canvas/references";
import { splitFrontmatter } from "#/packages/memory/frontmatter";

// AI apps write these files, so the editor never loads anything they point to. HTML in them stays text.
// An image's address can carry data to another site, so the image is only named.
const imageAsText = imageSchema.extendSchema((previous) => (ctx) => {
    const schema = previous(ctx);
    return {
        ...schema,
        parseDOM: [
            ...(schema.parseDOM ?? []),
            {
                tag: "span[data-image]",
                getAttrs: (element) => ({
                    src: element.dataset.src ?? "",
                    alt: element.dataset.alt ?? "",
                    title: element.dataset.title ?? "",
                }),
            },
        ],
        toDOM: (node) => [
            "span",
            {
                "data-image": "",
                "data-src": node.attrs.src,
                "data-alt": node.attrs.alt,
                "data-title": node.attrs.title,
            },
            `Image: ${node.attrs.alt || node.attrs.src}`,
        ],
    };
});

// Without this, an empty line typed in the editor is saved as `<br />`.
const markdownPreset = commonmark.filter((plugin) => !remarkPreserveEmptyLinePlugin.includes(plugin));

// The marks and blocks around the selection, to show their buttons as pressed.
function activeFormats({ doc, schema, selection, storedMarks }: EditorState) {
    const { from, to, $from, empty } = selection;
    // With only a cursor, these are the marks the next letter gets.
    const marks = empty
        ? (storedMarks ?? $from.marks()).map((mark) => mark.type)
        : Object.values(schema.marks).filter((mark) => doc.rangeHasMark(from, to, mark));
    const names = new Set(marks.map((mark) => mark.name));
    for (let depth = $from.depth; depth > 0; depth--) {
        const node = $from.node(depth);
        names.add(node.type.name === "heading" ? `heading${node.attrs.level}` : node.type.name);
    }
    return names;
}

function headingsOf(doc: Node) {
    const headings: Heading[] = [];
    doc.descendants((node, pos) => {
        if (node.type.name === "heading") headings.push({ pos, level: node.attrs.level, text: node.textContent });
    });
    return headings;
}

// Underlines the saved files a document names. It only decorates: the Markdown is untouched.
function referencesIn(doc: Node, paths: ReadonlySet<string>) {
    const decorations: Decoration[] = [];
    const mark = (from: number, to: number, path: string) =>
        decorations.push(
            Decoration.inline(from, to, {
                class: "cursor-pointer underline decoration-dotted underline-offset-4",
                title: "Open in canvas",
                "data-ref": path,
            }),
        );
    doc.descendants((node, pos) => {
        if (!node.text) return;
        const href = node.marks.find((other) => other.type.name === "link")?.attrs.href;
        if (paths.has(href)) return void mark(pos, pos + node.nodeSize, href);
        for (const { from, to, path } of findReferences(node.text, paths)) mark(pos + from, pos + to, path);
    });
    return DecorationSet.create(doc, decorations);
}

const DOCUMENT_CLASSES = [
    "prose prose-app max-w-none wrap-break-word prose-headings:font-said prose-headings:scroll-mt-20",
    "prose-h1:mb-5 prose-h1:border-b prose-h1:pb-3 prose-h1:text-3xl prose-h2:mt-10 prose-h2:border-b prose-h2:pb-2",
    "prose-code:font-stored prose-code:before:content-none prose-code:after:content-none",
    "[&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-normal",
    "prose-pre:rounded-xl",
    "[&_.ProseMirror]:min-h-64 [&_.ProseMirror]:outline-none",
    "[&_li>p]:my-0 [&_td>p]:my-0 [&_th>p]:my-0",
    "[&_th]:border-b [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_td]:border-b [&_td]:px-2 [&_td]:py-1.5",
    "[&_li[data-item-type=task]]:list-none [&_.milkdown-task-checkbox]:float-left [&_.milkdown-task-checkbox]:mt-2 [&_.milkdown-task-checkbox]:-ml-5",
    "[&_[data-type=html]]:font-stored [&_[data-type=html]]:text-sm [&_[data-type=html]]:text-muted-foreground",
    "[&_[data-image]]:text-muted-foreground [&_[data-image]]:underline",
].join(" ");

type MarkdownEditorProps = {
    content: string;
    label: string;
    readOnly: boolean;
    hasToolbar: boolean;
    // Something was typed. The new content follows in `onChange` when the editor is left.
    onEdit: () => void;
    onChange: (content: string) => void;
    // For saving while still in the editor: writes what was typed now, and returns it.
    writeRef: RefObject<(() => string | undefined) | null>;
    // Saved files that open when their path is clicked.
    references?: References;
    // Shown under the document, above the toolbar.
    footer?: ReactNode;
};

// Edits a Markdown file as the formatted document. Only the blocks that are changed are written again.
export function MarkdownEditor(props: MarkdownEditorProps) {
    const { content, label, readOnly, hasToolbar, onEdit, onChange, writeRef, references, footer } = props;
    const referencesRef = useRef(references);
    const rootRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<Editor>(null);
    const viewRef = useRef<EditorView>(null);
    const hadFocusRef = useRef(false);
    const readOnlyRef = useRef(readOnly);
    // What the editor holds. A `content` that differs from it came from outside, so the editor starts over.
    const heldRef = useRef(content);
    const [load, setLoad] = useState(0);
    const [selection, setSelection] = useState({ key: "", isEmpty: true, active: new Set<string>() });
    const [headings, setHeadings] = useState<Heading[]>([]);
    const [hasFailed, setHasFailed] = useState(false);
    const { frontmatter } = splitFrontmatter(content);

    useEffect(() => {
        if (content === heldRef.current) return;
        heldRef.current = content;
        setLoad((count) => count + 1);
    }, [content]);

    useEffect(() => {
        const view = viewRef.current;
        readOnlyRef.current = readOnly;
        if (!view) return;
        // Locking the editor while saving takes the focus away, so it is given back.
        if (readOnly) hadFocusRef.current = view.hasFocus();
        view.setProps({});
        if (!readOnly && hadFocusRef.current) view.focus();
    }, [readOnly]);

    // The editor reads the latest paths from the ref, and is told to draw again when they change.
    useEffect(() => {
        referencesRef.current = references;
    });
    useEffect(() => {
        viewRef.current?.setProps({});
    }, [references?.paths]);

    // Text still in the editor is written before it goes away, as when the drawer closes. Declared before
    // the effect that builds the editor, so this cleanup runs while the editor is still there.
    useEffect(() => () => void writeRef.current?.(), [writeRef]);

    const report = useEffectEvent((next: string) => {
        heldRef.current = next;
        onChange(next);
    });
    const edited = useEffectEvent(() => onEdit());
    const accessibleName = useEffectEvent(() => label);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        // The frontmatter is kept as it is, and the editor gets the rest.
        const { body } = splitFrontmatter(heldRef.current);
        const prefix = heldRef.current.slice(0, heldRef.current.length - body.length);
        const join = (markdown: string) =>
            markdown && prefix && !prefix.endsWith("\n") ? `${prefix}\n${markdown}` : prefix + markdown;

        const host = document.createElement("div");
        host.className = "relative";
        root.appendChild(host);

        setHasFailed(false);

        // Turning the document into Markdown is slow for a long file, so it isn't done on each letter.
        let isPending = false;
        const write = () => {
            if (!isPending) return undefined;
            isPending = false;
            const next = join(editor.action(getMarkdown()));
            report(next);
            return next;
        };
        writeRef.current = write;

        // Tells the page about edits, and the toolbar about the selection.
        const watch = $prose(
            () =>
                new Plugin({
                    view: (view) => {
                        viewRef.current = view;
                        setHeadings(headingsOf(view.state.doc));
                        return {
                            update: (view, previous) => {
                                const { doc, selection } = view.state;
                                if (!doc.eq(previous.doc)) {
                                    isPending = true;
                                    setHeadings(headingsOf(doc));
                                    edited();
                                    // Without the focus, no later step would write it.
                                    if (!view.hasFocus()) write();
                                }
                                setSelection({
                                    key: `${selection.from}:${selection.to}`,
                                    isEmpty: selection.empty,
                                    active: activeFormats(view.state),
                                });
                            },
                        };
                    },
                }),
        );

        const links = $prose(
            () =>
                new Plugin({
                    props: {
                        decorations: ({ doc }) => referencesIn(doc, referencesRef.current?.paths ?? new Set()),
                        handleDOMEvents: {
                            click: (_, event) => {
                                const isPlain = event.button === 0 && !(event.ctrlKey || event.metaKey);
                                if (!isPlain || !(event.target instanceof Element)) return false;
                                const path = event.target.closest("[data-ref]")?.getAttribute("data-ref");
                                if (!path) return false;
                                event.preventDefault();
                                referencesRef.current?.open(path);
                                return true;
                            },
                        },
                    },
                }),
        );

        const editor = Editor.make()
            .config((ctx) => {
                ctx.set(rootCtx, host);
                ctx.set(defaultValueCtx, body);
                ctx.set(preserveSourceCtx, true);
                ctx.update(remarkStringifyOptionsCtx, (options) => ({
                    ...options,
                    bullet: "-" as const,
                    rule: "-" as const,
                }));
                ctx.set(linkAttr.key, () => ({ target: "_blank", rel: "noreferrer" }));
                ctx.update(editorViewOptionsCtx, (options) => ({
                    ...options,
                    editable: () => !readOnlyRef.current,
                    attributes: { role: "textbox", "aria-multiline": "true", "aria-label": accessibleName() },
                }));
            })
            .use(markdownPreset)
            .use(imageAsText)
            .use(gfm)
            .use(taskCheckboxPlugin)
            .use(history)
            .use(clipboard)
            .use(watch)
            .use(links);

        const created = editor.create().then(
            () => {
                editorRef.current = editor;
            },
            () => setHasFailed(true),
        );

        // Leaving the editor writes what was typed, before the button or link that was clicked acts.
        const leave = () => void write();
        host.addEventListener("focusout", leave);

        return () => {
            editorRef.current = null;
            viewRef.current = null;
            writeRef.current = null;
            host.removeEventListener("focusout", leave);
            host.remove();
            void created.then(() => editor.destroy());
        };
    }, [load, writeRef]);

    function run(action: EditorAction) {
        editorRef.current?.action(action);
        viewRef.current?.focus();
    }

    function scrollTo(pos: number) {
        const heading = viewRef.current?.nodeDOM(pos);
        if (heading instanceof HTMLElement) heading.scrollIntoView();
    }

    return (
        <div className="flex flex-1 flex-col gap-4">
            {headings.length > 1 && <EditorOutline headings={headings} onSelect={scrollTo} />}
            {frontmatter && (
                <pre className="overflow-x-auto rounded-xl bg-muted/50 p-4 font-stored text-sm text-muted-foreground">
                    {frontmatter}
                </pre>
            )}
            {hasFailed && (
                <p className="text-sm text-muted-foreground">
                    The document view couldn't open this file. Use the Markdown view.
                </p>
            )}
            <div ref={rootRef} className={DOCUMENT_CLASSES} />
            {footer}
            {hasToolbar && !hasFailed && (
                <div className="sticky bottom-4 z-10 mt-auto flex justify-center pt-4">
                    <EditorToolbar
                        key={selection.key}
                        active={selection.active}
                        hasSelection={!selection.isEmpty}
                        run={run}
                    />
                </div>
            )}
        </div>
    );
}
