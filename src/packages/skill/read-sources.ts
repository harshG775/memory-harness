import { SKIPPED, type Picked } from "./plan-upload";
import { MANIFEST } from "./skill-path";
import { unzipSkill } from "./unzip-skill";

// One file the user chose: an archive is opened, and a lone .md file is taken to be a SKILL.md.
async function readFile(file: File): Promise<Picked[]> {
    if (/\.(zip|skill)$/i.test(file.name)) return unzipSkill(new Uint8Array(await file.arrayBuffer()));
    if (/\.md$/i.test(file.name)) return [{ path: MANIFEST, content: file }];
    throw new Error(`${file.name}: choose a folder, a .zip or .skill archive, or a SKILL.md file.`);
}

// Each choice gets its own top folder, so two of them can't mix.
const apart = (sources: Picked[][]) =>
    sources.flatMap((source, index) => source.map(({ path, content }) => ({ path: `${index}/${path}`, content })));

export async function fromFiles(files: File[]) {
    return apart(await Promise.all(files.map(readFile)));
}

// From a folder picker, where every file knows its path.
export function fromFolder(files: File[]): Picked[] {
    return files.map((file) => ({ path: file.webkitRelativePath, content: file }));
}

async function readFolder(entry: FileSystemDirectoryEntry, prefix: string): Promise<Picked[]> {
    const reader = entry.createReader();
    const found: Picked[] = [];
    // A folder is read in batches, until an empty one.
    for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
        if (batch.length === 0) return found;
        for (const child of batch) {
            if (SKIPPED.has(child.name)) continue;
            if (child.isDirectory) {
                found.push(...(await readFolder(child as FileSystemDirectoryEntry, `${prefix}${child.name}/`)));
            } else {
                const file = await new Promise<File>((resolve, reject) =>
                    (child as FileSystemFileEntry).file(resolve, reject),
                );
                found.push({ path: `${prefix}${child.name}`, content: file });
            }
        }
    }
}

// From a drop, which can hold folders and files. The browser empties the list once the event is over,
// so it is read before the first `await`.
export async function fromDrop({ items }: DataTransfer) {
    const dropped = Array.from(items, (item) => ({ entry: item.webkitGetAsEntry(), file: item.getAsFile() }));
    const sources = dropped.map(async ({ entry, file }) => {
        if (entry?.isDirectory) return readFolder(entry as FileSystemDirectoryEntry, `${entry.name}/`);
        return file ? readFile(file) : [];
    });
    return apart(await Promise.all(sources));
}
