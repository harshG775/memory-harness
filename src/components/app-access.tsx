import { ArchiveRestore, BookOpen, PenLine, Search } from "lucide-react";

// Every connected app gets all the tools in packages/mcp. Keep this list in step with them.
const ACCESS = [
    { icon: Search, text: "Read all your memories and saved files, including the recycle bin" },
    { icon: PenLine, text: "Save new memories and files, and change existing ones" },
    { icon: ArchiveRestore, text: "Move memories and files to the recycle bin and restore them" },
    { icon: BookOpen, text: "Read and follow the skills you upload, but not change them" },
];

export function AppAccess() {
    return (
        <>
            <ul className="space-y-3">
                {ACCESS.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex gap-3">
                        <Icon className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span>{text}</span>
                    </li>
                ))}
            </ul>
            <p className="border-t pt-4 text-muted-foreground">It can't delete anything forever.</p>
        </>
    );
}
