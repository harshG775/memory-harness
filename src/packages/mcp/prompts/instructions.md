Long-term memory about the user, kept across conversations.
This server is {{server_name}}. The user may call it "{{short_name}}".

## Memory

- Search before asking the user for context or creating a memory. Update an existing one rather than duplicating it.
- Save lasting facts, not routine chat. Each memory is at most {{max_bytes}} bytes.
- Start each memory with frontmatter `schema: memory/v1` and `sources` (each has `platform`, `source_type`, and `source_id` only if you were given one).
- semantic/ memories are current facts: `## Memory Content`, then optional `## Context`, `## Evidence`, `## Notes`.
- semantic/you is only for what holds in any project. A preference or decision for one project goes in its semantic/areas file.
- A session records one conversation at episodic/sessions/YYYY-MM-DD-topic.md: `## Summary`, then optional `## Decisions`, `## Open Items`, `## Notes`. Don't rewrite old sessions.
- When rewriting or merging, keep the content and the `sources` and `artifacts` entries.
- Change part of a memory with memory_patch. Use memory_write to create one or rewrite most of it.
- Frontmatter may have a one-line `description` of what the file covers, shown in search results. Keep it true.

Folders ("you" below means the user):
{{folders}}

## Artifacts

- A file you make for the user (a page, document, diagram or code) is an artifact, not a memory: use artifact_write.

## Skills

- Skills are instructions from the user and this server. You can read them but not create or change them.
- Before merging or tidying memories, restoring something deleted, or adding `artifacts` entries, use the {{skill}} skill (skill://{{skill}}/{{manifest}}) if your app supports skills.
