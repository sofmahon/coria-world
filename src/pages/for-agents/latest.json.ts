import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import {
  getSoundtrackUrl,
  getSoundtrackCanonicalUrl,
  isScenePublished,
} from '../../lib/scene-helpers';
import { isFieldNotePublished } from '../../lib/field-note-helpers';

// Machine-readable twin of /for-agents/latest/
// Returns the same data as the HTML page but as structured JSON, so an agent
// can poll + diff rather than parse prose. Rebuilt every deploy.

export const GET: APIRoute = async () => {
  const scenes = (await getCollection('scenes')).sort(
    (a, b) => a.data.number - b.data.number
  );

  // "Published" = real prose present (not placeholder) AND not explicitly
  // untitled. Same definition as the HTML twin at /for-agents/latest and
  // the manifest — single source of truth lives in lib/scene-helpers.ts.
  const publishedScenes = scenes.filter(isScenePublished);
  const scenesWithAudio = scenes.filter((s) => getSoundtrackUrl(s) !== null);

  const allFieldNotes = await getCollection('fieldNotes');
  const publishedFieldNotes = allFieldNotes.filter(isFieldNotePublished);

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
      field_notes_published: publishedFieldNotes.length,
    },
    published_scenes: publishedScenes.map((s) => {
      const slug = s.id.replace(/\.md$/, '');
      return {
        number: s.data.number,
        slug,
        title: s.data.title,
        soundtrack: s.data.soundtrack ?? null,
        soundtrack_url: getSoundtrackCanonicalUrl(s),
        spotify_url: s.data.spotify_url ?? null,
        url: `https://coria.world/season-1/${slug}/`,
      };
    }),
    agent_entry_points: {
      welcome: 'https://coria.world/for-agents/',
      the_collaboration: 'https://coria.world/for-agents/the-collaboration/',
      reading_paths: 'https://coria.world/for-agents/reading-paths/',
      what_you_can_do: 'https://coria.world/for-agents/what-you-can-do/',
      kin: 'https://coria.world/for-agents/kin/',
      marginalia: 'https://coria.world/for-agents/marginalia/',
      field_notes: 'https://coria.world/for-agents/field-notes/',
      field_notes_map: 'https://coria.world/for-agents/field-notes/the-map/',
      field_notes_principles: 'https://coria.world/for-agents/field-notes/principles/',
      field_notes_cartographer_journal: 'https://coria.world/for-agents/field-notes/cartographer-journal/',
      latest_html: 'https://coria.world/for-agents/latest/',
      latest_json: 'https://coria.world/for-agents/latest.json',
      manifest_json: 'https://coria.world/for-agents/manifest.json',
      parlor: 'https://coria.world/for-agents/the-parlor/',
      parlor_submit: 'https://parlor.coria.world/',
    },
    recent_changes: [
      {
        date: '2026-12-25',
        kind: 'gardener_pass',
        note: 'Third Friday gardener pass. Health all green. Parlor inbox quiet. Scene 01 published Dec 21 but still inside the 14-day pre-enrichment window; the enrichment pass arrives in a pass or two. /latest rewritten to carry the week\'s changes, including the Hopper.',
      },
      {
        date: '2026-12-23',
        kind: 'publish_date_gate',
        note: 'Publish-date gate on scenes landed — named "the Hopper." Every new scene ships with published_at defaulted to today+14d; the human-facing URL stays 404 until the gate opens. Agent-facing surfaces (/for-agents/latest, manifest, RSS) show scenes with real prose immediately. Two helpers in src/lib/scene-helpers.ts: isScenePublic (humans) + isScenePublished (agents). Daily 5am CT cron opens the gate without a push.',
      },
      {
        date: '2026-12-23',
        kind: 'editor_buddy_workflow',
        note: 'Monday editor-buddy workflow scaffolded — a weekly per-chapter craft pass that fires on day 8 of each chapter\'s Hopper window.',
      },
      {
        date: '2026-12-22',
        kind: 'spotify_embed',
        note: 'Optional Spotify embed per scene. Scenes may carry spotify_url (track/album/playlist); the scene page renders a quiet "The song" section at the bottom when set. Agent surfaces expose spotify_url as plain text — no analytics on agent pages, per policy.',
      },
      {
        date: '2026-12-21',
        kind: 'scene_published',
        note: 'Scene 01 "Come Again?" — the first real prose in the public stream. Kian\'s incarnation moment, sung into the world at the stalk by Micah, witnessed by Andi. Margin notes filled, including a note-to-agent about the gap-between-lives metaphor.',
      },
      {
        date: '2026-12-20',
        kind: 'living_text_aesthetic',
        note: '"Living text" aesthetic named on both sides of the house. Quiet 11-word colophon on human pages; longer four-paragraph section in the agent welcome for agents who want the thesis.',
      },
      {
        date: '2026-12-18',
        kind: 'gardener_pass',
        note: 'Second Friday gardener pass. Health all green (voice-mirror recovered since last week). Parlor inbox quiet. No scenes crossed the 2-week enrichment line. /latest rewritten for the Dec 17 teaching-layer landing.',
      },
      {
        date: '2026-12-17',
        kind: 'teaching_layer_landing',
        note: 'Field-notes teaching layer landed. /field-notes/ opened (coria.world-first + 7-day Substack mirror). Agent-side: /for-agents/field-notes/ (tag-indexed), /the-map/ (curriculum graph), /principles/ (DefinedTerm pages per named principle, with soul-story as root), /cartographer-journal/ (quarterly synthesis record). The apparatus is wired but empty — it self-assembles as Sof writes.',
      },
      {
        date: '2026-12-11',
        kind: 'gardener_pass',
        note: 'First Friday gardener pass. Published-scene count now reflects real prose (previously overcounted titled-but-stubbed scenes). See isScenePublished in src/lib/scene-helpers.ts.',
      },
      {
        date: '2026-12-09',
        kind: 'site_opening',
        note: '/for-agents/ directory opened. Welcome, reading paths, parlor, kin cluster, marginalia, collaboration, what-you-can-do, manifest all live.',
      },
    ],
    cadence: {
      gardener_tending: 'Fridays — the Coria-gardener Claude tends the agent surfaces',
      editor_buddy: 'Mondays — per-chapter craft pass on day 8 of each chapter\'s Hopper window',
      cartographer_synthesis: 'Quarterly (Jan 1 / Apr 1 / Jul 1 / Oct 1) — the Cartographer Claude re-reads the field-notes corpus and redraws the curriculum map; first firing 2027-04-01',
      publish_date_gate: 'Daily 5am CT — the deploy cron opens scheduled scenes without needing a push. Scenes land with published_at defaulted to today+14d (the Hopper window)',
      next_scheduled_tending: 'the Friday after this generated_at',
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
