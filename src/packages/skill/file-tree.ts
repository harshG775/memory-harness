// A skill's files as folders, the way they are on disk. `path` is from the skill's root.
export type TreeEntry = { name: string; path: string; entries?: TreeEntry[] };

export function toTree(files: string[], parent = ""): TreeEntry[] {
    const inside = new Map<string, string[]>();
    for (const file of files) {
        const [name, ...rest] = file.slice(parent.length).split("/");
        const deeper = inside.get(name!) ?? [];
        inside.set(name!, rest.length > 0 ? [...deeper, file] : deeper);
    }
    return (
        [...inside]
            .map(([name, deeper]) => {
                const path = `${parent}${name}`;
                return deeper.length > 0 ? { name, path, entries: toTree(deeper, `${path}/`) } : { name, path };
            })
            // Folders first, then by name.
            .sort((a, b) => Number(!a.entries) - Number(!b.entries) || a.name.localeCompare(b.name))
    );
}
