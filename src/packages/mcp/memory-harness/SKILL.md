---
name: memory-harness
description: Use when saving a session summary, tidying or merging memories, or restoring something deleted in memory-harness (mh).
---

# Using memory-harness

The user may call it "mh".

## Saving

1. Search first with `memory_search`.
2. If a memory covers it, read it with `memory_read` and write the whole file back with its version as `if_version`.
3. Otherwise create it with `if_version: "new"`.

## Session summaries

Path: `episodic/sessions/YYYY-MM-DD-topic.md`

Include what was decided, why, and what's left to do. Leave out the chat itself.

## Merging memories

1. Read both.
2. Write one that holds what's still true from both. Where they disagree, keep the newer fact.
3. Delete the other with `memory_delete`.

## When a memory gets too big

A memory holds at most 16,000 bytes. Split it by subject into smaller files.

## Deleted items

Results with `deletedAt` are in the recycle bin and aren't current. Restore one with `memory_restore` only if it's needed again. If a newer memory is at its path, merge the two instead.
