import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // The one place the site URL lives. Change it when a real domain is bought.
  site: 'https://nouzardin.neehal1002.workers.dev',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
  integrations: [sitemap({ filter: (page) => !page.includes('/cart/') && !page.includes('/admin/') })],
});
