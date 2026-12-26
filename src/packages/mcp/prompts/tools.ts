// What AI clients read about each tool and its arguments. Edit the wording here; the code is in
// ../server.ts, ../memory-tools.ts and ../artifact-tools.ts.

export const TOOL_TEXT = {
    ping: {
        title: "Ping",
        description: "Health check. Replies 'pong' when the MCP server is reachable.",
    },
    memory_write: {
        title: "Write memory",
        description: "Create or replace one long-term memory, a markdown file, and index it for search.",
    },
    memory_list: {
        title: "List memories",
        description: "List every memory. Ones with deletedAt set are in the recycle bin: not current, but restorable.",
    },
    memory_read: {
        title: "Read memory",
        description:
            "Get the content and version of one memory. deletedCopies holds older ones at this path from the recycle bin, which are not current.",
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
            "Find memories by meaning. Returns the closest paths with a short preview of each. Results with deletedAt are in the recycle bin and are not current.",
    },
    artifact_write: {
        title: "Write artifact",
        description:
            "Save or replace a file you made for the user, such as a page, document, diagram or code. Not for facts or preferences to remember: use memory_write for those.",
    },
    artifact_list: {
        title: "List artifacts",
        description:
            "List saved files without their content. Ones with deletedAt set are in the recycle bin: not current, but restorable.",
    },
    artifact_read: {
        title: "Read artifact",
        description: "Get the content and version of one saved file.",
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
    memory_delete: { if_version: "The version from memory_read" },
    memory_restore: { id: "The id of the deleted memory" },
    artifact_write: {
        path: "artifacts/<project>/<name>.<ext>, e.g. artifacts/my-app/home.html",
        content: "The complete file as text, up to 1 MB",
        if_version: '"new" to create, or the version from artifact_read to replace',
    },
    artifact_delete: { if_version: "The version from artifact_read" },
    artifact_restore: { id: "The id of the deleted file, from artifact_list" },
};
