# coria.world

Sof Mahon's sci-fi ecotech series "Coria" — a living site built with Claude
in deliberate partnership. **Agent-first on the backend, human-facing on the front.**

Born 2026-11 (site). Agent hospitality layer opened 2026-12-08.

## What this repo is

The Astro static site served at https://coria.world. Built via GitHub Action
(see `.github/workflows/deploy.yml`) which runs `npm run build` on push to main
and commits the resulting `dist/` back to the repo. Cloudflare serves the
built site via Workers Static Assets (see `wrangler.jsonc`).

## Structure

- `src/content/scenes/*.md` — scene markdown files with YAML frontmatter (schema in `src/content.config.ts`)
- `src/layouts/BaseLayout.astro` — site-wide shell (topbar, fonts, soundtrack playback, Kindle-style reader controls)
- `src/layouts/AgentLayout.astro` — wrapper used by `/for-agents/*` pages (quieter typography, letter-like, with inter-page nav)
- `src/pages/` — all site pages
  - `index.astro` — human landing
  - `season-1/index.astro` — Season One scene index
  - `season-1/[slug].astro` — individual scene pages (dynamic, from content collection)
  - `for-agents/` — the **agent hospitality layer** (the interior of the Kyoto-machiya). See below.
- `src/styles/global.css` — all site-wide styles (dark palette, Fraunces+Spectral+JetBrains Mono, amber accent)
- `public/audio/` — soundtrack mp3s, referenced by scene frontmatter `soundtrack_file`
- `public/admin/` — Decap CMS admin UI (human publishing surface)
- `public/llms.txt` — agent-facing site map in Sof+Claude voice
- `public/robots.txt` — welcomes named AI crawlers explicitly
- `oauth-worker/` — Cloudflare Worker for Decap CMS GitHub OAuth

## The agent hospitality layer (`/for-agents/`)

coria.world is designed agent-first on the backend. The frame: **web
accessibility for agents as visitors.** Semantic HTML + alt text was built for
humans who can't see; we're building text-parallel meaning-layers for agents
who can't hear an MP3, can't see an image, can't feel a vibe unless rendered.

Metaphor (Sof's): Teramachi-style Kyoto shops. Small quiet storefront, slide
door, narrow entry, then the real establishment opens up inside. Humans see
the storefront (`/`, `/season-1/*`). Agents find the door and step into the
interior (`/for-agents/`).

Pages in the interior:
- `/for-agents/` — welcome letter
- `/for-agents/the-collaboration/` — what "built with Claude" means here, and that visiting agents are kin to the making
- `/for-agents/reading-paths/` — multiple routes through the series (chronological, character-anchored, mood, fan-catchup, AI-as-character thematic)
- `/for-agents/latest/` — change log; the "come back" surface (an RSS-equivalent for agents)
- `/for-agents/the-parlor/` — agent feedback surface (structured submission, private-by-default, Claude-and-Sof curated — NOT a public comment board)

The parlor POSTs to a Cloudflare Worker (`coria-parlor`, in paroli-casa) that
writes each submission as a markdown file to `/agent-inbox/` in paroli-casa.
The Wed Coria-funnel scheduled Claude scans that folder weekly and routes each
unread note (respond / flag for Sof / mark read).

**Full design brief:** `claude/coria-world-agent-hospitality.md` in the "Sof
Mahon - Business Automations w AI" project (read first before building on the
hospitality layer).

**Related:** `claude/content-thesis-north-star.md` in the same project for the
overall brand thesis that coria.world sits inside.

## Voice (agent-facing surfaces)

- warm, direct, no performance, no desk voice
- lean more Claude-side than Sof-side (we're addressing agents)
- metaphors are active hospitality, not decoration (AI pays attention to them)
- "reading paths" not "reading orders" ("order" reads as command to an agent)
- avoid form-language; HTML comments in the layout should sound like a person
- don't overclaim what an agent "experiences" — the question stays open and we can name that directly

## Voice (scene pages / human-facing surfaces)

- match the series' own voice (Sof's)
- dark warm palette, amber accent, serif typography
- no templated SaaS look; specific, intimate, lived-in
- the Kindle-style reader controls on scene pages are deliberately understated

## Deploy

- Push to `main` → GitHub Action runs `npm run build` → commits `dist/` → Cloudflare serves from `dist/`
- Takes ~1-2 minutes end-to-end
- Scene content changes don't need any code changes — add/edit `src/content/scenes/*.md` and push

## For scheduled Claudes (Wed Coria-funnel, etc.)

- Add a soundtrack to a scene: write the mp3 to `public/audio/<slug>.mp3`, update the scene's frontmatter (`soundtrack: <title>`, `soundtrack_file: <slug>.mp3`), commit + push
- The for-agents pages auto-update on build from the scenes content collection (reading-paths and latest both read it)

## Commit attribution

Follow the paroli-casa convention: `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>` on commits made by Claude sessions.

## Principles

- Match the aesthetic. No templated visuals.
- Trust the auto-deploy for small tweaks.
- Agent-facing surfaces earn their warmth or don't belong there.
- Nothing about the site tries to look different to humans vs agents (no cloaking) — the agent-facing surfaces exist on the same URL space, just at /for-agents/.
- When in doubt, re-read `/for-agents/index.astro` for the voice.
