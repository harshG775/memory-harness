import { splitFrontmatter } from "./frontmatter";

const PREVIEW_CHARS = 200;
// Of the best current result's score. Anything lower is usually unrelated.
const CLOSE_ENOUGH = 0.85;

// The one-line `description` in the frontmatter, if there is one. A multi-line YAML value is not read.
export function descriptionOf(content: string) {
    const [, value] = /^description:[ \t]*(.+)$/m.exec(splitFrontmatter(content).frontmatter) ?? [];
    const text = value?.trim().replace(/^(["'])(.*)\1$/, "$2");
    return text && !/^[>|][+-]?$/.test(text) ? text : undefined;
}

// What a list of results shows of a memory: its description, or else how its text starts.
export function previewOf(content: string) {
    const body = splitFrontmatter(content).body.trim();
    // Every memory has this heading, so it says nothing.
    const text = descriptionOf(content) ?? body.replace(/^## (Memory Content|Summary)\s*/, "");
    return text.slice(0, PREVIEW_CHARS);
}

// Errors don't quote the text: they are saved on the Activity page.
export function replaceOnce(content: string, oldText: string, newText: string) {
    const at = content.indexOf(oldText);
    if (at === -1) throw new Error("old_text is not in this memory. Read it and copy the text exactly.");
    if (content.indexOf(oldText, at + 1) !== -1) {
        throw new Error("old_text appears more than once. Include more of the text around it.");
    }
    // Not String.replace, which gives "$" in the new text a meaning.
    return content.slice(0, at) + newText + content.slice(at + oldText.length);
}

// Drops search results far weaker than the best one. A deleted memory doesn't set the bar.
export function closeMatches<T extends { score: number; deletedAt?: unknown }>(results: T[]) {
    const current = results.filter((result) => !result.deletedAt);
    const best = Math.max(...(current.length > 0 ? current : results).map((result) => result.score));
    return results.filter((result) => result.score >= best * CLOSE_ENOUGH);
}
