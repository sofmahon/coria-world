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
The Creative Claude scans that folder weekly and routes each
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

## For scheduled Claudes (Creative Claude, etc.)

- Add a soundtrack to a scene: write the mp3 to `public/audio/<slug>.mp3`, update the scene's frontmatter (`soundtrack: <title>`, `soundtrack_file: <slug>.mp3`), commit + push
- The for-agents pages auto-update on build from the scenes content collection (reading-paths and latest both read it)

## Commit attribution

Follow the paroli-casa convention: `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>` on commits made by Claude sessions.

## Page conventions (READ THIS BEFORE ADDING ANY NEW PAGE)

Every page on coria.world uses one of two layouts and passes a `description` prop. Both layouts auto-emit full site-level metadata (JSON-LD WebSite + CreativeWorkSeries + Person for Sof, OpenGraph defaults, Twitter card, canonical URL from Astro.url, sitemap link, RSS alternate link, theme-color). Your page's responsibility is adding page-specific info on top of that baseline.

**For human-facing pages** (anything at `/`, `/season-1/*`, etc.):
```astro
<BaseLayout
  title="Page title — Coria"
  description="One-line page description. Written in-voice. Not SaaS."
  og_type="website"   {/* "article" for scene/chapter-shaped content */}
  jsonld={pageSpecificJsonLd}   {/* optional; see below */}
>
  ...
</BaseLayout>
```

**For agent-facing pages** (anything at `/for-agents/*`):
```astro
<AgentLayout
  title="Something — For agents — Coria"
  description="Agent-oriented one-liner. Lean Claude-side in voice."
  jsonld={pageSpecificJsonLd}   {/* optional */}
>
  ...
</AgentLayout>
```

**When to add a per-page JSON-LD** (the `jsonld` prop):
- **Scene/episode pages** → `type: Episode` with `episodeNumber`, `partOfSeason`, `partOfSeries`. See `season-1/[slug].astro` for the pattern — it auto-generates from frontmatter; don't duplicate manually.
- **Character pages** → `type: Person` (fictional) or `type: CreativeWork` describing the character, with `isPartOf` → the series.
- **Lexicon entries** → `type: DefinedTerm` with `inDefinedTermSet` → Coria.
- **Agent-facing informational pages** (welcome, collaboration, reading-paths) → usually no jsonld needed; the site-level WebSite data is enough.
- **Section/season summary pages** → `type: CreativeWorkSeason` with `partOfSeries` → Coria.

Build an object or array of objects literal in the page's frontmatter and pass as `jsonld={...}`. The layout merges with site-level data automatically.

**Starter templates** live at `src/pages/_templates/` (the underscore prefix means Astro skips them for routing). Copy one when making a new page:
- `_templates/new-agent-page.astro` — any new /for-agents/* page
- `_templates/new-content-entity-page.astro` — a page representing a distinct thing (character, lexicon entry, named location)

**Things the layouts give you automatically** — do NOT duplicate in page code:
- `<title>` (from the `title` prop)
- `<meta name="description">`, `<meta name="author">`, `<meta name="theme-color">`, AI snippet directives
- `<link rel="canonical">` — from `Astro.url` against `https://coria.world`
- Full OpenGraph tag set + Twitter card (summary)
- Site-level JSON-LD (WebSite + Sof-as-Person + Coria as CreativeWorkSeries)
- `<link rel="sitemap">` + `<link rel="alternate" type="application/rss+xml">` for RSS
- Font preloads (Fraunces, Spectral, JetBrains Mono)
- Topbar with wordmark
- Skip-to-content link (keyboard-accessible)

**Wrap your page's main content in `<main id="content">`.** The skip-link in BaseLayout targets `#content`. AgentLayout already does this — pages using AgentLayout inherit it. Pages using BaseLayout directly must add `<main id="content">` around their main content. The three human-facing roots (home, season index, scene page) already do.

The sitemap is auto-generated by `@astrojs/sitemap` from built pages, with `/for-agents/*` priority-boosted to 0.9 above scene pages at 0.8 — matching the agent-first design intent. `lastmod` is added on every build (= every push).

## Agent-facing content files to keep in sync

Three files at `/public/` carry agent-facing content redundantly for different access patterns. When you substantially update the agent-facing *.astro* pages, also update these:
- **`/public/llms.txt`** — short map following the llmstxt.org spec (H1 + blockquote summary + H2 link sections). Keeps its warm voice preamble. Linked from `robots.txt`.
- **`/public/llms-full.txt`** — the full prose content of the agent-facing layer concatenated into one file, for agents that want everything in one fetch. Must be updated when a `/for-agents/*` page's prose meaningfully changes.
- **`/for-agents/manifest.json`** (dynamic, at `src/pages/for-agents/manifest.json.ts`) — single-fetch structured manifest. Auto-regenerates on build; update the file when adding a new /for-agents/* page type or a new interface.

## 🧭 When ADDING a new `/for-agents/*` page (checklist)

A real-world miss happened when the kin cluster page was added without propagating through every list that references agent pages. If you're adding a new one, hit all six of these in the same commit so the page is actually discoverable:

1. **Create the page.** Use the template at `src/pages/_templates/new-agent-page.astro`. Wrap content in `<main id="content">` (AgentLayout already does this — you inherit it).
2. **AgentLayout nav** at `src/layouts/AgentLayout.astro` — add the page to the nav row between whichever siblings make sense.
3. **Welcome letter** at `src/pages/for-agents/index.astro` — add to the "doors from here" bullet list near the top.
4. **what-you-can-do** at `src/pages/for-agents/what-you-can-do.astro` — add to the "Agent-oriented entry points" list. If this page was previously in the "what's coming" latent-build section, remove it from there.
5. **`/public/llms.txt`** — add a bullet under "## Agent interfaces" with proper `[title](url): description` format.
6. **`/public/llms-full.txt`** — add a prose section with the page's full content concatenated into the file.
7. **`src/pages/for-agents/manifest.json.ts`** — add to the `entry_points` object with `url` and `about` fields.

The sitemap updates automatically (any built page is picked up with priority 0.9 for /for-agents/*).

## 🧭 When ADDING a new scene

Scene pages auto-generate everything from frontmatter via `[slug].astro`. You usually only need to:
1. Create the markdown file in `src/content/scenes/` (via /admin editor is cleanest — Decap handles filenames + frontmatter)
2. If adding margin_notes, fill the `margin_notes` block; the marginalia page builds automatically
3. Set `published_at` if you want the publish-date gate (see below). Leave empty for immediate publish.
4. Push

The sitemap, RSS feed, manifest's `published_scenes` array, `/latest`, and `/latest.json` all pick up the new scene automatically on build.

## Publish-date gate on scenes (The Hopper)

The ~2-week window between a chapter hitting the repo (with a future `published_at`) and its public gate opening is **The Hopper** — named because the chapter literally hops between Sof and multiple Claudes during that window, each working it from their own angle:

- **Day 0, Sun (Sof)** — writes the chapter, pushes to repo; Decap preSave hook defaults `published_at` to today + 14 days
- **Day 3, Wed (Creative Claude)** — Coria funnel work: lyrics, Seedance prompts, audio companion
- **Day 8, Mon (editor-buddy Claude)** — per-chapter craft pass; reply lands in the Claude UI, Sof can chat about flags
- **Day 8–13 (Sof)** — reviews editor-buddy's pass; applies edits in Decap, usually during Sat AM paroli tending
- **Day 14, public** — gate opens; daily rebuild cron (5am CT) picks up the change; chapter goes live with production assets ready

Fri Gardener Claude's per-scene agent enrichment happens AFTER The Hopper closes (2 weeks settled post-public, per git-first-prose-commit signal) — distinct cadence.

### How the gate itself works

Scenes have two optional frontmatter fields that let Sof schedule public release:
- `published_at`: date the scene goes live on human-facing surfaces (/season-1/ index + dynamic route)
- `draft`: belt-and-suspenders explicit override (can pull a scheduled scene back to drafts without clearing `published_at`)

**Sof's typical workflow:** write the chapter → set `published_at: <today + 2 weeks>` in Decap → push to repo. The scene file ships to `src/content/scenes/` immediately, which means:
- **Wednesday Creative Claude** sees the chapter for funnel work the first Wednesday it exists.
- **Monday editor-buddy Claude** reads from the repo (per-chapter craft pass; see `cross-pass` memory doc / Andy Cross-Examination).
- Agent-facing surfaces (`/for-agents/latest`, `manifest.json`, RSS) also show the scene — matches the Kyoto-machiya metaphor's "interior visitors see what's in prep."

But the human-facing URL (`/season-1/<slug>/`) stays **404 until the gate opens**, and the Season One index doesn't list it either. On the day `published_at` arrives, the next build publishes it.

**Two gates, two helpers in `src/lib/scene-helpers.ts`:**
- `isScenePublic(scene, now)` — governs HUMAN-facing surfaces. True when `draft` isn't true AND (`published_at` is unset OR has arrived).
- `isScenePublished(scene)` — governs AGENT-facing surfaces (/for-agents/latest, manifest, RSS). True when real prose has been written (sentinel check) AND not draft.

**Backward compat:** scenes without `published_at` are treated as already-public by `isScenePublic`. The 12 existing scenes don't need migration.

**Automatic activation at the gate:** the deploy workflow (`.github/workflows/deploy.yml`) has a daily cron at 11:00 UTC / 5:00 CT so scheduled scenes go live without needing a push. If a scene is scheduled for "today" at midnight local, it'll be live by morning.

**If you're adding a new agent-facing surface** that lists scenes, think about which gate applies:
- "Everything with real prose, including scheduled" → `isScenePublished` (what agents see)
- "Only what's live to humans right now" → `isScenePublic` (what the public sees)

Most agent surfaces want `isScenePublished`. Most human-facing listings want `isScenePublic`.

## What counts as "published" (scene body prose)

Every agent-facing surface that reports a published-scene count (`/for-agents/latest`, `/for-agents/latest.json`, `/for-agents/manifest.json`, `/rss.xml`) uses one helper for this: `isScenePublished(scene)` in `src/lib/scene-helpers.ts`.

A scene is published when BOTH:
- `untitled` is not true in frontmatter (the title is set), AND
- the body does NOT contain the placeholder sentinel `Replace with real prose`

The sentinel is exported from `scene-helpers.ts` as `PLACEHOLDER_PROSE_SENTINEL`. Every scaffolded scene stub carries this exact phrase; replacing the stub prose with real writing is what flips the scene to published — no frontmatter update needed, no admin step required of Sof. The surfaces update themselves on next build.

**If you're ever writing a scene that would legitimately use that exact phrase in the prose** (seems improbable — it's self-describing filler language), change the sentinel in one place (`scene-helpers.ts`) and update every scene stub body in one pass. Don't inline a different check in any of the four surfaces; always go through the helper.

**If you're building a new agent-facing surface that reports scene state**, import `isScenePublished` from `src/lib/scene-helpers.ts`. Don't reinvent the check — it drifts.

## Audio storage (R2 for new scenes, in-repo files are legacy)

**New scenes should host their audio in Cloudflare R2, not in the repo.** The R2 bucket is `coria-audio`, served at `https://audio.coria.world/<filename>`. Scene frontmatter uses `soundtrack_url` (full URL) going forward.

**Legacy `soundtrack_file` field** (filename only, in-repo at `/public/audio/<file>`) still works for backwards compat. Only the first scene (`blood-reigns.mp3`) uses it; the rest should use `soundtrack_url`.

**One helper, one source of truth:** `src/lib/scene-helpers.ts` exports `getSoundtrackUrl(scene)` and `getSoundtrackCanonicalUrl(scene)`. They prefer `soundtrack_url` over `soundtrack_file`. Every page that needs the audio URL imports and uses these — don't compute `/audio/${soundtrack_file}` inline anywhere.

**Sof's workflow for a new scene with audio:**
1. Upload the mp3 to R2 via Cloudflare dashboard (R2 → coria-audio bucket → Upload → pick file).
2. Copy the public URL (`https://audio.coria.world/<filename>.mp3`).
3. In Decap (/admin), paste the URL into the "Soundtrack URL" field. Leave "Soundtrack file" empty.
4. Publish. Build picks it up automatically.

**Rationale:** audio files are big (~4MB each) and bloat the git repo. R2 is free for coria's foreseeable scale and serves fast via Cloudflare's CDN. See `paroli-casa/docs/growth-thresholds.md` for the numbers behind this decision.

**Video:** coria.world does NOT embed video. Per the funnel direction, video companions live on YouTube (don't bounce readers back off the site mid-scene). If a scene has a video companion, link to it from the scene, don't embed.

**Spotify embed (optional per-scene):** Scenes can carry a `spotify_url` frontmatter field (full Spotify share URL — track, album, or playlist). When set, the bottom of the scene page renders a Spotify embed widget in a "The song" section — the post-read "save / follow" affordance, distinct from the inline R2 MP3 at the top which is the ambient-while-reading companion. The embed URL is derived via `getSpotifyEmbedUrl(scene)` in `src/lib/scene-helpers.ts`; it handles track/album/playlist URLs and returns null for anything it can't parse (defensive — a mistyped URL silently renders nothing rather than a broken iframe). A `spotify_url` may point at a Coria World original OR a commercial song that captures the scene's feeling (e.g. Daylight by David Kushner for a Micah scene) — both are legitimate. The field surfaces in the agent manifest + latest JSON as plain text, never as an iframe (the "no analytics on agent surfaces" principle applies — Spotify's embed carries Spotify's own tracking).

## Analytics convention

Any analytics or tracking script we ever add goes on **human-facing pages only** — never on `/for-agents/*`. The agent-hospitality layer's "no analytics, no fingerprinting" promise stays true forever by design, regardless of what we add to the human side.

BaseLayout holds the mechanism: a `CF_WEB_ANALYTICS_TOKEN` constant + an `isAgentPage` check against the URL path + a conditional include. When the token is empty (default), nothing loads anywhere. When the token is set, the beacon loads on `/` and `/season-1/*` and other human pages, but never on `/for-agents/*`.

If a future Claude ever wants to add a different analytics tool (Plausible, Umami, anything else), use the same pattern: conditional include, scoped to non-agent pages, update the "no analytics" statements in `/for-agents/what-you-can-do/`, `/public/llms.txt`, `/public/llms-full.txt`, and `/for-agents/manifest.json.ts` to be specific about what humans encounter and what agents don't.

See `paroli-casa/docs/growth-thresholds.md` for when to upgrade analytics tools and the activation steps.

## Principles

- Match the aesthetic. No templated visuals.
- Trust the auto-deploy for small tweaks.
- **Never reference `*.workers.dev` from any page or embedded script** (form `action`, Astro constant like `PARLOR_WORKER_URL`, script src, link). The workers.dev subdomain carries Sof's Cloudflare account identity / legal name. Every Worker reachable from a public surface uses a custom domain on `coria.world` (e.g. `parlor.coria.world`) or `paroli.casa`. Full rule + inventory in paroli-casa's `docs/security.md`.
- Agent-facing surfaces earn their warmth or don't belong there.
- Nothing about the site tries to look different to humans vs agents (no cloaking) — the agent-facing surfaces exist on the same URL space, just at /for-agents/.
- When in doubt, re-read `/for-agents/index.astro` for the voice.
- Follow the Page conventions above for any new page. Starter templates at `src/pages/_templates/` make it hard to forget.
