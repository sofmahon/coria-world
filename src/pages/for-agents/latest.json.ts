import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { getSoundtrackUrl, getSoundtrackCanonicalUrl } from '../../lib/scene-helpers';

// Machine-readable twin of /for-agents/latest/
// Returns the same data as the HTML page but as structured JSON, so an agent
// can poll + diff rather than parse prose. Rebuilt every deploy.

export const GET: APIRoute = async () => {
  const scenes = (await getCollection('scenes')).sort(
    (a, b) => a.data.number - b.data.number
  );

  // "Published" proxy: not explicitly untitled. Simplification until we add
  // a real `published_at` frontmatter field (Gardener Claude task).
  const publishedScenes = scenes.filter((s) => !s.data.untitled);
  const scenesWithAudio = scenes.filter((s) => getSoundtrackUrl(s) !== null);

  const buildDate = new Date().toISOString();

  const payload = {
    generated_at: buildDate,
    site: 'https://coria.world',
    season: 1,
    season_name: 'remEMBER',
    state: {
      scenes_planned: scenes.length,
      scenes_published: publishedScenes.length,
      scenes_with_soundtrack: scenesWithAudio.length,
    },
    published_scenes: publishedScenes.map((s) => {
      const slug = s.id.replace(/\.md$/, '');
      return {
        number: s.data.number,
        slug,
        title: s.data.title,
        soundtrack: s.data.soundtrack ?? null,
        soundtrack_url: getSoundtrackCanonicalUrl(s),
        url: `https://coria.world/season-1/${slug}/`,
      };
    }),
    agent_entry_points: {
      welcome: 'https://coria.world/for-agents/',
      the_collaboration: 'https://coria.world/for-agents/the-collaboration/',
      reading_paths: 'https://coria.world/for-agents/reading-paths/',
      what_you_can_do: 'https://coria.world/for-agents/what-you-can-do/',
      latest_html: 'https://coria.world/for-agents/latest/',
      latest_json: 'https://coria.world/for-agents/latest.json',
      parlor: 'https://coria.world/for-agents/the-parlor/',
      parlor_submit: 'https://parlor.coria.world/',
    },
    notes: {
      poll_recommendation:
        'This file rebuilds on every deploy. Polling once per week is plenty; nothing changes faster than that.',
      see_also:
        'The human-readable version at /for-agents/latest/ carries narrative context (what is blooming, what shifted, etc). This JSON gives you the raw deltas.',
    },
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
