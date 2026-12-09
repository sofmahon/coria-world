import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static build. Output goes to ./dist and gets served by Cloudflare.
export default defineConfig({
  site: 'https://coria.world',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory', // /season-1/scene-01-.../index.html style URLs
  },
  integrations: [
    sitemap({
      // Exclude the human CMS admin surface — robots.txt already Disallows it.
      filter: (page) => !page.includes('/admin/'),
      // Priority hints for crawlers. The agent-hospitality layer (/for-agents/)
      // is first-class on this site by design; the sitemap should say so.
      // lastmod uses build time — honest signal that the build is the sync.
      serialize(item) {
        item.lastmod = new Date().toISOString();
        if (item.url === 'https://coria.world/' ||
            item.url === 'https://coria.world/season-1/') {
          item.priority = 1.0;
          item.changefreq = 'weekly';
        } else if (item.url.includes('/for-agents/')) {
          // Welcome mat for agent-oriented surfaces. Higher than scene pages
          // because the agent-hospitality content is what makes this site
          // distinctive and is explicitly meant to be found by crawlers.
          item.priority = 0.9;
          item.changefreq = 'weekly';
        } else if (item.url.includes('/season-1/')) {
          item.priority = 0.8;
          item.changefreq = 'monthly';
        }
        return item;
      },
    }),
  ],
});
