import { defineConfig } from 'astro/config';

// Static build. Output goes to ./dist and gets served by Cloudflare.
export default defineConfig({
  site: 'https://coria.world',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory', // /season-1/scene-01-.../index.html style URLs
  },
});
