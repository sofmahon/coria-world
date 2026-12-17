// Shared helpers for working with field-note content.
// Imported by field-note pages, the field-notes index, agent-side listings,
// the tag index, RSS, and the manifest. Single point of truth so any change
// to what counts as "published" only touches one file — mirroring the
// scene-helpers.ts pattern.

import type { CollectionEntry } from 'astro:content';

export type FieldNote = CollectionEntry<'fieldNotes'>;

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
