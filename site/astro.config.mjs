import { defineConfig } from 'astro/config';

// GitHub Pages serves a project site from /<repository>/, so every link needs this base.
export default defineConfig({
  site: 'https://ale0078.github.io',
  base: '/ai-marketplace-example/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
