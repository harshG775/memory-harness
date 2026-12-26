---
name: memory-harness
description: Use when merging or tidying memories, restoring something deleted, or linking artifacts to a memory in memory-harness (mh).
---

# Using memory-harness

The user may call it "mh".

## Saving

1. Search first with `memory_search`.
2. If a memory covers it, read it with `memory_read`. Change part of it with `memory_patch`, or write the whole file back with `memory_write`. Both take its version as `if_version`.
3. Otherwise create it with `if_version: "new"`.

## Which folder

Every memory uses the `memory/v1` frontmatter below. The folder decides what goes in the file and which headings it has.

| Folder              | What goes in it                                                                   | One file per                                      | Headings |
| ------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------- | -------- |
| `semantic/you`      | Facts about the user, and preferences that hold in any project                    | Subject, such as `profile.md` or `preferences.md` | Semantic |
| `semantic/people`   | Who someone is to the user, and what matters about them                           | Person                                            | Semantic |
| `semantic/topics`   | A subject the user keeps coming back to, not tied to one project                  | Topic                                             | Semantic |
| `semantic/areas`    | An ongoing project or responsibility: its decisions, stack, state and preferences | Project or responsibility                         | Semantic |
| `episodic/sessions` | What happened and was decided in one conversation                                 | Conversation                                      | Sessions |

Before writing to `semantic/you`, ask whether it would still be true in an unrelated project. If not, it belongs in that project's `semantic/areas` file. "Keep commit messages short" goes in `you`; "the landing page backdrop goes on the hero only" goes in `areas`.

## Sources

Every memory starts with YAML frontmatter containing `schema: memory/v1` and a `sources` list:

```yaml
---
schema: memory/v1
sources:
    - platform: chatgpt
      source_type: conversation
    - platform: gemini
      source_type: saved_info
      source_id: memory_789
---
```

- `platform` identifies the app or platform where the information came from, such as `chatgpt`, `claude`, or `gemini`.
- `source_type` describes the source, such as `conversation`, `saved_info`, or `document`. The values are not restricted to these examples.
- `source_id` is optional. Include it only when the identifier was actually provided. Never make one up.
- Keep every existing source. Add the current source only if an equivalent entry is not already present.
- Do not remove distinct source entries or treat different source IDs as duplicates.
- An optional `artifacts` list may reference saved artifacts. Each entry has a real artifact `path` and a `relationship` of `reference`, `evidence`, or `output`. Use only paths returned by an artifact tool or already present in the memory. Preserve existing artifact references.

```yaml
artifacts:
    - path: artifacts/my-app/home.html
      relationship: output
```

## Description

An optional `description` line in the frontmatter says in one sentence what the file covers. Search shows it in place of a preview, so update it when a change makes it wrong.

```yaml
description: Stack, decisions and open issues of the my-app project.
```

## Semantic memories

Facts that are true now and accumulated knowledge that should remain useful across conversations. Store them under `semantic/<category>/<name>.md`, using the existing categories: `you`, `people`, `topics`, and `areas`.

One subject per file. When a fact changes, update the existing memory instead of adding a second version.

Use these sections:

```markdown
## Memory Content

The remembered information itself.

## Context

Background and supporting information.

## Evidence

What shows it's true, such as what the user said or did.

## Notes

Anything else that helps.
```

`## Memory Content` is required. The other sections are optional.

## Sessions

Record what happened in one conversation. Use the path `episodic/sessions/YYYY-MM-DD-topic.md`, with the actual date of the session.

Use these sections:

```markdown
## Summary

What the session was about and what happened. Leave out the chat itself.

## Decisions

What was decided, and why.

## Open Items

What's left to do.

## Notes

Anything else that helps.
```

`## Summary` is required. The other sections are optional. Sessions are historical records: do not rewrite an old session to reflect newer facts.

## Both formats

- Always write the required primary section: `## Memory Content` for semantic memories or `## Summary` for sessions.
- Omit optional sections that have nothing meaningful to say.
- When rewriting an older memory, move its content into the appropriate sections without losing relevant information.
- Preserve existing `sources` and `artifacts` frontmatter entries when updating or rewriting.
- A lasting fact discovered in a session also belongs in the appropriate semantic memory.

## Merging memories

1. Read both.
2. Write one memory that retains what is still true from both. Where facts disagree, keep the newer fact when the evidence supports that it supersedes the older one.
3. Preserve the `sources` and `artifacts` entries from both files. Do not discard distinct provenance or artifact references.
4. Delete the other with `memory_delete`.

## When a memory gets too big

A memory holds at most 16,000 bytes. Split it by subject into smaller files.

## Deleted items

Deleted items are left out unless you pass `include_deleted` to `memory_search`, `memory_list` or `artifact_list`. `memory_read` previews deleted copies, and returns them in full with `include_deleted`, which is what merging one needs.

Results with `deletedAt` are in the recycle bin and aren't current. Restore one with `memory_restore` only if it's needed again. If a newer memory is at its path, merge the two instead.
