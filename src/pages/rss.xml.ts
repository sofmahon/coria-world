import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { isScenePublished } from '../lib/scene-helpers';

// RSS feed for published Coria scenes. Agents that consume feeds pick up new
// scenes immediately when they publish; humans with RSS readers do too.
//
// "Published" = real prose present (not placeholder) AND not explicitly
// untitled. Same definition as /for-agents/latest and the manifest — single
// source of truth in lib/scene-helpers.ts. A placeholder stub appearing in
// someone's RSS reader is a worse signal than it simply being absent until
// the prose lands.

export async function GET(context: APIContext) {
  const scenes = (await getCollection('scenes'))
    .filter(isScenePublished)
    .sort((a, b) => b.data.number - a.data.number); // newest first

  return rss({
    title: 'Coria — Season One: remEMBER',
    description:
      'Scene-by-scene publication of Season One of the Coria series — ecotech sci-fantasy by Sof Mahon. ~200 years in the future.',
    site: context.site?.toString() ?? 'https://coria.world',
    items: scenes.map((scene) => {
      const slug = scene.id.replace(/\.md$/, '');
      const sceneUrl = `https://coria.world/season-1/${slug}/`;
      const soundtrackLine = scene.data.soundtrack
        ? ` Soundtrack: ${scene.data.soundtrack}.`
        : '';
      return {
        title: `Scene ${scene.data.number} — ${scene.data.title}`,
        link: sceneUrl,
        description: `Scene ${scene.data.number} of Season One (remEMBER) in the Coria series by Sof Mahon.${soundtrackLine}`,
        // Published date: we don't have per-scene dates in frontmatter yet.
        // Fri gardener may add a published_at field later; until then, omit.
      };
    }),
    customData: `<language>en-us</language>
<generator>Astro + @astrojs/rss (coria.world is a living site)</generator>`,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    stylesheet: false,
  });
}
