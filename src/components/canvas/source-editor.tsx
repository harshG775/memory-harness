import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Annotation, Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import { useEffect, useEffectEvent, useRef } from "react";

// Extensions without an entry are shown without colours.
const LANGUAGES: Record<string, () => Extension> = {
    md: markdown,
    html,
    svg: xml,
    xml,
    jsx: () => javascript({ jsx: true }),
    tsx: () => javascript({ jsx: true, typescript: true }),
    js: javascript,
    ts: () => javascript({ typescript: true }),
    json,
    css,
    py: python,
    sql: () => sql(),
    yaml,
};

// The app's colour tokens, so both themes work without a second set.
const HIGHLIGHT = HighlightStyle.define([
    { tag: [tags.keyword, tags.tagName, tags.heading], color: "var(--semantic)" },
    { tag: [tags.string, tags.inserted], color: "var(--procedural)" },
    { tag: [tags.number, tags.bool, tags.atom, tags.attributeName, tags.propertyName], color: "var(--episodic)" },
    { tag: [tags.comment, tags.meta, tags.punctuation], color: "var(--muted-foreground)" },
    { tag: [tags.heading, tags.strong], fontWeight: "bold" },
    { tag: tags.emphasis, fontStyle: "italic" },
]);

const THEME = EditorView.theme({
    "&": { backgroundColor: "transparent", color: "var(--foreground)", fontSize: "0.875rem" },
    "&.cm-focused": { outline: "none" },
    ".cm-content": { caretColor: "var(--foreground)" },
    ".cm-scroller, .cm-content, .cm-gutters": {
        fontFamily: '"Recursive Variable", monospace',
        fontVariationSettings: '"CASL" 0, "MONO" 1',
        lineHeight: "1.7",
    },
    ".cm-gutters": { backgroundColor: "transparent", color: "var(--muted-foreground)", border: "none" },
    ".cm-activeLine, .cm-activeLineGutter": {
        backgroundColor: "color-mix(in oklab, var(--muted) 40%, transparent)",
    },
    ".cm-cursor": { borderLeftColor: "var(--foreground)" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": {
        backgroundColor: "color-mix(in oklab, var(--primary) 45%, transparent)",
    },
});

// Marks a change that came from outside, so it isn't reported back as typing.
const External = Annotation.define<boolean>();

type SourceEditorProps = {
    value: string;
    extension: string;
    label: string;
    readOnly: boolean;
    onChange: (value: string) => void;
};

export function SourceEditor({ value, extension, label, readOnly, onChange }: SourceEditorProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView>(null);
    const lockRef = useRef(new Compartment());
    const report = useEffectEvent((next: string) => onChange(next));
    const initial = useEffectEvent(() => ({ value, label, readOnly }));

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const start = initial();
        const view = new EditorView({
            parent: root,
            state: EditorState.create({
                doc: start.value,
                extensions: [
                    basicSetup,
                    LANGUAGES[extension]?.() ?? [],
                    syntaxHighlighting(HIGHLIGHT),
                    THEME,
                    EditorView.lineWrapping,
                    EditorView.contentAttributes.of({ "aria-label": start.label }),
                    lockRef.current.of(EditorState.readOnly.of(start.readOnly)),
                    EditorView.updateListener.of((update) => {
                        const isExternal = update.transactions.some((tr) => tr.annotation(External));
                        if (update.docChanged && !isExternal) report(update.state.doc.toString());
                    }),
                ],
            }),
        });
        viewRef.current = view;
        return () => {
            viewRef.current = null;
            view.destroy();
        };
    }, [extension]);

    useEffect(() => {
        const view = viewRef.current;
        const current = view?.state.doc.toString();
        if (!view || current === undefined || current === value) return;
        view.dispatch({ changes: { from: 0, to: current.length, insert: value }, annotations: External.of(true) });
    }, [value]);

    useEffect(() => {
        viewRef.current?.dispatch({ effects: lockRef.current.reconfigure(EditorState.readOnly.of(readOnly)) });
    }, [readOnly]);

    return <div ref={rootRef} />;
}
