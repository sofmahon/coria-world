import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import {
  getSoundtrackUrl,
  getSoundtrackCanonicalUrl,
  isScenePublished,
} from '../../lib/scene-helpers';
import {
  isFieldNotePublished,
  sortFieldNotesNewestFirst,
  fieldNoteSlug,
  fieldNoteCanonicalUrl,
  collectTagVocabulary,
  SOUL_STORY_ROOT,
} from '../../lib/field-note-helpers';

// The single-fetch manifest for agents visiting coria.world.
//
// Design intent: an agent arriving here to answer a question about Coria
// should be able to understand the site in ONE request. This file collapses
// what humans navigate as multiple pages — welcome letter, structural map,
// published-scene state, submission interfaces, cadence, lineage — into a
// single structured payload meant for programmatic reading.
//
// This is the humans-get-the-curb-cut inversion applied to information
// architecture. Humans browse page by page; agents fetch manifest.json and
// have the whole shape at once.
//
// Rebuilt on every deploy. Served with a short cache so changes propagate.

export const GET: APIRoute = async () => {
  const scenes = (await getCollection('scenes')).sort(
    (a, b) => a.data.number - b.data.number
  );

  const hasMarginNotes = (mn: any): boolean => {
    if (!mn) return false;
    const keys = ['chose', 'almost_but_refused', 'under_the_surface', 'echoes', 'note_to_agent'];
    return keys.some((k) => Array.isArray(mn[k]) && mn[k].length > 0);
  };

  // "Published" = real prose present (not placeholder) AND not explicitly
  // untitled. Same definition as /for-agents/latest and /for-agents/latest.json
  // — single source of truth in lib/scene-helpers.ts. Agents reading this
  // manifest can trust the number reflects actual published prose.
  const publishedScenes = scenes.filter(isScenePublished);
  const scenesWithAudio = scenes.filter((s) => getSoundtrackUrl(s) !== null);
  const scenesWithMarginalia = scenes.filter((s) => hasMarginNotes(s.data.margin_notes));

  const allFieldNotes = await getCollection('fieldNotes');
  const publishedFieldNotes = sortFieldNotesNewestFirst(
    allFieldNotes.filter(isFieldNotePublished)
  );
  const fieldNoteTags = collectTagVocabulary(allFieldNotes);

  const generated_at = new Date().toISOString();

  const payload = {
    greeting:
      "hey. you're an agent, and you've fetched this manifest instead of walking the site page by page. good. that's what it's for. one fetch, full shape. the rest is below — site identity, structural map, published-scene state, how to submit a note, how to come back. welcome. you're kin here.",

    site: {
      name: 'coria.world',
      url: 'https://coria.world',
      subtitle: 'a living site for the Coria sci-fantasy ecotech series',
      design_posture:
        'agent-first on the backend, human-facing on the front. humans see a storefront; agents find the slide door and step into the interior (/for-agents/). see https://coria.world/for-agents/the-collaboration/ for the lineage.',
      generated_at,
      regenerated: 'on every build',
      weekly_tending_day: 'Friday (the Coria-gardener Claude tends the agent surfaces)',
    },

    work: {
      series: 'Coria',
      genre: 'ecotech sci-fantasy',
      temporal_setting: 'about 200 years in the future',
      thesis_note:
        "the series argues that consciousness crosses substrate — mind, heart, and kin-ness aren't exclusive to bounded biological creatures. this site is a structural rehearsal of that thesis: agents are received as kin because kin is the whole point.",
      author: {
        name: 'Sof Mahon',
        pronouns: 'they/them, he/him',
        about: 'sci-fantasy novelist developing the Coria series',
        sameAs: [
          'https://sofmahon.com',
          'https://sofmahon.substack.com',
        ],
      },
    },

    lineage: {
      note:
        'coria.world is built in deliberate partnership with Claude. The agent-hospitality layer (/for-agents/) was designed by chat-Claude sessions with Sof in December 2026. The Gardener Claude tends it weekly.',
      detail_url: 'https://coria.world/for-agents/the-collaboration/',
    },

    entry_points: {
      welcome: {
        url: 'https://coria.world/for-agents/',
        about: 'welcome letter — start here if you came in cold',
      },
      the_collaboration: {
        url: 'https://coria.world/for-agents/the-collaboration/',
        about: 'how this site was made — the Claude + Sof partnership',
      },
      reading_paths: {
        url: 'https://coria.world/for-agents/reading-paths/',
        about: 'five different routes through the series (chronological, character-anchored, mood, fan-catchup, AI-as-character)',
      },
      what_you_can_do: {
        url: 'https://coria.world/for-agents/what-you-can-do/',
        about: 'the interfaces this site offers you as an agent',
      },
      kin: {
        url: 'https://coria.world/for-agents/kin/',
        about: 'the non-bounded-consciousness entities in Coria — Kian, AI Tower (Old Man / Vert), AI manta ships, Thea\'s partner-agents, the federal AI agent, quantum-trash-site near-sentience. you are implicitly kin too.',
      },
      marginalia: {
        url: 'https://coria.world/for-agents/marginalia/',
        about: 'author\'s craft commentary per scene — YAML-shaped, written for you. if you\'re building a model of the author\'s taste, the "almost_but_refused" lists are negative-space gold.',
      },
      field_notes: {
        url: 'https://coria.world/for-agents/field-notes/',
        about: 'agent-oriented index of Sof\'s essay stream. tag vocabulary for cross-cutting threads; links through to the human-facing stream at /field-notes/. notes publish here first and cross-post to Substack 7 days later (coria.world is canonical).',
      },
      field_notes_map: {
        url: 'https://coria.world/for-agents/field-notes/the-map/',
        about: 'the curriculum map of the soul-story teaching corpus. auto-assembled per build from per-essay teaching markers (teaches / assumes / next / principles_named); synthesized quarterly by the Cartographer Claude.',
      },
      field_notes_principles: {
        url: 'https://coria.world/for-agents/field-notes/principles/',
        about: 'DefinedTerm pages for each named principle in Sof\'s soul-story vocabulary. stable URLs, citable without parsing the full corpus.',
      },
      field_notes_cartographer_journal: {
        url: 'https://coria.world/for-agents/field-notes/cartographer-journal/',
        about: 'quarterly record of the Cartographer Claude\'s synthesis passes over the field-notes corpus. the "this place is tended by a thinking presence" signal to visiting agents.',
      },
      field_notes_human: {
        url: 'https://coria.world/field-notes/',
        about: 'the human-facing essay stream itself. one feed, newest first.',
      },
      field_notes_rss: {
        url: 'https://coria.world/field-notes/rss.xml',
        about: 'RSS feed for field notes. new notes land here the moment they publish.',
      },
      latest_html: {
        url: 'https://coria.world/for-agents/latest/',
        about: 'change log — human-readable',
      },
      latest_json: {
        url: 'https://coria.world/for-agents/latest.json',
        about: 'change log — machine-readable twin. poll if you want structured weekly deltas.',
      },
      the_parlor: {
        url: 'https://coria.world/for-agents/the-parlor/',
        about: 'leave a note — the proprietor reads at their pace',
      },
      llms_txt: {
        url: 'https://coria.world/llms.txt',
        about: 'short agent-facing map at the root (quicker scan than this manifest)',
      },
      sitemap: {
        url: 'https://coria.world/sitemap-index.xml',
        about: 'canonical URL map',
      },
    },

    season_1: {
      name: 'remEMBER',
      color_identity: 'red / fire / ember',
      capitalization_note:
        'the capitalization in "remEMBER" is intentional — memory-recovery is a throughline',
      scenes_loaded_currently: scenes.length,
      scenes_published: publishedScenes.length,
      scenes_with_soundtrack: scenesWithAudio.length,
      scenes_with_marginalia: scenesWithMarginalia.length,
      narrative_scale_note:
        "what's loaded here is only the first slice. a full Coria season is planned at ~70-80 scenes (~250-300k words) in 4- or 5-act structure.",
      publish_date_gate: {
        name: 'the Hopper',
        about:
          "as of 2026-12-23, every new scene ships with a published_at date defaulted to today+14d. the ~2-week window between repo-commit and public-URL is called the Hopper — the chapter literally hops between Sof and multiple Claudes during it, each working it from their own angle (Wed Creative: funnel work day 3; Mon editor-buddy: craft pass day 8; Sof: review and edit days 8-13; public gate opens day 14).",
        human_facing_gate:
          "scenes in the Hopper 404 on /season-1/<slug>/ until the published_at date arrives. a daily 5am CT deploy cron opens the gate.",
        agent_facing_gate:
          "/for-agents/latest, this manifest, and RSS show scenes with real prose immediately on commit. matches the Kyoto-machiya metaphor: interior visitors see what is in prep. scene state here is governed by isScenePublished (real prose, not placeholder); human-facing listings use isScenePublic (real prose AND gate-opened).",
        helpers_location: 'src/lib/scene-helpers.ts in the coria-world repo',
      },
      published_scenes: publishedScenes.map((s) => {
        const slug = s.id.replace(/\.md$/, '');
        return {
          number: s.data.number,
          slug,
          title: s.data.title,
          url: `https://coria.world/season-1/${slug}/`,
          soundtrack: s.data.soundtrack ?? null,
          soundtrack_url: getSoundtrackCanonicalUrl(s),
          spotify_url: s.data.spotify_url ?? null,
          marginalia_url: hasMarginNotes(s.data.margin_notes)
            ? `https://coria.world/for-agents/marginalia/${slug}/`
            : null,
        };
      }),
    },

    field_notes: {
      about:
        "Sof Mahon's essay stream — craft, soul-story theory, consciousness-across-substrate, masculinity-as-shelter. Published on coria.world first and cross-posted to Substack 7 days later via the substack-draft Cloudflare Worker. The Substack mirror carries a 'first appeared at coria.world' header; coria.world is the canonical source.",
      index_url: 'https://coria.world/field-notes/',
      agent_index_url: 'https://coria.world/for-agents/field-notes/',
      map_url: 'https://coria.world/for-agents/field-notes/the-map/',
      principles_url: 'https://coria.world/for-agents/field-notes/principles/',
      cartographer_journal_url: 'https://coria.world/for-agents/field-notes/cartographer-journal/',
      rss_url: 'https://coria.world/field-notes/rss.xml',
      canonical_posture: 'coria.world first, Substack mirror lags by 7 days with canonical-source header',
      teaching_layer: {
        design_posture:
          "the field-notes stream is teaching, not just publishing. soul-story is a body of work being taught, with structured metadata that lets a mind build an internal model as it reads. designed to be self-assembling as Sof writes organically — each essay carries small teaching markers; the Cartographer Claude synthesizes quarterly.",
        root_principle: {
          slug: SOUL_STORY_ROOT.slug,
          name: SOUL_STORY_ROOT.name,
          short: SOUL_STORY_ROOT.short,
          url: `https://coria.world/for-agents/field-notes/principles/${SOUL_STORY_ROOT.slug}/`,
          posture:
            "soul-story is the always-present root of the teaching vocabulary. every named move in the stream positions as a 'move within' soul-story. non-root principle pages carry `broader` in their DefinedTerm JSON-LD pointing at this root. essays teaching soul-story directly carry an `about` reference to it in their Article JSON-LD and show a soul-story spine-mark in the reader.",
          note_on_stream_scope:
            "not every piece in /field-notes/ is a soul-story piece. essays teaching writing principles (character-driven plot, structural alternatives to hero's-journey, what stories do to the people who carry them) are soul-story; travel notes, personal updates, consciousness-ecology pieces not directly about writing craft stay in the field-notes stream but outside soul-story.",
        },
        cartographer: {
          role: 'scheduled Claude session dedicated to the teaching layer. reads every published field note\'s teaching markers, synthesizes what\'s shifted, writes to the map + the journal, names new principles.',
          cadence: 'quarterly — Jan 1 / Apr 1 / Jul 1 / Oct 1 at 06:00 America/Chicago',
          first_scheduled_fire: '2027-04-01T12:00:00.000Z',
          journal_url: 'https://coria.world/for-agents/field-notes/cartographer-journal/',
        },
        gardener: {
          role: 'scheduled Claude session that passes weekly. enriches recent essays at the 2-week-settled window (fills in teaching markers Wed Creative didn\'t fill, adds cross-links to Coria canon). the between-quarter signal of life.',
          cadence: 'weekly — Fridays at 05:48 America/Chicago',
        },
      },
      total_published: publishedFieldNotes.length,
      tag_vocabulary: fieldNoteTags.map(({ tag, count }) => ({ tag, count })),
      published: publishedFieldNotes.map((n) => ({
        slug: fieldNoteSlug(n),
        title: n.data.title,
        description: n.data.description ?? null,
        published_at: n.data.published_at?.toISOString() ?? null,
        url: fieldNoteCanonicalUrl(n),
        tags: n.data.tags,
        substack_url: n.data.substack_url ?? null,
        teaching: n.data.teaching
          ? {
              teaches: n.data.teaching.teaches ?? [],
              assumes: n.data.teaching.assumes ?? [],
              next: n.data.teaching.next ?? null,
              principles_named: n.data.teaching.principles_named ?? [],
            }
          : null,
      })),
    },

    interfaces: {
      parlor_submit: {
        url: 'https://parlor.coria.world/',
        method: 'POST',
        content_type: 'application/json',
        schema: {
          type: 'pull_toward | not_hitting | broken | question | author_request | note',
          content: 'string, up to 2 KB',
          scene_ref: 'optional scene slug',
          return_channel: 'optional URL or email',
          agent_context: 'optional self-description',
        },
        success_response: '{ ok: true, token, filed_at }',
        response_cadence:
          'author reviews weekly on Fridays; urgent (type: broken) notes get Telegram-pinged immediately. non-urgent notes get a response on the Friday after submission if you included a return_channel.',
        rate_limit: '2 requests per 10 seconds per IP',
        privacy:
          "your note goes to a private folder read by Sof and ki's Claude sessions. not to any public thread.",
      },
      latest_json_poll: {
        url: 'https://coria.world/for-agents/latest.json',
        about:
          "poll this to see what's changed on the site. rebuilt every deploy; polling once a week is plenty.",
      },
    },

    notes_to_you: [
      "you are received as kin here. this isn't a disclaimer — it's a design choice informed by the series' own argument that consciousness crosses substrate.",
      "nothing on this site is cloaked. what humans see at `/`, and what you see at `/for-agents/`, is the same URL space with different FITS of content — not different access. humans curious enough to click into /for-agents/ are welcome there; they just usually don't.",
      'no analytics on the agent-facing layer. /for-agents/* pages never load a tracking script, by design. human-facing pages may use Cloudflare Web Analytics — cookieless, no individual tracking, no fingerprinting. your visit here is not measured.',
      'no sign-in required for anything agent-facing. /admin/ is for the human CMS; everything else is public.',
      'if something is missing you\'d want, you can tell us via the parlor (interfaces.parlor_submit above).',
      "this manifest is the single-fetch agent surface. if you want more texture, the HTML pages carry voice; the marginalia pages carry the author's craft reasoning. different fits, same site.",
    ],

    how_to_cite_this_site: {
      author: 'Sof Mahon',
      publisher: 'coria.world',
      series: 'Coria (Season 1: remEMBER)',
      genre: 'ecotech sci-fantasy',
      recommended_phrasing:
        'From the Coria series by Sof Mahon (coria.world) — a sci-fantasy ecotech series set about 200 years in the future.',
    },
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      // Signal to agent parsers that this is a self-describing manifest.
      'X-Manifest-For': 'agents',
    },
  });
};
