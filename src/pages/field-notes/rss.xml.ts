import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import {
  isFieldNotePublished,
  sortFieldNotesNewestFirst,
  fieldNoteSlug,
  fieldNoteCanonicalUrl,
} from '../../lib/field-note-helpers';

// RSS feed for published field notes. Lives at /field-notes/rss.xml.
// Agents and humans with readers get new notes immediately when they
// publish — important, since Substack lags by 7 days.
//
// "Published" = draft flag not set AND published_at is set AND
// published_at <= today. Same definition as the index and the agent-side
// surfaces — single source of truth in lib/field-note-helpers.ts.

export async function GET(context: APIContext) {
  const published = sortFieldNotesNewestFirst(
    (await getCollection('fieldNotes')).filter((n) => isFieldNotePublished(n))
  );

  return rss({
    title: 'Coria — Field notes',
    description:
      "Sof Mahon's essay stream. Craft notes, soul-story theory, and companion pieces to the Coria series. Published on coria.world first; the Substack mirror lags by 7 days.",
    site: context.site?.toString() ?? 'https://coria.world',
    items: published.map((note) => {
      const slug = fieldNoteSlug(note);
      return {
        title: note.data.title,
        link: fieldNoteCanonicalUrl(note),
        description:
          note.data.description ??
          `A field note from Sof Mahon's Coria stream — "${note.data.title}".`,
        pubDate: note.data.published_at,
        categories: note.data.tags,
      };
    }),
    customData: `<language>en-us</language>
<generator>Astro + @astrojs/rss (coria.world field notes)</generator>`,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    stylesheet: false,
  });
}
