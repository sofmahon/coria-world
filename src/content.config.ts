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
    soundtrack_file: z.string().optional(), // e.g. "blood-reigns.mp3" (in /public/audio/)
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

export const collections = { scenes };
