# memory-harness

One long-term memory for every AI app that supports [MCP](https://modelcontextprotocol.io). Tell one assistant, and the others remember. Also called **mh**.

It runs on Cloudflare Workers. Your assistants save memories as markdown files, and you can read, edit and delete them in the dashboard.

![The Activity page: calls from connected apps, grouped into a timeline](docs/screenshots/activity.png)

_The screenshots show a made-up user with sample data._

## What it does

- **Memory in folders.** `semantic/you`, `semantic/people`, `semantic/topics`, `semantic/areas` and `episodic/sessions`.
- **Search by meaning.** An assistant finds a note even when it asks in different words.
- **No silent overwrites.** Every file has a version, so a client with an old copy has to read it again before saving.
- **Recycle bin.** Deleted memories and files can be restored until you delete them forever.
- **Artifacts.** Pages, documents and code your assistant made, with previews and public links.
- **Skills.** Instructions you write or upload. Apps can read them but not change them.
- **Activity.** A live timeline of what each app did over the last 7 days, without file contents.
- **Connected apps.** See every app with access and remove any of them.

### Overview

![The overview page: recently saved files and setup steps for each app](docs/screenshots/overview.png)

### A memory

![A memory file open in the editor](docs/screenshots/memory.png)

A memory is plain markdown, up to 16,000 bytes. This one is saved at `semantic/areas/recipe-box.md`:

```markdown
# Recipe Box

A web app for saving and scaling family recipes.

## Stack

- TanStack Start on Cloudflare Workers
- D1 for recipes, R2 for photos

## Decisions

- Quantities are stored in grams and converted for display.
- Sign-in uses one-time email codes, not passwords.
```

### An artifact

![An HTML artifact shown in the preview](docs/screenshots/artifact.png)

## Connect an app

Add your server's `/mcp` address to any app that supports remote MCP servers, then sign in and allow access. In Claude Code:

```bash
claude mcp add --scope user --transport http mh https://<your-worker>/mcp
```

Then run `/mcp` to sign in. The dashboard's overview page has the steps for Claude, ChatGPT, Gemini, Cursor and VS Code, plus instructions to paste so the app knows when to use your memory.

### Tools

| Area      | Tools                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Memory    | `memory_write`, `memory_patch`, `memory_read`, `memory_list`, `memory_search`, `memory_delete`, `memory_restore` |
| Artifacts | `artifact_write`, `artifact_read`, `artifact_list`, `artifact_delete`, `artifact_restore`                        |
| Health    | `ping`                                                                                                           |

## Run it locally

You need [Vite+](https://viteplus.dev) (`vp`) and a Cloudflare account. Workers AI and Vectorize have no local version, so local development uses the ones in your account.

```bash
vp install
vp exec wrangler login
vp exec wrangler vectorize create memory-harness --dimensions=1024 --metric=cosine
cp .env.example .env   # then set BETTER_AUTH_SECRET to a long random string
vp run db:migrate:local
vp run dev
```

Open <http://localhost:3000> and create an account. Email sending isn't set up yet, so the verification code is printed in the server log.

Run the checks with:

```bash
vp check
vp test
```

## Deploy

The first time:

1. Create the database with `vp exec wrangler d1 create memory-harness-v1`, and put its id in `wrangler.jsonc`.
2. Create the Vectorize index, as above.
3. Set `SERVER_URL` in `wrangler.jsonc` to your Worker's address.
4. Set the secret with `vp exec wrangler secret put BETTER_AUTH_SECRET`.

Then, every time:

```bash
vp run db:migrate:remote && vp run deploy
```

Until email sending is set up, verification codes on a deployed Worker appear only in its logs.

## Built with

[TanStack Start](https://tanstack.com/start), Cloudflare Workers, D1, Vectorize and Workers AI, [Drizzle](https://orm.drizzle.team), [Better Auth](https://www.better-auth.com), Tailwind CSS and the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk).
