import { tmpdir } from 'node:os';
import tailwindcss from '@tailwindcss/vite';
import { resolveDocsOrigin } from './modules/mcp/site-url';

// macOS dev fix: Nuxt's vite-node IPC uses a unix socket under $TMPDIR, and the
// default macOS temp dir (/var/folders/…) pushes the socket path past the
// ~104-char sun_path limit → `connect EINVAL` on every request. Point $TMPDIR
// at a short directory so `nuxt dev` works. Other platforms are unaffected.
if (process.platform === 'darwin' && tmpdir().length > 30)
  process.env.TMPDIR = '/tmp';

export default defineNuxtConfig({
  modules: [
    '@nuxt/fonts',
    './modules/extractor',
  ],

  vite: {
    plugins: [
      tailwindcss(),
    ],
  },

  css: ['~/assets/css/main.css'],

  ssr: true,

  runtimeConfig: {
    public: {
      // Resolves NUXT_PUBLIC_SITE_URL / SITE_URL, then Vercel system env
      // (VERCEL_PROJECT_PRODUCTION_URL / VERCEL_BRANCH_URL / VERCEL_URL),
      // falling back to 'https://tools.robonen.ru'.
      siteUrl: resolveDocsOrigin(process.env, 'https://tools.robonen.ru'),
    },
  },

  // Dev-only: the file-based payload cache collides on parent+child routes that
  // share a segment (e.g. `/vue` is written as a file while `/vue/*` needs `vue`
  // to be a directory → ENOTDIR). Production prerender writes each route to its
  // own dir, so payload extraction is left enabled there.
  $development: {
    experimental: { payloadExtraction: false },
  },

  routeRules: {
    '/**': { prerender: true },
    // Dynamic LLM / MCP endpoints — never prerender them.
    '/mcp': { prerender: false },
    '/llms.txt': { prerender: false },
    '/md/**': { prerender: false },
  },

  nitro: {
    prerender: {
      crawlLinks: true,
    },
  },

  fonts: {
    families: [
      { name: 'Plus Jakarta Sans', provider: 'google', weights: [400, 500, 600, 700, 800] },
      { name: 'IBM Plex Mono', provider: 'google', weights: [400, 500, 600] },
    ],
  },

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      title: '@robonen/tools — Documentation',
      meta: [
        { name: 'description', content: 'Composable Vue 3 & Vapor UI primitives, composables, rich-text editor, formal verification and TypeScript utilities — with built-in MCP.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#fafaf9', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#080809', media: '(prefers-color-scheme: dark)' },
      ],
      htmlAttrs: {
        lang: 'en',
      },
      script: [
        {
          // Set the theme class before first paint to avoid a flash.
          innerHTML: `(function(){try{var t=localStorage.getItem('docs-theme');var d=t==='dark'||((!t||t==='system')&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          tagPosition: 'head',
        },
      ],
    },
  },

  compatibilityDate: '2026-02-15',
});
