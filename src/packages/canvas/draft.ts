// The text being edited, and the version of the file it started from.
export type Draft = {
    text: string;
    original: string;
    version: number;
    usesCrlf: boolean;
    // Typed in the document view, and not read back into `text` yet.
    isEdited: boolean;
};

export type SetDraft = (update: (current: Draft | undefined) => Draft | undefined) => void;

// A text box only ever gives back `\n`.
export const toLf = (text: string) => text.replaceAll("\r\n", "\n");

export const startDraft = (file: { content: string; version: number }): Draft => ({
    text: toLf(file.content),
    original: toLf(file.content),
    version: file.version,
    usesCrlf: file.content.includes("\r\n"),
    isEdited: false,
});

export const isDirty = (draft: Draft | undefined): draft is Draft =>
    draft !== undefined && (draft.isEdited || draft.text !== draft.original);
