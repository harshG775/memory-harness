// What AI clients read about each tool and its arguments. Edit the wording here; the code is in
// ../server.ts, ../memory-tools.ts and ../artifact-tools.ts.

export const TOOL_TEXT = {
    ping: {
        title: "Ping",
        description: "Health check. Replies 'pong' when the MCP server is reachable.",
    },
    memory_write: {
        title: "Write memory",
        description:
            "Create a long-term memory, a markdown file, or replace all of one, and index it for search. To change part of one, use memory_patch.",
    },
    memory_patch: {
        title: "Edit memory",
        description: "Change part of one memory without sending the rest: replace a piece of text that appears once.",
    },
    memory_list: {
        title: "List memories",
        description: "List the current memories with their versions, without their content.",
    },
    memory_read: {
        title: "Read memory",
        description:
            "Get the text and version of one memory. deletedCopies previews older ones at this path from the recycle bin, which are not current.",
    },
    memory_delete: {
        title: "Delete memory",
        description: "Move one memory to the recycle bin. It can be restored with memory_restore.",
    },
    memory_restore: {
        title: "Restore memory",
        description:
            "Bring a memory back from the recycle bin. Restore one only when it is needed again. Fails if a newer memory is at its path: merge them with memory_write, or delete the newer one first.",
    },
    memory_search: {
        title: "Search memory",
        description:
            "Find memories by meaning. Returns the closest paths with each one's description or a short preview. Read a memory for the rest.",
    },
    artifact_write: {
        title: "Write artifact",
        description:
            "Save or replace a file you made for the user, such as a page, document, diagram or code. Not for facts or preferences to remember: use memory_write for those.",
    },
    artifact_list: {
        title: "List artifacts",
        description: "List the saved files with their sizes and versions, without their content.",
    },
    artifact_read: {
        title: "Read artifact",
        description:
            "Get the text and version of one saved file. A long file comes in parts, without a version. Never save a part with artifact_write, which replaces the whole file.",
    },
    artifact_delete: {
        title: "Delete artifact",
        description: "Move one saved file to the recycle bin. It can be restored with artifact_restore.",
    },
    artifact_restore: {
        title: "Restore artifact",
        description:
            "Bring a saved file back from the recycle bin. Fails if a newer file is at its path: delete the newer one first.",
    },
};

export const ARGUMENT_TEXT = {
    memory_write: {
        path: "<type>/<category>/<kebab-case-name>.md, e.g. semantic/you/profile.md",
        content: "The complete markdown, including any frontmatter",
        if_version: '"new" to create, or the version from memory_read to replace',
    },
    memory_patch: {
        old_text: "The text to replace, copied exactly from the memory. It must appear only once.",
        new_text: "What to put there. Empty removes old_text.",
        if_version: "The memory's current version",
    },
    memory_list: { include_deleted: "Also list the recycle bin, with the ids memory_restore takes" },
    memory_read: { include_deleted: "Return the deleted copies in full instead of previews" },
    memory_search: { include_deleted: "Also search the recycle bin. Results with deletedAt are not current." },
    memory_delete: { if_version: "The version from memory_read" },
    memory_restore: { id: "The id of the deleted memory" },
    artifact_list: { include_deleted: "Also list the recycle bin, with the ids artifact_restore takes" },
    artifact_read: {
        offset: "The character to start at, such as nextOffset from the last part",
        max_chars: "The most characters to return. Raise it to get a whole long file and its version.",
    },
    artifact_write: {
        path: "artifacts/<project>/<name>.<ext>, e.g. artifacts/my-app/home.html",
        content: "The complete file as text, up to 1 MB",
        if_version: '"new" to create, or the version from artifact_read to replace',
    },
    artifact_delete: { if_version: "The version from artifact_read or artifact_list" },
    artifact_restore: { id: "The id of the deleted file, from artifact_list with include_deleted" },
};
