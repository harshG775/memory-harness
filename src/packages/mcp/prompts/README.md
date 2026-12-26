# What AI clients are told

Everything here is sent to the apps that connect to the MCP server. Edit it to change how they behave.

| File                             | What it is                             | When a client reads it     |
| -------------------------------- | -------------------------------------- | -------------------------- |
| `instructions.md`                | Server instructions                    | On every connection        |
| `tools.ts`                       | Tool and argument descriptions         | With the tool list         |
| `skills/memory-harness/SKILL.md` | The built-in skill: full memory format | Only when the app opens it |

Folder descriptions are also sent, inside `{{folders}}`. They live in `FOLDER_ABOUT` in
`src/packages/memory/virtual-path.ts`, because the dashboard shows them too.

## When editing

- Keep the instructions under 2,048 characters. A test checks this. Put rules every client must
  follow there, and longer detail in the skill.
- Placeholders such as `{{max_bytes}}` are filled in by `instructions.ts`.
- `../skills.test.ts` expects certain headings and phrases in `SKILL.md`.
- None of this is enforced. Anything that must hold has to be checked in the tools.
- Run `vp test`, then deploy. Reconnect the app so it reads the new text.
