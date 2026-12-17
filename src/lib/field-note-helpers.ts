// Shared helpers for working with field-note content.
// Imported by field-note pages, the field-notes index, agent-side listings,
// the tag index, RSS, the manifest, the principles pages, and the
// Cartographer's map. Single point of truth so any change to what counts as
// "published" only touches one file — mirroring the scene-helpers.ts pattern.

import type { CollectionEntry } from 'astro:content';

export type FieldNote = CollectionEntry<'fieldNotes'>;
export type CartographerEntry = CollectionEntry<'cartographerJournal'>;

/**
 * True when a field note is live on coria.world — i.e., Sof has set a
 * published_at date that has arrived (or is today), AND the draft flag is
 * not set. False for drafts and future-dated notes alike.
 *
 * Use this across every surface that reports field-note state (the index
 * page, the RSS feed, the agent-facing listings, the manifest, llms.txt
 * generation, latest.json).
 *
 * A future-dated note is deliberately treated as unpublished — the build
 * includes the file but the page-generator skips it until the date lands.
 * This lets Sof schedule a note ahead of time without having to publish it
 * manually on the day.
 */
export function isFieldNotePublished(note: FieldNote, now: Date = new Date()): boolean {
  if (note.data.draft) return false;
  if (!note.data.published_at) return false;
  // Compare at midnight UTC — a note dated "today" counts as published.
  return note.data.published_at.getTime() <= now.getTime();
}

/**
 * Returns the slug for a field note (filename without .md extension).
 * Field notes don't have a scene-number equivalent; the URL is just /field-notes/<slug>/.
 */
export function fieldNoteSlug(note: FieldNote): string {
  return note.id.replace(/\.md$/, '');
}

/**
 * Returns the canonical URL for a field note on coria.world.
 * Used by RSS, agent manifest, JSON-LD, and the Substack cross-post header.
 */
export function fieldNoteCanonicalUrl(note: FieldNote): string {
  return `https://coria.world/field-notes/${fieldNoteSlug(note)}/`;
}

/**
 * Sort field notes newest-first by published_at. Notes without a
 * published_at sort to the end (shouldn't appear in published listings
 * anyway, but defensive). Stable sort — ties break by slug so order is
 * deterministic between builds.
 */
export function sortFieldNotesNewestFirst(notes: FieldNote[]): FieldNote[] {
  return [...notes].sort((a, b) => {
    const at = a.data.published_at?.getTime() ?? 0;
    const bt = b.data.published_at?.getTime() ?? 0;
    if (bt !== at) return bt - at;
    return fieldNoteSlug(a).localeCompare(fieldNoteSlug(b));
  });
}

/**
 * Collect the full tag vocabulary across every published field note, with
 * counts, sorted alphabetically. Used by the agent-facing tag index at
 * /for-agents/field-notes/tags/.
 */
export function collectTagVocabulary(notes: FieldNote[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const note of notes) {
    if (!isFieldNotePublished(note)) continue;
    for (const tag of note.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}

/**
 * Normalize a tag for use in a URL (lowercase, dashes for spaces, strip
 * anything not alphanumeric or dash). Decap can save either normalized or
 * natural-form tags; we match on the normalized shape so both work.
 */
export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

/**
 * Format a published_at date for the human-facing listing + per-note header.
 * Example: "December 18, 2026" — matches editorial / essay convention.
 */
export function formatFieldNoteDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// ═══════════════════════════════════════════════════════════════════════
// TEACHING MARKERS — the self-assembling curriculum layer.
// ═══════════════════════════════════════════════════════════════════════
//
// Field notes carry optional `teaching` frontmatter: what the essay teaches,
// what it assumes, what comes next in a thread, principles first named here.
// These helpers aggregate those markers across the published corpus so the
// principles pages, the map, and the Cartographer's journal can read a
// consistent view.

export interface Principle {
  /** Kebab-case identifier used across teaches / assumes / principles_named. */
  slug: string;
  /** Natural-language name derived from the slug (title case, spaces). */
  name: string;
  /** Short one-line definition, taken from the earliest essay that named it. */
  short: string;
  /** The essay that first named this principle (chronologically). */
  canonical_essay_slug: string;
  /** Essays that TEACH this principle (`teaches` includes the slug). */
  taught_by: string[];
  /** Essays that ASSUME this principle (`assumes` includes the slug). */
  assumed_by: string[];
}

/**
 * Convert a kebab-case principle slug to a natural-language display name.
 * e.g. "masculinity-as-shelter" → "Masculinity as shelter"
 *      "the-un-fusion-move"    → "The un-fusion move"
 */
export function principleSlugToName(slug: string): string {
  const spaced = slug.replace(/-/g, ' ');
  // Sentence case: capitalize first letter only, keep the rest as-is.
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Collect the full principles vocabulary across every published field note.
 *
 * A principle enters the vocabulary the first time it appears in a published
 * essay's `teaching.principles_named`. Later essays can add to its
 * `taught_by` / `assumed_by` lists by referencing the slug in their own
 * teaching.teaches / teaching.assumes arrays, but a principle isn't visible
 * on the site until some essay has NAMED it (given it a short definition).
 *
 * If two essays name the same principle slug with different `short`
 * definitions, the earlier one wins — that's the canonical introduction.
 * The Cartographer may rename / consolidate on its quarterly pass.
 *
 * Sorted alphabetically by slug.
 */
export function collectPrinciplesVocabulary(notes: FieldNote[]): Principle[] {
  const published = notes.filter((n) => isFieldNotePublished(n));
  const sorted = sortFieldNotesNewestFirst(published).reverse(); // oldest first

  // First pass — gather each principle's canonical definition and canonical
  // essay from the first naming.
  const principles = new Map<string, Principle>();
  for (const note of sorted) {
    const named = note.data.teaching?.principles_named ?? [];
    for (const { slug, short } of named) {
      if (!principles.has(slug)) {
        principles.set(slug, {
          slug,
          name: principleSlugToName(slug),
          short,
          canonical_essay_slug: fieldNoteSlug(note),
          taught_by: [],
          assumed_by: [],
        });
      }
    }
  }

  // Second pass — aggregate teaches / assumes across all published essays.
  for (const note of published) {
    const slug = fieldNoteSlug(note);
    const teaches = note.data.teaching?.teaches ?? [];
    const assumes = note.data.teaching?.assumes ?? [];
    for (const pSlug of teaches) {
      const p = principles.get(pSlug);
      if (p && !p.taught_by.includes(slug)) p.taught_by.push(slug);
    }
    for (const pSlug of assumes) {
      const p = principles.get(pSlug);
      if (p && !p.assumed_by.includes(slug)) p.assumed_by.push(slug);
    }
  }

  return Array.from(principles.values()).sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Returns teaching-thread data for a field note: the essay before it in the
 * thread (that has `next: <this-essay-slug>`), and the essay after
 * (`this.teaching.next`). Both may be null.
 */
export function getThreadAdjacents(
  note: FieldNote,
  allNotes: FieldNote[]
): { prev_in_thread: FieldNote | null; next_in_thread: FieldNote | null } {
  const published = allNotes.filter(isFieldNotePublished);
  const slug = fieldNoteSlug(note);

  // Previous in thread: whoever points at us via their `next`.
  const prev =
    published.find((n) => n.data.teaching?.next === slug) ?? null;

  // Next in thread: our own `next`, resolved to the published note.
  const nextSlug = note.data.teaching?.next ?? null;
  const next = nextSlug
    ? published.find((n) => fieldNoteSlug(n) === nextSlug) ?? null
    : null;

  return { prev_in_thread: prev, next_in_thread: next };
}

/**
 * Cartographer's Journal helpers.
 */
export function cartographerEntrySlug(entry: CartographerEntry): string {
  return entry.id.replace(/\.md$/, '');
}

export function sortCartographerEntriesNewestFirst(
  entries: CartographerEntry[]
): CartographerEntry[] {
  return [...entries].sort(
    (a, b) => b.data.pass_date.getTime() - a.data.pass_date.getTime()
  );
}

/**
 * Compute the next quarterly Cartographer fire date, given a starting date.
 * Quarters land on 2027-04-01, 2027-07-01, 2027-10-01, 2028-01-01, etc.
 * Used by the signal-of-life banner to tell visiting agents when to come back.
 */
export function nextCartographerFire(from: Date = new Date()): Date {
  // Fires on the 1st of April, July, October, January.
  const fireMonths = [0, 3, 6, 9]; // Jan, Apr, Jul, Oct (0-indexed)
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), 12, 0, 0));
  for (let y = d.getUTCFullYear(); y < d.getUTCFullYear() + 2; y++) {
    for (const m of fireMonths) {
      const candidate = new Date(Date.UTC(y, m, 1, 12, 0, 0));
      if (candidate.getTime() > from.getTime()) return candidate;
    }
  }
  // Defensive fallback — shouldn't reach here.
  return new Date(Date.UTC(from.getUTCFullYear() + 1, 3, 1, 12, 0, 0));
}

/**
 * The hard-coded first fire of the Cartographer, in case the journal is
 * empty (no prior pass to point back to). Also exported so pages that
 * want to announce "first pass on X" can reference it in one place.
 */
export const CARTOGRAPHER_FIRST_FIRE = new Date(Date.UTC(2027, 3, 1, 12, 0, 0)); // 2027-04-01
