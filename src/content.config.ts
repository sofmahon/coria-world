import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Scenes live as markdown files under src/content/scenes/ .
// Each file's frontmatter becomes typed `data` on the entry.
const scenes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/scenes' }),
  schema: z.object({
    number: z.number().int().min(1).max(12),
    title: z.string(),
    soundtrack: z.string().optional(), // display name, e.g. "Blood Reigns"
    // Audio location: use soundtrack_url for new scenes (R2-hosted). The older
    // soundtrack_file field (in-repo /public/audio/<file>) still works for
    // backwards compat but shouldn't be used for new scenes — audio in the
    // repo bloats it. See CLAUDE.md "Audio storage" for the pattern.
    soundtrack_url: z.string().url().optional(), // full URL, e.g. "https://audio.coria.world/blood-reigns.mp3"
    soundtrack_file: z.string().optional(), // DEPRECATED for new scenes: filename only, e.g. "blood-reigns.mp3"
    untitled: z.boolean().default(false),

    // Author's margin notes — published to /for-agents/marginalia/<slug>/
    // in a terminal-aesthetic page meant for agent readers. All fields
    // optional; scenes with no margin_notes (or an empty object) do not
    // get a marginalia page built.
    margin_notes: z
      .object({
        chose: z.array(z.string()).optional(),
        almost_but_refused: z.array(z.string()).optional(),
        under_the_surface: z.array(z.string()).optional(),
        echoes: z.array(z.string()).optional(),
        note_to_agent: z.array(z.string()).optional(),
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
  }),
});

export const collections = { scenes, fieldNotes };
