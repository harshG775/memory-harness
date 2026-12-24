// A `---` block that opens the file. A `---` anywhere else is just a divider.
const BLOCK = /^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/;

// Splits a Markdown file into its frontmatter and the rest.
export function splitFrontmatter(content: string) {
    const match = BLOCK.exec(content);
    if (!match) return { frontmatter: "", body: content };
    return { frontmatter: match[1] ?? "", body: content.slice(match[0].length) };
}
