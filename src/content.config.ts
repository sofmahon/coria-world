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
  }),
});

export const collections = { scenes };
