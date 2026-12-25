export type Reference = { from: number; to: number; path: string };

// The saved files named in a piece of text. Only paths that exist count, so ordinary words are left alone.
export function findReferences(text: string, paths: ReadonlySet<string>): Reference[] {
    const found: Reference[] = [];
    for (const match of text.matchAll(/[\w./-]+/g)) {
        // A path at the end of a sentence keeps the full stop out.
        const path = match[0].replace(/[./]+$/, "");
        if (paths.has(path)) found.push({ from: match.index, to: match.index + path.length, path });
    }
    return found;
}
