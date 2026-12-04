import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://arigatouz.github.io',
  base: '/seo-quality-auditor',
  output: 'static',
  trailingSlash: 'always',
  build: {
    assets: '_astro'
  }
});
