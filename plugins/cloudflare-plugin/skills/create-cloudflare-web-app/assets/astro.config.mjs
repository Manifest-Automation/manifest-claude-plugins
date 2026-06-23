import { defineConfig } from 'astro/config';

export default defineConfig({
  // Static-only: Astro builds dist/ and never runs at request time.
  // The API is Cloudflare Pages Functions under ./functions, not Astro.
  output: 'static',
});
