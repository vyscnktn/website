// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://vyscnktn.de',

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    mdx(),
    sitemap()
  ],

  redirects: {
    '/links': '/link',
    '/en': '/',
    '/en/guides/[id]': '/guides/[id]',
    '/en/rss.xml': '/rss.xml',
  }
});