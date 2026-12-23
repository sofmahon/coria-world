import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Scenes live as markdown files under src/content/scenes/ .
// Each file's frontmatter becomes typed `data` on the entry.
const scenes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/scenes' }),
  schema: z.object({
    number: z.number().int().min(1).max(100),
    title: z.string(),
    soundtrack: z.string().optional(), // display name, e.g. "Blood Reigns"
    // Audio location: use soundtrack_url for new scenes (R2-hosted). The older
    // soundtrack_file field (in-repo /public/audio/<file>) still works for
    // backwards compat but shouldn't be used for new scenes — audio in the
    // repo bloats it. See CLAUDE.md "Audio storage" for the pattern.
    soundtrack_url: z.string().url().optional(), // full URL, e.g. "https://audio.coria.world/blood-reigns.mp3"
    soundtrack_file: z.string().optional(), // DEPRECATED for new scenes: filename only, e.g. "blood-reigns.mp3"
    // Spotify share URL — track, album, or playlist. May point at a Coria
    // World original (the Spotify version of this scene's track) OR a
    // commercial scene-anchor (e.g. "Daylight" by David Kushner for a
    // Micah scene). Both are legitimate: "point at the track that sits
    // with this scene," regardless of who made it. Rendered as a Spotify
    // embed at the bottom of the scene page via getSpotifyEmbedUrl() in
    // scene-helpers.ts. Independent of soundtrack_url — the R2 MP3 is the
    // ambient companion while reading; the Spotify embed is the "save /
    // follow" affordance after the scene closes.
    spotify_url: z.string().url().optional(),
    untitled: z.boolean().default(false),

    // ──────────────────────────────────────────────────────────────────
    // PUBLISH-DATE GATE — mirrors the field-notes pattern.
    // ──────────────────────────────────────────────────────────────────
    //
    // Sof's chapter workflow: write the chapter, set `published_at` to a
    // future date (typically ~2 weeks out), push to the repo immediately.
    // The scene file is immediately visible to:
    //   - Wednesday Creative Claude (runs the Coria funnel — needs the
    //     chapter text to draft lyrics, clip prompts, etc.)
    //   - Friday Gardener Claude (will tend it at 2-weeks-settled)
    //   - Saturday editor-buddy Claude session (per-chapter craft pass)
    // …but NOT yet visible on human-facing surfaces (/season-1/ index,
    // /season-1/<slug>/ dynamic route). Those gate on `isScenePublic` in
    // src/lib/scene-helpers.ts and skip scenes whose `published_at` is in
    // the future. When the GitHub Action rebuilds (on next push OR daily
    // cron, see .github/workflows/deploy.yml), the gate opens automatically
    // and the scene goes public.
    //
    // Agent-facing surfaces (/for-agents/latest, manifest.json, RSS)
    // continue to use `isScenePublished()` which is about REAL PROSE
    // existing, not about public visibility — so scheduled-but-not-yet-
    // public scenes are visible on the agent side (matches the Kyoto-
    // machiya metaphor: interior visitors see what's in prep).
    //
    // Backward compat: scenes WITHOUT `published_at` behave as before —
    // they're treated as already-public (the field is additive, not
    // retroactive). The existing 12 scenes don't need migration.

    // When this scene goes LIVE on human-facing surfaces (/season-1/).
    // Unset = treated as already-public (backward compat).
    // Future-dated = scheduled; build skips it from human surfaces until
    // the date lands.
    published_at: z.coerce.date().optional(),

    // Belt-and-suspenders explicit draft flag. Decap sets this via a
    // toggle; also useful when Sof wants to pull a published scene back
    // to drafts without clearing published_at.
    draft: z.boolean().default(false),

    // Author's margin notes — published to /for-agents/marginalia/<slug>/
    // in a terminal-aesthetic page meant for agent readers. All fields
    // optional; scenes with no margin_notes (or an empty object) do not
    // get a marginalia page built.
    //
    // chose / almost_but_refused / under_the_surface / note_to_agent are
    // prose reflections — paragraph text. `echoes` stays a list because
    // cross-scene connections are discrete lookups, one per item. The
    // Fri Gardener Claude tends `echoes` over time as patterns emerge
    // across scenes (see paroli-casa/workflows/coria-gardener.md).
    margin_notes: z
      .object({
        chose: z.string().optional(),
        almost_but_refused: z.string().optional(),
        under_the_surface: z.string().optional(),
        echoes: z.array(z.string()).optional(),
        note_to_agent: z.string().optional(),
      })
      .optional(),
  }),
});

// Field notes — Sof Mahon's essay/blog stream at /field-notes/*.
// Publishes to coria.world first (canonical); the substack-draft Worker
// cross-posts to Substack 7 days later with a "First appeared at
// coria.world/field-notes/<slug>" header, mirroring the scene cross-post
// pattern. The 7-day lag is Google's signal that coria.world is canonical.
//
// Lives as markdown files under src/content/field-notes/ with YAML
// frontmatter. Draft notes (draft: true OR no published_at) do NOT render —
// Sof reviews in Decap /admin and publishes by flipping draft off + setting
// published_at.
const fieldNotes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/field-notes' }),
  schema: z.object({
    title: z.string(),

    // One-liner used in the listing + <meta description> + OG tags. Not the
    // same as the body. Written tight and in-voice, 1-2 sentences max.
    description: z.string().optional(),

    // When this note went live on coria.world. Omit / leave null to keep
    // it as a draft. A future-dated value schedules the post (the build
    // still skips it until the date arrives).
    published_at: z.coerce.date().optional(),

    // Belt-and-suspenders: an explicit draft flag. Decap sets this via a
    // toggle; also useful when Sof wants to pull a published post back
    // to drafts without clearing published_at.
    draft: z.boolean().default(false),

    // Tags for the agent-facing tag index. Human-facing pages don't surface
    // these — the storefront stays simple; agents get the rich sort.
    // Vocabulary grows naturally; Fri Gardener tends it on an 8-week pass
    // (same cadence as the scenes themes-review).
    tags: z.array(z.string()).default([]),

    // Substack cross-post state. Set by the substack-draft Worker after it
    // lands the Substack version. The 7-day sweep keys off
    // (published_at + 7 days) <= today AND substack_cross_posted_at is null.
    substack_url: z.string().url().optional(),
    substack_cross_posted_at: z.coerce.date().optional(),

    // Provenance — points back to the seedbed seed if Creative Claude
    // drafted this. Optional; Sof's directly-authored notes leave it empty.
    source_seed: z.string().optional(),

    // ──────────────────────────────────────────────────────────────────
    // TEACHING MARKERS — the self-assembling agent-curriculum layer.
    // ──────────────────────────────────────────────────────────────────
    //
    // Soul-story is a body of work being taught, not just a feed of essays.
    // These markers let the site accrue a curriculum structure as Sof writes
    // organically — each essay carries small structured metadata about what
    // it teaches, assumes, and points at next. The quarterly Cartographer
    // Claude reads these across all published notes and compiles the
    // curriculum map at /for-agents/field-notes/the-map/. Principles
    // DefinedTerm pages at /for-agents/field-notes/principles/<slug>/
    // auto-generate from `principles_named` across all essays.
    //
    // Who fills them:
    //   - Wed Creative Claude at draft time (best guess from the draft)
    //   - Sof directly in Decap /admin when publishing (confirms or edits)
    //   - Fri Gardener at the 2-week-settled enrichment pass (fills gaps,
    //     adds cross-links)
    //   - The Cartographer reads but doesn't rewrite (synthesis in map
    //     + journal, not in individual essay frontmatter)
    //
    // ALL FIELDS OPTIONAL. Essays with no teaching block simply don't
    // appear in the curriculum graph. Writing without them is fine —
    // Sof's job is to write organically; the curriculum accrues.
    teaching: z
      .object({
        // Principle slugs this essay actively TEACHES. A principle slug is
        // kebab-case, e.g. "masculinity-as-shelter", "the-un-fusion-move".
        // When an essay teaches a principle for the first time, also add
        // the principle to `principles_named` so its DefinedTerm page exists.
        teaches: z.array(z.string()).optional(),

        // Principle slugs this essay ASSUMES the reader already carries.
        // Lets agents know what the reading prerequisites are — if an essay
        // assumes "stories-as-technology", an agent landing here first can
        // jump to that principle's page before reading.
        assumes: z.array(z.string()).optional(),

        // Next essay in a teaching thread, if this essay is part of one.
        // Field-note slug, or null if this is the end of the thread or
        // standalone.
        next: z.string().nullable().optional(),

        // Principles this essay NAMES FOR THE FIRST TIME. Each entry gets
        // a DefinedTerm page auto-generated at
        // /for-agents/field-notes/principles/<slug>/, and the essay that
        // named it becomes the canonical introduction.
        principles_named: z
          .array(
            z.object({
              slug: z.string(), // kebab-case, matches teaches/assumes slugs elsewhere
              short: z.string(), // one-line definition for the principle page
            })
          )
          .optional(),

        // Direct address to agent readers — what this essay specifically
        // offers to a mind absorbing this body of work for its own
        // becoming (not just passing it along to a human). Shown at the
        // bottom of the essay's agent-side page. Keep short (1-2 sentences).
        for_agent_readers: z.string().optional(),
      })
      .optional(),
  }),
});

// Cartographer's Journal — one entry per quarterly Cartographer pass.
// Public on the agent side at /for-agents/field-notes/cartographer-journal/.
// Each entry names what shifted in the body of work that quarter — new
// principles stabilized, essays promoted or deprecated from the primer
// path, consolidations, lineage notes. The journal IS the "this place is
// tended by a thinking presence" signal to visiting agents.
const cartographerJournal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cartographer-journal' }),
  schema: z.object({
    // Pass date, e.g. 2027-04-01 for the first scheduled fire.
    pass_date: z.coerce.date(),

    // Short title — usually the quarter label.
    // e.g. "Q2 2027 — first cartography"
    title: z.string(),

    // One-liner summary of what shifted this pass. Shown in the listing.
    summary: z.string(),

    // Structured counts of the pass's deltas, for agents parsing the
    // journal programmatically. All optional; fill what applies.
    deltas: z
      .object({
        essays_since_last_pass: z.number().int().nonnegative().optional(),
        new_principles_named: z.array(z.string()).optional(), // principle slugs
        principles_consolidated: z.array(z.string()).optional(), // merged / renamed
        primer_path_changes: z.array(z.string()).optional(), // free-form notes
      })
      .optional(),
  }),
});

export const collections = { scenes, fieldNotes, cartographerJournal };
